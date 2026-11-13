import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { NO_ID, TAGS, api, befriend, cleanUp, isIso, makeCollective, me, sendMessage, unfriend } from './helpers';

const MESSAGE_KEYS = ['id', 'channelId', 'senderId', 'senderName', 'avatarUrl', 'message', 'createdAt', 'editedAt', 'attachments', 'replyTo', 'reactions'];

const list = (tag: string, channelId: string, query = '') => api(tag, 'GET', `/api/rooms/${channelId}/messages${query}`);

// The live MESSAGE_CREATE / UPDATE / DELETE events are §12's: tests/contract/12-events.test.ts.
describe('§6 Messages — BACKEND-CONTRACT.md', () => {
    // One collective for the file: A owns it, B is a member, C and D are not.
    let a: any, b: any, d: any, world: any;

    beforeAll(async () => {
        [a, b, d] = await Promise.all([me(TAGS.A), me(TAGS.B), me(TAGS.D)]);
        world = await makeCollective(TAGS.A, '06', [TAGS.B]);
    });

    // The seed has C and D not friends: put that back even if the DM test failed halfway.
    afterAll(async () => {
        await cleanUp();
        if (d) await unfriend(TAGS.C, d.id);
    });

    it('POST /api/rooms/:id/messages answers 201 with the full Message: { id, channelId, senderId, senderName, avatarUrl, message, createdAt, editedAt, attachments, replyTo, reactions }', async () => {
        const res = await sendMessage(TAGS.A, world.room.id, 'hello **there**');
        expect(res.status).toBe(201);
        expect(Object.keys(res.body)).toEqual(expect.arrayContaining(MESSAGE_KEYS));
        expect(typeof res.body.id).toBe('string');
        expect(isIso(res.body.createdAt)).toBe(true);
        expect(res.body).toMatchObject({
            channelId: world.room.id, senderId: a.id, senderName: a.username, avatarUrl: a.avatarUrl,
            message: 'hello **there**', editedAt: null, attachments: [], replyTo: null, reactions: [],
        });
    });

    it('a multipart send with files only (content "") answers 201 with attachments { id, name, size, type, url }, url a path under /api/files/', async () => {
        const res = await sendMessage(TAGS.A, world.room.id, '', { files: [{ name: 'notes.txt', type: 'text/plain', data: 'twelve bytes' }] });
        expect(res.status).toBe(201);
        expect(res.body.message).toBe('');
        expect(res.body.attachments).toHaveLength(1);
        const [file] = res.body.attachments;
        expect(file).toMatchObject({ name: 'notes.txt', size: 12, type: 'text/plain' });
        expect(typeof file.id).toBe('string');
        expect(file.url.startsWith('/api/files/')).toBe(true);
    });

    it('a send with no text and no files answers 400 "Empty message"', async () => {
        const res = await sendMessage(TAGS.A, world.room.id, '');
        expect(res.status).toBe(400);
        expect(res.body.message).toBe('Empty message');
    });

    it('replyToId of a message in the same channel gives replyTo { id, senderName, message }', async () => {
        const original = (await sendMessage(TAGS.B, world.room.id, 'who has the slides?')).body;
        const res = await sendMessage(TAGS.A, world.room.id, 'I do', { replyToId: original.id });
        expect(res.status).toBe(201);
        expect(res.body.replyTo).toMatchObject({ id: original.id, senderName: b.username, message: 'who has the slides?' });
    });

    it('replyToId of a message from another channel answers 400', async () => {
        const other = await makeCollective(TAGS.A, '06');
        const elsewhere = (await sendMessage(TAGS.A, other.room.id, 'in another room')).body;
        expect((await sendMessage(TAGS.A, world.room.id, 'cross reply', { replyToId: elsewhere.id })).status).toBe(400);
    });

    it('replyTo becomes null once the original message is deleted', async () => {
        const original = (await sendMessage(TAGS.A, world.room.id, 'soon gone')).body;
        const reply = (await sendMessage(TAGS.B, world.room.id, 'replying', { replyToId: original.id })).body;
        expect((await api(TAGS.A, 'DELETE', `/api/messages/${original.id}`)).status).toBe(200);
        const items = (await list(TAGS.A, world.room.id)).body.items;
        expect(items.find((m: any) => m.id === reply.id).replyTo).toBeNull();
    });

    it('a non-member gets 403 on GET and on POST messages', async () => {
        expect((await list(TAGS.C, world.room.id)).status).toBe(403);
        expect((await sendMessage(TAGS.C, world.room.id, 'let me in')).status).toBe(403);
    });

    it('an unknown channel id answers 403, not 404 (ids cannot be probed)', async () => {
        expect((await list(TAGS.A, NO_ID)).status).toBe(403);
        expect((await sendMessage(TAGS.A, NO_ID, 'anyone?')).status).toBe(403);
    });

    it('GET messages answers 200 { items, hasMore }, oldest first, paged with ?limit and ?before', async () => {
        const fresh = await makeCollective(TAGS.A, '06');
        // One after the other: the order sent is the order the test checks.
        const sent: any[] = [];
        for (const n of [1, 2, 3, 4, 5]) sent.push((await sendMessage(TAGS.A, fresh.room.id, `page ${n}`)).body);
        const ids = sent.map(m => m.id);

        const last = await list(TAGS.A, fresh.room.id, '?limit=2');
        expect(last.status).toBe(200);
        expect(last.body.items.map((m: any) => m.id)).toEqual([ids[3], ids[4]]);
        expect(last.body.hasMore).toBe(true);

        const before = await list(TAGS.A, fresh.room.id, `?limit=2&before=${ids[3]}`);
        expect(before.body.items.map((m: any) => m.id)).toEqual([ids[1], ids[2]]);
        expect(before.body.hasMore).toBe(true);

        const first = await list(TAGS.A, fresh.room.id, `?limit=2&before=${ids[1]}`);
        expect(first.body.items.map((m: any) => m.id)).toEqual([ids[0]]);
        expect(first.body.hasMore).toBe(false);
    });

    it('a DM channel (§9) works while friends; after unfriending (§10) send answers 403 "You must be friends to use direct messages" and GET 403', async () => {
        expect((await befriend(TAGS.C, d.id)).status).toBe(201);
        const opened = await api(TAGS.C, 'GET', `/api/dms/${d.id}`);
        expect(opened.status).toBe(200);
        const { channelId } = opened.body;
        expect((await sendMessage(TAGS.C, channelId, 'hi D')).status).toBe(201);
        // A DM is readable only by its two people.
        expect((await list(TAGS.A, channelId)).status).toBe(403);

        expect((await unfriend(TAGS.C, d.id)).status).toBe(200);
        const refused = await sendMessage(TAGS.C, channelId, 'still there?');
        expect(refused.status).toBe(403);
        expect(refused.body.message).toBe('You must be friends to use direct messages');
        expect((await list(TAGS.C, channelId)).status).toBe(403);
    });

    it('PATCH /api/messages/:id { content } answers 200 with the full Message, the new text and editedAt an ISO date', async () => {
        const original = (await sendMessage(TAGS.A, world.room.id, 'typo hree')).body;
        const res = await api(TAGS.A, 'PATCH', `/api/messages/${original.id}`, { content: 'typo here' });
        expect(res.status).toBe(200);
        expect(Object.keys(res.body)).toEqual(expect.arrayContaining(MESSAGE_KEYS));
        expect(res.body).toMatchObject({ id: original.id, channelId: world.room.id, senderId: a.id, message: 'typo here' });
        expect(isIso(res.body.editedAt)).toBe(true);
    });

    it('PATCH someone else\'s message answers 403 "You can only edit your own messages"', async () => {
        const theirs = (await sendMessage(TAGS.B, world.room.id, 'mine, not yours')).body;
        const res = await api(TAGS.A, 'PATCH', `/api/messages/${theirs.id}`, { content: 'hijacked' });
        expect(res.status).toBe(403);
        expect(res.body.message).toBe('You can only edit your own messages');
    });

    it('PATCH an unknown message answers 404', async () => {
        expect((await api(TAGS.A, 'PATCH', `/api/messages/${NO_ID}`, { content: 'nobody' })).status).toBe(404);
    });

    it('PATCH with empty content or 4001 characters answers 400', async () => {
        const original = (await sendMessage(TAGS.A, world.room.id, 'edit me')).body;
        expect((await api(TAGS.A, 'PATCH', `/api/messages/${original.id}`, { content: '' })).status).toBe(400);
        expect((await api(TAGS.A, 'PATCH', `/api/messages/${original.id}`, { content: 'a'.repeat(4001) })).status).toBe(400);
    });

    it('DELETE /api/messages/:id answers 200 { ok: true } and the message is gone from GET', async () => {
        const doomed = (await sendMessage(TAGS.A, world.room.id, 'delete me')).body;
        const res = await api(TAGS.A, 'DELETE', `/api/messages/${doomed.id}`);
        expect(res.status).toBe(200);
        expect(res.body).toMatchObject({ ok: true });
        const items = (await list(TAGS.A, world.room.id)).body.items;
        expect(items.some((m: any) => m.id === doomed.id)).toBe(false);
    });

    it('DELETE someone else\'s message answers 403; an unknown one 404', async () => {
        const theirs = (await sendMessage(TAGS.B, world.room.id, 'keep me')).body;
        expect((await api(TAGS.A, 'DELETE', `/api/messages/${theirs.id}`)).status).toBe(403);
        expect((await api(TAGS.A, 'DELETE', `/api/messages/${NO_ID}`)).status).toBe(404);
    });
});
