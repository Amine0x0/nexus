import { describe, expect, it } from 'vitest';
import { TAGS, USER_KEYS, api, me, nullOrString } from './helpers';

describe('§1 Me — BACKEND-CONTRACT.md', () => {
    it('GET /api/me answers 200 with the User of the tag: { id, username, avatarUrl, roleTitle, currentActivity }', async () => {
        const res = await api(TAGS.A, 'GET', '/api/me');
        expect(res.status).toBe(200);
        expect(Object.keys(res.body)).toEqual(expect.arrayContaining(USER_KEYS));
        expect(typeof res.body.id).toBe('string');
        expect(typeof res.body.username).toBe('string');
        for (const k of ['avatarUrl', 'roleTitle', 'currentActivity']) expect(nullOrString(res.body[k])).toBe(true);
    });

    it('two tags give two different users', async () => {
        const [a, b] = await Promise.all([me(TAGS.A), me(TAGS.B)]);
        expect(a.id).not.toBe(b.id);
    });

    it('GET /api/me without a tag answers 401', async () => {
        expect((await api(null, 'GET', '/api/me')).status).toBe(401);
    });
});
