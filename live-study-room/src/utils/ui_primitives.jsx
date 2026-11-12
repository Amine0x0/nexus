import { useRef, useEffect } from 'react';  
import { cx, statusColors } from '../utils/chatUtils';  
import { placeholderUser } from '../data/placeholders';  


export {  
    Icon, StatusDot, Avatar, IconButton, Button, Pill, Badge,  
    EmptyState, ColumnHead, Modal, Refusal, Field, Tab, SettingRow, DraftLine,  
    buttonTones, pillTones, focusable,  
};

const Icon = ({ children, size = 20 }) => <span className="material-symbols-outlined" style={{ fontSize: size }}>{children}</span>;  

const buttonTones = {  
    primary: 'bg-primary-c text-on-primary-c shadow-lg shadow-primary-c/25 hover:bg-primary disabled:hover:bg-primary-c',  
    danger: 'bg-danger text-white shadow-lg shadow-danger/25 hover:bg-danger/85 disabled:hover:bg-danger',  
    ghost: 'bg-high text-text hover:bg-highest',  
};  

const pillTones = {  
    neutral: 'bg-high text-muted',  
    live: 'bg-secondary/15 text-secondary',  
    bad: 'bg-danger/20 text-on-danger',  
};  

const focusable = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';  

const Refusal = ({ children }) => <p role="alert" className="mt-3 rounded-lg bg-danger/15 px-3 py-2 text-sm text-on-danger">{children}</p>;  

function StatusDot({ status, className = '' }) {  
    return <i className={cx('block size-2.5 rounded-full', statusColors[status] ?? 'bg-muted', className)} />;  
}  

function Avatar({ user = placeholderUser, size = 40, status }) {  
    const name = user.name || user.username || '?';  
    const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map(word => word[0]).join('').toUpperCase() || '?';  
    const hue = [...name].reduce((total, char) => (total * 31 + char.charCodeAt(0)) % 360, 0);  
    const face = user.avatarUrl  
        ? <img className="shrink-0 rounded-full object-cover" src={user.avatarUrl} alt={name} style={{ width: size, height: size }} />  
        : <span className="inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white select-none" title={name} style={{ width: size, height: size, fontSize: size * .38, background: `hsl(${hue} 50% 40%)` }}>{initials}</span>;  
    if (!status) return face;  
    return <span className="relative inline-flex shrink-0">  
        {face}  
        <StatusDot status={status} className={cx('absolute -right-0.5 -bottom-0.5 ring-2 ring-low', size >= 64 && 'size-4')} />  
    </span>;  
}  

function IconButton({ icon, title, onClick, active = false, soon = false, danger = false }) {  
    return <button type="button" title={soon ? `${title} (coming soon)` : title} aria-label={title} aria-disabled={soon} aria-pressed={active}  
        onClick={soon ? undefined : onClick}  
        className={cx('inline-grid size-8 shrink-0 place-items-center rounded-lg transition-colors',  
            soon ? 'cursor-not-allowed text-muted opacity-40'  
                : active ? 'bg-high text-text'  
                    : danger ? 'text-muted hover:bg-danger/20 hover:text-on-danger' : 'text-muted hover:bg-high hover:text-text')}>  
        <Icon>{icon}</Icon>  
    </button>;  
}  

function Button({ tone = 'primary', children, className = '', ...props }) {  
    return <button className={cx('inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-3.5 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-40',  
        buttonTones[tone], className)} {...props}>  
        {children}  
    </button>;  
}  

function Pill({ tone = 'neutral', children }) {  
    return <span className={cx('inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-px font-mono text-2xs font-semibold whitespace-nowrap', pillTones[tone])}>{children}</span>;  
}  

function Badge({ count }) {  
    if (!count) return null;  
    return <span className="min-w-5 shrink-0 rounded-full bg-primary-c px-1.5 text-center font-mono text-2xs leading-5 font-bold text-on-primary-c">{count > 99 ? '99+' : count}</span>;  
}  

function EmptyState({ icon, children }) {  
    return <div className="grid justify-items-center gap-2 px-4 py-10 text-center text-sm text-muted">  
        <span className="opacity-60"><Icon size={40}>{icon}</Icon></span>  
        <p>{children}</p>  
    </div>;  
}  

function ColumnHead({ children }) {  
    return <div className="flex h-14 flex-none items-center justify-between gap-2 border-b border-border px-3">{children}</div>;  
}  

function Modal({ title, onClose, wide = false, children }) {  
    const box = useRef(null);  
    const opener = useRef(document.activeElement);   // read while rendering, before autoFocus moves the focus  
    const controls = () => [...box.current.querySelectorAll(focusable)];  
    // open: focus moves in; close: it goes back to what opened the dialog  
    useEffect(() => {  
        if (!box.current.contains(document.activeElement)) controls()[0]?.focus();  
        return () => opener.current?.focus();  
    }, []);  
    useEffect(() => {  
        const onKey = event => {  
            if (event.key === 'Escape') return onClose();  
            if (event.key !== 'Tab') return;  
            // Tab past the last control goes to the first, Shift+Tab past the first goes to the last  
            const list = controls();  
            const [edge, next] = event.shiftKey ? [list[0], list.at(-1)] : [list.at(-1), list[0]];  
            if (document.activeElement === edge || !box.current.contains(document.activeElement)) { event.preventDefault(); next.focus(); }  
        };  
        document.addEventListener('keydown', onKey);  
        return () => document.removeEventListener('keydown', onKey);  
    }, [onClose]);  
    return <div role="dialog" aria-modal="true" aria-label={title} onClick={onClose}  
        className="fixed inset-0 z-50 grid place-items-center bg-app/70 p-3 backdrop-blur-sm">  
        <div ref={box} onClick={event => event.stopPropagation()}  
            className={cx('max-h-[calc(100dvh-1.5rem)] w-full overflow-y-auto rounded-xl bg-cont shadow-2xl ring-1 ring-border', wide ? 'max-w-4xl' : 'max-w-sm')}>  
            {children}  
        </div>  
    </div>;  
}  

function Field({ label, children }) {  
    return <label className="mt-3 block text-xs font-semibold text-muted">{label}{children}</label>;  
}  

function Tab({ active, onClick, children }) {  
    return <button role="tab" aria-selected={active} onClick={onClick}  
        className={cx('flex h-full flex-1 items-center justify-center gap-1.5 border-b-2 text-xs font-semibold transition-colors',  
            active ? 'border-primary-c text-primary' : 'border-transparent text-muted hover:bg-cont hover:text-text')}>  
        {children}  
    </button>;  
}  

function SettingRow({ label, children }) {  
    return <label className="flex cursor-not-allowed items-center justify-between gap-3 py-2 text-sm text-muted" title="Coming soon">  
        <span className="flex items-center gap-2 whitespace-nowrap">{label} <Pill>soon</Pill></span>  
        {children}  
    </label>;  
}  

function DraftLine({ draft, fallback }) {  
    return draft?.trim()  
        ? <span className="block truncate text-xs text-warning"><Icon size={12}>edit</Icon> {draft}</span>  
        : <span className="block truncate text-xs text-on-surface/80">{fallback}</span>;  
}  
