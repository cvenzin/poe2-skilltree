import { readFile } from 'node:fs/promises';
import { expect, type Page } from '@playwright/test';
import type { GggBuild } from '../src/state/gggBuild';
import { points, test } from './planner';

async function saveDraft(page: Page, name: string) {
  await page.getByRole('button', { name: 'Save to my builds' }).click();
  const dialog = page.getByRole('dialog', { name: 'Name your build' });
  await dialog.getByLabel('Build name').fill(name);
  await dialog.getByRole('button', { name: 'Save build' }).click();
  await expect(page.getByRole('button', { name: 'Build actions' })).toBeFocused();
}

test('duplicate and edit a saved path, then cancel and confirm deletion without losing the original', async ({ page }) => {
  // Eight-point Ranger path from the passive tree guide.
  await page.goto('/#v=1.0.1&c=Ranger&n=9AipX-cDjw3-gAL4Qfcilw8&at_dexterity=9AifcP6AAu9k&ad=dexterity');
  await expect(points(page)).toHaveAttribute('value', '8');
  await saveDraft(page, 'Ranger');
  const builds = page.getByRole('combobox', { name: 'Saved builds' });
  const original = await builds.inputValue();
  const actions = page.getByRole('button', { name: 'Build actions' });
  await actions.press('ArrowDown');
  await page.keyboard.press('d');
  await expect(page.getByRole('menuitem', { name: 'Duplicate' })).toBeFocused();
  await page.keyboard.press('Enter');
  const copy = page.getByRole('dialog', { name: 'Duplicate build' });
  await expect(copy.getByLabel('Build name')).toHaveValue('Ranger (copy)');
  await copy.getByRole('button', { name: 'Save build' }).click();
  await expect(builds).not.toHaveValue(original);
  const duplicate = await builds.inputValue();
  await page.getByRole('button', { name: 'Reset all allocations' }).click();
  await expect(points(page)).toHaveAttribute('value', '0');

  // Switching immediately must flush only the copy's edit.
  await builds.selectOption(original);
  await expect(points(page)).toHaveAttribute('value', '8');
  await expect(page.getByRole('button', { name: 'Undo' })).toBeDisabled();
  await builds.selectOption(duplicate);
  await expect(points(page)).toHaveAttribute('value', '0');
  const confirmation = page.getByRole('dialog', { name: 'Delete saved build?' });
  await actions.press('ArrowUp');
  await page.keyboard.press('Enter');
  await expect(confirmation).toContainText('Ranger (copy)');
  await expect(confirmation.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(actions).toBeFocused();
  await expect(builds).toHaveValue(duplicate);
  await actions.click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await confirmation.getByRole('button', { name: 'Delete build' }).click();
  await expect(builds).toHaveValue(original);
  await page.reload();
  await expect(builds.getByRole('option')).toHaveCount(1);
  await expect(builds).toHaveValue(original);
  await expect(points(page)).toHaveAttribute('value', '8');
});

test('download a named two-set build and restore both branches from the link inside the file', async ({ page, browser, openPlanner }) => {
  // The weapon-set guide adds three and four exclusive points to the same shared path.
  await page.goto('/#v=1.0.1&c=Ranger&n=9AipX-cDjw3-gAL4Qfcilw8&w1=oJUB7lGFMg&w2=nVWVB4wu33c&at_dexterity=9AipTPYj_oAC72Q&ad=dexterity');
  const table = { name: 'Active passive totals by weapon set' };
  await expect(page.getByRole('table', table)).toBeVisible();
  await saveDraft(page, 'Bow and Spear');
  await page.getByRole('button', { name: 'Export to PoE 2' }).click();
  const dialog = page.getByRole('dialog', { name: 'Export to PoE 2' });
  await expect(dialog.getByLabel('Build name')).toHaveValue('Bow and Spear');
  const pending = page.waitForEvent('download');
  await dialog.getByRole('button', { name: 'Download build' }).click();
  const download = await pending;
  expect(download.suggestedFilename()).toBe('bow-and-spear-1.0.1.build');
  const status = dialog.getByRole('status');
  await expect(status).toContainText(`Download started for ${download.suggestedFilename()}`);
  await expect(status).toContainText('from your downloads');
  await dialog.getByLabel('Build name').fill('A different name');
  await expect(status).not.toContainText(download.suggestedFilename());
  const build: GggBuild = JSON.parse(await readFile(await download.path(), 'utf8'));
  expect(build.name).toBe('Bow and Spear');
  expect(build.passives).toHaveLength(15);
  for (const set of [1, 2]) {
    expect(build.passives.filter(p => typeof p !== 'string' && p.weapon_set === set)).toHaveLength(set === 1 ? 3 : 4);
  }
  expect(new URL(build.link).origin).toBe(new URL(page.url()).origin);
  const recipient = await browser.newPage();
  try {
    await openPlanner(recipient, build.link);
    await expect(recipient.getByRole('table', table).locator('[data-kind="passive"] .budget-chip__value'))
      .toHaveText(['11 / 123', '12 / 123']);
    await expect(recipient.getByRole('button', { name: 'Default for new attribute nodes: Dexterity' })).toBeVisible();
  } finally {
    await recipient.close();
  }
});
