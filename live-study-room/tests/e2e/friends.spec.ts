import { expect, test, type Page } from '@playwright/test';
import { TAGS, cleanUp, makeCollective, me, unfriend } from '../contract/helpers';
import { message, openDm, openRoom, send, signIn } from './helpers';

// Friends (ADR 0005): added and removed from the Profile card, and both pages see it live.
// A and D start as strangers; the test makes and ends the friendship itself, so it ends as it began.

type Person = { id: string; username: string };
let sara: Page, youssef: Page;
let a: Person, d: Person;
let setup: Awaited<ReturnType<typeof makeCollective>>;

const profileCard = (page: Page, person: Person) => page.getByRole('dialog', { name: person.username });
const openProfile = async (page: Page, person: Person) => {
    await page.getByTitle(`Open ${person.username}'s profile`).click();
    return profileCard(page, person);
};
const contactRow = (page: Page, person: Person) => page.getByRole('tabpanel').getByRole('button', { name: new RegExp(person.username) });
const showContacts = (page: Page) => page.getByRole('tab', { name: /Contacts/ }).click();

test.beforeAll(async ({ browser }) => {
    [a, d] = await Promise.all([me(TAGS.A), me(TAGS.D)]);
    await unfriend(TAGS.A, d.id);   // whatever an earlier run left
    setup = await makeCollective(TAGS.A, 'friends', [TAGS.D]);
    [sara, youssef] = await Promise.all([signIn(browser, TAGS.A), signIn(browser, TAGS.D)]);
    await Promise.all([sara, youssef].map(page => openRoom(page, setup.collective.name, setup.room.name)));
});

test.afterAll(async () => {
    await Promise.all([sara?.context().close(), youssef?.context().close()]);
    await unfriend(TAGS.A, d.id);
    await cleanUp();
});

test.describe.configure({ mode: 'serial' });

test('a stranger\'s profile offers Add friend and no Message', async () => {
    const card = await openProfile(sara, d);
    await expect(card.getByRole('button', { name: 'Add friend' })).toBeVisible();
    await expect(card.getByRole('button', { name: 'Message' })).toHaveCount(0);
});

test('Add friend: both see each other in Contacts live, and Message appears', async () => {
    const card = profileCard(sara, d);
    await card.getByRole('button', { name: 'Add friend' }).click();
    await expect(card.getByRole('button', { name: 'Remove friend' })).toBeVisible();
    await expect(card.getByRole('button', { name: 'Message' })).toBeVisible();
    await showContacts(youssef);
    await expect(contactRow(youssef, a)).toBeVisible();
});

test('Message opens the DM, and both exchange messages live', async () => {
    await profileCard(sara, d).getByRole('button', { name: 'Message' }).click();
    await expect(sara.getByRole('heading', { name: `Welcome to ${d.username}` })).toBeVisible();
    await openDm(youssef, a.username);
    const hello = `friends hello ${Date.now()}`;
    await send(sara, hello);
    await expect(message(youssef, hello)).toBeVisible();
});

test('Remove friend asks in plain words; then both lose the contact and Message, and the open DM closes', async () => {
    await openRoom(sara, setup.collective.name, setup.room.name);
    // leaving the DM must not load it again: that call would be refused now (403) and show an error
    const refused: string[] = [];
    youssef.on('response', response => { if (response.status() === 403) refused.push(response.url()); });
    const card = await openProfile(sara, d);
    await card.getByRole('button', { name: 'Remove friend' }).click();
    await expect(card).toContainText(`Remove ${d.username} from your friends? You won't be able to message each other.`);
    await expect(card.getByRole('button', { name: 'Cancel' })).toBeFocused();
    await card.getByRole('button', { name: 'Remove', exact: true }).click();
    await expect(card.getByRole('button', { name: 'Add friend' })).toBeVisible();
    await expect(card.getByRole('button', { name: 'Message' })).toHaveCount(0);
    await sara.keyboard.press('Escape');
    await showContacts(sara);
    await expect(contactRow(sara, d)).toHaveCount(0);

    // Youssef had the DM open: it closes on his side too, and Sara is no longer his contact
    await expect(youssef.getByRole('heading', { name: `Welcome to #${setup.room.name}` })).toBeVisible();
    await expect(contactRow(youssef, a)).toHaveCount(0);
    await youssef.waitForLoadState('networkidle');
    expect(refused).toEqual([]);
    const youssefCard = await openProfile(youssef, a);
    await expect(youssefCard.getByRole('button', { name: 'Add friend' })).toBeVisible();
    await expect(youssefCard.getByRole('button', { name: 'Message' })).toHaveCount(0);
});
