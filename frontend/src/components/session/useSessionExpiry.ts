import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../context/auth/AuthContext';

export const WARN_BEFORE_MS = 60_000;

export type SessionExpiryState = {
  isWarning: boolean;
  secondsLeft: number;
  staySignedIn: () => Promise<boolean>;
};

export function useSessionExpiry(): SessionExpiryState {
  const { user, expiresAt, extendSession, logout } = useAuth();
  const [now, setNow] = useState(() => Date.now());
  // Guard so the redirect fires once even if several ticks land in the same
  // second after the deadline.
  const redirecting = useRef(false);

  useEffect(() => {
    if (!user || !expiresAt) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [user, expiresAt]);

  const msLeft = expiresAt ? expiresAt - now : Number.POSITIVE_INFINITY;
  const secondsLeft = Math.max(0, Math.ceil(msLeft / 1000));

  // Deadline passed: clear the dead session and go to sign-in. Done in an
  // effect (not during render) so it runs after commit.
  useEffect(() => {
    if (!user || !expiresAt) return;
    if (msLeft > 0 || redirecting.current) return;
    redirecting.current = true;
    void logout();
  }, [user, expiresAt, msLeft, logout]);

  const staySignedIn = async () => {
    const next = await extendSession();
    if (next) {
      setNow(Date.now());
      return true;
    }
    // Refresh failed: the session is already gone server-side.
    void logout();
    return false;
  };

  return {
    isWarning:
      Boolean(user) &&
      Boolean(expiresAt) &&
      msLeft <= WARN_BEFORE_MS &&
      msLeft > 0,
    secondsLeft,
    staySignedIn,
  };
}
