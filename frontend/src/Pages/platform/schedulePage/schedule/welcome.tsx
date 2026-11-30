import { useTranslation } from "react-i18next";

interface ScheduleWelcomeProps {
  viewMode: "month" | "week" | "day";
  onChangeViewMode: (mode: "month" | "week" | "day") => void;
  currentRangeText: string;
  onPrev: () => void;
  onNext: () => void;
  onOpenNewTaskModal: () => void;
}

export function ScheduleWelcome({
  viewMode,
  onChangeViewMode,
  currentRangeText,
  onPrev,
  onNext,
  onOpenNewTaskModal,
}: ScheduleWelcomeProps) {
  const { t } = useTranslation();

  return (
    <div className="rounded-xl bg-surface-container-low p-4 sm:p-space-lg border border-outline">
      <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-space-md">
        <div className="space-y-1">
          <h1 className="font-headline-lg text-headline-lg text-text-main tracking-tight">
            {t("schedule.title")}
          </h1>
          <p className="font-body-md text-body-md text-text-muted">
            {t("schedule.subtitle")}
          </p>
        </div>

        <div className="flex items-center">
          {/* New Event / Task Button */}
          <button
            onClick={onOpenNewTaskModal}
            className="w-full sm:w-auto flex items-center justify-center gap-space-xs rounded-lg bg-primary-container px-space-md py-2 font-headline-sm text-headline-sm text-on-primary-container hover:bg-primary hover:text-on-primary transition-all border border-outline active:scale-95 cursor-pointer"
            type="button"
          >
            <span className="material-symbols-outlined text-headline-sm">add_circle</span>
            <span>{t("schedule.newTask")}</span>
          </button>
        </div>
      </div>

      {/* Navigation bar with View switcher */}
      <div className="mt-space-md sm:mt-space-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-space-sm bg-surface-container-lowest/50 rounded-lg p-space-sm">
        <div className="flex flex-wrap items-center justify-between sm:justify-start gap-2 sm:gap-space-sm w-full">
          <div className="flex items-center rounded-lg bg-surface-container-high p-0.5">
            <button
              onClick={() => onChangeViewMode("month")}
              className={`rounded-md px-2.5 sm:px-3 py-1 text-xs sm:font-label-md sm:text-label-md transition-colors cursor-pointer ${viewMode === "month"
                  ? "bg-primary-container text-on-primary-container font-semibold border border-outline"
                  : "text-text-muted hover:text-text-main"
                }`}
              type="button"
            >
              {t("schedule.month")}
            </button>
            <button
              onClick={() => onChangeViewMode("week")}
              className={`rounded-md px-2.5 sm:px-3 py-1 text-xs sm:font-label-md sm:text-label-md transition-colors cursor-pointer ${viewMode === "week"
                  ? "bg-primary-container text-on-primary-container font-semibold border border-outline"
                  : "text-text-muted hover:text-text-main"
                }`}
              type="button"
            >
              {t("schedule.week")}
            </button>
            <button
              onClick={() => onChangeViewMode("day")}
              className={`rounded-md px-2.5 sm:px-3 py-1 text-xs sm:font-label-md sm:text-label-md transition-colors cursor-pointer ${viewMode === "day"
                  ? "bg-primary-container text-on-primary-container font-semibold border border-outline"
                  : "text-text-muted hover:text-text-main"
                }`}
              type="button"
            >
              {t("schedule.day")}
            </button>
          </div>
          <div className="hidden sm:block h-4 w-px bg-surface-variant"></div>
          <div className="flex items-center gap-1 text-text-main font-headline-sm text-headline-sm ml-auto sm:ml-0">
            <button
              onClick={onPrev}
              title="Previous"
              className="rounded p-1 hover:bg-surface-container-high text-text-muted hover:text-text-main transition-colors cursor-pointer"
              type="button"
            >
              <span className="material-symbols-outlined text-body-lg">chevron_left</span>
            </button>
            <span className="px-1 sm:px-2 text-xs sm:text-headline-sm select-none font-semibold truncate max-w-[180px] sm:max-w-none">{currentRangeText}</span>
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
      </div>
    </div>
  );
}
