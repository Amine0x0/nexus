import { describe, expect, it } from 'vitest';
import {
  REDACTED,
  isSensitiveKey,
  redact,
  redactQuery,
} from './log-redactor.js';

describe('isSensitiveKey', () => {
  it('matches credential field names used by this service', () => {
    for (const key of [
      'password',
      'code',
      'token',
      'refreshToken',
      'newPassword',
      'clientSecret',
      'X-Api-Key',
      'authorization',
      'cookie',
    ]) {
      expect(isSensitiveKey(key), key).toBe(true);
    }
  });

  it('leaves ordinary log fields alone', () => {
    for (const key of [
      'email',
      'username',
      'statusCode',
      'errorCode',
      'method',
      'ms',
      'reqId',
    ]) {
      expect(isSensitiveKey(key), key).toBe(false);
    }
  });
});

describe('redact', () => {
  it('masks a signin body without hiding the email', () => {
    const body = { email: 'user@example.com', password: 'hunter2' };
    expect(redact(body)).toEqual({
      email: 'user@example.com',
      password: REDACTED,
    });
  });

  it('masks nested credentials but keeps the surrounding shape', () => {
    const body = {
      username: 'alice',
      twoFactor: { code: '123456', enabled: true },
      tokens: [{ token: 'abc' }],
    };
    const result = redact(body) as Record<string, any>;
    expect(result['twoFactor']).toEqual({ code: REDACTED, enabled: true });
    expect(result['tokens']).toEqual([{ token: REDACTED }]);
  });

  it('does not leak the raw value anywhere in the serialised output', () => {
    const body = {
      email: 'user@example.com',
      password: 'hunter2',
      backupCodes: ['aaaa-bbbb', 'cccc-dddd'],
      nested: { sessionToken: 'deadbeef' },
    };
    const serialised = JSON.stringify(redact(body));
    expect(serialised).not.toContain('hunter2');
    expect(serialised).not.toContain('aaaa-bbbb');
    expect(serialised).not.toContain('deadbeef');
  });

  it('survives cycles and terminates instead of recursing forever', () => {
    const body: Record<string, unknown> = { email: 'a@b.c' };
    body['self'] = body;
    const result = redact(body) as Record<string, any>;
    expect(result['email']).toBe('a@b.c');

    // Walk down until the depth guard fires; the point is that it terminates.
    let node: Record<string, any> = result;
    let depth = 0;
    while (node['self'] !== '[max depth]' && depth < 20) {
      node = node['self'];
      depth += 1;
    }
    expect(node['self']).toBe('[max depth]');
    expect(depth).toBeLessThan(20);
  });

  it('truncates very long strings so one field cannot flood the log', () => {
    const result = redact('x'.repeat(2000)) as string;
    expect(result.length).toBeLessThan(600);
    expect(result).toContain('2000 chars');
  });

  it('renders an Error as name/message rather than an empty object', () => {
    const result = redact(new TypeError('boom')) as Record<string, unknown>;
    expect(result['name']).toBe('TypeError');
    expect(result['message']).toBe('boom');
  });

  it('keeps enough of a stack to be actionable, but still bounds it', () => {
    const error = new Error('deep failure');
    const result = redact(error) as Record<string, unknown>;
    const stack = String(result['stack']);
    expect(stack).toContain('deep failure');
    expect(stack).toContain('at ');
    // Far more than the 512-char string budget, still bounded.
    expect(stack.length).toBeGreaterThan(200);
    expect(stack.length).toBeLessThan(4100);
  });

  it('gives a stack field a bigger budget than an ordinary string', () => {
    const longStack = `${'x'.repeat(3000)}\n    at frame (file.js:1:1)`;
    const result = redact({ stack: longStack }) as Record<string, unknown>;
    expect(String(result['stack']).length).toBeGreaterThan(2000);
  });

  it('serialises a Date instead of dropping it', () => {
    const date = new Date('2026-01-02T03:04:05.000Z');
    expect(redact(date)).toBe('2026-01-02T03:04:05.000Z');
  });
});

describe('redactQuery', () => {
  it('returns undefined for an empty query so it is omitted from the line', () => {
    expect(redactQuery({})).toBeUndefined();
    expect(redactQuery(undefined)).toBeUndefined();
  });

  it('keeps key names and masks sensitive values', () => {
    expect(redactQuery({ token: 'abc', format: 'json' })).toEqual({
      token: REDACTED,
      format: 'json',
    });
  });
});
