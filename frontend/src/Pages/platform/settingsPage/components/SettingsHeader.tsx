interface SettingsHeaderProps {
  saving: boolean;
  onSave: () => void;
  onReset: () => void;
}

export function SettingsHeader({ saving, onSave, onReset }: SettingsHeaderProps) {
  return (
    <div className="relative overflow-hidden rounded-xl bg-surface-container-low p-space-lg shadow-xl">
      <div className="absolute -right-20 -top-24 h-64 w-64 rounded-full bg-primary-container/15 blur-3xl pointer-events-none" />
      <div className="absolute -left-16 -bottom-20 h-52 w-52 rounded-full bg-secondary/10 blur-2xl pointer-events-none" />

      <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-space-xs">
            <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 font-label-sm text-label-sm text-primary">
              <span className="material-symbols-outlined text-sm">settings</span> System Config
            </span>
          </div>
          <h1 className="font-headline-lg text-headline-lg text-text-main tracking-tight">
            Settings &amp; Preferences
          </h1>
          <p className="font-body-md text-body-md text-text-muted">
            Manage your personal profile, interface appearance, and notifications
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={onReset}
            type="button"
            className="px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-text-muted hover:text-text-main font-label-md text-label-md transition-colors cursor-pointer"
          >
            Reset Defaults
          </button>
          <button
            onClick={onSave}
            disabled={saving}
            type="button"
            className="flex items-center gap-2 px-5 py-2 rounded-lg bg-primary-container text-on-primary-container hover:bg-primary hover:text-on-primary font-semibold transition-all shadow-md active:scale-95 disabled:opacity-50 font-label-md text-label-md cursor-pointer"
          >
            <span className={`material-symbols-outlined text-sm ${saving ? "animate-spin" : ""}`}>
              {saving ? "sync" : "save"}
            </span>
            <span>{saving ? "Saving..." : "Save Changes"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

