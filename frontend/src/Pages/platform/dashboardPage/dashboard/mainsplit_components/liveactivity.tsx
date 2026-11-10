import type { ActivityFeedItem } from "../../../../../api/platform/api";

interface LocalActivityItem {
    id: string | number;
    username?: string;
    user?: any;
    actionText?: string;
    action_text?: string;
    timeAgo?: string;
    time_ago?: string;
    avatarUrl?: string;
    avatar_url?: string;
    timeMs: number;
    icon?: string;
    isNow?: boolean;
    isFinished?: boolean;
}

function formatRelativeTime(timeMs: number, fallback?: string): string {
    if (!timeMs || !Number.isFinite(timeMs)) return fallback || "Recently";
    const diffMs = Date.now() - timeMs;
    if (diffMs < 0) return fallback || "Scheduled";
    const diffSec = Math.floor(diffMs / 1000);
    if (diffSec < 45) return "Just now";
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHours = Math.floor(diffMin / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 7) return `${diffDays}d ago`;
    return fallback || "Recently";
}

const ActivityComponent = ({ act, isLatest }: { act: LocalActivityItem; isLatest?: boolean }) => {
    const username = act.username || act.user?.username || "You";
    const actionText = act.action_text || act.actionText || "Performed activity";
    const timeAgo = formatRelativeTime(act.timeMs, act.time_ago || act.timeAgo);
    const avatar = act.avatar_url || act.avatarUrl || act.user?.avatar_url || act.user?.avatarUrl;

    const isFinished = act.isFinished ?? actionText.includes("completed");
    const isNow = act.isNow ?? (actionText.includes("working") || actionText.includes("started"));

    return (
        <div
            className={`p-space-sm rounded-lg flex items-start gap-space-sm transition-all duration-300 ${
                isLatest
                    ? "bg-surface-container-high/90 border-l-2 border-secondary shadow-sm"
                    : "bg-surface-container-lowest/60 hover:bg-surface-container-high/40"
            }`}
        >
            {avatar ? (
                <img
                    src={avatar}
                    alt={username}
                    className="h-8 w-8 rounded-full object-cover shrink-0 mt-0.5 border border-white/10"
                />
            ) : (
                <div
                    className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                        isFinished
                            ? "bg-secondary/20 text-secondary"
                            : isNow
                            ? "bg-primary/20 text-primary"
                            : "bg-surface-container-highest text-on-surface"
                    }`}
                >
                    <span className="material-symbols-outlined text-label-md">
                        {act.icon || (isFinished ? "task_alt" : isNow ? "alarm_on" : "bolt")}
                    </span>
                </div>
            )}
            <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1">
                    <p className="font-body-sm text-body-sm text-text-main leading-snug truncate">
                        <span className="font-semibold text-primary">{username}</span>{" "}
                        <span className="text-on-surface">{actionText}</span>
                    </p>
                    {isLatest && (
                        <span className="relative flex h-2 w-2 shrink-0">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-secondary opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-secondary"></span>
                        </span>
                    )}
                </div>
                <span className="font-code-sm text-code-sm text-text-muted block mt-0.5">{timeAgo}</span>
            </div>
        </div>
    );
};

interface LiveActivityProps {
    activityFeed?: ActivityFeedItem[];
    schedules?: any[];
    notes?: any[];
}

export function Live_activity({ activityFeed = [], schedules = [], notes = [] }: LiveActivityProps) {
    const allActivities: LocalActivityItem[] = [];

    // 1. Process activityFeed items if present
    activityFeed.forEach((act) => {
        const parsedTime = act.timestamp ? new Date(act.timestamp).getTime() : Date.now();
        allActivities.push({
            id: act.id,
            username: act.username,
            user: act.user,
            actionText: act.actionText || act.action_text,
            timeAgo: act.timeAgo || act.time_ago,
            avatarUrl: act.avatarUrl || act.avatar_url,
            timeMs: Number.isFinite(parsedTime) ? parsedTime : Date.now(),
        });
    });

    // 2. Process all real schedules
    schedules.forEach((s: any) => {
        const title = s.name || s.title || "Task";
        const isFinished = s.status === "finished" || s.status === "completed";
        const isNow = s.status === "now" || s.status === "active";

        let actionText = `scheduled task "${title}"`;
        let icon = "calendar_month";

        if (isFinished) {
            actionText = `completed task "${title}"`;
            icon = "task_alt";
        } else if (isNow) {
            actionText = `working on task "${title}"`;
            icon = "alarm_on";
        }

        const dateVal = s.updatedAt || s.createdAt || s.date;
        const parsedTime = dateVal ? new Date(dateVal).getTime() : NaN;
        const timeMs = Number.isFinite(parsedTime) ? parsedTime : Date.now();

        allActivities.push({
            id: `sched-${s.id}-${s.status}`,
            username: "You",
            actionText,
            timeAgo: s.startTime || "Today",
            timeMs,
            icon,
            isFinished,
            isNow,
        });
    });

    // 3. Process all real notes
    // Filter only notes (ignore folders)
    const realNotes = notes.filter((n: any) => n.type === 'note' || !n.type);
    const totalNotes = realNotes.length;

    realNotes.forEach((n: any, idx: number) => {
        const name = n.name || "Untitled Note";
        const dateVal = n.updatedAt || n.createdAt;
        const parsedTime = dateVal ? new Date(dateVal).getTime() : NaN;

        // study-service returns notes in ascending order (idx 0 is oldest, idx = totalNotes - 1 is newest).
        // reverseRank = 0 for the newest note, 1 for the 2nd newest, etc.
        const reverseRank = (totalNotes - 1) - idx;
        const timeMs = Number.isFinite(parsedTime)
            ? parsedTime
            : Date.now() - reverseRank * 60000;

        allActivities.push({
            id: `note-${n.id || idx}`,
            username: "You",
            actionText: `created note "${name}"`,
            timeAgo: reverseRank === 0 ? "Just now" : "Recently",
            timeMs,
            icon: "menu_book",
        });
    });

    // Sort strictly by timeMs DESCENDING (newest events at the top)
    allActivities.sort((a, b) => b.timeMs - a.timeMs);

    // Keep exactly the 4 most recent events:
    // When a 5th event happens, it prepends to index 0, dropping the oldest from the bottom.
    const latestItems = allActivities.slice(0, 4);

    return (
        <div className="rounded-xl bg-surface-container/80 backdrop-blur-md p-space-lg shadow-xl flex flex-col gap-space-md">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-space-xs">
                    <span className="material-symbols-outlined text-headline-sm text-primary">rss_feed</span>
                    <h2 className="font-headline-md text-headline-md text-text-main">Live Activity</h2>
                </div>
                <span className="font-code-sm text-code-sm text-secondary flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-secondary animate-pulse"></span>
                    Live
                </span>
            </div>

            {latestItems.length === 0 ? (
                <div className="py-space-md text-center">
                    <p className="font-body-sm text-body-sm text-text-muted">No recent activity yet</p>
                </div>
            ) : (
                <div className="flex flex-col gap-space-sm">
                    {latestItems.map((item, index) => (
                        <ActivityComponent key={item.id} act={item} isLatest={index === 0} />
                    ))}
                </div>
            )}
        </div>
    );
}
