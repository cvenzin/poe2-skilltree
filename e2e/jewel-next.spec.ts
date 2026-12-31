import { expect } from '@playwright/test';
import { test } from './planner';

test('target two positions on the tree, compare matching numbers and switch sockets', async ({ page }) => {
  await page.getByRole('button', { name: 'Timeless jewels' }).click();
  await page.getByRole('button', { name: 'I have a jewel' }).click();
  const panel = page.getByRole('region', { name: 'Timeless jewels' });
  const box = (await panel.boundingBox())!;
  const canvas = page.locator('canvas');
  const { width, height } = (await canvas.boundingBox())!;
  const left = box.x + box.width;
  // Steadfast Resolve relative to socket 45196 in the 1.0.1 export.
  const scale = Math.min(width - left, height) / (1260 * 2.35);
  const position = { x: (width + left) / 2 - 422.63 * scale, y: height / 2 + 413 * scale };
  await expect(async () => {
    await canvas.hover({ position });
    await expect(page.getByRole('region', { name: 'Node inspection' })).toContainText('Steadfast Resolve', { timeout: 500 });
  }).toPass({ timeout: 10_000 });
  await canvas.click({ position });
  await expect(page.locator('.tj-target')).toContainText('Steadfast Resolve');
  const choose = page.getByRole('button', { name: 'Choose Scorched Earth' });
  await page.getByLabel('Notable or stat').fill('fire damage');
  await expect(choose).toContainText('4.7%');
  await choose.click();
  await page.getByLabel('Target notable').selectOption('45751');
  await choose.click();
  await expect(page.getByLabel('Search in')).toBeDisabled();
  const only = page.getByLabel('Only allocated nodes');
  await only.check();
  const find = page.getByRole('button', { name: 'Find matching seeds' });
  await expect(find).toBeDisabled();
  await only.uncheck();
  await expect(page.getByText('22 matching seeds')).toBeVisible();
  await page.getByRole('button', { name: 'View seed 377' }).click();
  await expect(page.locator('.tj-hit summary')).toHaveCount(2);
  await page.getByRole('button', { name: 'Next seed' }).click();
  await expect(page.getByLabel('Jewel seed')).not.toHaveValue('377');
  await page.getByRole('button', { name: 'Previous seed' }).click();
  await expect(page.getByLabel('Jewel seed')).toHaveValue('377');
  await page.getByRole('button', { name: 'Find seeds', exact: true }).click();
  await page.getByLabel('Jewel socket').selectOption('21984');
  await expect(page.locator('.tj-edit')).toHaveCount(0);
  await expect(page.getByLabel('Search in')).toBeEnabled();
  await expect(page.getByText('22 matching seeds')).toHaveCount(0);
});

test('a standalone preview link excludes build data and restores the previous jewel on exit', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
  await page.reload();
  await page.getByRole('button', { name: 'Timeless jewels' }).click();
  await page.getByRole('button', { name: 'I have a jewel' }).click();
  await page.getByRole('button', { name: 'Try seed 955' }).click();
  await page.getByRole('button', { name: 'Save to build' }).click();
  const saved = page.getByRole('button', { name: /Timeless jewels.*955/ });
  await saved.click();
  await page.getByLabel('Timeless jewel type').selectOption('uh');
  const input = page.getByLabel('Jewel seed');
  await input.pressSequentially('30977');
  await expect(input).toHaveValue('30977');
  await expect(page.getByRole('button', { name: 'Next seed' })).toBeDisabled();
  await page.getByRole('button', { name: 'Previous seed' }).click();
  await expect(input).toHaveValue('30976');
  await page.getByRole('button', { name: 'Copy jewel preview link' }).click();
  const link = await page.getByLabel('Copy this preview link').inputValue();
  expect(link).toBe(new URL('/#jewel=1.0.1,45196,30976,Amanamu', page.url()).href);
  await page.getByRole('button', { name: 'Back to build' }).click();
  await page.goto(link);
  await expect(input).toHaveValue('30976');
  await expect(page.getByLabel('Timeless jewel type')).toHaveValue('uh');
  await page.getByRole('button', { name: 'Back to build' }).click();
  await expect(saved).toBeVisible();
});

test.describe('socket map on a phone', () => {
  test.use({ viewport: { width: 360, height: 760 }, hasTouch: true, isMobile: true });
  test('tapping a notable expands the folded sheet and opens the replacement picker', async ({ page }) => {
    await page.getByRole('button', { name: 'Open build controls' }).tap();
    await page.getByRole('button', { name: 'Timeless jewels' }).tap();
    await page.getByRole('button', { name: 'I have a jewel' }).tap();
    await page.getByRole('button', { name: 'Try seed 955' }).tap();
    await page.getByRole('button', { name: 'Collapse jewel panel' }).tap();
    await expect(page.getByRole('button', { name: 'Expand jewel panel' })).toBeVisible();
    const panel = page.getByRole('region', { name: 'Timeless jewels' });
    const canvas = page.locator('canvas');
    const { width } = (await canvas.boundingBox())!;
    const top = (await panel.boundingBox())!.y;
    const scale = Math.min(width, top) / (1260 * 2.35);
    await expect(async () => {
      await canvas.tap({ position: { x: width / 2, y: top / 2 + 493 * scale } });
      await expect(page.locator('.tj-target')).toContainText('Colossal Shield', { timeout: 500 });
    }).toPass({ timeout: 5000 });
    await page.getByRole('button', { name: 'Cancel', exact: true }).tap();
    await expect(page.getByLabel('Jewel seed')).toHaveValue('955');
  });

  test('zooms, commits only on confirmation, and offers exact targets from the change list', async ({ page }) => {
    await page.goto('/#undying-hate-79');
    const open = page.getByRole('button', { name: 'Open socket map' });
    await open.tap();
    const dialog = page.getByRole('dialog', { name: 'Choose a jewel socket' });
    await expect(dialog.locator('.tj-map-point')).toHaveCount(60);
    await dialog.getByRole('button', { name: 'Zoom map' }).tap();
    await dialog.getByRole('button', { name: /21984/ }).tap();
    await page.keyboard.press('Escape');
    await expect(page.getByLabel('Jewel socket')).toHaveValue('45196');
    const row = page.locator('.tj-changes summary').filter({ hasText: 'Steadfast Resolve' });
    await row.tap();
    await page.getByRole('button', { name: /Find seeds for Steadfast Resolve/ }).tap();
    const pick = page.getByRole('button', { name: 'Choose Unfiltered Brutality' });
    await expect(pick).toContainText('3.4%');
    await pick.tap();
    await expect(page.getByRole('button', { name: /^View seed / })).toBeInViewport();
    await open.tap();
    await dialog.getByRole('button', { name: /21984/ }).tap();
    await dialog.getByRole('button', { name: 'Use socket' }).tap();
    await expect(page.getByLabel('Jewel socket')).toHaveValue('21984');
    await page.getByRole('button', { name: /Try 2 × Unfiltered Brutality/ }).tap();
    await expect(page.getByLabel('Minimum copies of Unfiltered Brutality')).toHaveValue('2');
  });
});
