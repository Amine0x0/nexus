import { expect, test, type Page } from '@playwright/test';
import { TAGS, cleanUp, makeCollective, me } from '../contract/helpers';
import { message, openRoom, send, signIn } from './helpers';

// Keyboard use of the dialogs, and the search filter not getting in the way of ↑-to-edit or jump-to-reply.

let sara: Page;
let omar: { username: string };

test.beforeAll(async ({ browser }) => {
    omar = await me(TAGS.B);
    const setup = await makeCollective(TAGS.A, 'dialogs', [TAGS.B]);
    sara = await signIn(browser, TAGS.A);
    await openRoom(sara, setup.collective.name, setup.room.name);
});

test.afterAll(async () => {
    await sara?.context().close();
    await cleanUp();
});

test.describe.configure({ mode: 'serial' });

test('the profile card takes the focus, keeps Tab inside, and Esc closes it and gives the focus back', async () => {
    const card = sara.getByTitle(`Open ${omar.username}'s profile`);
    await card.click();
    const dialog = sara.getByRole('dialog', { name: omar.username });
    const focusInside = dialog.locator(':focus');
    await expect(focusInside).toHaveCount(1);
    for (const key of ['Tab', 'Tab', 'Tab', 'Tab', 'Shift+Tab', 'Shift+Tab', 'Shift+Tab', 'Shift+Tab']) {
        await sara.keyboard.press(key);
        await expect(focusInside, `focus left the dialog after ${key}`).toHaveCount(1);
    }
    await sara.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(card).toBeFocused();
});

test('the delete confirmation focuses Cancel, not Delete', async () => {
    const text = `keep me ${Date.now()}`;
    await send(sara, text);
    await message(sara, text).hover();
    await message(sara, text).getByRole('button', { name: 'Delete' }).click();
    const dialog = sara.getByRole('dialog', { name: 'Delete message' });
    await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();
    await sara.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(message(sara, text)).toBeVisible();
});

test('↑ in the empty composer edits your last message even when the search hides it', async () => {
    const text = `last one ${Date.now()}`;
    await send(sara, text);
    await expect(message(sara, text)).toBeVisible();
    await sara.getByTitle('Search messages').click();
    await sara.getByPlaceholder('Search this room').fill('nothing matches this');
    await expect(message(sara, text)).toHaveCount(0);
    await sara.getByRole('textbox', { name: 'Message' }).press('ArrowUp');
    await expect(sara.getByRole('textbox', { name: 'Edit message' })).toHaveValue(text);
    await expect(sara.getByPlaceholder('Search this room')).toHaveValue('');
    await sara.getByRole('textbox', { name: 'Edit message' }).press('Escape');
    await sara.getByTitle('Close search').click();
});

test('clicking a reply\'s quote jumps to the original even when the search hides it', async () => {
    const original = `original ${Date.now()}`;
    const answer = `answer ${Date.now()}`;
    await send(sara, original);
    await message(sara, original).hover();
    await message(sara, original).getByRole('button', { name: 'Reply' }).click();
    await send(sara, answer);
    // the answer quotes the original, so "the original" is the message with its text that is not the answer
    const originalMessage = message(sara, original).filter({ hasNotText: answer });
    await sara.getByTitle('Search messages').click();
    await sara.getByPlaceholder('Search this room').fill(answer);
    await expect(originalMessage).toHaveCount(0);
    await message(sara, answer).getByRole('button', { name: new RegExp(original) }).click();
    await expect(originalMessage).toBeInViewport();
    await expect(sara.getByPlaceholder('Search this room')).toHaveValue('');
});
