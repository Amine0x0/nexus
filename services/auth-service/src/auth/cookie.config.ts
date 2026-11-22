import type { Request } from 'express';

const isProd = process.env.NODE_ENV === 'production';

// Must match SESSION_TTL_MS in auth.service.ts: 2 hours.
const sessionTtlMs = 2 * 60 * 60 * 1000;

export const cookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: 'lax' as const,
  maxAge: sessionTtlMs,
  path: '/',
};
// for 2fa endpoint only
export const TWO_FACTOR_COOKIE = 'pending_2fa';
export const TWO_FACTOR_COOKIE_PATH = '/api/auth/2fa';
export const twoFactorCookieOptions = {
  ...cookieOptions,
  maxAge: 5 * 60 * 1000,
  path: TWO_FACTOR_COOKIE_PATH,
};

export const sessionMeta = (req: Request) => ({
  ip: req.ip,
  userAgent: req.headers['user-agent'],
});
