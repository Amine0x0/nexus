import { SEED_ACTIVITY_FEED, type ActivityFeedItem } from "../../../../../api/platform/api";

const ActivityComponent = ({ act }: { act: ActivityFeedItem }) => {
    const username = act.username || act.user?.username || 'Peer';
    const actionText = act.action_text || act.actionText || 'Performed activity';
    const timeAgo = act.time_ago || act.timeAgo || 'recently';
    const avatar = act.avatar_url || act.avatarUrl || act.user?.avatar_url || act.user?.avatarUrl;

    return (
        <div className="p-space-sm rounded-lg bg-surface-container-lowest/60 flex items-start gap-space-sm hover:bg-surface-container-high/40 transition-colors">
            {avatar ? (
                <img
                    src={avatar}
                    alt={username}
                    className="h-8 w-8 rounded-full object-cover shrink-0 mt-0.5 border border-white/10"
                />
            ) : (
                <div className="h-8 w-8 rounded-full bg-secondary/20 flex items-center justify-center text-secondary shrink-0 mt-0.5">
                    <span className="material-symbols-outlined text-label-md">workspace_premium</span>
                </div>
            )}
            <div className="flex-1 min-w-0">
                <p className="font-body-sm text-body-sm text-text-main leading-snug">
                    <span className="font-semibold text-primary">{username}</span>{" "}
                    <span className="text-on-surface">{actionText}</span>
                </p>
                <span className="font-code-sm text-code-sm text-text-muted block mt-0.5">{timeAgo}</span>
            </div>
        </div>
    );
};

interface LiveActivityProps {
    activityFeed?: ActivityFeedItem[];
}

export function Live_activity({ activityFeed = SEED_ACTIVITY_FEED }: LiveActivityProps) {
    const act = activityFeed.length > 0 ? activityFeed : SEED_ACTIVITY_FEED;

    return (
        <div
            className="rounded-xl bg-surface-container/80 backdrop-blur-md p-space-lg shadow-xl flex flex-col gap-space-md">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-space-xs">
                    <span
                        className="material-symbols-outlined text-headline-sm text-primary">rss_feed</span>
                    <h2 className="font-headline-md text-headline-md text-text-main">Live Activity</h2>
                </div>
                <span className="font-code-sm text-code-sm text-secondary flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-secondary animate-pulse"></span>
                    Streaming
                </span>
            </div>
            {/* Activity Stream List */}
            <div className="flex flex-col gap-space-sm">
                {act.slice(-4).map((item) => (
                    <ActivityComponent key={item.id} act={item} />
                ))}
            </div>
            <button
                className="w-full py-2 rounded-lg bg-surface-container-high hover:bg-surface-bright text-text-muted hover:text-text-main font-label-md text-label-md transition-colors text-center"
                type="button">
                View All Activity Logs
            </button>
        </div>
    );
}