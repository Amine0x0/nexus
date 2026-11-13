import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { TAGS, befriend, capTag, cleanUp, closeSockets, connect, contacts, dmChannel, makeCollective, me, open, sendMessage } from './helpers';

const xTag = capTag(19);   // X: a stranger who only shares a collective with A

describe('§11 Gateway connection — BACKEND-CONTRACT.md', () => {
    let A: any, B: any, X: any;

    beforeAll(async () => {
        [A, B, X] = await Promise.all([me(TAGS.A), me(TAGS.B), xTag ? me(xTag) : null]);
    });

    afterEach(closeSockets);
    afterAll(cleanUp);

    it('on connect the server first sends HELLO { op: 10, d: { heartbeat_interval } } with a positive number', async () => {
        const first = await open(TAGS.A).frame(() => true);
        expect(first.op).toBe(10);
        expect(typeof first.d.heartbeat_interval).toBe('number');
        expect(first.d.heartbeat_interval).toBeGreaterThan(0);
    });

    it('a good tag gets READY { op: 0, t: "READY", d: { session_id, user: { id, username }, guild_ids, channel_ids, friends_online } }, user = GET /api/me', async () => {
        const { ready } = await connect(TAGS.A);
        expect(typeof ready.session_id).toBe('string');
        expect(ready.user).toMatchObject({ id: A.id, username: A.username });
        for (const k of ['guild_ids', 'channel_ids', 'friends_online']) {
            expect(Array.isArray(ready[k])).toBe(true);
            for (const id of ready[k]) expect(typeof id).toBe('string');   // ids are strings (§0)
        }
    });

    it('READY on a new connection lists a collective just created in guild_ids and its general room in channel_ids', async () => {
        const { collective, room } = await makeCollective(TAGS.A, '11');
        const { ready } = await connect(TAGS.A);
        expect(ready.guild_ids).toContain(collective.id);
        expect(ready.channel_ids).toContain(room.id);
    });

    it('a bad tag is closed with code 4004', async () => {
        expect(await open('x'.repeat(64)).closed).toBe(4004);
    });

    it('heartbeat: { op: 1 } is answered with { op: 12 }', async () => {
        const s = await connect(TAGS.A);
        s.send({ op: 1 });
        await s.frame(f => f.op === 12);
    });

    it.skipIf(!xTag)('presence: connecting sets online, op 3 sets idle / dnd / online, closing the only socket sets offline — seen by a collective-mate', async () => {
        await makeCollective(TAGS.A, '11', [xTag]);
        const a = await connect(TAGS.A);   // the watcher connects first, so it sees X come online
        const presenceOfX = (status: string) => a.next('PRESENCE_UPDATE', d => d.user_id === X.id && d.status === status);

        const x = await connect(xTag);
        await presenceOfX('online');
        for (const status of ['idle', 'dnd', 'online']) {
            x.send({ op: 3, d: { status } });
            await presenceOfX(status);
        }
        x.close();
        await presenceOfX('offline');
    });

    it('read ack { op: 11, d: { channel_id, last_message_id } } is accepted: no error frame, the socket stays open and keeps answering heartbeats', async () => {
        await befriend(TAGS.A, B.id);
        const channelId = await dmChannel(TAGS.A, B.id);
        const sent = await sendMessage(TAGS.B, channelId, 'ack me');
        expect(sent.status).toBe(201);

        const a = await connect(TAGS.A);
        a.send({ op: 11, d: { channel_id: channelId, last_message_id: sent.body.id } });
        expect(await a.quiet(f => f.op !== 0 && f.op !== 12, 700)).toBe(true);   // events and heartbeat acks may come, nothing else
        a.send({ op: 1 });
        await a.frame(f => f.op === 12);
        expect(a.ws.readyState).toBe(a.ws.OPEN);
    });

    it('the op 11 ack only says "received": it never changes the unread count (only PATCH /api/dms/:partnerId/read does)', async () => {
        await befriend(TAGS.A, B.id);
        const channelId = await dmChannel(TAGS.A, B.id);
        const sent = await sendMessage(TAGS.B, channelId, 'still unread');
        const unread = async () => (await contacts(TAGS.A)).find((c: any) => c.id === B.id).unreadCount;
        const before = await unread();
        expect(before).toBeGreaterThan(0);

        const a = await connect(TAGS.A);
        a.send({ op: 11, d: { channel_id: channelId, last_message_id: sent.body.id } });
        a.send({ op: 1 });
        await a.frame(f => f.op === 12);   // the server has read the ack by now
        expect(await unread()).toBe(before);
    });
});
