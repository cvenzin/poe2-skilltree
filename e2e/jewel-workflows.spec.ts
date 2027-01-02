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

test('desktop Trade stays beside Find best socket while its filters expand below', async ({ page }) => {
  await page.goto('/#heroic-tragedy-955');
  const trade = page.getByLabel('Search PoE 2 trade');
  const best = page.getByRole('button', { name: 'Find best socket' });
  const league = page.getByLabel('Trade league');
  await expect(trade).toBeVisible();
  const initial = (await trade.boundingBox())!;
  await trade.click();
  await expect(league).toBeVisible();
  expect(await trade.boundingBox()).toEqual(initial);
  expect((await best.boundingBox())!.y).toBeCloseTo(initial.y, 0);
  expect((await league.boundingBox())!.y).toBeGreaterThanOrEqual(initial.y + initial.height);
  await trade.click();
  await expect(league).toBeHidden();
  expect(await trade.boundingBox()).toEqual(initial);
});

test('desktop effect list grows with the panel and expands only the selected row', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await open(page);
  await page.getByRole('button', { name: 'Find a jewel with specific effects' }).click();
  const choices = page.locator('.tj-choices');
  const short = (await choices.boundingBox())!.height;
  await page.setViewportSize({ width: 1280, height: 840 });
  expect((await choices.boundingBox())!.height).toBeGreaterThan(short + 80);
  await expect(choices.locator('.tj-pick').nth(3)).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('link', { name: /Timeless jewel guide/ })).toBeInViewport({ ratio: 1 });
  const search = page.getByLabel('Notable or stat');
  const top = (await search.boundingBox())!.y;
  await choices.locator('.tj-pick').last().press('Enter');
  await expect(choices.getByRole('button', { name: /^Require / })).toBeInViewport({ ratio: 1 });
  expect((await search.boundingBox())!.y).toBeCloseTo(top, 0);
  await search.fill('fire damage');
  await expect(choices.getByRole('button', { name: /^Require / })).toHaveCount(0);
  await choices.getByRole('button', { name: /^Scorched Earth / }).press('Enter');
  await page.getByLabel('Copies to add').selectOption('2');
  await choices.getByRole('button', { name: 'Require Scorched Earth' }).click();
  await expect(search).toBeFocused();
  await expect(page.getByLabel('Minimum copies of Scorched Earth')).toHaveValue('2');
  await expect(choices).toBeVisible();
  await search.fill('cold');
  await choices.getByText(/Any of \d+ matches/).click();
  await choices.getByRole('button', { name: 'Exclude', exact: true }).click();
  await expect(page.getByText('Exclude · cold')).toBeVisible();
  await fits(page);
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
  test('phones open directly in preview with accessible fields and family-specific examples', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await open(page, true);
    const panel = page.getByRole('region', { name: 'Timeless jewels' });
    await expect(panel.getByRole('button', { name: 'I have a jewel' })).toHaveCount(0);
    await expect(panel.getByRole('button', { name: 'Try seed 955' })).toBeVisible();
    const family = panel.getByLabel('Timeless jewel type');
    await family.selectOption('uh');
    await expect(panel.locator('.toolbar-title img')).toHaveAttribute('src', /undying-hate\.webp$/);
    for (const control of [family, panel.getByLabel('Jewel seed'), panel.getByLabel('Leader'),
      panel.getByRole('button', { name: 'Try seed 79' })]) {
      await expect(control).toBeInViewport({ ratio: 1 });
      expect((await control.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
    await fits(page);
    await panel.getByRole('button', { name: 'Find seeds' }).tap();
    await expect(panel.getByRole('button', { name: /Try 2 × Unfiltered Brutality/ })).toBeVisible();
  });

  test('one scrolling picker supports counts, exclusions and cancelling without losing results', async ({ page }) => {
    await open(page, true);
    const tap = (name: string) => page.getByRole('button', { name, exact: true }).tap();
    await tap('Find seeds');
    const panel = page.getByRole('region', { name: 'Timeless jewels' });
    const height = (await panel.boundingBox())!.height;
    await expect(page.getByLabel('Target notable')).toBeHidden();
    await tap('+ Add effect');
    expect((await panel.boundingBox())!.height).toBeGreaterThan(height);
    const search = panel.getByLabel('Notable or stat');
    const top = (await search.boundingBox())!.y;
    await panel.locator('.tj-pick').last().scrollIntoViewIfNeeded();
    expect((await search.boundingBox())!.y).toBeCloseTo(top, 0);
    expect(await panel.locator('*').evaluateAll(list => list.filter(el =>
      /auto|scroll/.test(getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight
    ).map(el => el.className))).toEqual(['toolbar-content']);
    await search.fill('fire damage');
    await expect(panel.getByRole('button', { name: 'Require Scorched Earth' })).toHaveCount(0);
    await panel.getByText('Scorched Earth', { exact: true }).tap();
    await page.getByLabel('Copies to add').selectOption('2');
    await tap('Require Scorched Earth');
    await expect(search).toBeHidden();
    expect((await panel.boundingBox())!.height).toBeLessThan(760 * .63);
    await expect(panel.getByLabel('Minimum copies of Scorched Earth')).toHaveValue('2');
    await tap('Find matching seeds');
    await expect(page.getByText('984 matching seeds')).toBeVisible();
    await tap('+ Add effect');
    await search.fill('cold');
    await search.press('Escape');
    await expect(page.getByText('984 matching seeds')).toBeVisible();
    await tap('+ Add effect');
    await expect(search).toHaveValue('');
    await search.fill('cold');
    await panel.getByText(/Any of \d+ matches/).tap();
    await tap('Exclude');
    await expect(panel.getByText('Exclude · cold')).toBeVisible();
    await expect(page.getByText('984 matching seeds')).toHaveCount(0);
    await panel.locator('.tj-filters summary').tap();
    await page.getByLabel('Search in').selectOption('all');
    await panel.getByLabel(/Only allocated nodes/).check();
    await panel.locator('.tj-filters summary').tap();
    await expect(panel.locator('.tj-filters summary')).toContainText('All sockets · Allocated nodes');
    await fits(page);
    await tap('+ Add effect');
    await page.setViewportSize({ width: 900, height: 760 });
    await expect(page.getByRole('button', { name: 'Preview jewel' })).toBeVisible();
    await expect(page.getByLabel('Search in')).toHaveValue('all');
    await expect(page.getByLabel('Minimum copies of Scorched Earth')).toHaveValue('2');
    await page.setViewportSize({ width: 360, height: 760 });
    await expect(panel.getByText('Exclude · cold')).toBeVisible();
    await expect(search).toBeHidden();
  });

  test('More keeps sharing, trade, guide and removal separate from saving', async ({ page }) => {
    await page.goto('/#heroic-tragedy-955');
    const tap = (name: string) => page.getByRole('button', { name, exact: true }).tap();
    await expect(page.getByLabel('Jewel seed')).toHaveValue('955');
    await expect(page.getByLabel('Copy jewel preview link')).toBeHidden();
    await tap('More jewel actions');
    await expect(page.getByLabel('Copy jewel preview link')).toBeVisible();
    await expect(page.getByRole('link', { name: /Timeless jewel guide/ })).toBeVisible();
    await page.getByText('Trade', { exact: true }).tap();
    await expect(page.getByRole('link', { name: /Seed 955/ })).toBeVisible();
    await fits(page);
    await tap('Back to preview');
    await tap('Save to build');
    await tap('Open build controls');
    await page.getByRole('button', { name: /Heroic Tragedy 955/ }).tap();
    await tap('More jewel actions');
    await tap('Remove 955');
    await expect(page.getByRole('button', { name: 'Timeless jewels', exact: true })).toBeVisible();
  });

  test('the sheet keeps the tree available through matching, paging and folding', async ({ page }) => {
    await open(page, true);
    await fits(page);
    await page.getByLabel('Timeless jewel type').selectOption('uh');
    await page.getByRole('button', { name: 'Try seed 79' }).tap();
    await page.getByRole('button', { name: 'Find best socket' }).tap();
    await page.getByLabel('Desired notable or stat').fill('Unfiltered Brutality');
    await expect(page.locator('.tj-card').first()).toBeVisible();
    await fits(page);
    await page.getByRole('button', { name: 'Back to preview' }).tap();
    await page.getByRole('button', { name: 'Find seeds', exact: true }).tap();
    await page.getByText('Filters', { exact: true }).tap();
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
    await expect(page.getByLabel('Jewel seed')).toBeVisible();
    await page.getByRole('button', { name: 'Find seeds' }).tap();
    await page.getByRole('button', { name: '+ Add effect' }).tap();
    await expect(page.getByLabel('Notable or stat')).toBeVisible();
    await fits(page);
  });
});
