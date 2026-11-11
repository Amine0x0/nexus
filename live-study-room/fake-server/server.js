// Fake chat backend: answers BACKEND-CONTRACT.md exactly, so the page and the tests can run before the
// real backend does. Dev only. Everything lives in memory and is lost on restart.
//
//     npm run fake                                          # REST on :3000, gateway on :3001
//     FAKE_API_PORT=3100 FAKE_GATEWAY_PORT=3101 npm run fake
//
// Read top to bottom: state → helpers → seed → REST routes → HTTP server → gateway.
// `§N` points at the contract section a rule comes from.

import http from 'node:http';
import { randomBytes, randomUUID } from 'node:crypto';
import { text } from 'node:stream/consumers';
import { WebSocketServer } from 'ws';

const API_PORT = Number(process.env.FAKE_API_PORT ?? 3000);
const GATEWAY_PORT = Number(process.env.FAKE_GATEWAY_PORT ?? 3001);
// the page on any local dev port (5180 by default; a second checkout runs on another one)
const LOCAL_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1):\d+$/;

// §13, as one table
const LIMITS = {
    message: 4000, files: 5, fileSize: 10 * 1024 * 1024,
    collectiveName: 50, roomName: 32, topic: 120, members: 20, emoji: 16,
};

// §13: the stored type comes from the extension, never from the browser.
const FILE_TYPES = {
    png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp',
    pdf: 'application/pdf', txt: 'text/plain', md: 'text/markdown', zip: 'application/zip',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
};

const FRIENDS_ONLY = 'You must be friends to use direct messages';

// ---------- state ----------

let lastId = 0;
const nextId = () => String(++lastId);   // §0: one counter, ids are strings on the wire

const users = new Map();        // id -> { id, username, avatarUrl, roleTitle, currentActivity, tag }
const collectives = new Map();  // id -> { id, name, iconUrl, ownerId, memberIds: [] in join order }
const channels = new Map();     // id -> room { id, kind: 'room', collectiveId, name, topic, type } | dm { id, kind: 'dm', userIds }
const messages = new Map();     // id -> { id, channelId, senderId, message, createdAt, editedAt, replyToId, reactions }
const files = new Map();        // id -> { id, messageId, name, size, type, data: Buffer }
const invites = new Map();      // code -> collectiveId
const friendships = new Set();  // pair keys, see pairKey()
const lastRead = new Map();     // readKey(userId, channelId) -> id of the last message the user has read
const presence = new Map();     // userId -> 'online' | 'idle' | 'dnd'; no entry = offline (§5)

// ---------- helpers ----------

class HttpError extends Error {
    constructor(statusCode, message) { super(message); this.statusCode = statusCode; }
}
const fail = (statusCode, message) => { throw new HttpError(statusCode, message); };

const pairKey = (a, b) => [a, b].sort((x, y) => x - y).join(':');   // '1:2' either way round (ids are numeric strings)
const readKey = (userId, channelId) => `${userId}:${channelId}`;
const areFriends = (a, b) => friendships.has(pairKey(a, b));
const friendIds = (userId) => [...users.keys()].filter(id => id !== userId && areFriends(userId, id));
const statusOf = (userId) => presence.get(userId) ?? 'offline';
const now = () => new Date().toISOString();
const extension = (name) => name.includes('.') ? name.split('.').pop().toLowerCase() : '';

const userByTag = (tag) => [...users.values()].find(u => u.tag === tag);
const publicUser = ({ tag, ...user }) => user;   // the tag is a secret: never on the wire
const withStatus = (id) => ({ ...publicUser(users.get(id)), status: statusOf(id) });
const roomsOf = (collectiveId) => [...channels.values()].filter(c => c.kind === 'room' && c.collectiveId === collectiveId);
const messagesIn = (channelId) => [...messages.values()].filter(m => m.channelId === channelId);   // Map keeps id order
const collectivesOf = (userId) => [...collectives.values()].filter(c => c.memberIds.includes(userId));
// the DM channel of two people; it outlives the friendship (§10)
const dmOf = (a, b) => [...channels.values()].find(c => c.kind === 'dm' && pairKey(...c.userIds) === pairKey(a, b));

const shapeCollective = (c) => ({
    id: c.id, name: c.name, iconUrl: c.iconUrl, ownerId: c.ownerId, memberCount: c.memberIds.length, maxMembers: LIMITS.members,
});
const shapeRoom = (r) => ({ id: r.id, collectiveId: r.collectiveId, name: r.name, topic: r.topic, type: r.type });

// §6: the one message shape, used by REST and by the live events alike.
const shapeMessage = (m) => {
    const sender = users.get(m.senderId);
    const original = m.replyToId && messages.get(m.replyToId);
    return {
        id: m.id, channelId: m.channelId, senderId: m.senderId, senderName: sender.username, avatarUrl: sender.avatarUrl,
        message: m.message, createdAt: m.createdAt, editedAt: m.editedAt,
        attachments: [...files.values()].filter(f => f.messageId === m.id)
            .map(f => ({ id: f.id, name: f.name, size: f.size, type: f.type, url: `/api/files/${f.id}` })),
        // a reply to a deleted message shows no quote
        replyTo: original ? { id: original.id, senderName: users.get(original.senderId).username, message: original.message } : null,
        reactions: m.reactions,
    };
};

// §6: who can read a channel, always computed from the current state (so no session to reload, §12).
// A room: every member of its collective. A DM: the two people, while they are friends.
const readersOf = (channel) => {
    if (!channel) return [];
    if (channel.kind === 'room') return collectives.get(channel.collectiveId).memberIds;
    return areFriends(...channel.userIds) ? channel.userIds : [];
};

// §6: 403 for unknown ids too, so ids cannot be probed.
const readableChannel = (userId, channelId) => {
    const channel = channels.get(channelId);
    if (readersOf(channel).includes(userId)) return channel;
    if (channel?.kind === 'dm' && channel.userIds.includes(userId)) fail(403, FRIENDS_ONLY);
    fail(403, 'You cannot read this room');
};
const readableRoom = (userId, roomId) => {
    const room = readableChannel(userId, roomId);
    if (room.kind !== 'room') fail(403, 'A direct message is not a room');
    return room;
};
const readableMessage = (userId, messageId) => {
    const m = messages.get(messageId) ?? fail(404, 'This message does not exist');
    readableChannel(userId, m.channelId);
    return m;
};
const ownMessage = (userId, messageId, verb) => {
    const m = readableMessage(userId, messageId);
    if (m.senderId !== userId) fail(403, `You can only ${verb} your own messages`);
    return m;
};

const memberCollective = (userId, collectiveId) => {
    const collective = collectives.get(collectiveId) ?? fail(404, 'This collective does not exist');
    if (!collective.memberIds.includes(userId)) fail(403, 'You are not a member of this collective');
    return collective;
};

const otherUser = (userId, partnerId, selfMessage) => {
    if (partnerId === userId) fail(400, selfMessage);
    return users.get(partnerId) ?? fail(404, 'This user does not exist');
};
// §9: the conversation with a friend, refused when you are not friends (any more)
const friendDm = (userId, partnerId) => {
    const partner = otherUser(userId, partnerId, 'You cannot message yourself');
    if (!areFriends(userId, partner.id)) fail(403, FRIENDS_ONLY);
    return dmOf(userId, partner.id);
};

const checkText = (text, max, what) => {
    if (typeof text !== 'string' || !text.trim() || text.trim().length > max) fail(400, `${what} must be 1 to ${max} characters`);
    return text.trim();
};

// `before`/`limit` paging (§6): oldest first, the newest `limit` messages older than `before`.
const page = (channelId, before, limit) => {
    const older = messagesIn(channelId).filter(m => !before || Number(m.id) < Number(before));
    return { items: older.slice(-limit).map(shapeMessage), hasMore: older.length > limit };
};

// Node's built-in Request parses multipart for us; the file parts come back as File objects.
const readForm = (req) => new Request('http://fake', { method: 'POST', headers: { 'content-type': req.headers['content-type'] }, body: req, duplex: 'half' })
    .formData().catch(() => fail(400, 'The form data could not be read'));

// ---------- creating and deleting (used by the seed and the routes alike) ----------

const createRoom = (collectiveId, name, topic) => {
    const room = { id: nextId(), kind: 'room', collectiveId, name, topic, type: 'TEXT' };   // §3: voice is coming soon
    channels.set(room.id, room);
    return room;
};
const createCollective = (name, ownerId, memberIds) => {
    const collective = { id: nextId(), name, iconUrl: null, ownerId, memberIds };
    collectives.set(collective.id, collective);
    return collective;
};
const createMessage = (channelId, senderId, message, extra = {}) => {
    const m = { id: nextId(), channelId, senderId, message, createdAt: now(), editedAt: null, replyToId: null, reactions: [], ...extra };
    messages.set(m.id, m);
    return m;
};
const addFriendship = (a, b) => {
    friendships.add(pairKey(a, b));
    // §9: the DM channel exists as soon as the friendship does; an old one comes back with its messages (§10)
    if (!dmOf(a, b)) {
        const id = nextId();
        channels.set(id, { id, kind: 'dm', userIds: [a, b] });
    }
};

const deleteMessage = (messageId) => {
    for (const f of files.values()) if (f.messageId === messageId) files.delete(f.id);
    messages.delete(messageId);
};
const deleteRoom = (roomId) => {
    for (const m of messagesIn(roomId)) deleteMessage(m.id);
    channels.delete(roomId);
};
const deleteCollective = (collective) => {
    for (const room of roomsOf(collective.id)) deleteRoom(room.id);
    for (const [code, collectiveId] of invites) if (collectiveId === collective.id) invites.delete(code);
    collectives.delete(collective.id);
};

// ---------- live events (sent through the gateway below) ----------

const emit = (userIds, t, d) => {
    const frame = JSON.stringify({ op: 0, t, d });
    for (const ws of gateway.clients) if (userIds.includes(ws.userId)) ws.send(frame);
};
const membershipUpdate = (userIds) => emit(userIds, 'MEMBERSHIP_UPDATE', {});

// §12: MESSAGE_CREATE / MESSAGE_UPDATE carry the same object the REST answer does
const publishMessage = (t, m) => {
    const shaped = shapeMessage(m);
    emit(readersOf(channels.get(m.channelId)), t, shaped);
    return shaped;
};

// §12: presence goes to friends and collective-mates.
const presenceUpdate = (userId) => {
    const mates = collectivesOf(userId).flatMap(c => c.memberIds);
    emit([...friendIds(userId), ...mates].filter(id => id !== userId), 'PRESENCE_UPDATE', { user_id: userId, status: statusOf(userId) });
};

// ---------- seed (the users and tags docs/RUN.md lists) ----------

const seedUser = (username, roleTitle, currentActivity) => {
    const id = nextId();
    users.set(id, { id, username, avatarUrl: null, roleTitle, currentActivity, tag: id.padStart(2, '0').repeat(32) });
    return id;
};
let seedClock = Date.now() - 3 * 60 * 60 * 1000;   // seed messages are spread over the last three hours
const seedMessage = (room, senderId, message, extra = {}) => {
    seedClock += 12 * 60 * 1000;
    return createMessage(room.id, senderId, message, { createdAt: new Date(seedClock).toISOString(), ...extra }).id;
};

const sara = seedUser('Sara Benali', 'Frontend mentor', 'Reviewing PRs');
const omar = seedUser('Omar Tazi', 'Security lead', 'Writing CTF challenges');
const lina = seedUser('Lina Haddad', 'Full-stack student', 'Building the chat page');
const youssef = seedUser('Youssef Amrani', 'Backend student', 'Learning NestJS');
for (let n = 5; n <= 24; n++) seedUser(`Student ${String(n).padStart(2, '0')}`, 'Student', null);

const webGuild = createCollective('Web Dev Guild', sara, [sara, omar, lina]);
const webGeneral = createRoom(webGuild.id, 'general', 'Anything about the web track');
const reactHelp = createRoom(webGuild.id, 'react-help', 'Stuck on React? Ask here');
const securityLab = createCollective('Security Lab', omar, [omar, sara, youssef]);
const labGeneral = createRoom(securityLab.id, 'general', 'Security news and questions');
const ctfPrep = createRoom(securityLab.id, 'ctf-prep', 'Training for the next CTF');
addFriendship(sara, omar);
addFriendship(sara, lina);
const saraOmarDm = dmOf(sara, omar);

seedMessage(webGeneral, sara, 'Welcome to the **Web Dev Guild**! Say hi 👋');
const slidesQuestion = seedMessage(webGeneral, lina, 'Who has the slides from yesterday?');
seedMessage(webGeneral, omar, 'They are in the shared drive, folder week-3.', { replyToId: slidesQuestion });
seedMessage(reactHelp, lina, 'Why does my effect run twice in dev?');
seedMessage(reactHelp, sara, 'StrictMode mounts twice on purpose. Clean up your effect:\n```js\nuseEffect(() => {\n    const id = setInterval(tick, 1000);\n    return () => clearInterval(id);\n}, []);\n```');
seedMessage(reactHelp, lina, 'That fixed it, thanks!', { reactions: [{ emoji: '👍', userIds: [sara, omar] }] });
seedMessage(labGeneral, omar, 'Reminder: never commit secrets, rotate them if you do.');
seedMessage(labGeneral, youssef, 'Is there a checklist for the security review?');
seedMessage(ctfPrep, omar, 'Practice box is up, first flag is easy.');
seedMessage(ctfPrep, sara, 'On it after lunch.');
seedMessage(saraOmarDm, sara, 'Can you review my CORS change?');
const omarReply = seedMessage(saraOmarDm, omar, 'Sure, send me the PR.');
const omarReview = seedMessage(saraOmarDm, omar, 'Looks good, one comment on the origin list.');
lastRead.set(readKey(sara, saraOmarDm.id), omarReply);    // Sara has one unread message from Omar
lastRead.set(readKey(omar, saraOmarDm.id), omarReview);   // Omar has read everything

// ---------- REST routes (§1–§10) ----------
// Each handler gets { me, params, query, body, req } and returns the JSON to send.
// The status comes from the method (§0): POST answers 201, everything else 200.

const routes = [
    // §1
    ['GET', '/api/me', ({ me }) => publicUser(me)],

    // §2
    ['GET', '/api/collectives', ({ me }) => collectivesOf(me.id).map(shapeCollective)],
    ['POST', '/api/collectives', ({ me, body }) => {
        const collective = createCollective(checkText(body.name, LIMITS.collectiveName, 'A collective name'), me.id, [me.id]);
        createRoom(collective.id, 'general', null);
        membershipUpdate([me.id]);
        return shapeCollective(collective);
    }],
    ['DELETE', '/api/collectives/:id', ({ me, params }) => {
        const collective = collectives.get(params.id) ?? fail(404, 'This collective does not exist');
        if (collective.ownerId !== me.id) fail(403, 'Only the owner can delete this collective');
        deleteCollective(collective);
        membershipUpdate(collective.memberIds);
        return { ok: true };
    }],
    ['POST', '/api/collectives/:id/leave', ({ me, params }) => {
        const collective = memberCollective(me.id, params.id);
        if (collective.ownerId === me.id) fail(403, 'The owner cannot leave. Delete the collective instead.');
        collective.memberIds = collective.memberIds.filter(id => id !== me.id);
        membershipUpdate([me.id, ...collective.memberIds]);
        return { ok: true };
    }],

    // §3: rooms are only ever TEXT here, so there are no voice rooms to leave out
    ['GET', '/api/collectives/:id/rooms', ({ me, params }) => roomsOf(memberCollective(me.id, params.id).id).map(shapeRoom)],
    ['POST', '/api/collectives/:id/rooms', ({ me, params, body }) => {
        const collective = memberCollective(me.id, params.id);
        if (collective.ownerId !== me.id) fail(403, 'Only the owner can create rooms');
        if (body.type === 'VOICE') fail(400, 'Voice rooms are coming soon');
        if (body.type !== undefined && body.type !== 'TEXT') fail(400, 'A room type must be TEXT');
        const name = checkText(body.name, LIMITS.roomName, 'A room name').toLowerCase().replace(/\s+/g, '-');
        const topic = body.topic ?? '';
        if (typeof topic !== 'string' || topic.trim().length > LIMITS.topic) fail(400, `A topic must be at most ${LIMITS.topic} characters`);
        const room = createRoom(collective.id, name, topic.trim() || null);
        membershipUpdate(collective.memberIds);
        return shapeRoom(room);
    }],
    ['DELETE', '/api/rooms/:id', ({ me, params }) => {
        const room = readableRoom(me.id, params.id);
        const collective = collectives.get(room.collectiveId);
        if (collective.ownerId !== me.id) fail(403, 'Only the owner can delete rooms');
        deleteRoom(room.id);
        membershipUpdate(collective.memberIds);
        return { ok: true };
    }],

    // §4
    ['POST', '/api/collectives/:id/invites', ({ me, params }) => {
        const collective = memberCollective(me.id, params.id);
        if (collective.memberIds.length >= LIMITS.members) fail(409, `${collective.name} is full (${LIMITS.members}/${LIMITS.members})`);
        const code = randomBytes(6).toString('base64url');
        invites.set(code, collective.id);
        return { code };
    }],
    ['POST', '/api/invites/:code/join', ({ me, params }) => {
        const collective = collectives.get(invites.get(params.code)) ?? fail(404, 'This invite code is not valid');
        if (collective.memberIds.includes(me.id)) return shapeCollective(collective);   // already a member: change nothing
        // single-threaded, so the check and the insert below cannot interleave (his backend needs a transaction)
        if (collective.memberIds.length >= LIMITS.members) fail(409, `${collective.name} is full`);
        collective.memberIds.push(me.id);
        membershipUpdate(collective.memberIds);
        return shapeCollective(collective);
    }],

    // §5
    ['GET', '/api/rooms/:id/members', ({ me, params }) =>
        collectives.get(readableRoom(me.id, params.id).collectiveId).memberIds.map(withStatus)],

    // §6
    ['GET', '/api/rooms/:id/messages', ({ me, params, query }) => {
        const channel = readableChannel(me.id, params.id);
        const limit = Number(query.get('limit') ?? 50);
        const before = query.get('before');
        if (!Number.isInteger(limit) || limit < 1 || limit > 100) fail(400, 'limit must be between 1 and 100');
        if (before !== null && !/^\d+$/.test(before)) fail(400, 'before must be a message id');
        return page(channel.id, before, limit);
    }],
    ['POST', '/api/rooms/:id/messages', async ({ me, params, req }) => {
        const channel = readableChannel(me.id, params.id);
        if (!req.headers['content-type']?.startsWith('multipart/form-data')) fail(400, 'Send the message as multipart form data');
        const form = await readForm(req);
        const content = form.get('content') ?? '';
        const replyToId = form.get('replyToId') || null;
        const parts = form.getAll('files');
        if (typeof content !== 'string' || content.length > LIMITS.message) fail(400, `A message must be at most ${LIMITS.message} characters`);
        if (replyToId && messages.get(replyToId)?.channelId !== channel.id) fail(400, 'You can only reply to a message in this room');
        if (parts.length > LIMITS.files) fail(400, `You can attach at most ${LIMITS.files} files`);
        for (const part of parts) {
            if (typeof part === 'string') fail(400, 'files must be files');
            if (!FILE_TYPES[extension(part.name)]) fail(400, `${part.name}: this file type is not allowed`);
            if (part.size > LIMITS.fileSize) fail(400, `${part.name}: this file is larger than 10 MB`);
        }
        if (!content.trim() && !parts.length) fail(400, 'Empty message');
        const m = createMessage(channel.id, me.id, content, { replyToId });
        for (const part of parts) {
            const id = nextId();
            files.set(id, { id, messageId: m.id, name: part.name, size: part.size, type: FILE_TYPES[extension(part.name)], data: Buffer.from(await part.arrayBuffer()) });
        }
        return publishMessage('MESSAGE_CREATE', m);
    }],
    ['PATCH', '/api/messages/:id', ({ me, params, body }) => {
        const m = ownMessage(me.id, params.id, 'edit');
        const { content } = body;
        if (typeof content !== 'string' || !content.trim() || content.length > LIMITS.message) fail(400, `A message must be 1 to ${LIMITS.message} characters`);
        m.message = content;
        m.editedAt = now();
        return publishMessage('MESSAGE_UPDATE', m);
    }],
    ['DELETE', '/api/messages/:id', ({ me, params }) => {
        const m = ownMessage(me.id, params.id, 'delete');
        deleteMessage(m.id);
        emit(readersOf(channels.get(m.channelId)), 'MESSAGE_DELETE', { message_id: m.id, channel_id: m.channelId });
        return { ok: true };
    }],

    // §7: toggles MY reaction; an emoji nobody uses any more disappears
    ['POST', '/api/messages/:id/reactions', ({ me, params, body }) => {
        const m = readableMessage(me.id, params.id);
        const { emoji } = body;
        if (typeof emoji !== 'string' || !emoji || [...emoji].length > LIMITS.emoji) fail(400, `An emoji must be 1 to ${LIMITS.emoji} characters`);
        const reaction = m.reactions.find(r => r.emoji === emoji);
        if (!reaction) m.reactions.push({ emoji, userIds: [me.id] });
        else if (!reaction.userIds.includes(me.id)) reaction.userIds.push(me.id);
        else reaction.userIds = reaction.userIds.filter(id => id !== me.id);
        m.reactions = m.reactions.filter(r => r.userIds.length);
        return publishMessage('MESSAGE_UPDATE', m).reactions;
    }],

    // §8: bytes, not JSON, so the handler answers itself
    ['GET', '/api/files/:id', ({ me, params }) => {
        const file = files.get(params.id) ?? fail(404, 'This file does not exist');
        readableMessage(me.id, file.messageId);
        return (res) => {
            // a header must be ASCII: the plain name gets `_` for other characters, filename* carries the real one
            const ascii = file.name.replace(/[^\x20-\x7e]|["\\]/g, '_');
            res.writeHead(200, {
                'Content-Type': file.type,
                'Content-Length': file.size,
                'Content-Disposition': `inline; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(file.name)}`,
            });
            res.end(file.data);
        };
    }],

    // §9: Contacts = friends, the most recent conversation first
    ['GET', '/api/dms', ({ me }) => friendIds(me.id).map(id => {
        const channelId = dmOf(me.id, id).id;
        const all = messagesIn(channelId);
        const last = all.at(-1);
        const readUpTo = Number(lastRead.get(readKey(me.id, channelId)) ?? 0);
        return {
            ...withStatus(id), channelId,
            lastMessage: last?.message ?? null, lastMessageAt: last?.createdAt ?? null,
            unreadCount: all.filter(m => m.senderId === id && Number(m.id) > readUpTo).length,
        };
    }).sort((a, b) => (b.lastMessageAt ?? '').localeCompare(a.lastMessageAt ?? ''))],
    ['GET', '/api/dms/:partnerId', ({ me, params }) => {
        const dm = friendDm(me.id, params.partnerId);
        return { channelId: dm.id, ...page(dm.id, null, 50) };
    }],
    ['PATCH', '/api/dms/:partnerId/read', ({ me, params }) => {
        const dm = friendDm(me.id, params.partnerId);
        lastRead.set(readKey(me.id, dm.id), messagesIn(dm.id).at(-1)?.id ?? '0');
        return { ok: true };
    }],

    // §10: instant and both ways
    ['POST', '/api/friends/:userId', ({ me, params }) => {
        const friend = otherUser(me.id, params.userId, 'You cannot add yourself as a friend');
        addFriendship(me.id, friend.id);
        membershipUpdate([me.id, friend.id]);
        return { ok: true };
    }],
    ['DELETE', '/api/friends/:userId', ({ me, params }) => {
        const friend = otherUser(me.id, params.userId, 'You cannot remove yourself as a friend');
        friendships.delete(pairKey(me.id, friend.id));   // the DM channel and its messages stay (§10)
        membershipUpdate([me.id, friend.id]);
        return { ok: true };
    }],
].map(([method, path, handler]) => ({
    // '/api/rooms/:id' -> a regex with a named group `id`
    method, handler, regex: new RegExp(`^${path.replace(/:(\w+)/g, '(?<$1>[^/]+)')}$`),
}));

// ---------- HTTP server ----------

const findRoute = (method, pathname) => {
    for (const route of routes) {
        const match = route.method === method && pathname.match(route.regex);
        if (match) return { handler: route.handler, params: decodeParams(match.groups ?? {}) };
    }
    fail(404, `Cannot ${method} ${pathname}`);
};

// a broken %-escape in the path is an id that cannot exist
const decodeParams = (params) => Object.fromEntries(Object.entries(params).map(([k, v]) => {
    try { return [k, decodeURIComponent(v)]; } catch { return [k, '']; }
}));

// §0: JSON in; anything else (the multipart send route) is left for the handler to read
const readJson = async (req) => {
    if (!req.headers['content-type']?.startsWith('application/json')) return {};
    const body = await text(req);
    try { return body ? JSON.parse(body) ?? {} : {}; }
    catch { fail(400, 'The body is not valid JSON'); }
};

const sendJson = (res, status, body) => {
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(body));
};

const handle = async (req, res) => {
    // §0: CORS for the page's origin only
    if (LOCAL_ORIGIN.test(req.headers.origin ?? '')) {
        res.setHeader('Access-Control-Allow-Origin', req.headers.origin);
        res.setHeader('Vary', 'Origin');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'x-user-tag, content-type');
        res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition');
    }
    if (req.method === 'OPTIONS') return res.writeHead(204).end();

    const url = new URL(req.url, 'http://fake');
    try {
        const { handler, params } = findRoute(req.method, url.pathname);
        // §0: the tag is checked before anything else
        const me = userByTag(req.headers['x-user-tag']) ?? fail(401, 'Missing or unknown user tag');
        const body = req.method === 'POST' || req.method === 'PATCH' ? await readJson(req) : {};
        const result = await handler({ me, params, query: url.searchParams, body, req });
        if (typeof result === 'function') return result(res);
        sendJson(res, req.method === 'POST' ? 201 : 200, result);
    } catch (e) {
        if (!(e instanceof HttpError)) console.error(e);
        const { statusCode, message } = e instanceof HttpError ? e : { statusCode: 500, message: 'Internal server error' };
        sendJson(res, statusCode, { statusCode, message });
    }
};

http.createServer(handle).listen(API_PORT);

// ---------- gateway (§11, §12) ----------
// `ws` keeps the open sockets in `gateway.clients`; each identified one carries its `userId`.

const gateway = new WebSocketServer({ port: GATEWAY_PORT, path: '/gateway' });

gateway.on('connection', (ws) => {
    let me = null;
    ws.send(JSON.stringify({ op: 10, d: { heartbeat_interval: 41250 } }));   // HELLO

    const identify = (d) => {
        me = userByTag(d.user_tag_id);
        if (!me) return ws.close(4004, 'Authentication failed');
        ws.userId = me.id;
        presence.set(me.id, 'online');   // §11: connecting sets online
        ws.send(JSON.stringify({ op: 0, t: 'READY', d: {
            session_id: randomUUID(),
            user: { id: me.id, username: me.username },
            guild_ids: collectivesOf(me.id).map(c => c.id),
            channel_ids: [...channels.values()].filter(c => readersOf(c).includes(me.id)).map(c => c.id),
            friends_online: friendIds(me.id).filter(id => presence.has(id)),
        } }));
        presenceUpdate(me.id);
    };

    ws.on('message', (raw) => {
        let msg;
        try { msg = JSON.parse(raw); } catch { return; }
        const { op, d = {} } = msg ?? {};
        if (op === 1) return ws.send(JSON.stringify({ op: 12 }));   // heartbeat -> ack
        if (op === 2 && !me) return identify(d ?? {});
        if (!me) return;   // everything below needs an identified socket
        if (op === 3 && ['online', 'idle', 'dnd'].includes(d?.status)) {
            presence.set(me.id, d.status);
            presenceUpdate(me.id);
        }
        if (op === 8) {
            const channel = channels.get(String(d?.channel_id));
            const readers = readersOf(channel);
            if (readers.includes(me.id)) emit(readers.filter(id => id !== me.id), 'TYPING_START',
                { channel_id: channel.id, user_id: me.id, username: me.username, timestamp: now() });
        }
        // op 11 (delivery ack) is accepted and ignored: only PATCH /api/dms/:id/read clears DM unread (§11)
    });

    // §11: offline only when the user's last socket closes (`ws` has already removed this one from clients)
    ws.on('close', () => {
        if (!me || [...gateway.clients].some(c => c.userId === me.id)) return;
        presence.delete(me.id);
        presenceUpdate(me.id);
    });
});

// ---------- start ----------

const seedTags = [...users.values()].map(u => u.tag);
console.log(`Fake chat backend: REST http://localhost:${API_PORT}/api, gateway ws://localhost:${GATEWAY_PORT}/gateway`);
for (const u of [...users.values()].slice(0, 4)) console.log(`  ${u.username.padEnd(15)} id ${u.id}  tag ${u.tag}`);
console.log('\nCopy-paste for the tests:');
console.log(`TEST_TAG_A=${seedTags[0]} TEST_TAG_B=${seedTags[1]} TEST_TAG_C=${seedTags[2]} TEST_TAG_D=${seedTags[3]}`);
console.log(`TEST_CAP_TAGS=${seedTags.slice(4).join(',')}`);
