import type { NextFunction, Request, Response } from 'express';
import { describe, expect, it } from 'vitest';
import {
  REQUEST_ID_HEADER,
  requestContextMiddleware,
} from './request-context.middleware.js';
import { currentRequestContext } from './request-context.js';

function fakeReq(headers: Record<string, unknown>): Request {
  return {
    headers,
    method: 'GET',
    originalUrl: '/api/auth/session',
  } as unknown as Request;
}

function fakeRes() {
  const headers: Record<string, string> = {};
  const res = {
    setHeader: (name: string, value: string) => {
      headers[name] = value;
    },
  } as unknown as Response;
  return { res, headers };
}

describe('requestContextMiddleware', () => {
  it('issues a uuid and echoes it back when there is no inbound id', () => {
    const { res, headers } = fakeRes();
    let seen: string | undefined;

    requestContextMiddleware(fakeReq({}), res, (() => {
      seen = currentRequestContext()?.requestId;
    }) as NextFunction);

    expect(seen).toMatch(/^[0-9a-f-]{36}$/);
    expect(headers[REQUEST_ID_HEADER]).toBe(seen);
  });

  it('reuses a well-formed inbound id from the gateway', () => {
    const { res, headers } = fakeRes();
    let seen: string | undefined;

    requestContextMiddleware(
      fakeReq({ [REQUEST_ID_HEADER]: 'gateway-abc-123' }),
      res,
      (() => {
        seen = currentRequestContext()?.requestId;
      }) as NextFunction,
    );

    expect(seen).toBe('gateway-abc-123');
    expect(headers[REQUEST_ID_HEADER]).toBe('gateway-abc-123');
  });

  it('rejects an inbound id containing a newline, so it cannot forge log lines', () => {
    const { res } = fakeRes();
    let seen: string | undefined;

    requestContextMiddleware(
      fakeReq({ [REQUEST_ID_HEADER]: 'a\nINFO 12:00:00 forged [Auth] ok' }),
      res,
      (() => {
        seen = currentRequestContext()?.requestId;
      }) as NextFunction,
    );

    expect(seen).not.toContain('\n');
    expect(seen).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('rejects an oversized inbound id', () => {
    const { res } = fakeRes();
    let seen: string | undefined;

    requestContextMiddleware(
      fakeReq({ [REQUEST_ID_HEADER]: 'a'.repeat(200) }),
      res,
      (() => {
        seen = currentRequestContext()?.requestId;
      }) as NextFunction,
    );

    expect(seen).toMatch(/^[0-9a-f-]{36}$/);
  });
});
