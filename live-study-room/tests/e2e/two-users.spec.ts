import { expect, test, type Page } from '@playwright/test';
import { TAGS, befriend, cleanUp, makeCollective, me } from '../contract/helpers';
import { message, openDm, openRoom, send, signIn } from './helpers';

// Two people, two browsers, one backend: what one does, the other sees live.

// a group of the roster ("Online — 2", "Away — 1", …)
const rosterGroup = (page: Page, title: string) => page.locator('section', { has: page.getByRole('heading', { name: new RegExp(`^${title}`) }) });

let sara: Page, omar: Page;
let users: { a: any; b: any };
let setup: Awaited<ReturnType<typeof makeCollective>>;

test.beforeAll(async ({ browser }) => {
    const [a, b] = await Promise.all([me(TAGS.A), me(TAGS.B)]);
    users = { a, b };
    await befriend(TAGS.A, b.id);
    setup = await makeCollective(TAGS.A, 'e2e', [TAGS.B]);
    [sara, omar] = await Promise.all([signIn(browser, TAGS.A), signIn(browser, TAGS.B)]);
});

test.afterAll(async () => {
    await Promise.all([sara?.context().close(), omar?.context().close()]);
    await cleanUp();
});

test.describe.configure({ mode: 'serial' });

test.describe('two users in one room', () => {
    test.beforeAll(async () => {
        await Promise.all([sara, omar].map(page => openRoom(page, setup.collective.name, setup.room.name)));
    });

    test('a message sent by one shows up live for the other', async () => {
        const text = `hello from sara ${Date.now()}`;
        await send(sara, text);
        await expect(message(sara, text)).toBeVisible();
        await expect(message(omar, text)).toBeVisible();
    });

    test('an edit shows up live, marked (edited)', async () => {
        const text = `to edit ${Date.now()}`;
        await send(sara, text);
        await message(sara, text).hover();
        await message(sara, text).getByRole('button', { name: 'Edit' }).click();
        const box = sara.getByRole('textbox', { name: 'Edit message' });
        await box.fill(`${text} fixed`);
        await box.press('Enter');
        await expect(message(omar, `${text} fixed`)).toContainText('(edited)');
    });

    test('a delete removes the message for the other', async () => {
        const text = `to delete ${Date.now()}`;
        await send(sara, text);
        await expect(message(omar, text)).toBeVisible();
        await message(sara, text).hover();
        await message(sara, text).getByRole('button', { name: 'Delete' }).click();
        await sara.getByRole('dialog', { name: 'Delete message' }).getByRole('button', { name: 'Delete' }).click();
        await expect(message(sara, text)).toHaveCount(0);
        await expect(message(omar, text)).toHaveCount(0);
    });

    test('typing in the composer shows "<name> is typing…" to the other', async () => {
        const composer = omar.getByRole('textbox', { name: 'Message' });
        await composer.pressSequentially('hm');
        await expect(sara.getByText(`${users.b.username} is typing…`)).toBeVisible();
        await composer.fill('');
    });

    test('a status change (Status picker) moves the person in the other one\'s roster', async () => {
        await omar.getByTitle('Profile and settings').click();
        const status = omar.getByRole('combobox', { name: 'Status' });
        await status.selectOption('idle');
        await expect(rosterGroup(sara, 'Away').getByText(users.b.username)).toBeVisible();
        await status.selectOption('online');
        await expect(rosterGroup(sara, 'Online').getByText(users.b.username)).toBeVisible();
    });
});

test.describe('direct messages between friends', () => {
    test('a friend opens the DM from Contacts and both exchange messages live', async () => {
        await Promise.all([openDm(sara, users.b.username), openDm(omar, users.a.username)]);
        const hello = `dm hello ${Date.now()}`;
        await send(sara, hello);
        await expect(message(omar, hello)).toBeVisible();
        const answer = `dm answer ${Date.now()}`;
        await send(omar, answer);
        await expect(message(sara, answer)).toBeVisible();
    });
});
