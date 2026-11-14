import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { NO_ID, TAGS, api, cleanUp, closeSockets, connect, makeCollective, me, react, sendMessage } from './helpers';

describe('§7 Reactions — BACKEND-CONTRACT.md', () => {
    // A owns the collective, B is a member, D is not.
    let a: any, b: any, world: any;

    beforeAll(async () => {
        [a, b] = await Promise.all([me(TAGS.A), me(TAGS.B)]);
        world = await makeCollective(TAGS.A, '07', [TAGS.B]);
    });

    afterEach(closeSockets);
    afterAll(cleanUp);

    it('POST /api/messages/:id/reactions toggles YOUR reaction and answers 201 with the message\'s Reaction[]', async () => {
        const msg = (await sendMessage(TAGS.A, world.room.id, 'react to me')).body;

        const added = await react(TAGS.A, msg.id, '👍');
        expect(added.status).toBe(201);
        expect(added.body).toMatchObject([{ emoji: '👍', userIds: [a.id] }]);

        const both = await react(TAGS.B, msg.id, '👍');
        expect(both.status).toBe(201);
        expect(both.body).toMatchObject([{ emoji: '👍', userIds: expect.arrayContaining([a.id, b.id]) }]);
        expect(both.body[0].userIds).toHaveLength(2);

        // A toggles again: A's reaction goes, B's stays.
        const removed = await react(TAGS.A, msg.id, '👍');
        expect(removed.status).toBe(201);
        expect(removed.body).toMatchObject([{ emoji: '👍', userIds: [b.id] }]);
    });

    it('GET messages shows the same reactions the toggle answered', async () => {
        const msg = (await sendMessage(TAGS.A, world.room.id, 'count me')).body;
        await react(TAGS.A, msg.id, '🎉');
        const answered = (await react(TAGS.B, msg.id, '🎉')).body;
        const items = (await api(TAGS.A, 'GET', `/api/rooms/${world.room.id}/messages`)).body.items;
        expect(items.find((m: any) => m.id === msg.id).reactions).toEqual(answered);
    });

    it('§12: a toggle publishes MESSAGE_UPDATE with the full message and its new reactions', async () => {
        const msg = (await sendMessage(TAGS.A, world.room.id, 'watch the reactions')).body;
        const sb = await connect(TAGS.B);
        const reactions = (await react(TAGS.A, msg.id, '🔥')).body;
        const d = await sb.next('MESSAGE_UPDATE', x => x.id === msg.id);
        expect(d).toEqual({ ...msg, reactions });
    });

    it('someone who cannot read the channel gets 403', async () => {
        const msg = (await sendMessage(TAGS.A, world.room.id, 'members only')).body;
        expect((await react(TAGS.D, msg.id, '👍')).status).toBe(403);
    });

    it('an unknown message answers 404', async () => {
        expect((await react(TAGS.A, NO_ID, '👍')).status).toBe(404);
    });

    it('emoji must be 1–16 characters: "" → 400, 17 → 400, 16 → 201', async () => {
        const msg = (await sendMessage(TAGS.A, world.room.id, 'emoji lengths')).body;
        // ASCII letters, so "characters" means the same in every language.
        expect((await react(TAGS.A, msg.id, '')).status).toBe(400);
        expect((await react(TAGS.A, msg.id, 'a'.repeat(17))).status).toBe(400);
        expect((await react(TAGS.A, msg.id, 'a'.repeat(16))).status).toBe(201);
    });
});
