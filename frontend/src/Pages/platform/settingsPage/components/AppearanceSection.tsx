import { useTranslation } from "react-i18next";

interface AppearanceSectionProps {
  theme: string;
  onChangeTheme: (theme: string) => void;
}

const THEME_OPTIONS = [
  {
    id: "dark",
    name: "Dark Mode",
    description: "Deep contrast glassmorphism",
    colorHex: "#090D16",
    badgeColor: "text-primary",
  },
  {
    id: "light",
    name: "Light Mode",
    description: "Clean bright solar interface",
    colorHex: "#F8FAFC",
    badgeColor: "text-amber-500",
  },
];

export function AppearanceSection({
  theme,
  onChangeTheme,
}: AppearanceSectionProps) {
  const { t } = useTranslation();
  return (
    <div className="rounded-xl bg-surface-container/80 backdrop-blur-md p-space-lg shadow-xl border border-white/5 space-y-5">
      <div className="flex items-center gap-2.5 pb-3 border-b border-white/10">
        <span className="material-symbols-outlined text-secondary text-2xl">palette</span>
        <div>
          <h2 className="font-headline-md text-headline-md text-text-main font-semibold">
            {t("settings.appearance.title", "Appearance & Theme")}
          </h2>
          <p className="font-body-sm text-body-sm text-text-muted">
            {t("settings.appearance.subtitle", "Personalize UI theme, colors, and layout density")}
          </p>
        </div>
      </div>

      {/* Theme Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {THEME_OPTIONS.map((opt) => {
          const isSelected = theme === opt.id;
          return (
            <div
              key={opt.id}
              onClick={() => onChangeTheme(opt.id)}
              className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                isSelected
                  ? "bg-primary-container/15 border-primary shadow-lg ring-1 ring-primary/40"
                  : "bg-surface-container-high/40 border-white/5 hover:bg-surface-container-high"
              }`}
            >
              <div className="h-12 rounded-lg bg-bg-main border border-white/10 p-2 mb-2 flex items-center justify-center">
                <span className={`font-code-sm text-code-sm ${opt.badgeColor}`}>
                  {opt.colorHex}
                </span>
              </div>
              <span className="font-label-md text-label-md text-text-main font-semibold block">
                {opt.id === "dark" ? t("settings.appearance.dark", opt.name) : t("settings.appearance.light", opt.name)}
              </span>
              <span className="font-body-sm text-body-sm text-text-muted text-xs block mt-0.5">
                {opt.id === "dark" ? t("settings.appearance.darkDesc", opt.description) : t("settings.appearance.lightDesc", opt.description)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

