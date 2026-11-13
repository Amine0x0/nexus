import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { TAGS, api, cleanUp, makeCollective } from '../contract/helpers';
import { message, openRoom, signIn } from './helpers';

// Attachments (ADR 0004, contract §6, §8, §13): send with progress, preview, download, browser checks, delete.

let sara: Page, omar: Page;
let setup: Awaited<ReturnType<typeof makeCollective>>;

// a real 1x1 PNG, so the preview can actually load
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const PDF = Buffer.from('%PDF-1.4\n% attachments e2e\n%%EOF\n');
const pick = (page: Page, files: { name: string; mimeType: string; buffer: Buffer }[]) =>
    page.locator('input[type="file"]').setInputFiles(files);

test.beforeAll(async ({ browser }) => {
    setup = await makeCollective(TAGS.A, 'attach', [TAGS.B]);
    [sara, omar] = await Promise.all([signIn(browser, TAGS.A), signIn(browser, TAGS.B)]);
    await Promise.all([openRoom(sara, setup.collective.name, setup.room.name), openRoom(omar, setup.collective.name, setup.room.name)]);
});

test.afterAll(async () => {
    await Promise.all([sara?.context().close(), omar?.context().close()]);
    await cleanUp();
});

test.describe.configure({ mode: 'serial' });

const text = `with files ${Date.now()}`;
let fileUrls: string[] = [];

test('the picker offers only the allowed extensions', async () => {
    expect(await sara.locator('input[type="file"]').getAttribute('accept')).toBe('.png,.jpg,.jpeg,.gif,.webp,.pdf,.txt,.md,.zip,.docx,.xlsx,.pptx');
});

test('a .exe and an 11 MB file are refused in the browser, named in the message', async () => {
    await pick(sara, [
        { name: 'virus.exe', mimeType: 'application/octet-stream', buffer: Buffer.from('MZ') },
        { name: 'huge.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(11 * 1024 * 1024) },
    ]);
    await expect(sara.getByRole('alert')).toContainText('virus.exe');
    await expect(sara.getByRole('alert')).toContainText('huge.pdf');
    await expect(sara.getByRole('button', { name: /^Remove / })).toHaveCount(0);
});

test('A sends an image and a pdf with text: one progress bar, then the message', async () => {
    // hold the request a moment so the bar is visible before the server answers
    await sara.route('**/api/rooms/*/messages', async route => {
        if (route.request().method() !== 'POST') return route.continue();
        await new Promise(resolve => setTimeout(resolve, 800));
        await route.continue();
    });
    await pick(sara, [
        { name: 'dot.png', mimeType: 'image/png', buffer: PNG },
        { name: 'notes.pdf', mimeType: 'application/pdf', buffer: PDF },
    ]);
    await sara.getByRole('textbox', { name: 'Message' }).fill(text);
    const answer = sara.waitForResponse(response => response.url().includes('/messages') && response.request().method() === 'POST');
    await sara.getByRole('button', { name: 'Send' }).click();
    await expect(sara.getByRole('progressbar', { name: 'Uploading files' })).toHaveCount(1);
    const sent = await (await answer).json();
    fileUrls = sent.attachments.map((file: { url: string }) => file.url);
    await expect(message(sara, text)).toBeVisible();
    await expect(sara.getByRole('progressbar')).toHaveCount(0);
    await expect(sara.getByRole('button', { name: /^Remove / })).toHaveCount(0);   // the composer emptied
    await sara.unroute('**/api/rooms/*/messages');
});

test('B sees the image preview live and downloads the pdf with the same bytes', async () => {
    const image = message(omar, text).getByRole('img', { name: 'dot.png' });
    await expect(image).toBeVisible();
    expect(await image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1);
    const download = omar.waitForEvent('download');
    await message(omar, text).getByRole('link', { name: /notes\.pdf/ }).click();
    const file = await download;
    expect(file.suggestedFilename()).toBe('notes.pdf');
    expect(await readFile(await file.path())).toEqual(PDF);
});

test('B opens the big preview of the image', async () => {
    await message(omar, text).getByRole('button', { name: 'dot.png' }).click();
    await expect(omar.getByRole('dialog', { name: 'dot.png' })).toBeVisible();
    await omar.keyboard.press('Escape');
    await expect(omar.getByRole('dialog')).toHaveCount(0);
});

test('A deletes the message: B loses it and its files answer 404', async () => {
    expect(fileUrls).toHaveLength(2);
    await message(sara, text).hover();
    await message(sara, text).getByRole('button', { name: 'Delete' }).click();
    await sara.getByRole('dialog', { name: 'Delete message' }).getByRole('button', { name: 'Delete' }).click();
    await expect(message(omar, text)).toHaveCount(0);
    for (const url of fileUrls) expect((await api(TAGS.B, 'GET', url)).status).toBe(404);
});

test('a failed send keeps the files in the composer and says why', async () => {
    await sara.route('**/api/rooms/*/messages', route => route.request().method() === 'POST'
        ? route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ statusCode: 400, message: 'dot.png: refused for the test' }) })
        : route.continue());
    await pick(sara, [{ name: 'dot.png', mimeType: 'image/png', buffer: PNG }]);
    await sara.getByRole('button', { name: 'Send' }).click();
    await expect(sara.getByRole('alert')).toContainText('dot.png: refused for the test');
    await expect(sara.getByRole('button', { name: 'Remove dot.png' })).toBeVisible();
    await sara.unroute('**/api/rooms/*/messages');
    await sara.getByRole('button', { name: 'Remove dot.png' }).click();
});
