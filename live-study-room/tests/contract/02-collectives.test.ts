import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
    COLLECTIVE_KEYS, NO_ID, TAGS, api, cleanUp, closeSockets, collectives, createCollective, dropCollective, live,
    makeCollective, me, memberCount, nullOrString, unique,
} from './helpers';

const ids = async (tag: string) => (await collectives(tag)).map((c: any) => c.id);

describe('§2 Collectives — BACKEND-CONTRACT.md', () => {
    let a: any;
    beforeAll(async () => { a = await me(TAGS.A); });
    afterEach(closeSockets);
    afterAll(cleanUp);

    it('GET /api/collectives answers 200 with an array, oldest first, each { id, name, iconUrl, ownerId, memberCount, maxMembers: 20 }', async () => {
        // made one after the other: the order is what this test proves
        const first = (await createCollective(TAGS.A, unique('02'))).body;
        const second = (await createCollective(TAGS.A, unique('02'))).body;
        const res = await api(TAGS.A, 'GET', '/api/collectives');
        expect(res.status).toBe(200);
        expect(Array.isArray(res.body)).toBe(true);
        const list = res.body.map((c: any) => c.id);
        expect(list.indexOf(first.id)).toBeGreaterThanOrEqual(0);
        expect(list.indexOf(first.id)).toBeLessThan(list.indexOf(second.id));
        for (const c of res.body) {
            expect(Object.keys(c)).toEqual(expect.arrayContaining(COLLECTIVE_KEYS));
            expect(c.maxMembers).toBe(20);
        }
    });

    it('POST /api/collectives answers 201 with the full Collective: name trimmed, I am the owner, 1 member, maxMembers 20', async () => {
        const name = unique('02');
        const res = await createCollective(TAGS.A, `   ${name}   `);
        expect(res.status).toBe(201);
        expect(Object.keys(res.body)).toEqual(expect.arrayContaining(COLLECTIVE_KEYS));
        expect(typeof res.body.id).toBe('string');
        expect(res.body.name).toBe(name);
        expect(res.body.ownerId).toBe(a.id);
        expect(res.body.memberCount).toBe(1);
        expect(res.body.maxMembers).toBe(20);
        expect(nullOrString(res.body.iconUrl)).toBe(true);
    });

    it('a new collective has exactly one room, named general', async () => {
        const { body } = await createCollective(TAGS.A, unique('02'));
        const rooms = await api(TAGS.A, 'GET', `/api/collectives/${body.id}/rooms`);
        expect(rooms.status).toBe(200);
        expect(rooms.body.map((r: any) => r.name)).toEqual(['general']);
    });

    it('POST /api/collectives answers 400 for an empty name', async () => {
        const res = await createCollective(TAGS.A, '');
        expect(res.status).toBe(400);
        expect(res.body.statusCode).toBe(400);
    });

    it('POST /api/collectives answers 400 for a name of only spaces', async () => {
        expect((await createCollective(TAGS.A, '     ')).status).toBe(400);
    });

    it('POST /api/collectives answers 400 for a 51-character name', async () => {
        expect((await createCollective(TAGS.A, unique('02').padEnd(51, 'x'))).status).toBe(400);
    });

    it('POST /api/collectives accepts a 50-character name (201)', async () => {
        const name = unique('02').padEnd(50, 'x');
        const res = await createCollective(TAGS.A, name);
        expect(res.status).toBe(201);
        expect(res.body.name).toBe(name);
    });

    it('POST /api/collectives publishes MEMBERSHIP_UPDATE to the creator (§12)', async () => {
        const sa = await live(TAGS.A);
        await createCollective(TAGS.A, unique('02'));
        await sa.next('MEMBERSHIP_UPDATE');
    });

    it('DELETE /api/collectives/:id by a member who is not the owner answers 403 "Only the owner can delete this collective"', async () => {
        const { collective } = await makeCollective(TAGS.A, '02', [TAGS.B]);
        const res = await dropCollective(TAGS.B, collective.id);
        expect(res.status).toBe(403);
        expect(res.body.message).toBe('Only the owner can delete this collective');
    });

    it('DELETE /api/collectives/:id answers 404 for an unknown id', async () => {
        expect((await dropCollective(TAGS.A, NO_ID)).status).toBe(404);
    });

    it('DELETE /api/collectives/:id by the owner answers 200 { ok: true }; its rooms are gone (404) and members no longer list it', async () => {
        const { collective, room } = await makeCollective(TAGS.A, '02', [TAGS.B]);
        const res = await dropCollective(TAGS.A, collective.id);
        expect(res.status).toBe(200);
        expect(res.body).toEqual({ ok: true });
        const [rooms, messages, listA, listB] = await Promise.all([
            api(TAGS.A, 'GET', `/api/collectives/${collective.id}/rooms`),
            api(TAGS.A, 'GET', `/api/rooms/${room.id}/messages`),
            ids(TAGS.A),
            ids(TAGS.B),
        ]);
        expect(rooms.status).toBe(404);
        expect(messages.status).toBe(403);   // an unknown room answers 403 (§6)
        expect(listB).not.toContain(collective.id);
        expect(listA).not.toContain(collective.id);
    });

    it('DELETE /api/collectives/:id publishes MEMBERSHIP_UPDATE to every former member (§12)', async () => {
        const { collective } = await makeCollective(TAGS.A, '02', [TAGS.B]);
        const [sa, sb] = await Promise.all([live(TAGS.A), live(TAGS.B)]);
        expect((await dropCollective(TAGS.A, collective.id)).status).toBe(200);
        await sa.next('MEMBERSHIP_UPDATE');
        await sb.next('MEMBERSHIP_UPDATE');
    });

    it('POST /api/collectives/:id/leave answers 403 for someone who is not a member', async () => {
        const { collective } = await makeCollective(TAGS.A, '02');
        expect((await api(TAGS.D, 'POST', `/api/collectives/${collective.id}/leave`)).status).toBe(403);
    });

    it('POST /api/collectives/:id/leave by the owner answers 403 "The owner cannot leave. Delete the collective instead."', async () => {
        const { collective } = await makeCollective(TAGS.A, '02');
        const res = await api(TAGS.A, 'POST', `/api/collectives/${collective.id}/leave`);
        expect(res.status).toBe(403);
        expect(res.body.message).toBe('The owner cannot leave. Delete the collective instead.');
    });

    it('POST /api/collectives/:id/leave by a member answers 201 { ok: true }, lowers memberCount by 1 and drops it from my list', async () => {
        const { collective } = await makeCollective(TAGS.A, '02', [TAGS.B]);
        expect(await memberCount(TAGS.A, collective.id)).toBe(2);
        const res = await api(TAGS.B, 'POST', `/api/collectives/${collective.id}/leave`);
        expect(res.status).toBe(201);
        expect(res.body).toEqual({ ok: true });
        expect(await memberCount(TAGS.A, collective.id)).toBe(1);
        expect(await ids(TAGS.B)).not.toContain(collective.id);
    });

    it('POST /api/collectives/:id/leave publishes MEMBERSHIP_UPDATE to the leaver and the remaining members (§12)', async () => {
        const { collective } = await makeCollective(TAGS.A, '02', [TAGS.B, TAGS.C]);
        const [sa, sb, sc] = await Promise.all([live(TAGS.A), live(TAGS.B), live(TAGS.C)]);
        expect((await api(TAGS.B, 'POST', `/api/collectives/${collective.id}/leave`)).status).toBe(201);
        await sb.next('MEMBERSHIP_UPDATE');
        await sa.next('MEMBERSHIP_UPDATE');
        await sc.next('MEMBERSHIP_UPDATE');
    });
});
