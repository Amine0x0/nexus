import AuthSwitchTab from './AuthSwitchTab';
import SignInForm from './SignInForm';
import OAuthButtons from './OAuthButtons';
import CreateAccountForm from './CreateAccountForm';
import AuthFooter from './AuthFooter';
import CheckInboxPanel from './CheckInboxPanel';
import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { axiosInstance } from '../../../api/auth/axiosInstance';
import type { OAuthProvider } from './OAuthButtons';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../../context/auth/AuthContext';
import TwoFactorVerifyForm from './TwoFactorVerifyForm';
import { DbUnavailableScreen } from './DbUnavailableScreen';

type AuthCardProps = {
  activeTab: 'signin' | 'signup';
  onTabChange: (tab: 'signin' | 'signup') => void;
};

export function ErrorBanner({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="flex items-center space-x-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
      <span className="material-symbols-outlined text-base">error</span>
      <span>{message}</span>
    </div>
  );
}
// The outage envelope's retry hint, with a floor so a missing or silly value
// cannot turn the waiting screen into a request loop.
const seederRetrySeconds = (value: unknown): number => {
  const seconds = Number(value);
  return Number.isFinite(seconds) && seconds > 0 ? seconds : 5;
};

const errorMapping: Record<string, string> = {
  github_cancelled: 'GitHub sign-in was cancelled or failed.',
  google_cancelled: 'Google sign-in was cancelled or failed.',
  intra_cancelled: 'Intra42 sign-in was cancelled or failed.',
  oauth_failed: 'Sign-in failed on our side. Please try again.',
  oauth_conflict:
    'This email is already linked to another sign-in method. Use that method instead.',
  account_blocked:
    'This account was deleted and cannot be created again. Contact an administrator if you believe this is a mistake.',
  default: 'Authentication failed. Please try again.',
};

export default function AuthCard({ activeTab, onTabChange }: AuthCardProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  // [fahd] refresh the session to publishes the new userTagId to chat,study.
  const { refresh } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(searchParams.get('error'));
  const [registeredCredentials, setRegisteredCredentials] = useState<{
    email: string;
    password: string;
  } | null>(null);

  // State to track if 2FA code input is required during sign-in
  const [isTwoFactorRequired, setIsTwoFactorRequired] = useState(false);

  // When set, the card is replaced by the "check your inbox" screen. `reason`
  // only changes the wording (signup vs blocked sign-in).
  const [pendingVerification, setPendingVerification] = useState<{
    email: string;
    reason: 'signup' | 'signin';
  } | null>(null);

  // Set when auth-service answers IDENTITY_PENDING: the account is valid but
  // the seeder has not created its workspace rows yet, so entering now would
  // land the user in a workspace where every other service answers 404. The
  // credentials stay in memory and the same sign-in is retried until the
  // projection exists; nothing was signed in, so no cookie is cleared either.
  const [pendingIdentity, setPendingIdentity] = useState<{
    email: string;
    password: string;
    retryAfter: number;
  } | null>(null);
  const [identityChecking, setIdentityChecking] = useState(false);

  // Set when auth-service answers 424 `service:"seeder"`: the user-seeder is
  // down, so no account can be prepared (sign-up) and no pending account can be
  // let in (sign-in). The credentials stay in memory and the same submit is
  // retried until the service answers something else.
  const [pendingSeeder, setPendingSeeder] = useState<{
    action: 'signup' | 'signin';
    username: string;
    email: string;
    password: string;
    retryAfter: number;
  } | null>(null);
  const [seederChecking, setSeederChecking] = useState(false);

  useEffect(() => {
    const errCode = searchParams.get('error');
    if (errCode) {
      const translatedMap: Record<string, string> = {
        github_cancelled: t('auth.errors.githubCancelled', errorMapping.github_cancelled),
        google_cancelled: t('auth.errors.googleCancelled', errorMapping.google_cancelled),
        intra_cancelled: t('auth.errors.intraCancelled', errorMapping.intra_cancelled),
        oauth_failed: t('auth.errors.oauth_failed', errorMapping.oauth_failed),
        oauth_conflict: t('auth.errors.oauth_conflict', errorMapping.oauth_conflict),
        account_blocked: t('auth.errors.account_blocked', errorMapping.account_blocked),
        default: t('auth.errors.default', errorMapping.default),
      };
      setError(translatedMap[errCode] || translatedMap.default);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, t]);

  useEffect(() => {
    if (searchParams.get('2fa') === 'required') {
      setIsTwoFactorRequired(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // `retrying` is a poll (the waiting screen's timer or button): it must not
  // flash the form's spinner, and it is the only path that can repeat.
  const completeSignIn = useCallback(
    async (email: string, password: string, retrying = false) => {
      if (retrying) setIdentityChecking(true);
      else {
        setLoading(true);
        setError(null);
      }
      try {
        const response = await axiosInstance.post('/api/auth/signin', {
          email,
          password,
        });

        // The projection exists: the session is set and the app can mount.
        setPendingIdentity(null);
        setPendingSeeder(null);

        // --- 2FA INTERCEPTION CHECK ---
        if (response.data.isTwoFactorRequired) {
          setIsTwoFactorRequired(true);
          return;
        }

        await refresh();
        navigate('/');
      } catch (err: unknown) {
        if (axios.isAxiosError(err)) {
          const data = err.response?.data as
            | {
                ok?: boolean;
                code?: string;
                error?: string;
                service?: string;
                message?: string;
                retryAfter?: number;
              }
            | undefined;
          // The seeder itself is unreachable: auth answers 424 with
          // `service:"seeder"` instead of the 403 below, so the card can say
          // what is actually down and keep retrying until it is back.
          if (
            data?.ok === false &&
            data?.error === 'SERVICE_UNAVAILABLE' &&
            data?.service === 'seeder'
          ) {
            setPendingIdentity(null);
            setPendingSeeder({
              action: 'signin',
              username: '',
              email,
              password,
              retryAfter: seederRetrySeconds(data.retryAfter),
            });
            setError(null);
            return;
          }
          // Not a failure: the sign-in is valid and only the workspace is
          // missing. Show the waiting screen and ask again after `retryAfter`.
          if (data?.error === 'IDENTITY_PENDING') {
            const seconds = Number(data.retryAfter);
            setPendingIdentity({
              email,
              password,
              retryAfter:
                Number.isFinite(seconds) && seconds > 0 ? seconds : 60,
            });
            setError(null);
            return;
          }
          // The account exists but the email is not confirmed yet: send the user
          // to the resend screen instead of showing a bare error.
          if (data?.code === 'EMAIL_NOT_VERIFIED') {
            setPendingIdentity(null);
            setPendingSeeder(null);
            setPendingVerification({ email, reason: 'signin' });
            return;
          }
          setPendingIdentity(null);
          setPendingSeeder(null);
          setError(
            data?.message ||
              t('auth.errors.signInFailed', 'SignIn Failed, Please try again'),
          );
        } else {
          // A network blip while polling is the same "not yet" as before, so
          // keep waiting instead of dropping the user back on a bare error.
          if (!retrying) {
            setPendingIdentity(null);
            setPendingSeeder(null);
            setError(
              t('auth.errors.networkError', 'An unexpected Network error occurred'),
            );
          }
        }
      } finally {
        if (retrying) setIdentityChecking(false);
        else setLoading(false);
      }
    },
    [navigate, refresh, t],
  );

  const handleSignIn = (email: string, password: string) =>
    void completeSignIn(email, password);

  // Poll the sign-in again while the workspace is being prepared: a 200 is the
  // only signal that the projection exists and the user may enter. A 200 also
  // sets the session cookie, so the user continues without signing in twice.
  useEffect(() => {
    if (!pendingIdentity) return;
    const { email, password, retryAfter } = pendingIdentity;
    const id = window.setInterval(
      () => void completeSignIn(email, password, true),
      Math.max(5, retryAfter) * 1000,
    );
    return () => window.clearInterval(id);
  }, [pendingIdentity, completeSignIn]);

  // `retrying` is the seeder-outage poll: it must not flash the form spinner,
  // and it is the only path that can repeat.
  const register = useCallback(
    async (
      username: string,
      email: string,
      password: string,
      retrying = false,
    ) => {
      if (retrying) setSeederChecking(true);
      else {
        setLoading(true);
        setError(null);
      }

      try {
        await axiosInstance.post('/api/auth/signup', {
          username,
          email,
          password,
        });

        // Signup no longer creates a session (the account is inert until the
        // emailed link is clicked), so there is nothing to refresh here. Show
        // the "check your inbox" screen instead of pre-filling the sign-in
        // form.
        setPendingSeeder(null);
        setRegisteredCredentials(null);
        setPendingVerification({ email, reason: 'signup' });
      } catch (err: unknown) {
        if (axios.isAxiosError(err)) {
          const data = err.response?.data as
            | {
                ok?: boolean;
                error?: string;
                service?: string;
                message?: string | string[];
                retryAfter?: number;
              }
            | undefined;
          const status = err.response?.status ?? 0;
          // The seeder is down: nothing was created, and auth said so with the
          // outage envelope. Show what is actually happening instead of the
          // generic "registration failed", and retry once it is back.
          if (
            data?.ok === false &&
            data?.error === 'SERVICE_UNAVAILABLE' &&
            data?.service === 'seeder'
          ) {
            setPendingSeeder({
              action: 'signup',
              username,
              email,
              password,
              retryAfter: seederRetrySeconds(data.retryAfter),
            });
            setError(null);
            return;
          }
          setPendingSeeder(null);
          // A 4xx message is written for the user ("An account with these
          // details already exists."). Everything else is not: a 5xx body says
          // "Internal server error", which explains nothing, and the gateway's
          // outage envelope is not what the signup form should repeat verbatim.
          const serverMessage = Array.isArray(data?.message)
            ? data.message.join('. ')
            : data?.message;
          if (data?.ok === false && data?.error === 'SERVICE_UNAVAILABLE') {
            setError(
              t(
                'auth.errors.serviceUnavailable',
                'The service is temporarily unavailable. Please try again in a moment.',
              ),
            );
          } else if (status >= 500 || !serverMessage) {
            setError(
              t('auth.errors.regFailed', 'Registration failed. Please try again.'),
            );
          } else {
            setError(serverMessage);
          }
        } else {
          setPendingSeeder(null);
          setError(
            t('auth.errors.networkError', 'An unexpected network error occurred.'),
          );
        }
      } finally {
        if (retrying) setSeederChecking(false);
        else setLoading(false);
      }
    },
    [t],
  );

  const handleRegister = (username: string, email: string, password: string) =>
    void register(username, email, password);

  // Retry the submit that hit the seeder outage, without asking the user to
  // retype anything. Signup creates nothing while the seeder is down, so the
  // retry is the same first attempt, not a duplicate account.
  const retrySeeder = useCallback(() => {
    if (!pendingSeeder) return;
    if (pendingSeeder.action === 'signup') {
      void register(
        pendingSeeder.username,
        pendingSeeder.email,
        pendingSeeder.password,
        true,
      );
      return;
    }
    void completeSignIn(pendingSeeder.email, pendingSeeder.password, true);
  }, [pendingSeeder, register, completeSignIn]);

  // A seeder outage heals by itself, so poll the same submit like the
  // identity-pending card does. The 10s floor keeps a 5s `retryAfter` from
  // turning into a hammer.
  useEffect(() => {
    if (!pendingSeeder) return;
    const id = window.setInterval(
      retrySeeder,
      Math.max(10, pendingSeeder.retryAfter) * 1000,
    );
    return () => window.clearInterval(id);
  }, [pendingSeeder, retrySeeder]);

  const handleOAuth = (provider: OAuthProvider) => {
    const base = import.meta.env.VITE_API_URL || '';
    window.location.href = `${base}/api/auth/${provider}`;
  };

  return (
    <div className="lg:col-span-6 xl:col-span-5 flex items-center justify-center p-space-md sm:p-space-lg lg:p-space-xl bg-bg-surface/70 backdrop-blur-xl">
      <div className="w-full max-w-md flex flex-col space-y-space-md rounded-2xl bg-surface-container/90 p-space-lg sm:p-space-xl border border-outline relative">
        {pendingSeeder ? (
          <DbUnavailableScreen
            variant="seeder"
            framed
            retrying={seederChecking}
            onRetry={retrySeeder}
          />
        ) : pendingIdentity ? (
          <DbUnavailableScreen
            variant="identity"
            framed
            retrying={identityChecking}
            onRetry={() =>
              void completeSignIn(
                pendingIdentity.email,
                pendingIdentity.password,
                true,
              )
            }
          />
        ) : pendingVerification ? (
          <CheckInboxPanel
            email={pendingVerification.email}
            reason={pendingVerification.reason}
            onBackToSignIn={() => {
              setPendingVerification(null);
              setError(null);
              onTabChange('signin');
            }}
          />
        ) : (
          <>
            <AuthSwitchTab activeTab={activeTab} onTabChange={onTabChange} />

            <OAuthButtons onProviderClick={handleOAuth} />

            <div className="relative flex items-center justify-center my-space-xs">
              <div className="w-full h-px bg-surface-container-highest"></div>
              <span className="absolute px-space-sm bg-surface-container text-text-muted font-label-sm text-label-sm uppercase tracking-wider">
                {t('auth.orDeveloperCredentials', 'Or developer credentials')}
              </span>
            </div>

            {/* Conditionally render 2FA code verification view or normal forms */}
            {isTwoFactorRequired ? (
              <TwoFactorVerifyForm
                onSuccess={async () => {
                  await refresh();
                  navigate('/', { replace: true });
                }}
                onBack={() => setIsTwoFactorRequired(false)}
              />
            ) : (
              <>
                {activeTab === 'signin' && (
                  <SignInForm
                    onSubmit={handleSignIn}
                    loading={loading}
                    error={error}
                    initialValues={registeredCredentials}
                  />
                )}

                {activeTab === 'signup' && (
                  <CreateAccountForm onSubmit={handleRegister} loading={loading} error={error} />
                )}
              </>
            )}

            <AuthFooter />
          </>
        )}
      </div>
    </div>
  );
}