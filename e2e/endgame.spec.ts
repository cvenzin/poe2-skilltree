import { expect } from '@playwright/test';
import { points, test } from './planner';

test('endgame points change both counters and survive history, sharing and reload', async ({ page }) => {
  const toggle = page.getByRole('button', { name: /Point budget/ });
  const martyr = page.getByRole('checkbox', { name: /Martyr of the First Edict/ });
  const boon = page.getByRole('checkbox', { name: /Olroth/ });
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(points(page)).toHaveAttribute('max', '124');
  await toggle.click();
  await expect(martyr).toBeChecked();
  await expect(boon).not.toBeChecked();
  await martyr.uncheck();
  await expect(points(page)).toHaveAttribute('max', '123');
  await boon.check();
  await expect(points(page)).toHaveAttribute('max', '124');
  await page.getByRole('button', { name: /^Undo/ }).click();
  await expect(boon).not.toBeChecked();
  await page.getByRole('button', { name: /^Redo/ }).click();
  await martyr.check();
  await page.getByRole('checkbox', { name: 'Weapon Sets' }).check();
  const table = page.getByRole('table', { name: /Active passive/ });
  await expect(table.locator('[data-kind="passive"] .budget-chip__value')).toHaveText(['0 / 125', '0 / 125']);
  await expect(table.locator('[data-kind^="weaponSet"] .budget-chip__value')).toHaveText(['0 / 25', '0 / 25']);
  await page.getByRole('button', { name: 'Share', exact: true }).click();
  await expect(page).toHaveURL(/&ep=both/);
  await page.reload();
  await expect(points(page)).toHaveAttribute('max', '125');
  await toggle.click();
  await boon.uncheck();
  await expect(page).not.toHaveURL(/#/);
  await page.reload();
  await expect(points(page)).toHaveAttribute('max', '124');
});

test.describe('endgame guide on mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  test('opens the controls without overwriting an existing draft', async ({ page }) => {
    await page.goto('/#v=1.0.1&c=Ranger&ep=olroth');
    await expect(page.getByRole('button', { name: 'Open build controls' })).toBeVisible();
    await page.goto('/guides/campaign-rewards/#endgame');
    const popup = page.waitForEvent('popup');
    await page.getByRole('link', { name: /Open endgame points/ }).tap();
    const planner = await popup;
    await expect(planner.getByRole('combobox', { name: 'Class' })).toHaveValue('Ranger');
    await expect(planner.getByRole('checkbox', { name: /Olroth/ })).toBeChecked();
    const martyr = planner.getByRole('checkbox', { name: /Martyr/ });
    await expect(martyr).toBeInViewport();
    await expect(martyr).not.toBeChecked();
    await martyr.tap();
    await expect(points(planner)).toHaveAttribute('max', '125');
    await planner.close();
  });
});
