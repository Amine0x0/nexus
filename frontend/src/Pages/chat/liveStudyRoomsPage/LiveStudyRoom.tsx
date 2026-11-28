import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiError, chatApi, type FriendRequests } from './api/chatApi.ts';
import type { Attachment, Collective, Contact, Message, Presence, Room, User } from './api/types.ts';
import { GatewayClient, type GatewayStatus } from './realtime/gatewayClient.ts';
import {
    ACCEPT_FILES,
    ALLOWED_EXTENSIONS,
    Avatar,
    CONN_BADGE,
    ChatModals,
    ChatSidebar,
    FileItem,
    Icon,
    MAX_FILES,
    MAX_FILE_SIZE,
    QUICK_EMOJIS,
    RosterPanel,
    formatBytes,
    iconBtn,
    inputCls,
    pillBtn,
    type ActiveRoom,
    type BanEntry,
    type LayoutMode,
    type ModalState,
    type PresenceChoice,
    type ProfileTarget,
    type RosterMember,
    type SidebarTab,
    type UploadState,
} from './ChatPanels.tsx';

export function LiveStudyRooms() {
    const { t } = useTranslation();
    const [me, setMe] = useState<User | null | undefined>(undefined);
    const [bootError, setBootError] = useState(false);
    const [retryTick, setRetryTick] = useState(0);

    useEffect(() => {
        let active = true;
        setBootError(false);
        setMe(undefined);
        chatApi.getMe()
            .then(u => { if (active) setMe(u); })
            .catch(err => {
                if (!active) return;
                if (err instanceof ApiError && err.status === 401) setMe(null);
                else setBootError(true);
            });
        return () => { active = false; };
    }, [retryTick]);

    if (bootError) {
        return (
            <main className="grid h-full place-items-center bg-app p-4 text-center text-sm text-muted">
                <div className="space-y-3">
                    <p>{t('chat.errors.unexpected')}</p>
                    <button type="button" className={pillBtn} onClick={() => setRetryTick(n => n + 1)}>
                        {t('chat.connection.reconnecting')}
                    </button>
                </div>
            </main>
        );
    }
    if (me === undefined) return <main className="grid h-full place-items-center bg-app text-sm text-muted">{t('chat.auth.signingIn')}</main>;
    if (!me) return <main className="grid h-full place-items-center bg-app text-sm text-muted">{t('chat.auth.title')}</main>;
    return <ChatApp key={me.id} me={me} onSignOut={() => setMe(null)} />;
}

function ChatApp({ me, onSignOut }: { me: User; onSignOut: () => void }) {
    const { t, i18n } = useTranslation();
    const [collectives, setCollectives] = useState<Collective[]>([]);
    const [collectiveId, setCollectiveId] = useState<string | null>(null);
    const [rooms, setRooms] = useState<Room[]>([]);
    const [room, setRoom] = useState<ActiveRoom | null>(null);
    const [contacts, setContacts] = useState<Contact[]>([]);
    const [requests, setRequests] = useState<FriendRequests>({ incoming: [], outgoing: [] });
    const [blocked, setBlocked] = useState<User[]>([]);
    const [members, setMembers] = useState<RosterMember[]>([]);
    const [bans, setBans] = useState<BanEntry[]>([]);

    const [messages, setMessages] = useState<Message[]>([]);
    const [hasMore, setHasMore] = useState(false);
    const [unread, setUnread] = useState<Record<string, number>>({});
    const [typing, setTyping] = useState<{ userId: string; name: string } | null>(null);
    const [search, setSearch] = useState('');
    const [searchOpen, setSearchOpen] = useState(false);
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [rosterOpen, setRosterOpen] = useState(true);
    const [layout, setLayout] = useState<LayoutMode>('wide');
    const [tab, setTab] = useState<SidebarTab>('rooms');
    const [showBans, setShowBans] = useState(false);

    const [text, setText] = useState('');
    const [files, setFiles] = useState<File[]>([]);
    const [replyTo, setReplyTo] = useState<Message | null>(null);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editText, setEditText] = useState('');
    const [upload, setUpload] = useState<UploadState | null>(null);
    const [preview, setPreview] = useState<Attachment | null>(null);
    const [profile, setProfile] = useState<ProfileTarget | null>(null);

    const [status, setStatus] = useState<PresenceChoice>('online');
    const [connStatus, setConnStatus] = useState<GatewayStatus>('connecting');
    const [error, setError] = useState('');
    const [syncCount, setSyncCount] = useState(0);
    const [roomSync, setRoomSync] = useState(0);
    const [modal, setModal] = useState<ModalState | null>(null);
    const [busyKeys, setBusyKeys] = useState<Set<string>>(() => new Set());

    const containerRef = useRef<HTMLDivElement>(null);
    const prevLayoutRef = useRef<LayoutMode | null>(null);
    const gatewayRef = useRef<GatewayClient | null>(null);
    const roomRef = useRef<ActiveRoom | null>(null);
    const roomsRef = useRef<Room[]>([]);
    const collectivesRef = useRef<Collective[]>([]);
    const contactsRef = useRef<Contact[]>([]);
    const typingTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const errorTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const resyncTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const friendTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const busyRef = useRef(new Set<string>());
    const lastRoomKeyRef = useRef('');
    const typingSentAt = useRef(0);
    const listEndRef = useRef<HTMLDivElement>(null);

    roomRef.current = room;
    roomsRef.current = rooms;
    collectivesRef.current = collectives;
    contactsRef.current = contacts;

    const notify = (err: unknown) => {
        setError(err instanceof Error ? err.message : String(err || t('chat.errors.requestFailed')));
        clearTimeout(errorTimer.current);
        errorTimer.current = setTimeout(() => setError(''), 5000);
    };

    const isBusy = (key: string) => busyKeys.has(key);

    const lock = <T,>(
        key: string,
        task: () => Promise<T>,
        onOk?: (val: T) => void,
        ignoreStatuses?: number[],
        onIgnored?: () => void,
    ) => {
        if (busyRef.current.has(key)) return;
        busyRef.current.add(key);
        setBusyKeys(prev => new Set(prev).add(key));
        void task()
            .then(val => onOk?.(val))
            .catch(err => {
                if (err instanceof ApiError && ignoreStatuses?.includes(err.status)) onIgnored?.();
                else notify(err);
            })
            .finally(() => {
                busyRef.current.delete(key);
                setBusyKeys(prev => {
                    if (!prev.has(key)) return prev;
                    const next = new Set(prev);
                    next.delete(key);
                    return next;
                });
            });
    };

    const loadCollectives = () => chatApi.getCollectives().then(list => {
        if (!Array.isArray(list)) return;
        setCollectives(list);
        setCollectiveId(cur => list.some(c => c.id === cur) ? cur : list[0]?.id ?? null);
    }).catch(notify);

    const loadContacts = () => chatApi.getContacts().then(list => {
        if (Array.isArray(list)) setContacts(list);
    }).catch(notify);

    const loadRequests = () => chatApi.getFriendRequests().then(res => {
        if (res && Array.isArray(res.incoming) && Array.isArray(res.outgoing)) setRequests(res);
    }).catch(notify);

    const loadBlocked = () => chatApi.getBlocked().then(list => {
        if (Array.isArray(list)) setBlocked(list);
    }).catch(notify);

    const resync = () => {
        clearTimeout(resyncTimer.current);
        resyncTimer.current = setTimeout(() => {
            void Promise.all([loadCollectives(), loadContacts(), loadRequests(), loadBlocked()])
                .finally(() => setSyncCount(c => c + 1));
        }, 250);
    };

    const scheduleFriendRefresh = () => {
        clearTimeout(friendTimer.current);
        friendTimer.current = setTimeout(() => {
            void Promise.all([loadRequests(), loadContacts()]);
        }, 200);
    };

    useEffect(() => {
        void Promise.all([loadCollectives(), loadContacts(), loadRequests(), loadBlocked()]);
    }, []);

    useEffect(() => {
        const el = containerRef.current;
        if (!el) return undefined;
        const applyWidth = (w: number) => {
            const next: LayoutMode = w < 768 ? 'narrow' : w < 1180 ? 'medium' : 'wide';
            setLayout(next);
            if (prevLayoutRef.current === next) return;
            prevLayoutRef.current = next;
            if (next === 'narrow') { setSidebarOpen(false); setRosterOpen(false); }
            else if (next === 'medium') { setSidebarOpen(true); setRosterOpen(false); }
            else { setSidebarOpen(true); setRosterOpen(true); }
        };
        applyWidth(el.clientWidth);
        const ro = new ResizeObserver(([entry]) => applyWidth(entry.contentRect.width));
        ro.observe(el);
        return () => ro.disconnect();
    }, []);

    useEffect(() => {
        setShowBans(false);
        if (!collectiveId) {
            setRooms([]);
            setRoom(cur => cur?.type === 'DM' ? cur : null);
            setRoomSync(c => c + 1);
            return;
        }
        let active = true;
        chatApi.getRooms(collectiveId).then(list => {
            if (!active || !Array.isArray(list)) return;
            setRooms(list);
            setRoom(cur => cur?.type === 'DM' ? cur : list.find(r => r.id === cur?.id) ?? list[0] ?? null);
            setRoomSync(c => c + 1);
        }).catch(notify);
        return () => { active = false; };
    }, [collectiveId, syncCount]);

    useEffect(() => {
        setReplyTo(null);
        setEditingId(null);
        setTyping(null);
        if (!room) { lastRoomKeyRef.current = ''; setMessages([]); setMembers([]); return; }
        const roomKey = room.type === 'DM' ? `dm:${room.partnerId}` : `room:${room.id}`;
        const sameRoom = lastRoomKeyRef.current === roomKey;
        lastRoomKeyRef.current = roomKey;
        let active = true;
        if (room.type === 'DM') {
            if (sameRoom) return undefined;
            Promise.all([chatApi.openDm(room.partnerId), chatApi.markDmRead(room.partnerId)])
                .then(([page]) => {
                    if (!active || !page || !Array.isArray(page.items)) return;
                    setMessages(page.items);
                    setHasMore(Boolean(page.hasMore));
                    setMembers([]);
                    if (page.channelId && !room.id) {
                        setRoom(cur => cur?.type === 'DM' && cur.partnerId === room.partnerId ? { ...cur, id: page.channelId } : cur);
                    }
                    const resolvedId = page.channelId ?? room.id;
                    if (resolvedId) {
                        setUnread(u => { const n = { ...u }; delete n[resolvedId]; return n; });
                        setContacts(cs => cs.map(c => c.channelId === resolvedId ? { ...c, unreadCount: 0 } : c));
                    }
                    setTimeout(() => listEndRef.current?.scrollIntoView(), 0);
                }).catch(notify);
        } else if (!room.id) {
            return undefined;
        } else if (sameRoom) {
            chatApi.getMembers(room.id)
                .then(nextMembers => { if (active && Array.isArray(nextMembers)) setMembers(nextMembers); })
                .catch(notify);
        } else {
            Promise.all([chatApi.getMessages(room.id), chatApi.getMembers(room.id)])
                .then(([page, nextMembers]) => {
                    if (!active) return;
                    if (page && Array.isArray(page.items)) {
                        setMessages(page.items);
                        setHasMore(Boolean(page.hasMore));
                    }
                    if (Array.isArray(nextMembers)) setMembers(nextMembers);
                    setUnread(u => { const n = { ...u }; delete n[room.id]; return n; });
                    setTimeout(() => listEndRef.current?.scrollIntoView(), 0);
                }).catch(notify);
        }
        return () => { active = false; };
    }, [room?.id, room?.type === 'DM' ? room.partnerId : '', roomSync]);

    useEffect(() => {
        const gw = new GatewayClient();
        gatewayRef.current = gw;
        let wasReady = false;
        const off = [
            gw.onStatus(s => {
                setConnStatus(s);
                if (s === 'unauthorized') onSignOut();
                if (s === 'ready') { if (wasReady) { lastRoomKeyRef.current = ''; resync(); } wasReady = true; }
            }),
            gw.on('MESSAGE_CREATE', (msg: Message) => {
                const open = msg.channelId === roomRef.current?.id;
                const mine = msg.senderId === me.id;
                setTyping(cur => cur?.userId === msg.senderId ? null : cur);
                if (open) {
                    setMessages(cur => cur.some(m => m.id === msg.id) ? cur : [...cur, msg]);
                    setTimeout(() => listEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 0);
                }
                if (contactsRef.current.some(c => c.channelId === msg.channelId)) {
                    setContacts(cs => cs.map(c => c.channelId === msg.channelId
                        ? { ...c, lastMessage: msg.message || t('chat.dialogs.attachment'), unreadCount: open || mine ? c.unreadCount : c.unreadCount + 1 }
                        : c));
                } else if (!open && !mine) {
                    setUnread(u => ({ ...u, [msg.channelId]: (u[msg.channelId] ?? 0) + 1 }));
                }
            }),
            gw.on('MESSAGE_UPDATE', (msg: Message) => setMessages(cur => cur.map(m => m.id === msg.id ? msg : m))),
            gw.on('MESSAGE_DELETE', (ev: { message_id: string }) => setMessages(cur => cur.filter(m => m.id !== String(ev.message_id)))),
            gw.on('TYPING_START', (ev: { channel_id: string; user_id: string; username: string }) => {
                if (String(ev.channel_id) !== roomRef.current?.id) return;
                setTyping({ userId: String(ev.user_id), name: ev.username });
                clearTimeout(typingTimer.current);
                typingTimer.current = setTimeout(() => setTyping(null), 4000);
            }),
            gw.on('PRESENCE_UPDATE', (ev: { user_id: string; status: Presence }) => {
                const patch = <T extends { id: string; status: Presence }>(p: T): T => p.id === String(ev.user_id) ? { ...p, status: ev.status } : p;
                setMembers(cur => cur.map(patch));
                setContacts(cur => cur.map(patch));
            }),
            gw.on('MEMBERSHIP_UPDATE', resync),
            gw.on('FRIEND_REQUEST_UPDATE', scheduleFriendRefresh),
        ];
        gw.connect();
        return () => {
            off.forEach(fn => fn());
            clearTimeout(typingTimer.current);
            clearTimeout(errorTimer.current);
            clearTimeout(resyncTimer.current);
            clearTimeout(friendTimer.current);
            gw.disconnect();
        };
    }, []);

    const collective = collectives.find(c => c.id === collectiveId);
    const isOwner = collective?.ownerId === me.id;
    const blockedIds = new Set(blocked.map(b => b.id));
    const friendIds = new Set(contacts.map(c => c.id));
    const dmUnreadTotal = contacts.reduce((n, c) => n + c.unreadCount, 0);
    const roomUnreadTotal = Object.values(unread).reduce((n, v) => n + v, 0);
    const hasSidebarUnread = dmUnreadTotal + roomUnreadTotal + requests.incoming.length > 0;
    const isNarrow = layout === 'narrow';
    const isRosterOverlay = layout !== 'wide';
    const canShowRoster = Boolean(collective && room?.type !== 'DM');
    const hasOverlayOpen = (isNarrow && sidebarOpen) || (isRosterOverlay && canShowRoster && rosterOpen);
    const live = CONN_BADGE[connStatus] ?? CONN_BADGE.closed;
    const visibleMessages = messages
        .filter(m => !blockedIds.has(m.senderId))
        .filter(m => !search || m.message.toLowerCase().includes(search.toLowerCase()));

    useEffect(() => {
        if (!hasOverlayOpen && !modal && !preview && !profile) return undefined;
        const onKey = (e: KeyboardEvent) => {
            if (e.key !== 'Escape') return;
            if (preview) setPreview(null);
            else if (profile) setProfile(null);
            else if (modal) setModal(null);
            else { if (isNarrow) setSidebarOpen(false); if (isRosterOverlay) setRosterOpen(false); }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [hasOverlayOpen, modal, preview, profile, isNarrow, isRosterOverlay]);

    const openProfile = (target: ProfileTarget) => {
        if (!target?.id) return;
        setProfile(target);
        chatApi.getUser(target.id)
            .then(full => setProfile(cur => cur?.id === full.id ? { ...cur, ...full } : cur))
            .catch(() => {});
    };

    const selectRoom = (nextRoom: ActiveRoom) => {
        setRoom(nextRoom);
        if (isNarrow) setSidebarOpen(false);
    };
    const toggleSidebar = () => setSidebarOpen(open => {
        const next = !open;
        if (next && isNarrow) setRosterOpen(false);
        return next;
    });
    const toggleRoster = () => setRosterOpen(open => {
        const next = !open;
        if (next && isNarrow) setSidebarOpen(false);
        return next;
    });

    const leaveDmIfOpen = (partnerId: string) => {
        if (roomRef.current?.type === 'DM' && roomRef.current.partnerId === partnerId) {
            setRoom(roomsRef.current[0] ?? null);
        }
    };

    const dropCollectiveLocally = (id: string) => {
        const remaining = collectivesRef.current.filter(c => c.id !== id);
        collectivesRef.current = remaining;
        setCollectives(cur => cur.filter(c => c.id !== id));
        setCollectiveId(cur => cur === id ? (remaining[0]?.id ?? null) : cur);
        setRooms([]);
        setRoom(cur => cur?.type === 'DM' ? cur : null);
        resync();
    };

    const dropRoomLocally = (roomId: string) => {
        const remaining = roomsRef.current.filter(x => x.id !== roomId);
        roomsRef.current = remaining;
        setRooms(rs => rs.filter(x => x.id !== roomId));
        if (roomRef.current?.id === roomId) setRoom(remaining[0] ?? null);
        resync();
    };

    const sendMessage = (e: FormEvent | ReactKeyboardEvent) => {
        e.preventDefault();
        if (!room?.id || upload !== null || (!text.trim() && !files.length)) return;
        const body = text.trim();
        const picked = files;
        const target = replyTo;
        setText('');
        setFiles([]);
        setReplyTo(null);
        setUpload({ pct: 0, count: picked.length, size: picked.reduce((n, f) => n + f.size, 0) });
        chatApi.sendMessage(room.id, { content: body, replyToId: target?.id, files: picked }, f => setUpload(u => u ? { ...u, pct: Math.round(f * 100) } : u))
            .then(sent => setMessages(cur => cur.some(m => m.id === sent.id) ? cur : [...cur, sent]))
            .catch(err => { setText(body); setFiles(picked); setReplyTo(target); notify(err); })
            .finally(() => setUpload(null));
    };

    const submitModal = (e: FormEvent) => {
        e.preventDefault();
        if (!modal || modal.mode === 'invite') return;
        const v = modal.value.trim();
        if (!v) { notify(t('chat.errors.actionFailed')); return; }
        if ((modal.mode === 'rename' || modal.mode === 'create-room') && !collective) { setModal(null); return; }
        const actions: Record<Exclude<ModalState['mode'], 'invite'>, () => Promise<void>> = {
            'create-collective': () => chatApi.createCollective(v).then(c => { setCollectiveId(c.id); resync(); }),
            join: () => chatApi.joinInvite(v).then(c => { setCollectiveId(c.id); resync(); }),
            rename: () => chatApi.updateCollective(collective!.id, { name: v }).then(() => { resync(); }),
            'create-room': () => chatApi.createRoom(collective!.id, { name: v, topic: modal.topic.trim() || undefined }).then(r => { selectRoom(r); resync(); }),
        };
        lock('modal:submit', actions[modal.mode], () => setModal(null));
    };

    const loadOlder = () => {
        if (!room?.id || !hasMore || !messages.length) return;
        const roomId = room.id;
        lock(`rooms:older:${roomId}`, () => chatApi.getMessages(roomId, messages[0].id), page => {
            if (!page || !Array.isArray(page.items)) return;
            setMessages(cur => [...page.items.filter(i => !cur.some(m => m.id === i.id)), ...cur]);
            setHasMore(Boolean(page.hasMore));
        });
    };

    const handleRemoveFriend = (userId: string, closeProfileModal = false) =>
        lock(`friend:remove:${userId}`, () => chatApi.removeFriend(userId), () => {
            leaveDmIfOpen(userId);
            if (closeProfileModal) setProfile(null);
            resync();
        }, [404], () => {
            leaveDmIfOpen(userId);
            if (closeProfileModal) setProfile(null);
            resync();
        });

    const handleSendFriendRequest = (userId: string, closeProfileModal = false) =>
        lock(`friend:add:${userId}`, () => chatApi.sendFriendRequest(userId), () => {
            if (closeProfileModal) setProfile(null);
            resync();
        }, [409], () => {
            if (closeProfileModal) setProfile(null);
            resync();
        });

    const handleBlockUser = (userId: string, closeProfileModal = false) =>
        lock(`block:add:${userId}`, () => chatApi.blockUser(userId), () => {
            leaveDmIfOpen(userId);
            if (closeProfileModal) setProfile(null);
            resync();
        }, [404], () => {
            leaveDmIfOpen(userId);
            if (closeProfileModal) setProfile(null);
            resync();
        });

    const handleUnblockUser = (userId: string, closeProfileModal = false) =>
        lock(`block:remove:${userId}`, () => chatApi.unblockUser(userId), () => {
            if (closeProfileModal) setProfile(null);
            void loadBlocked();
        }, [404], () => {
            if (closeProfileModal) setProfile(null);
            void loadBlocked();
        });

    const modalTitle = modal && modal.mode !== 'invite' ? ({
        'create-collective': t('chat.dialogs.createCollectiveTitle'),
        join: t('chat.dialogs.joinTitle'),
        rename: t('chat.dialogs.renameTitle'),
        'create-room': t('chat.dialogs.createRoomTitle'),
    }[modal.mode]) : '';

    return (
        <div ref={containerRef} className="h-full min-h-0 bg-app sm:p-3 md:p-4">
            <div className="relative flex h-full min-h-0 overflow-hidden border-border bg-lowest shadow-xl sm:rounded-2xl sm:border">
                {hasOverlayOpen && (
                    <div aria-hidden="true"
                        className="absolute inset-0 z-20 bg-black/40 backdrop-blur-[1px] transition-opacity"
                        onClick={() => { if (isNarrow) setSidebarOpen(false); if (isRosterOverlay) setRosterOpen(false); }} />
                )}

                <ChatSidebar
                    sidebarOpen={sidebarOpen}
                    isNarrow={isNarrow}
                    collectives={collectives}
                    collectiveId={collectiveId}
                    collective={collective}
                    isOwner={isOwner}
                    tab={tab}
                    dmUnreadTotal={dmUnreadTotal}
                    incomingCount={requests.incoming.length}
                    rooms={rooms}
                    room={room}
                    unread={unread}
                    contacts={contacts}
                    requests={requests}
                    blocked={blocked}
                    me={me}
                    status={status}
                    isBusy={isBusy}
                    onSelectCollective={id => { setRoom(null); setCollectiveId(id); }}
                    onOpenModal={setModal}
                    onCreateInvite={id => lock(`collective:invite:${id}`, () => chatApi.createInvite(id), r => setModal({ mode: 'invite', code: r.code }))}
                    onDeleteCollective={id => lock(`collective:delete:${id}`, () => chatApi.deleteCollective(id), () => dropCollectiveLocally(id), [403, 404], () => dropCollectiveLocally(id))}
                    onLeaveCollective={id => lock(`collective:leave:${id}`, () => chatApi.leaveCollective(id), () => dropCollectiveLocally(id), [403, 404], () => dropCollectiveLocally(id))}
                    onCloseSidebar={() => setSidebarOpen(false)}
                    onSetTab={setTab}
                    onSelectRoom={selectRoom}
                    onDeleteRoom={id => lock(`room:delete:${id}`, () => chatApi.deleteRoom(id), () => dropRoomLocally(id), [403, 404], () => dropRoomLocally(id))}
                    onOpenProfile={openProfile}
                    onDeleteDm={id => lock(`dm:delete:${id}`, () => chatApi.deleteDm(id), () => { leaveDmIfOpen(id); resync(); }, [404], () => { leaveDmIfOpen(id); resync(); })}
                    onAcceptRequest={id => lock(`req:accept:${id}`, () => chatApi.acceptFriendRequest(id), resync, [404, 409], resync)}
                    onDeclineRequest={id => lock(`req:decline:${id}`, () => chatApi.declineFriendRequest(id), () => void loadRequests(), [404, 409], () => void loadRequests())}
                    onCancelRequest={id => lock(`req:cancel:${id}`, () => chatApi.cancelFriendRequest(id), () => void loadRequests(), [404, 409], () => void loadRequests())}
                    onUnblockUser={id => handleUnblockUser(id)}
                    onChangeStatus={next => {
                        setStatus(next);
                        gatewayRef.current?.sendPresence(next);
                    }}
                />

                <main className="flex min-w-0 flex-1 flex-col bg-surface">
                    <header className="flex h-14 flex-none items-center justify-between gap-2 border-b border-border px-2.5 sm:gap-3 sm:px-4">
                        <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
                            <button type="button" title={sidebarOpen ? t('chat.stage.hideSidebar') : t('chat.stage.showSidebar')} aria-expanded={sidebarOpen}
                                className={`relative ${iconBtn} ${sidebarOpen ? 'text-primary' : ''}`} onClick={toggleSidebar}>
                                <Icon name={sidebarOpen ? 'menu_open' : 'menu'} className={sidebarOpen ? 'rtl:rotate-180' : ''} />
                                {!sidebarOpen && hasSidebarUnread && <i className="absolute top-1.5 end-1.5 size-2 rounded-full bg-primary" />}
                            </button>
                            <span className="hidden size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary sm:grid">
                                <Icon name={room?.type === 'DM' ? 'alternate_email' : 'tag'} size={18} />
                            </span>
                            <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                    {room?.type === 'DM' ? (
                                        <button type="button" title={t('chat.channels.viewProfile')} onClick={() => openProfile({ id: room.partnerId, username: room.name })}
                                            className="truncate text-sm font-bold text-text hover:underline">{room.name}</button>
                                    ) : (
                                        <h1 className="truncate text-sm font-bold text-text">{room ? room.name : t('chat.stage.selectRoom')}</h1>
                                    )}
                                    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ${live.cls}`}>
                                        <i className={`size-1.5 rounded-full bg-current ${live.dot ? 'animate-pulse-dot' : ''}`} />{t(live.key)}
                                    </span>
                                </div>
                                {room?.topic && <p className="truncate text-xs text-muted">{room.topic}</p>}
                            </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                            <button type="button" title={t('chat.stage.searchMessages')} className={`${iconBtn} ${searchOpen ? 'bg-primary/10 text-primary' : ''}`}
                                onClick={() => { setSearchOpen(s => !s); setSearch(''); }}><Icon name="search" /></button>
                            {canShowRoster && (
                                <button type="button" title={rosterOpen ? t('chat.roster.hideMembers') : t('chat.roster.showMembers')} aria-expanded={rosterOpen}
                                    className={`${iconBtn} ${rosterOpen ? 'bg-primary/10 text-primary' : ''}`} onClick={toggleRoster}>
                                    <Icon name="group" />
                                </button>
                            )}
                        </div>
                    </header>

                    {searchOpen && (
                        <div className="flex items-center gap-2 border-b border-border bg-cont/60 px-3 py-2 sm:px-4">
                            <Icon name="search" size={16} />
                            <input autoFocus value={search} onChange={e => setSearch(e.target.value)} placeholder={t('chat.stage.filterPlaceholder')} className="flex-1 bg-transparent text-sm outline-none" />
                            <button type="button" title={t('chat.stage.closeSearch')} className={iconBtn} onClick={() => { setSearch(''); setSearchOpen(false); }}><Icon name="close" size={16} /></button>
                        </div>
                    )}

                    <div className="flex-1 space-y-2 overflow-y-auto px-2.5 py-3 sm:px-4">
                        {hasMore && (
                            <button type="button" disabled={room?.id ? isBusy(`rooms:older:${room.id}`) : false} onClick={loadOlder} className={`${pillBtn} mx-auto mb-3 block`}>
                                {t('chat.stage.loadOlder')}
                            </button>
                        )}
                        {!visibleMessages.length && (
                            <div className="grid h-full place-items-center text-center text-sm text-muted">
                                <div><Icon name="forum" size={36} /><p className="mt-2">{room ? t('chat.stage.noMessagesYet') : t('chat.stage.emptyHint')}</p></div>
                            </div>
                        )}
                        {visibleMessages.map(m => (
                            <article key={m.id} tabIndex={0} className="group relative flex gap-2.5 rounded-xl px-2 py-2 outline-none transition-colors hover:bg-low/70 focus-within:bg-low/70 sm:gap-3 sm:px-2.5">
                                <button type="button" title={t('chat.roster.openProfile', { name: m.senderName })} onClick={() => openProfile({ id: m.senderId, username: m.senderName, avatarUrl: m.avatarUrl })} className="self-start rounded-full">
                                    <Avatar user={{ username: m.senderName, avatarUrl: m.avatarUrl }} size={36} />
                                </button>
                                <div className="min-w-0 flex-1">
                                    {m.replyTo && (
                                        <div className="mb-1 flex items-center gap-1.5 text-xs text-muted">
                                            <Icon name="reply" size={14} className="rtl:rotate-180" />
                                            <strong className="font-semibold">{m.replyTo.senderName}</strong>
                                            <span className="truncate">{m.replyTo.message}</span>
                                        </div>
                                    )}
                                    <div className="flex items-baseline gap-2">
                                        <button type="button" onClick={() => openProfile({ id: m.senderId, username: m.senderName, avatarUrl: m.avatarUrl })}
                                            className="text-sm font-semibold text-text hover:underline">{m.senderName}</button>
                                        <time className="text-[11px] text-muted">{new Date(m.createdAt).toLocaleTimeString(i18n.language || undefined, { hour: '2-digit', minute: '2-digit' })}</time>
                                        {m.editedAt && <span className="text-[11px] text-muted">{t('chat.stage.edited')}</span>}
                                    </div>
                                    {editingId === m.id ? (
                                        <form className="mt-1.5 flex gap-2" onSubmit={e => {
                                            e.preventDefault();
                                            const nextText = editText.trim();
                                            if (!nextText) { notify(t('chat.errors.editFailed')); return; }
                                            lock(`msg:edit:${m.id}`, () => chatApi.editMessage(m.id, nextText), u => {
                                                setMessages(cur => cur.map(x => x.id === u.id ? u : x));
                                                setEditingId(null);
                                            });
                                        }}>
                                            <input autoFocus value={editText} onChange={e => setEditText(e.target.value)} className={inputCls} />
                                            <button type="submit" disabled={isBusy(`msg:edit:${m.id}`)} className={pillBtn}>{t('chat.dialogs.save')}</button>
                                            <button type="button" className={pillBtn} onClick={() => setEditingId(null)}>{t('chat.dialogs.cancel')}</button>
                                        </form>
                                    ) : (
                                        <>
                                            {m.message && <p className="mt-0.5 whitespace-pre-wrap break-words text-[15px] leading-relaxed text-text">{m.message}</p>}
                                            {m.attachments?.length > 0 && <div className="flex flex-wrap gap-2">{m.attachments.map(f => <FileItem key={f.id} file={f} onPreview={setPreview} onError={notify} />)}</div>}
                                            {m.reactions?.length > 0 && (
                                                <div className="mt-1.5 flex flex-wrap gap-1">
                                                    {m.reactions.map(r => (
                                                        <button key={r.emoji} type="button"
                                                            disabled={isBusy(`msg:react:${m.id}:${r.emoji}`)}
                                                            onClick={() => lock(`msg:react:${m.id}:${r.emoji}`, () => chatApi.toggleReaction(m.id, r.emoji), rs => setMessages(cur => cur.map(x => x.id === m.id ? { ...x, reactions: rs } : x)))}
                                                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs transition ${r.userIds.includes(me.id) ? 'border-primary bg-primary-c text-on-primary-c' : 'border-border bg-cont hover:border-primary/40'}`}>
                                                            <span>{r.emoji}</span><span>{r.userIds.length}</span>
                                                        </button>
                                                    ))}
                                                </div>
                                            )}
                                        </>
                                    )}
                                </div>
                                {editingId !== m.id && (
                                    <div className="pointer-events-none absolute -top-3 end-2 flex items-center gap-0.5 rounded-lg border border-border bg-lowest p-0.5 opacity-0 shadow-sm transition-opacity group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100">
                                        {QUICK_EMOJIS.map(emoji => (
                                            <button key={emoji} type="button" disabled={isBusy(`msg:react:${m.id}:${emoji}`)} className="grid size-7 place-items-center rounded hover:bg-cont disabled:opacity-40"
                                                onClick={() => lock(`msg:react:${m.id}:${emoji}`, () => chatApi.toggleReaction(m.id, emoji), rs => setMessages(cur => cur.map(x => x.id === m.id ? { ...x, reactions: rs } : x)))}>{emoji}</button>
                                        ))}
                                        <button type="button" title={t('chat.message.reply')} className={iconBtn} onClick={() => setReplyTo(m)}><Icon name="reply" size={16} className="rtl:rotate-180" /></button>
                                        {m.senderId === me.id && <>
                                            <button type="button" title={t('chat.message.edit')} className={iconBtn} onClick={() => { setEditingId(m.id); setEditText(m.message); }}><Icon name="edit" size={16} /></button>
                                            <button type="button" title={t('chat.message.delete')} className={`${iconBtn} hover:text-on-danger`}
                                                disabled={isBusy(`msg:delete:${m.id}`)}
                                                onClick={() => lock(`msg:delete:${m.id}`, () => chatApi.deleteMessage(m.id), () => setMessages(cur => cur.filter(x => x.id !== m.id)), [404], () => setMessages(cur => cur.filter(x => x.id !== m.id)))}>
                                                <Icon name="delete" size={16} />
                                            </button>
                                        </>}
                                    </div>
                                )}
                            </article>
                        ))}
                        <div ref={listEndRef} />
                    </div>

                    <footer className="flex-none px-2.5 pb-2.5 pt-1 sm:px-4 sm:pb-3">
                        <div className="flex h-5 items-center gap-1.5 text-xs text-muted">
                            {typing && <>
                                <span className="flex gap-0.5">{[0, 150, 300].map(d => <i key={d} className="size-1 animate-bounce rounded-full bg-muted" style={{ animationDelay: `${d}ms` }} />)}</span>
                                <span><strong className="font-semibold">{typing.name}</strong> {t('chat.stage.isTyping')}</span>
                            </>}
                        </div>
                        <form onSubmit={sendMessage} className="rounded-xl border border-border bg-cont/50 transition focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15">
                            {replyTo && (
                                <div className="flex items-center justify-between border-b border-border px-3 py-1.5 text-xs text-muted">
                                    <span className="truncate">{t('chat.composer.replyingInline')} <strong className="text-text">{replyTo.senderName}</strong>: {replyTo.message}</span>
                                    <button type="button" title={t('chat.composer.cancelReply')} onClick={() => setReplyTo(null)}><Icon name="close" size={15} /></button>
                                </div>
                            )}
                            {files.length > 0 && (
                                <div className="flex flex-wrap gap-1.5 px-3 pt-2.5 text-xs">
                                    {files.map((f, i) => (
                                        <span key={i} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-lowest px-2 py-1">
                                            <Icon name="attach_file" size={14} />
                                            <span className="max-w-44 truncate">{f.name}</span>
                                            <span className="text-[11px] text-muted">{formatBytes(f.size)}</span>
                                            <button type="button" title={t('chat.composer.removeFile', { name: f.name })} onClick={() => setFiles(fs => fs.filter((_, idx) => idx !== i))}><Icon name="close" size={14} /></button>
                                        </span>
                                    ))}
                                </div>
                            )}
                            {upload && upload.count > 0 && (
                                <div className="mx-3 mt-2.5 space-y-1">
                                    <div className="flex items-center justify-between text-[11px] font-medium text-muted">
                                        <span>{upload.pct < 100
                                            ? t('chat.composer.uploadingProgress', { count: upload.count, size: formatBytes(upload.size) })
                                            : t('chat.composer.processingUpload')}</span>
                                        <span className="tabular-nums text-primary">{upload.pct}%</span>
                                    </div>
                                    <div className="h-2 overflow-hidden rounded-full bg-high">
                                        <div className={`h-full rounded-full bg-primary transition-all duration-150 ${upload.pct === 100 ? 'animate-pulse' : ''}`}
                                            style={{ width: `${upload.pct}%` }} />
                                    </div>
                                </div>
                            )}
                            <div className="flex items-end gap-2 p-2">
                                <label className={`${iconBtn} ${upload !== null ? 'pointer-events-none opacity-40' : 'cursor-pointer'}`} title={t('chat.composer.attachMax')}>
                                    <Icon name="attach_file" />
                                    <input type="file" multiple hidden accept={ACCEPT_FILES} disabled={upload !== null} onChange={e => {
                                        const picked = Array.from(e.target.files ?? []);
                                        e.target.value = '';
                                        const valid: File[] = [];
                                        let firstErr = '';
                                        for (const f of picked) {
                                            const ext = f.name.includes('.') ? f.name.split('.').pop()?.toLowerCase() ?? '' : '';
                                            if (!ALLOWED_EXTENSIONS.has(ext)) {
                                                if (!firstErr) firstErr = t('chat.composer.fileTypeNotAllowed', { name: f.name });
                                            } else if (f.size <= 0) {
                                                if (!firstErr) firstErr = t('chat.composer.fileEmpty', { name: f.name });
                                            } else if (f.size > MAX_FILE_SIZE) {
                                                if (!firstErr) firstErr = t('chat.composer.fileTooLarge', { name: f.name });
                                            } else {
                                                valid.push(f);
                                            }
                                        }
                                        if (files.length + valid.length > MAX_FILES && !firstErr) {
                                            firstErr = t('chat.composer.tooManyFiles');
                                        }
                                        if (firstErr) notify(firstErr);
                                        if (valid.length) setFiles(fs => [...fs, ...valid].slice(0, MAX_FILES));
                                    }} />
                                </label>
                                <textarea rows={1} disabled={!room} value={text} aria-label={t('chat.composer.messageAria')}
                                    onChange={e => {
                                        setText(e.target.value);
                                        if (room?.id && Date.now() - typingSentAt.current > 3000) { typingSentAt.current = Date.now(); gatewayRef.current?.sendTyping(room.id); }
                                    }}
                                    onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) sendMessage(e); }}
                                    placeholder={room ? t('chat.composer.placeholder', { room: `${room.type === 'DM' ? '@' : '#'}${room.name}` }) : t('chat.stage.selectRoom')}
                                    className="max-h-36 flex-1 resize-none bg-transparent py-1.5 text-sm text-text outline-none placeholder:text-muted" />
                                <button type="submit" title={t('chat.composer.send')} disabled={!room?.id || upload !== null || (!text.trim() && !files.length)}
                                    className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-white transition hover:opacity-90 disabled:opacity-40">
                                    <Icon name="send" size={17} className="rtl:rotate-180" />
                                </button>
                            </div>
                        </form>
                    </footer>
                </main>

                {canShowRoster && (
                    <RosterPanel
                        rosterOpen={rosterOpen}
                        isRosterOverlay={isRosterOverlay}
                        isOwner={isOwner}
                        collective={collective}
                        meId={me.id}
                        members={members}
                        bans={bans}
                        showBans={showBans}
                        friendIds={friendIds}
                        isBusy={isBusy}
                        onToggleBans={() => {
                            const nextShow = !showBans;
                            setShowBans(nextShow);
                            if (nextShow && collective) {
                                lock(`bans:load:${collective.id}`, () => chatApi.getBans(collective.id), list => {
                                    if (Array.isArray(list)) setBans(list);
                                });
                            }
                        }}
                        onCloseOverlay={() => setRosterOpen(false)}
                        onOpenProfile={openProfile}
                        onRemoveFriend={id => handleRemoveFriend(id)}
                        onSendFriendRequest={id => handleSendFriendRequest(id)}
                        onBlockUser={id => handleBlockUser(id)}
                        onToggleMute={m => {
                            if (!collective) return;
                            lock(`member:mute:${m.id}`, () => (m.muted ? chatApi.unmuteMember : chatApi.muteMember)(collective.id, m.id), resync, [404], resync);
                        }}
                        onRemoveMember={id => {
                            if (!collective) return;
                            lock(`member:remove:${id}`, () => chatApi.removeMember(collective.id, id), resync, [404], resync);
                        }}
                        onUnbanMember={targetId => {
                            if (!collective) return;
                            lock(`ban:unban:${collective.id}:${targetId}`, () => chatApi.unbanMember(collective.id, targetId), () => {
                                setBans(cur => cur.filter(b => (b.user?.id ?? b.id ?? b.userId ?? '') !== targetId));
                                lock(`bans:load:${collective.id}`, () => chatApi.getBans(collective.id), list => {
                                    if (Array.isArray(list)) setBans(list);
                                });
                            }, [404], () => setBans(cur => cur.filter(b => (b.user?.id ?? b.id ?? b.userId ?? '') !== targetId)));
                        }}
                    />
                )}
            </div>

            <ChatModals
                modal={modal}
                modalTitle={modalTitle}
                modalBusy={isBusy('modal:submit')}
                preview={preview}
                profile={profile}
                meId={me.id}
                status={status}
                friendIds={friendIds}
                blockedIds={blockedIds}
                contacts={contacts}
                isBusy={isBusy}
                onCloseModal={() => setModal(null)}
                onChangeModal={setModal}
                onSubmitModal={submitModal}
                onClosePreview={() => setPreview(null)}
                onCloseProfile={() => setProfile(null)}
                onSelectDm={selectRoom}
                onRemoveFriend={id => handleRemoveFriend(id, true)}
                onSendFriendRequest={id => handleSendFriendRequest(id, true)}
                onUnblockUser={id => handleUnblockUser(id, true)}
                onBlockUser={id => handleBlockUser(id, true)}
            />

            {error && (
                <div role="alert" className="fixed bottom-5 start-1/2 z-50 flex max-w-[90vw] -translate-x-1/2 items-center gap-2 rounded-xl bg-on-danger px-4 py-2 text-xs font-semibold text-white shadow-lg rtl:translate-x-1/2">
                    <span className="truncate">{error}</span>
                    <button type="button" onClick={() => setError('')} className="shrink-0 opacity-80 hover:opacity-100"><Icon name="close" size={15} /></button>
                </div>
            )}
        </div>
    );
}
