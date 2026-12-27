import { expect, test } from '@playwright/test';

// Start before navigation. The normal planner fixture waits for a ready canvas.
test('a delayed splash keeps its fallback face when the display font arrives', async ({ page }) => {
  const font = Promise.withResolvers<void>();
  const tree = Promise.withResolvers<void>();
  const data = '**/trees/*/data.json';
  await page.route('**/fonts/*', route => font.promise.then(() => route.continue()));
  await page.route(data, route => tree.promise.then(() => route.continue()));
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(10_000);
  await Promise.all([page.waitForRequest(data), page.goto('/', { waitUntil: 'domcontentloaded' })]);

  const title = page.getByRole('status').getByRole('heading');
  await page.clock.runFor(299);
  await expect(title).toBeHidden();
  await page.clock.runFor(1);
  await expect(title).toBeVisible();
  const fallback = await title.evaluate(el => getComputedStyle(el).fontFamily);
  const pending = await page.evaluate(() => Array.from(document.fonts)
    .filter(face => face.status === 'loading').map(face => face.family));
  expect(pending.length).toBeGreaterThan(0);
  for (const family of pending) expect(fallback).not.toContain(family);

  font.resolve();
  const loaded = await page.evaluate(async () => Array.from(await document.fonts.ready)
    .filter(face => face.status === 'loaded').map(face => face.family));
  expect(loaded).toEqual(expect.arrayContaining(pending));
  await page.clock.runFor(32); // Allow two animation frames for a late swap.
  await page.clock.resume();
  await expect(title).toHaveCSS('font-family', fallback);
  tree.resolve();
  await expect(page.locator('canvas')).toBeVisible();
  await expect(title).toBeHidden();
});
