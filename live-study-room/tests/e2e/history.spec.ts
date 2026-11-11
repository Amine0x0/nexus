import { expect, test, type Page } from '@playwright/test';
import { TAGS, befriend, cleanUp, dmChannel, makeCollective, me, sendMessage } from '../contract/helpers';
import { message, openDm, openRoom, signIn } from './helpers';

// History (decision #23): a room or DM opens on its last 50; scrolling to the top loads the 50 before them.

const run = `h${Date.now()}`;
const label = (n: number) => `${run}-${String(n).padStart(3, '0')}`;
// one at a time, so the ids (and the order) follow the numbers
const seed = async (tag: string, channelId: string, count: number) => {
    for (let n = 0; n < count; n++) await sendMessage(tag, channelId, label(n));
};

const articles = (page: Page) => page.locator('article[id^="msg-"]');
// scroll the list to the top; the message that was on top must still be in view once the older page is in
const scrollUpAndKeepAnchor = async (page: Page) => {
    const anchor = await articles(page).first().getAttribute('id');
    const before = await articles(page).count();
    await page.getByRole('log').evaluate(el => { el.scrollTop = 0; });
    await expect.poll(() => articles(page).count()).toBeGreaterThan(before);
    await expect(page.locator(`#${anchor}`)).toBeInViewport();
};

let sara: Page;

test.afterAll(async () => {
    await sara?.context().close();
    await cleanUp();
});

test.describe.configure({ mode: 'serial' });

test('a room loads its 120 messages in pages of 50, oldest first, without moving what you read', async ({ browser }) => {
    const setup = await makeCollective(TAGS.A, 'history');
    await seed(TAGS.A, setup.room.id, 120);
    sara = await signIn(browser, TAGS.A);
    await openRoom(sara, setup.collective.name, setup.room.name);
    await expect(message(sara, label(119))).toBeVisible();
    await expect(articles(sara)).toHaveCount(50);
    await expect(sara.getByText('Scroll up for older messages')).toBeAttached();

    await scrollUpAndKeepAnchor(sara);
    await expect(articles(sara)).toHaveCount(100);
    await scrollUpAndKeepAnchor(sara);
    await expect(articles(sara)).toHaveCount(120);

    // all loaded: the beginning of the room shows, and the list reads oldest first
    await expect(sara.getByRole('heading', { name: `Welcome to #${setup.room.name}` })).toBeVisible();
    const texts = await articles(sara).allInnerTexts();
    expect(texts.map(text => text.match(new RegExp(`${run}-(\\d{3})`))?.[1])).toEqual(Array.from({ length: 120 }, (_, n) => String(n).padStart(3, '0')));
});

test('a DM pages the same way', async () => {
    const b = await me(TAGS.B);
    await befriend(TAGS.A, b.id);
    await seed(TAGS.A, await dmChannel(TAGS.A, b.id), 60);
    await sara.reload();
    await openDm(sara, b.username);
    await expect(message(sara, label(59))).toBeVisible();
    await expect(articles(sara)).toHaveCount(50);
    await expect(message(sara, label(0))).toHaveCount(0);

    await scrollUpAndKeepAnchor(sara);
    await expect(message(sara, label(0))).toHaveCount(1);
});
