import { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../../context/auth/AuthContext";
import { ScheduleWelcome } from "./schedule/welcome";
import { ScheduleWeekGrid } from "./schedule/ScheduleWeekGrid";
import { ScheduleDayView } from "./schedule/ScheduleDayView";
import { ScheduleMonthView } from "./schedule/ScheduleMonthView";
import { ScheduleTaskList } from "./schedule/ScheduleTaskList";
import { NewEventModal } from "./schedule/NewEventModal";
import { EditEventModal } from "./schedule/EditEventModal";
import { DetailsEventModal } from "./schedule/detailsEventModal";
import { ScheduleAPI, DashboardAPI, type ScheduleItem, type ScheduleImportResult } from "../../../api/platform/api";
import { isOutageError } from "../../../api/platform/outage";
import { applyDynamicStatus } from "./schedule/scheduleUtils";

/**
 * Logs a handled failure, except an outage.
 * [hassan]
 * An outage is announced app-wide by `apiFetch` (the waiting screen replaces the
 * router) and the browser already logs the 424 in its own network log, so
 * `console.error` here would only add a second, non-actionable line for a
 * condition this page is handling correctly. Every other failure is a real bug
 * and is still logged.
 */
const logFailure = (label: string, err: unknown) => {
  if (!isOutageError(err)) console.error(label, err);
};

export function MySchedule() {
  const { t } = useTranslation();
  const { user, loading } = useAuth();
  const userTagId = user?.userTagId;

  const [items, setItems] = useState<ScheduleItem[]>([]);
  const [activeTag, setActiveTag] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"month" | "week" | "day">("week");
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingItem, setEditingItem] = useState<ScheduleItem | null>(null);
  const [showItem, setShowItem] = useState<ScheduleItem | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [importReport, setImportReport] = useState<ScheduleImportResult | null>(null);
  const [pendingImport, setPendingImport] = useState<{
    format: 'json' | 'csv';
    data: unknown;
  } | null>(null);
  const [importBusy, setImportBusy] = useState(false);
  const loadRequestId = useRef(0);

  const loadItems = async (tag: string) => {
    if (!userTagId) return;
    const requestId = ++loadRequestId.current;
    try {
      setLoadError(null);
      const data = await ScheduleAPI.getAll(userTagId, tag);
      if (requestId === loadRequestId.current) {
        setItems(data.map((item) => applyDynamicStatus(item)));
      }
    } catch (err) {
      logFailure("Failed to load schedule items", err);
      if (requestId === loadRequestId.current) setLoadError(err instanceof Error ? err.message : t("schedule.toasts.loadError"));
    }
  };

  // Load schedule items on mount & on tag change or userTagId change
  useEffect(() => {
    if (userTagId) {
      loadItems(activeTag);
    }
  }, [activeTag, userTagId]);

  // Real-time automatic status update based on the current clock:
  // - "upcoming" if current time has not reached the start time
  // - "now" (In Progress) if current time is within [start time, start time + duration]
  // - "finished" if current time exceeds start time + duration
  useEffect(() => {
    const timer = setInterval(() => {
      setItems((prev) => {
        let hasChanges = false;
        const next = prev.map((item) => {
          const dynamic = applyDynamicStatus(item);
          if (dynamic.status !== item.status || dynamic.badge_label !== item.badge_label) {
            hasChanges = true;
            return dynamic;
          }
          return item;
        });
        return hasChanges ? next : prev;
      });
    }, 10000); // Check every 10 seconds

    return () => clearInterval(timer);
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleCreateItem = async (newItem: Partial<ScheduleItem>) => {
    if (!userTagId) {
      showToast(t("schedule.toasts.cannotAddNoUser"));
      return;
    }
    try {
      const created = await ScheduleAPI.create(newItem, userTagId);
      const withDynamic = applyDynamicStatus(created);
      if (activeTag === 'all' || withDynamic.tag === activeTag) {
        setItems((prev) => [withDynamic, ...prev]);
      }
      showToast(t("schedule.toasts.addedEvent", { title: withDynamic.title }));
      void DashboardAPI.invalidate(userTagId);
      window.dispatchEvent(new CustomEvent('nexus:schedule-updated'));
    } catch (err) {
      logFailure("Schedule request failed", err);
      // If the error carries conflict info (409), re-throw so the modal can show it
      throw err;
    }
  };

  const handleUpdateItem = async (id: string | number, updated: Partial<ScheduleItem>) => {
    if (!userTagId) return;
    try {
      const res = await ScheduleAPI.update(id, updated, userTagId);
      const withDynamic = applyDynamicStatus(res);
      setItems((prev) =>
        prev
          .map((i) => (i.id === id ? { ...i, ...withDynamic } : i))
          .filter((i) => activeTag === 'all' || (i.id !== id || i.tag === activeTag))
      );
      showToast(t("schedule.toasts.updatedEvent", { title: withDynamic.title || updated.title }));
      void DashboardAPI.invalidate(userTagId);
      window.dispatchEvent(new CustomEvent('nexus:schedule-updated'));
    } catch (err) {
      logFailure("Failed to update item", err);
      throw err;
    }
  };

  const handleToggleStatus = async (item: ScheduleItem) => {
    if (!userTagId) return;
    const nextStatus =
      item.status === "upcoming"
        ? "now"
        : item.status === "now"
          ? "finished"
          : "upcoming";

    const nextBadge =
      nextStatus === "finished"
        ? "Finished"
        : nextStatus === "now"
          ? "In Progress"
          : "Upcoming";

    try {
      const updated = await ScheduleAPI.update(item.id, {
        status: nextStatus,
        badge_label: nextBadge,
      }, userTagId);
      setItems((prev) => prev.map((i) => i.id === item.id ? { ...i, ...updated } : i));
      showToast(t("schedule.toasts.updatedStatusTo", { status: nextBadge }));
      void DashboardAPI.invalidate(userTagId);
      window.dispatchEvent(new CustomEvent('nexus:schedule-updated'));
    } catch (err) {
      logFailure("Schedule request failed", err);
      showToast(t("schedule.toasts.failedUpdateStatus"));
    }
  };

  const handleDeleteItem = async (id: string | number) => {
    if (!userTagId) return;
    const result = confirm(t("schedule.toasts.confirmDelete"));
    if (result) {
      try {
        await ScheduleAPI.delete(id, userTagId);
        setItems((prev) => prev.filter((i) => i.id !== id));
        showToast(t("schedule.toasts.eventRemoved"));
        void DashboardAPI.invalidate(userTagId);
        window.dispatchEvent(new CustomEvent('nexus:schedule-updated'));
      } catch (err) {
        logFailure("Schedule request failed", err);
        showToast(t("schedule.toasts.failedRemove"));
      }
    }
  };

  // --- export / import / bulk -------------------------------------------------

  const handleExport = async (format: 'json' | 'csv') => {
    if (!userTagId) return;
    try {
      await ScheduleAPI.exportSchedules(format, userTagId);
      showToast(t("schedule.toasts.exported", "Export downloaded"));
    } catch (err) {
      logFailure("Schedule request failed", err);
      showToast(t("schedule.toasts.exportFailed", "Export failed"));
    }
  };

  const handleImportFile = async (file: File) => {
    if (!userTagId) return;
    setImportBusy(true);
    try {
      const isCsv = file.name.toLowerCase().endsWith('.csv');
      const text = await file.text();
      const data = isCsv ? text : JSON.parse(text);
      const format = isCsv ? 'csv' : 'json';
      // Validate first: nothing is written before the user confirms the report.
      const report = await ScheduleAPI.importSchedules(
        { format, data, dryRun: true },
        userTagId,
      );
      setImportReport(report);
      setPendingImport({ format, data });
    } catch (err) {
      logFailure("Schedule request failed", err);
      setImportReport(null);
      setPendingImport(null);
      showToast(err instanceof Error ? err.message : t("schedule.toasts.importFailed", "Import failed"));
    } finally {
      setImportBusy(false);
    }
  };

  const confirmImport = async () => {
    if (!pendingImport || !userTagId) return;
    setImportBusy(true);
    try {
      const result = await ScheduleAPI.importSchedules(
        { ...pendingImport, dryRun: false },
        userTagId,
      );
      setImportReport(result);
      setPendingImport(null);
      await loadItems(activeTag);
      void DashboardAPI.invalidate(userTagId);
      showToast(t("schedule.toasts.imported", { count: result.created ?? 0 }));
    } catch (err) {
      logFailure("Schedule request failed", err);
      showToast(err instanceof Error ? err.message : t("schedule.toasts.importFailed", "Import failed"));
    } finally {
      setImportBusy(false);
    }
  };

  const cancelImport = () => {
    setImportReport(null);
    setPendingImport(null);
  };

  const handleBulkDelete = async (ids: Array<string | number>) => {
    if (!userTagId) return;
    if (!confirm(t("schedule.toasts.confirmDeleteSelected", { count: ids.length }))) return;
    try {
      const result = await ScheduleAPI.bulkDelete(ids, userTagId);
      setItems((prev) => prev.filter((item) => !ids.includes(item.id)));
      showToast(t("schedule.toasts.bulkDeleted", { count: result.deleted }));
      void DashboardAPI.invalidate(userTagId);
      window.dispatchEvent(new CustomEvent('nexus:schedule-updated'));
    } catch (err) {
      logFailure("Schedule request failed", err);
      showToast(t("schedule.toasts.failedRemove"));
    }
  };

  // const handleShowDetail = async (id: string | number) => {
  //   try {
  //     const data = await ScheduleAPI.getAll();
  //     const item = data.find((i) => i.id === id);
  //     showToast("show details event " + item.title);
  //   } catch (err) {
  //     console.error(err);
  //     showToast("Failed to remove task");
  //   }
  // };

  const handlePrev = () => {
    setCurrentDate((prev) => {
      const next = new Date(prev);
      if (viewMode === "day") {
        next.setDate(next.getDate() - 1);
      } else if (viewMode === "week") {
        next.setDate(next.getDate() - 7);
      } else {
        next.setDate(1);
        next.setMonth(next.getMonth() - 1);
      }
      return next;
    });
  };

  const handleNext = () => {
    setCurrentDate((prev) => {
      const next = new Date(prev);
      if (viewMode === "day") {
        next.setDate(next.getDate() + 1);
      } else if (viewMode === "week") {
        next.setDate(next.getDate() + 7);
      } else {
        next.setDate(1);
        next.setMonth(next.getMonth() + 1);
      }
      return next;
    });
  };

  // Date range title calculation dynamically from currentDate
  const currentRangeText = (() => {
    if (viewMode === "month") {
      return currentDate.toLocaleDateString(undefined, {
        month: "long",
        year: "numeric",
      });
    }
    if (viewMode === "day") {
      return currentDate.toLocaleDateString(undefined, {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    }

    // Week range: Monday to Sunday
    const current = new Date(currentDate);
    const day = current.getDay();
    const diffToMonday = current.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(current);
    monday.setDate(diffToMonday);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);

    const monStr = monday.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    });
    const sunStr = sunday.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    return `${monStr} – ${sunStr}`;
  })();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <p className="font-body-md text-body-md text-text-muted">{t("schedule.loading")}</p>
      </div>
    );
  }

  if (!userTagId) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-center p-space-lg">
        <p className="font-headline-md text-headline-md text-text-muted">
          {t("schedule.signInRequired")}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-space-lg animate-fadeIn pb-12">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-xl bg-surface-container-highest border border-primary/40 text-on-surface">
          <span className="material-symbols-outlined text-primary text-sm">check_circle</span>
          <span className="font-label-md text-label-md">{toastMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <ScheduleWelcome
        activeTag={activeTag}
        onSelectTag={setActiveTag}
        viewMode={viewMode}
        onChangeViewMode={setViewMode}
        currentRangeText={currentRangeText}
        onPrev={handlePrev}
        onNext={handleNext}
        onOpenNewTaskModal={() => setIsModalOpen(true)}
      />
      {loadError && <p role="alert" className="rounded-lg bg-error/10 p-3 text-error">{loadError}</p>}

      {/* Bulk data: export, validated import, bulk delete */}
      <section className="flex flex-col gap-3 rounded-xl border border-outline bg-surface-container/80 p-space-lg backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-headline-sm text-headline-sm font-semibold text-text-main">
              {t("schedule.dataTitle", "Import / export")}
            </h2>
            <p className="font-body-sm text-body-sm text-text-muted">
              {t("schedule.dataSubtitle", "Move your schedule as JSON or CSV. Imports are validated before anything is written.")}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleExport('csv')}
              className="inline-flex items-center gap-1 rounded-lg border border-outline px-3 py-2 text-xs font-semibold text-text-main hover:bg-white/5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-sm">download</span>
              {t("schedule.exportCsv", "Export CSV")}
            </button>
            <button
              type="button"
              onClick={() => void handleExport('json')}
              className="inline-flex items-center gap-1 rounded-lg border border-outline px-3 py-2 text-xs font-semibold text-text-main hover:bg-white/5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-sm">download</span>
              {t("schedule.exportJson", "Export JSON")}
            </button>
            <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-on-primary border border-outline hover:bg-primary/90">
              <span className="material-symbols-outlined text-sm">upload</span>
              {importBusy ? t("schedule.importing", "Checking…") : t("schedule.import", "Import file")}
              <input
                type="file"
                accept=".csv,.json,text/csv,application/json"
                className="hidden"
                disabled={importBusy}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = '';
                  if (file) void handleImportFile(file);
                }}
              />
            </label>
          </div>
        </div>

        {importReport && (
          <div className="space-y-3 rounded-lg border border-outline bg-surface-container-high/40 p-3">
            <div className="flex flex-wrap gap-4 text-xs text-text-muted">
              <span>{t("schedule.rows", "Rows")}: <strong className="text-text-main">{importReport.total}</strong></span>
              <span>{t("schedule.valid", "Valid")}: <strong className="text-text-main">{importReport.valid ?? importReport.created ?? 0}</strong></span>
              <span>{t("schedule.duplicates", "Duplicates skipped")}: <strong className="text-text-main">{importReport.duplicates}</strong></span>
              <span>{t("schedule.errors", "Errors")}: <strong className={importReport.errors.length ? 'text-error' : 'text-text-main'}>{importReport.errors.length}</strong></span>
            </div>

            {importReport.errors.length > 0 && (
              <ul className="max-h-40 space-y-1 overflow-auto text-xs text-error">
                {importReport.errors.map((error, index) => (
                  <li key={`${error.row}-${error.field}-${index}`}>
                    {t("schedule.row", "Row")} {error.row} · {error.field}: {error.message}
                  </li>
                ))}
              </ul>
            )}

            {importReport.preview && importReport.preview.length > 0 && (
              <ul className="space-y-1 text-xs text-text-muted">
                {importReport.preview.map((row, index) => (
                  <li key={`${row.name}-${index}`}>
                    {row.date} {row.startTime} · {row.name} ({row.duration} min)
                  </li>
                ))}
              </ul>
            )}

            {pendingImport && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void confirmImport()}
                  disabled={importBusy}
                  className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-on-primary border border-outline hover:bg-primary/90 disabled:opacity-50 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-sm">check</span>
                  {t("schedule.confirmImport", "Import valid rows")}
                </button>
                <button
                  type="button"
                  onClick={cancelImport}
                  className="rounded-lg border border-outline px-3 py-1.5 text-xs text-text-muted hover:bg-white/5 cursor-pointer"
                >
                  {t("common.cancel", "Cancel")}
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Calendar View Mode */}
      {viewMode === "week" && (
        <ScheduleWeekGrid
          items={items}
          currentDate={currentDate}
          onToggleStatus={handleToggleStatus}
          onDeleteItem={handleDeleteItem}
          onEditItem={(item) => setEditingItem(item)}
        />
      )}

      {viewMode === "day" && (
        <ScheduleDayView
          items={items}
          currentDate={currentDate}
          onToggleStatus={handleToggleStatus}
          onDeleteItem={handleDeleteItem}
          onEditItem={(item) => setEditingItem(item)}
        />
      )}

      {viewMode === "month" && (
        <ScheduleMonthView items={items} currentDate={currentDate} />
      )}

      {/* Full Task List & Sprints Section */}
      <ScheduleTaskList
        items={items}
        onToggleStatus={handleToggleStatus}
        onDeleteItem={handleDeleteItem}
        onEditItem={(item) => setEditingItem(item)}
        onShowDetail={(item) => setShowItem(item)}
        onOpenNewTaskModal={() => setIsModalOpen(true)}
        onBulkDelete={(ids) => void handleBulkDelete(ids)}
      />

      {/* New Event Modal */}
      <NewEventModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCreate={handleCreateItem}
        existingItems={items}
      />

      {/* Edit Event Modal */}
      <EditEventModal
        isOpen={!!editingItem}
        item={editingItem}
        onClose={() => setEditingItem(null)}
        onUpdate={handleUpdateItem}
        existingItems={items}
      />

      {/* show event Module */}
      <DetailsEventModal
        isOpen={!!showItem}
        item={showItem}
        onClose={() => setShowItem(null)}
      />
    </div>
  );
}
