import { useTranslation } from 'react-i18next';
import { useState } from 'react';  
import { cx } from './chatUtils';  
import { useCopy } from './hooks';  
import { Icon } from './ui_primitives';


export { InlineText, Spoiler, CodeBlock, RichText, inlinePattern, blockPattern };  
const inlinePattern = /(`[^`\n]+`)|(\*\*[^*\n]+\*\*)|(\*[^*\n]+\*)|(~~[^~\n]+~~)|(\|\|[^|\n]+\|\|)|(https?:\/\/[^\s<]+)/g;  
const blockPattern = /```(\w*)\n?([\s\S]*?)```/g;  

function InlineText({ text }) {  
    const parts = [];  
    let last = 0;  
    for (const match of text.matchAll(inlinePattern)) {  
        let token = match[0];  
        const key = match.index;  
        if (match.index > last) parts.push(text.slice(last, match.index));  
        if (match[1]) parts.push(<code key={key} className="rounded border border-border bg-highest px-1.5 py-px font-mono text-[13px]">{token.slice(1, -1)}</code>);  
        else if (match[2]) parts.push(<strong key={key} className="font-bold text-text">{token.slice(2, -2)}</strong>);  
        else if (match[3]) parts.push(<em key={key}>{token.slice(1, -1)}</em>);  
        else if (match[4]) parts.push(<s key={key}>{token.slice(2, -2)}</s>);  
        else if (match[5]) parts.push(<Spoiler key={key}>{token.slice(2, -2)}</Spoiler>);  
        else {  
            token = token.replace(/[.,!?)]+$/, '');   // "see https://x.com." -> the dot is not part of the link  
            parts.push(<a key={key} href={token} target="_blank" rel="noreferrer" className="text-primary underline-offset-2 hover:underline">{token}</a>);  
        }  
        last = match.index + token.length;  
    }  
    if (last < text.length) parts.push(text.slice(last));  
    return parts;  
}  

function Spoiler({ children }) {
    const { t } = useTranslation();
    const [shown, setShown] = useState(false);  
    return <span role="button" tabIndex={0} title={shown ? undefined : t('chat.message.clickToReveal')} onClick={() => setShown(true)} onKeyDown={event => event.key === 'Enter' && setShown(true)}
        className={cx('rounded px-0.5 transition-colors', shown ? 'bg-highest/60' : 'cursor-pointer bg-highest text-transparent select-none')}>  
        {children}  
    </span>;  
}  

function CodeBlock({ lang, code }) {
    const { t } = useTranslation();
    const [copied, copy] = useCopy();  
    return <div className="my-1.5 max-w-full overflow-hidden rounded-lg border border-border">  
        <div className="flex items-center justify-between bg-high px-3 py-1 font-mono text-2xs text-muted">  
            <span>{lang || 'code'}</span>  
            <button type="button" onClick={() => copy(code)} className="inline-flex items-center gap-1 hover:text-text">  
                <Icon size={14}>{copied ? 'check' : 'content_copy'}</Icon>{copied ? t('chat.dialogs.copied') : t('chat.dialogs.copy')}
            </button>  
        </div>  
        <pre className="overflow-x-auto bg-lowest p-3 font-mono text-[13px] leading-5 text-on-surface"><code>{code}</code></pre>  
    </div>;  
}  

function RichText({ text }) {  
    const blocks = [];  
    let last = 0;  
    for (const match of text.matchAll(blockPattern)) {  
        if (match.index > last) blocks.push(<InlineText key={`t${last}`} text={text.slice(last, match.index)} />);  
        blocks.push(<CodeBlock key={`c${match.index}`} lang={match[1]} code={match[2].replace(/\n$/, '')} />);  
        last = match.index + match[0].length;  
    }  
    if (last < text.length) blocks.push(<InlineText key={`t${last}`} text={text.slice(last)} />);  
    return blocks;  
}  

