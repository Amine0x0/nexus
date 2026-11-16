import { useTranslation } from "react-i18next";

interface SettingsHeaderProps {
  saving: boolean;
  onSave: () => void;
}

export function SettingsHeader({ saving, onSave }: SettingsHeaderProps) {
  const { t } = useTranslation();

  return (
    <div className="rounded-xl bg-surface-container-low p-space-lg border border-outline">
      <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-space-xs">
            <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 font-label-sm text-label-sm text-primary">
              <span className="material-symbols-outlined text-sm">settings</span> {t("settings.systemConfig", "System Config")}
            </span>
          </div>
          <h1 className="font-headline-lg text-headline-lg text-text-main tracking-tight">
            {t("settings.title", "Settings & Preferences")}
          </h1>
          <p className="font-body-md text-body-md text-text-muted">
            {t("settings.subtitle", "Manage your personal profile, interface appearance, and notifications")}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={onSave}
            disabled={saving}
            type="button"
            className="flex items-center gap-2 px-5 py-2 rounded-lg bg-primary-container text-on-primary-container hover:bg-primary hover:text-on-primary font-semibold transition-all border border-outline active:scale-95 disabled:opacity-50 font-label-md text-label-md cursor-pointer"
          >
            <span className={`material-symbols-outlined text-sm ${saving ? "animate-spin" : ""}`}>
              {saving ? "sync" : "save"}
            </span>
            <span>{saving ? t("settings.savingBtn", "Saving...") : t("settings.saveBtn", "Save Changes")}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
