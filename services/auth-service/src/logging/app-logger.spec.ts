import { describe, expect, it, vi } from 'vitest';
import { AppLogger } from './app-logger.js';
import type { LogLevel, LoggingOptions } from './logging.options.js';
import { readLoggingOptions } from './logging.options.js';
import { runWithRequestContext } from './request-context.js';

const baseOptions: LoggingOptions = {
  level: 'debug',
  format: 'pretty',
  serviceName: 'auth-service',
  logBody: false,
  logQuery: true,
  skipPaths: ['/api/health'],
};

function capture(options: Partial<LoggingOptions> = {}) {
  const lines: Array<{ line: string; level: LogLevel }> = [];
  const logger = new AppLogger({
    options: { ...baseOptions, ...options },
    write: (line, level) => lines.push({ line, level }),
    color: false,
  });
  return { logger, lines };
}

describe('readLoggingOptions', () => {
  it('defaults to readable debug logs outside production', () => {
    const options = readLoggingOptions({ NODE_ENV: 'development' });
    expect(options.level).toBe('debug');
    expect(options.format).toBe('pretty');
    expect(options.logBody).toBe(false);
  });

  it('defaults to JSON at info in production', () => {
    const options = readLoggingOptions({ NODE_ENV: 'production' });
    expect(options.level).toBe('info');
    expect(options.format).toBe('json');
  });

  it('honours explicit overrides and ignores a bogus level', () => {
    expect(
      readLoggingOptions({ LOG_LEVEL: 'warn', LOG_FORMAT: 'json' }).level,
    ).toBe('warn');
    expect(
      readLoggingOptions({ NODE_ENV: 'production', LOG_LEVEL: 'shout' }).level,
    ).toBe('info');
  });

  it('parses the skip list', () => {
    expect(
      readLoggingOptions({ LOG_SKIP_PATHS: '/api/health, /api/metrics' })
        .skipPaths,
    ).toEqual(['/api/health', '/api/metrics']);
  });
});

describe('AppLogger', () => {
  it('formats a plain Nest log call with its context', () => {
    const { logger, lines } = capture();
    logger.log('hello', 'AuthService');
    expect(lines).toHaveLength(1);
    expect(lines[0]?.line).toContain('INFO ');
    expect(lines[0]?.line).toContain('[AuthService]');
    expect(lines[0]?.line).toContain('hello');
  });

  it('appends structured params as key=value', () => {
    const { logger, lines } = capture();
    logger.log('GET /api/auth/profile', { status: 200, ms: 12 });
    expect(lines[0]?.line).toContain('status=200');
    expect(lines[0]?.line).toContain('ms=12');
  });

  it('tags every line with the ambient request id', () => {
    const { logger, lines } = capture();
    runWithRequestContext({ requestId: 'req-1234' }, () => {
      logger.log('inside');
    });
    expect(lines[0]?.line).toContain('reqId=req-1234');

    logger.log('outside');
    expect(lines[1]?.line).not.toContain('reqId=');
  });

  it('drops lines below the configured level', () => {
    const { logger, lines } = capture({ level: 'warn' });
    logger.debug('nope');
    logger.log('nope');
    logger.warn('yes');
    expect(lines).toHaveLength(1);
    expect(lines[0]?.level).toBe('warn');
  });

  it('routes error to stderr-ish level and keeps the stack out of the message', () => {
    const { logger, lines } = capture();
    logger.error('it broke', new Error('db down'), 'PrismaService');
    expect(lines[0]?.level).toBe('error');
    expect(lines[0]?.line).toContain('[PrismaService]');
    expect(lines[0]?.line).toContain('db down');
  });

  it('emits one JSON object per line in json format', () => {
    const { logger, lines } = capture({ format: 'json' });
    runWithRequestContext({ requestId: 'abc' }, () => {
      logger.log('GET /api/health', { status: 200 });
    });
    const record = JSON.parse(lines[0]!.line) as Record<string, unknown>;
    expect(record['level']).toBe('info');
    expect(record['service']).toBe('auth-service');
    expect(record['message']).toBe('GET /api/health');
    expect(record['reqId']).toBe('abc');
    expect(record['status']).toBe(200);
    expect(typeof record['time']).toBe('string');
  });

  it('redacts credentials that a caller passes as params', () => {
    const { logger, lines } = capture({ format: 'json' });
    logger.log('signin attempt', { email: 'a@b.c', password: 'hunter2' });
    expect(lines[0]?.line).not.toContain('hunter2');
    const record = JSON.parse(lines[0]!.line) as Record<string, unknown>;
    expect(record['email']).toBe('a@b.c');
    expect(record['password']).toBe('[redacted]');
  });

  it('maps Nest log levels through setLogLevels', () => {
    const { logger, lines } = capture({ level: 'verbose' });
    logger.setLogLevels(['error', 'warn']);
    logger.log('dropped');
    logger.warn('kept');
    expect(lines).toHaveLength(1);
    expect(lines[0]?.level).toBe('warn');
  });

  describe('colour', () => {
    // The bug this guards: colour used to be gated on `process.stdout.isTTY`,
    // which is false inside a container because stdout is a pipe. Every line
    // came out plain, while chat_system (no such check) was coloured.
    it('emits ANSI escapes even when stdout is not a TTY', () => {
      const lines: string[] = [];
      const logger = new AppLogger({
        options: { ...baseOptions },
        write: (line) => lines.push(line),
      });
      logger.log('GET /api/auth/session', { status: 200 });
      expect(lines[0]).toContain('\x1b[');
    });

    it('colours the level label, status and message', () => {
      const lines: string[] = [];
      const logger = new AppLogger({
        options: { ...baseOptions },
        write: (line) => lines.push(line),
        color: true,
      });
      logger.log('GET /api/auth/session', { status: 200 });
      const line = lines[0]!;
      expect(line).toContain('\x1b[38;5;114m'); // green: info + 2xx
      expect(line).toContain('status=');
      expect(line).toContain('200');
    });

    it('uses orange for a warning and red for an error', () => {
      const lines: string[] = [];
      const logger = new AppLogger({
        options: { ...baseOptions },
        write: (line) => lines.push(line),
        color: true,
      });
      logger.warn('nope', { status: 401 });
      logger.error('broke', { status: 500 });
      expect(lines[0]).toContain('\x1b[38;5;214m'); // orange: warn + 4xx
      expect(lines[1]).toContain('\x1b[38;5;203m'); // red: error + 5xx
    });

    it('honours NO_COLOR and FORCE_COLOR', () => {
      const render = () => {
        const lines: string[] = [];
        new AppLogger({
          options: { ...baseOptions },
          write: (line) => lines.push(line),
        }).log('plain');
        return lines[0]!;
      };

      vi.stubEnv('NO_COLOR', '1');
      expect(render()).not.toContain('\x1b[');
      vi.unstubAllEnvs();

      vi.stubEnv('FORCE_COLOR', '0');
      expect(render()).not.toContain('\x1b[');
      vi.unstubAllEnvs();

      vi.stubEnv('FORCE_COLOR', '1');
      expect(render()).toContain('\x1b[');
      vi.unstubAllEnvs();
    });

    it('never colours JSON output', () => {
      const lines: string[] = [];
      new AppLogger({
        options: { ...baseOptions, format: 'json' },
        write: (line) => lines.push(line),
        color: true,
      }).log('json');
      expect(lines[0]).not.toContain('\x1b[');
    });
  });
});
