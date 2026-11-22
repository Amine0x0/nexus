export const REDACTED = '[redacted]';

const MAX_DEPTH = 6;
const MAX_STRING = 512;
/** A stack cut mid-frame cannot be read, so stacks get a larger budget. */
const MAX_STACK = 4000;
const MAX_ARRAY_ITEMS = 20;
const MAX_OBJECT_KEYS = 40;

/**
 * Exact key names that always hold a credential. Matching is done on the key
 * lowercased with non-alphanumerics stripped, so `X-Api-Key`, `x_api_key` and
 * `xApiKey` all reduce to `xapikey`.
 *
 * `code` is here on purpose: it is the 2FA code in this service. `statusCode`
 * is deliberately NOT matched — see SENSITIVE_SUFFIXES below.
 */
const SENSITIVE_KEYS = new Set([
  'password',
  'passwd',
  'pwd',
  'pass',
  'secret',
  'token',
  'code',
  'otp',
  'totp',
  'authorization',
  'cookie',
  'setcookie',
  'credential',
  'credentials',
  'apikey',
  'accesstoken',
  'refreshtoken',
  'sessiontoken',
  'idtoken',
  'privatekey',
  'backupcode',
  'backupcodes',
  'pending2fa',
  'encryptionkey',
  'clientsecret',
  'secretkey',
  'signature',
]);

/**
 * Suffix rules for compound names such as `newPassword`, `refreshToken` or
 * `clientSecret`. `code` is intentionally absent: a suffix rule would also
 * swallow `statusCode` and `errorCode`, which are the useful bits of a request
 * log.
 */
const SENSITIVE_SUFFIXES = [
  'password',
  'passwd',
  'secret',
  'token',
  'apikey',
  'privatekey',
  'credential',
];

export function isSensitiveKey(key: string): boolean {
  const normalized = key.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (SENSITIVE_KEYS.has(normalized)) return true;
  return SENSITIVE_SUFFIXES.some((suffix) => normalized.endsWith(suffix));
}

function truncate(value: string, max = MAX_STRING): string {
  return value.length > max
    ? `${value.slice(0, max)}…(${value.length} chars)`
    : value;
}

/**
 * Deep-copies `value` with credential-bearing fields replaced.
 *
 * Safe on cycles, Errors and class instances: anything that is not a plain
 * object or array is stringified rather than walked.
 *
 * `key` is the field name this value was reached through, when there is one. A
 * `stack` gets the larger budget: cut at 512 chars it stops mid-frame and tells
 * you nothing, which defeats the point of logging it.
 */
export function redact(value: unknown, depth = 0, key?: string): unknown {
  if (value === null || value === undefined) return value;

  if (typeof value === 'string') {
    return truncate(value, key === 'stack' ? MAX_STACK : MAX_STRING);
  }
  if (typeof value === 'number' || typeof value === 'boolean') return value;
  if (typeof value === 'bigint') return value.toString();
  if (typeof value === 'function') return '[function]';
  if (typeof value === 'symbol') return value.toString();

  if (value instanceof Date) return value.toISOString();

  if (value instanceof Error) {
    return {
      name: value.name,
      message: truncate(value.message),
      ...(value.stack ? { stack: truncate(value.stack, MAX_STACK) } : {}),
    };
  }

  if (depth >= MAX_DEPTH) return '[max depth]';

  if (Array.isArray(value)) {
    const items = value
      .slice(0, MAX_ARRAY_ITEMS)
      .map((item) => redact(item, depth + 1));
    if (value.length > MAX_ARRAY_ITEMS) {
      items.push(`…(${value.length - MAX_ARRAY_ITEMS} more)`);
    }
    return items;
  }

  if (typeof value === 'object') {
    const source = value as Record<string, unknown>;
    const result: Record<string, unknown> = {};
    const keys = Object.keys(source);
    for (const key of keys.slice(0, MAX_OBJECT_KEYS)) {
      result[key] = isSensitiveKey(key)
        ? REDACTED
        : redact(source[key], depth + 1, key);
    }
    if (keys.length > MAX_OBJECT_KEYS) {
      result['…'] = `${keys.length - MAX_OBJECT_KEYS} more keys`;
    }
    return result;
  }

  // Only unreachable for exotic host objects; never let it become
  // '[object Object]', which hides what was logged.
  return '[unserialisable]';
}

/** Redacts an Express query object, keeping the key names visible. */
export function redactQuery(
  query: Record<string, unknown> | undefined,
): Record<string, unknown> | undefined {
  if (!query || Object.keys(query).length === 0) return undefined;
  return redact(query) as Record<string, unknown>;
}
