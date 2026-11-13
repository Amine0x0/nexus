import { afterAll, afterEach, describe, expect, it } from 'vitest';
import {
    COLLECTIVE_KEYS, TAGS, capTag, cleanUp, closeSockets, invite, join, live, makeCollective, memberCount, sendMessage,
} from './helpers';

// The cap test fills one collective to 20 (the owner + 19 strangers) and needs a 20th stranger to be refused.
const lastStranger = capTag(19);

describe('§4 Invite codes and the cap of 20 — BACKEND-CONTRACT.md', () => {
    afterEach(closeSockets);
    afterAll(cleanUp);   // deleting the collectives also removes the cap users from them

    it('POST /api/collectives/:id/invites answers 201 { code } with a string code', async () => {
        const { collective } = await makeCollective(TAGS.A, '04');
        const res = await invite(TAGS.A, collective.id);
        expect(res.status).toBe(201);
        expect(typeof res.body.code).toBe('string');
        expect(res.body.code.length).toBeGreaterThan(0);
    });

    it('any member can create an invite code, not only the owner (201)', async () => {
        const { collective } = await makeCollective(TAGS.A, '04', [TAGS.B]);
        const res = await invite(TAGS.B, collective.id);
        expect(res.status).toBe(201);
        expect(typeof res.body.code).toBe('string');
    });

    it('POST /api/collectives/:id/invites answers 403 for someone who is not a member', async () => {
        const { collective } = await makeCollective(TAGS.A, '04');
        expect((await invite(TAGS.D, collective.id)).status).toBe(403);
    });

    it('POST /api/invites/:code/join answers 404 "This invite code is not valid" for an unknown code', async () => {
        const res = await join(TAGS.B, `no-such-code-${Date.now()}`);
        expect(res.status).toBe(404);
        expect(res.body.message).toBe('This invite code is not valid');
    });

    it('POST /api/invites/:code/join answers 201 with the full Collective and raises memberCount by 1', async () => {
        const { collective, code } = await makeCollective(TAGS.A, '04');
        expect(await memberCount(TAGS.A, collective.id)).toBe(1);
        const res = await join(TAGS.B, code);
        expect(res.status).toBe(201);
        expect(Object.keys(res.body)).toEqual(expect.arrayContaining(COLLECTIVE_KEYS));
        expect(res.body).toMatchObject({ id: collective.id, name: collective.name, memberCount: 2, maxMembers: 20 });
        expect(await memberCount(TAGS.A, collective.id)).toBe(2);
    });

    it('joining again when already a member answers 201 with the collective and changes nothing', async () => {
        const { collective, code } = await makeCollective(TAGS.A, '04', [TAGS.B]);
        const res = await join(TAGS.B, code);
        expect(res.status).toBe(201);
        expect(res.body).toMatchObject({ id: collective.id, memberCount: 2 });
        expect(await memberCount(TAGS.A, collective.id)).toBe(2);
    });

    it.skipIf(!lastStranger)('the cap of 20: 19 strangers join (201) to reach 20, the next join answers 409 "<name> is full" and so does POST invites', async () => {
        const { collective, code } = await makeCollective(TAGS.A, '04');
        const strangers = Array.from({ length: 19 }, (_, i) => capTag(i));
        const joins = await Promise.all(strangers.map(tag => join(tag, code)));
        expect(joins.map(j => j.status)).toEqual(Array(19).fill(201));
        expect(await memberCount(TAGS.A, collective.id)).toBe(20);
        const refused = await join(lastStranger, code);
        expect(refused.status).toBe(409);
        expect(refused.body.statusCode).toBe(409);
        expect(refused.body.message).toContain(collective.name);
        expect(refused.body.message).toContain('full');
        expect(await memberCount(TAGS.A, collective.id)).toBe(20);
        const noCode = await invite(TAGS.A, collective.id);
        expect(noCode.status).toBe(409);
        expect(noCode.body.message).toContain(collective.name);
        expect(noCode.body.message).toContain('full');
    });

    it('joining publishes MEMBERSHIP_UPDATE to every member, the new one included (§12)', async () => {
        const { collective, code } = await makeCollective(TAGS.A, '04', [TAGS.B]);
        const [sa, sb, sc] = await Promise.all([live(TAGS.A), live(TAGS.B), live(TAGS.C)]);
        expect((await join(TAGS.C, code)).status).toBe(201);
        await sc.next('MEMBERSHIP_UPDATE');
        await sa.next('MEMBERSHIP_UPDATE');
        await sb.next('MEMBERSHIP_UPDATE');
        expect(await memberCount(TAGS.A, collective.id)).toBe(3);
    });

    it('a new member whose socket was open before joining gets MESSAGE_CREATE for a message sent after the join, without reconnecting (§12 session reload)', async () => {
        const { code, room } = await makeCollective(TAGS.A, '04');
        const sc = await live(TAGS.C);
        expect((await join(TAGS.C, code)).status).toBe(201);
        await sc.next('MEMBERSHIP_UPDATE');   // the gateway reloads the session before sending this
        const sent = await sendMessage(TAGS.A, room.id, 'welcome');
        expect(sent.status).toBe(201);
        const d = await sc.next('MESSAGE_CREATE', m => m.channelId === room.id);
        expect(d.id).toBe(sent.body.id);
    });
});
