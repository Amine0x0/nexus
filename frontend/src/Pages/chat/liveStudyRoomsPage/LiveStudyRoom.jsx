import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ApiError, chatApi, getUserTag, setUserTag, TAG_KEY } from './api/chatApi.ts';
import { GatewayClient } from './realtime/gatewayClient.ts';
import {  
    cx, inputClass, fieldInput,  
    statusColors, statusLabels,  
    roomIcon, roomLabel, shortTime, dayLabel, lastTime,  
    formatSize, fileIcon, isImage,  
    unreadDms, plainText, errorText, isTouch, matchesSearch, isEmojiOnly,  
    sameAuthor, isFull,  
    MAX_TEXT, MAX_FILES, MAX_SIZE, FILE_EXTENSIONS, RECENT_KEY,  
    allowedFile, revokePreviews, readRecent,  
} from './utils/chatUtils';  
import { useCopy, useAttachments, useClickOutside, useFileUrl } from './utils/hooks';
import {  
    Icon, StatusDot, Avatar, IconButton, Button, Pill, Badge,  
    EmptyState, ColumnHead, Modal, Refusal, Field, Tab, SettingRow, DraftLine,  
} from './utils/ui_primitives';  
import { RichText } from './utils/RichText';
import { EmojiPicker } from './utils/EmojiPicker';
import {  
    CollectiveRail, CollectiveHeader,  
    RoomCard, ContactRow, RequestRow, ProfilePanel, ChannelPanel,  
} from './components/sidebar';
import { ActionDialog, InviteDialog, MemberManagementModal } from './components/dialogs';  
import {  
    StageHeader, MessageArea, Composer,  
} from './components/stage.jsx';
import { Roster, ProfileModal } from './components/roster.jsx';
import { useTranslation } from 'react-i18next';


// ===== sign in =====

// the team's login stores the tag; this form is for development (paste a seed tag)
function AuthPanel({ error, onSubmit }) {
    const { t } = useTranslation();
    const [userTagId, setUserTagId] = useState('');
    const submit = event => { event.preventDefault(); onSubmit(userTagId.trim()); };
    return <main className="grid min-h-full place-items-center bg-app p-4">
        <form onSubmit={submit} className="w-full max-w-sm rounded-xl border border-primary/15 bg-cont p-6">
            <p className="font-mono text-2xs font-semibold tracking-wider text-secondary uppercase">ChatSystem</p>
            <h1 className="mt-1 text-xl font-bold text-text">{t('chat.auth.title', 'Please sign in')}</h1>
            <p className="mt-1 text-sm text-muted">{t('chat.auth.subtitle', 'Sign in to NexusCampus to use the chat.')}</p>
            <label className="mt-5 block text-xs font-semibold text-muted">
                {t('chat.auth.userTag', 'User tag (development)')}
                {/* the tag is a secret: never shown (ADR 0002) */}
                <input type="password" value={userTagId} onChange={event => setUserTagId(event.target.value)} autoComplete="off" required autoFocus placeholder={t('chat.auth.placeholder', 'Paste your user tag')} className={fieldInput} />
            </label>
            {error && <p className="mt-2 text-xs text-on-danger">{error}</p>}
            <Button type="submit" className="mt-5 w-full">{t('chat.auth.connect', 'Connect')}</Button>
        </form>
    </main>;
}

// ===== page =====

// signs in with the stored tag; without one (or with an unknown one) shows the sign-in screen
export function LiveStudyRooms() {
    const { t } = useTranslation();
    const [me, setMe] = useState(() => getUserTag() ? undefined : null);   // undefined = still checking the tag, null = signed out
    const [error, setError] = useState('');

    const signIn = async () => {
        try { setMe(await chatApi.getMe()); setError(''); }
        catch (cause) {
            setMe(null);
            setError(cause instanceof ApiError && cause.status === 401 ? t('chat.auth.unknownTag', 'This user tag is not known') : errorText(cause, t('chat.auth.signInFailed', 'Sign-in failed')));
        }
    };
    const signOut = message => { setMe(null); setError(message); };

    useEffect(() => {
        if (getUserTag()) signIn();
        // the tag changed in another tab (key null = storage cleared): a removed tag logs out, a new one signs in
        const onStorage = event => {
            if (event.key !== TAG_KEY && event.key !== null) return;
            if (getUserTag()) signIn(); else signOut('');
        };
        window.addEventListener('storage', onStorage);
        return () => window.removeEventListener('storage', onStorage);
    }, []);

    if (me === undefined) return <main className="grid min-h-full place-items-center bg-app p-4 text-sm text-muted">{t('chat.auth.signingIn', 'Signing in…')}</main>;
    if (!me) return <AuthPanel error={error} onSubmit={tag => { setUserTag(tag); signIn(); }} />;
    // key: another user remounts the chat, so nothing of the previous user's state is kept
    return <ChatPage key={me.id} me={me} onSignOut={() => signOut(t('chat.auth.unknownTag', 'This user tag is not known'))} />;
}

// export function LiveStudyRooms() {
//     const users = {
//         jassim:  { id: '1',  username: 'jassim',  tag: '12345678912345678910' },
//         // test: { id: '2', username: 'test', tag: '12345678911' },
//         uu: { id: 'uu', username: 'uu', tag: '12345678912345678911' },
//         yy: { id: 'yy', username: 'yy', tag: '12345678912345678912' },

//     };
//     const which = new URLSearchParams(window.location.search).get('user') ?? 'dev';
//     const me = users[which] ?? users.dev;
//     setUserTag(me.tag);
//     return <ChatPage key={me.id} me={me} onSignOut={() => {}} />;
// }

function ChatPage({ me, onSignOut }) {
    const { t } = useTranslation();
    const [collapsed, setCollapsed] = useState(false);
    const [channelsOpen, setChannelsOpen] = useState(true);
    const [membersOpen, setMembersOpen] = useState(true);
    const [layoutMode, setLayoutMode] = useState('wide');   // 'wide' | 'medium' | 'narrow'
    const shellRef = useRef(null);
    const gatewayRef = useRef(null);
    const [status, setStatus] = useState('online');   // my presence, as last sent
    const [collectives, setCollectives] = useState([]);
    const [rooms, setRooms] = useState([]);
    const [contacts, setContacts] = useState([]);
    const [requests, setRequests] = useState({ incoming: [], outgoing: [] });   // friend requests, from the server
    const [blocked, setBlocked] = useState([]);                                 // users I blocked
    const [members, setMembers] = useState([]);
    const [collectiveId, setCollectiveId] = useState(null);
    const [room, setRoom] = useState(null);
    const [searchOpen, setSearchOpen] = useState(false);
    const [search, setSearch] = useState('');
    const [toast, setToast] = useState('');
    const [messages, setMessages] = useState([]);
    const [connectionStatus, setConnectionStatus] = useState('connecting');
    const [unread, setUnread] = useState({});        // roomId -> count
    const [drafts, setDrafts] = useState({});        // roomId -> half-typed text
    const [typing, setTyping] = useState(null);      // { userId, name }
    const [replyTo, setReplyTo] = useState(null);
    const [editingId, setEditingId] = useState(null);
    const [deleting, setDeleting] = useState(null);
    const [preview, setPreview] = useState(null);
    const [profile, setProfile] = useState(null);
    const [kickTarget, setKickTarget] = useState(null);   // the member the owner is removing
    const [dragging, setDragging] = useState(false);
    const roomRef = useRef(null);
    roomRef.current = room;
    const roomsRef = useRef([]);
    roomsRef.current = rooms;
    const notDms = useRef(new Set());   // channels found not to be a DM (rooms of other collectives)
    const contactsRef = useRef([]);
    contactsRef.current = contacts;
    const typingTimer = useRef(null);
    const typingSentAt = useRef(0);
    const chosenStatus = useRef('online');   // the status picker's choice
    const [syncCount, setSyncCount] = useState(0);   // bumped to fetch everything again
    // upload progress of the message being sent (0..1), null when nothing is sending (ADR 0004: one bar per message)
    const [uploadProgress, setUploadProgress] = useState(null);
    // a room or DM opens on its last 50; scrolling to the top loads the 50 before them (decision #23)
    const [hasMore, setHasMore] = useState(false);
    const [loadingOlder, setLoadingOlder] = useState(false);
    const olderFor = useRef(null);   // the room whose older page is in flight: one load at a time
    const narrow = layoutMode === 'narrow';
    const wide = layoutMode === 'wide';
    const partner = room?.type === 'DM' ? contacts.find(c => c.id === room.partnerId) : null;
    const friendGone = room?.type === 'DM' && !partner;   // the open DM's partner was removed as a friend (by either side)
    const blockedIds = new Set(blocked.map(person => person.id));
    const shownMessages = messages.filter(message => !blockedIds.has(message.senderId));   // a blocked user's messages are hidden

    // toasts are for errors only; a message appearing in the list is its own confirmation
    const notify = message => { setToast(message); window.setTimeout(() => setToast(''), 3000); };
    const fail = fallback => error => notify(errorText(error, fallback));
    const attachments = useAttachments();
    // on smaller screens the side panels are drawers: close them once you picked something
    const closeDrawers = () => { if (narrow) setChannelsOpen(false); if (!wide) setMembersOpen(false); };
    const user = { ...me, status };

    // ----- lists -----

    const loadCollectives = () => chatApi.getCollectives()
        .then(list => {
            setCollectives(list);
            setCollectiveId(current => list.some(c => c.id === current) ? current : list[0]?.id ?? null);
        })
        .catch(fail(t('chat.errors.loadCollectives', 'Collectives failed to load')));
    const loadContacts = () => chatApi.getContacts()
        // the open DM is being read: a count fetched before its read marker landed is not shown
        .then(list => { setContacts(list.map(c => c.channelId === roomRef.current?.id ? { ...c, unreadCount: 0 } : c)); return list; })
        .catch(fail(t('chat.errors.loadContacts', 'Contacts failed to load')));
    const loadRequests = () => chatApi.getFriendRequests().then(setRequests).catch(fail(t('chat.errors.loadRequests', 'Friend requests failed to load')));
    const loadBlocked = () => chatApi.getBlocked().then(setBlocked).catch(fail(t('chat.errors.loadBlocked', 'Blocked users failed to load')));
    // MEMBERSHIP_UPDATE and reconnects: fetch the lists again; the effects below refetch on syncCount too.
    // Contacts come first, so an open DM whose friend is gone is left, not fetched again (it would be refused)
    const resync = () => {
        loadCollectives();
        loadRequests();
        loadBlocked();
        loadContacts().finally(() => setSyncCount(count => count + 1));
    };

    useEffect(() => { loadCollectives(); loadContacts(); loadRequests(); loadBlocked(); }, []);

    // the open room stays open when the list comes again; otherwise the first room opens
    useEffect(() => {
        // no collective left: no rooms (an open DM stays)
        if (!collectiveId) { setRooms([]); setRoom(current => current?.type === 'DM' ? current : null); return undefined; }
        let active = true;
        chatApi.getRooms(collectiveId)
            .then(list => {
                if (!active) return;
                const decorated = list.map((nextRoom, index) => ({
                    ...nextRoom,
                    image: `https://images.unsplash.com/photo-${['1516321318423-f06f85e504b3', '1558655146-d09347e92766', '1542751371-adc38448a05e'][index % 3]}?w=400&h=200&fit=crop`,
                }));
                setRooms(decorated);
                setRoom(current => current?.type === 'DM' ? current : decorated.find(r => r.id === current?.id) ?? decorated[0] ?? null);
            })
            .catch(fail(t('chat.errors.loadRooms', 'Collective rooms failed to load')));
        return () => { active = false; };
    }, [collectiveId, syncCount]);

    // a room loads its messages and members; a DM its messages, and is marked read
    useEffect(() => {
        if (!room || friendGone) return undefined;   // resync fetches contacts before syncCount, so friendGone is fresh here
        let active = true;
        const load = room.type === 'DM'
            ? Promise.all([chatApi.openDm(room.partnerId), chatApi.markDmRead(room.partnerId)])
            : Promise.all([chatApi.getMessages(room.id), chatApi.getMembers(room.id)]);
        load.then(([page, nextMembers]) => {
            if (!active) return;
            setMessages(page.items);
            setHasMore(page.hasMore);
            setMembers(room.type === 'DM' ? [] : nextMembers);   // a DM has no roster
        }).catch(fail(t('chat.errors.loadRoom', 'Room failed to load')));
        return () => { active = false; };
    }, [room?.id, syncCount]);

    // no dead room: a DM with someone who is no longer a friend goes back to the first room
    useEffect(() => { if (friendGone) setRoom(rooms[0] ?? null); }, [friendGone]);

    // the open collective clicked again (from a DM) has no room change to wait for: open its first room now
    const selectCollective = id => { setRoom(id === collectiveId ? rooms[0] ?? null : null); setCollectiveId(id); };
    // DMs are for friends only, and every friend is a contact (ADR 0005)
    const openConversation = person => {
        const contact = contacts.find(c => c.id === person.id);
        if (!contact) return;   // Message only shows for friends
        // the DM's real channel id is the room id: drafts, unread and live events key on it
        setRoom({ id: contact.channelId, name: contact.username, topic: 'Direct message', type: 'DM', partnerId: contact.id });
        closeDrawers();
    };

    // ----- messages -----

    const addMessage = message => {
        setMessages(current => current.some(item => item.id === message.id) ? current : [...current, message]);
    };
    const replaceMessage = message => {
        setMessages(current => current.map(item => item.id === message.id ? message : item));
    };
    const removeMessage = id => setMessages(current => current.filter(item => item.id !== id));
    // rooms and DMs send the same way: a DM's room id is its channel id
    // answers true once the server has the message, so the composer knows whether to empty itself
    const send = (message, files = [], replyTarget = null) => {
        if (!room) return Promise.resolve(false);
        const target = room;
        setUploadProgress(0);
        // 5% steps: the page redraws ~20 times per send, not on every progress event
        return chatApi.sendMessage(target.id, { content: message, replyToId: replyTarget?.id, files }, fraction => setUploadProgress(Math.floor(fraction * 20) / 20))
            .then(sent => { addMessage(sent); return true; })
            .catch(error => {
                fail(t('chat.errors.messageFailed', 'Message failed'))(error);
                // nothing typed is lost: the caption goes back to its room's draft, the reply too if that room is still open
                setDrafts(current => ({ ...current, [target.id]: current[target.id] || message }));
                if (roomRef.current?.id === target.id) setReplyTo(current => current ?? replyTarget);
                return false;
            })
            .finally(() => setUploadProgress(null));
    };
    const setDraft = value => {
        if (!room) return;
        setDrafts(current => ({ ...current, [room.id]: typeof value === 'function' ? value(current[room.id] ?? '') : value }));
    };
    // tell the room you are typing, at most every 3 seconds
    const onTyping = () => {
        if (!room || Date.now() - typingSentAt.current < 3000) return;
        typingSentAt.current = Date.now();
        gatewayRef.current?.sendTyping(room.id);
    };
    const saveEdit = (message, text) => {
        setEditingId(null);
        if (text !== message.message) chatApi.editMessage(message.id, text).then(replaceMessage).catch(fail(t('chat.errors.editFailed', 'Edit failed')));
    };
    const deleteMessage = message => {
        setDeleting(null);
        chatApi.deleteMessage(message.id)
            .then(() => removeMessage(message.id))
            .catch(fail(t('chat.errors.deleteFailed', 'Delete failed')));
    };
    const react = (message, emoji) => {
        chatApi.toggleReaction(message.id, emoji)
            .then(reactions => setMessages(current => current.map(item => item.id === message.id ? { ...item, reactions } : item)))
            .catch(fail(t('chat.errors.reactionFailed', 'Reaction failed')));
    };

    // ----- friends, requests, blocks -----

    // a refusal (4xx) goes back to the card (it rejects); any other error is a toast
    const refusable = (promise, fallback) => promise.catch(error => {
        if (error instanceof ApiError && error.status < 500) throw error;
        fail(fallback)(error);
    });
    // the card's actions: do the call, then fetch what it may have changed
    const friendAction = (call, fallback = t('chat.errors.friendsFailed', 'Friends could not be updated')) =>
        refusable(call().then(() => Promise.all([loadRequests(), loadContacts(), loadBlocked()])), fallback);
    // removing a friend (the old call, kept for the "Remove friend" confirmation)
    const changeFriend = (person, add) => friendAction(() => add ? chatApi.addFriend(person.id) : chatApi.removeFriend(person.id));
    // the Requests tab's rows never reject: an error is a toast
    const answer = (id, accept) => chatApi[accept ? 'acceptFriendRequest' : 'declineFriendRequest'](id)
        .then(() => Promise.all([loadRequests(), loadContacts()]))
        .catch(fail(t('chat.errors.requestFailed', 'Request failed')));
    const cancelRequest = id => chatApi.cancelFriendRequest(id).then(loadRequests).catch(fail(t('chat.errors.requestFailed', 'Request failed')));
    const unblock = id => chatApi.unblockUser(id).then(loadBlocked).catch(fail(t('chat.errors.unblockFailed', 'Unblock failed')));

    // the last message may be hidden by the search: clear it so the edit box shows
    const editLast = () => {
        const last = messages.findLast(message => message.senderId === me.id);
        if (!last) return;
        if (!matchesSearch(last, search)) setSearch('');
        setEditingId(last.id);
    };
    const messageActions = {
        clearSearch: () => setSearch(''),
        reply: setReplyTo,
        startEdit: message => setEditingId(message.id),
        cancelEdit: () => setEditingId(null),
        saveEdit,
        askDelete: setDeleting,
        react,
        preview: setPreview,
        // resolves true when older messages were added
        loadOlder: () => {
            if (!room || !hasMore || olderFor.current || !messages.length) return Promise.resolve(false);
            const roomId = room.id;
            olderFor.current = roomId;
            setLoadingOlder(true);
            return chatApi.getMessages(roomId, messages[0].id)
                .then(page => {
                    if (olderFor.current !== roomId) return false;   // switched room meanwhile: drop it
                    // live events only add newer messages, so the loaded list is enough to drop repeats
                    const older = page.items.filter(item => !messages.some(m => m.id === item.id));
                    setMessages(current => [...older, ...current]);
                    setHasMore(page.hasMore);
                    return older.length > 0;
                })
                .catch(error => { fail(t('chat.errors.olderFailed', 'Older messages failed to load'))(error); return false; })
                .finally(() => { if (olderFor.current === roomId) { olderFor.current = null; setLoadingOlder(false); } });
        },
    };
    // a deleted message takes its files with it: its open preview closes instead of showing a freed image
    useEffect(() => {
        if (preview && !messages.some(m => m.attachments?.some(file => file.id === preview.id))) setPreview(null);
    }, [messages]);

    // switching room: drop what belonged to the previous one, and mark this one as read
    useEffect(() => {
        setReplyTo(null);
        setEditingId(null);
        setTyping(null);
        setMessages([]);
        setHasMore(false);
        setLoadingOlder(false);
        olderFor.current = null;
        typingSentAt.current = 0;
        attachments.clear();
        if (!room?.id) { setMembers([]); return; }   // a closed room shows no members
        setContacts(current => current.map(c => c.channelId === room.id ? { ...c, unreadCount: 0 } : c));
        setUnread(current => {
            if (!current[room.id]) return current;
            const next = { ...current };
            delete next[room.id];
            return next;
        });
    }, [room?.id]);

    // ----- presence (sent over the gateway only, ADR 0003) -----

    // the picked status, except that "online" shows as "idle" while the tab is hidden
    const presenceNow = () => document.hidden && chosenStatus.current === 'online' ? 'idle' : chosenStatus.current;
    const sendPresence = () => {
        const next = presenceNow();
        gatewayRef.current?.sendPresence(next);
        setStatus(next);
    };
    const pickStatus = status => { chosenStatus.current = status; sendPresence(); };

    useEffect(() => {
        document.addEventListener('visibilitychange', sendPresence);
        return () => document.removeEventListener('visibilitychange', sendPresence);
    }, []);

    // ----- live events -----

    useEffect(() => {
        const gateway = new GatewayClient();
        gatewayRef.current = gateway;
        let wasReady = false;
        const removeStatus = gateway.onStatus(status => {
            setConnectionStatus(status);
            if (status === 'unauthorized') onSignOut();
            if (status !== 'ready') return;
            // connecting makes you online: put back the status you picked
            if (presenceNow() !== 'online') sendPresence();
            // after a reconnect: fetch what was missed while offline
            if (wasReady) resync();
            wasReady = true;
        });

        const removeCreate = gateway.on('MESSAGE_CREATE', message => {
            const open = message.channelId === roomRef.current?.id;
            const mine = message.senderId === me.id;
            setTyping(current => current?.userId === message.senderId ? null : current);
            if (open) addMessage(message);
            // a DM updates its contact's last message, and its unread count when it is not open
            if (contactsRef.current.some(c => c.channelId === message.channelId)) {
                setContacts(current => current.map(c => c.channelId === message.channelId
                    ? { ...c, lastMessage: plainText(message.message) || t('chat.dialogs.attachment', 'Attachment'), lastMessageAt: message.createdAt, unreadCount: open || mine ? c.unreadCount : c.unreadCount + 1 }
                    : c));
            } else if (!open && !mine) {
                const id = message.channelId;
                const countUnread = () => setUnread(current => ({ ...current, [id]: (current[id] ?? 0) + 1 }));
                if (roomsRef.current.some(r => r.id === id) || notDms.current.has(id)) return countUnread();
                // an unknown channel may be a new friend's DM, whose unread the backend counts: never a room badge.
                // Fetch the contacts once to find out; a room of another collective is then remembered.
                loadContacts().then(list => {
                    if (!list || list.some(c => c.channelId === id)) return;
                    notDms.current.add(id);
                    countUnread();
                });
            }
        });
        // edits and reaction changes carry the whole message
        const removeUpdate = gateway.on('MESSAGE_UPDATE', replaceMessage);
        const removeDelete = gateway.on('MESSAGE_DELETE', event => removeMessage(String(event.message_id)));
        const removeTyping = gateway.on('TYPING_START', event => {
            if (String(event.channel_id) !== roomRef.current?.id) return;
            setTyping({ userId: String(event.user_id), name: event.username });
            clearTimeout(typingTimer.current);
            typingTimer.current = setTimeout(() => setTyping(null), 4000);
        });
        const removePresence = gateway.on('PRESENCE_UPDATE', event => {
            const update = person => person.id === String(event.user_id) ? { ...person, status: event.status } : person;
            setMembers(current => current.map(update));
            setContacts(current => current.map(update));
        });
        const removeMembership = gateway.on('MEMBERSHIP_UPDATE', resync);
        // a request was sent, cancelled, accepted or declined (the other user's side): fetch both lists
        const removeFriendRequest = gateway.on('FRIEND_REQUEST_UPDATE', () => { loadRequests(); loadContacts(); });

        gateway.connect(getUserTag() ?? '');
        return () => {
            [removeStatus, removeCreate, removeUpdate, removeDelete, removeTyping, removePresence, removeMembership, removeFriendRequest].forEach(remove => remove());
            clearTimeout(typingTimer.current);
            gateway.disconnect();
            gatewayRef.current = null;
        }
    }, []);

    // the tab title counts unread messages and the friend requests waiting for an answer
    const totalUnread = Object.values(unread).reduce((total, count) => total + count, 0) + unreadDms(contacts) + requests.incoming.length;
    useEffect(() => {
        document.title = `${totalUnread ? `(${totalUnread}) ` : ''}${room ? `${roomLabel(room)} · NexusCampus` : 'NexusCampus'}`;
    }, [room, totalUnread]);

    useEffect(() => {
        const shell = shellRef.current;
        if (!shell) return undefined;

        const updateLayoutMode = entries => {
            const width = entries[0]?.contentRect.width ?? shell.clientWidth;
            setLayoutMode(width < 768 ? 'narrow' : width < 1280 ? 'medium' : 'wide');
        };
        const observer = new ResizeObserver(updateLayoutMode);
        observer.observe(shell);
        updateLayoutMode([{ contentRect: shell.getBoundingClientRect() }]);
        return () => observer.disconnect();
    }, []);

    // phone: both side panels start closed; tablet: rooms shown, roster closed; desktop: everything shown
    useEffect(() => {
        setChannelsOpen(!narrow);
        setMembersOpen(wide);
    }, [layoutMode]);

    // smaller screens: the left column and the roster slide over the stage instead of sitting beside it
    const leftDrawer = narrow && cx('absolute inset-y-0 left-0 z-30 max-w-[92%] border border-outline transition-transform', !channelsOpen && 'invisible -translate-x-full');
    const rightDrawer = !wide && cx('absolute inset-y-0 right-0 z-30 max-w-[86%] border border-outline transition-transform', !membersOpen && 'invisible translate-x-full');
    const scrim = (narrow && channelsOpen) || (!wide && membersOpen);
    const dropFiles = room && {
        onDragOver: event => { if (event.dataTransfer.types.includes('Files')) { event.preventDefault(); setDragging(true); } },
        onDragLeave: event => { if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false); },
        onDrop: event => { event.preventDefault(); setDragging(false); attachments.add(event.dataTransfer.files); },
    };

    // ===== collectives =====

    const [dialog, setDialog] = useState(null);   // 'create-collective' | 'join' | 'invite' | 'rename' | 'create-room' | 'leave' | 'delete-collective' | 'delete-room' | 'kick'
    const [form, setForm] = useState({ name: '', topic: '', code: '' });
    const [showMemberModal, setShowMemberModal] = useState(false);
    const [bans, setBans] = useState([]);  
    const loadBans = () => collective && chatApi.getBans(collective.id).then(setBans).catch(() => setBans([]));  
    const muteUser = user => chatApi.muteMember(collective.id, user.id).then(resync);  
    const unmuteUser = user => chatApi.unmuteMember(collective.id, user.id).then(resync);  
    const setField = key => event => setForm(current => ({ ...current, [key]: event.target.value }));
    const collective = collectives.find(c => c.id === collectiveId);
    const isOwner = collective?.ownerId === me.id;
    const openDialog = kind => { setForm({ name: kind === 'rename' ? collective?.name ?? '' : '', topic: '', code: '' }); setDialog(kind); };
    const closeDialog = () => setDialog(null);
    // after a create or a join the collective opens; the list is fetched again for the member counts
    const openCollective = next => {
        setCollectives(current => current.some(c => c.id === next.id) ? current : [...current, next]);
        selectCollective(next.id);
        loadCollectives();
    };
    // leaving or deleting moves the page to another collective, never to a dead view
    const goneCollective = id => {
        selectCollective(collectives.find(c => c.id !== id)?.id ?? null);
        setCollectives(current => current.filter(c => c.id !== id));
        loadCollectives();
    };
    const collectiveActions = {
        'create-collective': () => chatApi.createCollective(form.name.trim()).then(openCollective),
        join: () => chatApi.joinInvite(form.code.trim()).then(openCollective),
        rename: () => chatApi.updateCollective(collective.id, { name: form.name.trim() })
            .then(updated => setCollectives(current => current.map(c => c.id === collective.id ? { ...c, ...updated } : c))),
        'create-room': () => chatApi.createRoom(collective.id, { name: form.name.trim(), topic: form.topic.trim() || undefined })
            .then(created => { setRoom(created); resync(); }),
        leave: () => chatApi.leaveCollective(collective.id).then(() => goneCollective(collective.id)),
        'delete-collective': () => chatApi.deleteCollective(collective.id).then(() => goneCollective(collective.id)),
        'delete-room': () => chatApi.deleteRoom(room.id).then(() => { setRoom(rooms.find(r => r.id !== room.id) ?? null); resync(); }),
        kick: () => chatApi.removeMember(collective.id, kickTarget.id).then(resync),
        'manage-members': () => setShowMemberModal(true),
    };

    // the open profile: what the server says about this person (request sent / received, friend, blocked)
    const profileOutgoing = profile && requests.outgoing.find(r => r.to.id === profile.id);
    const profileIncoming = profile && requests.incoming.find(r => r.from.id === profile.id);
    const profileIsFriend = !!profile && contacts.some(c => c.id === profile.id);
    // the owner can add a friend who is not in the open room (any DM has no roster, so the check is on the room's members)
    const handleCollectiveHeaderAction = (kind) => {
        if (kind === 'manage-members') {
            setShowMemberModal(true); loadBans();
            return;
        }

        openDialog(kind);
    };

    const kickUser = user => {  
        if (user.id === me.id) return Promise.reject(new Error(t('chat.errors.removeSelf')));
        return chatApi.removeMember(collective.id, user.id).then(() => { resync(); loadBans(); });  
    };  
    const unbanUser = user => chatApi.unbanMember(collective.id, user.id).then(loadBans);  


    
    return <div className={cx('react-app h-full', collapsed && 'sidebar-collapsed')}>
        {/* <TopBar user={user} onToggleSidebar={() => setCollapsed(v => !v)} /> */}
        {/* <Sidebar collapsed={collapsed} /> */}
        <main className="h-full min-h-0 bg-app sm:p-3 lg:px-6">
            <div ref={shellRef} className="relative flex h-full min-h-0 min-w-0 overflow-hidden bg-lowest border border-outline sm:rounded-xl">
                <div className={cx('flex h-full flex-none', leftDrawer)}>
                    <CollectiveRail
                        collectives={collectives}
                        activeId={collectiveId}
                        meId={me.id}
                        onSelect={selectCollective}
                        onCreate={() => openDialog('create-collective')}
                        onJoin={() => openDialog('join')}
                    />
                    <ChannelPanel
                        header={collective && <CollectiveHeader collective={collective} isOwner={isOwner} room={room} onAction={handleCollectiveHeaderAction} />}
                        user={user}
                        rooms={rooms}
                        contacts={contacts}
                        requests={requests}
                        blocked={blocked}
                        activeRoom={room?.id}
                        unread={unread}
                        drafts={drafts}
                        hidden={!narrow && !channelsOpen}
                        onToggle={() => setChannelsOpen(false)}
                        onSelectRoom={id => { setRoom(rooms.find(r => r.id === id) ?? null); closeDrawers(); }}
                        onSelectContact={openConversation}
                        onStatusChange={pickStatus}
                        onAnswer={answer}
                        onCancelRequest={cancelRequest}
                        onOpenPerson={setProfile}
                        onUnblock={unblock}
                    />
                </div>

                <section className="relative flex min-h-0 min-w-0 flex-1 flex-col bg-surface" {...dropFiles}>
                    <StageHeader
                        room={room}
                        partner={partner}
                        status={connectionStatus}
                        channelsOpen={channelsOpen}
                        membersOpen={membersOpen}
                        searchOpen={searchOpen}
                        onChannels={() => setChannelsOpen(v => !v)}
                        onSearch={() => setSearchOpen(v => !v)}
                        onMembers={() => setMembersOpen(v => !v)}
                        onProfile={setProfile}
                    />
                    {searchOpen && (
                        <div className="flex flex-none items-center gap-2 border-b border-border bg-cont px-3 py-2 text-muted">
                            <Icon>search</Icon>
                            <input autoFocus value={search} onChange={e => setSearch(e.target.value)} placeholder={t('chat.stage.searchPlaceholder', 'Search this room')} className={cx(inputClass, 'h-8 py-0 text-base sm:text-sm')} />
                            <IconButton icon="close" title={t('chat.stage.closeSearch', 'Close search')} onClick={() => { setSearch(''); setSearchOpen(false); }} />
                        </div>
                    )}
                    {/* keyed by room: every scroll position and counter starts fresh in a new room */}
                    <MessageArea key={room?.id} room={room} messages={shownMessages} search={search} me={me.id} editingId={editingId} hasMore={hasMore} loadingOlder={loadingOlder} actions={messageActions} />
                    <Composer
                        room={room}
                        text={drafts[room?.id] ?? ''}
                        setText={setDraft}
                        attachments={attachments}
                        replyTo={replyTo}
                        typing={typing?.name}
                        onTyping={onTyping}
                        onCancelReply={() => setReplyTo(null)}
                        onSend={send}
                        onEditLast={editLast}
                        progress={uploadProgress}
                    />
                    {dragging && <div className="pointer-events-none absolute inset-2 z-40 grid place-items-center rounded-xl border-2 border-dashed border-primary-c bg-surface/85 text-center font-semibold text-text">
                        <span><Icon size={40}>upload_file</Icon><br />{t('chat.stage.dropFiles', { room: roomLabel(room), defaultValue: `Drop files to send them in ${roomLabel(room)}` })}</span>
                    </div>}
                </section>

                <div className={cx('flex h-full flex-none', rightDrawer)}>
                    <Roster members={members} me={me.id} hidden={wide && !membersOpen} canManage={isOwner && room?.type !== 'DM'}
                        onKick={member => { setKickTarget(member); openDialog('kick'); }} onClose={() => setMembersOpen(false)} onOpen={setProfile} />
                </div>

                {scrim && <button aria-label={t('chat.stage.closePanels', 'Close panels')} className="absolute inset-0 z-20 bg-lowest/60 backdrop-blur-sm" onClick={closeDrawers} />}
            </div>
        </main>

        {profile && <ProfileModal person={profile} isMe={profile.id === me.id}
            isFriend={profileIsFriend} outgoing={profileOutgoing} incoming={profileIncoming} isBlocked={blockedIds.has(profile.id)}
            onMessage={person => { openConversation(person); setProfile(null); }}
            onFriend={add => changeFriend(profile, add)}
            onRequest={() => friendAction(() => chatApi.sendFriendRequest(profile.id), t('chat.errors.sendRequestFailed'))}
            onCancel={() => friendAction(() => chatApi.cancelFriendRequest(profileOutgoing.id), t('chat.errors.requestFailed'))}
            onAccept={() => friendAction(() => chatApi.acceptFriendRequest(profileIncoming.id), t('chat.errors.requestFailed'))}
            onDecline={() => friendAction(() => chatApi.declineFriendRequest(profileIncoming.id), t('chat.errors.requestFailed'))}
            onBlock={() => friendAction(() => chatApi.blockUser(profile.id), t('chat.errors.blockFailed'))}
            onUnblock={() => friendAction(() => chatApi.unblockUser(profile.id), t('chat.errors.unblockFailed'))}
            onClose={() => setProfile(null)} />}

        {deleting && <Modal title={t('chat.dialogs.deleteMessageTitle', 'Delete message')} onClose={() => setDeleting(null)}>
            <div className="p-5">
                <h3 className="text-base font-bold text-text">{t('chat.dialogs.deleteMessageConfirm', 'Delete this message?')}</h3>
                <p className="mt-1 text-sm text-muted">{t('chat.dialogs.deleteMessageDesc', { room: roomLabel(room), defaultValue: `Everyone in ${roomLabel(room)} will stop seeing it. This can't be undone.` })}</p>
                <p className="mt-3 line-clamp-3 rounded-lg bg-lowest p-3 text-sm text-on-surface">{plainText(deleting.message) || t('chat.dialogs.attachment', 'Attachment')}</p>
                <div className="mt-4 flex justify-end gap-2">
                    <Button tone="ghost" autoFocus onClick={() => setDeleting(null)}>{t('common.cancel', 'Cancel')}</Button>
                    <Button tone="danger" onClick={() => deleteMessage(deleting)}>{t('common.delete', 'Delete')}</Button>
                </div>
            </div>
        </Modal>}

        {preview && <Modal wide title={preview.name} onClose={() => setPreview(null)}>
            <img src={preview.url} alt={preview.name} className="max-h-[75dvh] w-full rounded-t-xl bg-lowest object-contain" />
            <div className="flex items-center justify-between gap-3 p-3 text-sm">
                <span className="min-w-0 truncate text-text">{preview.name} <span className="text-muted">· {formatSize(preview.size)}</span></span>
                <a href={preview.url} download={preview.name} className="inline-flex shrink-0 items-center gap-1 text-primary hover:underline"><Icon size={18}>download</Icon>{t('chat.dialogs.download', 'Download')}</a>
            </div>
        </Modal>}

        {dialog === 'invite' && collective && <InviteDialog collective={collective} onClose={closeDialog} />}
        {dialog === 'create-collective' && <ActionDialog title={t('chat.dialogs.createCollectiveTitle', 'Create collective')} action={t('common.create', 'Create')} disabled={!form.name.trim()} onSubmit={collectiveActions[dialog]} onClose={closeDialog}>
            <p className="mt-1 text-sm text-muted">{t('chat.dialogs.createCollectiveDesc', 'You will be its owner. It starts with a #general room.')}</p>
            <Field label={t('chat.dialogs.nameLabel', 'Name')}><input autoFocus required maxLength={50} value={form.name} onChange={setField('name')} className={fieldInput} /></Field>
        </ActionDialog>}
        {dialog === 'join' && <ActionDialog title={t('chat.dialogs.joinTitle', 'Join with code')} action={t('chat.dialogs.join', 'Join')} disabled={!form.code.trim()} onSubmit={collectiveActions[dialog]} onClose={closeDialog}>
            <Field label={t('chat.dialogs.inviteCode', 'Invite code')}><input autoFocus required value={form.code} onChange={setField('code')} autoComplete="off" className={fieldInput} /></Field>
        </ActionDialog>}
        {dialog === 'rename' && collective && <ActionDialog title={t('chat.dialogs.renameTitle')} action={t('chat.dialogs.save')}
            disabled={!form.name.trim() || form.name.trim() === collective.name} onSubmit={collectiveActions[dialog]} onClose={closeDialog}>
            <Field label={t('chat.dialogs.nameLabel')}><input autoFocus required maxLength={50} value={form.name} onChange={setField('name')} className={fieldInput} /></Field>
        </ActionDialog>}
        {dialog === 'create-room' && collective && <ActionDialog title={t('chat.collective.createRoom')} action={t('chat.dialogs.create')} disabled={!form.name.trim()} onSubmit={collectiveActions[dialog]} onClose={closeDialog}>
            <Field label={t('chat.dialogs.nameLabel')}><input autoFocus required maxLength={32} value={form.name} onChange={setField('name')} className={fieldInput} /></Field>
            <Field label={t('chat.dialogs.topicLabel')}><input maxLength={120} value={form.topic} onChange={setField('topic')} className={fieldInput} /></Field>
            <fieldset className="mt-3 flex gap-4 text-sm">
                <legend className="mb-1.5 text-xs font-semibold text-muted">{t('chat.dialogs.typeLabel', 'Type')}</legend>
                <label className="flex items-center gap-1.5 text-text"><input type="radio" name="room-type" defaultChecked className="accent-primary-c" />{t('chat.dialogs.textType', 'Text')}</label>
                <label className="flex cursor-not-allowed items-center gap-1.5 text-muted" title={t('chat.dialogs.comingSoon', 'Coming soon')}><input type="radio" name="room-type" disabled />{t('chat.dialogs.voiceType', 'Voice')} <Pill>{t('chat.dialogs.comingSoon', 'coming soon')}</Pill></label>
            </fieldset>
        </ActionDialog>}

        {dialog === 'kick' && collective && kickTarget && <ActionDialog title={t('chat.dialogs.removeMember')} action={t('chat.dialogs.kickBan')} tone="danger" onSubmit={collectiveActions[dialog]} onClose={closeDialog}>
            <p className="mt-1 text-sm text-muted">{t('chat.dialogs.kickDesc', { user: kickTarget.username, name: collective.name })}</p>
        </ActionDialog>}  
        
        {dialog === 'leave' && collective && <ActionDialog title={t('chat.collective.leaveCollective')} action={t('chat.dialogs.leave')} tone="danger" onSubmit={collectiveActions[dialog]} onClose={closeDialog}>
            <p className="mt-1 text-sm text-muted">{t('chat.dialogs.leaveCollectiveDesc', { name: collective.name })}</p>
        </ActionDialog>}
        {dialog === 'delete-collective' && collective && <ActionDialog title={t('chat.dialogs.deleteCollectiveTitle', 'Delete collective')} action={t('common.delete', 'Delete')} tone="danger" onSubmit={collectiveActions[dialog]} onClose={closeDialog}>
            <p className="mt-1 text-sm text-muted">{t('chat.dialogs.deleteCollectiveDesc', { name: collective.name, defaultValue: `Delete ${collective.name} for everyone? All its rooms and messages go. This can't be undone.` })}</p>
        </ActionDialog>}
                {dialog === 'delete-room' && room && <ActionDialog title={t('chat.dialogs.deleteRoomTitle')} action={t('common.delete')} tone="danger" onSubmit={collectiveActions[dialog]} onClose={closeDialog}>
            <p className="mt-1 text-sm text-muted">{t('chat.dialogs.deleteRoomDesc', { name: roomLabel(room) })}</p>
        </ActionDialog>}

        {showMemberModal && collective && (
            <MemberManagementModal  
                collective={collective}  
                members={members}  
                me={me.id}  
                bans={bans}  
                onClose={() => setShowMemberModal(false)}  
                onKick={kickUser}  
                onUnban={unbanUser}
                onMute={muteUser}  
                onUnmuteMember={unmuteUser} 
            />  
        )}

        {toast && <div role="alert" className="pointer-events-none fixed bottom-6 left-1/2 z-50 flex max-w-[calc(100vw-1.5rem)] -translate-x-1/2 items-center gap-2 rounded-xl bg-highest px-4 py-3 text-xs font-semibold text-on-danger border border-outline ring-1 ring-danger/30">
            <Icon size={18}>error</Icon>{toast}
        </div>}
    </div>;
}