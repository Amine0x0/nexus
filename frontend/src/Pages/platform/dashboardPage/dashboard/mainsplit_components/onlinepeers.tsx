import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { SeedUser } from '../../../../../api/platform/api';

const PeersComponent = ({ user }: { user: SeedUser }) => {
    const { t } = useTranslation();
    const avatar = user.avatar_url || user.avatarUrl;
    const initial = user.username ? user.username.charAt(0).toUpperCase() : 'P';

    return (
        <div className="flex items-center justify-between p-space-xs rounded-lg hover:bg-surface-container-high/60 transition-colors">
            <div className="flex items-center gap-space-sm min-w-0">
                <div className="relative">
                    {avatar ? (
                        <img
                            className="h-9 w-9 rounded-full object-cover"
                            src={avatar}
                            alt={user.username}
                        />
                    ) : (
                        <div className="h-9 w-9 rounded-full bg-secondary/20 text-secondary flex items-center justify-center font-semibold text-sm">
                            {initial}
                        </div>
                    )}
                    <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-secondary ring-2 ring-bg-surface"></span>
                </div>
                <div className="min-w-0">
                    <span className="font-label-md text-label-md text-text-main truncate block">{user.username}</span>
                    <span className="font-code-sm text-code-sm text-text-muted truncate block">
                        {user.email || user.user_tag || user.userTag || `@${user.username}`}
                    </span>
                </div>
            </div>
            <div className="flex items-center gap-1">
                <button
                    className="p-1.5 rounded-lg bg-surface-container-high text-secondary hover:bg-secondary hover:text-on-secondary transition-all cursor-pointer"
                    title={t('dashboard.peers.joinAudio', 'Join Audio Channel')}
                    type="button"
                >
                    <span className="material-symbols-outlined text-headline-sm">call</span>
                </button>
            </div>
        </div>
    );
};

interface OnlinePeersProps {
    onlinePeers?: SeedUser[];
}

export function Online_peers({ onlinePeers = [] }: OnlinePeersProps) {
    const navigate = useNavigate();
    const nonAdminPeers = onlinePeers.filter((p) => {
        const role = (p.role_title || p.roleTitle || (p as any).role || '').toLowerCase();
        const username = (p.username || '').toLowerCase();
        return !role.includes('admin') && !username.includes('admin');
    });
    const cntonline = nonAdminPeers.length;
    const { t } = useTranslation();

    return (
        <div className="rounded-xl bg-surface-container/80 backdrop-blur-md p-space-lg border border-outline flex flex-col gap-space-md">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-space-xs">
                    <span className="material-symbols-outlined text-headline-sm text-secondary">group</span>
                    <h2 className="font-headline-md text-headline-md text-text-main">
                        {t("dashboard.peers.title", "Peers Online")}
                    </h2>
                </div>
                <span className="font-code-sm text-code-sm px-2 py-0.5 rounded-full bg-secondary/10 text-secondary font-semibold">
                    {cntonline} {t("dashboard.peers.activeBadge", "Active")}
                </span>
            </div>

            {/* Peer List */}
            {nonAdminPeers.length === 0 ? (
                <div className="py-space-md text-center">
                    <p className="font-body-sm text-body-sm text-text-muted">
                        {t("dashboard.peers.noPeers", "No peers currently online")}
                    </p>
                </div>
            ) : (
                <div className="flex flex-col gap-space-sm">
                    {nonAdminPeers.slice(0, 4).map((item) => (
                        <PeersComponent key={item.id} user={item} />
                    ))}
                </div>
            )}

            <div className="pt-space-xs">
                <button
                    onClick={() => navigate('/live-study-rooms')}
                    className="w-full flex items-center justify-center gap-1 py-1.5 rounded-lg bg-surface-container-lowest text-text-muted hover:text-text-main font-label-sm text-label-sm transition-colors cursor-pointer"
                    type="button"
                >
                    <span>{t("dashboard.peers.joinRooms", "Join Live Study Rooms")}</span>
                    <span className="material-symbols-outlined text-label-md rtl:rotate-180">arrow_right_alt</span>
                </button>
            </div>
        </div>
    );
}
