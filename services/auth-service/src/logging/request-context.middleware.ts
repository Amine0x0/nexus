import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { runWithRequestContext } from './request-context.js';

export const REQUEST_ID_HEADER = 'x-request-id';

const INBOUND_ID = /^[A-Za-z0-9._-]{8,64}$/;

/**
 * Establishes the request id that every log line for this request carries, and
 * echoes it back in `x-request-id` so a browser or the gateway can quote it.
 *
 * An inbound id is honoured only when it is short and well-formed: it ends up
 * in log output, so an attacker-supplied newline or 10KB string must not be
 * able to forge log lines.
 *
 * Registered with `app.use` before the router, so it wraps guards, pipes,
 * interceptors and controllers alike — the id exists even for a request that
 * is rejected by the rate limiter.
 */
export function requestContextMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const inbound = req.headers[REQUEST_ID_HEADER];
  const candidate = Array.isArray(inbound) ? inbound[0] : inbound;
  const requestId =
    candidate && INBOUND_ID.test(candidate) ? candidate : randomUUID();

  res.setHeader(REQUEST_ID_HEADER, requestId);

  runWithRequestContext(
    { requestId, method: req.method, url: req.originalUrl ?? req.url },
    next,
  );
}
