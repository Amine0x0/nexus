import {
  announceOutage,
  isOutageResponse,
  outageRetrySeconds,
  SERVICE_UNAVAILABLE,
} from '../auth/axiosInstance';

/**
 * Thrown when a request hit the gateway's outage envelope.
 *
 * Carries the delay the gateway asked for so a caller can render a retry hint
 * without re-reading the body. RFC 4918 defines no `Retry-After` for 424, so
 * this value always comes from the body (or the SPA constant), never the header.
 */
export class OutageError extends Error {
  readonly service?: string;
  readonly retryAfter: number;

  constructor(body: { service?: string; message?: string; retryAfter?: unknown }) {
    super(body.message ?? 'The service is temporarily unavailable');
    this.name = 'OutageError';
    this.service = body.service;
    this.retryAfter = outageRetrySeconds(body);
  }
}

export const isOutageError = (error: unknown): error is OutageError =>
  error instanceof OutageError;

/**
 * `fetch` for the raw-fetch call sites, which do not go through the axios
 * interceptor and so would otherwise read an outage as a success.
 *
 * The gateway answers 424 with the outage envelope. A 424 alone is not enough to
 * call it an outage — an upstream may legitimately answer 424 about a dependency
 * of its own — so the body must carry `ok:false` + `error:"SERVICE_UNAVAILABLE"`.
 *
 * On an outage this announces it (flipping the app-wide waiting screen) and
 * throws `OutageError`. It does NOT retry: a write redirected here never reached
 * the service, and a read must wait for the recovery poll, which is what the
 * waiting screen already drives.
 */
export const apiFetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  const res = await fetch(input, init);
  const contentType = res.headers.get('content-type') ?? '';
  const body = contentType.includes('application/json')
    ? await res.clone().json().catch(() => null)
    : null;
  if (!isOutageResponse(res.status, body)) {
    return res;
  }
  announceOutage(body);
  throw new OutageError(body as { service?: string; message?: string; retryAfter?: unknown });
};

export { SERVICE_UNAVAILABLE };
