import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const routes = [
  ['Home', '/'], ['Research', '/research/'], ['Architecture', '/architecture/'],
  ['Mathematics', '/mathematics/'], ['AFPI Lab', '/lab/'], ['Applications', '/applications/'],
  ['Publications', '/publications/'], ['Book', '/book/'], ['About', '/about/'],
];

test('each menu item loads a page with content and an active navigation link', async ({ page, isMobile }) => {
  await page.goto('/');
  for (const [label, path] of routes) {
    if (isMobile) await page.getByRole('button', { name: 'Open navigation' }).click();
    await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: label, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(path === '/' ? '/$' : path + '$'));
    await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('#primary-nav [aria-current="page"]')).toHaveText(label);
    if (isMobile) await expect(page.getByRole('button', { name: 'Open navigation' })).toHaveAttribute('aria-expanded','false');
    expect(await page.locator('body').evaluate(element => element.scrollWidth <= window.innerWidth + 2)).toBe(true);
  }
});

test('keyboard can enter and close mobile navigation', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Mobile navigation control only.');
  await page.goto('/');
  const button = page.getByRole('button', { name: 'Open navigation' });
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Home', exact: true })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(button).toBeFocused();
  await expect(button).toHaveAttribute('aria-expanded', 'false');
});

test('real PDF opens, changes pages, searches, expands and downloads', async ({ page, request }) => {
  await page.addInitScript(() => Object.defineProperty(Element.prototype, 'requestFullscreen', { configurable: true, value: undefined }));
  const publicFile = await request.get('/research/AFPI_Research_Paper_Parth_Angare.pdf');
  expect(publicFile.ok()).toBe(true);
  const bytes = await publicFile.body();
  expect(bytes.subarray(0, 5).toString()).toBe('%PDF-');
  await page.goto('/publications/');
  await page.getByRole('button', { name: 'Read Online' }).click();
  const next = page.getByRole('button', { name: 'Next page' });
  await expect(next).toBeEnabled({ timeout: 15000 });
  await next.click();
  await expect(page.getByRole('spinbutton', { name: 'Page number' })).toHaveValue('2');
  await page.getByRole('button', { name: 'Previous page' }).click();
  await expect(page.getByRole('spinbutton', { name: 'Page number' })).toHaveValue('1');
  await page.getByRole('button', { name: 'Zoom in' }).click();
  await expect(page.getByRole('button', { name: 'Reset zoom to fit width' })).toHaveText('125%');
  await page.getByRole('button', { name: 'Thumbnails' }).click();
  await expect(page.getByRole('navigation', { name: 'Page thumbnails' }).getByRole('button', { name: 'Page 2', exact: true })).toBeVisible();
  await page.getByRole('searchbox', { name: 'Search within PDF' }).fill('forensic');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page.getByText(/^[1-9]\d* matching pages?$/)).toBeVisible();
  await page.getByRole('button', { name: 'Open Full Screen' }).click();
  const dialog = page.getByRole('dialog', { name: 'Research PDF viewer' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Exit Full Screen' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Open Full Screen' })).toBeFocused();
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#pdf-reader-panel').getByRole('link', { name: 'Download PDF' }).click()]);
  expect(download.suggestedFilename()).toBe('AFPI_Research_Paper_Parth_Angare.pdf');
  expect(await readFile(await download.path())).toEqual(bytes);
});

test('the architecture inspector works without WebGL', async ({ page }) => {
  await page.goto('/architecture/');
  await page.getByRole('button', { name: '2D Diagram' }).click();
  const flow = page.getByRole('list', { name: 'Two-dimensional architecture workflow' });
  await expect(flow).toBeVisible();
  const target = flow.getByRole('button').nth(3);
  await target.click();
  await expect(target).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('combobox', { name: 'Inspect a layer' })).toHaveValue('3');
});

test('book page trusts the server release contract in a different visitor timezone', async ({ page }) => {
  const launch = Date.parse('2027-02-01T00:00:00+05:30');
  await page.clock.install({ time: new Date(launch - 3_600_000) });
  await page.route('**/api/book-release/', route => route.fulfill({
    json: { state: 'scheduled', serverNow: launch - 3_600_000 },
  }));
  await page.goto('/book/');
  await expect(page.getByText('Coming February 1, 2027')).toBeVisible();
  await expect(page.getByRole('link', { name: /Download Book|Read the Book/ })).toHaveCount(0);
  await page.unroute('**/api/book-release/');
  await page.route('**/api/book-release/', route => route.fulfill({ json: { state: 'missing', serverNow: launch } }));
  await page.reload();
  await expect(page.getByText('Publication file is awaiting release.')).toBeVisible();
  await expect(page.getByRole('group', { name: 'Time remaining until the scheduled book launch' })).toHaveCount(0);
  await page.unroute('**/api/book-release/');
  await page.route('**/api/book-release/', route => route.fulfill({ json: { state: 'ready', serverNow: launch, kind: 'pdf' } }));
  await page.reload();
  await expect(page.getByRole('link', { name: 'Download Book (PDF)' })).toHaveAttribute('href', '/api/book-release/download/');
});

test('synthetic demonstration reaches human review in the live lab UI', async ({ page }) => {
  await page.goto('/lab/');
  await expect(page.getByRole('button', { name: 'Start Demonstration' })).toBeVisible({ timeout: 15000 });
  const activeCase = page.getByRole('combobox').first();
  await activeCase.selectOption({ label: (await activeCase.locator('option').last().textContent()).trim() });
  await page.getByRole('button', { name: 'Start Demonstration' }).click();
  await expect(page.getByRole('button', { name: 'Open Human Review' })).toBeVisible({ timeout: 15000 });
  await page.getByRole('button', { name: 'Open Human Review' }).click();
  await expect(page.getByRole('heading', { name: /Human Review/i }).first()).toBeVisible();
});

test('math explorer computes known SHA-256 vectors and updates after a change', async ({ page }) => {
  await page.goto('/mathematics/');
  await page.getByLabel('Reference text').fill('abc');
  await page.getByLabel('Current text').fill('abc');
  const compare = page.getByRole('button', { name: 'Compare SHA-256' });
  await compare.click();
  await expect(page.getByText('Digests match', { exact: false })).toBeVisible();
  await expect(page.getByText('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad', { exact: true })).toHaveCount(2);
  await page.getByLabel('Current text').fill('abcd');
  await compare.click();
  await expect(page.getByText('Digests differ', { exact: false })).toBeVisible();
});

test('the production server supplies security headers and an actual social image', async ({ request }) => {
  const home = await request.get('/');
  expect(home.ok()).toBe(true);
  expect(home.headers()['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(home.headers()['strict-transport-security']).toContain('max-age=');
  const image = await request.get('/opengraph-image/');
  expect(image.ok()).toBe(true);
  expect(image.headers()['content-type']).toContain('image/png');
  expect((await image.body()).subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  const status = await request.get('/api/book-release/');
  expect(status.headers()['cache-control']).toContain('no-store');
  const release = await status.json();
  if (release.state === 'scheduled') {
    const download = await request.get('/api/book-release/download/', { maxRedirects: 0 });
    if (Date.now() < Date.parse('2027-02-01T00:00:00+05:30')) expect(download.status()).toBe(404);
  }
});

