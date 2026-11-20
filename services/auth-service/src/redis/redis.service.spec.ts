import { createHash } from 'node:crypto';
import { afterEach, describe, expect, it } from 'vitest';
import { RedisService } from './redis.service.js';
import {
  mxCacheKey,
  profileCacheKey,
  profileCachePrefix,
  sessionCacheKey,
  sessionCacheKeyFromHash,
} from './cache-keys.js';

describe('cache-keys', () => {
  it('keys sessions by the token hash, never the raw token', () => {
    const raw = 'a-raw-session-token';
    const key = sessionCacheKey(raw);
    expect(key).toBe(
      `auth:session:${createHash('sha256').update(raw).digest('hex')}`,
    );
    expect(key).not.toContain(raw);
  });

  it('derives the same key from an already-hashed token', () => {
    const raw = 'a-raw-session-token';
    const hash = createHash('sha256').update(raw).digest('hex');
    expect(sessionCacheKeyFromHash(hash)).toBe(sessionCacheKey(raw));
  });

  it('namespaces profiles and exposes the prefix for bulk invalidation', () => {
    expect(profileCacheKey(42)).toBe('auth:profile:42');
    expect(profileCacheKey(42).startsWith(profileCachePrefix())).toBe(true);
  });

  it('lowercases MX cache keys', () => {
    expect(mxCacheKey('GMAIL.com')).toBe('auth:mx:gmail.com');
  });
});

describe('RedisService (Redis unreachable)', () => {
  let svc: RedisService;

  afterEach(async () => {
    await svc?.onModuleDestroy();
  });

  it('treats every operation as a no-op instead of throwing', async () => {
    // Nothing listens here; the point is that the service degrades instead of
    // failing. No mock: this exercises the real ioredis error path.
    process.env.REDIS_URL = 'redis://127.0.0.1:1';
    svc = new RedisService();
    await svc.onModuleInit();

    await expect(svc.get('k')).resolves.toBeNull();
    await expect(svc.getJson('k')).resolves.toBeNull();
    await expect(svc.set('k', 'v', 5)).resolves.toBeUndefined();
    await expect(svc.del('k')).resolves.toBeUndefined();
    await expect(svc.delByPrefix('auth:')).resolves.toBeUndefined();
    await expect(svc.setJson('k', { a: 1 }, 5)).resolves.toBeUndefined();
  });
});
