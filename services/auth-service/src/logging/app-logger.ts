import { Injectable } from '@nestjs/common';
import type { LoggerService, LogLevel as NestLogLevel } from '@nestjs/common';
import { redact } from './log-redactor.js';
import type { LogFormat, LoggingOptions, LogLevel } from './logging.options.js';
import { LOGGING_OPTIONS } from './logging.options.js';
import { currentRequestContext } from './request-context.js';

/** Lower weight = more severe. A configured level prints itself and above. */
const LEVEL_WEIGHT: Record<LogLevel, number> = {
  error: 0,
  warn: 1,
  info: 2,
  debug: 3,
  verbose: 4,
};

const LEVEL_LABEL: Record<LogLevel, string> = {
  error: 'ERROR',
  warn: 'WARN ',
  info: 'INFO ',
  debug: 'DEBUG',
  verbose: 'TRACE',
};

/**
 * 256-colour codes, because the 16-colour palette has no orange: `\x1b[33m` is
 * yellow, which is easy to confuse with the green "ok" line at a glance. These
 * are the same tones chat_system's Nest logger shows, with an explicit orange
 * for warnings.
 */
const COLOR: Record<LogLevel, string> = {
  error: '\x1b[38;5;203m', // red
  warn: '\x1b[38;5;214m', // orange
  info: '\x1b[38;5;114m', // green
  debug: '\x1b[38;5;141m', // magenta
  verbose: '\x1b[38;5;245m', // grey
};

const RESET = '\x1b[0m';
const BOLD = '\x1b[1m';
const DIM = '\x1b[38;5;245m';
const CONTEXT_COLOR = '\x1b[38;5;110m';

/** A status code is the fastest thing to scan for, so colour it by class. */
function statusColor(status: number): string {
  if (status >= 500) return '\x1b[38;5;203m'; // red
  if (status >= 400) return '\x1b[38;5;214m'; // orange
  if (status >= 300) return '\x1b[38;5;180m'; // cyan-ish
  return '\x1b[38;5;114m'; // green
}

/**
 * Whether to emit ANSI escapes.
 *
 * `isTTY` is deliberately NOT consulted. Inside a container stdout is a pipe, so
 * `isTTY` is false even though `docker compose logs -f` renders the escapes in
 * the operator's terminal — that is exactly why this service looked flat white
 * while chat_system (whose logger never checks `isTTY`) was coloured. Follow the
 * NO_COLOR/FORCE_COLOR conventions instead, so a redirect to a file can still be
 * made plain.
 */
function resolveColor(format: LogFormat, env: NodeJS.ProcessEnv): boolean {
  if (format === 'json') return false;
  const force = env.FORCE_COLOR;
  if (force !== undefined && force !== '') {
    return force !== '0' && force.toLowerCase() !== 'false';
  }
  const noColor = env.NO_COLOR;
  if (noColor !== undefined && noColor !== '') return false;
  return true;
}

/** Nest's `Logger` maps onto these; `log` is `info` and `fatal` is `error`. */
const NEST_LEVEL_MAP: Record<string, LogLevel> = {
  log: 'info',
  info: 'info',
  error: 'error',
  fatal: 'error',
  warn: 'warn',
  debug: 'debug',
  verbose: 'verbose',
  trace: 'verbose',
};

type Meta = Record<string, unknown>;

export interface AppLoggerDeps {
  options: LoggingOptions;
  /** Sink for a finished line. Defaults to stdout/stderr; tests capture it. */
  write?: (line: string, level: LogLevel) => void;
  /** Forces colours off. Defaults to auto-detect (TTY, NO_COLOR, json). */
  color?: boolean;
}

/**
 * Application logger.
 *
 * Drop-in replacement for Nest's `Logger`: it implements `LoggerService`, so
 * `app.useLogger(app.get(AppLogger))` routes every `new Logger(X).log(...)`
 * call in the codebase through it and the existing call sites need no change.
 *
 * Two output shapes:
 * - `pretty` for a terminal (`make dev-logs auth-service`)
 * - `json` for a log collector
 *
 * Every line carries the request id of the request being handled, when there
 * is one, so lines from different requests can be separated in a busy log.
 */
@Injectable()
export class AppLogger implements LoggerService {
  private readonly options: LoggingOptions;
  private readonly sink: (line: string, level: LogLevel) => void;
  private readonly useColor: boolean;
  private threshold: number;

  constructor(deps: AppLoggerDeps) {
    this.options = deps.options;
    this.sink = deps.write ?? ((line, level) => defaultSink(line, level));
    this.threshold = LEVEL_WEIGHT[this.options.level];
    this.useColor =
      deps.color ?? resolveColor(this.options.format, process.env);
  }

  log(message: unknown, ...optionalParams: unknown[]): void {
    this.emit('info', message, optionalParams);
  }

  error(message: unknown, ...optionalParams: unknown[]): void {
    this.emit('error', message, optionalParams);
  }

  warn(message: unknown, ...optionalParams: unknown[]): void {
    this.emit('warn', message, optionalParams);
  }

  debug(message: unknown, ...optionalParams: unknown[]): void {
    this.emit('debug', message, optionalParams);
  }

  verbose(message: unknown, ...optionalParams: unknown[]): void {
    this.emit('verbose', message, optionalParams);
  }

  fatal(message: unknown, ...optionalParams: unknown[]): void {
    this.emit('error', message, optionalParams);
  }

  setLogLevels(levels: NestLogLevel[]): void {
    const mapped = levels
      .map((level) => NEST_LEVEL_MAP[level])
      .filter((level): level is LogLevel => level !== undefined);
    if (mapped.length === 0) return;
    // The threshold is the least severe enabled level: `['error','warn']` must
    // still print warnings, so take the max weight, not the min.
    this.threshold = Math.max(...mapped.map((level) => LEVEL_WEIGHT[level]));
  }

  isLevelEnabled(level: LogLevel): boolean {
    return LEVEL_WEIGHT[level] <= this.threshold;
  }

  private emit(
    level: LogLevel,
    message: unknown,
    optionalParams: unknown[],
  ): void {
    if (!this.isLevelEnabled(level)) return;

    const { text, context, meta } = this.splitArgs(message, optionalParams);
    this.sink(this.render(level, text, context, meta), level);
  }

  /**
   * Nest passes the logger's context as a trailing string and, in v12, plain
   * objects as structured params. Replicates that split so `new Logger('X')`
   * calls land in the `context` column rather than the message.
   */
  private splitArgs(
    message: unknown,
    optionalParams: unknown[],
  ): { text: string; context: string; meta: Meta } {
    const args = [message, ...optionalParams];
    let context = 'App';
    let rest = args;

    const last = args[args.length - 1];
    if (args.length > 1 && typeof last === 'string') {
      context = last;
      rest = args.slice(0, -1);
    }

    const [head, ...tail] = rest;
    const meta: Meta = {};
    const extras: string[] = [];

    for (const item of tail) {
      if (isPlainObject(item)) {
        Object.assign(meta, item);
      } else if (item !== undefined && item !== null) {
        extras.push(stringify(item));
      }
    }

    const text = [stringify(head), ...extras].filter(Boolean).join(' ');
    return { text, context, meta };
  }

  private render(
    level: LogLevel,
    message: string,
    context: string,
    meta: Meta,
  ): string {
    const requestContext = currentRequestContext();
    const reqId = requestContext?.requestId;
    const userId = requestContext?.userId;

    const payload: Meta = { ...meta };
    if (reqId) payload['reqId'] = reqId;
    if (userId !== undefined) payload['userId'] = userId;

    const redacted = redact(payload) as Meta;

    return this.options.format === 'json'
      ? this.renderJson(level, message, context, redacted)
      : this.renderPretty(level, message, context, redacted);
  }

  private renderJson(
    level: LogLevel,
    message: string,
    context: string,
    meta: Meta,
  ): string {
    const record: Meta = {
      time: new Date().toISOString(),
      level,
      service: this.options.serviceName,
      context,
      message,
      ...meta,
    };
    return JSON.stringify(record);
  }

  private renderPretty(
    level: LogLevel,
    message: string,
    context: string,
    meta: Meta,
  ): string {
    const time = new Date().toISOString().slice(11, 23);
    const label = LEVEL_LABEL[level];

    if (!this.useColor) {
      const plainFields = Object.entries(meta)
        .map(([key, value]) => `${key}=${formatValue(value)}`)
        .join(' ');
      const head = `${time} ${label} [${context}]`;
      return plainFields
        ? `${head} ${message} ${plainFields}`
        : `${head} ${message}`;
    }

    const head = `${DIM}${time}${RESET} ${COLOR[level]}${BOLD}${label}${RESET} ${CONTEXT_COLOR}[${context}]${RESET}`;

    const fields = Object.entries(meta)
      .map(([key, value]) => {
        const rendered = formatValue(value);
        // `status` is the one field an operator scans for: green 2xx, orange
        // 4xx, red 5xx, so a failing request is visible without reading the line.
        if (key === 'status' && typeof value === 'number') {
          return `${DIM}${key}=${RESET}${statusColor(value)}${rendered}${RESET}`;
        }
        return `${DIM}${key}=${RESET}${rendered}`;
      })
      .join(' ');

    const body = `${BOLD}${message}${RESET}`;
    return fields ? `${head} ${body} ${fields}` : `${head} ${body}`;
  }
}

function defaultSink(line: string, level: LogLevel): void {
  if (level === 'error') process.stderr.write(`${line}\n`);
  else process.stdout.write(`${line}\n`);
}

function isPlainObject(value: unknown): value is Meta {
  if (typeof value !== 'object' || value === null) return false;
  const prototype = Object.getPrototypeOf(value) as object | null;
  return prototype === Object.prototype || prototype === null;
}

function stringify(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value instanceof Error) return `${value.name}: ${value.message}`;
  if (typeof value === 'object' && value !== null) {
    try {
      return JSON.stringify(redact(value));
    } catch {
      return '[unserialisable]';
    }
  }
  return String(value);
}

function formatValue(value: unknown): string {
  if (typeof value === 'string') {
    return /[\s"]/.test(value) ? JSON.stringify(value) : value;
  }
  if (value === null || value === undefined) return String(value);
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  if (typeof value === 'bigint') return value.toString();
  try {
    return JSON.stringify(value) ?? '[unserialisable]';
  } catch {
    return '[unserialisable]';
  }
}

export type { LogFormat, LoggingOptions, LogLevel };
export { LOGGING_OPTIONS };
