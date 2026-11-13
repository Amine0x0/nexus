import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { TAGS, type Upload, addRoom, cleanUp, createCollective, makeCollective, react, sendMessage, unique } from './helpers';

// §13's "Stored type" column: the type the server stores, whatever the browser said.
const TYPES: Record<string, string> = {
    png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp',
    pdf: 'application/pdf', txt: 'text/plain', md: 'text/markdown', zip: 'application/zip',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
};
const MB10 = 10 * 1024 * 1024;

const files = (n: number): Upload[] => Array.from({ length: n }, (_, i) => ({ name: `f${i}.txt`, type: 'text/plain' }));

describe('§13 Limits — BACKEND-CONTRACT.md', () => {
    // A owns the collective; every limit is tried in its room.
    let world: any;

    beforeAll(async () => { world = await makeCollective(TAGS.A, '13'); });

    afterAll(cleanUp);

    // A sends to the file's room.
    const send = (content: string, attached?: Upload[]) => sendMessage(TAGS.A, world.room.id, content, { files: attached });

    it('message text: 4000 characters → 201, 4001 → 400', async () => {
        expect((await send('a'.repeat(4000))).status).toBe(201);
        expect((await send('a'.repeat(4001))).status).toBe(400);
    });

    it('message text may be empty when a file is attached → 201', async () => {
        expect((await send('', files(1))).status).toBe(201);
    });

    it('files per message: 5 → 201, 6 → 400', async () => {
        expect((await send('five', files(5))).status).toBe(201);
        expect((await send('six', files(6))).status).toBe(400);
    });

    it('file size: a file over 10 MB (10*1024*1024 + 1 bytes) → 400', async () => {
        const big = { name: 'big.zip', type: 'application/zip', data: new Uint8Array(MB10 + 1) };
        expect((await send('too big', [big])).status).toBe(400);
    });

    it('a disallowed extension (notes.exe) → 400 with the file\'s name in the message', async () => {
        const res = await send('virus', [{ name: 'notes.exe', type: 'application/octet-stream' }]);
        expect(res.status).toBe(400);
        expect(res.body.message).toContain('notes.exe');
    });

    it('every allowed extension is accepted, and the stored type comes from the extension, never from the browser', async () => {
        const names = Object.keys(TYPES).map(ext => `file.${ext}`);
        // At most 5 files per message, so the 12 names go out as 3 messages.
        const batches = [names.slice(0, 5), names.slice(5, 10), names.slice(10)]
            .map(batch => batch.map(name => ({ name, type: 'application/octet-stream' })));
        const answers = await Promise.all(batches.map(batch => send('', batch)));
        batches.forEach((batch, i) => {
            const res = answers[i];
            expect(res.status, `refused: ${batch.map(f => f.name).join(', ')}`).toBe(201);
            for (const att of res.body.attachments) expect(att.type, att.name).toBe(TYPES[att.name.split('.').pop()]);
            expect(res.body.attachments).toHaveLength(batch.length);
        });
    });

    it('collective name: 50 characters → 201, 51 → 400', async () => {
        // createCollective has cleanUp delete any collective that got made.
        expect((await createCollective(TAGS.A, unique('13').padEnd(50, 'x'))).status).toBe(201);
        expect((await createCollective(TAGS.A, unique('13').padEnd(51, 'x'))).status).toBe(400);
    });

    it('room name: 32 characters → 201, 33 → 400', async () => {
        expect((await addRoom(TAGS.A, world.collective.id, { name: 'a'.repeat(32) })).status).toBe(201);
        expect((await addRoom(TAGS.A, world.collective.id, { name: 'b'.repeat(33) })).status).toBe(400);
    });

    it('room topic: 120 characters → 201, 121 → 400', async () => {
        expect((await addRoom(TAGS.A, world.collective.id, { name: 'topic-ok', topic: 't'.repeat(120) })).status).toBe(201);
        expect((await addRoom(TAGS.A, world.collective.id, { name: 'topic-long', topic: 't'.repeat(121) })).status).toBe(400);
    });

    it('reaction emoji: 16 characters → 201, 17 → 400', async () => {
        const msg = (await send('emoji limits')).body;
        expect((await react(TAGS.A, msg.id, 'a'.repeat(16))).status).toBe(201);
        expect((await react(TAGS.A, msg.id, 'b'.repeat(17))).status).toBe(400);
    });
});
