import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { API_URL, NO_ID, TAGS, api, cleanUp, makeCollective, sendMessage } from './helpers';

// Plain fetch: the bytes, not JSON (tag null = no header).
const download = (tag: string | null, url: string) => fetch(API_URL + url, { headers: tag ? { 'x-user-tag': tag } : {} });

describe('§8 Files — BACKEND-CONTRACT.md', () => {
    // A owns the collective, B is a member, D is not.
    let world: any, file: any;

    // A sends one file to the room; the browser's type is deliberately not the right one.
    const upload = async (name: string, data: string) =>
        (await sendMessage(TAGS.A, world.room.id, '', { files: [{ name, type: 'application/octet-stream', data }] })).body;

    // One file for every check that only reads it.
    beforeAll(async () => {
        world = await makeCollective(TAGS.A, '08', [TAGS.B]);
        file = (await upload('notes.txt', 'the exact bytes\nline two')).attachments[0];
    });

    afterAll(cleanUp);

    it('GET /api/files/:id answers 200 with the exact bytes sent', async () => {
        const res = await download(TAGS.B, file.url);
        expect(res.status).toBe(200);
        expect(await res.text()).toBe('the exact bytes\nline two');
    });

    it('the Content-Type comes from the extension (§13), even when the browser sent another type', async () => {
        expect((await download(TAGS.A, file.url)).headers.get('content-type')).toMatch(/^text\/plain(;|$)/);
        const png = (await upload('picture.png', 'not really a png')).attachments[0];
        expect((await download(TAGS.A, png.url)).headers.get('content-type')).toMatch(/^image\/png(;|$)/);
    });

    it('Content-Disposition is inline; filename="<name>"', async () => {
        // A standard extra parameter after it (filename*=UTF-8''…) is fine.
        expect((await download(TAGS.A, file.url)).headers.get('content-disposition')).toMatch(/^inline; filename="notes\.txt"(;|$)/);
    });

    it('someone who cannot read the file\'s channel gets 403', async () => {
        expect((await download(TAGS.D, file.url)).status).toBe(403);
    });

    it('no x-user-tag header answers 401', async () => {
        expect((await download(null, file.url)).status).toBe(401);
    });

    it('an unknown file id answers 404', async () => {
        expect((await download(TAGS.A, `/api/files/${NO_ID}`)).status).toBe(404);
    });

    it('after its message is deleted the file answers 404', async () => {
        const msg = await upload('temporary.txt', 'deleted with the message');
        const temp = msg.attachments[0];
        expect((await download(TAGS.A, temp.url)).status).toBe(200);
        expect((await api(TAGS.A, 'DELETE', `/api/messages/${msg.id}`)).status).toBe(200);
        expect((await download(TAGS.A, temp.url)).status).toBe(404);
    });
});
