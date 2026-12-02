import { useTranslation } from "react-i18next";
import { SettingsAPI } from "../../../../api/platform/api";

interface LanguageSectionProps {
  language: string;
  onChangeLanguage: (lang: string) => void;
  userTagId?: string;
}

const LANGUAGES = [
  { code: "en", labelKey: "settings.english", defaultName: "English", nativeName: "English", flag: "" },
  { code: "fr", labelKey: "settings.french", defaultName: "French", nativeName: "Français", flag: "" },
  { code: "ar", labelKey: "settings.arabic", defaultName: "Arabic", nativeName: "العربية", flag: "" },
];

export function LanguageSection({ language, onChangeLanguage, userTagId }: LanguageSectionProps) {
  const { t, i18n } = useTranslation();

  const handleSelectLanguage = (code: string) => {
    onChangeLanguage(code);
    void i18n.changeLanguage(code).catch(() => {});
    if (userTagId) {
      void SettingsAPI.update({ language: code }, userTagId).catch(() => {});
    }
  };

  const currentLang = language || i18n.language || "en";

  return (
    <div className="rounded-xl bg-surface-container/80 backdrop-blur-md p-space-lg border border-outline space-y-4">
      <div className="flex items-center gap-2.5 pb-3 border-b border-outline">
        <span className="material-symbols-outlined text-secondary text-2xl">language</span>
        <div>
          <h2 className="font-headline-md text-headline-md text-text-main font-semibold">
            {t("settings.languageRegion", "Language & Region")}
          </h2>
          <p className="font-body-sm text-body-sm text-text-muted">
            {t("settings.languageDesc", "Select your preferred display language for the interface")}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {LANGUAGES.map((lang) => {
          const isSelected = currentLang === lang.code || currentLang.startsWith(lang.code);
          return (
            <button
              key={lang.code}
              type="button"
              onClick={() => handleSelectLanguage(lang.code)}
              className={`flex items-center gap-2.5 p-3 rounded-lg border text-left transition-all cursor-pointer ${
                isSelected
                  ? "bg-primary-container text-on-primary-container border-primary font-semibold border"
                  : "bg-surface-container-high/40 border-outline text-text-muted hover:bg-surface-container hover:text-text-main"
              }`}
            >
              <span className="text-xl shrink-0">{lang.flag}</span>
              <div className="min-w-0">
                <span className="block font-label-md text-label-md truncate leading-tight">
                  {lang.nativeName}
                </span>
                <span className="block font-body-sm text-body-sm text-xs opacity-75 truncate">
                  {t(lang.labelKey, lang.defaultName)}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
