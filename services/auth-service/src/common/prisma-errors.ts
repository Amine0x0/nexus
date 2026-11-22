/**
 * Helpers for translating Prisma errors without importing the generated client
 * into call sites that only need to inspect `code` / `meta`.
 *
 * Prisma throws `PrismaClientKnownRequestError` with:
 *   P2002 unique constraint violation  -> 409
 *   P2003 foreign key violation       -> 400
 *   P2025 record required but missing -> 404
 */

type PrismaKnownError = {
  code?: unknown;
  meta?: { target?: unknown; field_name?: unknown };
};

const asKnownError = (error: unknown): PrismaKnownError | null =>
  typeof error === 'object' && error !== null
    ? (error as PrismaKnownError)
    : null;

export const prismaErrorCode = (error: unknown): string | null => {
  const code = asKnownError(error)?.code;
  return typeof code === 'string' ? code : null;
};

const targetFields = (target: unknown): string[] => {
  if (typeof target === 'string') return [target];
  if (Array.isArray(target)) {
    return target.filter((value): value is string => typeof value === 'string');
  }
  return [];
};

/**
 * Column names (or the Postgres constraint/index name) behind a P2002.
 * Prisma usually reports `meta.target = ['email']`; some drivers report
 * `meta.field_name = 'users_email_key'` instead, so both are returned.
 */
export const uniqueViolationFields = (error: unknown): string[] => {
  if (prismaErrorCode(error) !== 'P2002') return [];
  const meta = asKnownError(error)?.meta;
  const fields = targetFields(meta?.target);
  if (typeof meta?.field_name === 'string') fields.push(meta.field_name);
  return fields;
};

/**
 * True for a P2002. With `field`, only when that column (or a constraint name
 * containing it) caused the violation.
 */
export const isUniqueViolation = (error: unknown, field?: string): boolean => {
  if (prismaErrorCode(error) !== 'P2002') return false;
  if (!field) return true;
  const needle = field.toLowerCase();
  return uniqueViolationFields(error).some((value) =>
    value.toLowerCase().includes(needle),
  );
};

/**
 * Prisma codes that mean "the database is unreachable or too slow", not "your
 * query was wrong". These are the codes the service must answer with 503
 * instead of 500: the request may succeed later, so the client should retry
 * rather than treat it as a bug.
 */
const DEPENDENCY_DOWN_CODES = new Set([
  'P1000', // authentication failed
  'P1001', // cannot reach the database server
  'P1002', // the database server timed out
  'P1008', // operation timed out
  'P1010', // user was denied access
  'P1017', // server closed the connection
  'P2024', // timed out fetching a connection from the pool
]);

/**
 * Postgres SQLSTATEs that pgbouncer/Postgres emit while the backend is down or
 * restarting. `08P01` is what pgbouncer's `server_login_retry` produces, so it
 * is the code seen most often during an outage.
 *
 * Matched with alphanumeric boundaries because a bare `includes` would treat an
 * unrelated value such as `user 1080060` as SQLSTATE `08006`.
 */
const DEPENDENCY_DOWN_SQLSTATE_RE = new RegExp(
  `(?<![0-9A-Za-z])(${[
    '08P01', // protocol violation: server login has been failing
    '08006', // connection failure
    '08003', // connection does not exist
    '08001', // unable to establish connection
    '57P01', // admin shutdown
    '57P02', // crash shutdown
    '57P03', // cannot connect now (starting up)
  ].join('|')})(?![0-9A-Za-z])`,
);

const errorText = (error: unknown): string => {
  if (typeof error !== 'object' || error === null) return '';
  const e = error as { message?: unknown; code?: unknown; meta?: unknown };
  const parts = [e.message, e.code, e.meta]
    .filter((part): part is string => typeof part === 'string')
    .join(' ');
  return parts;
};

/**
 * True when the failure is the database being unavailable rather than a bug in
 * the query. Callers map this to 503 so a dependency outage never looks like an
 * internal error, and so the frontend can retry instead of signing the user out.
 *
 * The message scan is deliberate: the pg driver and pgbouncer surface their
 * SQLSTATE inside `message` for some errors and only in `code` for others.
 */
export const isDependencyUnavailable = (error: unknown): boolean => {
  const code = prismaErrorCode(error);
  if (code && DEPENDENCY_DOWN_CODES.has(code)) return true;

  const text = errorText(error);
  if (!text) return false;

  if (DEPENDENCY_DOWN_SQLSTATE_RE.test(text)) return true;

  return (
    text.includes('server login has been failing') ||
    text.includes('Connection terminated') ||
    text.includes('ECONNREFUSED') ||
    text.includes('ETIMEDOUT') ||
    text.includes('ENOTFOUND') ||
    // DNS resolution of the database host failed. Docker's embedded DNS
    // removes a stopped container's name from the network, so
    // `docker compose stop pgbouncer` surfaces as `getaddrinfo EAI_AGAIN
    // pgbouncer` — not as ECONNREFUSED, and not as a Prisma code. Matching the
    // `getaddrinfo` prefix covers the whole EAI_* family (EAI_AGAIN for a
    // temporary failure, EAI_NONAME when the name is gone for good). Without
    // it the outage escaped as a 500 while the error still looked like a bug.
    text.includes('getaddrinfo') ||
    text.includes('timeout exceeded when trying to connect') ||
    // node-postgres' client-side `query_timeout` (pg/lib/client.js). This is our
    // own PrismaService limit firing; without it the seed worker logged an
    // outage as a generic error instead of engaging its backoff.
    text.includes('Query read timeout')
  );
};
