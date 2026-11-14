import { useTranslation } from "react-i18next";

interface AppearanceSectionProps {
  theme: string;
  onChangeTheme: (theme: string) => void;
}

const THEME_OPTIONS = [
  {
    id: "dark",
    name: "Dark Mode",
    description: "Soft charcoal surfaces and neutral contrast",
    previewBackground: "#1b1b1b",
    previewBorder: "#484848",
    previewLine: "#a3a3a3",
  },
  {
    id: "light",
    name: "Light Mode",
    description: "A clear, warm white interface",
    previewBackground: "#ffffff",
    previewBorder: "#e4e4e7",
    previewLine: "#71717a",
  },
];

export function AppearanceSection({
  theme,
  onChangeTheme,
}: AppearanceSectionProps) {
  const { t } = useTranslation();
  return (
    <section className="rounded-xl bg-surface-container p-space-lg border border-outline space-y-5">
      <div className="flex items-center gap-2.5 pb-3 border-b border-outline">
        <span className="material-symbols-outlined text-secondary text-2xl">contrast</span>
        <div>
          <h2 className="font-headline-md text-headline-md text-text-main font-semibold">
            {t("settings.appearance.title", "Appearance & Theme")}
          </h2>
          <p className="font-body-sm text-body-sm text-text-muted">
            {t("settings.appearance.subtitle", "Choose a light or dark theme")}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {THEME_OPTIONS.map((opt) => {
          const isSelected = theme === opt.id;
          return (
            <button
              type="button"
              aria-pressed={isSelected}
              key={opt.id}
              onClick={() => onChangeTheme(opt.id)}
              className={`w-full rounded-lg border p-3.5 text-left transition-colors ${
                isSelected
                  ? "border-primary bg-primary-container/20"
                  : "border-outline bg-surface-container-low hover:bg-surface-container-high"
              }`}
            >
              <div
                aria-hidden="true"
                className="mb-3 flex h-12 items-center gap-2 rounded-md border px-3"
                style={{
                  backgroundColor: opt.previewBackground,
                  borderColor: opt.previewBorder,
                }}
              >
                <span
                  className="h-5 w-5 rounded-full"
                  style={{ backgroundColor: opt.previewLine }}
                />
                <span className="h-1.5 w-1/2 rounded-full" style={{ backgroundColor: opt.previewLine }} />
                <span className="h-1.5 w-1/4 rounded-full opacity-50" style={{ backgroundColor: opt.previewLine }} />
              </div>
              <span className="font-label-md text-label-md text-text-main font-semibold block">
                {opt.id === "dark" ? t("settings.appearance.dark", opt.name) : t("settings.appearance.light", opt.name)}
              </span>
              <span className="font-body-sm text-body-sm text-text-muted text-xs block mt-0.5">
                {opt.id === "dark" ? t("settings.appearance.darkDesc", opt.description) : t("settings.appearance.lightDesc", opt.description)}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
