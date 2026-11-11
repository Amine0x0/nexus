import { expect, test, type Page } from '@playwright/test';
import { TAGS, addRoom, befriend, cleanUp, contacts, dmChannel, makeCollective, me, sendMessage, unfriend } from '../contract/helpers';
import { openRoom, signIn } from './helpers';

// Unread: a room counts on the page, a DM is counted by the backend — a DM never becomes a room badge.

let sara: Page;
let a: { id: string }, d: { id: string; username: string };
let first: Awaited<ReturnType<typeof makeCollective>>, second: Awaited<ReturnType<typeof makeCollective>>;

// the "(N)" in the tab title: every unread message, rooms and DMs together
const titleCount = async (page: Page) => Number((await page.title()).match(/^\((\d+)\)/)?.[1] ?? 0);

test.beforeAll(async ({ browser }) => {
    [a, d] = await Promise.all([me(TAGS.A), me(TAGS.D)]);
    await unfriend(TAGS.D, a.id);   // A and D start as strangers
    [first, second] = await Promise.all([makeCollective(TAGS.A, 'unread', [TAGS.B]), makeCollective(TAGS.A, 'unread', [TAGS.B])]);
    sara = await signIn(browser, TAGS.A);
    await openRoom(sara, first.collective.name, first.room.name);
});

test.afterAll(async () => {
    await sara?.context().close();
    await unfriend(TAGS.D, a.id);
    await cleanUp();
});

test.describe.configure({ mode: 'serial' });

test('a message in a room of another collective shows as a room badge there', async () => {
    // not its first room: opening a collective opens its first room, which reads it
    const side = (await addRoom(TAGS.A, second.collective.id, { name: `side-${Date.now()}` })).body;
    await sendMessage(TAGS.B, side.id, `elsewhere ${Date.now()}`);
    await sara.getByTitle(second.collective.name, { exact: true }).click();
    await expect(sara.getByRole('button', { name: side.name })).toHaveText(/1$/);   // the badge comes last
    await openRoom(sara, first.collective.name, first.room.name);
});

test('a DM from someone who just became a friend counts once, as a contact, not as a room', async () => {
    const before = await titleCount(sara);
    // the page's contact list answers late, so the DM arrives while Sara's page does not know the channel yet
    await sara.route('**/api/dms', async route => { await new Promise(done => setTimeout(done, 1500)); await route.continue(); });
    await befriend(TAGS.D, a.id);
    await sendMessage(TAGS.D, await dmChannel(TAGS.D, a.id), `new friend ${Date.now()} hello`);
    // the DM channel outlives a friendship (§10), so older unread messages may come back with it
    const dmUnread = (await contacts(TAGS.A)).find((c: any) => c.id === d.id).unreadCount;
    await expect.poll(() => titleCount(sara)).toBe(before + dmUnread);
    await sara.waitForTimeout(2000);   // a second count (room badge + contact) would land by now
    expect(await titleCount(sara)).toBe(before + dmUnread);
    await sara.unrouteAll();
});
