import { expect, type Page } from '@playwright/test';
import { tapJewelNode, test } from './planner';

test.use({ viewport: { width: 360, height: 760 }, isMobile: true, hasTouch: true });

function tapSteadfast(page: Page) {
  return tapJewelNode(page, 'Steadfast Resolve');
}

test('cold jewel preview keeps touch targets aligned through rotation and sheet resizing', async ({ page }) => {
  // Chromium reports skipped deliveries as window errors without a JS exception.
  await page.addInitScript(() => {
    window.addEventListener('error', event => {
      if (event.message.includes('ResizeObserver')) console.error(event.message);
    });
  });
  await page.goto('/index.html#heroic-tragedy-955');
  const seed = page.getByLabel('Jewel seed');
  const tip = page.getByRole('region', { name: 'Node inspection' });
  await expect(seed).toHaveValue('955');
  await seed.tap();
  await page.setViewportSize({ width: 360, height: 580 });
  await expect(seed).toBeFocused();
  await tapSteadfast(page);
  await expect(tip).toContainText('Scorched Earth');
  await expect(seed).not.toBeFocused();
  await tip.getByRole('button', { name: 'Dismiss node inspection' }).tap();
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(page.getByRole('button', { name: 'Preview jewel' })).toBeVisible();
  await tapJewelNode(page, 'Colossal Shield');
  await expect(tip).toContainText('Replaces Colossal Shield');
  await tip.getByRole('button', { name: 'Dismiss node inspection' }).tap();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Collapse jewel panel' }).tap();
  await tapSteadfast(page);
  await expect(tip).toContainText('Scorched Earth');
  await tip.getByRole('button', { name: 'Dismiss node inspection' }).tap();
  await page.getByRole('button', { name: 'Expand jewel panel' }).tap();
  await expect(seed).toHaveValue('955');
  await expect(page.getByLabel('Jewel socket')).toHaveValue('45196');
});

for (const { seed, name, stat, folded } of [
  { seed: '955', name: 'Scorched Earth', stat: '40% increased Fire Damage', folded: false },
  { seed: '79', name: 'Unfiltered Brutality', stat: '8% increased Attack Damage per 10 Tribute', folded: true },
]) {
  test('touch inspection survives release for ' + name, async ({ page }) => {
    const tap = (name: string) => page.getByRole('button', { name, exact: true }).tap();
    await tap('Open build controls');
    await tap('Timeless jewels');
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

test('touching the preview tree ends numeric seed entry until the field is tapped again', async ({ page }) => {
  for (const name of ['Open build controls', 'Timeless jewels']) {
    await page.getByRole('button', { name, exact: true }).tap();
  }
  const seed = page.getByLabel('Jewel seed');
  await seed.tap();
  await seed.pressSequentially('955');
  await expect(seed).toBeFocused();
  await tapSteadfast(page);
  const tip = page.getByRole('region', { name: 'Node inspection' });
  await expect(tip).toContainText('Scorched Earth');
  await expect(seed).not.toBeFocused({ timeout: 1000 });
  await tapJewelNode(page, 'Colossal Shield');
  await expect(tip).toContainText('Replaces Colossal Shield');
  await expect(seed).not.toBeFocused();
  await tip.getByRole('button', { name: 'Dismiss node inspection' }).tap();
  await expect(seed).toHaveValue('955');
  await seed.tap();
  await expect(seed).toBeFocused();
});

test('touch can target before entering a seed and inspect the resulting trial without changing it', async ({ page }) => {
  const tap = (name: string) => page.getByRole('button', { name, exact: true }).tap();
  await tap('Open build controls');
  await tap('Timeless jewels');
  await tap('Find seeds');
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
  // Some system fonts wrap the title at 320px. Exercise that layout on every platform.
  const wrap = await page.addStyleTag({ content: '.node-tooltip-title span { max-width: 8em; }' });
  await expect(tip.getByRole('button', { name: 'Find seeds for this position' })).toBeInViewport({ ratio: 1 });
  await wrap.evaluate(el => { el.parentNode?.removeChild(el); });
  await tapJewelNode(page, 'Colossal Shield');
  await expect(tip).toContainText('Replaces Colossal Shield');
  await page.getByRole('button', { name: 'Back to build' }).tap();
  await expect(tip).toHaveCount(0);
  await page.getByRole('button', { name: 'Open build controls' }).tap();
  await expect(page.getByRole('button', { name: 'Undo' })).toBeDisabled();
});

test('tree tooltip strikes only replaced stats and preserves additive Tribute', async ({ page }) => {
  await page.goto('/#undying-hate-79');
  await expect(page.getByLabel('Jewel seed')).toHaveValue('79');
  await tapSteadfast(page);
  const tip = page.getByRole('region', { name: 'Node inspection' });
  const replaced = tip.locator('s');
  await expect(replaced).toHaveCount(1);
  await expect(replaced).toContainText('You cannot be Light Stunned');
  await expect(replaced).toHaveCSS('text-decoration-line', 'line-through');
  const effect = tip.getByText('8% increased Attack Damage per 10 Tribute', { exact: true });
  await expect(replaced).not.toHaveCSS('color', await effect.evaluate(el => getComputedStyle(el).color));
  await tip.getByRole('button', { name: 'Dismiss node inspection' }).tap();
  await tapJewelNode(page, 'Attribute 63114');
  await expect(tip).toContainText('Added to Attribute');
  await expect(tip).toContainText('+3 to Tribute');
  await expect(tip).toContainText('+5 to any Attribute');
  await expect(replaced).toHaveCount(0);
});
