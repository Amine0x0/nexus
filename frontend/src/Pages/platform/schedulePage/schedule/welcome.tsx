import { useState } from "react";
import { useTranslation } from "react-i18next";

interface ScheduleWelcomeProps {
  activeTag: string;
  onSelectTag: (tag: string) => void;
  viewMode: "month" | "week" | "day";
  onChangeViewMode: (mode: "month" | "week" | "day") => void;
  currentRangeText: string;
  onPrev: () => void;
  onNext: () => void;
  onOpenNewTaskModal: () => void;
}

export function ScheduleWelcome({
  activeTag,
  onSelectTag,
  viewMode,
  onChangeViewMode,
  currentRangeText,
  onPrev,
  onNext,
  onOpenNewTaskModal,
}: ScheduleWelcomeProps) {
  const { t } = useTranslation();
  const [filterDropdownOpen, setFilterDropdownOpen] = useState(false);

  const tags = [
    { id: "all", label: "#all" },
    { id: "rust", label: "#rust" },
    { id: "distributed-systems", label: "#distributed-systems" },
    { id: "algorithms", label: "#algorithms" },
    { id: "soc-security", label: "#soc-security" },
  ];

  return (
    <div className="rounded-xl bg-surface-container-low p-space-lg border border-outline">
      <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-space-md">
        <div className="space-y-1">
          <h1 className="font-headline-lg text-headline-lg text-text-main tracking-tight">
            {t("schedule.title")}
          </h1>
          <p className="font-body-md text-body-md text-text-muted">
            {t("schedule.subtitle")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-space-xs sm:gap-space-sm">
          {/* Tag filter dropdown for mobile */}
          <div className="relative">
            <button
              onClick={() => setFilterDropdownOpen(!filterDropdownOpen)}
              className="flex items-center gap-space-xs rounded-lg bg-surface-container px-space-sm py-2 font-body-md text-body-md text-text-main hover:bg-surface-container-high transition-all border border-outline cursor-pointer"
              type="button"
            >
              <span className="material-symbols-outlined text-headline-sm text-text-muted">tune</span>
              <span>{t("schedule.filter")}</span>
              <span className="rounded bg-primary-container/20 px-1.5 py-0.5 font-code-sm text-code-sm text-primary font-semibold uppercase">
                {activeTag}
              </span>
            </button>

            {filterDropdownOpen && (
              <div className="absolute right-0 top-full mt-2 w-48 rounded-lg bg-surface-container-high border border-outline z-50 py-1">
                {tags.map((tItem) => (
                  <button
                    key={tItem.id}
                    onClick={() => {
                      onSelectTag(tItem.id);
                      setFilterDropdownOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 font-code-sm text-code-sm flex items-center justify-between hover:bg-surface-bright transition-colors cursor-pointer ${
                      activeTag === tItem.id ? "text-primary font-bold bg-primary/10" : "text-text-muted"
                    }`}
                  >
                    <span>{tItem.label}</span>
                    {activeTag === tItem.id && (
                      <span className="material-symbols-outlined text-sm">check</span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* New Event / Task Button */}
          <button
            onClick={onOpenNewTaskModal}
            className="flex items-center gap-space-xs rounded-lg bg-primary-container px-space-md py-2 font-headline-sm text-headline-sm text-on-primary-container hover:bg-primary hover:text-on-primary transition-all border border-outline active:scale-95 cursor-pointer"
            type="button"
          >
            <span className="material-symbols-outlined text-headline-sm">add_circle</span>
            <span>{t("schedule.newTask")}</span>
          </button>
        </div>
      </div>

      {/* Navigation bar with View switcher and Tag chips */}
      <div className="mt-space-lg flex flex-col md:flex-row md:items-center justify-between gap-space-sm pt-space-sm bg-surface-container-lowest/50 rounded-lg p-space-sm">
        <div className="flex items-center gap-space-sm">
          <div className="flex items-center rounded-lg bg-surface-container-high p-0.5">
            <button
              onClick={() => onChangeViewMode("month")}
              className={`rounded-md px-3 py-1 font-label-md text-label-md transition-colors cursor-pointer ${
                viewMode === "month"
                  ? "bg-primary-container text-on-primary-container font-semibold border border-outline"
                  : "text-text-muted hover:text-text-main"
              }`}
              type="button"
            >
              {t("schedule.month")}
            </button>
            <button
              onClick={() => onChangeViewMode("week")}
              className={`rounded-md px-3 py-1 font-label-md text-label-md transition-colors cursor-pointer ${
                viewMode === "week"
                  ? "bg-primary-container text-on-primary-container font-semibold border border-outline"
                  : "text-text-muted hover:text-text-main"
              }`}
              type="button"
            >
              {t("schedule.week")}
            </button>
            <button
              onClick={() => onChangeViewMode("day")}
              className={`rounded-md px-3 py-1 font-label-md text-label-md transition-colors cursor-pointer ${
                viewMode === "day"
                  ? "bg-primary-container text-on-primary-container font-semibold border border-outline"
                  : "text-text-muted hover:text-text-main"
              }`}
              type="button"
            >
              {t("schedule.day")}
            </button>
          </div>
          <div className="h-4 w-px bg-surface-variant"></div>
          <div className="flex items-center gap-1 text-text-main font-headline-sm text-headline-sm">
            <button
              onClick={onPrev}
              title="Previous"
              className="rounded p-1 hover:bg-surface-container-high text-text-muted hover:text-text-main transition-colors cursor-pointer"
              type="button"
            >
              <span className="material-symbols-outlined text-body-lg">chevron_left</span>
            </button>
            <span className="px-2 font-headline-sm text-headline-sm select-none">{currentRangeText}</span>
            <button
              onClick={onNext}
              title="Next"
              className="rounded p-1 hover:bg-surface-container-high text-text-muted hover:text-text-main transition-colors cursor-pointer"
              type="button"
            >
              <span className="material-symbols-outlined text-body-lg">chevron_right</span>
            </button>
          </div>
        </div>

        {/* Filter Chips */}
        <div className="flex flex-wrap items-center gap-2">
          {tags.map((tItem) => (
            <button
              key={tItem.id}
              onClick={() => onSelectTag(tItem.id)}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-code-sm text-code-sm cursor-pointer transition-all ${
                activeTag === tItem.id
                  ? "bg-primary/20 text-primary font-semibold ring-1 ring-primary/40"
                  : "bg-surface-container text-text-muted hover:text-on-surface"
              }`}
              type="button"
            >
              {tItem.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
