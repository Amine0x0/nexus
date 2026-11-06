interface NotificationsSectionProps {
  emailNotifications: boolean;
  pushNotifications: boolean;
  onChangeEmail: (enabled: boolean) => void;
  onChangePush: (enabled: boolean) => void;
}

export function NotificationsSection({
  emailNotifications,
  pushNotifications,
  onChangeEmail,
  onChangePush,
}: NotificationsSectionProps) {
  return (
    <div className="rounded-xl bg-surface-container/80 backdrop-blur-md p-space-lg shadow-xl border border-white/5 space-y-4">
      <div className="flex items-center gap-2.5 pb-3 border-b border-white/10">
        <span className="material-symbols-outlined text-amber-400 text-2xl">notifications</span>
        <div>
          <h2 className="font-headline-md text-headline-md text-text-main font-semibold">
            Notifications
          </h2>
          <p className="font-body-sm text-body-sm text-text-muted">
            Manage your study reminders, alerts, and peer activities
          </p>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between p-3.5 rounded-lg bg-surface-container-high/30 border border-white/5">
          <div className="space-y-0.5">
            <span className="font-label-md text-label-md text-text-main font-medium block">
              Email Notifications
            </span>
            <span className="font-body-sm text-body-sm text-text-muted text-xs block">
              Receive weekly focus summaries and sprint deadline reminders
            </span>
          </div>
          <input
            type="checkbox"
            checked={emailNotifications}
            onChange={(e) => onChangeEmail(e.target.checked)}
            className="h-5 w-5 rounded accent-primary cursor-pointer shrink-0 ml-3"
          />
        </div>

        <div className="flex items-center justify-between p-3.5 rounded-lg bg-surface-container-high/30 border border-white/5">
          <div className="space-y-0.5">
            <span className="font-label-md text-label-md text-text-main font-medium block">
              Push &amp; In-App Notifications
            </span>
            <span className="font-body-sm text-body-sm text-text-muted text-xs block">
              Receive live alerts when peers join study rooms or share collaborative tasks
            </span>
          </div>
          <input
            type="checkbox"
            checked={pushNotifications}
            onChange={(e) => onChangePush(e.target.checked)}
            className="h-5 w-5 rounded accent-primary cursor-pointer shrink-0 ml-3"
          />
        </div>
      </div>
    </div>
  );
}

