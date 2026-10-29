import { SEED_USER_STATS, SEED_ACTIVE_TRACK, type SeedUserStat, type SeedActiveTrack } from "../../../../../api/platform/api";
interface ActiveStudyProps {
    userStats?: SeedUserStat;
    activeTrack?: SeedActiveTrack;
}

export function Active_study({
    userStats = SEED_USER_STATS,
    activeTrack = SEED_ACTIVE_TRACK,
}: ActiveStudyProps) {
    const progressPct =
        userStats.sprint_progress_pct ??
        userStats.sprintProgressPct ??
        activeTrack.progressPct ??
        SEED_USER_STATS.sprint_progress_pct;

    const radius = 50;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (progressPct / 100) * circumference;

    const trackTitle = activeTrack.title || SEED_ACTIVE_TRACK.title;
    const trackCategory = activeTrack.category || SEED_ACTIVE_TRACK.category;
    const totalModules = activeTrack.totalModules ?? 24;
    const completedModules = activeTrack.completedModules ?? Math.round((progressPct / 100) * totalModules);

    const studyHours = userStats.study_hours_this_week ?? userStats.studyHoursThisWeek ?? SEED_USER_STATS.study_hours_this_week;

    return (
        <div className="rounded-xl bg-surface-container/80 backdrop-blur-md p-space-lg shadow-xl">
            <div className="flex items-center justify-between pb-space-md">
                <div className="flex items-center gap-space-sm">
                    <div
                        className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                        <span className="material-symbols-outlined text-headline-sm">terminal</span>
                    </div>
                    <div>
                        <h2 className="font-headline-md text-headline-md text-text-main">
                            Active Track: {trackTitle}
                        </h2>
                        <span className="font-body-sm text-body-sm text-text-muted">
                            {trackCategory}
                        </span>
                    </div>
                </div>
                <button
                    className="p-1.5 rounded-lg bg-surface-container-high hover:bg-surface-bright text-text-muted hover:text-text-main transition-colors"
                    type="button">
                    <span className="material-symbols-outlined text-headline-sm">open_in_new</span>
                </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-space-lg items-center py-space-xs">
                {/* Circular Radial SVG Progress */}
                <div
                    className="md:col-span-5 flex flex-col items-center justify-center p-space-sm rounded-xl bg-surface-container-lowest/50">
                    <div className="relative flex items-center justify-center">
                        <svg className="w-40 h-40 transform -rotate-90" viewBox="0 0 120 120">
                            <circle
                                className="text-surface-container-highest"
                                cx="60"
                                cy="60"
                                fill="none"
                                r={radius}
                                stroke="currentColor"
                                strokeWidth="8"
                            />
                            {/* Progress Fill */}
                            <circle
                                className="text-primary transition-all duration-1000"
                                cx="60"
                                cy="60"
                                fill="none"
                                r={radius}
                                stroke="currentColor"
                                strokeLinecap="round"
                                strokeWidth="8"
                                strokeDasharray={circumference}
                                strokeDashoffset={strokeDashoffset}
                            />
                        </svg>
                        <div className="absolute flex flex-col items-center justify-center text-center">
                            <span
                                className="font-headline-xl text-headline-xl text-text-main font-bold tracking-tight leading-none">
                                {progressPct}%
                            </span>
                            <span
                                className="font-label-sm text-label-sm text-text-muted mt-1 uppercase tracking-wider">
                                Completed
                            </span>
                        </div>
                    </div>
                    <div
                        className="mt-space-sm flex items-center gap-space-md text-center font-code-sm text-code-sm">
                        <div>
                            <span className="text-text-muted block">Modules</span>
                            <span className="text-text-main font-semibold">{completedModules} / {totalModules}</span>
                        </div>
                        <div className="w-px h-6 bg-surface-container-highest"></div>
                        <div>
                            <span className="text-text-muted block">Lab Hours</span>
                            <span className="text-primary font-semibold">{studyHours}h</span>
                        </div>
                    </div>
                </div>
                {/* Milestone Details & Lab Preview */}
                <div className="md:col-span-7 flex flex-col gap-space-sm">
                    <div
                        className="p-space-md rounded-xl bg-surface-container-high/60 flex flex-col gap-space-xs">
                        <div className="flex items-center justify-between">
                            <span
                                className="font-label-sm text-label-sm text-primary uppercase font-bold tracking-wider">
                                Next Milestone
                            </span>
                            <span
                                className="font-code-sm text-code-sm px-2 py-0.5 rounded bg-surface-container text-secondary">
                                Due in 2 days
                            </span>
                        </div>
                        <h3 className="font-headline-sm text-headline-sm text-text-main">
                            Raft Consensus Protocol Implementation
                        </h3>
                        <p className="font-body-sm text-body-sm text-text-muted">
                            Construct a leader-election state machine in Rust with socket timeouts,
                            log replication heartbeats, and cluster split-brain handling.
                        </p>
                        <div className="flex items-center justify-between pt-space-xs mt-1">
                            <div className="flex items-center gap-2">
                                <span
                                    className="font-code-sm text-code-sm text-on-surface-variant">Prerequisite:</span>
                                <span
                                    className="font-code-sm text-code-sm px-2 py-0.5 rounded bg-surface-container-lowest text-text-main">RPC Frameworks</span>
                            </div>
                            <button
                                className="px-3 py-1 rounded bg-primary text-on-primary font-label-sm text-label-sm hover:brightness-110 transition-all font-semibold"
                                type="button">
                                Launch Lab
                            </button>
                        </div>
                    </div>
                    {/* Module Snapshot Image & Context */}
                    <div
                        className="flex items-center gap-space-sm p-space-sm rounded-lg bg-surface-container-lowest/70">
                        <img className="h-12 w-16 rounded object-cover shrink-0"
                            data-alt="Futuristic cybernetic interface showing abstract distributed system network nodes"
                            src="https://lh3.googleusercontent.com/aida-public/AB6AXuAJ1OjtfT7X8vaRGzOT31yiIt2CLp9tM1js9VVKoVpvJ3pxJfJ1oWZk8SIHC-aIr6eoHhMdKQFNunW-QrNZUqykyFybGWcpII2rRUwK-NGEnnPN2tD1OEJcRLk3eVLZHbzzyU3wSX8CvBoAqLXctnStEzq7gWdYan7LNAMm1NHNZDPe02pKU-Q3Hp-nQdZlJMxmkvJRuNf6FSy7tyKzkrENdtoZwt49c-tneCJvBoGd9gw8PYazZs6EjQ" />
                        <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between">
                                <span
                                    className="font-label-md text-label-md text-text-main truncate">
                                    Lab Sandboxing: Node Cluster Simulation
                                </span>
                                <span className="font-code-sm text-code-sm text-secondary">Ready</span>
                            </div>
                            <span
                                className="font-code-sm text-code-sm text-text-muted truncate block">
                                v8.4.1 sandbox instantiated • 3 worker nodes active
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}