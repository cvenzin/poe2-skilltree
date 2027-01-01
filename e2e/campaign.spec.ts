import { expect } from '@playwright/test';
import { points, test } from './planner';

test('campaign rewards survive edits, reload and share independently of passive points', async ({ page }) => {
  const search = page.getByRole('searchbox');
  const dialog = page.getByRole('dialog');
  await search.fill('Gembloom Skull');
  await search.press('Alt+Enter');
  await expect(dialog).toContainText('Freythorn');
  await dialog.getByRole('button', { name: 'Mark collected' }).click();
  await search.fill('Venom Draught');
  await search.press('Alt+Enter');
  await dialog.getByRole('button', { name: /of Clarity/ }).click();
  await expect(points(page)).toHaveAttribute('value', '0');
  await page.getByRole('button', { name: 'Share', exact: true }).click();
  await expect(page).toHaveURL(/&q=46213,52660:23584/);
  await page.reload();
  await search.fill('Venom Draught');
  await search.press('Alt+Enter');
  await expect(dialog.getByRole('button', { name: /of Clarity/ })).toHaveAttribute('aria-pressed', 'true');
  await dialog.getByRole('button', { name: /of Stone/ }).click();
  await page.getByRole('button', { name: /^Undo/ }).click();
  await search.press('Alt+Enter');
  await expect(dialog.getByRole('button', { name: /of Clarity/ })).toHaveAttribute('aria-pressed', 'true');
  await dialog.getByRole('button', { name: 'Mark uncollected' }).click();
  await page.getByRole('button', { name: 'Share', exact: true }).click();
  await expect(page).toHaveURL(/&q=46213$/);
});

test.describe('campaign on touch screens', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  test('a long press inspects and an explicit tap chooses a bonus', async ({ page }) => {
    await page.goto('/#campaign=52660');
    const dialog = page.getByRole('dialog', { name: 'Venom Draught' });
    await dialog.getByRole('button', { name: 'Close', exact: true }).tap();
    const canvas = page.locator('canvas');
    await expect(canvas).toBeVisible();
    const touch = { pointerId: 7, pointerType: 'touch', clientX: 195, clientY: 422, isPrimary: true };
    await canvas.dispatchEvent('pointerdown', { ...touch, buttons: 1 });
    await page.waitForTimeout(380); // Hold beyond the 300 ms long-press threshold.
    await canvas.dispatchEvent('pointerup', touch);
    const card = page.getByRole('region', { name: 'Node inspection' });
    await expect(card).toContainText('Not collected');
    await card.getByRole('button', { name: 'Choose a bonus' }).tap();
    await dialog.getByRole('button', { name: /of the Veil/ }).tap();
    await canvas.tap();
    await expect(card).toContainText('Elemental Ailment Threshold');
    await expect(card).toContainText('1 / 19');
    await card.getByRole('button', { name: 'Change choice' }).tap();
    await dialog.getByRole('button', { name: 'Mark uncollected' }).tap();
    await canvas.tap();
    await expect(card).toContainText('0 / 19');
  });
});
