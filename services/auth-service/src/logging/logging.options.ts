export type LogLevel = 'error' | 'warn' | 'info' | 'debug' | 'verbose';

export type LogFormat = 'json' | 'pretty';

export interface LoggingOptions {
  level: LogLevel;
  format: LogFormat;
  serviceName: string;
  /** Log request bodies. Off by default: auth bodies carry credentials. */
  logBody: boolean;
  /** Log query strings. Values for sensitive keys are redacted either way. */
  logQuery: boolean;
  /** Paths excluded from request logging, e.g. the container healthcheck. */
  skipPaths: string[];
}

export const LOGGING_OPTIONS = Symbol('LOGGING_OPTIONS');

const LEVELS: readonly LogLevel[] = [
  'error',
  'warn',
  'info',
  'debug',
  'verbose',
];

const isLevel = (value: string): value is LogLevel =>
  (LEVELS as readonly string[]).includes(value);

/**
 * Reads logging configuration from the environment.
 *
 * Defaults are chosen for the dev stack: human-readable lines at `debug`, so
 * `make dev-logs auth-service` is readable. Production flips to JSON at `info`
 * because a container's stdout is collected by something that parses it.
 */
export function readLoggingOptions(
  env: NodeJS.ProcessEnv = process.env,
): LoggingOptions {
  const isProduction = env.NODE_ENV === 'production';

  const rawLevel = (env.LOG_LEVEL ?? '').toLowerCase();
  const level: LogLevel = isLevel(rawLevel)
    ? rawLevel
    : isProduction
      ? 'info'
      : 'debug';

  const rawFormat = (env.LOG_FORMAT ?? '').toLowerCase();
  const format: LogFormat =
    rawFormat === 'json' || rawFormat === 'pretty'
      ? rawFormat
      : isProduction
        ? 'json'
        : 'pretty';

  return {
    level,
    format,
    serviceName: env.LOG_SERVICE_NAME ?? 'auth-service',
    logBody: env.LOG_HTTP_BODY === 'true',
    logQuery: env.LOG_HTTP_QUERY !== 'false',
    skipPaths: (env.LOG_SKIP_PATHS ?? '/api/health')
      .split(',')
      .map((path) => path.trim())
      .filter(Boolean),
  };
}
