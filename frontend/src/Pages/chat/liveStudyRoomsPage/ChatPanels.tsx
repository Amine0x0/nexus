import { useEffect, useState, type FormEvent, type MouseEvent as ReactMouseEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { chatApi, type FriendRequests } from './api/chatApi.ts';
import type { Attachment, Collective, Contact, Member, Presence, Room, User } from './api/types.ts';

export type LayoutMode = 'narrow' | 'medium' | 'wide';
export type SidebarTab = 'rooms' | 'dms' | 'social';
export type PresenceChoice = Exclude<Presence, 'offline'>;
export type RosterMember = Member & { muted?: boolean };
export type BanEntry = Partial<User> & { userId?: string; user?: User };
export type ActiveRoom =
    | { id: string; name: string; topic?: string | null; type: 'TEXT' }
    | { id: string | null; name: string; topic?: string | null; type: 'DM'; partnerId: string };
export type ProfileTarget = {
    id: string;
    username: string;
    avatarUrl?: string | null;
    roleTitle?: string | null;
    currentActivity?: string | null;
    status?: Presence;
};
export type ModalState =
    | { mode: 'invite'; code: string }
    | { mode: 'create-collective' | 'join' | 'rename' | 'create-room'; value: string; topic: string }
    | { mode: 'confirm'; onConfirm: () => void };
export type UploadState = { pct: number; count: number; size: number };

export const QUICK_EMOJIS = ['👍', '❤️', '🔥', '😂'];
export const MAX_FILE_SIZE = 100 * 1024 * 1024;
export const MAX_FILES = 5;
export const ALLOWED_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'pdf', 'txt', 'md', 'zip', 'docx', 'xlsx', 'pptx']);
export const ACCEPT_FILES = [...ALLOWED_EXTENSIONS].map(ext => `.${ext}`).join(',');
export const formatBytes = (b: number) =>
    b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / (1024 * 1024)).toFixed(1)} MB`;

export const STATUS_DOT: Record<Presence, string> = {
    online: 'bg-emerald-500',
    idle: 'bg-amber-400',
    dnd: 'bg-rose-500',
    offline: 'bg-zinc-400',
};

export const iconBtn = 'grid size-8 shrink-0 place-items-center rounded-lg text-muted transition-colors hover:bg-high hover:text-text disabled:opacity-40';
export const pillBtn = 'inline-flex items-center gap-1 rounded-lg border border-border bg-cont px-2.5 py-1 text-xs font-medium text-text transition-colors hover:bg-high disabled:opacity-40';
export const inputCls = 'w-full rounded-lg border border-border bg-lowest px-3 py-2 text-sm text-text outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15';

export const Icon = ({ name, size = 18, className = '' }: { name: string; size?: number; className?: string }) => (
    <span className={`material-symbols-outlined leading-none ${className}`} style={{ fontSize: size }}>{name}</span>
);

export function Avatar({ user, size = 34, status }: { user?: { username?: string; avatarUrl?: string | null }; size?: number; status?: Presence }) {
    const name = user?.username || '?';
    const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?';
    const hue = [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 0);
    return (
        <span className="relative inline-flex shrink-0">
            {user?.avatarUrl
                ? <img src={user.avatarUrl} alt={name} className="rounded-full object-cover" style={{ width: size, height: size }} />
                : <span className="grid place-items-center rounded-full font-bold text-white select-none"
                    style={{ width: size, height: size, fontSize: size * 0.38, background: `hsl(${hue} 52% 42%)` }}>{initials}</span>}
            {status && <i className={`absolute -end-0.5 -bottom-0.5 size-2.5 rounded-full ring-2 ring-low ${STATUS_DOT[status] ?? STATUS_DOT.offline}`} />}
        </span>
    );
}

export function FileItem({ file, onPreview, onError }: { file: Attachment; onPreview: (file: Attachment) => void; onError?: (err: unknown) => void }) {
    const [imgUrl, setImgUrl] = useState<string | null>(null);
    const isImg = file.type?.startsWith('image/');

    useEffect(() => {
        if (!isImg) return undefined;
        let active = true;
        let url: string | null = null;
        chatApi.getFile(file.url).then(blob => {
            if (!active) return;
            url = URL.createObjectURL(blob);
            setImgUrl(url);
        }).catch(() => {});
        return () => { active = false; if (url) URL.revokeObjectURL(url); };
    }, [file.url, isImg]);

    const download = (e: ReactMouseEvent<HTMLAnchorElement>) => {
        e.preventDefault();
        chatApi.getFile(file.url).then(blob => {
            const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: file.name });
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        }).catch(err => onError?.(err));
    };

    if (isImg && imgUrl) {
        return <button type="button" onClick={() => onPreview({ ...file, url: imgUrl })} className="mt-1.5 max-w-full overflow-hidden rounded-lg border border-border transition hover:border-primary/60">
            <img src={imgUrl} alt={file.name} className="max-h-52 max-w-full object-cover sm:max-w-xs" />
        </button>;
    }
    return <a href={file.url} onClick={download} className="mt-1.5 inline-flex items-center gap-2 rounded-lg border border-border bg-cont px-2.5 py-1.5 text-xs text-text transition hover:border-primary/50">
        <Icon name="description" size={16} />
        <span className="max-w-48 truncate font-medium">{file.name}</span>
        {file.size > 0 && <span className="text-[11px] text-muted">{formatBytes(file.size)}</span>}
        <Icon name="download" size={15} />
    </a>;
}

type ChatSidebarProps = {
    sidebarOpen: boolean;
    isNarrow: boolean;
    collectives: Collective[];
    collectiveId: string | null;
    collective?: Collective;
    isOwner: boolean;
    tab: SidebarTab;
    dmUnreadTotal: number;
    incomingCount: number;
    rooms: Room[];
    room: ActiveRoom | null;
    unread: Record<string, number>;
    contacts: Contact[];
    requests: FriendRequests;
    blocked: User[];
    me: User;
    status: PresenceChoice;
    isBusy: (key: string) => boolean;
    onSelectCollective: (id: string) => void;
    onOpenModal: (modal: ModalState) => void;
    onCreateInvite: (collectiveId: string) => void;
    onDeleteCollective: (collectiveId: string) => void;
    onLeaveCollective: (collectiveId: string) => void;
    onCloseSidebar: () => void;
    onSetTab: (tab: SidebarTab) => void;
    onSelectRoom: (room: ActiveRoom) => void;
    onDeleteRoom: (roomId: string) => void;
    onOpenProfile: (target: ProfileTarget) => void;
    onDeleteDm: (partnerId: string) => void;
    onAcceptRequest: (requestId: string) => void;
    onDeclineRequest: (requestId: string) => void;
    onCancelRequest: (requestId: string) => void;
    onUnblockUser: (userId: string) => void;
    onChangeStatus: (status: PresenceChoice) => void;
};

export function ChatSidebar({
    sidebarOpen,
    isNarrow,
    collectives,
    collectiveId,
    collective,
    isOwner,
    tab,
    dmUnreadTotal,
    incomingCount,
    rooms,
    room,
    unread,
    contacts,
    requests,
    blocked,
    me,
    status,
    isBusy,
    onSelectCollective,
    onOpenModal,
    onCreateInvite,
    onDeleteCollective,
    onLeaveCollective,
    onCloseSidebar,
    onSetTab,
    onSelectRoom,
    onDeleteRoom,
    onOpenProfile,
    onDeleteDm,
    onAcceptRequest,
    onDeclineRequest,
    onCancelRequest,
    onUnblockUser,
    onChangeStatus,
}: ChatSidebarProps) {
    const { t } = useTranslation();

    return (
        <div aria-hidden={!sidebarOpen} inert={!sidebarOpen}
            className={isNarrow
                ? `absolute inset-y-0 start-0 z-30 flex w-[min(20rem,88vw)] bg-lowest shadow-2xl transition-transform duration-200 ease-out ${sidebarOpen ? 'translate-x-0' : '-translate-x-full rtl:translate-x-full pointer-events-none'}`
                : `flex-none overflow-hidden transition-[width] duration-200 ease-out ${sidebarOpen ? 'w-80' : 'w-0'}`}>
            <div className={`flex h-full ${isNarrow ? 'w-full' : 'w-80'}`}>
                <nav aria-label={t('chat.dialogs.collectivesLabel')} className="flex w-14 flex-none flex-col items-center gap-2 overflow-y-auto border-e border-border bg-low py-3 sm:w-16">
                    {collectives.map(c => (
                        <button key={c.id} type="button" title={`${c.name} (${c.memberCount})`}
                            onClick={() => onSelectCollective(c.id)}
                            className={`grid size-11 shrink-0 place-items-center text-sm font-bold transition-all duration-200 ${
                                c.id === collectiveId ? 'rounded-xl bg-primary text-white ring-2 ring-primary/30' : 'rounded-full bg-cont text-text hover:rounded-xl hover:bg-high'
                            }`}>
                            {c.name[0]?.toUpperCase()}
                        </button>
                    ))}
                    <button type="button" title={t('chat.rail.joinWithCode')} onClick={() => onOpenModal({ mode: 'join', value: '', topic: '' })}
                        className="mt-auto grid size-11 shrink-0 place-items-center rounded-full bg-cont text-muted transition-all hover:rounded-xl hover:bg-high hover:text-text">
                        <Icon name="key" size={20} />
                    </button>
                    <button type="button" title={t('chat.rail.createCollective')} onClick={() => onOpenModal({ mode: 'create-collective', value: '', topic: '' })}
                        className="grid size-11 shrink-0 place-items-center rounded-full bg-cont text-primary transition-all hover:rounded-xl hover:bg-primary hover:text-white">
                        <Icon name="add" size={22} />
                    </button>
                </nav>

                <aside className="flex min-w-0 flex-1 flex-col border-e border-border bg-low/60">
                    <div className="flex h-14 flex-none items-center justify-between gap-2 border-b border-border px-3">
                        <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-text">{collective?.name ?? t('chat.dialogs.directMessages')}</p>
                            {collective && <p className="text-[11px] text-muted">{t('chat.collective.membersCount', { current: collective.memberCount, max: collective.maxMembers })}</p>}
                        </div>
                        <div className="flex items-center">
                            {collective && (
                                <>
                                    <button type="button" title={t('chat.collective.invitePeople')} className={iconBtn}
                                        disabled={isBusy(`collective:invite:${collective.id}`)}
                                        onClick={() => onCreateInvite(collective.id)}>
                                        <Icon name="person_add" />
                                    </button>
                                    {isOwner ? <>
                                        <button type="button" title={t('chat.dialogs.renameCollective')} className={iconBtn} onClick={() => onOpenModal({ mode: 'rename', value: collective.name, topic: '' })}><Icon name="edit" /></button>
                                        <button type="button" title={t('chat.dialogs.newRoom')} className={iconBtn} onClick={() => onOpenModal({ mode: 'create-room', value: '', topic: '' })}><Icon name="add_circle" /></button>
                                        <button type="button" title={t('chat.collective.deleteCollective')} className={iconBtn}
                                            disabled={isBusy(`collective:delete:${collective.id}`)}
                                            onClick={() => onDeleteCollective(collective.id)}>
                                            <Icon name="delete" />
                                        </button>
                                    </> : (
                                        <button type="button" title={t('chat.collective.leaveCollective')} className={iconBtn}
                                            disabled={isBusy(`collective:leave:${collective.id}`)}
                                            onClick={() => onLeaveCollective(collective.id)}>
                                            <Icon name="logout" className="rtl:rotate-180" />
                                        </button>
                                    )}
                                </>
                            )}
                            {isNarrow && <button type="button" title={t('chat.channels.closeSidebar')} className={iconBtn} onClick={onCloseSidebar}><Icon name="close" size={18} /></button>}
                        </div>
                    </div>

                    <div className="flex flex-none border-b border-border text-xs font-semibold">
                        {([
                            ['rooms', t('chat.channels.rooms'), 0],
                            ['dms', t('chat.channels.dms'), dmUnreadTotal],
                            ['social', t('chat.channels.social'), incomingCount],
                        ] as const).map(([k, label, count]) => (
                            <button key={k} type="button" onClick={() => onSetTab(k)}
                                className={`flex flex-1 items-center justify-center gap-1 py-2.5 transition-colors ${tab === k ? 'border-b-2 border-primary text-primary' : 'text-muted hover:text-text'}`}>
                                {label}
                                {count > 0 && <span className="rounded-full bg-primary px-1.5 text-[10px] leading-4 text-white">{count}</span>}
                            </button>
                        ))}
                    </div>

                    <div className="flex-1 space-y-1 overflow-y-auto p-2">
                        {tab === 'rooms' && (rooms.length ? rooms.map(r => (
                            <div key={r.id} className={`group flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm transition-colors ${room?.id === r.id ? 'bg-primary-c text-on-primary-c font-semibold' : 'text-muted hover:bg-cont hover:text-text'}`}>
                                <Icon name="tag" size={16} />
                                <button type="button" className="min-w-0 flex-1 truncate text-start" onClick={() => onSelectRoom(r)}>{r.name}</button>
                                {r.id && unread[r.id] > 0 && <span className="rounded-full bg-primary px-1.5 text-[10px] text-white">{unread[r.id]}</span>}
                                {isOwner && r.id && (
                                    <button type="button" title={t('chat.dialogs.deleteRoomTitle')}
                                        disabled={isBusy(`room:delete:${r.id}`)}
                                        onClick={() => onDeleteRoom(r.id)}
                                        className="opacity-70 transition-opacity hover:text-on-danger disabled:opacity-40 md:opacity-0 md:group-hover:opacity-100">
                                        <Icon name="close" size={15} />
                                    </button>
                                )}
                            </div>
                        )) : <p className="p-4 text-center text-xs text-muted">{t('chat.channels.noRooms')}</p>)}

                        {tab === 'dms' && (contacts.length ? contacts.map(c => (
                            <div key={c.id} className={`group flex items-center gap-2 rounded-lg px-2 py-1.5 transition-colors ${room?.type === 'DM' && room.partnerId === c.id ? 'bg-primary-c text-on-primary-c' : 'hover:bg-cont'}`}>
                                <button type="button" className="flex min-w-0 flex-1 items-center gap-2.5 text-start" onClick={() => onSelectRoom({ id: c.channelId, name: c.username, type: 'DM', partnerId: c.id })}>
                                    <Avatar user={c} size={30} status={c.status} />
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate text-xs font-semibold text-text">{c.username}</span>
                                        <span className="block truncate text-[11px] text-muted">{c.lastMessage || t('chat.stage.directMessage')}</span>
                                    </span>
                                    {c.unreadCount > 0 && <span className="rounded-full bg-primary px-1.5 text-[10px] text-white">{c.unreadCount}</span>}
                                </button>
                                <button type="button" title={t('chat.channels.viewProfile')} onClick={() => onOpenProfile(c)}
                                    className="text-muted opacity-70 transition-opacity hover:text-text md:opacity-0 md:group-hover:opacity-100"><Icon name="person" size={16} /></button>
                                <button type="button" title={t('chat.channels.deleteDm')}
                                    disabled={isBusy(`dm:delete:${c.id}`)}
                                    onClick={() => onDeleteDm(c.id)}
                                    className="text-muted opacity-70 transition-opacity hover:text-on-danger disabled:opacity-40 md:opacity-0 md:group-hover:opacity-100">
                                    <Icon name="delete" size={15} />
                                </button>
                            </div>
                        )) : <p className="p-4 text-center text-xs text-muted">{t('chat.channels.noContacts')}</p>)}

                        {tab === 'social' && (
                            <div className="space-y-4 p-1 text-xs">
                                <section>
                                    <p className="mb-1.5 font-semibold uppercase tracking-wider text-muted">{t('chat.channels.incomingCount', { count: requests.incoming.length })}</p>
                                    {requests.incoming.map(r => (
                                        <div key={r.id} className="mb-1 flex items-center gap-2 rounded-lg bg-lowest p-1.5">
                                            <Avatar user={r.from} size={26} />
                                            <span className="min-w-0 flex-1 truncate font-medium">{r.from.username}</span>
                                            <button type="button" title={t('chat.profileModal.accept')} className={iconBtn}
                                                disabled={isBusy(`req:accept:${r.id}`) || isBusy(`req:decline:${r.id}`)}
                                                onClick={() => onAcceptRequest(r.id)}>
                                                <Icon name="check" size={16} />
                                            </button>
                                            <button type="button" title={t('chat.profileModal.decline')} className={iconBtn}
                                                disabled={isBusy(`req:accept:${r.id}`) || isBusy(`req:decline:${r.id}`)}
                                                onClick={() => onDeclineRequest(r.id)}>
                                                <Icon name="close" size={16} />
                                            </button>
                                        </div>
                                    ))}
                                </section>
                                <section>
                                    <p className="mb-1.5 font-semibold uppercase tracking-wider text-muted">{t('chat.channels.sentCount', { count: requests.outgoing.length })}</p>
                                    {requests.outgoing.map(r => (
                                        <div key={r.id} className="mb-1 flex items-center gap-2 rounded-lg bg-lowest p-1.5">
                                            <Avatar user={r.to} size={26} />
                                            <span className="min-w-0 flex-1 truncate font-medium">{r.to.username}</span>
                                            <button type="button" title={t('chat.profileModal.cancelRequest')} className={iconBtn}
                                                disabled={isBusy(`req:cancel:${r.id}`)}
                                                onClick={() => onCancelRequest(r.id)}>
                                                <Icon name="close" size={16} />
                                            </button>
                                        </div>
                                    ))}
                                </section>
                                <section>
                                    <p className="mb-1.5 font-semibold uppercase tracking-wider text-muted">{t('chat.channels.blockedCount', { count: blocked.length })}</p>
                                    {blocked.map(u => (
                                        <div key={u.id} className="mb-1 flex items-center gap-2 rounded-lg bg-lowest p-1.5">
                                            <Avatar user={u} size={26} />
                                            <span className="min-w-0 flex-1 truncate font-medium">{u.username}</span>
                                            <button type="button" title={t('chat.profileModal.unblock')} className={iconBtn}
                                                disabled={isBusy(`block:remove:${u.id}`)}
                                                onClick={() => onUnblockUser(u.id)}>
                                                <Icon name="lock_open" size={16} />
                                            </button>
                                        </div>
                                    ))}
                                </section>
                            </div>
                        )}
                    </div>

                    <div className="flex h-14 flex-none items-center gap-2 border-t border-border bg-lowest/80 px-2.5">
                        <button type="button" title={t('chat.channels.viewMyProfile')} onClick={() => onOpenProfile({ ...me, status })}
                            className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg p-1 text-start transition-colors hover:bg-cont">
                            <Avatar user={me} size={32} status={status} />
                            <span className="min-w-0 flex-1 truncate text-xs font-semibold text-text">{me.username}</span>
                        </button>
                        <select aria-label={t('chat.channels.statusLabel')} value={status} onChange={e => onChangeStatus(e.target.value as PresenceChoice)}
                            className="rounded-md bg-cont px-1.5 py-1 text-[11px] text-muted outline-none hover:text-text">
                            <option value="online">{t('chat.status.online')}</option>
                            <option value="idle">{t('chat.status.idle')}</option>
                            <option value="dnd">{t('chat.status.dnd')}</option>
                        </select>
                    </div>
                </aside>
            </div>
        </div>
    );
}

type RosterPanelProps = {
    rosterOpen: boolean;
    isRosterOverlay: boolean;
    isOwner: boolean;
    collective?: Collective;
    meId: string;
    members: RosterMember[];
    bans: BanEntry[];
    showBans: boolean;
    friendIds: Set<string>;
    isBusy: (key: string) => boolean;
    onToggleBans: () => void;
    onCloseOverlay: () => void;
    onOpenProfile: (target: ProfileTarget) => void;
    onRemoveFriend: (userId: string) => void;
    onSendFriendRequest: (userId: string) => void;
    onBlockUser: (userId: string) => void;
    onToggleMute: (member: RosterMember) => void;
    onRemoveMember: (userId: string) => void;
    onUnbanMember: (userId: string) => void;
};

export function RosterPanel({
    rosterOpen,
    isRosterOverlay,
    isOwner,
    collective,
    meId,
    members,
    bans,
    showBans,
    friendIds,
    isBusy,
    onToggleBans,
    onCloseOverlay,
    onOpenProfile,
    onRemoveFriend,
    onSendFriendRequest,
    onBlockUser,
    onToggleMute,
    onRemoveMember,
    onUnbanMember,
}: RosterPanelProps) {
    const { t } = useTranslation();
    return (
        <aside aria-hidden={!rosterOpen} inert={!rosterOpen}
            className={isRosterOverlay
                ? `absolute inset-y-0 end-0 z-30 flex w-[min(17rem,85vw)] bg-lowest shadow-2xl transition-transform duration-200 ease-out ${rosterOpen ? 'translate-x-0' : 'translate-x-full rtl:-translate-x-full pointer-events-none'}`
                : `flex-none overflow-hidden transition-[width] duration-200 ease-out ${rosterOpen ? 'w-64' : 'w-0'}`}>
            <div className={`flex h-full flex-col border-s border-border bg-low/60 ${isRosterOverlay ? 'w-full' : 'w-64'}`}>
                <div className="flex h-14 flex-none items-center justify-between gap-2 border-b border-border px-3">
                    <strong className="text-xs font-bold uppercase tracking-wider text-muted">
                        {showBans ? t('chat.roster.bansCount', { count: bans.length }) : t('chat.roster.membersCount', { count: members.length })}
                    </strong>
                    <div className="flex items-center gap-1">
                        {isOwner && collective && (
                            <button type="button" className={pillBtn} disabled={isBusy(`bans:load:${collective.id}`)} onClick={onToggleBans}>
                                {showBans ? t('chat.roster.membersTab') : t('chat.roster.bansTab')}
                            </button>
                        )}
                        {isRosterOverlay && (
                            <button type="button" title={t('chat.roster.closeMembers')} className={iconBtn} onClick={onCloseOverlay}>
                                <Icon name="close" size={18} />
                            </button>
                        )}
                    </div>
                </div>
                <div className="flex-1 space-y-1.5 overflow-y-auto p-2 text-xs">
                    {showBans ? bans.map(b => {
                        const u = b.user ?? b;
                        const targetId = b.user?.id ?? b.id ?? b.userId ?? '';
                        return (
                            <div key={targetId} className="flex items-center gap-2 rounded-lg bg-lowest p-2">
                                <Avatar user={u} size={28} />
                                <span className="min-w-0 flex-1 truncate font-medium">{u.username}</span>
                                {collective && targetId && (
                                    <button type="button" className={pillBtn} disabled={isBusy(`ban:unban:${collective.id}:${targetId}`)} onClick={() => onUnbanMember(targetId)}>
                                        {t('chat.dialogs.unban')}
                                    </button>
                                )}
                            </div>
                        );
                    }) : members.map(m => (
                        <div key={m.id} className="group flex items-center gap-2 rounded-lg p-1.5 transition-colors hover:bg-cont">
                            <button type="button" onClick={() => onOpenProfile(m)} className="flex min-w-0 flex-1 items-center gap-2 text-start">
                                <Avatar user={m} size={32} status={m.status} />
                                <div className="min-w-0 flex-1">
                                    <p className="truncate font-semibold text-text">
                                        {m.username} {m.id === meId && <span className="text-[10px] text-primary">({t('chat.roster.you')})</span>}
                                    </p>
                                    <p className="truncate text-[11px] text-muted">{m.muted ? t('chat.dialogs.muted') : t(`chat.status.${m.status}`)}</p>
                                </div>
                            </button>
                            {m.id !== meId && (
                                <div className="flex items-center opacity-80 transition-opacity md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100">
                                    {friendIds.has(m.id)
                                        ? <button type="button" title={t('chat.profileModal.removeFriend')} className={iconBtn} disabled={isBusy(`friend:remove:${m.id}`)} onClick={() => onRemoveFriend(m.id)}><Icon name="person_remove" size={16} /></button>
                                        : <button type="button" title={t('chat.profileModal.addFriend')} className={iconBtn} disabled={isBusy(`friend:add:${m.id}`)} onClick={() => onSendFriendRequest(m.id)}><Icon name="person_add" size={16} /></button>}
                                    <button type="button" title={t('chat.profileModal.block')} className={iconBtn} disabled={isBusy(`block:add:${m.id}`)} onClick={() => onBlockUser(m.id)}><Icon name="block" size={16} /></button>
                                    {isOwner && collective && m.id !== collective.ownerId && <>
                                        <button type="button" title={m.muted ? t('chat.dialogs.unmute') : t('chat.dialogs.mute')} className={iconBtn} disabled={isBusy(`member:mute:${m.id}`)} onClick={() => onToggleMute(m)}>
                                            <Icon name={m.muted ? 'volume_up' : 'volume_off'} size={16} />
                                        </button>
                                        <button type="button" title={t('chat.dialogs.kickBan')} className={`${iconBtn} hover:text-on-danger`} disabled={isBusy(`member:remove:${m.id}`)} onClick={() => onRemoveMember(m.id)}>
                                            <Icon name="gavel" size={16} />
                                        </button>
                                    </>}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        </aside>
    );
}

type ChatModalsProps = {
    modal: ModalState | null;
    modalTitle: string;
    modalBusy: boolean;
    preview: Attachment | null;
    profile: ProfileTarget | null;
    meId: string;
    status: PresenceChoice;
    friendIds: Set<string>;
    blockedIds: Set<string>;
    contacts: Contact[];
    isBusy: (key: string) => boolean;
    onCloseModal: () => void;
    onChangeModal: (updater: (cur: ModalState | null) => ModalState | null) => void;
    onSubmitModal: (e: FormEvent) => void;
    onClosePreview: () => void;
    onCloseProfile: () => void;
    onSelectDm: (room: ActiveRoom) => void;
    onRemoveFriend: (userId: string) => void;
    onSendFriendRequest: (userId: string) => void;
    onUnblockUser: (userId: string) => void;
    onBlockUser: (userId: string) => void;
};

export function ChatModals({
    modal,
    modalTitle,
    modalBusy,
    preview,
    profile,
    meId,
    status,
    friendIds,
    blockedIds,
    contacts,
    isBusy,
    onCloseModal,
    onChangeModal,
    onSubmitModal,
    onClosePreview,
    onCloseProfile,
    onSelectDm,
    onRemoveFriend,
    onSendFriendRequest,
    onUnblockUser,
    onBlockUser,
}: ChatModalsProps) {
    const { t } = useTranslation();

    return (
        <>
            {modal && (
                <div className="fixed inset-0 z-[60] grid place-items-center bg-black/40 p-4 backdrop-blur-xs" onClick={onCloseModal}>
                    <div className="w-full max-w-sm rounded-2xl border border-border bg-lowest p-5 shadow-2xl" onClick={e => e.stopPropagation()}>
                        {modal.mode === 'invite' ? (
                            <>
                                <h3 className="text-base font-bold">{t('chat.collective.invitePeople')}</h3>
                                <p className="mt-1 text-xs text-muted">{t('chat.dialogs.singleUse')}</p>
                                <div className="mt-3 flex items-center gap-2">
                                    <code className="min-w-0 flex-1 truncate rounded-lg border border-border bg-cont px-3 py-2 text-xs">{modal.code}</code>
                                    <button type="button" className={pillBtn} onClick={() => { void navigator.clipboard?.writeText(modal.code)?.catch(() => {}); }}><Icon name="content_copy" size={15} />{t('chat.dialogs.copy')}</button>
                                </div>
                                <div className="mt-4 flex justify-end"><button type="button" className={pillBtn} onClick={onCloseModal}>{t('chat.dialogs.close')}</button></div>
                            </>
                        ) : modal.mode === 'confirm' ? (
                            <div className="space-y-4">
                                <h3 className="text-base font-bold text-text">{t('chat.dialogs.confirmPrompt', 'Are you sure?')}</h3>
                                <div className="flex justify-end gap-2">
                                    <button type="button" className={pillBtn} onClick={onCloseModal}>{t('chat.dialogs.cancel')}</button>
                                    <button
                                        type="button"
                                        className="rounded-lg bg-on-danger px-3 py-1.5 text-xs font-semibold text-white transition hover:opacity-90"
                                        onClick={() => {
                                            const run = modal.onConfirm;
                                            onCloseModal();
                                            run();
                                        }}
                                    >
                                        {t('chat.dialogs.confirmAction', 'Confirm')}
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <form onSubmit={onSubmitModal} className="space-y-3">
                                <h3 className="text-base font-bold">{modalTitle}</h3>
                                <input autoFocus required value={modal.value} onChange={e => onChangeModal(m => m && m.mode !== 'invite' && m.mode !== 'confirm' ? { ...m, value: e.target.value } : m)}
                                    placeholder={modal.mode === 'join' ? t('chat.dialogs.joinCodePlaceholder') : t('chat.dialogs.namePlaceholder')} className={inputCls} />
                                {modal.mode === 'create-room' && (
                                    <input value={modal.topic} onChange={e => onChangeModal(m => m && m.mode !== 'invite' && m.mode !== 'confirm' ? { ...m, topic: e.target.value } : m)} placeholder={t('chat.dialogs.topicPlaceholder')} className={inputCls} />
                                )}
                                <div className="flex justify-end gap-2">
                                    <button type="button" className={pillBtn} onClick={onCloseModal}>{t('chat.dialogs.cancel')}</button>
                                    <button type="submit" disabled={modalBusy} className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40">{t('chat.dialogs.save')}</button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            )}

            {preview && (
                <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4 backdrop-blur-xs" onClick={onClosePreview}>
                    <div className="max-w-3xl overflow-hidden rounded-2xl border border-border bg-lowest shadow-2xl" onClick={e => e.stopPropagation()}>
                        <img src={preview.url} alt={preview.name} className="max-h-[75vh] w-full object-contain bg-black/20" />
                        <div className="flex items-center justify-between px-4 py-2.5 text-xs">
                            <span className="truncate font-medium">{preview.name}</span>
                            <a href={preview.url} download={preview.name} className="inline-flex items-center gap-1 text-primary hover:underline"><Icon name="download" size={16} />{t('chat.dialogs.download')}</a>
                        </div>
                    </div>
                </div>
            )}

            {profile && (() => {
                const pStatus: Presence = profile.id === meId ? status : (profile.status ?? 'offline');
                const isFriend = friendIds.has(profile.id);
                const isBlocked = blockedIds.has(profile.id);
                return (
                    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4 backdrop-blur-xs" onClick={onCloseProfile}>
                        <div className="w-full max-w-sm rounded-2xl border border-border bg-lowest p-5 shadow-2xl" onClick={e => e.stopPropagation()}>
                            <div className="flex items-start justify-between gap-3">
                                <div className="flex min-w-0 items-center gap-3.5">
                                    <Avatar user={profile} size={56} status={pStatus} />
                                    <div className="min-w-0">
                                        <h3 className="truncate text-base font-bold text-text">
                                            {profile.username} {profile.id === meId && <span className="text-xs font-medium text-primary">({t('chat.roster.you')})</span>}
                                        </h3>
                                        <span className="mt-0.5 inline-flex items-center gap-1.5 text-xs text-muted">
                                            <i className={`size-2 rounded-full ${STATUS_DOT[pStatus] ?? STATUS_DOT.offline}`} />
                                            {t(`chat.status.${pStatus}`)}
                                        </span>
                                    </div>
                                </div>
                                <button type="button" title={t('chat.dialogs.close')} className={iconBtn} onClick={onCloseProfile}><Icon name="close" size={18} /></button>
                            </div>
                            <dl className="mt-4 space-y-2 rounded-xl border border-border bg-cont/60 p-3 text-xs">
                                <div className="flex justify-between gap-3">
                                    <dt className="text-muted">{t('chat.profileModal.role')}</dt>
                                    <dd className="truncate font-medium text-text">{profile.roleTitle || t('chat.profileModal.memberFallback')}</dd>
                                </div>
                                <div className="flex justify-between gap-3">
                                    <dt className="text-muted">{t('chat.profileModal.doingNow')}</dt>
                                    <dd className="truncate font-medium text-text">{profile.currentActivity || t('chat.profileModal.none')}</dd>
                                </div>
                            </dl>
                            {profile.id !== meId && (
                                <div className="mt-4 flex flex-wrap justify-end gap-2">
                                    {isFriend && (
                                        <button type="button" className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white"
                                            onClick={() => {
                                                const contact = contacts.find(c => c.id === profile.id);
                                                onSelectDm({ id: contact?.channelId ?? null, name: profile.username, type: 'DM', partnerId: profile.id });
                                                onCloseProfile();
                                            }}><Icon name="chat" size={15} />{t('chat.profileModal.message')}</button>
                                    )}
                                    {isFriend ? (
                                        <button type="button" className={pillBtn} disabled={isBusy(`friend:remove:${profile.id}`)} onClick={() => onRemoveFriend(profile.id)}>
                                            {t('chat.profileModal.removeFriend')}
                                        </button>
                                    ) : !isBlocked && (
                                        <button type="button" className={pillBtn} disabled={isBusy(`friend:add:${profile.id}`)} onClick={() => onSendFriendRequest(profile.id)}>
                                            {t('chat.profileModal.addFriend')}
                                        </button>
                                    )}
                                    {isBlocked ? (
                                        <button type="button" className={pillBtn} disabled={isBusy(`block:remove:${profile.id}`)} onClick={() => onUnblockUser(profile.id)}>
                                            {t('chat.profileModal.unblock')}
                                        </button>
                                    ) : (
                                        <button type="button" className={`${pillBtn} hover:text-on-danger`} disabled={isBusy(`block:add:${profile.id}`)} onClick={() => onBlockUser(profile.id)}>
                                            {t('chat.profileModal.block')}
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                );
            })()}
        </>
    );
}
