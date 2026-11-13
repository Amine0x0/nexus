// Which backend the tests aim at. Point them at yours with VITE_API_URL / VITE_GATEWAY_URL,
// and give your own users' tags with TEST_TAG_A … TEST_TAG_D and TEST_CAP_TAGS (comma list).

// Vitest fills import.meta.env (from .env.local too); Playwright only has process.env.
const env: Record<string, string | undefined> = { ...process.env, ...(import.meta as any).env };

// The fake server's seed: user N's tag is its 2-digit number repeated 32 times.
const fakeTag = (n: number) => String(n).padStart(2, '0').repeat(32);

export const API_URL = (env.VITE_API_URL ?? 'http://localhost:3000').replace(/\/$/, '');
export const GATEWAY_URL = env.VITE_GATEWAY_URL ?? 'ws://localhost:3001/gateway';

export const TAGS = {
    A: env.TEST_TAG_A ?? fakeTag(1),
    B: env.TEST_TAG_B ?? fakeTag(2),
    C: env.TEST_TAG_C ?? fakeTag(3),
    D: env.TEST_TAG_D ?? fakeTag(4),
};

// Users 5–24 of the fake seed: strangers used to fill a collective up to the cap of 20.
export const CAP_TAGS = env.TEST_CAP_TAGS
    ? env.TEST_CAP_TAGS.split(',').map(t => t.trim()).filter(Boolean)
    : Array.from({ length: 20 }, (_, i) => fakeTag(i + 5));

// The page's origin, for the CORS check (§0).
export const PAGE_ORIGIN = env.PAGE_ORIGIN ?? 'http://localhost:5180';

export const TARGET = `Target: API ${API_URL} · gateway ${GATEWAY_URL} · ${env.TEST_TAG_A ? 'your tags' : 'fake-server tags'}`;
