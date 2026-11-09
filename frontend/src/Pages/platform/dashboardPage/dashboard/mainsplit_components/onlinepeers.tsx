import { useNavigate } from 'react-router-dom';
import { SEED_ONLINE_PEERS, type SeedUser } from "../../../../../api/platform/api";

const PeersComponent = ({ user }: { user: SeedUser }) => (
    <div
        className="flex items-center justify-between p-space-xs rounded-lg hover:bg-surface-container-high/60 transition-colors">
        <div className="flex items-center gap-space-sm min-w-0">
            <div className="relative">
                <img
                    className="h-9 w-9 rounded-full object-cover"
                    data-alt="user"
                    src={user.avatar_url || user.avatarUrl || `https://i.pravatar.cc/150?u=${user.username}`}
                    alt={user.username}
                />
                <span
                    className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-secondary ring-2 ring-bg-surface"></span>
            </div>
            <div className="min-w-0">
                <span
                    className="font-label-md text-label-md text-text-main truncate block">{user.username}</span>
                <span
                    className="font-code-sm text-code-sm text-text-muted truncate block">{user.user_tag || user.userTag || `@${user.username}`}</span>
            </div>
        </div>
        <div className="flex items-center gap-1">
            <button
                className="p-1.5 rounded-lg bg-surface-container-high text-secondary hover:bg-secondary hover:text-on-secondary transition-all"
                title="Join Audio Channel"
                type="button">
                <span className="material-symbols-outlined text-headline-sm">call</span>
            </button>
        </div>
    </div>
);

interface OnlinePeersProps {
    onlinePeers?: SeedUser[];
}

export function Online_peers({ onlinePeers = SEED_ONLINE_PEERS }: OnlinePeersProps) {
    const navigate = useNavigate();
    const users = onlinePeers.length > 0 ? onlinePeers : SEED_ONLINE_PEERS;
    const cntonline = users.length;

    return (
        <div
            className="rounded-xl bg-surface-container/80 backdrop-blur-md p-space-lg shadow-xl flex flex-col gap-space-md">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-space-xs">
                    <span
                        className="material-symbols-outlined text-headline-sm text-secondary">group</span>
                    <h2 className="font-headline-md text-headline-md text-text-main">Peers Online</h2>
                </div>
                <span
                    className="font-code-sm text-code-sm px-2 py-0.5 rounded-full bg-secondary/10 text-secondary font-semibold">
                    {cntonline} Active
                </span>
            </div>
            {/* Peer List */}
            <div className="flex flex-col gap-space-sm">
                {users.slice(0, 4).map((item) => (
                    <PeersComponent key={item.id} user={item} />
                ))}
            </div>
            <div className="pt-space-xs">
                <button
                    onClick={() => navigate('/Live-Study-Rooms')}
                    className="w-full flex items-center justify-center gap-1 py-1.5 rounded-lg bg-surface-container-lowest text-text-muted hover:text-text-main font-label-sm text-label-sm transition-colors cursor-pointer"
                    type="button">
                    <span>View All Study Buddies</span>
                    <span className="material-symbols-outlined text-label-md">arrow_right_alt</span>
                </button>
            </div>
        </div>
    );
}