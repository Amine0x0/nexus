import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { NO_ID, STATUSES, TAGS, USER_KEYS, api, befriend, cleanUp, contactIds, contacts, isIso, me, nullOrString, sendMessage, unfriend } from './helpers';

const CONTACT_KEYS = [...USER_KEYS, 'status', 'channelId', 'lastMessage', 'lastMessageAt', 'unreadCount'];

const isOldestFirst = (items: any[]) => items.every((m, i) => i === 0 || Date.parse(items[i - 1].createdAt) <= Date.parse(m.createdAt));

describe('§9 Direct messages — BACKEND-CONTRACT.md', () => {
    let A: any, B: any, D: any;
    let channelId: string;   // the A–B DM channel

    beforeAll(async () => {
        [A, B, D] = await Promise.all([me(TAGS.A), me(TAGS.B), me(TAGS.D)]);
        // A–B friendship is (re)made here; C–D are not friends (seed), make sure.
        await Promise.all([befriend(TAGS.A, B.id), unfriend(TAGS.C, D.id)]);
        channelId = (await contacts(TAGS.A)).find((c: any) => c.id === B.id)?.channelId;
    });

    afterAll(cleanUp);

    it('GET /api/dms answers 200 with one Contact per friend, each { id, username, avatarUrl, roleTitle, currentActivity, status, channelId, lastMessage, lastMessageAt, unreadCount }', async () => {
        const res = await api(TAGS.A, 'GET', '/api/dms');
        expect(res.status).toBe(200);
        expect(Array.isArray(res.body)).toBe(true);
        const ids = res.body.map((c: any) => c.id);
        expect(ids.filter((id: string) => id === B.id)).toHaveLength(1);
        expect(new Set(ids).size).toBe(ids.length);   // one per friend, no duplicates
        for (const c of res.body) {
            expect(Object.keys(c)).toEqual(expect.arrayContaining(CONTACT_KEYS));
            expect(typeof c.id).toBe('string');
            expect(typeof c.username).toBe('string');
            for (const k of ['avatarUrl', 'roleTitle', 'currentActivity', 'lastMessage']) expect(nullOrString(c[k])).toBe(true);
            expect(STATUSES).toContain(c.status);
            expect(c.lastMessageAt === null || isIso(c.lastMessageAt)).toBe(true);
            expect(Number.isInteger(c.unreadCount)).toBe(true);
        }
    });

    it('every contact has a channelId that is a string, never null (the DM channel exists as soon as the friendship does)', async () => {
        for (const c of await contacts(TAGS.A)) expect(typeof c.channelId).toBe('string');
    });

    it('a non-friend is not in GET /api/dms', async () => {
        expect(await contactIds(TAGS.C)).not.toContain(D.id);
    });

    it("after A sends a DM, B's contact for A has lastMessage = its text, lastMessageAt = its createdAt (ISO), unreadCount ≥ 1", async () => {
        const text = `plain text ${Date.now()}`;
        const sent = await sendMessage(TAGS.A, channelId, text);
        expect(sent.status).toBe(201);
        const contact = (await contacts(TAGS.B)).find((c: any) => c.id === A.id);
        expect(contact.lastMessage).toBe(text);
        expect(isIso(contact.lastMessageAt)).toBe(true);
        expect(contact.lastMessageAt).toBe(sent.body.createdAt);
        expect(contact.unreadCount).toBeGreaterThanOrEqual(1);
    });

    it('PATCH /api/dms/:partnerId/read answers 200 { ok: true } and the contact\'s unreadCount becomes 0', async () => {
        expect((await sendMessage(TAGS.A, channelId, 'unread')).status).toBe(201);
        const res = await api(TAGS.B, 'PATCH', `/api/dms/${A.id}/read`);
        expect(res.status).toBe(200);
        expect(res.body).toEqual({ ok: true });
        expect((await contacts(TAGS.B)).find((c: any) => c.id === A.id).unreadCount).toBe(0);
    });

    it('GET /api/dms/:partnerId answers 200 { channelId, items, hasMore } with the same channelId as the contact', async () => {
        const res = await api(TAGS.A, 'GET', `/api/dms/${B.id}`);
        expect(res.status).toBe(200);
        expect(res.body).toMatchObject({ channelId, items: expect.any(Array), hasMore: expect.any(Boolean) });
    });

    it('GET /api/dms/:partnerId gives the last 50 messages, oldest first, hasMore true when there are older ones', async () => {
        const sent: any[] = [];
        for (let i = 0; i < 51; i++) {
            sent.push((await sendMessage(TAGS.A, channelId, `bulk ${i}`)).body);   // one at a time: the order is checked
        }
        const { items, hasMore } = (await api(TAGS.A, 'GET', `/api/dms/${B.id}`)).body;
        expect(items).toHaveLength(50);
        expect(items.map((m: any) => m.id)).toEqual(sent.slice(1).map(m => m.id));
        expect(isOldestFirst(items)).toBe(true);
        expect(hasMore).toBe(true);
    }, 60000);   // 51 sends: room for a slower backend

    it('older DM pages come from GET /api/rooms/<channelId>/messages?before=… (§6)', async () => {
        const older = (await sendMessage(TAGS.A, channelId, 'older')).body;
        const newer = (await sendMessage(TAGS.A, channelId, 'newer')).body;
        const res = await api(TAGS.A, 'GET', `/api/rooms/${channelId}/messages?limit=50&before=${newer.id}`);
        expect(res.status).toBe(200);
        expect(res.body.items.at(-1).id).toBe(older.id);
        expect(res.body.items.map((m: any) => m.id)).not.toContain(newer.id);
        expect(isOldestFirst(res.body.items)).toBe(true);
    });

    it('GET /api/dms/:partnerId answers 403 when you are not friends', async () => {
        expect((await api(TAGS.C, 'GET', `/api/dms/${D.id}`)).status).toBe(403);
    });

    it('GET /api/dms/:partnerId answers 404 for an unknown user', async () => {
        expect((await api(TAGS.A, 'GET', `/api/dms/${NO_ID}`)).status).toBe(404);
    });

    it('GET /api/dms/:partnerId answers 400 for yourself', async () => {
        expect((await api(TAGS.A, 'GET', `/api/dms/${A.id}`)).status).toBe(400);
    });
});
