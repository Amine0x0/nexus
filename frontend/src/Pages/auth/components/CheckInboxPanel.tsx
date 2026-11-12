import { useEffect, useState } from 'react';
import { resendVerification } from '../../../api/auth/emailApi';
import { ErrorBanner } from './AuthCard';

type CheckInboxPanelProps = {
  email: string;
  reason?: 'signup' | 'signin';
  onBackToSignIn: () => void;
};

 
export default function CheckInboxPanel({ email, reason = 'signup', onBackToSignIn }: CheckInboxPanelProps) {
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(0);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  const handleResend = async () => {
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      const { message } = await resendVerification(email);
      setNotice(message);
      setCountdown(60);
    } catch {
      setError('Could not resend right now. Please try again in a moment.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col space-y-space-md text-center">
      <div className="flex flex-col items-center gap-3 pt-2">
        <span className="material-symbols-outlined text-5xl text-primary">outgoing_mail</span>
        <h2 className="font-headline-md text-headline-md text-text-main font-semibold">
          Check your inbox
        </h2>
        <p className="font-body-md text-body-md text-text-muted">
          {reason === 'signin' ? (
            <>
              Your email is not verified yet. Use the resend button below if you need a new
              confirmation link for <span className="font-semibold text-text-main">{email}</span>.
            </>
          ) : (
            <>
              We sent a confirmation link to{' '}
              <span className="font-semibold text-text-main">{email}</span>. Click it to activate
              your account, then sign in.
            </>
          )}
        </p>
      </div>

      <ErrorBanner message={error} />

      {notice && !error && (
        <div className="flex items-center justify-center gap-2 p-3 rounded-xl bg-secondary/10 border border-secondary/20 text-secondary text-sm">
          <span className="material-symbols-outlined text-base">check_circle</span>
          <span>{notice}</span>
        </div>
      )}

      <div className="flex flex-col gap-2 pt-1">
        <button
          type="button"
          onClick={handleResend}
          disabled={loading || countdown > 0}
          className="auth-submit-button"
        >
          <span className="material-symbols-outlined text-headline-sm">
            {loading ? 'progress_activity' : 'refresh'}
          </span>
          <span>
            {countdown > 0
              ? `Resend in ${countdown}s`
              : loading
                ? 'Resending…'
                : 'Resend verification email'}
          </span>
        </button>

        <button
          type="button"
          onClick={onBackToSignIn}
          className="text-text-muted hover:text-text-main text-sm font-medium transition-colors"
        >
          Back to sign in
        </button>
      </div>
    </div>
  );
}
