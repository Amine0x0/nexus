interface NotificationsSectionProps {
  appNotifications: boolean;
  onChangeNotifications: (enabled: boolean) => void;
}

export function NotificationsSection({
  appNotifications,
  onChangeNotifications,
}: NotificationsSectionProps) {
  return (
    <div className="rounded-xl bg-surface-container/80 backdrop-blur-md p-space-lg shadow-xl border border-white/5 space-y-4">
      <div className="flex items-center gap-2.5 pb-3 border-b border-white/10">
        <span className="material-symbols-outlined text-amber-400 text-2xl">notifications</span>
        <div>
          <h2 className="font-headline-md text-headline-md text-text-main font-semibold">
            In-App Notifications
          </h2>
          <p className="font-body-sm text-body-sm text-text-muted">
            Control whether notifications, badges, and alerts are shown in the app
          </p>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between p-3.5 rounded-lg bg-surface-container-high/30 border border-white/5">
          <div className="space-y-0.5">
            <span className="font-label-md text-label-md text-text-main font-medium block">
              Show App Notifications
            </span>
            <span className="font-body-sm text-body-sm text-text-muted text-xs block">
              Display live notification popups, badges, and activity alerts inside the app
            </span>
          </div>
          <input
            type="checkbox"
            checked={appNotifications}
            onChange={(e) => onChangeNotifications(e.target.checked)}
            className="h-5 w-5 rounded accent-primary cursor-pointer shrink-0 ml-3"
          />
        </div>
      </div>
    </div>
  );
}
