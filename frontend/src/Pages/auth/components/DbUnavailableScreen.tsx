import { useTranslation } from 'react-i18next';

type DbUnavailableScreenProps = {
  // Fires a read immediately instead of waiting for the next automatic attempt.
  // Optional so the screen still renders on its own.
  onRetry?: () => void;
  // True while a retry is in flight, so the button cannot be clicked twice and
  // the status line says it is actually asking.
  retrying?: boolean;
  // What is being waited for:
  //  - 'db': the database/auth-service is unreachable (session still valid).
  //  - 'identity': the account exists but its workspace rows are not projected
  //    into the other services yet (sign-in answered IDENTITY_PENDING).
  //  - 'seeder': the service that projects accounts (user-seeder) is down, so
  //    auth answered 424 `service:"seeder"` instead of a 403/201.
  // Same screen and same retry behaviour, different wording.
  variant?: 'db' | 'identity' | 'seeder';
  // The default fills the viewport because AuthProvider renders it in place of
  // the router. `framed` keeps the same block but sizes it for a card, e.g. the
  // sign-in card, where a full-page wrapper would break the layout.
  framed?: boolean;
};

/**
 * Shown instead of the app while a temporary, self-healing state is resolved.
 *
 * - Database variant: rendered by AuthProvider in place of its children, so the
 *   router never mounts and ProtectedRoute cannot redirect to /auth while the
 *   session is still valid.
 * - Identity variant: rendered by the sign-in card while auth-service reports
 *   that the user's projection does not exist yet, so the user never enters a
 *   workspace where every other service answers 404.
 *
 * Neither state is a bug: it says so, retries on a backoff, and lets the user
 * ask again without reloading the page.
 */
export function DbUnavailableScreen({
  onRetry,
  retrying = false,
  variant = 'db',
  framed = false,
}: DbUnavailableScreenProps) {
  const { t } = useTranslation();
  const keys =
    variant === 'seeder'
      ? {
          icon: 'cloud_off',
          title: t(
            'seederOutage.title',
            'The account service is unavailable',
          ),
          body: t(
            'seederOutage.body',
            "We can't reach the service that prepares accounts right now. Nothing was changed. This page will continue on its own as soon as it is back.",
          ),
          retrying: t('seederOutage.checking', 'Checking again…'),
          waiting: t('seederOutage.retrying', 'Waiting for the account service…'),
          retry: t('seederOutage.retry', 'Try again'),
        }
      : variant === 'identity'
        ? {
            icon: 'hourglass_top',
            title: t('identityPending.title', 'Your workspace is being prepared'),
            body: t(
              'identityPending.body',
              "We're setting up your account in the other services. This page will continue on its own — you do not need to sign in again.",
            ),
            retrying: t('identityPending.checking', 'Checking again…'),
            waiting: t('identityPending.retrying', 'Preparing your workspace…'),
            retry: t('identityPending.retry', 'Try again'),
          }
        : {
            icon: 'database',
            title: t('dbUnavailable.title', 'Database is recovering'),
            body: t(
              'dbUnavailable.body',
              "We can't reach the database right now. This page will continue on its own as soon as it is back.",
            ),
            retrying: t('dbUnavailable.checking', 'Checking again…'),
            waiting: t('dbUnavailable.retrying', 'Waiting for the database…'),
            retry: t('dbUnavailable.retry', 'Try again'),
          };

  return (
    <div
      className={
        framed
          ? 'grid place-items-center py-10'
          : 'grid min-h-screen place-items-center bg-app px-6'
      }
    >
      <div className="flex max-w-md flex-col items-center gap-4 text-center">
        <span className="material-symbols-outlined text-4xl text-muted">
          {keys.icon}
        </span>
        <h1 className="text-lg font-medium text-app">{keys.title}</h1>
        <p className="text-sm text-muted">{keys.body}</p>
        <div className="flex items-center gap-2 text-xs text-muted">
          <span className="size-2 animate-pulse rounded-full bg-amber-400" />
          {retrying ? keys.retrying : keys.waiting}
        </div>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            disabled={retrying}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-outline px-4 py-2 text-xs font-semibold text-text-muted transition-all hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
          >
            {keys.retry}
          </button>
        )}
      </div>
    </div>
  );
}
