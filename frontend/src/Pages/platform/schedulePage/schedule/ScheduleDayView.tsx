import { useTranslation } from "react-i18next";
import type { ScheduleItem } from "../../../../api/platform/api";
import { parseTimeToMinutes, normalizeTimeFormat, formatDuration, formatDateKey } from "./scheduleUtils";

interface ScheduleDayViewProps {
  items: ScheduleItem[];
  currentDate: Date;
  // onToggleStatus: (item: ScheduleItem) => void;
  onDeleteItem: (id: string | number) => void;
  onEditItem?: (item: ScheduleItem) => void;
}

const HOURS = Array.from({ length: 24 }, (_, hour) => `${String(hour).padStart(2, "0")}:00`);

export function ScheduleDayView({
  items,
  currentDate,
  onDeleteItem,
  onEditItem,
}: ScheduleDayViewProps) {
  const { t, i18n } = useTranslation();

  const formattedDay = currentDate.toLocaleDateString(i18n.language, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const currentDateIso = formatDateKey(currentDate);
  const dayItems = items.filter((item) => {
    if (!item.date) return false;
    const itemDateStr = item.date.includes("T")
      ? item.date.split("T")[0]
      : item.date;
    return itemDateStr === currentDateIso;
  });

  const activeCount = dayItems.length;

  return (
    <div className="rounded-xl bg-surface-container-low border border-outline p-4 sm:p-6 space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-outline gap-2">
        <div>
          <h3 className="font-headline-md text-headline-md text-text-main capitalize">
            {t("schedule.dailyAgenda")} • {formattedDay}
          </h3>
          <p className="font-body-sm text-body-sm text-text-muted">
            {dayItems.length === 0
              ? t("schedule.noTasksScheduledDay")
              : `${dayItems.length} ${dayItems.length > 1 ? t("schedule.tasksScheduled") : t("schedule.taskScheduled")}`}
          </p>
        </div>
        {activeCount > 0 && (
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className="h-2.5 w-2.5 rounded-full bg-secondary animate-pulse"></span>
            <span className="font-code-sm text-code-sm text-secondary">
              {activeCount} {activeCount > 1 ? t("schedule.activeTasksCount") : t("schedule.activeTaskCount")}
            </span>
          </div>
        )}
      </div>

      <div className="space-y-4">
        {HOURS.map((hour, hourIndex) => {
          const matchedItems = dayItems.filter((i) => {
            const mins = parseTimeToMinutes(i.start_time || i.startTime);
            return mins !== null && Math.floor(mins / 60) === hourIndex;
          });

          return (
            <div
              key={hour}
              className="flex items-start gap-2 sm:gap-4 p-1.5 sm:p-2 rounded-lg hover:bg-surface-container/40 transition-colors"
            >
              <span className="w-14 sm:w-20 font-code-sm text-xs sm:text-code-sm text-text-muted shrink-0 pt-2">
                {hour}
              </span>

              <div className="flex-1 min-w-0 space-y-2">
                {matchedItems.length > 0 ? (
                  matchedItems.map((matchedItem) => (
                    <div
                      key={matchedItem.id}
                      className={`p-3 sm:p-4 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-3 ${
                        matchedItem.status === "now"
                          ? "bg-primary-container/15 border-primary/40 ring-1 ring-primary/30"
                          : matchedItem.status === "finished"
                          ? "bg-surface-container border-secondary/20 opacity-80"
                          : "bg-surface-container/70 border-outline"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-headline-sm text-headline-sm text-text-main truncate">
                            {matchedItem.title}
                          </span>
                        </div>
                        {matchedItem.description && (
                          <p className="font-body-sm text-body-sm text-text-muted mt-1 line-clamp-2 break-words">
                            {matchedItem.description}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <span className="font-code-sm text-xs sm:text-code-sm text-text-muted bg-surface-container-lowest px-2 py-1 rounded">
                          {normalizeTimeFormat(matchedItem.start_time || matchedItem.startTime) || matchedItem.start_time} • {formatDuration(matchedItem.duration)}
                        </span>
                        <button
                          // onClick={() => onToggleStatus(matchedItem)}
                          className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs sm:font-label-md sm:text-label-md font-semibold transition-all flex items-center gap-1 cursor-pointer ${
                            matchedItem.status === "finished"
                              ? "bg-secondary/20 text-secondary"
                              : matchedItem.status === "now"
                              ? "bg-primary text-on-primary"
                              : "bg-surface-container-high text-on-surface hover:bg-surface-bright"
                          }`}
                        >
                          <span className="material-symbols-outlined text-sm">
                            {matchedItem.status === "finished" ? "done_all" : "task_alt"}
                          </span>
                          <span>
                            {matchedItem.status === "finished"
                              ? t("schedule.completed")
                              : matchedItem.status === "now"
                              ? t("schedule.inProgress")
                              : t("schedule.markDone")}
                          </span>
                        </button>
                        {onEditItem && (
                          <button
                            onClick={() => onEditItem(matchedItem)}
                            title={t("common.edit")}
                            className="p-1.5 rounded-lg text-text-muted hover:text-secondary hover:bg-secondary/10 transition-colors cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-sm">edit</span>
                          </button>
                        )}
                        <button
                          onClick={() => onDeleteItem(matchedItem.id)}
                          title={t("common.delete")}
                          className="p-1.5 rounded-lg text-text-muted hover:text-error hover:bg-error/10 transition-colors cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-sm">delete</span>
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="h-9 border-b border-dashed border-outline flex items-center">
                    <span className="text-text-muted/20 text-xs font-code-sm">{t("schedule.availableBlock")}</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
