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

/**
 * The gateway's outage envelope.
 *
 * A browser logs every non-2xx response in the console and JavaScript cannot
 * suppress that line, so the gateway answers "auth-service or its database is
 * unreachable" with a 200 whose body says the call did not happen:
 *
 *   { "ok": false, "error": "SERVICE_UNAVAILABLE", "service": "auth",
 *     "retryAfter": 5, "message": "..." }
 *
 * The real status is kept in the gateway's access log and in the
 * X-Upstream-Status header. See docs-guides/EDGE-OUTAGE-ENVELOPE.md.
 */
export const SERVICE_UNAVAILABLE = 'SERVICE_UNAVAILABLE';

type OutageEnvelope = {
  ok?: boolean;
  error?: string;
  service?: string;
  message?: string;
  retryAfter?: number;
};

const outageEnvelope = (data: unknown): OutageEnvelope | null => {
  if (!data || typeof data !== 'object') return null;
  const body = data as OutageEnvelope;
  return body.ok === false && body.error === SERVICE_UNAVAILABLE ? body : null;
};

const announceOutage = (envelope: OutageEnvelope) => {
  // `retryAfter` (seconds) is handed to AuthProvider so its recovery poll can
  // respect it instead of retrying sooner than the service asked for.
  window.dispatchEvent(
    new CustomEvent('db:unavailable', {
      detail: { retryAfter: envelope.retryAfter },
    }),
  );
};

axiosInstance.interceptors.response.use(
  (response) => {
    const envelope = outageEnvelope(response.data);
    if (envelope) {
      announceOutage(envelope);
      // Reject anyway: a caller must never treat an unavailable service as a
      // successful read just because the edge answered 200. The rejection keeps
      // the response attached, so an existing `catch (error)` that inspects
      // error.response.data still sees the body.
      return Promise.reject(
        new AxiosError(
          envelope.message ?? 'The service is temporarily unavailable',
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
    if (status === 401 && !isAuthPath) {
      window.dispatchEvent(new Event('auth:unauthorized'));
    }
    // A 503 alone does not mean the database is down: study-service also answers
    // 503 for an unconfigured AI key or a provider 429. Gate the app only on the
    // code the auth-service filter attaches. This branch is the fallback for a
    // 503 that reached the browser without the envelope: VITE_API_URL pointing
    // straight at auth-service in dev, or a location without the outage include.
    const code = error?.response?.data?.code;
    if (status === 503 && code === 'DB_UNAVAILABLE') {
      announceOutage(error.response.data as OutageEnvelope);
    }
    return Promise.reject(error);
  },
);
