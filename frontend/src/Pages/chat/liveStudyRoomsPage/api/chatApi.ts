import type {
    Collective,
    Contact,
    DmPage,
    Member,
    Message,
    MessagePage,
    Ok,
    Reaction,
    Room,
    User,
} from './types';

export const API_URL: string = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

const TAG_KEY = 'chatsystem.user-tag-id';
const NUMERIC_ID_RE = /^[1-9]\d{0,18}$/;

export const setUserTag = (tag: string | null) => {
    if (tag === null) localStorage.removeItem(TAG_KEY);
    else localStorage.setItem(TAG_KEY, tag);
};

export class ApiError extends Error {
    status: number;
    code?: string;
    retryAfter?: number;
    constructor(status: number, message: string, code?: string, retryAfter?: number) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.code = code;
        this.retryAfter = retryAfter;
    }
}

const apiError = (status: number, data: unknown) => {
    const payload = data as { message?: string | string[]; error?: string; code?: string; retryAfter?: number } | null;
    const message = payload?.message;
    const text = Array.isArray(message) ? message.join(', ') : message ?? `Request failed (${status})`;
    return new ApiError(status, text, payload?.code ?? payload?.error, payload?.retryAfter);
};

const assertId = (value: string, name = 'id'): string => {
    if (!NUMERIC_ID_RE.test(value ?? '')) throw new ApiError(400, `Invalid ${name}`);
    return value;
};

async function send(path: string, options: RequestInit = {}): Promise<Response> {
    const response = await fetch(`${API_URL}${path}`, {
        ...options,
        headers: {
            ...(typeof options.body === 'string' ? { 'Content-Type': 'application/json' } : {}),
            ...options.headers,
        },
    });
    if (!response.ok) throw apiError(response.status, await response.json().catch(() => null));
    return response;
}

const isOutage = (data: unknown): data is { ok: false; error: string; message?: string } =>
    typeof data === 'object' && data !== null && (data as { ok?: unknown }).ok === false && typeof (data as { error?: unknown }).error === 'string';

const request = async <T>(path: string, options?: RequestInit): Promise<T> => {
    const response = await send(path, options);
    const data = await response.json();
    if (isOutage(data)) throw apiError(503, data);
    return data as T;
};

const withJson = (method: string, body: unknown): RequestInit => ({ method, body: JSON.stringify(body) });

// Limit concurrent binary file fetches so image-heavy rooms do not trip gateway rate limits.
const MAX_CONCURRENT_FILES = 4;
let activeFiles = 0;
const fileQueue: Array<() => void> = [];
const runFileTask = async <T>(task: () => Promise<T>): Promise<T> => {
    if (activeFiles >= MAX_CONCURRENT_FILES) {
        await new Promise<void>(resolve => { fileQueue.push(resolve); });
    }
    activeFiles++;
    try {
        return await task();
    } finally {
        activeFiles--;
        fileQueue.shift()?.();
    }
};

export type FriendRequest = { id: string; createdAt: string; from: User; to: User };
export type FriendRequests = { incoming: FriendRequest[]; outgoing: FriendRequest[] };

export const chatApi = {
    getMe: () => request<User>('/api/me'),
    getUser: (id: string) => request<Member>(`/api/users/${assertId(id, 'userId')}`),

    getCollectives: () => request<Collective[]>('/api/collectives'),
    createCollective: (name: string) => request<Collective>('/api/collectives', withJson('POST', { name })),
    updateCollective: (id: string, patch: { name: string }) => request<Collective>(`/api/collectives/${assertId(id, 'collectiveId')}`, withJson('PATCH', patch)),
    deleteCollective: (id: string) => request<Ok>(`/api/collectives/${assertId(id, 'collectiveId')}`, { method: 'DELETE' }),
    leaveCollective: (id: string) => request<Ok>(`/api/collectives/${assertId(id, 'collectiveId')}/leave`, { method: 'POST' }),

    getRooms: (collectiveId: string) => request<Room[]>(`/api/collectives/${assertId(collectiveId, 'collectiveId')}/rooms`),
    createRoom: (collectiveId: string, room: { name: string; topic?: string }) =>
        request<Room>(`/api/collectives/${assertId(collectiveId, 'collectiveId')}/rooms`, withJson('POST', room)),
    deleteRoom: (roomId: string) => request<Ok>(`/api/rooms/${assertId(roomId, 'roomId')}`, { method: 'DELETE' }),

    createInvite: (collectiveId: string) => request<{ code: string }>(`/api/collectives/${assertId(collectiveId, 'collectiveId')}/invites`, { method: 'POST' }),
    joinInvite: (code: string) => request<Collective>(`/api/invites/${encodeURIComponent(code)}/join`, { method: 'POST' }),

    getMembers: (roomId: string) => request<Member[]>(`/api/rooms/${assertId(roomId, 'roomId')}/members`),
    removeMember: (collectiveId: string, userId: string) =>
        request<Ok>(`/api/collectives/${assertId(collectiveId, 'collectiveId')}/members/${assertId(userId, 'userId')}`, { method: 'DELETE' }),
    getBans: (collectiveId: string) => request<User[]>(`/api/collectives/${assertId(collectiveId, 'collectiveId')}/bans`),
    unbanMember: (collectiveId: string, userId: string) =>
        request<Ok>(`/api/collectives/${assertId(collectiveId, 'collectiveId')}/bans/${assertId(userId, 'userId')}`, { method: 'DELETE' }),
    muteMember: (collectiveId: string, userId: string) =>
        request<Ok>(`/api/collectives/${assertId(collectiveId, 'collectiveId')}/mutes/${assertId(userId, 'userId')}`, { method: 'PUT' }),
    unmuteMember: (collectiveId: string, userId: string) =>
        request<Ok>(`/api/collectives/${assertId(collectiveId, 'collectiveId')}/mutes/${assertId(userId, 'userId')}`, { method: 'DELETE' }),

    getMessages: (channelId: string, before?: string, limit = 50) =>
        request<MessagePage>(`/api/rooms/${assertId(channelId, 'channelId')}/messages?limit=${limit}${before ? `&before=${encodeURIComponent(assertId(before, 'before'))}` : ''}`),

    sendMessage: (channelId: string, draft: { content: string; replyToId?: string; files?: File[] }, onProgress?: (fraction: number) => void) => {
        const cid = assertId(channelId, 'channelId');
        const replyId = draft.replyToId ? assertId(draft.replyToId, 'replyToId') : undefined;
        const form = new FormData();
        form.append('content', draft.content);
        if (replyId) form.append('replyToId', replyId);
        draft.files?.forEach(file => form.append('files', file));
        return new Promise<Message>((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            xhr.open('POST', `${API_URL}/api/rooms/${cid}/messages`);
            xhr.upload.onprogress = event => { if (event.lengthComputable) onProgress?.(event.loaded / event.total); };
            xhr.onload = () => {
                const data = (() => { try { return JSON.parse(xhr.responseText); } catch { return null; } })();
                if (xhr.status >= 200 && xhr.status < 300 && !isOutage(data)) resolve(data as Message);
                else reject(apiError(isOutage(data) ? 503 : xhr.status, data));
            };
            xhr.onerror = () => reject(new TypeError('Failed to fetch'));
            xhr.send(form);
        });
    },
    editMessage: (id: string, content: string) => request<Message>(`/api/messages/${assertId(id, 'messageId')}`, withJson('PATCH', { content })),
    deleteMessage: (id: string) => request<Ok>(`/api/messages/${assertId(id, 'messageId')}`, { method: 'DELETE' }),
    toggleReaction: (id: string, emoji: string) => request<Reaction[]>(`/api/messages/${assertId(id, 'messageId')}/reactions`, withJson('POST', { emoji })),

    getFile: (url: string) => runFileTask(async () => {
        const response = await send(url);
        const ct = response.headers.get('content-type') ?? '';
        if (ct.includes('application/json')) {
            const data = await response.json().catch(() => null);
            if (isOutage(data)) throw apiError(503, data);
            throw apiError(response.status || 503, data);
        }
        return response.blob();
    }),

    getContacts: () => request<Contact[]>('/api/dms'),
    openDm: (partnerId: string) => request<DmPage>(`/api/dms/${assertId(partnerId, 'partnerId')}`),
    markDmRead: (partnerId: string) => request<Ok>(`/api/dms/${assertId(partnerId, 'partnerId')}/read`, { method: 'PATCH' }),
    deleteDm: (partnerId: string) => request<Ok>(`/api/dms/${assertId(partnerId, 'partnerId')}`, { method: 'DELETE' }),

    removeFriend: (userId: string) => request<Ok>(`/api/friends/${assertId(userId, 'userId')}`, { method: 'DELETE' }),
    getFriendRequests: () => request<FriendRequests>('/api/friends/requests'),
    sendFriendRequest: (userId: string) => request<FriendRequest>('/api/friends/requests', withJson('POST', { userId: assertId(userId, 'userId') })),
    cancelFriendRequest: (requestId: string) => request<Ok>(`/api/friends/requests/${assertId(requestId, 'requestId')}`, { method: 'DELETE' }),
    acceptFriendRequest: (requestId: string) => request<Ok>(`/api/friends/requests/${assertId(requestId, 'requestId')}/accept`, { method: 'POST' }),
    declineFriendRequest: (requestId: string) => request<Ok>(`/api/friends/requests/${assertId(requestId, 'requestId')}/decline`, { method: 'POST' }),

    getBlocked: () => request<User[]>('/api/blocks'),
    blockUser: (userId: string) => request<Ok>(`/api/blocks/${assertId(userId, 'userId')}`, { method: 'PUT' }),
    unblockUser: (userId: string) => request<Ok>(`/api/blocks/${assertId(userId, 'userId')}`, { method: 'DELETE' }),
};
