import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
    type Socket, TAGS, api, befriend, capTag, cleanUp, closeSockets, connect, createCollective, dmChannel, isIso, join, live,
    makeCollective, me, react, sendMessage, unfriend, unique,
} from './helpers';

const xTag = capTag(18);   // X: A's collective-mate, not a friend

// Matches the PRESENCE_UPDATE that says `userId` is now `status`.
const presence = (userId: string, status: string) => (p: any) => p.user_id === userId && p.status === status;

describe('§12 Gateway events — BACKEND-CONTRACT.md', () => {
    let A: any, B: any, C: any, D: any, X: any;

    beforeAll(async () => {
        [A, B, C, D, X] = await Promise.all([me(TAGS.A), me(TAGS.B), me(TAGS.C), me(TAGS.D), xTag ? me(xTag) : null]);
    });

    afterAll(cleanUp);

    // One room of A (owner) and B, watched by A, B and D (not a member) for the whole block.
    describe('room events', () => {
        let room: any, a: Socket, b: Socket, d: Socket;

        beforeAll(async () => {
            ({ room } = await makeCollective(TAGS.A, '12', [TAGS.B]));
            [a, b, d] = await Promise.all([connect(TAGS.A), connect(TAGS.B), connect(TAGS.D)]);
        });

        afterAll(closeSockets);

        it('MESSAGE_CREATE is { op: 0, t, d } with d = the full Message (equal to the 201 body), to the sender and every reader', async () => {
            const sent = await sendMessage(TAGS.A, room.id, 'hello live');
            expect(sent.status).toBe(201);
            const frame = await a.frame(f => f.t === 'MESSAGE_CREATE' && f.d?.id === sent.body.id);
            expect(frame.op).toBe(0);
            expect(frame.d).toEqual(sent.body);
            expect(await b.next('MESSAGE_CREATE', m => m.id === sent.body.id)).toEqual(sent.body);
        });

        it('MESSAGE_UPDATE after an edit (PATCH /api/messages/:id): d = the full edited Message, to every reader', async () => {
            const sent = (await sendMessage(TAGS.A, room.id, 'before')).body;
            const edited = await api(TAGS.A, 'PATCH', `/api/messages/${sent.id}`, { content: 'after' });
            expect(edited.status).toBe(200);
            expect(await a.next('MESSAGE_UPDATE', m => m.id === sent.id)).toEqual(edited.body);
            expect(await b.next('MESSAGE_UPDATE', m => m.id === sent.id)).toEqual(edited.body);
        });

        it('MESSAGE_UPDATE after a reaction toggle (POST /api/messages/:id/reactions): d = the full Message with the new reactions', async () => {
            const sent = (await sendMessage(TAGS.A, room.id, 'react to me')).body;
            const reacted = await react(TAGS.B, sent.id, '👍');
            expect(reacted.status).toBe(201);
            for (const s of [a, b]) {
                const m = await s.next('MESSAGE_UPDATE', x => x.id === sent.id);
                expect(m).toMatchObject({ id: sent.id, channelId: room.id, senderId: sent.senderId, message: 'react to me' });
                expect(m.reactions).toEqual(reacted.body);
            }
        });

        it('MESSAGE_DELETE d = { message_id, channel_id }, to every reader', async () => {
            const sent = (await sendMessage(TAGS.A, room.id, 'delete me')).body;
            expect((await api(TAGS.A, 'DELETE', `/api/messages/${sent.id}`)).status).toBe(200);
            for (const s of [a, b]) expect(await s.next('MESSAGE_DELETE', x => x.message_id === sent.id)).toMatchObject({ message_id: sent.id, channel_id: room.id });
        });

        it('TYPING_START after op 8: d = { channel_id, user_id, username, timestamp } to the other readers, not to the typer, not to a non-member', async () => {
            a.send({ op: 8, d: { channel_id: room.id } });
            const typing = await b.next('TYPING_START', x => x.channel_id === room.id);
            expect(typing).toMatchObject({ channel_id: room.id, user_id: A.id, username: A.username });
            expect(isIso(typing.timestamp)).toBe(true);   // dates are ISO strings (§0)
            const [typer, stranger] = await Promise.all([
                a.none('TYPING_START', x => x.channel_id === room.id),
                d.none('TYPING_START', x => x.channel_id === room.id),
            ]);
            expect(typer).toBe(true);
            expect(stranger).toBe(true);
        });

        // Frames are kept until asked for, so this covers every message event of the block above.
        it('a non-member gets none of these: no MESSAGE_CREATE, MESSAGE_UPDATE or MESSAGE_DELETE', async () => {
            const [created, updated, deleted] = await Promise.all([
                d.none('MESSAGE_CREATE'),
                d.none('MESSAGE_UPDATE'),
                d.none('MESSAGE_DELETE'),
            ]);
            expect(created).toBe(true);
            expect(updated).toBe(true);
            expect(deleted).toBe(true);
        });
    });

    // Each test opens its own sockets; C–D are left not friends after each one.
    describe('presence, membership and DM events', () => {
        afterEach(async () => {
            await Promise.all([closeSockets(), unfriend(TAGS.C, D.id)]);
        });

        it.skipIf(!xTag)("PRESENCE_UPDATE { user_id, status } reaches a collective-mate who is not a friend, 'offline' included; not someone who is neither", async () => {
            await makeCollective(TAGS.A, '12', [xTag]);
            const [a, d] = await Promise.all([connect(TAGS.A), connect(TAGS.D)]);   // watchers first; D: neither friend nor mate of X
            const x = await connect(xTag);
            await a.next('PRESENCE_UPDATE', presence(X.id, 'online'));
            x.send({ op: 3, d: { status: 'dnd' } });
            await a.next('PRESENCE_UPDATE', presence(X.id, 'dnd'));
            x.close();
            await a.next('PRESENCE_UPDATE', presence(X.id, 'offline'));
            expect(await d.none('PRESENCE_UPDATE', p => p.user_id === X.id)).toBe(true);
        });

        it("PRESENCE_UPDATE reaches a friend who shares no collective, 'offline' included", async () => {
            await befriend(TAGS.C, D.id);   // C and D share no collective (seed)
            const d = await connect(TAGS.D);   // the watcher first
            const c = await connect(TAGS.C);
            await d.next('PRESENCE_UPDATE', presence(C.id, 'online'));
            c.close();
            await d.next('PRESENCE_UPDATE', presence(C.id, 'offline'));
        });

        it('MEMBERSHIP_UPDATE d = { } goes to the creator when a collective is created', async () => {
            const a = await live(TAGS.A);
            expect((await createCollective(TAGS.A, unique('12'))).status).toBe(201);
            await a.next('MEMBERSHIP_UPDATE');
        });

        it('MEMBERSHIP_UPDATE d = { } goes to every member on a join, the new one included', async () => {
            const { code } = await makeCollective(TAGS.A, '12');
            const [a, b] = await Promise.all([live(TAGS.A), live(TAGS.B)]);
            expect((await join(TAGS.B, code)).status).toBe(201);
            await a.next('MEMBERSHIP_UPDATE');
            await b.next('MEMBERSHIP_UPDATE');
        });

        it('MEMBERSHIP_UPDATE d = { } goes to both people when a friend is added', async () => {
            await unfriend(TAGS.C, D.id);   // start from "not friends"
            const [c, d] = await Promise.all([live(TAGS.C), live(TAGS.D)]);
            expect((await befriend(TAGS.C, D.id)).status).toBe(201);
            await c.next('MEMBERSHIP_UPDATE');
            await d.next('MEMBERSHIP_UPDATE');
        });

        it('DM events: MESSAGE_CREATE in the A–B DM reaches A and B, not C', async () => {
            await befriend(TAGS.A, B.id);
            const channelId = await dmChannel(TAGS.A, B.id);
            const [a, b, c] = await Promise.all([connect(TAGS.A), connect(TAGS.B), connect(TAGS.C)]);
            const sent = await sendMessage(TAGS.A, channelId, 'just us');
            expect(sent.status).toBe(201);
            expect(await a.next('MESSAGE_CREATE', m => m.id === sent.body.id)).toEqual(sent.body);
            expect(await b.next('MESSAGE_CREATE', m => m.id === sent.body.id)).toEqual(sent.body);
            expect(await c.none('MESSAGE_CREATE', m => m.channelId === channelId)).toBe(true);
        });
    });
});
