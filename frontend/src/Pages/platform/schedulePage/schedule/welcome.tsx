import { useState } from "react";

interface ScheduleWelcomeProps {
  activeTag: string;
  onSelectTag: (tag: string) => void;
  viewMode: "month" | "week" | "day";
  onChangeViewMode: (mode: "month" | "week" | "day") => void;
  currentRangeText: string;
  onPrev: () => void;
  onNext: () => void;
  onOpenNewTaskModal: () => void;
  onSyncCalendar: () => void;
  isSyncing: boolean;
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
  onSyncCalendar,
  isSyncing,
}: ScheduleWelcomeProps) {
  const [filterDropdownOpen, setFilterDropdownOpen] = useState(false);

  const tags = [
    { id: "all", label: "#all", color: "text-primary" },
    { id: "rust", label: "#rust", color: "text-text-muted hover:text-primary" },
    { id: "distributed-systems", label: "#distributed-systems", color: "text-text-muted hover:text-secondary" },
    { id: "algorithms", label: "#algorithms", color: "text-text-muted hover:text-tertiary" },
    { id: "soc-security", label: "#soc-security", color: "text-text-muted hover:text-error" },
  ];

  return (
    <>
      <div className="relative overflow-hidden rounded-xl bg-surface-container-low p-space-lg shadow-xl">
        <div className="absolute -right-20 -top-24 h-64 w-64 rounded-full bg-primary-container/15 blur-3xl pointer-events-none"></div>
        <div className="absolute -left-16 -bottom-20 h-52 w-52 rounded-full bg-secondary/10 blur-2xl pointer-events-none"></div>
        <div className="relative flex flex-col xl:flex-row xl:items-center xl:justify-between gap-space-md">
          <div className="space-y-1">
            <div className="flex items-center gap-space-xs">
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 font-label-sm text-label-sm text-primary">
                <span className="material-symbols-outlined text-sm">event_repeat</span> Sprint Cycle 42.2
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-secondary/10 px-2.5 py-0.5 font-code-sm text-code-sm text-secondary">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-secondary opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-secondary"></span>
                </span>
                {isSyncing ? "Syncing..." : "Synced: CalDAV Active"}
              </span>
            </div>
            <h1 className="font-headline-lg text-headline-lg text-text-main tracking-tight">
              Schedule Planner &amp; Sprints
            </h1>
            <p className="font-body-md text-body-md text-text-muted">
              Manage synchronized study blocks, exam milestones, and active tasks
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-space-xs sm:gap-space-sm">
            <button
              onClick={onSyncCalendar}
              disabled={isSyncing}
              className="group flex items-center gap-space-xs rounded-lg bg-surface-container px-space-sm py-2 font-body-md text-body-md text-text-main hover:bg-surface-container-high transition-all shadow-sm disabled:opacity-50"
              type="button"
            >
              <span
                className={`material-symbols-outlined text-headline-sm text-primary ${
                  isSyncing ? "animate-spin" : ""
                }`}
              >
                sync
              </span>
              <span>{isSyncing ? "Synchronizing..." : "Sync Google / Outlook Calendar"}</span>
            </button>
            <div className="relative" id="filter-wrapper">
              <button
                onClick={() => setFilterDropdownOpen(!filterDropdownOpen)}
                className="flex items-center gap-space-xs rounded-lg bg-surface-container px-space-sm py-2 font-body-md text-body-md text-text-main hover:bg-surface-container-high transition-all shadow-sm"
                id="filter-btn"
                type="button"
              >
                <span className="material-symbols-outlined text-headline-sm text-text-muted">tune</span>
                <span>Filter Tags</span>
                <span className="rounded bg-primary-container/20 px-1.5 py-0.2 font-code-sm text-code-sm text-primary font-semibold uppercase">
                  {activeTag}
                </span>
              </button>

              {filterDropdownOpen && (
                <div className="absolute right-0 top-full mt-2 w-48 rounded-lg bg-surface-container-high border border-white/10 shadow-xl z-50 py-1">
                  {tags.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => {
                        onSelectTag(t.id);
                        setFilterDropdownOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 font-code-sm text-code-sm flex items-center justify-between hover:bg-surface-bright transition-colors ${
                        activeTag === t.id ? "text-primary font-bold bg-primary/10" : "text-text-muted"
                      }`}
                    >
                      <span>{t.label}</span>
                      {activeTag === t.id && (
                        <span className="material-symbols-outlined text-sm">check</span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button
              onClick={onOpenNewTaskModal}
              className="flex items-center gap-space-xs rounded-lg bg-primary-container px-space-md py-2 font-headline-sm text-headline-sm text-on-primary-container hover:bg-primary hover:text-on-primary transition-all shadow-md active:scale-95"
              id="new-task-btn"
              type="button"
            >
              <span className="material-symbols-outlined text-headline-sm">add_circle</span>
              <span>+ New Event / Task</span>
            </button>
          </div>
        </div>

        <div className="mt-space-lg flex flex-col md:flex-row md:items-center justify-between gap-space-sm pt-space-sm bg-surface-container-lowest/50 rounded-lg p-space-sm">
          <div className="flex items-center gap-space-sm">
            <div className="flex items-center rounded-lg bg-surface-container-high p-0.5">
              <button
                onClick={() => onChangeViewMode("month")}
                className={`rounded-md px-3 py-1 font-label-md text-label-md transition-colors ${
                  viewMode === "month"
                    ? "bg-primary-container text-on-primary-container font-semibold shadow-sm"
                    : "text-text-muted hover:text-text-main"
                }`}
                type="button"
              >
                Month
              </button>
              <button
                onClick={() => onChangeViewMode("week")}
                className={`rounded-md px-3 py-1 font-label-md text-label-md transition-colors ${
                  viewMode === "week"
                    ? "bg-primary-container text-on-primary-container font-semibold shadow-sm"
                    : "text-text-muted hover:text-text-main"
                }`}
                type="button"
              >
                Week
              </button>
              <button
                onClick={() => onChangeViewMode("day")}
                className={`rounded-md px-3 py-1 font-label-md text-label-md transition-colors ${
                  viewMode === "day"
                    ? "bg-primary-container text-on-primary-container font-semibold shadow-sm"
                    : "text-text-muted hover:text-text-main"
                }`}
                type="button"
              >
                Day
              </button>
            </div>
            <div className="h-4 w-px bg-surface-variant"></div>
            <div className="flex items-center gap-1 text-text-main font-headline-sm text-headline-sm">
              <button
                onClick={onPrev}
                className="rounded p-1 hover:bg-surface-container-high text-text-muted hover:text-text-main transition-colors"
                type="button"
              >
                <span className="material-symbols-outlined text-body-lg">chevron_left</span>
              </button>
              <span className="px-1 font-headline-sm text-headline-sm">{currentRangeText}</span>
              <button
                onClick={onNext}
                className="rounded p-1 hover:bg-surface-container-high text-text-muted hover:text-text-main transition-colors"
                type="button"
              >
                <span className="material-symbols-outlined text-body-lg">chevron_right</span>
              </button>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {tags.map((t) => (
              <span
                key={t.id}
                onClick={() => onSelectTag(t.id)}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-code-sm text-code-sm cursor-pointer transition-all ${
                  activeTag === t.id
                    ? "bg-primary/20 text-primary font-semibold ring-1 ring-primary/40"
                    : "bg-surface-container text-text-muted hover:text-on-surface"
                }`}
              >
                {t.label}
              </span>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}