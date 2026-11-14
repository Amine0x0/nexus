import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
    NO_ID, STATUSES, TAGS, USER_KEYS, api, befriend, capTag, cleanUp, closeSockets, connect, makeCollective, me, nullOrString,
} from './helpers';

// A cap user: nobody else opens sockets for them, so their status is ours to steer.
const SUBJECT = capTag(0);

const roster = (tag: string, roomId: string) => api(tag, 'GET', `/api/rooms/${roomId}/members`);

// Presence is written by the gateway, so the roster may lag a moment behind the socket: re-read for up to 2 s.
const settle = async (read: () => Promise<unknown>, want: unknown, ms = 2000) => {
    const deadline = Date.now() + ms;
    let seen = await read();
    while (seen !== want && Date.now() < deadline) {
        await new Promise(r => setTimeout(r, 100));
        seen = await read();
    }
    return seen;
};

describe('§5 Members (the roster) — BACKEND-CONTRACT.md', () => {
    let a: any, b: any, c: any, subject: any;
    beforeAll(async () => {
        [a, b, c, subject] = await Promise.all([me(TAGS.A), me(TAGS.B), me(TAGS.C), SUBJECT ? me(SUBJECT) : null]);
    });
    afterEach(closeSockets);
    afterAll(cleanUp);

    it('GET /api/rooms/:id/members answers 200 with every member of the collective, each a User + { status }', async () => {
        const { room } = await makeCollective(TAGS.A, '05', [TAGS.B, TAGS.C]);
        const res = await roster(TAGS.A, room.id);
        expect(res.status).toBe(200);
        expect(res.body.map((m: any) => m.id).sort()).toEqual([a.id, b.id, c.id].sort());
        for (const m of res.body) {
            expect(Object.keys(m)).toEqual(expect.arrayContaining([...USER_KEYS, 'status']));
            expect(STATUSES).toContain(m.status);
            for (const k of ['avatarUrl', 'roleTitle', 'currentActivity']) expect(nullOrString(m[k])).toBe(true);
        }
    });

    it('GET /api/rooms/:id/members answers 403 for a DM channel', async () => {
        expect((await befriend(TAGS.A, b.id)).status).toBe(201);   // A–B stay friends afterwards (other files rely on it)
        const dm = await api(TAGS.A, 'GET', `/api/dms/${b.id}`);
        expect(dm.status).toBe(200);
        expect((await roster(TAGS.A, dm.body.channelId)).status).toBe(403);
    });

    it('GET /api/rooms/:id/members answers 403 for an unknown room', async () => {
        expect((await roster(TAGS.A, NO_ID)).status).toBe(403);
    });

    it('GET /api/rooms/:id/members answers 403 for someone who is not a member', async () => {
        const { room } = await makeCollective(TAGS.A, '05');
        expect((await roster(TAGS.D, room.id)).status).toBe(403);
    });

    it.skipIf(!SUBJECT)('status comes from the gateway: offline with no socket, online after READY, idle after op 3, offline again after the socket closes', async () => {
        const { room } = await makeCollective(TAGS.A, '05', [SUBJECT]);
        const statusOf = async () => (await roster(TAGS.A, room.id)).body.find((m: any) => m.id === subject.id)?.status;
        expect(await settle(statusOf, 'offline')).toBe('offline');
        const s = await connect(SUBJECT);
        expect(await settle(statusOf, 'online')).toBe('online');
        s.send({ op: 3, d: { status: 'idle' } });
        expect(await settle(statusOf, 'idle')).toBe('idle');
        s.close();
        await s.closed;
        expect(await settle(statusOf, 'offline')).toBe('offline');
    });
});
