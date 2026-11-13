import { afterAll, describe, expect, it } from 'vitest';
import { API_URL, PAGE_ORIGIN, TAGS, api, cleanUp, dropCollective, isIso, makeCollective, sendMessage } from './helpers';

describe('§0 Basics — BACKEND-CONTRACT.md', () => {
    afterAll(cleanUp);

    it('a call without the x-user-tag header answers 401 with { statusCode, message }', async () => {
        const res = await api(null, 'GET', '/api/collectives');
        expect(res.status).toBe(401);
        expect(res.body).toMatchObject({ statusCode: 401, message: expect.any(String) });
    });

    it('an unknown tag answers 401', async () => {
        const res = await api('x'.repeat(64), 'GET', '/api/collectives');
        expect(res.status).toBe(401);
        expect(res.body.statusCode).toBe(401);
    });

    it('answers JSON', async () => {
        const res = await api(TAGS.A, 'GET', '/api/me');
        expect(res.headers.get('content-type')).toMatch(/application\/json/);
    });

    it('ids are strings and dates are ISO strings; a POST answers 201', async () => {
        const { collective, room } = await makeCollective(TAGS.A, '00');
        const sent = await sendMessage(TAGS.A, room.id, 'ids and dates');
        expect(sent.status).toBe(201);
        for (const id of [collective.id, collective.ownerId, room.id, sent.body.id, sent.body.channelId, sent.body.senderId]) expect(typeof id).toBe('string');
        expect(isIso(sent.body.createdAt)).toBe(true);
        expect((await dropCollective(TAGS.A, collective.id)).status).toBe(200);
    });

    it(`CORS: a preflight from the page's origin (${PAGE_ORIGIN}) is allowed, with the x-user-tag header`, async () => {
        const res = await fetch(`${API_URL}/api/me`, {
            method: 'OPTIONS',
            headers: { Origin: PAGE_ORIGIN, 'Access-Control-Request-Method': 'PATCH', 'Access-Control-Request-Headers': 'x-user-tag,content-type' },
        });
        expect(res.status).toBeLessThan(300);
        expect(['*', PAGE_ORIGIN]).toContain(res.headers.get('access-control-allow-origin'));
        expect(res.headers.get('access-control-allow-methods') ?? '').toMatch(/PATCH|\*/i);
        expect(res.headers.get('access-control-allow-headers') ?? '').toMatch(/x-user-tag|\*/i);
    });

    it(`CORS: a real call from the page's origin carries Access-Control-Allow-Origin`, async () => {
        const res = await fetch(`${API_URL}/api/me`, { headers: { Origin: PAGE_ORIGIN, 'x-user-tag': TAGS.A } });
        expect(['*', PAGE_ORIGIN]).toContain(res.headers.get('access-control-allow-origin'));
    });
});
