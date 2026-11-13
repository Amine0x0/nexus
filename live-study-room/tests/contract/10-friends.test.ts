import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { NO_ID, TAGS, api, befriend, cleanUp, closeSockets, connect, contactIds, contacts, dmChannel, live, me, sendMessage, unfriend } from './helpers';

// Friend removal is only ever done between C and D (seed: not friends), so A's and B's friends stay as they are.
// Every test starts and ends with C–D not friends.
describe('§10 Friends — BACKEND-CONTRACT.md', () => {
    let C: any, D: any;

    beforeAll(async () => {
        [C, D] = await Promise.all([me(TAGS.C), me(TAGS.D)]);
        await unfriend(TAGS.C, D.id);   // whatever an earlier run left
    });

    afterEach(async () => {
        await Promise.all([closeSockets(), unfriend(TAGS.C, D.id)]);
    });

    afterAll(cleanUp);

    it('POST /api/friends/:userId answers 201 { ok: true } and makes the friendship both ways (each sees the other in GET /api/dms)', async () => {
        const res = await befriend(TAGS.C, D.id);
        expect(res.status).toBe(201);
        expect(res.body).toEqual({ ok: true });
        expect(await contactIds(TAGS.C)).toContain(D.id);
        expect(await contactIds(TAGS.D)).toContain(C.id);
    });

    it('adding an existing friend again answers 201 { ok: true } and still gives one contact', async () => {
        await befriend(TAGS.C, D.id);
        const res = await befriend(TAGS.C, D.id);
        expect(res.status).toBe(201);
        expect(res.body).toEqual({ ok: true });
        expect((await contactIds(TAGS.C)).filter(id => id === D.id)).toHaveLength(1);
    });

    it('POST /api/friends/<your own id> answers 400', async () => {
        expect((await befriend(TAGS.C, C.id)).status).toBe(400);
    });

    it('POST /api/friends/<unknown id> answers 404', async () => {
        expect((await befriend(TAGS.C, NO_ID)).status).toBe(404);
    });

    it('DELETE /api/friends/:userId answers 200 { ok: true } and removes the friendship for both', async () => {
        await befriend(TAGS.C, D.id);
        const res = await unfriend(TAGS.C, D.id);
        expect(res.status).toBe(200);
        expect(res.body).toEqual({ ok: true });
        expect(await contactIds(TAGS.C)).not.toContain(D.id);
        expect(await contactIds(TAGS.D)).not.toContain(C.id);
    });

    it('after removal neither side can read or send in the DM channel: 403 (§6)', async () => {
        await befriend(TAGS.C, D.id);
        const channelId = await dmChannel(TAGS.C, D.id);
        await unfriend(TAGS.C, D.id);
        for (const tag of [TAGS.C, TAGS.D]) {
            expect((await api(tag, 'GET', `/api/rooms/${channelId}/messages`)).status).toBe(403);
            expect((await sendMessage(tag, channelId, 'still there?')).status).toBe(403);
        }
    });

    it('the DM channel and its messages are kept: remove then re-add gives the same channelId and the old message', async () => {
        await befriend(TAGS.C, D.id);
        const channelId = await dmChannel(TAGS.C, D.id);
        const sent = await sendMessage(TAGS.C, channelId, 'before the break');
        expect(sent.status).toBe(201);
        await unfriend(TAGS.C, D.id);
        await befriend(TAGS.C, D.id);
        const res = await api(TAGS.C, 'GET', `/api/dms/${D.id}`);
        expect(res.body.channelId).toBe(channelId);
        expect(res.body.items.map((m: any) => m.id)).toContain(sent.body.id);
    });

    it('adding a friend publishes MEMBERSHIP_UPDATE { } to both people', async () => {
        const [c, d] = await Promise.all([live(TAGS.C), live(TAGS.D)]);
        await befriend(TAGS.C, D.id);
        await c.next('MEMBERSHIP_UPDATE');
        await d.next('MEMBERSHIP_UPDATE');
    });

    it('removing a friend publishes MEMBERSHIP_UPDATE { } to both people', async () => {
        await befriend(TAGS.C, D.id);   // before the sockets open; live() lets its own event pass
        const [c, d] = await Promise.all([live(TAGS.C), live(TAGS.D)]);
        await unfriend(TAGS.C, D.id);
        await c.next('MEMBERSHIP_UPDATE');
        await d.next('MEMBERSHIP_UPDATE');
    });

    it("sessions are reloaded (§12): right after C adds D, a DM from C reaches D's already open socket as MESSAGE_CREATE", async () => {
        const [, d] = await Promise.all([connect(TAGS.C), live(TAGS.D)]);
        await befriend(TAGS.C, D.id);
        await d.next('MEMBERSHIP_UPDATE');   // sent after the reload
        const sent = await sendMessage(TAGS.C, await dmChannel(TAGS.C, D.id), 'live after add');
        expect(sent.status).toBe(201);
        await d.next('MESSAGE_CREATE', m => m.id === sent.body.id);
    });
});
