import axios, { AxiosError } from 'axios';

export const axiosInstance = axios.create({
    baseURL: import.meta.env.VITE_API_URL || '',
    withCredentials: true,
    headers: { 'Content-Type': 'application/json' },
});

// The nginx gateway answers 401 for a protected route when the session cookie
// is no longer accepted (expired or revoked). Surface that as a single window
// event so AuthProvider can clear state and bounce to sign-in, regardless of
// which page fired the request. The auth endpoints are excluded: a 401 there
// means "wrong credentials"/"bad token", not "your session just died", and the
// sign-in / verify pages handle those themselves.
const AUTH_PATHS = [
  '/api/auth/signin',
  '/api/auth/signup',
  '/api/auth/2fa',
  '/api/auth/email/',
  '/api/auth/gdpr/',
  '/api/auth/session',
  '/api/auth/signout',
];

export const SERVICE_UNAVAILABLE = 'SERVICE_UNAVAILABLE';

/** The gateway's outage status. Never trust it without the body. */
export const OUTAGE_STATUS = 424;

/** Fallback retry delay, in seconds. RFC 4918 defines no `Retry-After` for 424,
 * so the SPA never reads that header; it uses the body or this constant. */
export const OUTAGE_RETRY_SECONDS = 5;

type OutageEnvelope = {
  ok?: boolean;
  error?: string;
  service?: string;
  message?: string;
  retryAfter?: number;
};

export const isOutageBody = (data: unknown): data is OutageEnvelope => {
  if (!data || typeof data !== 'object') return false;
  const body = data as OutageEnvelope;
  return body.ok === false && body.error === SERVICE_UNAVAILABLE;
};

export const isOutageResponse = (status: number | undefined, data: unknown): boolean =>
  isOutageBody(data) && (status === OUTAGE_STATUS || status === 200);

export const outageRetrySeconds = (data: unknown): number => {
  const body = data as OutageEnvelope | undefined;
  const seconds = Number(body?.retryAfter);
  return Number.isFinite(seconds) && seconds > 0 ? seconds : OUTAGE_RETRY_SECONDS;
};

export const announceOutage = (data: unknown) => {
  // `retryAfter` (seconds) is handed to AuthProvider so its recovery poll can
  // respect it instead of retrying sooner than the service asked for.
  window.dispatchEvent(
    new CustomEvent('db:unavailable', {
      detail: { retryAfter: outageRetrySeconds(data) },
    }),
  );
};

axiosInstance.interceptors.response.use(
  (response) => {
    // Legacy shape: a 200 whose body says the call did not happen. Kept so this
    // bundle keeps working if it is served before the gateway is flipped to 424.
    if (isOutageResponse(response.status, response.data)) {
      announceOutage(response.data);
      // Reject anyway: a caller must never treat an unavailable service as a
      // successful read just because the edge answered 200. The rejection keeps
      // the response attached, so an existing `catch (error)` that inspects
      // error.response.data still sees the body.
      return Promise.reject(
        new AxiosError(
          (response.data as OutageEnvelope).message ??
            'The service is temporarily unavailable',
          'ERR_SERVICE_UNAVAILABLE',
          response.config,
          response.request,
          response,
        ),
      );
    }
    return response;
  },
  (error) => {
    const status = error?.response?.status;
    const url: string = error?.config?.url ?? '';
    const isAuthPath = AUTH_PATHS.some((p) => url.includes(p));
    const data = error?.response?.data;

    // The outage check runs before any generic 4xx handling below: a 424 is a
    // 4xx, and treating it as "your request was wrong" would show a client-error
    // message for a server outage.
    if (isOutageResponse(status, data)) {
      announceOutage(data);
      return Promise.reject(error);
    }

    if (status === 401 && !isAuthPath) {
      window.dispatchEvent(new Event('auth:unauthorized'));
    }
    // A 503 alone does not mean the database is down: study-service also answers
    // 503 for an unconfigured AI key or a provider 429. Gate on the body, which
    // carries either the filter's `code` (service answered directly, e.g.
    // VITE_API_URL pointing at auth-service in dev) or the gateway's `error`.
    if (
      status === 503 &&
      (data?.code === 'DB_UNAVAILABLE' || isOutageBody(data))
    ) {
      announceOutage(data);
    }
    return Promise.reject(error);
  },
);
