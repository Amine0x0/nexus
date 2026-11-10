import { useNavigate } from 'react-router-dom';

interface MetricProps {
    metrics?: {
        totalTasks?: number;
        completedTasks?: number;
        upcomingTasks?: number;
        totalNotes?: number;
        peersCount?: number;
        roomsCount?: number;
    };
    onlinePeers?: any[];
}

const WeekCard = ({ totalTasks = 0, completedTasks = 0 }: { totalTasks: number; completedTasks: number }) => {
    const navigate = useNavigate();
    const pctOfGoal = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    return (
        <div
            onClick={() => navigate('/schedule')}
            className="relative overflow-hidden rounded-xl bg-surface-container/70 backdrop-blur-md p-space-md shadow-md flex flex-col justify-between cursor-pointer hover:bg-surface-container/90 transition-all group"
        >
            <div className="flex items-start justify-between">
                <div className="flex items-center gap-space-xs">
                    <div className="p-2 rounded-lg bg-primary-container/20 text-primary group-hover:scale-110 transition-transform">
                        <span className="material-symbols-outlined text-headline-sm">task_alt</span>
                    </div>
                    <div>
                        <span className="font-label-md text-label-md text-text-muted block">Tasks Progress</span>
                        <span className="font-code-sm text-code-sm text-on-surface-variant">Scheduled & Completed</span>
                    </div>
                </div>
            </div>
            <div className="mt-space-md flex items-baseline justify-between">
                <span className="font-headline-xl text-headline-xl text-text-main font-semibold tracking-tight">
                    {completedTasks}
                    <span className="font-body-md text-body-md text-text-muted ml-1">/ {totalTasks} done</span>
                </span>
                <span className="font-label-sm text-label-sm text-primary">{pctOfGoal}% finished</span>
            </div>
            {/* <div className="mt-space-sm h-8 w-full">
                <svg className="w-full h-full text-primary" fill="none" preserveAspectRatio="none" viewBox="0 0 100 24">
                    <path
                        d="M0 20 L15 17 L30 19 L45 12 L60 14 L75 8 L90 10 L100 4"
                        stroke="currentColor"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                    />
                    <path
                        d="M0 20 L15 17 L30 19 L45 12 L60 14 L75 8 L90 10 L100 4 L100 24 L0 24 Z"
                        fill="currentColor"
                        fillOpacity="0.1"
                    />
                </svg>
            </div> */}
        </div>
    );
};

function RoadmapCard({ totalNotes = 0 }: { totalNotes: number }) {
    const navigate = useNavigate();

    return (
        <div
            onClick={() => navigate('/notes')}
            className="relative overflow-hidden rounded-xl bg-surface-container/70 backdrop-blur-md p-space-md shadow-md flex flex-col justify-between cursor-pointer hover:bg-surface-container/90 transition-all group"
        >
            <div className="flex items-start justify-between">
                <div className="flex items-center gap-space-xs">
                    <div className="p-2 rounded-lg bg-secondary/10 text-secondary group-hover:scale-110 transition-transform">
                        <span className="material-symbols-outlined text-headline-sm">menu_book</span>
                    </div>
                    <div>
                        <span className="font-label-md text-label-md text-text-muted block">Study Knowledge Base</span>
                        <span className="font-code-sm text-code-sm text-on-surface-variant">Live Notes & Docs</span>
                    </div>
                </div>
            </div>
            <div className="mt-space-md flex items-baseline justify-between">
                <span className="font-headline-xl text-headline-xl text-text-main font-semibold tracking-tight">
                    {totalNotes}
                    <span className="font-body-md text-body-md text-text-muted ml-1 font-normal">Documents</span>
                </span>
                <span className="font-code-sm text-code-sm text-text-muted">Synchronized</span>
            </div>
            {/* <div className="mt-space-sm w-full bg-surface-container-highest rounded-full h-1.5 overflow-hidden">
                <div className="bg-secondary h-1.5 rounded-full" style={{ width: `${Math.min(100, totalNotes * 20)}%` }}></div>
            </div> */}
        </div>
    );
}

const LivePeerRoomCard = ({ peersCount = 0 }: { peersCount: number }) => {
    const navigate = useNavigate();

    return (
        <div
            onClick={() => navigate('/live-study-rooms')}
            className="relative overflow-hidden rounded-xl bg-surface-container/70 backdrop-blur-md p-space-md shadow-md flex flex-col justify-between cursor-pointer hover:bg-surface-container/90 transition-all group"
        >
            <div className="flex items-start justify-between">
                <div className="flex items-center gap-space-xs">
                    <div className="p-2 rounded-lg bg-surface-container-highest text-on-surface group-hover:scale-110 transition-transform">
                        <span className="material-symbols-outlined text-headline-sm">groups</span>
                    </div>
                    <div>
                        <span className="font-label-md text-label-md text-text-muted block">Network Peers</span>
                        <span className="font-code-sm text-code-sm text-on-surface-variant">Campus Collaboration</span>
                    </div>
                </div>
                {/* <div className="relative flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-secondary opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-secondary"></span>
                </div> */}
            </div>
            <div className="mt-space-md flex items-baseline justify-between">
                <span className="font-headline-xl text-headline-xl text-text-main font-semibold tracking-tight">
                    {peersCount}
                    <span className="font-body-md text-body-md text-text-muted ml-1.5 font-normal">Active</span>
                </span>
                <span className="font-label-sm text-label-sm text-secondary font-medium">Real-time presence</span>
            </div>
            {/* <div className="mt-space-sm flex items-center justify-between font-code-sm text-code-sm text-text-muted pt-1">
                <span className="flex items-center gap-1">
                    <span className="h-1 w-1 rounded-full bg-secondary"></span> Chat System
                </span>
                <span className="flex items-center gap-1">
                    <span className="h-1 w-1 rounded-full bg-primary"></span> Online
                </span>
            </div> */}
        </div>
    );
};

const StudyRoomsCard = ({ roomsCount = 0 }: { roomsCount?: number }) => {
    const navigate = useNavigate();

    return (
        <div
            onClick={() => navigate('/live-study-rooms')}
            className="relative overflow-hidden rounded-xl bg-surface-container/70 backdrop-blur-md p-space-md shadow-md flex flex-col justify-between cursor-pointer hover:bg-surface-container/90 transition-all group"
        >
            <div className="flex items-start justify-between">
                <div className="flex items-center gap-space-xs">
                    <div className="p-2 rounded-lg bg-surface-container-highest text-secondary group-hover:scale-110 transition-transform">
                        <span className="material-symbols-outlined text-headline-sm">meeting_room</span>
                    </div>
                    <div>
                        <span className="font-label-md text-label-md text-text-muted block">Live Study Rooms</span>
                        <span className="font-code-sm text-code-sm text-on-surface-variant">Active Memberships</span>
                    </div>
                </div>
                {/* <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-secondary/10 text-secondary font-code-sm text-code-sm font-semibold">
                    <span className="h-1.5 w-1.5 rounded-full bg-secondary animate-pulse"></span>
                    Live
                </span> */}
            </div>
            <div className="mt-space-md flex items-baseline justify-between">
                <span className="font-headline-xl text-headline-xl text-text-main font-semibold tracking-tight">
                    {roomsCount}
                    <span className="font-body-md text-body-md text-text-muted ml-1.5 font-normal">
                        {roomsCount === 1 ? 'Room' : 'Rooms'}
                    </span>
                </span>
                <span className="font-label-sm text-label-sm text-secondary font-medium">Joined</span>
            </div>
            {/* <div className="mt-space-sm flex items-center justify-between font-code-sm text-code-sm text-text-muted pt-1">
                <span className="flex items-center gap-1 truncate">
                    <span className="material-symbols-outlined text-label-sm text-secondary">groups</span>
                    Audio & Text Channels
                </span>
                <span className="text-secondary shrink-0 font-medium group-hover:underline flex items-center gap-0.5">
                    Open <span className="material-symbols-outlined text-xs">arrow_forward</span>
                </span>
            </div> */}
        </div>
    );
};

export function Datametric({ metrics, onlinePeers = [] }: MetricProps) {
    const totalTasks = metrics?.totalTasks ?? 0;
    const completedTasks = metrics?.completedTasks ?? 0;
    const totalNotes = metrics?.totalNotes ?? 0;
    const peersCount = metrics?.peersCount ?? onlinePeers.length;
    const roomsCount = metrics?.roomsCount ?? 0;

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-space-md">
            <WeekCard totalTasks={totalTasks} completedTasks={completedTasks} />
            <RoadmapCard totalNotes={totalNotes} />
            <LivePeerRoomCard peersCount={peersCount} />
            <StudyRoomsCard roomsCount={roomsCount} />
        </div>
    );
}
