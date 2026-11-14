import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { emojiGroups } from '../data/placeholders.js';  
import { cx, readRecent, RECENT_KEY } from './chatUtils';  
import { Icon } from './ui_primitives';  

export function EmojiPicker({ onPick, className = '' }) {
    const { t } = useTranslation();
    const [recent, setRecent] = useState(readRecent);  
    const groups = recent.length ? { Recent: recent, ...emojiGroups } : emojiGroups;  
    const [group, setGroup] = useState(Object.keys(groups)[0]);  
    const pick = emoji => {  
        const next = [emoji, ...recent.filter(item => item !== emoji)].slice(0, 16);  
        setRecent(next);  
        try { localStorage.setItem(RECENT_KEY, JSON.stringify(next)); } catch { /* storage blocked */ }  
        onPick(emoji);  
    };  
    return <div className={cx('absolute z-50 w-72 max-w-[calc(100vw-1.5rem)] rounded-xl bg-highest p-2 border border-outline ring-1 ring-border', className)}>
        <div className="mb-1 flex gap-0.5 border-b border-border pb-1">  
            {Object.entries(groups).map(([name, list]) => (  
                <button type="button" key={name} title={t('chat.emojiGroups.' + name)} onClick={() => setGroup(name)}
                    className={cx('grid size-8 place-items-center rounded-md text-lg transition', group === name ? 'bg-high' : 'opacity-50 hover:opacity-100')}>  
                    {name === 'Recent' ? <Icon size={18}>schedule</Icon> : list[0]}  
                </button>  
            ))}  
        </div>  
        <p className="px-1 pb-1 text-2xs font-semibold text-muted">{t('chat.emojiGroups.' + group)}</p>
        <div className="grid max-h-48 grid-cols-8 gap-0.5 overflow-y-auto">  
            {(groups[group] ?? []).map(emoji => (  
                <button type="button" key={emoji} onClick={() => pick(emoji)} className="grid size-8 place-items-center rounded-md text-xl hover:bg-high">{emoji}</button>  
            ))}  
        </div>  
    </div>;  
}  