import WebSocket from 'ws';
import { API_URL, CAP_TAGS, GATEWAY_URL } from '../env';

export { API_URL, CAP_TAGS, PAGE_ORIGIN, TAGS } from '../env';

// ── Shared values ────────────────────────────────────────────────────────────

export const NO_ID = '999999999999';   // an id nobody has
export const STATUSES = ['online', 'idle', 'dnd', 'offline'];
export const USER_KEYS = ['id', 'username', 'avatarUrl', 'roleTitle', 'currentActivity'];
export const COLLECTIVE_KEYS = ['id', 'name', 'iconUrl', 'ownerId', 'memberCount', 'maxMembers'];

export const isIso = (s: unknown) => typeof s === 'string' && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString() === s;
export const nullOrString = (v: unknown) => v === null || typeof v === 'string';

// A name nobody else uses, so tests never trip over each other's data.
export const unique = (file: string) => `T-${file}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

// Cap user `i` (0–19), or undefined with a printed reason when TEST_CAP_TAGS gives fewer.
export const capTag = (i: number) => {
    if (!CAP_TAGS[i]) console.warn(`skipped: needs ${i + 1} tags in TEST_CAP_TAGS, found ${CAP_TAGS.length}`);
    return CAP_TAGS[i];
};

// ── REST ─────────────────────────────────────────────────────────────────────

// One REST call as the user `tag` (null = no header). A FormData body goes out as multipart.
export const api = async (tag: string | null, method: string, path: string, body?: object | FormData) => {
    const headers: Record<string, string> = {};
    if (tag) headers['x-user-tag'] = tag;
    const json = body !== undefined && !(body instanceof FormData);
    if (json) headers['Content-Type'] = 'application/json';
    const res = await fetch(API_URL + path, { method, headers, body: json ? JSON.stringify(body) : body });
    const text = await res.text();
    let parsed: any = text;
    try { parsed = text ? JSON.parse(text) : null; } catch { /* not JSON: keep the text */ }
    return { status: res.status, body: parsed, headers: res.headers };
};

export type Upload = { name: string; type?: string; data?: string | Uint8Array };
export type DraftExtra = { replyToId?: string; files?: Upload[] };

// A multipart send body: content, optional replyToId, and files.
export const draft = (content: string, extra: DraftExtra = {}) => {
    const form = new FormData();
    form.append('content', content);
    if (extra.replyToId) form.append('replyToId', extra.replyToId);
    for (const f of extra.files ?? []) form.append('files', new File([f.data ?? 'hello'], f.name, { type: f.type ?? '' }));
    return form;
};

export const me = async (tag: string) => (await api(tag, 'GET', '/api/me')).body;
export const sendMessage = (tag: string, channelId: string, content: string, extra?: DraftExtra) =>
    api(tag, 'POST', `/api/rooms/${channelId}/messages`, draft(content, extra));
export const react = (tag: string, messageId: string, emoji: string) => api(tag, 'POST', `/api/messages/${messageId}/reactions`, { emoji });
export const addRoom = (tag: string, collectiveId: string, room: object) => api(tag, 'POST', `/api/collectives/${collectiveId}/rooms`, room);
export const invite = (tag: string, collectiveId: string) => api(tag, 'POST', `/api/collectives/${collectiveId}/invites`);
export const join = (tag: string, code: string) => api(tag, 'POST', `/api/invites/${encodeURIComponent(code)}/join`);
export const collectives = async (tag: string) => (await api(tag, 'GET', '/api/collectives')).body;
export const memberCount = async (tag: string, id: string) => (await collectives(tag)).find((c: any) => c.id === id)?.memberCount;
export const contacts = async (tag: string) => (await api(tag, 'GET', '/api/dms')).body;
export const contactIds = async (tag: string): Promise<string[]> => (await contacts(tag)).map((c: any) => c.id);
export const befriend = (tag: string, userId: string) => api(tag, 'POST', `/api/friends/${userId}`);
export const unfriend = (tag: string, userId: string) => api(tag, 'DELETE', `/api/friends/${userId}`);
export const dmChannel = async (tag: string, partnerId: string) => (await api(tag, 'GET', `/api/dms/${partnerId}`)).body.channelId;

// Every collective made through these helpers is deleted by cleanUp().
const made: { owner: string; id: string }[] = [];

export const createCollective = async (owner: string, name: string) => {
    const res = await api(owner, 'POST', '/api/collectives', { name });
    if (res.status === 201) made.push({ owner, id: res.body.id });
    return res;
};

// A fresh collective owned by `owner`, with `members` joined through an invite code.
export const makeCollective = async (owner: string, file: string, members: string[] = []) => {
    const collective = (await createCollective(owner, unique(file))).body;
    const [{ body: { code } }, { body: rooms }] = await Promise.all([
        invite(owner, collective.id),
        api(owner, 'GET', `/api/collectives/${collective.id}/rooms`),
    ]);
    await Promise.all(members.map(tag => join(tag, code)));
    return { collective, code, room: rooms[0] };
};

export const dropCollective = (owner: string, id: string) => api(owner, 'DELETE', `/api/collectives/${id}`);

// ── Gateway ──────────────────────────────────────────────────────────────────

export type Frame = { op: number; t?: string; d?: any };

const sockets: { close: () => void; closed: Promise<number> }[] = [];

// Opens the gateway; sends IDENTIFY with `tag` once HELLO arrives; does not wait for READY.
// Frames are kept until a test asks for them, so an event that came early is not lost.
export const open = (tag: string) => {
    const ws = new WebSocket(GATEWAY_URL);
    const frames: Frame[] = [];
    const waiters: { match: (f: Frame) => boolean; resolve: (f: Frame) => void }[] = [];
    let beat: ReturnType<typeof setInterval> | undefined;
    const closed = new Promise<number>(resolve => ws.on('close', code => { clearInterval(beat); resolve(code); }));
    const send = (frame: Frame) => ws.send(JSON.stringify(frame));
    const close = () => ws.close();
    sockets.push({ close, closed });

    ws.on('message', raw => {
        const f: Frame = JSON.parse(String(raw));
        if (f.op === 10) {
            beat = setInterval(() => send({ op: 1 }), f.d.heartbeat_interval);
            send({ op: 2, d: { user_tag_id: tag } });
        }
        const w = waiters.findIndex(x => x.match(f));
        if (w >= 0) waiters.splice(w, 1)[0].resolve(f);
        else frames.push(f);
    });

    // Resolves with the first frame (seen already or still to come) that matches; it is used up.
    const frame = (match: (f: Frame) => boolean, ms = 5000, what = 'matching gateway frame') => new Promise<Frame>((resolve, reject) => {
        const i = frames.findIndex(match);
        if (i >= 0) return resolve(frames.splice(i, 1)[0]);
        const waiter = { match, resolve: (f: Frame) => { clearTimeout(timer); resolve(f); } };
        const timer = setTimeout(() => {
            waiters.splice(waiters.indexOf(waiter), 1);   // a late frame must not go to a test that gave up
            reject(new Error(`no ${what} within ${ms} ms`));
        }, ms);
        waiters.push(waiter);
    });

    // True when no frame matches within `ms` (used to prove who must NOT get something).
    const quiet = (match: (f: Frame) => boolean, ms = 700) => frame(match, ms).then(() => false, () => true);

    return { ws, send, frame, quiet, closed, close };
};

const anything = () => true;
const isEvent = (t: string, match: (d: any) => boolean) => (f: Frame) => f.op === 0 && f.t === t && match(f.d);

// A signed-in socket: resolves once READY has arrived.
export const connect = async (tag: string) => {
    const s = open(tag);
    try {
        await s.frame(f => f.op === 10, 5000, 'HELLO');
        const ready = (await s.frame(isEvent('READY', anything), 5000, 'READY')).d;
        return {
            ...s,
            ready,
            // `d` of the next event `t` matching `match`; fails the test when none comes.
            next: async (t: string, match: (d: any) => boolean = anything, ms = 5000) => (await s.frame(isEvent(t, match), ms, `${t} event`)).d,
            none: (t: string, match: (d: any) => boolean = anything, ms = 700) => s.quiet(isEvent(t, match), ms),
            // Waits `ms`, then forgets every event `t` received so far.
            flush: async (t: string, ms = 500) => { while (!(await s.quiet(isEvent(t, anything), ms))); },
        };
    } catch (error) {
        s.close();
        throw error;
    }
};

export type Socket = Awaited<ReturnType<typeof connect>>;

// A socket that has let the setup's MEMBERSHIP_UPDATEs pass, so the next one comes from the act under test.
export const live = async (tag: string) => {
    const s = await connect(tag);
    await s.flush('MEMBERSHIP_UPDATE');
    return s;
};

// Closes every socket opened so far and waits until they are closed (their "offline" lands now, not later).
export const closeSockets = () => Promise.all(sockets.splice(0).map(s => { s.close(); return s.closed; }));

// Closes the sockets, then deletes every collective made through the helpers.
export const cleanUp = async () => {
    await closeSockets();
    await Promise.all(made.splice(0).map(c => dropCollective(c.owner, c.id)));
};
