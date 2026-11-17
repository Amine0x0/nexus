import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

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
    const { t } = useTranslation();
    const pctOfGoal = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    return (
        <div
            onClick={() => navigate('/schedule')}
            className="relative overflow-hidden rounded-xl bg-surface-container/70 backdrop-blur-md p-space-md border border-outline flex flex-col justify-between cursor-pointer hover:bg-surface-container/90 transition-all group"
        >
            <div className="flex items-start justify-between">
                <div className="flex items-center gap-space-xs">
                    <div className="p-2 rounded-lg bg-primary-container/20 text-primary group-hover:scale-110 transition-transform">
                        <span className="material-symbols-outlined text-headline-sm">task_alt</span>
                    </div>
                    <div>
                        <span className="font-label-md text-label-md text-text-muted block">
                            {t('dashboard.metrics.tasksProgress', 'Tasks Progress')}
                        </span>
                    </div>
                </div>
            </div>
            <div className="mt-space-md flex items-baseline justify-between">
                <span className="font-headline-xl text-headline-xl text-text-main font-semibold tracking-tight">
                    {completedTasks}
                    <span className="font-body-md text-body-md text-text-muted mx-1">/ {totalTasks}</span>
                </span>
                <span className="font-label-sm text-label-sm text-primary font-medium">
                    {pctOfGoal}% {t('dashboard.metrics.done', 'done')}
                </span>
            </div>
        </div>
    );
};

function RoadmapCard({ totalNotes = 0 }: { totalNotes: number }) {
    const navigate = useNavigate();
    const { t } = useTranslation();

    return (
        <div
            onClick={() => navigate('/notes')}
            className="relative overflow-hidden rounded-xl bg-surface-container/70 backdrop-blur-md p-space-md border border-outline flex flex-col justify-between cursor-pointer hover:bg-surface-container/90 transition-all group"
        >
            <div className="flex items-start justify-between">
                <div className="flex items-center gap-space-xs">
                    <div className="p-2 rounded-lg bg-secondary/10 text-secondary group-hover:scale-110 transition-transform">
                        <span className="material-symbols-outlined text-headline-sm">menu_book</span>
                    </div>
                    <div>
                        <span className="font-label-md text-label-md text-text-muted block">
                            {t('dashboard.metrics.knowledgeBase', 'Knowledge Base')}
                        </span>
                    </div>
                </div>
            </div>
            <div className="mt-space-md flex items-baseline justify-between">
                <span className="font-headline-xl text-headline-xl text-text-main font-semibold tracking-tight">
                    {totalNotes}
                    <span className="font-body-md text-body-md text-text-muted mx-1.5 font-normal">
                        {totalNotes === 1 ? t('dashboard.metrics.note', 'Note') : t('dashboard.metrics.notes', 'Notes')}
                    </span>
                </span>
                <span className="font-code-sm text-code-sm text-secondary font-medium">
                    {t('dashboard.metrics.saved', 'Saved')}
                </span>
            </div>
        </div>
    );
}

const LivePeerRoomCard = ({ peersCount = 0 }: { peersCount: number }) => {
    const navigate = useNavigate();
    const { t } = useTranslation();

    return (
        <div
            onClick={() => navigate('/live-study-rooms')}
            className="relative overflow-hidden rounded-xl bg-surface-container/70 backdrop-blur-md p-space-md border border-outline flex flex-col justify-between cursor-pointer hover:bg-surface-container/90 transition-all group"
        >
            <div className="flex items-start justify-between">
                <div className="flex items-center gap-space-xs">
                    <div className="p-2 rounded-lg bg-surface-container-highest text-on-surface group-hover:scale-110 transition-transform">
                        <span className="material-symbols-outlined text-headline-sm">groups</span>
                    </div>
                    <div>
                        <span className="font-label-md text-label-md text-text-muted block">
                            {t('dashboard.metrics.networkPeers', 'Network Peers')}
                        </span>
                    </div>
                </div>
            </div>
            <div className="mt-space-md flex items-baseline justify-between">
                <span className="font-headline-xl text-headline-xl text-text-main font-semibold tracking-tight">
                    {peersCount}
                    <span className="font-body-md text-body-md text-text-muted mx-1.5 font-normal">
                        {t('dashboard.metrics.active', 'Active')}
                    </span>
                </span>
                <span className="font-label-sm text-label-sm text-secondary font-medium">
                    {t('dashboard.metrics.online', 'Online')}
                </span>
            </div>
        </div>
    );
};

const StudyRoomsCard = ({ roomsCount = 0 }: { roomsCount?: number }) => {
    const navigate = useNavigate();
    const { t } = useTranslation();

    return (
        <div
            onClick={() => navigate('/live-study-rooms')}
            className="relative overflow-hidden rounded-xl bg-surface-container/70 backdrop-blur-md p-space-md border border-outline flex flex-col justify-between cursor-pointer hover:bg-surface-container/90 transition-all group"
        >
            <div className="flex items-start justify-between">
                <div className="flex items-center gap-space-xs">
                    <div className="p-2 rounded-lg bg-surface-container-highest text-secondary group-hover:scale-110 transition-transform">
                        <span className="material-symbols-outlined text-headline-sm">meeting_room</span>
                    </div>
                    <div>
                        <span className="font-label-md text-label-md text-text-muted block">
                            {t('dashboard.metrics.studyRooms', 'Study Rooms')}
                        </span>
                    </div>
                </div>
            </div>
            <div className="mt-space-md flex items-baseline justify-between">
                <span className="font-headline-xl text-headline-xl text-text-main font-semibold tracking-tight">
                    {roomsCount}
                    <span className="font-body-md text-body-md text-text-muted mx-1.5 font-normal">
                        {roomsCount === 1 ? t('dashboard.metrics.room', 'Room') : t('dashboard.metrics.rooms', 'Rooms')}
                    </span>
                </span>
                <span className="font-label-sm text-label-sm text-secondary font-medium">
                    {t('dashboard.metrics.joined', 'Joined')}
                </span>
            </div>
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
