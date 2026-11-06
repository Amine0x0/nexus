interface LanguageSectionProps {
  language: string;
  onChangeLanguage: (lang: string) => void;
}

const LANGUAGES = [
  { code: "en", name: "English", nativeName: "English", flag: "🇺🇸" },
  { code: "fr", name: "French", nativeName: "Français", flag: "🇫🇷" },
  { code: "ar", name: "Arabic", nativeName: "العربية", flag: "🇲🇦" },
];

export function LanguageSection({ language, onChangeLanguage }: LanguageSectionProps) {
  return (
    <div className="rounded-xl bg-surface-container/80 backdrop-blur-md p-space-lg shadow-xl border border-white/5 space-y-4">
      <div className="flex items-center gap-2.5 pb-3 border-b border-white/10">
        <span className="material-symbols-outlined text-secondary text-2xl">language</span>
        <div>
          <h2 className="font-headline-md text-headline-md text-text-main font-semibold">
            Language &amp; Region
          </h2>
          <p className="font-body-sm text-body-sm text-text-muted">
            Select your preferred display language for the interface
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {LANGUAGES.map((lang) => {
          const isSelected = language === lang.code;
          return (
            <button
              key={lang.code}
              type="button"
              onClick={() => onChangeLanguage(lang.code)}
              className={`flex items-center gap-2.5 p-3 rounded-lg border text-left transition-all cursor-pointer ${
                isSelected
                  ? "bg-primary-container text-on-primary-container border-primary font-semibold shadow-sm"
                  : "bg-surface-container-high/40 border-white/5 text-text-muted hover:bg-surface-container hover:text-text-main"
              }`}
            >
              <span className="text-xl shrink-0">{lang.flag}</span>
              <div className="min-w-0">
                <span className="block font-label-md text-label-md truncate leading-tight">
                  {lang.nativeName}
                </span>
                <span className="block font-body-sm text-body-sm text-xs opacity-75 truncate">
                  {lang.name}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

