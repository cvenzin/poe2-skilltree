import { expect, type Page } from '@playwright/test';
import { test } from './planner';

async function open(page: Page, mobile = false) {
  if (mobile) await page.getByRole('button', { name: 'Open build controls' }).tap();
  const button = page.getByRole('button', { name: 'Timeless jewels', exact: true });
  if (mobile) await button.tap();
  else await button.click();
}

async function fits(page: Page) {
  const panel = page.getByRole('region', { name: 'Timeless jewels' });
  expect(await panel.evaluate(el => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().bottom <= innerHeight + 1)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
}

test('first goal opens the finder, returning users can revisit it and broad searches stay manual', async ({ page }) => {
  await open(page);
  const goal = page.getByRole('button', { name: 'Find a jewel with specific effects' });
  await goal.click();
  await expect(page.getByLabel('Notable or stat')).toBeFocused();
  await page.getByLabel('Search in').selectOption('all');
  const workers: string[] = [];
  page.on('worker', worker => workers.push(worker.url()));
  await page.getByRole('button', { name: /Try 2 × Scorched Earth/ }).click();
  await expect(page.getByRole('button', { name: 'Find matching seeds' })).toBeEnabled();
  await page.getByRole('button', { name: 'Collapse jewel panel' }).click();
  await page.getByRole('button', { name: 'Expand jewel panel' }).click();
  expect(workers).toEqual([]);
  await page.getByRole('button', { name: 'Back to build' }).click();
  await page.reload();
  await open(page);
  await expect(page.getByLabel('Jewel seed')).toBeVisible();
  await expect(goal).toHaveCount(0);
  await page.getByRole('button', { name: 'Choose a goal' }).click();
  await expect(goal).toBeVisible();
  await page.getByRole('button', { name: 'I have a jewel' }).click();
  await expect(page.getByLabel('Jewel seed')).toBeFocused();
  await page.getByLabel('Jewel seed').fill('955');
  const best = page.getByRole('button', { name: 'Find best socket' });
  await best.press('Enter');
  await expect(page.getByLabel('Desired notable or stat')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(best).toBeFocused();
});

test('fixed seed ranks allocated desired effects and previews alternatives without spending points', async ({ page }) => {
  await page.goto('/#heroic-tragedy-955');
  await page.getByRole('button', { name: 'Save to build' }).click();
  const canvas = page.locator('canvas');
  const panel = (await page.getByRole('region', { name: 'Build planner' }).boundingBox())!;
  const { width, height } = (await canvas.boundingBox())!;
  const position = { x: (width + panel.x + panel.width) / 2, y: height / 2 };
  await canvas.hover({ position });
  await expect(page.getByRole('region', { name: 'Node inspection' })).toContainText('Planned');
  await canvas.click({ position });
  await page.getByRole('dialog', { name: 'New attribute nodes' }).getByRole('button', { name: /^Strength/ }).click();
  const saved = page.getByRole('button', { name: /Heroic Tragedy 955/ });
  await saved.click();
  const before = Date.now();
  await page.getByRole('button', { name: 'Find best socket' }).click();
  const filter = page.getByRole('searchbox', { name: 'Desired notable or stat' });
  await filter.fill('Scorched Earth');
  const cards = page.locator('.tj-card');
  await expect(cards.first()).toContainText('Lasting Trauma');
  expect(Date.now() - before).toBeLessThan(5000);
  await expect(cards.first()).toContainText('1 allocated');
  await expect(cards.first()).toContainText('Socket allocated');
  await expect(cards.first()).toContainText('2 × Scorched Earth');
  await expect(cards).toHaveCount(5);
  await page.getByRole('button', { name: 'More sockets' }).click();
  await expect(cards).toHaveCount(10);
  await filter.fill('unobtainable bonus');
  await expect(page.getByText(/No matches. Try another stat/)).toBeVisible();
  await filter.fill('Scorched Earth');
  const alternate = cards.nth(1);
  await expect(alternate).toContainText(/\+\d+ Main/);
  const key = await alternate.locator('small').innerText();
  await alternate.click();
  await expect(page.getByLabel('Jewel socket')).toHaveValue(key);
  await expect(page.getByLabel('Jewel seed')).toHaveValue('955');
  await expect(page.locator('.tj-hit').first()).toBeVisible();
  await page.getByRole('button', { name: 'Back to build' }).click();
  await saved.click();
  await expect(page.getByLabel('Jewel socket')).toHaveValue('45196');
  await expect(page.getByText('Socket · Allocated')).toBeVisible();
});

test('exact search displays a bounded keyboard grid, restores input, and drops stale trials', async ({ page }) => {
  await page.goto('/#heroic-tragedy-955');
  await page.getByRole('button', { name: 'Find seeds', exact: true }).click();
  const target = page.getByLabel('Target notable');
  await target.selectOption('26479');
  await page.getByRole('button', { name: 'Choose Scorched Earth' }).click();
  await expect(page.getByText('373 matching seeds')).toBeVisible();
  const grid = page.locator('.tj-instant .tj-grid button');
  await expect(grid).toHaveCount(8);
  await expect(grid.first()).toHaveText('102');
  await grid.first().focus();
  await page.keyboard.press('ArrowRight');
  await expect(grid.nth(1)).toBeFocused();
  await expect(page.getByRole('button', { name: 'View seed 122' })).toBeVisible();
  await page.keyboard.press('PageDown');
  await expect(grid.nth(1)).toBeFocused();
  await expect(page.locator('.tj-instant .tj-browse')).toContainText('10 of 373');
  await expect(grid.first()).toHaveText('352');
  await page.keyboard.press('End');
  await expect(grid.last()).toHaveAttribute('aria-pressed', 'true');
  await expect(grid).toHaveCount(5);
  await page.keyboard.press('Home');
  await expect(grid.first()).toBeFocused();
  await page.getByRole('button', { name: 'Back to 955' }).click();
  await expect(page.getByLabel('Jewel seed')).toHaveValue('955');
  await page.getByRole('button', { name: 'Find seeds', exact: true }).click();
  await target.selectOption('45751');
  await page.getByRole('button', { name: 'Choose Scorched Earth' }).click();
  await page.getByLabel('Jewel socket').selectOption('21984');
  await page.getByRole('button', { name: 'Back to preview' }).click();
  await expect(page.getByLabel('Jewel seed')).toHaveValue('955');
  await expect(page.getByLabel('Jewel socket')).toHaveValue('21984');
  await expect(page.locator('.tj-hit')).toHaveCount(0);
});

test.describe('compact jewel workflows', () => {
  test.use({ viewport: { width: 360, height: 760 }, isMobile: true, hasTouch: true });
  test('narrow goal cards describe the selected family and keep touch targets on screen', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await open(page, true);
    const panel = page.getByRole('region', { name: 'Timeless jewels' });
    const owned = panel.getByRole('button', { name: 'I have a jewel' });
    const find = panel.getByRole('button', { name: 'Find a jewel with specific effects' });
    const family = panel.getByLabel('Timeless jewel type');
    await expect(owned).toHaveAccessibleDescription(/Paste an item or enter a seed/);
    await expect(find).toHaveAccessibleDescription('Try 2 × Scorched Earth');
    await expect(owned.locator('img')).toHaveAttribute('src', /heroic-tragedy\.svg$/);
    const flame = await find.locator('img').first().getAttribute('src');
    await family.selectOption('uh');
    await expect(owned.locator('img')).toHaveAttribute('src', /undying-hate\.svg$/);
    await expect(find).toHaveAccessibleDescription('Try 2 × Unfiltered Brutality');
    await panel.locator('img').evaluateAll(images => Promise.all(images.map(i => (i as HTMLImageElement).decode())));
    await expect(find.locator('img').first()).not.toHaveAttribute('src', flame!);
    await expect(panel.getByRole('img')).toHaveCount(0);
    for (const control of [owned, find, family]) {
      await expect(control).toBeInViewport({ ratio: 1 });
      expect((await control.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
    expect((await panel.boundingBox())!.y).toBeGreaterThan(320);
    await fits(page);
    await owned.press('Tab');
    await expect(find).toBeFocused();
    await find.press('Enter');
    await expect(page.getByLabel('Notable or stat')).toBeFocused();
    await expect(panel.getByRole('button', { name: /Try 2 × Unfiltered Brutality/ })).toBeVisible();
  });

  test('the sheet keeps the tree available through onboarding, matching, paging and folding', async ({ page }) => {
    await open(page, true);
    await fits(page);
    const goal = page.getByRole('button', { name: 'I have a jewel' });
    await goal.tap();
    await page.getByLabel('Timeless jewel type').selectOption('uh');
    await page.getByRole('button', { name: 'Try seed 79' }).tap();
    await page.getByRole('button', { name: 'Find best socket' }).tap();
    await page.getByLabel('Desired notable or stat').fill('Unfiltered Brutality');
    await expect(page.locator('.tj-card').first()).toBeVisible();
    await fits(page);
    await page.getByRole('button', { name: 'Back to preview' }).tap();
    await page.getByRole('button', { name: 'Find seeds', exact: true }).tap();
    await page.getByLabel('Target notable').selectOption('26479');
    await page.getByRole('button', { name: 'Choose Unfiltered Brutality' }).tap();
    const grid = page.locator('.tj-instant .tj-grid button');
    await expect(grid.first()).toBeInViewport({ ratio: .95 });
    await expect(page.getByText(/1,?071 matching seeds/)).toBeVisible();
    expect(await grid.evaluateAll(list => list.every(el => el.clientWidth >= 42 && el.clientHeight >= 42))).toBe(true);
    await fits(page);
    const original = await grid.first().innerText();
    await page.getByRole('button', { name: 'Next page ›' }).tap();
    await expect(grid.first()).not.toHaveText(original);
    await grid.nth(2).tap();
    const picked = await grid.nth(2).innerText();
    await page.getByRole('button', { name: 'Collapse jewel panel' }).tap();
    const panel = page.getByRole('region', { name: 'Timeless jewels' });
    expect((await panel.boundingBox())!.height).toBeLessThan(90);
    await page.getByRole('button', { name: 'Expand jewel panel' }).tap();
    await page.getByRole('button', { name: 'View seed ' + picked }).tap();
    await expect(page.getByLabel('Jewel seed')).toHaveValue(picked);
    await page.setViewportSize({ width: 320, height: 640 });
    await fits(page);
    await page.getByRole('button', { name: 'Back to build' }).tap();
    await page.getByRole('button', { name: 'Timeless jewels' }).tap();
    await expect(goal).toHaveCount(0);
    await expect(page.getByLabel('Jewel seed')).toBeVisible();
    await page.getByRole('button', { name: 'Choose a goal' }).tap();
    await page.getByRole('button', { name: 'Find a jewel with specific effects' }).tap();
    await expect(page.getByLabel('Notable or stat')).toBeVisible();
    await fits(page);
  });
});
