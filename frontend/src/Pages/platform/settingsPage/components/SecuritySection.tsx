import { useTranslation } from "react-i18next";

interface SecuritySectionProps {
  twoFactorAuth: boolean;
  onEnableTwoFactor: () => void;
  onDisableTwoFactor: () => void;
}

export function SecuritySection({
  twoFactorAuth,
  onEnableTwoFactor,
  onDisableTwoFactor,
}: SecuritySectionProps) {
  const { t } = useTranslation();

  return (
    <div className="rounded-xl bg-surface-container/80 backdrop-blur-md p-space-lg shadow-xl border border-white/5 space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-white/10">
        <div className="flex items-center gap-2.5">
          <span className="material-symbols-outlined text-primary text-2xl">shield</span>
          <div>
            <h2 className="font-headline-md text-headline-md text-text-main font-semibold">
              {t("settings.security.title")}
            </h2>
            <p className="font-body-sm text-body-sm text-text-muted">
              {t("settings.security.subtitle")}
            </p>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-code-sm text-code-sm ${
            twoFactorAuth
              ? "bg-secondary/15 text-secondary border border-secondary/30"
              : "bg-surface-container-highest text-text-muted border border-white/10"
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              twoFactorAuth ? "bg-secondary" : "bg-text-muted"
            }`}
          />
          {twoFactorAuth ? t("settings.security.enabled") : t("settings.security.disabled")}
        </span>
      </div>

      <div className="flex items-center justify-between p-3.5 rounded-lg bg-surface-container-high/30 border border-white/5">
        <div className="space-y-0.5">
          <span className="font-label-md text-label-md text-text-main font-medium block">
            {t("settings.security.twoFactorLabel")}
          </span>
          <span className="font-body-sm text-body-sm text-text-muted text-xs block">
            {twoFactorAuth
              ? t("settings.security.twoFactorDescEnabled", "Enabled. You'll be asked for a verification code from your authenticator app on login.")
              : t("settings.security.twoFactorDescDisabled", "Require a TOTP verification code from an authenticator app (Google Authenticator, Authy) on login")}
          </span>
        </div>
        {twoFactorAuth ? (
          <button
            type="button"
            onClick={onDisableTwoFactor}
            className="shrink-0 ml-3 rounded-lg px-4 py-2 font-label-md text-label-md font-semibold transition cursor-pointer border border-red-500/40 text-red-400 hover:bg-red-500/10"
          >
            {t("settings.security.disableBtn", "Disable 2FA")}
          </button>
        ) : (
          <button
            type="button"
            onClick={onEnableTwoFactor}
            className="shrink-0 ml-3 rounded-lg px-4 py-2 font-label-md text-label-md font-semibold transition cursor-pointer bg-primary-container text-on-primary-container hover:bg-primary"
          >
            {t("settings.security.enableBtn", "Enable 2FA")}
          </button>
        )}
      </div>
    </div>
  );
}

