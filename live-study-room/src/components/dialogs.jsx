// components/dialogs.jsx  
  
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
    const [error, setError] = useState('');  
    const [busy, setBusy] = useState(false);  
    const submit = async event => {  
        event.preventDefault();  
        setBusy(true);  
        setError('');  
        try { await onSubmit(); onClose(); }  
        catch (err) { setError(errorText(err, 'Something went wrong')); setBusy(false); }  
    };  
    return <Modal title={title} onClose={onClose}>  
        <form className="p-5" onSubmit={submit}>  
            <h3 className="text-base font-bold text-text">{title}</h3>  
            {children}  
            {error && <Refusal>{error}</Refusal>}  
            <div className="mt-4 flex justify-end gap-2">  
                <Button type="button" tone="ghost" onClick={onClose}>Cancel</Button>  
                <Button type="submit" tone={tone} disabled={busy || disabled}>{action}</Button>  
            </div>  
        </form>  
    </Modal>;  
}  
  
// invite/kick card — the one being redesigned into the members-table pop card  
function MemberManagementModal({ collective, members, me, onClose, onInvite, onKick }) {  
    const [name, setName] = useState('');  
    const [busy, setBusy] = useState(false);  
    const [error, setError] = useState('');  
    const [done, setDone] = useState('');  
  
    const run = (action, message) => async () => {  
        const value = name.trim();  
        if (!value) return;  
        setBusy(true); setError(''); setDone('');  
        try { await action(value); setDone(message(value)); setName(''); }  
        catch (err) { setError(errorText(err, 'Action failed')); }  
        finally { setBusy(false); }  
    };  
  
    return <Modal title="Manage members" onClose={onClose}>  
        <div className="p-5">  
            <h3 className="text-base font-bold text-text">Manage members — {collective.memberCount}/{collective.maxMembers}</h3>  
            <Field label="Username">  
                <input autoFocus value={name} onChange={event => setName(event.target.value)} placeholder="Type a name" autoComplete="off" className={fieldInput} />  
            </Field>  
            <div className="mt-3 flex gap-2">  
                <Button className="flex-1" disabled={busy || !name.trim() || isFull(collective)} onClick={run(onInvite, n => `${n} added`)}>  
                    <Icon size={16}>person_add</Icon>Invite  
                </Button>  
                <Button tone="danger" className="flex-1" disabled={busy || !name.trim()} onClick={run(onKick, n => `${n} removed`)}>  
                    <Icon size={16}>person_remove</Icon>Kick  
                </Button>  
            </div>  
            {error && <Refusal>{error}</Refusal>}  
            {done && <p className="mt-3 text-sm text-secondary">{done}</p>}  
  
            <h4 className="mt-4 text-2xs font-semibold tracking-wider text-muted uppercase">Members in room — {members.length}</h4>  
            <div className="mt-1 max-h-60 space-y-1 overflow-y-auto">  
                {members.length ? members.map(member => (  
                    <button type="button" key={member.id} title="Click to put this name in the field" onClick={() => setName(member.username)}  
                        className="flex w-full items-center gap-2.5 rounded-lg px-1.5 py-1 text-left hover:bg-cont">  
                        <Avatar user={member} size={28} status={member.status ?? 'offline'} />  
                        <span className="min-w-0 flex-1 truncate text-sm text-text">{member.username}</span>  
                        {member.id === me && <Pill>you</Pill>}  
                        {member.id === collective.ownerId && <Pill>owner</Pill>}  
                    </button>  
                )) : <EmptyState icon="group">Open a room to load members.</EmptyState>}  
            </div>  
  
            <div className="mt-4 flex justify-end">  
                <Button tone="ghost" onClick={onClose}>Close</Button>  
            </div>  
        </div>  
    </Modal>;  
}  
  
// any member makes a code to share; a full collective gets the server's refusal inline  
function InviteDialog({ collective, onClose }) {  
    const [code, setCode] = useState('');  
    const [error, setError] = useState('');  
    const [copied, copy] = useCopy();  
    useEffect(() => {  
        chatApi.createInvite(collective.id).then(result => setCode(result.code))  
            .catch(err => setError(errorText(err, 'The invite code could not be made')));  
    }, [collective.id]);  
    return <Modal title="Invite people" onClose={onClose}>  
        <div className="p-5">  
            <h3 className="text-base font-bold text-text">Invite people to {collective.name}</h3>  
            <p className="mt-1 text-sm text-muted">Share this code. Whoever has it can join with "Join with code".</p>  
            {error  
                ? <Refusal>{error}</Refusal>  
                : <div className="mt-3 flex items-center gap-2">  
                    <code aria-label="Invite code" className="min-w-0 flex-1 truncate rounded-lg bg-lowest px-3 py-2 font-mono text-sm text-text ring-1 ring-border">{code || '…'}</code>  
                    <Button disabled={!code} onClick={() => copy(code)}><Icon size={16}>{copied ? 'check' : 'content_copy'}</Icon>{copied ? 'Copied' : 'Copy'}</Button>  
                </div>}  
            <div className="mt-4 flex justify-end">  
                <Button tone="ghost" onClick={onClose}>Close</Button>  
            </div>  
        </div>  
    </Modal>;  
}  

export { ActionDialog, InviteDialog, MemberManagementModal };  