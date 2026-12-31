import { expect, type Page } from '@playwright/test';
import { test } from './planner';

test.use({ viewport: { width: 360, height: 760 }, isMobile: true, hasTouch: true });

async function tapSteadfast(page: Page) {
  const panel = page.getByRole('region', { name: 'Timeless jewels' });
  const { width } = (await page.locator('canvas').boundingBox())!;
  const top = (await panel.boundingBox())!.y;
  // Steadfast Resolve relative to socket 45196 in tree 1.0.1.
  const scale = Math.min(width, top) / (1260 * 2.35);
  await page.touchscreen.tap(width / 2 - 422.63 * scale, top / 2 + 413 * scale);
}

for (const { seed, name, stat, folded } of [
  { seed: '955', name: 'Scorched Earth', stat: '40% increased Fire Damage', folded: false },
  { seed: '79', name: 'Unfiltered Brutality', stat: '8% increased Attack Damage per 10 Tribute', folded: true },
]) {
  test('touch inspection survives release for ' + name, async ({ page }) => {
    const tap = (name: string) => page.getByRole('button', { name, exact: true }).tap();
    await tap('Open build controls');
    await tap('Timeless jewels');
    await tap('I have a jewel');
    if (seed === '79') await page.getByLabel('Timeless jewel type').selectOption('uh');
    await page.getByLabel('Jewel seed').fill(seed);
    await expect(page.locator('.tj-changes summary').filter({ hasText: 'Steadfast Resolve' })).toContainText(name);
    if (folded) await tap('Collapse jewel panel');
    await expect(page.getByRole('button', { name: folded ? 'Expand jewel panel' : 'Collapse jewel panel' })).toBeVisible();
    await tapSteadfast(page);
    const tip = page.getByRole('region', { name: 'Node inspection' });
    // A flash during pointerdown must not satisfy the assertion.
    await page.waitForTimeout(500);
    await expect(tip).toBeVisible({ timeout: 1000 });
    await expect(tip.getByText(name, { exact: true })).toBeInViewport({ ratio: 1 });
    await expect(tip.getByText(stat, { exact: true })).toBeInViewport({ ratio: 1 });
    await expect(tip).not.toContainText('Tap again to allocate');
    expect(await tip.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await expect(tip).toContainText('Replaces Steadfast Resolve');
    await expect(tip.getByRole('button', { name: 'Find seeds for this position' })).toBeInViewport();
    await expect(page.locator('.tj-target')).toHaveCount(0);
    await expect(page.getByRole('button', { name: folded ? 'Expand jewel panel' : 'Collapse jewel panel' })).toBeVisible();
    await tap('Dismiss node inspection');
    await expect(tip).toHaveCount(0);
    await tapSteadfast(page);
    await expect(tip).toContainText(stat);
    // Clear space between the socket and the next branch at this zoom.
    const top = (await page.getByRole('region', { name: 'Timeless jewels' }).boundingBox())!.y;
    await page.touchscreen.tap(210, top / 2);
    await expect(tip).toHaveCount(0);
    await tapSteadfast(page);
    await expect(tip).toContainText(stat);
    await page.keyboard.press('Escape');
    await expect(tip).toHaveCount(0);
    if (folded) await tap('Expand jewel panel');
    await expect(page.getByLabel('Jewel seed')).toHaveValue(seed);
    await expect(page.getByLabel('Jewel socket')).toHaveValue('45196');
    await tap('Back to build');
    await expect(page.getByRole('button', { name: 'Undo' })).toBeDisabled();
  });
}

test('touch can target before entering a seed and inspect the resulting trial without changing it', async ({ page }) => {
  const tap = (name: string) => page.getByRole('button', { name, exact: true }).tap();
  await tap('Open build controls');
  await tap('Timeless jewels');
  await tap('Find a jewel with specific effects');
  await tapSteadfast(page);
  await expect(page.locator('.tj-target')).toContainText('Steadfast Resolve');
  await tap('Choose Scorched Earth');
  await expect(page.getByText('373 matching seeds')).toBeVisible();
  await tap('Next seed');
  await expect(page.getByRole('button', { name: 'View seed 122' })).toBeVisible();
  await tapSteadfast(page);
  const tip = page.getByRole('region', { name: 'Node inspection' });
  await expect(tip).toContainText('Scorched Earth');
  await tap('Dismiss node inspection');
  await expect(page.getByRole('button', { name: 'View seed 122' })).toBeVisible();
  await expect(page.locator('.tj-target')).toHaveCount(0);
});

test('320px inspection fits both effects, switches nodes and closes on Back to build', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/#undying-hate-79');
  await expect(page.getByLabel('Jewel seed')).toHaveValue('79');
  await tapSteadfast(page);
  const tip = page.getByRole('region', { name: 'Node inspection' });
  await expect(tip.getByText('Unfiltered Brutality')).toBeInViewport({ ratio: 1 });
  await expect(tip.getByText('1% increased damage taken per 10 Tribute')).toBeInViewport({ ratio: 1 });
  await expect(tip.getByRole('button', { name: 'Find seeds for this position' })).toBeInViewport({ ratio: 1 });
  const top = (await page.getByRole('region', { name: 'Timeless jewels' }).boundingBox())!.y;
  await page.touchscreen.tap(160, top / 2 + 493 * top / (1260 * 2.35));
  await expect(tip).toContainText('Replaces Colossal Shield');
  await page.getByRole('button', { name: 'Back to build' }).tap();
  await expect(tip).toHaveCount(0);
  await page.getByRole('button', { name: 'Open build controls' }).tap();
  await expect(page.getByRole('button', { name: 'Undo' })).toBeDisabled();
});
