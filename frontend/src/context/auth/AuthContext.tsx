import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { axiosInstance } from '../../api/auth/axiosInstance';
import type { AuthUser } from '../../types/auth/auth';
import { DbUnavailableScreen } from '../../Pages/auth/components/DbUnavailableScreen';

// importing the setter setUserTag to bypass the authentication at the liveStudyRoomsPage
import { setUserTag } from '../../Pages/chat/liveStudyRoomsPage/api/chatApi';

type AuthContextValue = {
  user: AuthUser | null;
  loading: boolean;
  // True while the database is unreachable. The provider renders a waiting
  // screen instead of the route tree so ProtectedRoute cannot bounce a user
  // whose session is still valid.
  dbDown: boolean;
  // Absolute session deadline in epoch ms, or null when signed out. The expiry
  // dialog counts down to this value.
  expiresAt: number | null;
  refresh: () => Promise<AuthUser | null>;
  // Rotate the session so it lives for a fresh TTL. Resolves to the new
  // deadline, or null if the session was already gone.
  extendSession: () => Promise<number | null>;
  logout: () => Promise<void>;
};

const DB_RECOVERY_POLL_MS = 5000;

// Ceiling for the retry backoff (5s, 10s, 20s, then every 30s). A tab left open
// through a long outage must not keep asking every 5s: each retry is a failed
// request the browser logs in the console, and each one takes a connection
// attempt from a pool sized for five.
const DB_RECOVERY_POLL_MAX_MS = 30_000;

// 503 + DB_UNAVAILABLE is the auth filter's marker. 502/504 mean the gateway
// could not reach auth-service at all (restart, crash, redeploy) — the same
// situation from the user's side, and never a reason to forget a session that
// is very likely still valid.
const isDbUnavailable = (error: unknown): boolean => {
  const response = (
    error as {
      response?: {
        status?: number;
        data?: { code?: string; ok?: boolean; error?: string };
      };
    }
  )?.response;
  const data = response?.data;
  // The gateway's outage envelope. Body-first on purpose: the gateway answers
  // 424 now, but a 424 from an upstream about its own dependency must not be
  // read as our outage, and this bundle also has to accept the legacy 200
  // envelope during the two-step rollout. See
  // docs-guides/DECISION-424-UPSTREAM-OUTAGE.md.
  if (data?.ok === false && data?.error === 'SERVICE_UNAVAILABLE') return true;
  // No bare `status === 424` here on purpose: our envelope always carries the
  // body above, and a 424 without it is some upstream's own answer about its own
  // dependency, which must not be read as our outage. 502/504 are status-only
  // because in that case the gateway itself did not answer, so there is no body.
  return (
    data?.code === 'DB_UNAVAILABLE' ||
    response?.status === 502 ||
    response?.status === 504
  );
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [dbDown, setDbDown] = useState(false);
  const [retrying, setRetrying] = useState(false);
  // Guard so the timer and the “Retry now” button never overlap requests, plus
  // the backoff state both of them share.
  const pollInFlight = useRef(false);
  const pollDelay = useRef(DB_RECOVERY_POLL_MS);
  const nextPollAt = useRef(0);
  // Floor the service asked for via Retry-After / `retryAfter` in the envelope.
  // The backoff still grows on its own; this only stops us asking again sooner
  // than auth-service said it could answer.
  const retryFloor = useRef(0);

  const refresh = useCallback(async () => {
    try {
      const { data } = await axiosInstance.get('/api/auth/session');
      setUser(data.user);
      setExpiresAt(data.user?.userTagId ? (data.expiresAt ?? null) : null);
      if (data.user?.userTagId)
        setUserTag(data.user.userTagId);
      // Cleared only on a successful read, so the waiting screen does not flash
      // /auth for one frame between recovery and the profile arriving.
      retryFloor.current = 0;
      setDbDown(false);
      return data.user as AuthUser;
    } catch (error) {
      if (isDbUnavailable(error)) {
        // The session is still valid; the database just cannot answer. Keep the
        // user object and let the provider show the waiting screen.
        setDbDown(true);
        return null;
      }
      setUser(null);
      setExpiresAt(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);
  // One recovery attempt at a time, shared by the automatic retry and the
  // button on the waiting screen, so a click cannot stack a second session read
  // on top of the automatic one.
  const pollOnce = useCallback(async () => {
    if (pollInFlight.current || document.hidden) return;
    pollInFlight.current = true;
    setRetrying(true);
    try {
      await refresh();
    } finally {
      pollInFlight.current = false;
      setRetrying(false);
      // Back off even when the read succeeded: `dbDown` just flipped to false
      // and the effect below resets this on its next run.
      pollDelay.current = Math.min(
        pollDelay.current * 2,
        DB_RECOVERY_POLL_MAX_MS,
      );
      nextPollAt.current =
        Date.now() + Math.max(pollDelay.current, retryFloor.current);
    }
  }, [refresh]);

  // Manual retry from the waiting screen: drop the backoff so the click is
  // honoured now instead of after the current delay.
  const retryNow = useCallback(() => {
    pollDelay.current = DB_RECOVERY_POLL_MS;
    nextPollAt.current = Date.now();
    void pollOnce();
  }, [pollOnce]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // While the database is down, re-run the session read on a backing-off timer.
  // Readiness is what flips, so a successful read is the only signal that the
  // outage ended and the route tree may mount again. A hidden tab does not poll:
  // the retry would only add console noise and take a connection nobody is
  // waiting for, and coming back to the tab triggers an immediate attempt.
  useEffect(() => {
    pollDelay.current = DB_RECOVERY_POLL_MS;
    if (!dbDown) return;
    nextPollAt.current = Date.now() + DB_RECOVERY_POLL_MS;

    const id = window.setInterval(() => {
      if (Date.now() >= nextPollAt.current) void pollOnce();
    }, 1_000);
    const onVisibilityChange = () => {
      if (!document.hidden) nextPollAt.current = Date.now();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [dbDown, pollOnce]);

  const extendSession = useCallback(async () => {
    try {
      const { data } = await axiosInstance.post('/api/auth/session/refresh');
      const next = (data?.expiresAt as number) ?? null;
      setExpiresAt(next);
      return next;
    } catch {
      return null;
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await axiosInstance.post('/api/auth/signout');
    } catch {
      // The local session is cleared either way; a failed sign-out request must
      // not leave a stale user or write an avoidable console error.
    } finally {
      setUser(null);
      setExpiresAt(null);
      setUserTag(null);
      navigate('/auth', { replace: true });
    }
  }, [navigate]);

  // Backstop for the countdown: any protected API call that comes back 401
  // means the server no longer accepts the cookie (expired, revoked, or the
  // timer and the server disagreed). Bounce to sign-in immediately. The
  // interceptor excludes the auth endpoints, so a wrong password is not treated
  // as an expired session.
  useEffect(() => {
    const onUnauthorized = () => {
      setUser(null);
      setExpiresAt(null);
      setUserTag(null);
      navigate('/auth', { replace: true });
    };
    window.addEventListener('auth:unauthorized', onUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', onUnauthorized);
  }, [navigate]);

  // Any protected call answered 424 + SERVICE_UNAVAILABLE flips the gate, but
  // only when the outage is app-wide (auth-service itself). A per-service
  // outage is that panel's problem: flipping the gate for it would replace a
  // working workspace with a waiting screen that can never clear, because the
  // session poll clears the flag and the panel's next fetch sets it again.
  // Recovery is still driven by the polling effect above, which only clears
  // dbDown on a successful session read.
  useEffect(() => {
    const onDbUnavailable = (event: Event) => {
      const detail = (event as CustomEvent<{ retryAfter?: unknown; appWide?: boolean }>)
        .detail;
      if (!detail?.appWide) return;
      const seconds = Number(detail.retryAfter);
      if (Number.isFinite(seconds) && seconds > 0)
        retryFloor.current = seconds * 1000;
      setDbDown(true);
    };
    window.addEventListener('db:unavailable', onDbUnavailable);
    return () => window.removeEventListener('db:unavailable', onDbUnavailable);
  }, []);

  const value = useMemo(
    () => ({ user, loading, dbDown, expiresAt, refresh, extendSession, logout }),
    [user, loading, dbDown, expiresAt, refresh, extendSession, logout],
  );


  // Replacing children is what makes this airtight: while dbDown, the router
  // never mounts, so ProtectedRoute cannot redirect to /auth and the session
  // survives the outage. `loading` keeps its real meaning.
  if (dbDown)
    return <DbUnavailableScreen onRetry={retryNow} retrying={retrying} />;

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
