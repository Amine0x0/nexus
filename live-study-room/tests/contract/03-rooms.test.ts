import { afterAll, afterEach, describe, expect, it } from 'vitest';
import { NO_ID, TAGS, addRoom, api, cleanUp, closeSockets, live, makeCollective, sendMessage } from './helpers';

const ROOM_KEYS = ['id', 'collectiveId', 'name', 'topic', 'type'];

// Hidden VOICE rooms (left out of GET rooms) cannot be made through the contract, so that rule is not testable from outside.

describe('§3 Rooms — BACKEND-CONTRACT.md', () => {
    afterEach(closeSockets);
    afterAll(cleanUp);

    it('GET /api/collectives/:id/rooms answers 200 with the rooms in creation order, each { id, collectiveId, name, topic, type: "TEXT" }', async () => {
        const { collective } = await makeCollective(TAGS.A, '03');
        // made one after the other: the order is what this test proves
        await addRoom(TAGS.A, collective.id, { name: 'second' });
        await addRoom(TAGS.A, collective.id, { name: 'third' });
        const res = await api(TAGS.A, 'GET', `/api/collectives/${collective.id}/rooms`);
        expect(res.status).toBe(200);
        expect(res.body.map((r: any) => r.name)).toEqual(['general', 'second', 'third']);
        for (const r of res.body) {
            expect(Object.keys(r)).toEqual(expect.arrayContaining(ROOM_KEYS));
            expect(r.collectiveId).toBe(collective.id);
            expect(r.type).toBe('TEXT');
        }
    });

    it('GET /api/collectives/:id/rooms answers 404 for an unknown collective', async () => {
        expect((await api(TAGS.A, 'GET', `/api/collectives/${NO_ID}/rooms`)).status).toBe(404);
    });

    it('GET /api/collectives/:id/rooms answers 403 for someone who is not a member', async () => {
        const { collective } = await makeCollective(TAGS.A, '03');
        expect((await api(TAGS.D, 'GET', `/api/collectives/${collective.id}/rooms`)).status).toBe(403);
    });

    it('POST /api/collectives/:id/rooms by a member who is not the owner answers 403 "Only the owner can create rooms"', async () => {
        const { collective } = await makeCollective(TAGS.A, '03', [TAGS.B]);
        const res = await addRoom(TAGS.B, collective.id, { name: 'nope' });
        expect(res.status).toBe(403);
        expect(res.body.message).toBe('Only the owner can create rooms');
    });

    it('POST /api/collectives/:id/rooms by the owner answers 201 with the full Room', async () => {
        const { collective } = await makeCollective(TAGS.A, '03');
        const res = await addRoom(TAGS.A, collective.id, { name: 'notes', topic: 'Shared notes' });
        expect(res.status).toBe(201);
        expect(Object.keys(res.body)).toEqual(expect.arrayContaining(ROOM_KEYS));
        expect(typeof res.body.id).toBe('string');
        expect(res.body).toMatchObject({ collectiveId: collective.id, name: 'notes', topic: 'Shared notes', type: 'TEXT' });
    });

    it('a room name is trimmed, lowercased and its spaces become "-" ("  My Room  " is stored as "my-room")', async () => {
        const { collective } = await makeCollective(TAGS.A, '03');
        const res = await addRoom(TAGS.A, collective.id, { name: '  My Room  ' });
        expect(res.status).toBe(201);
        expect(res.body.name).toBe('my-room');
    });

    it('POST /api/collectives/:id/rooms answers 400 for an empty name or a name of only spaces', async () => {
        const { collective } = await makeCollective(TAGS.A, '03');
        const [empty, spaces] = await Promise.all([
            addRoom(TAGS.A, collective.id, { name: '' }),
            addRoom(TAGS.A, collective.id, { name: '    ' }),
        ]);
        expect(empty.status).toBe(400);
        expect(spaces.status).toBe(400);
    });

    it('POST /api/collectives/:id/rooms answers 400 for a 33-character name and accepts 32 (201)', async () => {
        const { collective } = await makeCollective(TAGS.A, '03');
        const [tooLong, ok] = await Promise.all([
            addRoom(TAGS.A, collective.id, { name: 'a'.repeat(33) }),
            addRoom(TAGS.A, collective.id, { name: 'a'.repeat(32) }),
        ]);
        expect(tooLong.status).toBe(400);
        expect(ok.status).toBe(201);
        expect(ok.body.name).toBe('a'.repeat(32));
    });

    it('POST /api/collectives/:id/rooms answers 400 for a 121-character topic and accepts 120 (201)', async () => {
        const { collective } = await makeCollective(TAGS.A, '03');
        const [tooLong, ok] = await Promise.all([
            addRoom(TAGS.A, collective.id, { name: 'long', topic: 't'.repeat(121) }),
            addRoom(TAGS.A, collective.id, { name: 'long', topic: 't'.repeat(120) }),
        ]);
        expect(tooLong.status).toBe(400);
        expect(ok.status).toBe(201);
        expect(ok.body.topic).toBe('t'.repeat(120));
    });

    it('POST /api/collectives/:id/rooms with type "VOICE" answers 400 "Voice rooms are coming soon"', async () => {
        const { collective } = await makeCollective(TAGS.A, '03');
        const res = await addRoom(TAGS.A, collective.id, { name: 'talk', type: 'VOICE' });
        expect(res.status).toBe(400);
        expect(res.body.message).toBe('Voice rooms are coming soon');
    });

    it('DELETE /api/rooms/:id by a member who is not the owner answers 403', async () => {
        const { room } = await makeCollective(TAGS.A, '03', [TAGS.B]);
        expect((await api(TAGS.B, 'DELETE', `/api/rooms/${room.id}`)).status).toBe(403);
    });

    it('DELETE /api/rooms/:id answers 403 for an unknown room', async () => {
        expect((await api(TAGS.A, 'DELETE', `/api/rooms/${NO_ID}`)).status).toBe(403);
    });

    it('DELETE /api/rooms/:id by the owner answers 200 { ok: true }; the room and its messages are gone (403 afterwards)', async () => {
        const { collective } = await makeCollective(TAGS.A, '03');
        const room = (await addRoom(TAGS.A, collective.id, { name: 'doomed' })).body;
        expect((await sendMessage(TAGS.A, room.id, 'soon gone')).status).toBe(201);
        const res = await api(TAGS.A, 'DELETE', `/api/rooms/${room.id}`);
        expect(res.status).toBe(200);
        expect(res.body).toEqual({ ok: true });
        const [messages, rooms] = await Promise.all([
            api(TAGS.A, 'GET', `/api/rooms/${room.id}/messages`),
            api(TAGS.A, 'GET', `/api/collectives/${collective.id}/rooms`),
        ]);
        expect(messages.status).toBe(403);
        expect(rooms.body.map((r: any) => r.id)).not.toContain(room.id);
    });

    it('creating a room publishes MEMBERSHIP_UPDATE to every member (§12)', async () => {
        const { collective } = await makeCollective(TAGS.A, '03', [TAGS.B]);
        const [sa, sb] = await Promise.all([live(TAGS.A), live(TAGS.B)]);
        expect((await addRoom(TAGS.A, collective.id, { name: 'fresh' })).status).toBe(201);
        await sa.next('MEMBERSHIP_UPDATE');
        await sb.next('MEMBERSHIP_UPDATE');
    });

    it('deleting a room publishes MEMBERSHIP_UPDATE to every member (§12)', async () => {
        const { collective } = await makeCollective(TAGS.A, '03', [TAGS.B]);
        const room = (await addRoom(TAGS.A, collective.id, { name: 'brief' })).body;
        const [sa, sb] = await Promise.all([live(TAGS.A), live(TAGS.B)]);
        expect((await api(TAGS.A, 'DELETE', `/api/rooms/${room.id}`)).status).toBe(200);
        await sa.next('MEMBERSHIP_UPDATE');
        await sb.next('MEMBERSHIP_UPDATE');
    });

    it('a member whose socket was open before a room existed gets MESSAGE_CREATE in that new room, without reconnecting (§12 session reload)', async () => {
        const { collective } = await makeCollective(TAGS.A, '03', [TAGS.B]);
        const sb = await live(TAGS.B);
        const room = (await addRoom(TAGS.A, collective.id, { name: 'late' })).body;
        await sb.next('MEMBERSHIP_UPDATE');   // the gateway reloads the session before sending this
        const sent = await sendMessage(TAGS.A, room.id, 'in the new room');
        expect(sent.status).toBe(201);
        const d = await sb.next('MESSAGE_CREATE', m => m.channelId === room.id);
        expect(d.id).toBe(sent.body.id);
    });
});
