import { useTranslation } from 'react-i18next';
import { useState, useEffect } from 'react';  
import { chatApi } from '../api/chatApi.ts';  
import { errorText, fieldInput, isFull } from '../utils/chatUtils';  
import { useCopy } from '../utils/hooks';  
import {  
    Icon, Avatar, Pill, Button,  
    Modal, Refusal, Field, EmptyState,  
} from '../utils/ui_primitives';  

// a dialog with one action; a refusal from the server shows inline, under the form  
function ActionDialog({ title, action, tone = 'primary', disabled = false, onSubmit, onClose, children }) {
    const { t } = useTranslation();
    const [error, setError] = useState('');  
    const [busy, setBusy] = useState(false);  
    const submit = async event => {  
        event.preventDefault();  
        setBusy(true);  
        setError('');  
        try { await onSubmit(); onClose(); }  
        catch (err) { setError(errorText(err, t('chat.errors.unexpected'))); setBusy(false); }
    };  
    return <Modal title={title} onClose={onClose}>  
        <form className="p-5" onSubmit={submit}>  
            <h3 className="text-base font-bold text-text">{title}</h3>  
            {children}  
            {error && <Refusal>{error}</Refusal>}  
            <div className="mt-4 flex justify-end gap-2">  
                <Button type="button" tone="ghost" onClick={onClose}>{t('common.cancel')}</Button>
                <Button type="submit" tone={tone} disabled={busy || disabled}>{action}</Button>  
            </div>  
        </form>  
    </Modal>;  
}  

// invite/kick card — the one being redesigned into the members-table pop card  
// function MemberManagementModal({ collective, members, me, onClose, onInvite, onKick }) {  
//     const [name, setName] = useState('');  
//     const [busy, setBusy] = useState(false);  
//     const [error, setError] = useState('');  
//     const [done, setDone] = useState('');  

//     const run = (action, message) => async () => {  
//         const value = name.trim();  
//         if (!value)
//             return;  
//         setBusy(true); setError(''); setDone('');  
//         try {
//             await action(value); setDone(message(value)); setName('');
//         }  
//         catch (err) { 
//             setError(errorText(err, 'Action failed'));
//         }  
//         finally { setBusy(false); }  
//     };  

//     return <Modal title="Manage members" onClose={onClose}>  
//         <div className="p-10">  
//             <h3 className="text-base font-bold text-text">Manage members — {collective.memberCount}/{collective.maxMembers}</h3>  
//             <Field label="Username">  
//                 <input autoFocus value={name} onChange={event => setName(event.target.value)} placeholder="Type a name" autoComplete="off" className={fieldInput} />  
//             </Field>  
//             <div className="mt-3 flex gap-2">    
//                 <Button tone="danger" className="flex-1" disabled={busy || !name.trim()} onClick={run(onKick, n => `${n} removed`)}>  
//                     <Icon size={16}>person_remove</Icon>Kick  
//                 </Button>  
//             </div>  
//             {error && <Refusal>{error}</Refusal>}  
//             {done && <p className="mt-3 text-sm text-secondary">{done}</p>}  

//             <h4 className="mt-4 text-2xs font-semibold tracking-wider text-muted uppercase">Members in room — {members.length}</h4>  
//             <div className="mt-1 max-h-60 space-y-1 overflow-y-auto">  
//                 {members.length ? members.map(member => (  
//                     <button type="button" key={member.id} title="Click to put this name in the field" onClick={() => setName(member.username)}  
//                         className="flex w-full items-center gap-2.5 rounded-lg px-1.5 py-1 text-left hover:bg-cont">  
//                         <Avatar user={member} size={28} status={member.status ?? 'offline'} />  
//                         <span className="min-w-0 flex-1 truncate text-sm text-text">{member.username}</span>  
//                         {member.id === me && <Pill>you</Pill>}  
//                         {member.id === collective.ownerId && <Pill>owner</Pill>}  
//                     </button>  
//                 )) : <EmptyState icon="group">Open a room to load members.</EmptyState>}  
//             </div>  

//             <div className="mt-4 flex justify-end">  
//                 <Button tone="ghost" onClick={onClose}>Close</Button>  
//             </div>  
//         </div>  
//     </Modal>;  
// }  

// two faces: members (invite + per-row kick) and bans (unban by name + banned list)  
function MemberManagementModal({ collective, members, me, bans = [], onClose, onKick, onUnban, onMute, onUnmuteMember }) {
    const { t } = useTranslation();
    const [tab, setTab] = useState('members');  
    const [name, setName] = useState('');  
    const [busy, setBusy] = useState(false);  
    const [error, setError] = useState('');  
    const [done, setDone] = useState('');  

    // shared async wrapper: runs an action on a resolved user object  
    const act = (action, user, message) => async () => {  
        setBusy(true); setError(''); setDone('');  
        try { await action(user); setDone(message(user.username ?? name.trim())); setName(''); }  
        catch (err) { setError(errorText(err, t('chat.errors.actionFailed'))); }
        finally { setBusy(false); }  
    };  

    const switchTab = next => { setTab(next); setError(''); setDone(''); setName(''); };  

    // unban by typed name — resolve against the bans list  
    const unbanByName = async () => {  
        const value = name.trim();  
        if (!value) return;  
        const target = bans.find(b => (b.username ?? b.user?.username ?? '').toLowerCase() === value.toLowerCase());  
        if (!target) { setError(`No banned user named ${value}`); return; }  
        await act(onUnban, target.user ?? target, n => `${n} can join again`)();  
    };  

    const tabBtn = key =>  
        `flex-1 rounded-lg px-3 py-1.5 text-sm font-semibold transition ${tab === key ? 'bg-panel text-text ring-1 ring-border' : 'text-muted hover:text-text'}`;  

    return <Modal title={t('chat.dialogs.manageMembers')} onClose={onClose}>
        <div className="p-5">  
            <h3 className="text-base font-bold text-text">{t('chat.dialogs.manageMembers')} — {collective.memberCount}/{collective.maxMembers}</h3>

            <div className="mt-3 flex gap-1 rounded-xl bg-lowest p-1">  
                <button type="button" className={tabBtn('members')} onClick={() => switchTab('members')}>  
                    Members — {members.length}  
                </button>  
                <button type="button" className={tabBtn('bans')} onClick={() => switchTab('bans')}>  
                    Bans — {bans.length}  
                </button>  
            </div>  

            {tab === 'members' && <>  
                <div className="mt-3 max-h-60 space-y-1 overflow-y-auto">  
                    {members.length ? members.map(member => (  
                        <div key={member.id} className="flex items-center gap-2.5 rounded-lg px-1.5 py-1 hover:bg-cont">  
                            <Avatar user={member} size={28} status={member.status ?? 'offline'} />  
                            <span className="min-w-0 flex-1 truncate text-sm text-text">{member.username}</span>  
                            {member.id === me && <Pill>{t('chat.roster.you')}</Pill>}
                            {member.id === collective.ownerId && <Pill>{t('chat.dialogs.owner')}</Pill>}
                            {member.muted && <Pill>{t('chat.dialogs.muted')}</Pill>}
                            {member.id !== me && member.id !== collective.ownerId && <>  
                                {member.muted  
                                    ? <Button tone="ghost" disabled={busy} title={t('chat.dialogs.unmute')}
                                        onClick={act(onUnmuteMember, member, n => `${n} unmuted`)}>  
                                        <Icon size={16}>volume_up</Icon>{t('chat.dialogs.unmute')}
                                    </Button>  
                                    : <Button tone="ghost" disabled={busy} title={t('chat.dialogs.mute')}
                                        onClick={act(onMute, member, n => `${n} muted`)}>  
                                        <Icon size={16}>volume_off</Icon>{t('chat.dialogs.mute')}
                                    </Button>}  
                                <Button tone="danger" disabled={busy} title={t('chat.dialogs.kickBan')}
                                    onClick={act(onKick, member, n => `${n} kicked and banned`)}>  
                                    <Icon size={16}>gavel</Icon>{t('chat.dialogs.kick')}
                                </Button>  
                            </>}  
                        </div>  
                    )) : <EmptyState icon="group">{t('chat.dialogs.openToLoad')}</EmptyState>}
                </div>  
            </>}  

            {tab === 'bans' && <>  
                <div className="mt-3 flex gap-2">  
                    <input autoFocus value={name} onChange={event => setName(event.target.value)}  
                        onKeyDown={event => event.key === 'Enter' && unbanByName()}  
                        placeholder={t('chat.dialogs.unbanByUsername')} autoComplete="off" className={fieldInput} />
                    <Button disabled={busy || !name.trim()} onClick={unbanByName}>  
                        <Icon size={16}>undo</Icon>{t('chat.dialogs.unban')}
                    </Button>  
                </div>  

                <div className="mt-3 max-h-60 space-y-1 overflow-y-auto">  
                    {bans.length ? bans.map(ban => {  
                        const user = ban.user ?? ban; // supports both {user:{...}} and flat user rows  
                        return <div key={user.id ?? user.userId} className="flex items-center gap-2.5 rounded-lg px-1.5 py-1 hover:bg-cont">  
                            <Avatar user={user} size={28} />  
                            <span className="min-w-0 flex-1 truncate text-sm text-text">{user.username}</span>  
                            {ban.createdAt && <span className="text-2xs text-muted">{new Date(ban.createdAt).toLocaleDateString()}</span>}  
                            <Button tone="ghost" disabled={busy} onClick={act(onUnban, user, n => `${n} can join again`)}>  
                                <Icon size={16}>undo</Icon>{t('chat.dialogs.unban')}
                            </Button>  
                        </div>;  
                    }) : <EmptyState icon="gavel">{t('chat.dialogs.noBans')}</EmptyState>}
                </div>  
            </>}  

            {error && <Refusal>{error}</Refusal>}  
            {done && <p className="mt-3 text-sm text-secondary">{done}</p>}  

            <div className="mt-4 flex justify-end">  
                <Button tone="ghost" onClick={onClose}>{t('common.close')}</Button>
            </div>  
        </div>  
    </Modal>;  
}  


// any member makes a code to share; a full collective gets the server's refusal inline  
function InviteDialog({ collective, onClose }) {
    const { t } = useTranslation();
    const [code, setCode] = useState('');  
    const [error, setError] = useState('');  
    const [copied, copy] = useCopy();  
    useEffect(() => {  
        chatApi.createInvite(collective.id).then(result => setCode(result.code))  
            .catch(err => setError(errorText(err, t('chat.dialogs.inviteError'))));
    }, [collective.id]);  
    return <Modal title={t('chat.collective.invitePeople')} onClose={onClose}>
        <div className="p-5">  
            <h3 className="text-base font-bold text-text">{t('chat.dialogs.inviteTitle', { name: collective.name })}</h3>
            <p className="mt-1 text-sm text-muted">  
                {t('chat.dialogs.singleUse')}
            </p>  
            {error  
                ? <Refusal>{error}</Refusal>  
                : <div className="mt-3 flex items-center gap-2">  
                    <code aria-label={t('chat.dialogs.inviteCode')} className="min-w-0 flex-1 truncate rounded-lg bg-lowest px-3 py-2 font-mono text-sm text-text ring-1 ring-border">{code || '…'}</code>
                    <Button disabled={!code} onClick={() => copy(code)}><Icon size={16}>{copied ? 'check' : 'content_copy'}</Icon>{copied ? t('chat.dialogs.copied') : t('chat.dialogs.copy')}</Button>
                </div>}  
            <div className="mt-4 flex justify-end">  
                <Button tone="ghost" onClick={onClose}>{t('common.close')}</Button>
            </div>  
        </div>  
    </Modal>;  
}    

export { ActionDialog, InviteDialog, MemberManagementModal };  