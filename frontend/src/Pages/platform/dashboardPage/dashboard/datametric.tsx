import { SEED_USER_STATS, SEED_ONLINE_PEERS, type SeedUserStat, type SeedUser } from '../../../../api/platform/api';
interface Roadmapcardd {
    userstat: {
        id?: number;
        user_id?: number;
        level?: number;
        xp?: number;
        sprint_progress_pct?: number;
        sprintProgressPct?: number;
        study_hours_this_week?: number;
        studyHoursThisWeek?: number;
        completed_tasks_count?: number;
        completedTasks?: number;
    };
}

const WeekCard = ({ userstat }: Roadmapcardd) => {
    const studyHours = userstat.study_hours_this_week ?? userstat.studyHoursThisWeek ?? SEED_USER_STATS.study_hours_this_week;
    const pctOfGoal = Math.round((studyHours / 40) * 100);

    return (
        <div
            className="relative overflow-hidden rounded-xl bg-surface-container/70 backdrop-blur-md p-space-md shadow-md flex flex-col justify-between">
            <div className="flex items-start justify-between">
                <div className="flex items-center gap-space-xs">
                    <div className="p-2 rounded-lg bg-primary-container/20 text-primary">
                        <span className="material-symbols-outlined text-headline-sm">timelapse</span>
                    </div>
                    <div>
                        <span className="font-label-md text-label-md text-text-muted block">Weekly Focus Time</span>
                        <span className="font-code-sm text-code-sm text-on-surface-variant">Mon - Sun Target: 40h</span>
                    </div>
                </div>
                <span
                    className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-secondary/10 text-secondary font-code-sm text-code-sm">
                    <span className="material-symbols-outlined text-label-sm">trending_up</span>
                    +12%
                </span>
            </div>
            <div className="mt-space-md flex items-baseline justify-between">
                <span
                    className="font-headline-xl text-headline-xl text-text-main font-semibold tracking-tight">{studyHours}<span
                        className="font-body-md text-body-md text-text-muted ml-1">hrs</span></span>
                <span className="font-label-sm text-label-sm text-primary">{pctOfGoal}% of goal</span>
            </div>
            <div className="mt-space-sm h-8 w-full">
                <svg className="w-full h-full text-primary" fill="none" preserveAspectRatio="none"
                    viewBox="0 0 100 24">
                    <path d="M0 20 L15 17 L30 19 L45 12 L60 14 L75 8 L90 10 L100 4"
                        stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"
                        strokeWidth="2"></path>
                    <path d="M0 20 L15 17 L30 19 L45 12 L60 14 L75 8 L90 10 L100 4 L100 24 L0 24 Z"
                        fill="currentColor" fillOpacity="0.1"></path>
                </svg>
            </div>
        </div>
    );
};

function RoadmapCard({ userstat }: Roadmapcardd) {
    const sprintPct = userstat.sprint_progress_pct ?? userstat.sprintProgressPct ?? SEED_USER_STATS.sprint_progress_pct;
    const completedTasks = userstat.completed_tasks_count ?? userstat.completedTasks ?? SEED_USER_STATS.completed_tasks_count;

    return (
        <div
            className="relative overflow-hidden rounded-xl bg-surface-container/70 backdrop-blur-md p-space-md shadow-md flex flex-col justify-between">
            <div className="flex items-start justify-between">
                <div className="flex items-center gap-space-xs">
                    <div className="p-2 rounded-lg bg-secondary/10 text-secondary">
                        <span className="material-symbols-outlined text-headline-sm">alt_route</span>
                    </div>
                    <div>
                        <span className="font-label-md text-label-md text-text-muted block">Roadmap Progress</span>
                        <span className="font-code-sm text-code-sm text-on-surface-variant">Distributed Systems</span>
                    </div>
                </div>
                <span
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-secondary/10 text-secondary font-label-sm text-label-sm font-medium">
                    <span className="h-1.5 w-1.5 rounded-full bg-secondary"></span>
                    On Track
                </span>
            </div>
            <div className="mt-space-md flex items-baseline justify-between">
                <span
                    className="font-headline-xl text-headline-xl text-text-main font-semibold tracking-tight">{sprintPct}<span
                        className="font-body-md text-body-md text-text-muted ml-0.5">%</span></span>
                <span className="font-code-sm text-code-sm text-text-muted">{completedTasks}/35 Units Completed</span>
            </div>
            <div
                className="mt-space-sm w-full bg-surface-container-highest rounded-full h-1.5 overflow-hidden">
                <div className="bg-secondary h-1.5 rounded-full" style={{ width: `${sprintPct}%` }}></div>
            </div>
        </div>
    );
}

const LivePeerRoomCard = ({ onlinePeers = SEED_ONLINE_PEERS }: { onlinePeers?: SeedUser[] }) => {
    const onlineCount = onlinePeers && onlinePeers.length > 0 ? onlinePeers.length : SEED_ONLINE_PEERS.length;
    const activeRooms = Math.max(1, Math.ceil(onlineCount / 2));

    return (
        <div
            className="relative overflow-hidden rounded-xl bg-surface-container/70 backdrop-blur-md p-space-md shadow-md flex flex-col justify-between">
            <div className="flex items-start justify-between">
                <div className="flex items-center gap-space-xs">
                    <div className="p-2 rounded-lg bg-surface-container-highest text-on-surface">
                        <span className="material-symbols-outlined text-headline-sm">groups</span>
                    </div>
                    <div>
                        <span className="font-label-md text-label-md text-text-muted block">Live Peering Rooms</span>
                        <span className="font-code-sm text-code-sm text-on-surface-variant">Mesh Collaboration</span>
                    </div>
                </div>
                <div className="relative flex h-3 w-3">
                    <span
                        className="animate-ping absolute inline-flex h-full w-full rounded-full bg-secondary opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-secondary"></span>
                </div>
            </div>
            <div className="mt-space-md flex items-baseline justify-between">
                <span
                    className="font-headline-xl text-headline-xl text-text-main font-semibold tracking-tight">{activeRooms}<span
                        className="font-body-md text-body-md text-text-muted ml-1.5 font-normal">Rooms</span></span>
                <span className="font-label-sm text-label-sm text-secondary font-medium">{onlineCount} Peers Online</span>
            </div>
            <div
                className="mt-space-sm flex items-center justify-between font-code-sm text-code-sm text-text-muted pt-1">
                <span className="flex items-center gap-1"><span
                    className="h-1 w-1 rounded-full bg-secondary"></span> Mesh Active</span>
                <span className="flex items-center gap-1"><span
                    className="h-1 w-1 rounded-full bg-primary"></span> Live Audio</span>
            </div>
        </div>
    );
};

const SecurityTrustScoreCard = () => (
    <div
        className="relative overflow-hidden rounded-xl bg-surface-container/70 backdrop-blur-md p-space-md shadow-md flex flex-col justify-between">
        <div className="flex items-start justify-between">
            <div className="flex items-center gap-space-xs">
                <div className="p-2 rounded-lg bg-surface-container-highest text-secondary">
                    <span className="material-symbols-outlined text-headline-sm">verified_user</span>
                </div>
                <div>
                    <span className="font-label-md text-label-md text-text-muted block">Security Trust Score</span>
                    <span className="font-code-sm text-code-sm text-on-surface-variant">Fail2ban Verified</span>
                </div>
            </div>
            <span
                className="px-2 py-0.5 rounded-full bg-surface-container-highest font-code-sm text-code-sm text-secondary">Zero Flags</span>
        </div>
        <div className="mt-space-md flex items-baseline justify-between">
            <span
                className="font-headline-xl text-headline-xl text-secondary font-semibold tracking-tight">99.8<span
                    className="font-body-md text-body-md text-text-muted ml-0.5">%</span></span>
            <span className="font-code-sm text-code-sm text-text-muted">Strict Sandbox</span>
        </div>
        <div
            className="mt-space-sm flex items-center gap-1.5 font-code-sm text-code-sm text-text-muted pt-1">
            <span className="material-symbols-outlined text-label-sm text-secondary">check_circle</span>
            <span className="truncate">Daemon running: 0 drops in 24h</span>
        </div>
    </div>
);

interface DatametricProps {
    userstat?: SeedUserStat;
    onlinePeers?: SeedUser[];
}

export function Datametric({ userstat = SEED_USER_STATS, onlinePeers = SEED_ONLINE_PEERS }: DatametricProps) {
    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-space-md">
            <WeekCard userstat={userstat} />
            <RoadmapCard userstat={userstat} />
            <LivePeerRoomCard onlinePeers={onlinePeers} />
            <SecurityTrustScoreCard />
        </div>
    );
}