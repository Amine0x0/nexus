import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { ScheduleItem } from "../../../../api/platform/api";
import { normalizeTimeFormat } from "./scheduleUtils";

interface ScheduleTaskListProps {
  items: ScheduleItem[];
  onToggleStatus: (item: ScheduleItem) => void;
  onDeleteItem: (id: string | number) => void;
  onEditItem?: (item: ScheduleItem) => void;
  onShowDetail?: (item: ScheduleItem) => void;
  onOpenNewTaskModal: () => void;
  onBulkDelete?: (ids: Array<string | number>) => void;
}

export function ScheduleTaskList({
  items,
  onToggleStatus,
  onDeleteItem,
  onEditItem,
  onShowDetail,
  onOpenNewTaskModal,
  onBulkDelete,
}: ScheduleTaskListProps) {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedIds, setSelectedIds] = useState<Array<string | number>>([]);

  const toggleSelected = (id: string | number) =>
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((value) => value !== id) : [...prev, id],
    );

  const completedCount = items.filter((i) => i.status === "finished").length;
  const inProgressCount = items.filter((i) => i.status === "now").length;
  const upcomingCount = items.filter((i) => i.status === "upcoming").length;

  const filteredItems = items.filter((item) => {
    const matchesSearch =
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.description && item.description.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && item.status === "now") ||
      (statusFilter === "finished" && item.status === "finished") ||
      (statusFilter === "upcoming" && item.status === "upcoming");

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="rounded-xl bg-surface-container/80 backdrop-blur-md p-4 sm:p-space-lg border border-outline space-y-5">
      {/* Summary stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-3.5 rounded-xl bg-surface-container-high/60 border border-outline flex items-center justify-between">
          <div>
            <span className="font-label-sm text-label-sm text-text-muted block">
              {t("schedule.activeNow")}
            </span>
            <span className="font-headline-lg text-headline-lg text-primary font-bold">
              {inProgressCount}
            </span>
          </div>
          <span className="p-2 rounded-lg bg-primary/10 text-primary material-symbols-outlined">
            play_circle
          </span>
        </div>
        <div className="p-3.5 rounded-xl bg-surface-container-high/60 border border-outline flex items-center justify-between">
          <div>
            <span className="font-label-sm text-label-sm text-text-muted block">
              {t("schedule.completed")}
            </span>
            <span className="font-headline-lg text-headline-lg text-secondary font-bold">
              {completedCount}
            </span>
          </div>
          <span className="p-2 rounded-lg bg-secondary/10 text-secondary material-symbols-outlined">
            check_circle
          </span>
        </div>
        <div className="p-3.5 rounded-xl bg-surface-container-high/60 border border-outline flex items-center justify-between">
          <div>
            <span className="font-label-sm text-label-sm text-text-muted block">
              {t("schedule.upcoming")}
            </span>
            <span className="font-headline-lg text-headline-lg text-text-main font-bold">
              {upcomingCount}
            </span>
          </div>
          <span className="p-2 rounded-lg bg-surface-container-highest text-text-muted material-symbols-outlined">
            schedule
          </span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <span className="material-symbols-outlined absolute left-3 top-2.5 text-text-muted text-sm">
            search
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t("schedule.searchPlaceholder")}
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-bg-input text-on-surface border border-outline font-body-sm text-body-sm outline-none focus:border-primary"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="flex-1 sm:flex-initial px-3 py-2 rounded-lg bg-surface-container-high text-on-surface border border-outline font-label-md text-label-md outline-none"
          >
            <option value="all">{t("schedule.allStatuses")}</option>
            <option value="active">{t("schedule.activeNow")}</option>
            <option value="upcoming">{t("schedule.upcoming")}</option>
            <option value="finished">{t("schedule.completed")}</option>
          </select>
          <button
            onClick={onOpenNewTaskModal}
            className="flex-1 sm:flex-initial px-3 py-2 rounded-lg bg-primary-container text-on-primary-container font-label-md text-label-md font-semibold hover:bg-primary hover:text-on-primary transition-all flex items-center justify-center gap-1 border border-outline cursor-pointer"
          >
            <span className="material-symbols-outlined text-sm">add</span>
            <span>{t("schedule.addTask")}</span>
          </button>
        </div>
      </div>

      {/* Bulk selection bar */}
      {onBulkDelete && selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/40 bg-primary/10 px-3 py-2">
          <span className="font-label-md text-label-md text-text-main">
            {selectedIds.length} {t("schedule.selected", "selected")}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="rounded-lg border border-outline px-3 py-1.5 text-xs text-text-muted hover:bg-white/5 cursor-pointer"
            >
              {t("common.cancel", "Cancel")}
            </button>
            <button
              type="button"
              onClick={() => {
                onBulkDelete(selectedIds);
                setSelectedIds([]);
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-error px-3 py-1.5 text-xs font-semibold text-on-error border border-outline hover:bg-error/90 cursor-pointer"
            >
              <span className="material-symbols-outlined text-sm">delete_sweep</span>
              {t("schedule.deleteSelected", "Delete selected")}
            </button>
          </div>
        </div>
      )}

      {/* Task List */}
      <div className="space-y-3">
        {filteredItems.length === 0 ? (
          <div className="text-center py-10 rounded-xl bg-surface-container-lowest/40 text-text-muted font-body-md text-body-md">
            {t("schedule.noTasksFound")}
          </div>
        ) : (
          filteredItems.map((item) => {
            const isFinished = item.status === "finished";
            const isNow = item.status === "now";
            return (
              <div
                key={item.id}
                className={`flex flex-col sm:flex-row items-start sm:items-center justify-between p-3 sm:p-4 rounded-xl border transition-all gap-3 ${isNow
                    ? "bg-primary-container/10 border-primary/40 ring-1 ring-primary/20"
                    : isFinished
                      ? "bg-surface-container-high/30 border-outline opacity-80"
                      : "bg-surface-container-high/50 border-outline hover:bg-surface-container-high"
                  }`}
              >
                <div className="flex items-start gap-3 min-w-0 w-full sm:w-auto">
                  {onBulkDelete && (
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(item.id)}
                      onChange={() => toggleSelected(item.id)}
                      aria-label={`${t("schedule.selectTask", "Select task")}: ${item.title}`}
                      className="mt-1.5 h-4 w-4 shrink-0 accent-primary cursor-pointer"
                    />
                  )}
                  <button
                    onClick={() => onToggleStatus(item)}
                    className={`mt-0.5 p-1 rounded-full border transition-all shrink-0 cursor-pointer ${isFinished
                        ? "bg-secondary text-on-secondary border-secondary"
                        : isNow
                          ? "bg-primary text-on-primary border-primary animate-pulse"
                          : "border-outline text-transparent hover:border-primary"
                      }`}
                  >
                    <span className="material-symbols-outlined text-sm block">
                      {isFinished ? "check" : isNow ? "play_arrow" : "check"}
                    </span>
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`font-headline-sm text-headline-sm font-semibold truncate ${isFinished
                            ? "line-through text-text-muted"
                            : "text-text-main"
                          }`}
                      >
                        {item.title}
                      </span>

                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase font-code-sm ${isFinished
                            ? "bg-secondary/20 text-secondary"
                            : isNow
                              ? "bg-primary text-on-primary"
                              : "bg-surface-container-highest text-text-muted"
                          }`}
                      >
                        {item.badge_label || (isFinished ? t("schedule.completed") : isNow ? t("schedule.inProgress") : t("schedule.upcoming"))}
                      </span>
                    </div>

                    {item.description && (
                      <p className="font-body-sm text-body-sm text-text-muted mt-1 line-clamp-2">
                        {item.description}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-2 sm:gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-outline/40">
                  <div className="text-left sm:text-right">
                    <span className="font-code-sm text-xs sm:text-code-sm text-text-main font-semibold block">
                      {normalizeTimeFormat(item.start_time || item.startTime) || item.start_time}
                    </span>
                    <span className="font-code-sm text-[11px] sm:text-code-sm text-text-muted">
                      {item.date ? new Date(item.date).toLocaleDateString() : t("schedule.dateUnavailable")}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    {onEditItem && (
                      <button
                        onClick={() => onEditItem(item)}
                        title={t("common.edit")}
                        className="p-1.5 rounded-lg text-text-muted hover:text-secondary hover:bg-secondary/10 transition-colors cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-sm">edit</span>
                      </button>
                    )}

                    <button
                      onClick={() => onDeleteItem(item.id)}
                      title={t("common.delete")}
                      className="p-1.5 rounded-lg text-text-muted hover:text-error hover:bg-error/10 transition-colors cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-sm">delete</span>
                    </button>

                    {onShowDetail && (
                      <button
                        onClick={() => onShowDetail(item)}
                        title={t("schedule.detailsEventModal.title")}
                        className="p-1.5 rounded-lg text-text-muted hover:text-secondary hover:bg-secondary/10 transition-colors cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-sm">visibility</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
