interface AppearanceSectionProps {
  theme: string;
  compactMode: boolean;
  onChangeTheme: (theme: string) => void;
  onChangeCompactMode: (compact: boolean) => void;
}

const THEME_OPTIONS = [
  {
    id: "dark",
    name: "Nexus Dark",
    description: "Deep contrast glassmorphism",
    colorHex: "#090D16",
    badgeColor: "text-primary",
  },
  {
    id: "cyberpunk",
    name: "Midnight Matrix",
    description: "Emerald neon accents",
    colorHex: "#00ff99",
    badgeColor: "text-secondary",
  },
  {
    id: "system",
    name: "System Default",
    description: "Follows OS dark/light mode",
    colorHex: "Auto",
    badgeColor: "text-on-surface",
  },
];

export function AppearanceSection({
  theme,
  compactMode,
  onChangeTheme,
  onChangeCompactMode,
}: AppearanceSectionProps) {
  return (
    <div className="rounded-xl bg-surface-container/80 backdrop-blur-md p-space-lg shadow-xl border border-white/5 space-y-5">
      <div className="flex items-center gap-2.5 pb-3 border-b border-white/10">
        <span className="material-symbols-outlined text-secondary text-2xl">palette</span>
        <div>
          <h2 className="font-headline-md text-headline-md text-text-main font-semibold">
            Appearance &amp; Theme
          </h2>
          <p className="font-body-sm text-body-sm text-text-muted">
            Personalize UI theme, colors, and layout density
          </p>
        </div>
      </div>

      {/* Theme Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
                {opt.name}
              </span>
              <span className="font-body-sm text-body-sm text-text-muted text-xs block mt-0.5">
                {opt.description}
              </span>
            </div>
          );
        })}
      </div>

      {/* Compact Mode */}
      <div className="flex items-center justify-between p-3.5 rounded-lg bg-surface-container-high/30 border border-white/5">
        <div>
          <span className="font-label-md text-label-md text-text-main font-medium block">
            Compact Density Mode
          </span>
          <span className="font-body-sm text-body-sm text-text-muted text-xs">
            Reduce padding across calendar schedules and sprint task lists
          </span>
        </div>
        <input
          type="checkbox"
          checked={compactMode}
          onChange={(e) => onChangeCompactMode(e.target.checked)}
          className="h-5 w-5 rounded accent-primary cursor-pointer"
        />
      </div>
    </div>
  );
}

