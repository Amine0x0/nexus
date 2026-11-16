import { useTranslation } from 'react-i18next';
import { useState } from 'react';  
import { cx, statusLabels } from '../utils/chatUtils';  
import {  
    Icon, Avatar, IconButton, Pill, Button,  
    ColumnHead, EmptyState, Modal,  
} from '../utils/ui_primitives';  


export { MemberCard, Roster, ProfileModal };  
// ===== right: roster =====  
  
function MemberCard({ member, isMe, manage, onOpen }) {
    const { t } = useTranslation();
    const offline = !statusLabels[member.status];  
    return <button type="button" onClick={() => onOpen(member)} title={t('chat.roster.openProfile', { name: member.username })}
        className={cx('group flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition hover:bg-cont', manage && !isMe && 'pr-11', offline && 'opacity-55 hover:opacity-100')}>  
        <Avatar user={member} size={40} status={member.status ?? 'offline'} />  
        <span className="min-w-0 flex-1">  
            <span className="flex items-center gap-1.5">  
                <span className="truncate text-[13px] font-semibold text-text">{member.username}</span>  
                {isMe && <Pill>{t('chat.roster.you')}</Pill>}
            </span>  
            <span className="block truncate text-2xs text-primary/80">{member.roleTitle || t('chat.channels.communityMember')}</span>
            {member.currentActivity && <span className="mt-0.5 flex items-center gap-1 text-2xs text-muted">  
                <Icon size={12}>bolt</Icon><span className="truncate">{member.currentActivity}</span>  
            </span>}  
        </span>  
        {!isMe && !manage && <span className="text-muted opacity-0 transition group-hover:opacity-100 pointer-coarse:opacity-100"><Icon size={18}>person</Icon></span>}  
    </button>;  
}  
  
// the owner (canManage) also gets a remove button on every other member  
function Roster({ members = [], me, hidden, canManage = false, onKick, onClose, onOpen }) {
    const { t } = useTranslation();
    const groups = [  
        ['Online', members.filter(member => member.status === 'online')],
        ['Away', members.filter(member => member.status === 'idle' || member.status === 'dnd')],
        ['Offline', members.filter(member => !statusLabels[member.status])],
    ].filter(([, list]) => list.length);  
  
    return <aside hidden={hidden} className="flex h-full w-72 flex-none flex-col border-s border-outline bg-low">
        <ColumnHead>  
            <strong className="text-sm text-text">{t('chat.roster.title')}</strong>
            <span className="flex items-center gap-1">  
                <Pill tone="live">{t('chat.roster.onlineCount', { count: members.filter(member => member.status === 'online').length })}</Pill>
                <IconButton icon="right_panel_close" title={t('chat.roster.hideRoster')} onClick={onClose} />
            </span>  
        </ColumnHead>  
        <div className="flex-1 overflow-y-auto p-2">  
            {groups.length ? groups.map(([label, list]) => (  
                <section key={label} className="mb-3">  
                    <h3 className="px-2.5 pb-1 text-2xs font-semibold tracking-wider text-muted uppercase">{t('chat.roster.' + label)} — {list.length}</h3>
                    {list.map(member => (  
                        <div key={member.id} className="group/row relative">  
                            <MemberCard member={member} isMe={member.id === me} manage={canManage} onOpen={onOpen} />  
                            {canManage && member.id !== me && <span className="absolute top-1/2 right-2 -translate-y-1/2 opacity-0 group-hover/row:opacity-100 focus-within:opacity-100 pointer-coarse:opacity-100">  
                                <IconButton icon="person_remove" title={t('chat.roster.removeMember', { name: member.username })} danger onClick={() => onKick(member)} />
                            </span>}  
                        </div>  
                    ))}  
                </section>  
            )) : <EmptyState icon="group">{t('chat.roster.empty')}</EmptyState>}
        </div>  
    </aside>;  
}  
  
// friends (ADR 0005) with requests: Add friend sends a request, Pending cancels it, Accept / Decline answer one;  
// Message only for friends. Block removes the friendship and the requests.  
// State comes from the server (outgoing / incoming / isFriend / isBlocked): nothing is kept here but the card's own busy / confirm / refusal.  
// Every handler returns a promise; a refusal (rejected promise) is shown in the card  
function ProfileModal({ person, isMe, isFriend, outgoing, incoming, isBlocked,
    onMessage, onFriend, onRequest, onCancel, onAccept, onDecline, onBlock, onUnblock, onClose }) {
    const { t } = useTranslation();
    const [confirming, setConfirming] = useState(null);   // null | 'remove' | 'block': both ask first  
    const [busy, setBusy] = useState(false);  
    const [refusal, setRefusal] = useState('');  
    const act = fn => {  
        setBusy(true);  
        setRefusal('');  
        Promise.resolve(fn()).catch(error => setRefusal(error.message)).finally(() => { setBusy(false); setConfirming(null); });  
    };  
    const confirmText = confirming === 'block'  
        ? t('chat.profileModal.blockConfirm', { name: person.username })
        : t('chat.profileModal.removeFriendConfirm', { name: person.username });
    return <Modal title={person.username} onClose={onClose}>  
        <div className="h-20 bg-linear-to-r from-primary-c/60 to-secondary/40" />  
        <div className="-mt-10 px-5 pb-5">  
            <span className="inline-block rounded-full ring-4 ring-cont"><Avatar user={person} size={80} status={person.status ?? 'offline'} /></span>  
            <h3 className="mt-2 text-lg font-bold text-text">{person.username}</h3>  
            <p className="text-xs text-muted">{t('chat.status.' + (statusLabels[person.status] ? person.status : 'offline'))}</p>
            <dl className="mt-4 space-y-2 rounded-lg bg-lowest p-3 text-sm">  
                <div><dt className="text-2xs font-semibold tracking-wider text-muted uppercase">{t('chat.profileModal.role')}</dt><dd className="text-text">{person.roleTitle || t('chat.channels.communityMember')}</dd></div>
                <div><dt className="text-2xs font-semibold tracking-wider text-muted uppercase">{t('chat.profileModal.doingNow')}</dt><dd className="text-text">{person.currentActivity || '—'}</dd></div>
            </dl>  
            {confirming  
                ? <div className="mt-4 rounded-lg bg-lowest p-3">  
                    <p className="text-sm text-text">{confirmText}</p>  
                    <div className="mt-3 flex justify-end gap-2">  
                        <Button tone="ghost" autoFocus onClick={() => setConfirming(null)}>{t('common.cancel')}</Button>
                        <Button tone="danger" disabled={busy} onClick={() => act(confirming === 'block' ? onBlock : () => onFriend(false))}>  
                            {confirming === 'block' ? t('chat.profileModal.block') : t('chat.profileModal.remove')}
                        </Button>  
                    </div>  
                </div>  
                : <div className="mt-4 flex flex-wrap gap-2">  
                    <Button tone="ghost" className="flex-1" onClick={onClose}>{t('common.close')}</Button>
                    {!isMe && (isBlocked  
                        ? <Button tone="ghost" className="flex-1" disabled={busy} onClick={() => act(onUnblock)}><Icon size={18}>lock_open</Icon>{t('chat.profileModal.unblock')}</Button>
                        : isFriend  
                            ? <Button tone="ghost" className="flex-1" onClick={() => setConfirming('remove')}><Icon size={18}>person_remove</Icon>{t('chat.profileModal.removeFriend')}</Button>
                            : incoming  
                                ? <>  
                                    <Button className="flex-1" disabled={busy} onClick={() => act(onAccept)}><Icon size={18}>check</Icon>{t('chat.profileModal.accept')}</Button>
                                    <Button tone="ghost" className="flex-1" disabled={busy} onClick={() => act(onDecline)}><Icon size={18}>close</Icon>{t('chat.profileModal.decline')}</Button>
                                </>  
                                : outgoing  
                                    ? <Button tone="ghost" className="flex-1" disabled={busy} title={t('chat.profileModal.cancelRequestHint')} onClick={() => act(onCancel)}><Icon size={18}>schedule</Icon>{t('chat.profileModal.pending')}</Button>
                                    : <Button className="flex-1" disabled={busy} onClick={() => act(onRequest)}><Icon size={18}>person_add</Icon>{t('chat.profileModal.addFriend')}</Button>)}
                    {!isMe && isFriend && !isBlocked && <Button className="flex-1" onClick={() => onMessage(person)}>  
                        <Icon size={18}>chat</Icon>{t('chat.profileModal.message')}
                    </Button>}  
                    {!isMe && !isBlocked && <Button tone="ghost" className="flex-1" onClick={() => setConfirming('block')}><Icon size={18}>block</Icon>{t('chat.profileModal.block')}</Button>}
                </div>}  
            {refusal && <p className="mt-2 text-xs text-on-danger">{refusal}</p>}  
        </div>  
    </Modal>;  
}  
