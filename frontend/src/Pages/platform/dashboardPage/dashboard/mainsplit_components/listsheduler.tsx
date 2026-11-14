import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { ScheduleAPI, type ScheduleItem as ScheduleItemType, type PlatformUser } from "../../../../../api/platform/api";
import type { AuthUser } from "../../../../../types/auth/auth";
import { useAuth } from "../../../../../context/auth/AuthContext";
import { startOfWeek, addWeeks } from 'date-fns'
import { applyDynamicStatus } from "../../../schedulePage/schedule/scheduleUtils";

function ScheduleItemRow({ item }: { item: ScheduleItemType }) {
    const { t } = useTranslation();
    const startTime = item.start_time || item.startTime || "10:00 AM";
    const duration = item.duration || "60 Mins";
    const badgeLabel = item.badge_label || item.badgeLabel || "Upcoming";

    // finished
    let cnttime = "text-text-muted font-medium";
    let cnttxt = "text-on-surface-variant";
    let cntdash = "bg-secondary";

    if (item.status === "now" || item.status === "active") {
        cnttime = "text-primary font-bold";
        cnttxt = "text-secondary font-semibold";
        cntdash = "bg-primary";
    } else if (item.status === "later" || item.status === "upcoming") {
        cntdash = "bg-surface-container-highest";
    }

    return (
        <div className="relative flex flex-col sm:flex-row items-start sm:items-center justify-between p-space-md rounded-xl bg-surface-container-high/40 hover:bg-surface-container-high transition-colors gap-space-sm">
            <div className="flex items-start gap-space-md min-w-0">
                <div className="flex flex-col items-center text-center w-20 shrink-0">
                    <span className={`font-code-md text-code-md ${cnttime}`}>
                        {startTime}
                    </span>
                    <span className={`font-code-sm text-code-sm ${cnttxt}`}>
                        {duration}
                    </span>
                </div>

                <div className={`h-10 w-1 ${cntdash} rounded-full hidden sm:block shrink-0`}></div>

                <div className="min-w-0">
                    <div className="flex items-center gap-2">
                        <span className="font-headline-sm text-headline-sm text-text-main truncate">
                            {item.title}
                        </span>

                        {(item.status === "now" || item.status === "active") && (
                            <span className="relative flex h-2 w-2">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-secondary opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-secondary"></span>
                            </span>
                        )}
                        {(item.status === "finished" || item.status === "completed") && (
                            <span className="material-symbols-outlined text-label-md text-secondary">
                                check_circle
                            </span>
                        )}
                    </div>
                    <p className="font-body-sm text-body-sm text-text-muted truncate">
                        {item.description}
                    </p>
                </div>
            </div>
            <div className="hidden sm:flex items-center gap-space-md min-w-0">
                <span className="font-code-sm text-code-sm text-text-muted">
                    {item.date ? new Date(item.date).toLocaleDateString() : t("common.today", "Today")}
                </span>
            </div>
            {(item.status === "now" || item.status === "active") ? (
                <div className="relative z-10 flex items-center gap-2 shrink-0">
                    <button
                        className="px-3.5 py-1.5 rounded-lg bg-primary text-on-primary font-label-md text-label-md hover:brightness-110 transition-all font-semibold flex items-center gap-1 border border-outline"
                        type="button"
                    >
                        <span className="material-symbols-outlined text-headline-sm">login</span>
                        {badgeLabel === "Upcoming" ? t("schedule.upcoming", "Upcoming") : badgeLabel === "In Progress" ? t("schedule.inProgress", "In Progress") : badgeLabel === "Finished" ? t("schedule.completed", "Finished") : badgeLabel}
                    </button>
                </div>
            ) : (item.status === "later" || item.status === "upcoming") ? (
                <button
                    className="p-2 rounded-lg bg-surface-container text-text-muted hover:text-text-main transition-colors shrink-0"
                    type="button"
                >
                    <span className="material-symbols-outlined text-headline-sm">alarm</span>
                </button>
            ) : (
                <span className="font-label-sm text-label-sm px-2.5 py-1 rounded-full bg-secondary/10 text-secondary shrink-0 font-medium">
                    {badgeLabel === "Upcoming" ? t("schedule.upcoming", "Upcoming") : badgeLabel === "In Progress" ? t("schedule.inProgress", "In Progress") : badgeLabel === "Finished" ? t("schedule.completed", "Finished") : badgeLabel}
                </span>
            )}
        </div>
    );
}

interface SchedulerProps {
    user?: AuthUser | PlatformUser | null;
    userTagId?: string;
    initialSchedules?: ScheduleItemType[];
}

export function Scheduler({ user: propUser, userTagId: propUserTagId, initialSchedules = [] }: SchedulerProps = {}) {
    const { t, i18n } = useTranslation();
    const { user: authUser } = useAuth();
    const [scheduleList, setScheduleList] = useState<ScheduleItemType[]>(() =>
        initialSchedules.map((item) => applyDynamicStatus(item))
    );
    const [error, setError] = useState<string | null>(null);
    const [viewMode, setViewMode] = useState<'all' | 'day' | 'week'>('all');

    const effectiveUser = propUser || authUser;
    const userTagId = propUserTagId || effectiveUser?.userTagId;

    const fetchSchedules = () => {
        if (!userTagId) return;
        ScheduleAPI.getAll(userTagId)
            .then((data) => {
                setScheduleList(data.map((item) => applyDynamicStatus(item)));
                setError(null);
            })
            .catch((err: unknown) => {
                setError(err instanceof Error ? err.message : t("dashboard.schedule.errorLoad", "Could not load your schedule."));
            });
    };

    useEffect(() => {
        if (initialSchedules && initialSchedules.length > 0) {
            setScheduleList(initialSchedules.map((item) => applyDynamicStatus(item)));
        }
    }, [initialSchedules]);

    useEffect(() => {
        fetchSchedules();

        window.addEventListener('nexus:schedule-updated', fetchSchedules);
        window.addEventListener('focus', fetchSchedules);

        return () => {
            window.removeEventListener('nexus:schedule-updated', fetchSchedules);
            window.removeEventListener('focus', fetchSchedules);
        };
    }, [userTagId]);

    // Periodically update task statuses based on clock
    useEffect(() => {
        const timer = setInterval(() => {
            setScheduleList((prev) => {
                let changed = false;
                const next = prev.map((item) => {
                    const dynamic = applyDynamicStatus(item);
                    if (dynamic.status !== item.status || dynamic.badge_label !== item.badge_label) {
                        changed = true;
                        return dynamic;
                    }
                    return item;
                });
                return changed ? next : prev;
            });
        }, 15000);
        return () => clearInterval(timer);
    }, []);

    const todayFormatted = new Date().toLocaleDateString(i18n.language || undefined, {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
    });

    const filteredList = scheduleList.filter((item) => {
        if (viewMode === 'day') {
            if (!item.date) return false;
            const today = new Date();
            const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
            return item.date.split('T')[0] === todayKey;
        }
        else if(viewMode === 'week')
        {
            if (!item.date) return false;
            const firstday = startOfWeek(new Date(), { weekStartsOn: 1 });
            const lastday = addWeeks(firstday, 1);
            const itemKey = item.date.split('T')[0];
            const firstKey = `${firstday.getFullYear()}-${String(firstday.getMonth() + 1).padStart(2, '0')}-${String(firstday.getDate()).padStart(2, '0')}`;
            const lastKey = `${lastday.getFullYear()}-${String(lastday.getMonth() + 1).padStart(2, '0')}-${String(lastday.getDate()).padStart(2, '0')}`;
            return itemKey >= firstKey && itemKey < lastKey;
        }
        return true;
    });

    // Sort by createdAt descending (most recent first) and keep strictly the latest 5 tasks
    const sortedList = [...filteredList].sort((a: any, b: any) => {
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        if (timeA && timeB) return timeB - timeA;
        return 0;
    });
    const displayedList = sortedList.slice(0, 5);

    return (
        <div className="rounded-xl bg-surface-container/80 backdrop-blur-md p-space-lg border border-outline flex flex-col gap-space-md">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-space-sm">
                    <div className="h-8 w-8 rounded-lg bg-secondary/10 flex items-center justify-center text-secondary">
                        <span className="material-symbols-outlined text-headline-sm">
                            calendar_month
                        </span>
                    </div>
                    <div>
                        <h2 className="font-headline-md text-headline-md text-text-main">
                            {t("dashboard.schedule.title", "Interactive Schedule")}
                        </h2>
                        <span className="font-body-sm text-body-sm text-text-muted">
                            {t("dashboard.schedule.today", "Today")} • {todayFormatted}
                        </span>
                    </div>
                </div>
                <div className="flex items-center gap-1 bg-surface-container-lowest p-1 rounded-lg">
                    <button
                        onClick={() => setViewMode('all')}
                        className={`px-3 py-1 rounded-md font-label-sm text-label-sm font-medium transition-colors cursor-pointer ${
                            viewMode === 'all'
                                ? 'bg-surface-container text-text-main font-semibold border border-outline'
                                : 'text-text-muted hover:text-text-main'
                        }`}
                        type="button">
                        {t("dashboard.schedule.all", "All")}
                    </button>
                    <button
                        onClick={() => setViewMode('day')}
                        className={`px-3 py-1 rounded-md font-label-sm text-label-sm font-medium transition-colors cursor-pointer ${
                            viewMode === 'day'
                                ? 'bg-surface-container text-text-main font-semibold border border-outline'
                                : 'text-text-muted hover:text-text-main'
                        }`}
                        type="button">
                        {t("dashboard.schedule.today", "Today")}
                    </button>
                    <button
                        onClick={() => setViewMode('week')}
                        className={`px-3 py-1 rounded-md font-label-sm text-label-sm font-medium transition-colors cursor-pointer ${
                            viewMode === 'week'
                                ? 'bg-surface-container text-text-main font-semibold border border-outline'
                                : 'text-text-muted hover:text-text-main'
                        }`}
                        type="button">
                        {t("dashboard.schedule.week", "Week")}
                    </button>
                </div>
            </div>

            <div className="flex flex-col gap-space-sm">
                {error && <p role="alert" className="text-error">{error}</p>}
                {!error && displayedList.length === 0 && (
                    <p className="text-text-muted">{t("dashboard.schedule.noEvents", "No scheduled tasks yet.")}</p>
                )}
                {displayedList.map((item) => (
                    <ScheduleItemRow key={item.id} item={item} />
                ))}
            </div>
        </div>
    );
}
