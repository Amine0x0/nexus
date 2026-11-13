import { expect, test, type Page } from '@playwright/test';
import { CAP_TAGS, TAGS, cleanUp, collectives, dropCollective, join, makeCollective, unique } from '../contract/helpers';
import { signIn } from './helpers';

// Collectives from the page: create, rooms, invite codes, leave, delete, and the cap of 20.

let sara: Page, omar: Page;
const name = unique('collectives');
let code = '';

const menu = async (page: Page, item: string | RegExp) => {
    await page.getByRole('button', { name: 'Collective menu' }).click();
    await page.getByRole('menuitem', { name: item }).click();
};
const dialog = (page: Page, title: string) => page.getByRole('dialog', { name: title });
const members = (page: Page, text: string) => page.getByText(`${text} members`, { exact: true });

test.beforeAll(async ({ browser }) => {
    [sara, omar] = await Promise.all([signIn(browser, TAGS.A), signIn(browser, TAGS.B)]);
    await sara.context().grantPermissions(['clipboard-read', 'clipboard-write']);
});

test.afterAll(async () => {
    await Promise.all([sara?.context().close(), omar?.context().close()]);
    // collectives made from the page are not known to cleanUp()
    const left = (await collectives(TAGS.A)).filter((c: any) => c.name.startsWith('T-collectives'));
    await Promise.all(left.map((c: any) => dropCollective(TAGS.A, c.id)));
    await cleanUp();
});

test.describe.configure({ mode: 'serial' });

test('the owner creates a collective; it opens with #general', async () => {
    await sara.getByRole('button', { name: 'Create collective' }).click();
    await dialog(sara, 'Create collective').getByLabel('Name').fill(name);
    await dialog(sara, 'Create collective').getByRole('button', { name: 'Create' }).click();
    await expect(sara.getByTitle(name, { exact: true })).toBeVisible();
    await expect(members(sara, '1/20')).toBeVisible();
    await expect(sara.getByRole('button', { name: /general/ })).toBeVisible();
});

test('the owner creates a room; voice is coming soon', async () => {
    await menu(sara, 'Create room');
    const box = dialog(sara, 'Create room');
    await expect(box.getByRole('radio', { name: /Voice/ })).toBeDisabled();
    await box.getByLabel('Name').fill('study-hall');
    await box.getByRole('button', { name: 'Create' }).click();
    await expect(sara.getByRole('heading', { name: 'Welcome to #study-hall' })).toBeVisible();
});

test('the owner copies an invite code; the friend joins with it and both see 2/20', async () => {
    await menu(sara, 'Invite people');
    const box = dialog(sara, 'Invite people');
    await expect(box.getByLabel('Invite code')).not.toHaveText('…');
    code = (await box.getByLabel('Invite code').textContent()) ?? '';
    await box.getByRole('button', { name: 'Copy' }).click();
    await expect(box.getByRole('button', { name: 'Copied' })).toBeVisible();
    await box.getByRole('button', { name: 'Close' }).click();

    await omar.getByRole('button', { name: 'Join with code' }).click();
    await dialog(omar, 'Join with code').getByLabel('Invite code').fill(code);
    await dialog(omar, 'Join with code').getByRole('button', { name: 'Join' }).click();
    await expect(omar.getByText(name, { exact: true })).toBeVisible();
    await expect(omar.getByRole('button', { name: /study-hall/ })).toBeVisible();
    await expect(members(omar, '2/20')).toBeVisible();
    await expect(members(sara, '2/20')).toBeVisible();
});

test('a member who is not the owner gets no room controls, only Leave', async () => {
    await omar.getByRole('button', { name: 'Collective menu' }).click();
    await expect(omar.getByRole('menuitem', { name: 'Leave collective' })).toBeVisible();
    await expect(omar.getByRole('menuitem', { name: 'Create room' })).toHaveCount(0);
    await expect(omar.getByRole('menuitem', { name: /Delete/ })).toHaveCount(0);
    await omar.getByRole('button', { name: 'Collective menu' }).click();
});

test('the friend leaves; the owner sees 1/20', async () => {
    await menu(omar, 'Leave collective');
    await dialog(omar, 'Leave collective').getByRole('button', { name: 'Leave' }).click();
    await expect(omar.getByTitle(name, { exact: true })).toHaveCount(0);
    await expect(members(sara, '1/20')).toBeVisible();
});

test('deleting a room and the collective moves the member away live', async () => {
    expect((await join(TAGS.B, code)).status).toBe(201);
    await omar.getByTitle(name, { exact: true }).click();
    await expect(omar.getByRole('button', { name: /study-hall/ })).toBeVisible();

    await menu(sara, 'Delete #study-hall');
    await dialog(sara, 'Delete room').getByRole('button', { name: 'Delete' }).click();
    await expect(omar.getByRole('button', { name: /study-hall/ })).toHaveCount(0);
    await expect(sara.getByRole('heading', { name: 'Welcome to #general' })).toBeVisible();

    await menu(sara, 'Delete collective');
    await expect(dialog(sara, 'Delete collective')).toContainText(`Delete ${name} for everyone? All its rooms and messages go.`);
    await dialog(sara, 'Delete collective').getByRole('button', { name: 'Delete' }).click();
    await expect(omar.getByTitle(name, { exact: true })).toHaveCount(0);
    await expect(omar.getByText(name, { exact: true })).toHaveCount(0);
    await expect(sara.getByTitle(name, { exact: true })).toHaveCount(0);
});

test('a full collective: the join refusal shows inline, the owner sees Full and Invite greyed', async () => {
    test.skip(CAP_TAGS.length < 19, `needs 19 tags in TEST_CAP_TAGS, found ${CAP_TAGS.length}`);
    const full = await makeCollective(TAGS.A, 'collectives-cap', CAP_TAGS.slice(0, 19));

    await omar.getByRole('button', { name: 'Join with code' }).click();
    await dialog(omar, 'Join with code').getByLabel('Invite code').fill(full.code);
    await dialog(omar, 'Join with code').getByRole('button', { name: 'Join' }).click();
    await expect(dialog(omar, 'Join with code').getByRole('alert')).toContainText('is full');
    await expect(omar.getByRole('alert').filter({ hasNotText: 'is full' })).toHaveCount(0);   // no toast

    await sara.getByTitle(full.collective.name, { exact: true }).click();
    await expect(members(sara, '20/20')).toBeVisible();
    await expect(sara.locator('li', { has: sara.getByTitle(full.collective.name, { exact: true }) }).getByText('Full')).toBeVisible();
    await sara.getByRole('button', { name: 'Collective menu' }).click();
    await expect(sara.getByRole('menuitem', { name: /Invite people/ })).toBeDisabled();
    await expect(sara.getByRole('menuitem', { name: /Invite people/ })).toContainText('Collective is full (20/20)');
});
