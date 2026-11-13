import { expect, test, type Page } from '@playwright/test';
import { TAGS, cleanUp, makeCollective, me, sendMessage } from '../contract/helpers';
import { message, openRoom, send, signIn } from './helpers';

// Replies and reactions on the real contract (decision #15, §6–§7): what one does, the other sees live.

let sara: Page, omar: Page;
let omarName: string;
let setup: Awaited<ReturnType<typeof makeCollective>>;

test.beforeAll(async ({ browser }) => {
    omarName = (await me(TAGS.B)).username;
    setup = await makeCollective(TAGS.A, 'replies', [TAGS.B]);
    [sara, omar] = await Promise.all([signIn(browser, TAGS.A), signIn(browser, TAGS.B)]);
    await Promise.all([sara, omar].map(page => openRoom(page, setup.collective.name, setup.room.name)));
});

test.afterAll(async () => {
    await Promise.all([sara?.context().close(), omar?.context().close()]);
    await cleanUp();
});

test.describe.configure({ mode: 'serial' });

const original = `original ${Date.now()}`;
const reply = `reply ${Date.now()}`;
const chip = (page: Page, text: string) => message(page, text).getByTitle(/Remove your reaction|React too/);
const reactThumbsUp = async (page: Page, text: string) => {
    await message(page, text).hover();
    await message(page, text).getByRole('button', { name: 'Add reaction' }).click();
    await message(page, text).getByTitle('Gestures').click();
    await message(page, text).getByRole('button', { name: '👍', exact: true }).last().click();   // the first is the Gestures tab
};

test('a reply shows its quote live, and clicking the quote flashes the original', async () => {
    await sendMessage(TAGS.B, setup.room.id, original);
    await expect(message(sara, original)).toBeVisible();
    await message(sara, original).hover();
    await message(sara, original).getByRole('button', { name: 'Reply' }).click();
    await send(sara, reply);

    const quote = message(omar, reply).getByTitle('Jump to the original message');
    await expect(quote).toContainText(omarName);
    await expect(quote).toContainText(original);
    await quote.click();
    await expect(omar.locator('article[id^="msg-"]').filter({ hasText: original }).filter({ hasNotText: reply })).toHaveClass(/bg-primary-c\/15/);
});

test('reactions count live; "mine" is highlighted only for whoever reacted', async () => {
    await reactThumbsUp(omar, reply);
    await expect(chip(sara, reply)).toHaveText(/👍\s*1/);
    await expect(chip(sara, reply)).toHaveAttribute('title', 'React too');

    await chip(sara, reply).click();
    await expect(chip(sara, reply)).toHaveText(/👍\s*2/);
    await expect(chip(sara, reply)).toHaveAttribute('title', 'Remove your reaction');
    await expect(chip(omar, reply)).toHaveText(/👍\s*2/);

    await chip(omar, reply).click();
    await expect(chip(sara, reply)).toHaveText(/👍\s*1/);
    await expect(chip(sara, reply)).toHaveAttribute('title', 'Remove your reaction');
    await expect(chip(omar, reply)).toHaveText(/👍\s*1/);
    await expect(chip(omar, reply)).toHaveAttribute('title', 'React too');
});

test('a quote whose original is not loaded yet says so, and works once older messages are in', async () => {
    const old = await sendMessage(TAGS.B, setup.room.id, `far back ${Date.now()}`);
    for (let n = 0; n < 50; n++) await sendMessage(TAGS.B, setup.room.id, `filler ${n}`);
    const late = `late reply ${Date.now()}`;
    await sendMessage(TAGS.A, setup.room.id, late, { replyToId: old.body.id });
    await sara.reload();
    await openRoom(sara, setup.collective.name, setup.room.name);
    await expect(message(sara, late).getByTitle(/Original message is not loaded/)).toBeDisabled();

    await sara.getByRole('log').evaluate(el => { el.scrollTop = 0; });
    await expect(message(sara, late).getByTitle('Jump to the original message')).toBeEnabled();
});
