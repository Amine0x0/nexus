import { useTranslation } from 'react-i18next';
import { useState, useRef } from 'react';  
import {  
    cx, inputClass,  
    statusLabels,  
    roomIcon, lastTime,  
    unreadDms, isFull,  
} from '../utils/chatUtils'; 
import { useClickOutside } from '../utils/hooks';  
import {  
    Icon, Avatar, IconButton, Pill, Badge,  
    EmptyState, Tab, SettingRow, DraftLine,  
} from '../utils/ui_primitives';  


export {  
    railAction, CollectiveRail, CollectiveHeader,  
    RoomCard, ContactRow, RequestRow, ProfilePanel, ChannelPanel,  
};  


const railAction = 'grid size-12 place-items-center rounded-full bg-cont text-secondary transition-all hover:rounded-xl hover:bg-secondary hover:text-on-secondary';  

function CollectiveRail({ collectives = [], activeId, meId, onSelect, onCreate, onJoin }) {
    const { t } = useTranslation();
    return <ul className="flex w-18 flex-none flex-col items-center gap-2 overflow-y-auto bg-rail py-3">  
        {collectives.map(c => (  
            <li key={c.id} className="relative">  
                <button type="button" title={c.name} onClick={() => onSelect(c.id)}  
                    className={cx('grid size-12 place-items-center overflow-hidden bg-cover bg-center text-lg font-bold transition-all',  
                        c.id === activeId ? 'rounded-xl bg-primary-c text-on-primary-c ring-2 ring-primary-c' : 'rounded-full bg-low text-subtle hover:rounded-xl hover:bg-secondary hover:text-on-secondary')}  
                    style={c.iconUrl ? { backgroundImage: `url(${c.iconUrl})` } : undefined}>  
                    {!c.iconUrl && c.name[0]}  
                </button>  
                {/* the owner sees at a glance that nobody else can join */}  
                {c.ownerId === meId && isFull(c) && <span className="pointer-events-none absolute -bottom-1 left-1/2 -translate-x-1/2"><Pill tone="bad">{t('chat.rail.full')}</Pill></span>}
            </li>  
        ))}  
        <li className="mt-auto">  
            <button type="button" title={t('chat.rail.joinWithCode')} aria-label={t('chat.rail.joinWithCode')} onClick={onJoin} className={railAction}>
                <Icon>key</Icon>  
            </button>  
        </li>  
        <li>  
            <button type="button" title={t('chat.rail.createCollective')} aria-label={t('chat.rail.createCollective')} onClick={onCreate} className={railAction}>
                <Icon>add</Icon>  
            </button>  
        </li>  
    </ul>;  
}  

// ===== collective header + ⋮ menu =====  

// name, "14/20 members" and a menu; owner-only items only for the owner  
function CollectiveHeader({ collective, isOwner, room, onAction }) {
    const { t } = useTranslation();
    const [open, setOpen] = useState(false);  
    const menuRef = useRef(null);  
    useClickOutside(menuRef, () => setOpen(false), open);  
    const full = isFull(collective);  
    const pick = kind => { setOpen(false); onAction(kind); };  
    const item = (kind, icon, label, { danger = false, disabled = false, hint } = {}) =>  
        <button type="button" role="menuitem" disabled={disabled} title={hint} onClick={() => pick(kind)}  
            className={cx('flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm disabled:cursor-not-allowed disabled:opacity-40',  
                danger ? 'text-on-danger hover:bg-danger/20' : 'text-text hover:bg-high')}>  
            <Icon size={18}>{icon}</Icon><span className="min-w-0 flex-1">{label}{hint && <span className="block text-2xs text-muted">{hint}</span>}</span>  
        </button>;  
    return <div ref={menuRef} className="relative flex h-12 flex-none items-center gap-2 border-b border-border px-3">  
        <span className="min-w-0 flex-1">  
            <span className="block truncate text-sm font-bold text-text">{collective.name}</span>  
            <span className="block text-2xs text-muted">{t('chat.collective.membersCount', { current: collective.memberCount, max: collective.maxMembers })}</span>
        </span>  
        <IconButton icon="more_vert" title={t('chat.collective.menu')} active={open} onClick={() => setOpen(v => !v)} />
        {open && <div role="menu" className="absolute top-11 right-2 z-40 w-60 rounded-lg bg-highest p-1 border border-outline ring-1 ring-border">
            {item('invite', 'person_add', t('chat.collective.invitePeople'), full ? { disabled: true, hint: t('chat.collective.isFull', { current: collective.memberCount, max: collective.maxMembers }) } : {})}
            {isOwner && item('rename', 'edit', t('chat.dialogs.renameTitle'))}
            {isOwner && item('create-room', 'add_circle', t('chat.collective.createRoom'))}
            {isOwner && room && room.type !== 'DM' && item('delete-room', 'delete', t('chat.collective.deleteRoom', { name: room.name }), { danger: true })}
            {isOwner  
                ? item('delete-collective', 'delete_forever', t('chat.collective.deleteCollective'), { danger: true })
                : item('leave', 'logout', t('chat.collective.leaveCollective'), { danger: true })}
            {item('manage-members', 'group', t('chat.dialogs.manageMembers'))}
        </div>}  
    </div>;  
}  

// ===== list rows =====  

function RoomCard({ room, active, unread, draft, onClick }) {  
    return <button onClick={onClick}  
        className={cx('relative isolate flex min-h-20 w-full items-center gap-3 overflow-hidden rounded-xl bg-low p-3 text-left transition',  
            active ? 'text-text ring-1 ring-primary/40' : 'text-subtle hover:text-text hover:brightness-110')}>  
        {room.image && <>  
            <span className="absolute inset-0 -z-10 bg-cover bg-center" style={{ backgroundImage: `url(${room.image})` }} />  
            <span className={cx('absolute inset-0 -z-10 bg-linear-to-r', active ? 'from-lowest/90 to-lowest/50' : 'from-lowest/95 to-lowest/65')} />  
        </>}  
        <span className={cx('grid size-10 shrink-0 place-items-center rounded-lg', active ? 'bg-primary/20 text-primary' : 'bg-lowest/60 text-muted')}>  
            <Icon>{roomIcon(room)}</Icon>  
        </span>  
        <span className="min-w-0 flex-1">  
            <span className={cx('block truncate text-[15px]', unread ? 'font-bold text-text' : 'font-semibold')}>{room.name}</span>  
            <DraftLine draft={active ? '' : draft} fallback={room.topic} />  
        </span>  
        <span className="flex shrink-0 flex-col items-end gap-1">  
            <Badge count={unread} />  
        </span>  
    </button>;  
}  

function ContactRow({ contact, active, draft, onClick, onRemove }) {
    const { t } = useTranslation();
    return <div className={cx('group flex w-full items-center gap-1 rounded-lg px-2 py-1.5 transition-colors', active ? 'bg-high text-text' : 'text-subtle hover:bg-cont hover:text-text')}>
        <button type="button" onClick={onClick} className="flex min-w-0 flex-1 items-center gap-2.5 text-left">
            <Avatar user={contact} size={32} status={contact.status} />
            <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2">
                    <span className={cx('truncate text-[13px] text-text', contact.unreadCount ? 'font-bold' : 'font-medium')}>{contact.username}</span>
                    <span className="shrink-0 text-[10px] text-muted">{lastTime(contact.lastMessageAt)}</span>
                </span>
                <DraftLine draft={active ? '' : draft} fallback={contact.lastMessage} />
            </span>
            <Badge count={contact.unreadCount} />
        </button>
        {onRemove && (
            <IconButton
                icon="person_remove"
                title={t('chat.profileModal.removeFriend', 'Remove friend')}
                danger
                onClick={event => {
                    event.stopPropagation();
                    onRemove(contact);
                }}
            />
        )}
    </div>;
}  

// one line of the Requests tab: the person (opens the profile) and the buttons to answer  
function RequestRow({ person, children, onOpen }) {  
    return <div className="flex items-center gap-2.5 rounded-lg bg-cont px-2 py-1.5">  
        <button type="button" onClick={() => onOpen(person)} className="flex min-w-0 flex-1 items-center gap-2.5 text-left">  
            <Avatar user={person} size={32} />  
            <span className="truncate text-[13px] font-medium text-text">{person.username}</span>  
        </button>  
        {children}  
    </div>;  
}  

// ===== profile footer panel =====  

function ProfilePanel({ user, blocked = [], onStatusChange, onUnblock }) {
    const { t } = useTranslation();
    const [settings, setSettings] = useState({ notifications: true, volume: 80, theme: 'dark' });  
    const update = (key, value) => setSettings(current => ({ ...current, [key]: value }));  

    return <div className="flex flex-col gap-4 p-1">  
        <div className="flex flex-col items-center gap-1 rounded-xl border border-primary/15 bg-linear-to-br from-primary/10 to-lowest/10 p-4 text-center">  
            <Avatar user={user} size={64} status={user.status || 'online'} />  
            <p className="mt-2 font-semibold text-text">{user.username}</p>  
            <select value={user.status || 'online'} onChange={event => onStatusChange?.(event.target.value)} aria-label={t('chat.channels.statusLabel')} className={cx(inputClass, 'my-2 py-1.5')}>
                {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{t('chat.status.' + label)}</option>)}
            </select>  
            <strong className="text-[13px] text-text">{user.roleTitle || t('chat.channels.communityMember')}</strong>
            <small className="text-muted">{user.currentActivity || t('chat.channels.readyToConnect')}</small>
        </div>  

        <div className="px-1">  
            <SettingRow label={t('chat.channels.notifications')}>
                <input type="checkbox" disabled checked={settings.notifications} onChange={event => update('notifications', event.target.checked)} className="accent-primary-c" />  
            </SettingRow>  
            <SettingRow label={t('chat.channels.volume', { volume: settings.volume })}>
                <input type="range" disabled min="0" max="100" value={settings.volume} onChange={event => update('volume', +event.target.value)} className="w-24 accent-primary-c" />  
            </SettingRow>  
            <SettingRow label={t('chat.channels.theme')}>
                <select disabled value={settings.theme} onChange={event => update('theme', event.target.value)} className="rounded-md bg-lowest px-2 py-1 text-xs ring-1 ring-border">  
                    <option value="dark">{t('chat.channels.themeDark')}</option>
                    <option value="light">{t('chat.channels.themeLight')}</option>
                </select>  
            </SettingRow>  
        </div>  

        {blocked.length > 0 && <div className="px-1">  
            <h3 className="text-2xs font-semibold tracking-wider text-muted uppercase">{t('chat.channels.blocked', { count: blocked.length })}</h3>
            {blocked.map(person => <div key={person.id} className="flex items-center justify-between gap-2 py-1 text-sm text-text">  
                <span className="truncate">{person.username}</span>  
                <IconButton icon="lock_open" title={t('chat.profileModal.unblockUser', { name: person.username })} onClick={() => onUnblock?.(person.id)} />
            </div>)}  
        </div>}  
    </div>;  
}  

// ===== the whole left column =====  

function ChannelPanel({ header, user, rooms = [], contacts = [], requests = { incoming: [], outgoing: [] }, blocked = [], activeRoom, unread = {}, drafts = {}, hidden,  
    onToggle, onSelectRoom, onSelectContact, onStatusChange, onAnswer, onCancelRequest, onOpenPerson, onUnblock, onUnfriend }) {
    const { t } = useTranslation();
    const [tab, setTab] = useState('rooms');   // 'rooms' | 'contacts' | 'requests'  
    const [showProfile, setShowProfile] = useState(false);  
    const pickTab = t => { setTab(t); setShowProfile(false); };  
    const toggleProfile = () => setShowProfile(p => !p);  

    const roomsBody = rooms.length  
        ? rooms.map(r => <RoomCard key={r.id} room={r} active={r.id === activeRoom} unread={unread[r.id]} draft={drafts[r.id]} onClick={() => onSelectRoom?.(r.id)} />)  
        : <EmptyState icon="meeting_room">{t('chat.channels.noRooms')}</EmptyState>;
    const contactsBody = contacts.length  
        ? contacts.map(c => <ContactRow key={c.id} contact={c} active={c.channelId === activeRoom} draft={drafts[c.channelId]} onClick={() => onSelectContact?.(c)} onRemove={onUnfriend} />)  
        : <EmptyState icon="person_search">{t('chat.channels.noContacts')}</EmptyState>;
    const requestsBody = requests.incoming.length || requests.outgoing.length  
        ? <>  
            {requests.incoming.length > 0 && <h3 className="px-1 text-2xs font-semibold tracking-wider text-muted uppercase">{t('chat.channels.received', { count: requests.incoming.length })}</h3>}
            {requests.incoming.map(r => <RequestRow key={r.id} person={r.from} onOpen={onOpenPerson}>  
                <IconButton icon="check" title={t('chat.profileModal.accept')} onClick={() => onAnswer(r.id, true)} />
                <IconButton icon="close" title={t('chat.profileModal.decline')} danger onClick={() => onAnswer(r.id, false)} />
            </RequestRow>)}  
            {requests.outgoing.length > 0 && <h3 className="mt-2 px-1 text-2xs font-semibold tracking-wider text-muted uppercase">{t('chat.channels.sent', { count: requests.outgoing.length })}</h3>}
            {requests.outgoing.map(r => <RequestRow key={r.id} person={r.to} onOpen={onOpenPerson}>  
                <IconButton icon="close" title={t('chat.profileModal.cancelRequest')} onClick={() => onCancelRequest(r.id)} />
            </RequestRow>)}  
        </>  
        : <EmptyState icon="mail">{t('chat.channels.noRequests')}</EmptyState>;

    return <aside hidden={hidden} className="flex h-full w-64 flex-col border-e border-outline bg-low">
        {header}  
        <div className="flex h-14 flex-none items-center border-b border-border" role="tablist">  
            <Tab active={!showProfile && tab === 'rooms'} onClick={() => pickTab('rooms')}>{t('chat.channels.rooms')}</Tab>
            <Tab active={!showProfile && tab === 'contacts'} onClick={() => pickTab('contacts')}>{t('chat.channels.contacts')} <Badge count={unreadDms(contacts)} /></Tab>
            <Tab active={!showProfile && tab === 'requests'} onClick={() => pickTab('requests')}>{t('chat.channels.requests')} <Badge count={requests.incoming.length} /></Tab>
            <span className="px-2"><IconButton icon="left_panel_close" title={t('chat.channels.hideRooms')} onClick={onToggle} /></span>
        </div>  

        <div role="tabpanel" className="flex flex-1 flex-col gap-1.5 overflow-y-auto p-2">  
            {showProfile  
                ? <ProfilePanel user={user} blocked={blocked} onStatusChange={onStatusChange} onUnblock={onUnblock} />  
                : tab === 'rooms' ? roomsBody : tab === 'contacts' ? contactsBody : requestsBody}  
        </div>  

        <div className="flex h-14 flex-none items-center gap-2 bg-lowest px-3">  
            <button className="flex min-w-0 flex-1 items-center gap-2 rounded-lg p-1 text-left hover:bg-low" onClick={toggleProfile} title={t('chat.channels.profileAndSettings')}>
                <Avatar user={user} size={32} status={user.status || 'online'} />  
                <span className="min-w-0">  
                    <span className="block truncate text-[13px] font-semibold text-text">{user.username}</span>  
                    <span className="block text-2xs text-muted">{t('chat.status.' + (user.status || 'online'))}</span>
                </span>  
            </button>  
            <IconButton icon="mic" title={t('chat.channels.muteMic')} soon />
            <IconButton icon="settings" title={t('chat.channels.settings')} active={showProfile} onClick={toggleProfile} />
        </div>  
    </aside>;  
}  
