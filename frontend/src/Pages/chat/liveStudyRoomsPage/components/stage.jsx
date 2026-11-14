import { useTranslation } from 'react-i18next';
import { Fragment, useState, useEffect, useLayoutEffect, useRef } from 'react';  
import { chatApi } from '../api/chatApi.ts';  
import {  
    cx, inputClass,  
    statusLabels,  
    roomIcon, roomLabel, shortTime, dayLabel,  
    formatSize, fileIcon, isImage,  
    plainText, isTouch, matchesSearch, isEmojiOnly, sameAuthor,  
    MAX_TEXT, FILE_EXTENSIONS,  
} from '../utils/chatUtils';  
import { useCopy, useClickOutside, useFileUrl } from '../utils/hooks';  
import {  
    Icon, Avatar, IconButton, Pill, Button, EmptyState,  
} from '../utils/ui_primitives';  
import { RichText } from '../utils/RichText';  
import { EmojiPicker } from '../utils/EmojiPicker';  

export {  
    connection, StageHeader,  
    FileCard, ImageThumb, Attachments,  
    EditBox, Message, DaySeparator, MessageArea,  
    TypingLine, PendingFile, Composer,  
};  

// ===== stage header =====  
  
// gateway status -> connection pill  
const connection = {  
    ready: { tone: 'live', label: 'chat.connection.live' },
    connecting: { tone: 'neutral', label: 'chat.connection.connecting' },
    reconnecting: { tone: 'neutral', label: 'chat.connection.reconnecting' },
    closed: { tone: 'bad', label: 'chat.connection.offline' },
};  
  
function StageHeader({ room, partner, status, channelsOpen, membersOpen, searchOpen, onChannels, onSearch, onMembers }) {
    const { t } = useTranslation();
    const live = connection[status] ?? connection.closed;  
    return <header className="flex h-14 flex-none items-center gap-2 border-b border-border px-3">  
        {!channelsOpen && <IconButton icon="left_panel_open" title={t('chat.channels.showRooms')} onClick={onChannels} />}
        {partner  
            ? <Avatar user={partner} size={32} status={partner.status ?? 'offline'} />  
            : <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/15 text-primary"><Icon>{roomIcon(room)}</Icon></span>}  
        <div className="min-w-0 flex-1 leading-tight">  
            <div className="flex min-w-0 items-center gap-2">  
                <h1 className="truncate text-[15px] font-bold text-text">{room ? room.name : t('chat.stage.selectRoom')}</h1>
                <Pill tone={live.tone}><i className={cx('size-1.5 rounded-full bg-current', status === 'ready' && 'animate-pulse-dot')} />{t(live.label)}</Pill>
            </div>  
            <p className="truncate text-xs text-muted">  
                {partner ? `${t('chat.status.' + (statusLabels[partner.status] ? partner.status : 'offline'))} · ${partner.roleTitle || t('chat.stage.directMessage')}` : room ? room.topic : t('chat.stage.pickRoom')}
            </p>  
        </div>  
        <div className="flex shrink-0 items-center gap-0.5">  
            <IconButton icon="search" title={t('chat.stage.searchMessages')} active={searchOpen} onClick={onSearch} />
            {room && room.type !== 'DM' && <IconButton icon="headset_mic" title={t('chat.stage.startHuddle')} soon />}
            <IconButton icon="group" title={t('chat.stage.members')} active={membersOpen} onClick={onMembers} />
            <span className="hidden sm:inline-grid"><IconButton icon="more_vert" title={t('chat.stage.more')} soon /></span>
        </div>  
    </header>;  
}  
  
// ===== attachments =====  
  
// the file needs the tag header, so it is fetched on click (not on render) and handed over as a blob  
function FileCard({ file }) {  
    const download = event => {  
        event.preventDefault();  
        chatApi.getFile(file.url).then(blob => {  
            const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: file.name });  
            link.click();  
            setTimeout(() => URL.revokeObjectURL(link.href), 1000);  
        }).catch(() => { /* same as a broken link: nothing to save */ });  
    };  
    return <a href={file.url} onClick={download} download={file.name}  
        className="flex w-full max-w-sm items-center gap-3 rounded-lg bg-cont p-2.5 text-muted ring-1 ring-border transition hover:text-text hover:ring-primary-c/50">  
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/15 text-primary"><Icon>{fileIcon(file.type)}</Icon></span>  
        <span className="min-w-0 flex-1">  
            <span className="block truncate text-sm font-medium text-text">{file.name}</span>  
            <span className="block text-2xs">{formatSize(file.size)}</span>  
        </span>  
        <Icon>download</Icon>  
    </a>;  
}  
  
function ImageThumb({ image, onPreview, onLoad }) {  
    const url = useFileUrl(image.url);  
    if (!url) return null;  
    return <button type="button" onClick={() => onPreview({ ...image, url })} title={image.name}  
        className="overflow-hidden rounded-lg ring-1 ring-border transition hover:ring-primary-c/60">  
        <img src={url} alt={image.name} onLoad={onLoad} className="max-h-64 max-w-full object-cover sm:max-w-xs" />  
    </button>;  
}  
  
function Attachments({ items = [], onPreview, onLoad }) {  
    if (!items.length) return null;  
    const images = items.filter(isImage);  
    return <div className="mt-1.5 flex flex-col gap-1.5">  
        {images.length > 0 && <div className="flex flex-wrap gap-1.5">  
            {images.map(image => <ImageThumb key={image.id} image={image} onPreview={onPreview} onLoad={onLoad} />)}  
        </div>}  
        {items.filter(item => !isImage(item)).map(file => <FileCard key={file.id} file={file} />)}  
    </div>;  
}  
  
// ===== messages =====  
  
function EditBox({ initial, onSave, onCancel }) {
    const { t } = useTranslation();
    const [value, setValue] = useState(initial);  
    const save = () => { if (value.trim()) onSave(value.trim()); };  
    const onKeyDown = event => {  
        if (event.key === 'Escape') onCancel();  
        else if (event.key === 'Enter' && !event.shiftKey && !isTouch()) { event.preventDefault(); save(); }  
    };  
    return <div className="mt-1">  
        <textarea autoFocus value={value} onChange={event => setValue(event.target.value)} onKeyDown={onKeyDown}  
            onFocus={event => event.target.setSelectionRange(value.length, value.length)}  
            rows={Math.min(8, value.split('\n').length + 1)} aria-label={t('chat.message.editMessage')} className={cx(inputClass, 'resize-none text-base sm:text-[15px]')} />
        <p className="mt-1 text-2xs text-muted">  
            {t('chat.composer.escapeTo')} <button type="button" className="text-primary hover:underline" onClick={onCancel}>{t('common.cancel')}</button> · {t('chat.composer.enterTo')} <button type="button" className="text-primary hover:underline" onClick={save}>{t('chat.dialogs.save')}</button>
        </p>  
    </div>;  
}  
  
function Message({ message, grouped, me, editing, flash, replyLoaded, actions }) {
    const { t } = useTranslation();
    const mine = message.senderId === me;  
    const [picking, setPicking] = useState(false);  
    const [copied, copy] = useCopy();  
    const toolsRef = useRef(null);  
    useClickOutside(toolsRef, () => setPicking(false), picking);  
    const time = new Date(message.createdAt);  
    const big = isEmojiOnly(message.message);  
  
    return <article id={`msg-${message.id}`} tabIndex={-1}  
        className={cx('group relative flex gap-3 rounded-lg px-3 py-0.5 outline-none transition-colors hover:bg-low/60 focus-within:bg-low/60',  
            !grouped && 'mt-3', flash && 'bg-primary-c/15')}>  
        {grouped  
            ? <time title={time.toLocaleString()} className="w-9 shrink-0 pt-1 text-right text-[10px] whitespace-nowrap text-muted opacity-0 group-hover:opacity-100">{shortTime(time)}</time>  
            : <Avatar user={{ username: message.senderName, avatarUrl: message.avatarUrl }} size={36} />}  
        <div className="min-w-0 flex-1">  
            {/* replyTo is null once the original is deleted; an original not loaded yet cannot be jumped to */}  
            {message.replyTo && <button type="button" onClick={() => actions.jumpTo(message.replyTo.id)} disabled={!replyLoaded}  
                title={replyLoaded ? t('chat.message.jumpOriginal') : t('chat.message.notLoaded')}
                className="mb-0.5 flex max-w-full items-center gap-1.5 text-xs text-muted enabled:hover:text-text disabled:cursor-default">  
                <Icon size={14}>reply</Icon>  
                <strong className="shrink-0 font-semibold text-subtle">{message.replyTo.senderName}</strong>  
                <span className="truncate">{plainText(message.replyTo.message)}</span>  
            </button>}  
            {!grouped && <div className="flex items-baseline gap-2">  
                <strong className="text-sm font-semibold text-text">{message.senderName}</strong>  
                <time title={time.toLocaleString()} className="text-2xs text-muted">{shortTime(time)}</time>  
            </div>}  
            {editing  
                ? <EditBox initial={message.message} onSave={text => actions.saveEdit(message, text)} onCancel={actions.cancelEdit} />  
                : <>  
                    {message.message && <div className={cx('break-words whitespace-pre-wrap text-on-surface', big ? 'text-4xl leading-tight' : 'text-[15px] leading-6')}>  
                        <RichText text={message.message} />  
                        {message.editedAt && <small className="ml-1 text-2xs text-muted">(edited)</small>}  
                    </div>}  
                    <Attachments items={message.attachments} onPreview={actions.preview} onLoad={actions.mediaLoaded} />  
                    {message.reactions?.length > 0 && <div className="mt-1 flex flex-wrap gap-1">  
                        {message.reactions.map(r => {  
                            // the backend sends who reacted; "mine" and the count are worked out here  
                            const reacted = r.userIds.includes(me);  
                            return <button type="button" key={r.emoji} onClick={() => actions.react(message, r.emoji)} title={reacted ? t('chat.message.removeReaction') : t('chat.message.reactToo')}
                                className={cx('inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-xs font-semibold ring-1 transition-colors',  
                                    reacted ? 'bg-primary-c/20 text-primary ring-primary-c' : 'bg-cont text-muted ring-border hover:ring-muted')}>  
                                <span className="text-sm">{r.emoji}</span>{r.userIds.length}  
                            </button>;  
                        })}  
                    </div>}  
                </>}  
        </div>  
  
        {/* hover toolbar (tap a message on touch screens) */}  
        {!editing && <div ref={toolsRef}  
            className={cx('absolute -top-4 right-3 z-10 flex items-center rounded-lg bg-cont p-0.5 border border-outline ring-1 ring-border transition-opacity',
                picking ? 'opacity-100' : 'pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100')}>  
            <IconButton icon="add_reaction" title={t('chat.message.addReaction')} active={picking} onClick={() => setPicking(v => !v)} />
            <IconButton icon="reply" title={t('chat.message.reply')} onClick={() => actions.reply(message)} />
            {message.message && <IconButton icon={copied ? 'check' : 'content_copy'} title={copied ? t('chat.dialogs.copied') : t('chat.message.copyText')} onClick={() => copy(message.message)} />}
            {mine && <IconButton icon="edit" title={t('common.edit')} onClick={() => actions.startEdit(message)} />}
            {mine && <IconButton icon="delete" title={t('common.delete')} danger onClick={() => actions.askDelete(message)} />}
            {picking && <EmojiPicker className="top-full right-0 mt-1" onPick={emoji => { setPicking(false); actions.react(message, emoji); }} />}  
        </div>}  
    </article>;  
}  
  
function DaySeparator({ date }) {
    const { t, i18n } = useTranslation();
    return <div className="mx-3 mt-5 mb-1 flex items-center gap-3 text-2xs font-semibold text-muted">  
        <span className="h-px flex-1 bg-border" />{dayLabel(date, t, i18n.language)}<span className="h-px flex-1 bg-border" />
    </div>;  
}  
  
function MessageArea({ room, messages, search, me, editingId, hasMore, loadingOlder, actions }) {
    const { t } = useTranslation();
    const list = useRef(null);  
    const atBottom = useRef(true);  
    const lastCount = useRef(0);  
    const firstId = useRef(null);  
    const fromBottom = useRef(null);   // distance to the bottom when an older page was asked for  
    const [unseen, setUnseen] = useState(0);  
    const [showJump, setShowJump] = useState(false);  
    const [flashId, setFlashId] = useState(null);  
    const visible = messages.filter(message => matchesSearch(message, search));  
    const loadedIds = new Set(messages.map(message => message.id));  
  
    const toBottom = smooth => list.current?.scrollTo({ top: list.current.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });  
    const onScroll = () => {  
        const el = list.current;  
        atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;  
        setShowJump(!atBottom.current);  
        if (atBottom.current) setUnseen(0);  
        // near the top: load the page before; the message you were reading stays put  
        if (el.scrollTop < 100 && hasMore && !loadingOlder && fromBottom.current === null) {  
            fromBottom.current = el.scrollHeight - el.scrollTop;  
            actions.loadOlder().then(added => { if (!added) fromBottom.current = null; });  
        }  
    };  
    const scrollToMessage = id => {  
        const el = document.getElementById(`msg-${id}`);  
        if (!el) return;  
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });  
        setFlashId(id);  
        setTimeout(() => setFlashId(null), 1600);  
    };  
    // the original may be hidden by the search: clear it, then jump once the full list is drawn  
    const jumpTo = id => {  
        const original = messages.find(message => message.id === id);  
        if (!original || matchesSearch(original, search)) return scrollToMessage(id);  
        actions.clearSearch();  
        requestAnimationFrame(() => scrollToMessage(id));  
    };  
  
    // a room's first page goes to the bottom before the browser paints, or the top looks "reached" and loads a page  
    useLayoutEffect(() => { if (lastCount.current === 0 && messages.length) toBottom(false); }, [messages.length]);  
    // an older page was put on top: keep the same distance to the bottom, so nothing moves on screen  
    useLayoutEffect(() => {  
        if (fromBottom.current === null || !list.current) return;  
        list.current.scrollTop = list.current.scrollHeight - fromBottom.current;  
        fromBottom.current = null;  
    }, [messages[0]?.id]);  
    // new messages: follow them if you were at the bottom (or sent it yourself), otherwise count them  
    useEffect(() => {  
        const added = messages.length - lastCount.current;  
        const olderPage = lastCount.current > 0 && messages[0]?.id !== firstId.current;  
        lastCount.current = messages.length;  
        firstId.current = messages[0]?.id;  
        if (added <= 0 || olderPage) return;  
        if (atBottom.current || messages[messages.length - 1]?.senderId === me) requestAnimationFrame(() => toBottom(true));  
        else setUnseen(n => n + added);  
    }, [messages.length]);  
  
    const messageActions = { ...actions, jumpTo, mediaLoaded: () => atBottom.current && toBottom(false) };  
  
    return <div className="relative min-h-0 flex-1">  
        <div ref={list} onScroll={onScroll} className="h-full overflow-y-auto overscroll-contain px-1 pt-3 pb-4 sm:px-2" role="log" aria-live="polite">  
            {room && hasMore && <p className="px-3 py-3 text-center text-2xs text-muted">{loadingOlder ? t('chat.stage.loadingOlder') : t('chat.stage.scrollForOlder')}</p>}
            {room && !hasMore && <div className="mb-2 border-b border-border px-3 pt-4 pb-4">  
                <div className="mb-3 grid size-16 place-items-center rounded-full bg-primary/15 text-primary"><Icon size={36}>{roomIcon(room)}</Icon></div>  
                <h2 className="text-2xl font-bold break-words text-text">{t('chat.stage.welcomeTo', { room: roomLabel(room) })}</h2>
                <p className="mt-1 max-w-xl text-sm text-muted">{room.type === 'DM' ? t('chat.stage.dmStart', { name: room.name }) : room.topic || t('chat.stage.roomStart')}</p>
            </div>}  
            {visible.length  
                ? visible.map((message, index) => {  
                    const previous = visible[index - 1];  
                    const date = new Date(message.createdAt);  
                    const newDay = !previous || new Date(previous.createdAt).toDateString() !== date.toDateString();  
                    return <Fragment key={message.id}>  
                        {newDay && <DaySeparator date={date} />}  
                        <Message message={message} grouped={!newDay && sameAuthor(previous, message)} me={me}  
                            editing={message.id === editingId} flash={message.id === flashId}  
                            replyLoaded={!!message.replyTo && loadedIds.has(message.replyTo.id)} actions={messageActions} />  
                    </Fragment>;  
                })  
                : <EmptyState icon="forum">{search ? t('chat.stage.noMessagesSearch') : room ? t('chat.stage.noMessagesYet') : t('chat.stage.pickRoom')}</EmptyState>}
        </div>  
        {showJump && <button type="button" onClick={() => toBottom(true)}  
            className="absolute bottom-3 left-1/2 z-10 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-primary-c px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap text-on-primary-c border border-outline">
            <Icon size={18}>arrow_downward</Icon>{unseen ? t('chat.stage.newMessages', { count: unseen }) : t('chat.stage.jumpToLatest')}
        </button>}  
    </div>;  
}  
  
// ===== composer =====  
  
function TypingLine({ name }) {
    const { t } = useTranslation();
    return <div className="flex h-6 items-center gap-1.5 px-1 text-2xs text-muted" aria-live="polite">  
        {name && <>  
            <span className="flex gap-0.5">{[0, 150, 300].map(wait => <i key={wait} className="size-1 animate-bounce rounded-full bg-muted" style={{ animationDelay: `${wait}ms` }} />)}</span>  
            <span><strong className="font-semibold text-subtle">{name}</strong>{t('chat.stage.isTyping')}</span>
        </>}  
    </div>;  
}  
  
function PendingFile({ item, onRemove }) {
    const { t } = useTranslation();
    return <span className="relative">  
        {item.url  
            ? <img src={item.url} alt={item.file.name} className="size-16 rounded-lg object-cover ring-1 ring-border" />  
            : <span className="flex h-16 w-44 items-center gap-2 rounded-lg bg-highest px-2.5 text-muted ring-1 ring-border">  
                <Icon>{fileIcon(item.file.type)}</Icon>  
                <span className="min-w-0">  
                    <span className="block truncate text-xs text-text">{item.file.name}</span>  
                    <span className="block text-2xs">{formatSize(item.file.size)}</span>  
                </span>  
            </span>}  
        <button type="button" aria-label={t('chat.composer.removeFile', { name: item.file.name })} onClick={onRemove}
            className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-danger text-white border border-outline">
            <Icon size={14}>close</Icon>  
        </button>  
    </span>;  
}  
  
function Composer({ room, text, setText, attachments, replyTo, typing, onTyping, onCancelReply, onSend, onEditLast, progress }) {
    const { t } = useTranslation();
    const [emojiOpen, setEmojiOpen] = useState(false);  
    const input = useRef(null);  
    const textRef = useRef(null);  
    const emojiRef = useRef(null);  
    useClickOutside(emojiRef, () => setEmojiOpen(false), emojiOpen);  
    const { files } = attachments;  
    const sending = progress !== null;  
    const canSend = Boolean(room && !sending && (text.trim() || files.length));  
  
    // grow with the text, up to 12rem  
    useEffect(() => {  
        const el = textRef.current;  
        if (!el) return;  
        el.style.height = 'auto';  
        el.style.height = `${Math.min(el.scrollHeight, 192)}px`;  
    }, [text]);  
    useEffect(() => { if (replyTo) textRef.current?.focus(); }, [replyTo]);  
  
    const submit = event => {  
        event.preventDefault();  
        if (!canSend) return;  
        // the files leave the composer only once the server has them: on an error they stay  
        onSend(text.trim(), files.map(item => item.file), replyTo).then(sent => { if (sent) attachments.clear(files); });  
        setText('');  
        onCancelReply();  
    };  
    // put `before`/`after` around the selected text (or at the cursor)  
    const wrap = (before, after = before) => {  
        const el = textRef.current;  
        const start = el?.selectionStart ?? text.length;  
        const end = el?.selectionEnd ?? text.length;  
        setText(text.slice(0, start) + before + text.slice(start, end) + after + text.slice(end));  
        requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(start + before.length, end + before.length); });  
    };  
    const onKeyDown = event => {  
        if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && !isTouch()) submit(event);  
        else if (event.key === 'Escape' && replyTo) onCancelReply();  
        else if (event.key === 'ArrowUp' && !text) { event.preventDefault(); onEditLast(); }  
        else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'b') { event.preventDefault(); wrap('**'); }  
    };  
    const onPaste = event => {  
        if (!event.clipboardData.files.length) return;  
        event.preventDefault();  
        attachments.add(event.clipboardData.files);  
    };  
  
    return <footer className="relative flex-none px-2 pb-[max(.75rem,env(safe-area-inset-bottom))] sm:px-3">  
        <TypingLine name={typing} />  
        <form onSubmit={submit}  
            className="relative rounded-xl border border-primary/15 bg-linear-to-br from-high to-cont transition focus-within:border-primary/45 focus-within:ring-2 focus-within:ring-primary-c/20">
            <span className="absolute inset-x-6 top-0 h-0.5 rounded-full bg-linear-to-r from-primary-c to-secondary" />  
            {replyTo && <div className="flex items-center gap-2 border-b border-border px-3 py-1.5 text-xs text-muted">  
                <Icon size={16}>reply</Icon>  
                <span className="min-w-0 flex-1 truncate">{t('chat.composer.replyingTo', { name: replyTo.senderName })} — {plainText(replyTo.message) || t('chat.dialogs.attachment')}</span>
                <IconButton icon="close" title={t('chat.composer.cancelReply')} onClick={onCancelReply} />
            </div>}  
            {files.length > 0 && <div className="flex flex-wrap gap-2 px-3 pt-3">  
                {files.map(item => <PendingFile key={item.id} item={item} onRemove={() => attachments.remove(item.id)} />)}  
            </div>}  
            {attachments.notice && <p role="alert" className="px-3 pt-2 text-xs text-on-danger">{attachments.notice}</p>}  
            {sending && files.length > 0 && <div role="progressbar" aria-label={t('chat.composer.uploadingFiles')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}
                className="mx-3 mt-3 h-1.5 overflow-hidden rounded-full bg-highest">  
                <div className="h-full rounded-full bg-primary-c transition-[width]" style={{ width: `${progress * 100}%` }} />  
            </div>}  
            <textarea ref={textRef} rows={1} value={text} disabled={!room} onKeyDown={onKeyDown} onPaste={onPaste} onChange={event => { setText(event.target.value); onTyping(); }} aria-label={t('chat.composer.messageAria')} maxLength={MAX_TEXT}
                placeholder={room ? t('chat.composer.placeholder', { room: roomLabel(room) }) : t('chat.stage.pickRoom')}
                className="block max-h-48 min-h-12 w-full resize-none bg-transparent px-3.5 pt-3 pb-2 text-base leading-6 text-on-surface outline-none placeholder:text-muted disabled:cursor-not-allowed disabled:opacity-60 sm:text-[15px]" />  
            <div className="flex items-center justify-between gap-2 border-t border-outline px-1.5 py-1.5">
                <div className="flex flex-wrap items-center gap-0.5">  
                    <IconButton icon="add_circle" title={t('chat.composer.attachFiles')} onClick={() => input.current?.click()} />
                    <input ref={input} type="file" hidden multiple accept={FILE_EXTENSIONS.join(',')} onChange={event => { attachments.add(event.target.files); event.target.value = ''; }} />  
                    <span ref={emojiRef} className="relative">  
                        <IconButton icon="sentiment_satisfied" title={t('chat.composer.emoji')} active={emojiOpen} onClick={() => setEmojiOpen(current => !current)} />
                        {emojiOpen && <EmojiPicker className="bottom-full left-0 mb-2" onPick={emoji => { wrap(emoji, ''); setEmojiOpen(false); }} />}  
                    </span>  
                    <IconButton icon="format_bold" title={t('chat.composer.bold')} onClick={() => wrap('**')} />
                    <IconButton icon="code" title={t('chat.composer.inlineCode')} onClick={() => wrap('`')} />
                    <IconButton icon="code_blocks" title={t('chat.composer.codeBlock')} onClick={() => wrap('```\n', '\n```')} />
                    <IconButton icon="visibility_off" title={t('chat.composer.spoiler')} onClick={() => wrap('||')} />
                </div>  
                <div className="flex items-center gap-2">  
                    {text.length > MAX_TEXT - 400 && <span className="font-mono text-2xs text-muted">{text.length}/{MAX_TEXT}</span>}  
                    <Button disabled={!canSend} aria-label={t('chat.composer.send')}><span className="hidden sm:inline">{t('chat.composer.send')}</span> <Icon size={18}>send</Icon></Button>
                </div>  
            </div>  
        </form>  
        <p className="mt-2 px-1 text-2xs text-muted pointer-coarse:hidden">  
            {t('chat.composer.hints')}
        </p>  
    </footer>;  
}  

