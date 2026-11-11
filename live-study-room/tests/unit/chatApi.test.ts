import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { API_URL, ApiError, chatApi, getUserTag, setUserTag } from '../../src/api/chatApi.ts';

const TAG = 'a'.repeat(64);
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

// fetch is stubbed: each test reads back the one request the module sent
let fetchMock: ReturnType<typeof vi.fn>;
const sent = () => {
    const [url, init = {}] = fetchMock.mock.calls[0];
    return { url, method: init.method ?? 'GET', headers: new Headers(init.headers), body: init.body };
};

beforeEach(() => {
    setUserTag(TAG);
    fetchMock = vi.fn(async () => json(200, { ok: true }));
    vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe('chatApi sends what BACKEND-CONTRACT.md asks', () => {
    it('API_URL has no trailing slash', () => expect(API_URL).not.toMatch(/\/$/));

    it('the tag is read from and written to localStorage chatsystem.user-tag-id', () => {
        expect(localStorage.getItem('chatsystem.user-tag-id')).toBe(TAG);
        setUserTag(null);
        expect(getUserTag()).toBeNull();
    });

    const calls: { name: string; method: string; path: string; call: () => Promise<unknown>; body?: object }[] = [
        { name: 'getMe', method: 'GET', path: '/api/me', call: () => chatApi.getMe() },
        { name: 'getCollectives', method: 'GET', path: '/api/collectives', call: () => chatApi.getCollectives() },
        { name: 'createCollective', method: 'POST', path: '/api/collectives', call: () => chatApi.createCollective('Math 101'), body: { name: 'Math 101' } },
        { name: 'deleteCollective', method: 'DELETE', path: '/api/collectives/7', call: () => chatApi.deleteCollective('7') },
        { name: 'leaveCollective', method: 'POST', path: '/api/collectives/7/leave', call: () => chatApi.leaveCollective('7') },
        { name: 'getRooms', method: 'GET', path: '/api/collectives/7/rooms', call: () => chatApi.getRooms('7') },
        { name: 'createRoom', method: 'POST', path: '/api/collectives/7/rooms', call: () => chatApi.createRoom('7', { name: 'help', topic: 'ask here' }), body: { name: 'help', topic: 'ask here' } },
        { name: 'deleteRoom', method: 'DELETE', path: '/api/rooms/9', call: () => chatApi.deleteRoom('9') },
        { name: 'createInvite', method: 'POST', path: '/api/collectives/7/invites', call: () => chatApi.createInvite('7') },
        { name: 'joinInvite (code URL-encoded)', method: 'POST', path: '/api/invites/a%20b%2Fc/join', call: () => chatApi.joinInvite('a b/c') },
        { name: 'getMembers', method: 'GET', path: '/api/rooms/9/members', call: () => chatApi.getMembers('9') },
        { name: 'getMessages (default limit 50)', method: 'GET', path: '/api/rooms/9/messages?limit=50', call: () => chatApi.getMessages('9') },
        { name: 'getMessages (before)', method: 'GET', path: '/api/rooms/9/messages?limit=20&before=120', call: () => chatApi.getMessages('9', '120', 20) },
        { name: 'editMessage', method: 'PATCH', path: '/api/messages/120', call: () => chatApi.editMessage('120', 'fixed'), body: { content: 'fixed' } },
        { name: 'deleteMessage', method: 'DELETE', path: '/api/messages/120', call: () => chatApi.deleteMessage('120') },
        { name: 'toggleReaction', method: 'POST', path: '/api/messages/120/reactions', call: () => chatApi.toggleReaction('120', '👍'), body: { emoji: '👍' } },
        { name: 'getContacts', method: 'GET', path: '/api/dms', call: () => chatApi.getContacts() },
        { name: 'openDm', method: 'GET', path: '/api/dms/2', call: () => chatApi.openDm('2') },
        { name: 'markDmRead', method: 'PATCH', path: '/api/dms/2/read', call: () => chatApi.markDmRead('2') },
        { name: 'addFriend', method: 'POST', path: '/api/friends/2', call: () => chatApi.addFriend('2') },
        { name: 'removeFriend', method: 'DELETE', path: '/api/friends/2', call: () => chatApi.removeFriend('2') },
    ];

    it.each(calls)('$name → $method $path with x-user-tag and the contract body', async ({ method, path, call, body }) => {
        await call();
        expect(fetchMock).toHaveBeenCalledTimes(1);
        const req = sent();
        expect(req.url).toBe(API_URL + path);
        expect(req.method).toBe(method);
        expect(req.headers.get('x-user-tag')).toBe(TAG);
        if (body === undefined) {
            expect(req.body).toBeUndefined();
            expect(req.headers.get('content-type')).toBeNull();
        } else {
            expect(JSON.parse(req.body)).toEqual(body);
            expect(req.headers.get('content-type')).toBe('application/json');
        }
    });

    describe('sendMessage (XMLHttpRequest, for upload progress)', () => {
        // a fake XMLHttpRequest: records the request, the test answers it by hand
        class FakeXhr {
            static last: FakeXhr;
            method = ''; url = ''; headers: Record<string, string> = {}; body: FormData | null = null;
            status = 0; responseText = '';
            upload: { onprogress?: (event: { lengthComputable: boolean; loaded: number; total: number }) => void } = {};
            onload?: () => void; onerror?: () => void;
            constructor() { FakeXhr.last = this; }
            open(method: string, url: string) { this.method = method; this.url = url; }
            setRequestHeader(name: string, value: string) { this.headers[name.toLowerCase()] = value; }
            send(body: FormData) { this.body = body; }
            answer(status: number, body: unknown) { this.status = status; this.responseText = JSON.stringify(body); this.onload?.(); }
        }
        beforeEach(() => vi.stubGlobal('XMLHttpRequest', FakeXhr));

        it('POST /api/rooms/:id/messages as multipart: content, replyToId, one files part per file, x-user-tag, no Content-Type of ours', async () => {
            const files = [new File(['a'], 'a.png', { type: 'image/png' }), new File(['b'], 'notes.pdf')];
            const sending = chatApi.sendMessage('9', { content: 'hi', replyToId: '118', files });
            const xhr = FakeXhr.last;
            expect(xhr.method).toBe('POST');
            expect(xhr.url).toBe(`${API_URL}/api/rooms/9/messages`);
            expect(xhr.headers).toEqual({ 'x-user-tag': TAG });
            expect(xhr.body).toBeInstanceOf(FormData);
            expect(xhr.body!.get('content')).toBe('hi');
            expect(xhr.body!.get('replyToId')).toBe('118');
            expect(xhr.body!.getAll('files').map(f => (f as File).name)).toEqual(['a.png', 'notes.pdf']);
            xhr.answer(201, { id: '5' });
            expect(await sending).toEqual({ id: '5' });
            expect(fetchMock).not.toHaveBeenCalled();
        });

        it('leaves replyToId and files out when not given', async () => {
            const sending = chatApi.sendMessage('9', { content: 'hi' });
            expect([...FakeXhr.last.body!.keys()]).toEqual(['content']);
            FakeXhr.last.answer(201, {});
            await sending;
        });

        it('reports upload progress as a fraction', async () => {
            const onProgress = vi.fn();
            const sending = chatApi.sendMessage('9', { content: 'hi' }, onProgress);
            FakeXhr.last.upload.onprogress!({ lengthComputable: true, loaded: 25, total: 100 });
            FakeXhr.last.upload.onprogress!({ lengthComputable: false, loaded: 0, total: 0 });
            FakeXhr.last.answer(201, {});
            await sending;
            expect(onProgress.mock.calls).toEqual([[0.25]]);
        });

        it('a non-2xx answer rejects with ApiError, status and the backend message', async () => {
            const sending = chatApi.sendMessage('9', { content: 'hi' });
            FakeXhr.last.answer(400, { statusCode: 400, message: 'notes.exe: this file type is not allowed' });
            const error = await sending.catch(e => e);
            expect(error).toBeInstanceOf(ApiError);
            expect(error.status).toBe(400);
            expect(error.message).toBe('notes.exe: this file type is not allowed');
        });
    });

    it('getFile → GET API_URL + attachment url with x-user-tag, answers a Blob', async () => {
        fetchMock.mockResolvedValueOnce(new Response('bytes', { headers: { 'Content-Type': 'text/plain' } }));
        const blob = await chatApi.getFile('/api/files/9');
        expect(sent().url).toBe(`${API_URL}/api/files/9`);
        expect(sent().headers.get('x-user-tag')).toBe(TAG);
        expect(await blob.text()).toBe('bytes');
    });

    it('no tag stored → no x-user-tag header', async () => {
        setUserTag(null);
        await chatApi.getMe();
        expect(sent().headers.has('x-user-tag')).toBe(false);
    });

    it('parses the JSON answer', async () => {
        const page = { items: [{ id: '1' }], hasMore: false };
        fetchMock.mockResolvedValueOnce(json(200, page));
        expect(await chatApi.getMessages('9')).toEqual(page);
    });

    it('a non-2xx answer throws ApiError with the status and the backend message', async () => {
        fetchMock.mockResolvedValueOnce(json(409, { statusCode: 409, message: 'Math 101 is full' }));
        const error = await chatApi.joinInvite('x').catch(e => e);
        expect(error).toBeInstanceOf(ApiError);
        expect(error.status).toBe(409);
        expect(error.message).toBe('Math 101 is full');
    });

    it('a non-JSON error answer still throws ApiError with the status', async () => {
        fetchMock.mockResolvedValueOnce(new Response('Bad gateway', { status: 502 }));
        const error = await chatApi.getMe().catch(e => e);
        expect(error).toBeInstanceOf(ApiError);
        expect(error.status).toBe(502);
    });
});
