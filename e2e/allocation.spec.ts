import { expect, type Page } from '@playwright/test';
import { clickNode, points, test } from './planner';

async function selectCharacter(page: Page, character: string, ascendancy: string) {
  await page.getByRole('combobox', { name: 'Class' }).selectOption(character);
  await page.getByRole('combobox', { name: 'Ascendancy' }).selectOption({ label: ascendancy });
  await expectBudgets(page, 0, 0);
}

async function expectBudgets(page: Page, passive: number, ascendancy: number) {
  await expect(points(page)).toHaveAttribute('value', String(passive));
  await expect(points(page, 'ascendancy')).toHaveAttribute('value', String(ascendancy));
}

async function allocateSavagery(page: Page) {
  await selectCharacter(page, 'Ranger', 'Deadeye');
  await clickNode(page, 'Savagery', '8 passive points');
  const dialog = page.getByRole('dialog', { name: 'New attribute nodes' });
  await expect(dialog).toContainText('4 new attribute nodes');
  await expectBudgets(page, 0, 0);
  await dialog.getByRole('button', { name: /^Dexterity/ }).click();
  await expectBudgets(page, 8, 0);
}

test('reroute the Ranger and Deadeye branches independently', async ({ page }) => {
  await allocateSavagery(page);
  await clickNode(page, 'Thrilling Chase', '4 ascendancy points');
  await expectBudgets(page, 8, 4);
  await clickNode(page, 'Eagle Eye', '3 passive points');
  await expectBudgets(page, 11, 4);

  // Removing Blur refunds the two nodes beyond it as well. A different
  // branch can reuse the remaining attribute path and its default bonus.
  await clickNode(page, 'Blur', '3 passive points refunded');
  await expectBudgets(page, 8, 4);
  await clickNode(page, 'Heavy Ammunition', '4 passive points');
  await expectBudgets(page, 12, 4);

  await clickNode(page, 'Avidity', '3 ascendancy points refunded');
  await expectBudgets(page, 12, 1);
  await clickNode(page, 'Gathering Winds', '2 ascendancy points');
  await expectBudgets(page, 12, 3);
});

test('override one travel attribute, review its cascade and rebuild with the default', async ({ page }) => {
  await allocateSavagery(page);
  const defaultIcon = page.getByRole('button', { name: /Default for new attribute nodes/ }).locator('.attribute-icon');
  await expect(defaultIcon).toHaveCSS('background-image', /skills\.webp/);
  const search = page.getByRole('searchbox');
  // On this route the first Allocated result is the first attribute after Evasion.
  const editor = page.getByRole('dialog', { name: 'Choose this node’s bonus' });
  await clickNode(page, 'Dexterity', '+5 to Dexterity', 'allocated');
  await expect(editor).toContainText('Selected: Dexterity');
  const icons = editor.locator('.attribute-icon');
  await expect(icons).toHaveCount(3);
  const frames = await icons.evaluateAll(elements => elements.map(el => getComputedStyle(el).backgroundPosition));
  expect(new Set(frames).size).toBe(3);
  await expect(defaultIcon).toHaveCSS('background-position', frames[1]!);
  await editor.getByRole('button', { name: /^Strength/ }).click();
  await expectBudgets(page, 8, 0);
  await expect(page.getByRole('button', { name: 'Default for new attribute nodes: Dexterity' })).toBeVisible();
  await search.press('Alt+Enter');
  const inspection = page.getByRole('dialog', { name: 'Strength', exact: true });
  await inspection.getByRole('button', { name: 'Edit attribute' }).click();
  await expect(editor).toContainText('Selected: Strength');
  await editor.getByRole('button', { name: 'Remove node' }).click();
  await expect(editor.getByRole('status')).toContainText('7 passive points refunded');
  await expectBudgets(page, 8, 0);
  await editor.getByRole('button', { name: 'Remove', exact: true }).click();
  await expectBudgets(page, 1, 0);

  await clickNode(page, 'Savagery', '7 passive points');
  await expectBudgets(page, 8, 0);
  await clickNode(page, 'Dexterity', '+5 to Dexterity', 'allocated');
  await expect(editor).toContainText('Selected: Dexterity');
});

test('choose, replace and refund a Deadeye variant with dependent nodes', async ({ page }) => {
  await selectCharacter(page, 'Ranger', 'Deadeye');
  const node = 'Projectile Proximity Specialisation';
  const chooser = page.getByRole('dialog', { name: node });
  const farShot = chooser.getByRole('button', { name: /^Far Shot/ });
  const pointBlank = chooser.getByRole('button', { name: /^Point Blank/ });
  await clickNode(page, node);
  await expectBudgets(page, 0, 0);
  await farShot.click();
  await expectBudgets(page, 0, 2);
  await clickNode(page, 'Endless Munitions', '2 ascendancy points');
  await expectBudgets(page, 0, 4);

  await clickNode(page, node, 'Far Shot');
  await expect(farShot).toHaveAttribute('aria-pressed', 'true');
  await pointBlank.click();
  const review = page.getByRole('dialog', { name: /Replace option/ });
  await expect(review).toContainText('Point Blank');
  await review.getByRole('button', { name: 'Confirm' }).click();
  await expectBudgets(page, 0, 4);

  await clickNode(page, node, 'Point Blank');
  await expect(pointBlank).toHaveAttribute('aria-pressed', 'true');
  await expect(farShot).toHaveAttribute('aria-pressed', 'false');
  await chooser.getByRole('button', { name: 'Remove node' }).click();
  const removal = page.getByRole('dialog', { name: /Remove .* nodes/ });
  await expect(removal).toContainText('3 ascendancy points refunded');
  await removal.getByRole('button', { name: 'Remove' }).click();
  await expectBudgets(page, 0, 1);
  await clickNode(page, node, 'Choose an option');
  await expect(pointBlank).toHaveAttribute('aria-pressed', 'false');
  await expect(farShot).toHaveAttribute('aria-pressed', 'false');
});

test('changing Warbands refunds the old exclusive passive and unlocks the new one', async ({ page }) => {
  await selectCharacter(page, 'Duelist', 'Master at Arms');
  const node = 'Lessons in War';
  const chooser = page.getByRole('dialog', { name: node });
  await clickNode(page, node);
  await chooser.getByRole('button', { name: /^Redblade/ }).click();
  await expectBudgets(page, 0, 2);
  await clickNode(page, 'From the Ashes', '1 ascendancy point');
  await expectBudgets(page, 0, 3);

  await clickNode(page, node, 'Redblade');
  await chooser.getByRole('button', { name: /^Brinerot/ }).click();
  const review = page.getByRole('dialog', { name: /Replace option/ });
  await expect(review).toContainText('1 ascendancy point refunded');
  await review.getByRole('button', { name: 'Confirm' }).click();
  await expectBudgets(page, 0, 2);

  await page.getByRole('searchbox').fill('From the Ashes');
  await expect(page.getByRole('status').filter({ hasText: 'No matches' })).toBeAttached();
  await clickNode(page, 'Deadly Current', '1 ascendancy point');
  await expectBudgets(page, 0, 3);
});
