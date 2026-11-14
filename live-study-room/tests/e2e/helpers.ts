import { expect, type Browser, type Page } from '@playwright/test';

// Shared steps of the two-user flows.

// Signs in the way the team's login does: the tag sits in localStorage before the page loads.
export const signIn = async (browser: Browser, tag: string) => {
    const context = await browser.newContext();
    await context.addInitScript(t => localStorage.setItem('chatsystem.user-tag-id', t), tag);
    const page = await context.newPage();
    await page.goto('/');
    return page;
};

export const openRoom = async (page: Page, collective: string, room: string) => {
    await page.getByTitle(collective, { exact: true }).click();
    await page.getByRole('button', { name: room }).first().click();
    // the header names the open room (the "Welcome to" banner only shows once the whole history is loaded)
    await expect(page.getByRole('heading', { level: 1, name: room, exact: true })).toBeVisible();
};

export const openDm = async (page: Page, partner: string) => {
    await page.getByRole('tab', { name: /Contacts/ }).click();
    await page.getByRole('button', { name: new RegExp(partner) }).first().click();
    await expect(page.getByRole('heading', { level: 1, name: partner, exact: true })).toBeVisible();
};

export const send = async (page: Page, text: string) => {
    await page.getByRole('textbox', { name: 'Message' }).fill(text);
    await page.getByRole('button', { name: 'Send' }).click();
};

export const message = (page: Page, text: string) => page.locator('article[id^="msg-"]', { hasText: text });
