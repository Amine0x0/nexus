export {  
    cx, inputClass, fieldInput,  
    statusColors, statusLabels,  
    roomIcon, roomLabel, shortTime, dayLabel, lastTime,  
    formatSize, fileIcon, isImage,  
    unreadDms, plainText, errorText, isTouch, matchesSearch, isEmojiOnly,  
    sameAuthor, isFull,  
    MAX_TEXT, MAX_FILES, MAX_SIZE, FILE_EXTENSIONS, RECENT_KEY,  
    allowedFile, revokePreviews, readRecent,  
};  

//class joining + shared input styles

const cx = (...classes) => classes.filter(Boolean).join(' ');
const inputClass = 'w-full rounded-lg bg-lowest px-3 py-2 text-sm text-text ring-1 ring-border outline-none placeholder:text-muted focus:ring-2 focus:ring-primary-c';
const fieldInput = cx(inputClass, 'mt-1.5 text-base sm:text-sm');   // an input under a Field label

//presence maps

const statusColors = { online: 'bg-[#43b581]', idle: 'bg-[#faa61a]', dnd: 'bg-[#f04747]' };
const statusLabels = { online: 'Online', idle: 'Idle', dnd: 'Do not disturb' };


//room/time formatting
const roomIcon = room => room?.type === 'DM' ? 'alternate_email' : room?.type === 'VOICE' ? 'headset_mic' : 'tag';
const roomLabel = room => room?.type === 'DM' ? room.name : `#${room?.name}`;
const shortTime = date => date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const dayLabel = (date, t, language) => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    if (date.toDateString() === new Date().toDateString()) return t('chat.stage.today');
    if (date.toDateString() === yesterday.toDateString()) return t('chat.stage.yesterday');
    return date.toLocaleDateString(language, { weekday: 'long', month: 'short', day: 'numeric' });
};

const lastTime = iso => {
    if (!iso) return '';
    const date = new Date(iso);
    return date.toDateString() === new Date().toDateString() ? shortTime(date) : date.toLocaleDateString([], { month: 'short', day: 'numeric' });
};

//file display

const formatSize = bytes => bytes < 1024 ? `${bytes} B` : bytes < 1024 ** 2 ? `${(bytes / 1024).toFixed(0)} KB` : `${(bytes / 1024 ** 2).toFixed(1)} MB`;
const fileIcon = (type = '') => type.startsWith('image/') ? 'image' : type.startsWith('video/') ? 'movie' : type.startsWith('audio/') ? 'audio_file'
    : type === 'application/pdf' ? 'picture_as_pdf' : /zip|rar|tar|7z/.test(type) ? 'folder_zip' : 'description';
const isImage = file => file.type?.startsWith('image/');

//chat display

const unreadDms = contacts => contacts.reduce((total, c) => total + c.unreadCount, 0);
const plainText = text => (text || '').replace(/```\w*\n?/g, ' ').replace(/\|\|[^|]*\|\|/g, '(spoiler)').replace(/[*`~]/g, '').replace(/\s+/g, ' ').trim();
const errorText = (error, fallback) => error instanceof Error ? error.message : fallback;
const isTouch = () => window.matchMedia?.('(pointer: coarse)').matches;
const matchesSearch = (message, search) => !search || message.message.toLowerCase().includes(search.toLowerCase());
const isEmojiOnly = text => /^[\p{Extended_Pictographic}\p{Emoji_Component}‍️\s]+$/u.test(text) && /\p{Extended_Pictographic}/u.test(text) && [...text.trim()].length <= 8;

const sameAuthor = (previous, message) => previous && !message.replyTo
    && (previous.senderId ?? previous.senderName) === (message.senderId ?? message.senderName)
    && new Date(message.createdAt) - new Date(previous.createdAt) < 5 * 60_000;

const isFull = c => c.memberCount >= c.maxMembers;

const MAX_TEXT = 4000;
const MAX_FILES = 5;
const MAX_SIZE = 10 * 1024 * 1024;
const FILE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.pdf', '.txt', '.md', '.zip', '.docx', '.xlsx', '.pptx'];
const RECENT_KEY = 'chat.recentEmojis';

const allowedFile = file => FILE_EXTENSIONS.some(extension => file.name.toLowerCase().endsWith(extension));
const revokePreviews = items => items.forEach(item => item.url && URL.revokeObjectURL(item.url));
const readRecent = () => { try { return JSON.parse(localStorage.getItem(RECENT_KEY)) ?? []; } catch { return []; } };
