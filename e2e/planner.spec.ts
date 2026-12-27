import { expect, type Page } from '@playwright/test';
import sharp from 'sharp';
import { DEFAULT_VERSION } from '../src/data/versions';
import { clickNode, points, test } from './planner';

const passive = 'Power of the Dead';

test('the default tree renders and the lazy skills dialog loads', async ({ page }) => {
  await expect(page.getByLabel('Game patch')).toHaveValue(DEFAULT_VERSION);
  // Sample the canvas away from the toolbar. A mounted, blank canvas is still visible.
  await expect.poll(async () => {
    const screenshot = await page.screenshot({ clip: { x: 480, y: 180, width: 320, height: 360 } });
    const { channels } = await sharp(screenshot).stats();
    return Math.max(...channels.slice(0, 3).map(channel => channel.stdev));
  }).toBeGreaterThan(10);
  await page.getByRole('button', { name: /Skills & supports/ }).click();
  await expect(page.getByRole('dialog', { name: 'Skills & supports' })).toBeVisible();
});

const portrait = { width: 390, height: 844 };
const landscape = { width: 1280, height: 720 };

async function expectOverview(page: Page, view: 'default' | 'zoomed-out') {
  const { width, height } = page.viewportSize()!;
  // Exclude controls and attribution, then trim the dark background.
  // Check the tree's size too so a blank or cropped canvas cannot pass.
  const clip = { x: 0, y: 80, width, height: height - 160 };
  const size = Math.min(width, height);
  await expect(async () => {
    const screenshot = await page.screenshot({ clip });
    const { info } = await sharp(screenshot).trim({ threshold: 25 }).toBuffer({ resolveWithObject: true });
    const x = Math.abs(info.trimOffsetLeft!) + info.width / 2;
    const y = Math.abs(info.trimOffsetTop!) + info.height / 2;
    expect(info.width / size).toBeGreaterThan(view === 'default' ? 0.75 : 0.4);
    expect(info.width / size).toBeLessThan(view === 'default' ? 0.98 : 0.7);
    const tolerance = view === 'default' && width < height ? 0.02 : 0.05;
    expect(Math.abs(x - width / 2)).toBeLessThan(size * tolerance);
    expect(Math.abs(y - clip.height / 2)).toBeLessThan(size * 0.05);
  }).toPass({ timeout: 5000 });
}

for (const view of ['default', 'zoomed-out'] as const) {
  test(`the ${view} tree stays centred through portrait and landscape resizes`, async ({ page }) => {
    await page.getByRole('button', { name: 'Collapse toolbar' }).click();
    if (view === 'zoomed-out') {
      await page.mouse.move(landscape.width / 2, landscape.height / 2);
      await page.mouse.wheel(0, 1200);
    }
    await page.mouse.move(10, 10);
    await expectOverview(page, view);
    await page.setViewportSize(portrait);
    await expectOverview(page, view);
    await page.setViewportSize(landscape);
    await expectOverview(page, view);
  });
}

test('clearing a search after a resize restores the fitted overview', async ({ page }) => {
  const search = page.getByRole('searchbox');
  await search.fill(passive);
  await search.press('Enter');
  await page.getByRole('button', { name: 'Collapse toolbar' }).click();
  await page.setViewportSize(portrait);
  await expect(async () => {
    await page.mouse.move(portrait.width / 2, portrait.height / 2);
    await expect(page.getByRole('region', { name: 'Node inspection' })).toContainText(passive, { timeout: 500 });
  }).toPass({ timeout: 5000 });
  await page.getByRole('button', { name: 'Clear search' }).click();
  await expectOverview(page, 'default');
});

async function confirmPath(page: Page) {
  const dialog = page.getByRole('dialog', { name: 'New attribute nodes' });
  const description = await dialog.getByText(/Path cost:/).innerText();
  const cost = /Path cost: ([1-9]\d*) passive points/.exec(description)?.[1];
  if (!cost) throw new Error(`Expected a multi-point path, received ${description}`);
  await dialog.getByRole('button', { name: /Intelligence/ }).click();
  await expect(points(page)).toHaveAttribute('value', cost);
  return cost;
}

test('search centres a clickable path, then undo and redo restore its cost', async ({ page }) => {
  await clickNode(page, passive);
  const cost = await confirmPath(page);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(points(page)).toHaveAttribute('value', '0');
  await page.getByRole('button', { name: 'Redo' }).click();
  await expect(points(page)).toHaveAttribute('value', cost);
});

test('a shared path opens in a browser without saved builds', async ({ page, browser, openPlanner }) => {
  const search = page.getByRole('searchbox');
  await search.fill(passive);
  await search.press('Alt+Enter');
  await page.getByRole('button', { name: 'Allocate path' }).click();
  const cost = await confirmPath(page);
  // Blurring search must not move Share away from the pointer mid-click.
  await expect(search).toBeFocused();
  await page.getByRole('button', { name: 'Share', exact: true }).click();
  await expect(page).toHaveURL(/&n=[^&]+/);
  const recipient = await browser.newPage();
  try {
    await openPlanner(recipient, page.url());
    await expect(points(recipient)).toHaveAttribute('value', cost);
    await recipient.getByRole('searchbox').fill(passive);
    await recipient.getByRole('searchbox').press('Alt+Enter');
    await expect(recipient.getByRole('button', { name: 'Remove node' })).toBeVisible();
  } finally {
    await recipient.close();
  }
});

test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('tap to open Build, inspect a result and clear search', async ({ page }) => {
    const open = page.getByRole('button', { name: 'Open build controls' });
    await open.tap();
    const search = page.getByRole('searchbox');
    await search.fill(passive);
    await search.press('Enter');
    await expect(open).toBeVisible();
    const inspection = page.getByRole('region', { name: 'Node inspection' });
    await expect(inspection).toContainText(passive);
    await page.getByRole('button', { name: 'Clear search' }).tap();
    await expect(inspection).toBeHidden();
    await open.tap();
    await expect(search).toHaveValue('');
  });
});
