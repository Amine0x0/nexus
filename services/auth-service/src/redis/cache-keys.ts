import { createHash } from 'node:crypto';

/**
 * Cache key builders shared across auth providers. Kept in one place so an
 * invalidation in one service (e.g. 2FA toggle) always targets the exact key a
 * read in another service (e.g. profile) populated.
 */

const PROFILE_PREFIX = 'auth:profile:';

const SESSION_PREFIX = 'auth:session:';

/** Key by the token HASH, never the raw cookie value. */
export const sessionCacheKey = (token: string) =>
  `${SESSION_PREFIX}${createHash('sha256').update(token).digest('hex')}`;

/** Same key from an already-hashed token (the value stored in `auth.sessions`),
 *  so a bulk delete can evict cache entries without the raw tokens. */
export const sessionCacheKeyFromHash = (tokenHash: string) =>
  `${SESSION_PREFIX}${tokenHash}`;

export const profileCacheKey = (userId: number) => `${PROFILE_PREFIX}${userId}`;

/** Prefix used with delByPrefix to clear a user's cached profile. */
export const profileCachePrefix = () => PROFILE_PREFIX;

export const mxCacheKey = (domain: string) => `auth:mx:${domain.toLowerCase()}`;
