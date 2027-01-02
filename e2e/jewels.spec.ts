import { expect, type Page } from '@playwright/test';
import { test } from './planner';

async function expectAlignedJewelFields(page: Page) {
  const [seed, leader] = await Promise.all([
    page.getByLabel('Jewel seed').boundingBox(),
    page.getByRole('combobox', { name: 'Leader' }).boundingBox(),
  ]);
  expect(seed).toMatchObject({ y: leader!.y, height: leader!.height });
}

test('preview, find alternatives and share Heroic Tragedy without spending points', async ({ page }) => {
  await page.getByRole('button', { name: 'Timeless jewels' }).click();
  await page.getByRole('button', { name: 'I have a jewel' }).click();
  const seed = page.getByLabel('Jewel seed');
  await expectAlignedJewelFields(page);
  await seed.fill('9999');
  await expect(page.getByRole('button', { name: 'Save to build' })).toBeDisabled();
  await seed.fill('Remembrancing 955 songworthy deeds by the line of Medved');
  await expect(seed).toHaveValue('955');
  await expect(page.getByRole('combobox', { name: 'Leader' })).toHaveValue('Medved');
  await expectAlignedJewelFields(page);
  await expect(page.getByLabel('Jewel socket')).toHaveValue('45196');
  const row = page.locator('summary').filter({ hasText: 'Steadfast Resolve' });
  await expect(row).toContainText('Scorched Earth');
  await row.click();
  await expect(page.getByText(/40% increased Fire Damage/).filter({ visible: true }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Find seeds', exact: true }).click();
  await page.getByLabel('Notable or stat').fill('fire damage');
  await page.getByRole('button', { name: /^Scorched Earth / }).click();
  await page.getByRole('button', { name: 'Require Scorched Earth' }).click();
  await page.getByLabel('Minimum copies of Scorched Earth').selectOption('2');
  await page.getByRole('button', { name: 'Find matching seeds' }).click();
  await expect(page.getByText('984 matching seeds')).toBeVisible();
  await page.getByRole('button', { name: /2 hits.*825 seeds/ }).click();
  await page.getByRole('button', { name: /1 of 825/ }).click();
  const match = page.getByRole('button', { name: '377', exact: true });
  for (let i = 0; i < 8 && !await match.count(); i++) await page.getByRole('button', { name: /Next page/ }).click();
  await match.click();
  await expect(seed).toHaveValue('377');
  await expect(row).toContainText('★ Scorched Earth');
  await page.getByLabel('Search PoE 2 trade').click();
  await expect(page.getByRole('link', { name: 'Seed 377' })).toHaveAttribute('href', /trade2.*3418580811%7C22/);
  await page.getByRole('button', { name: 'Save to build' }).click();
  const saved = page.getByRole('button', { name: /Timeless jewels.*377/ });
  await expect(saved).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(saved).toHaveCount(0);
  await page.getByRole('button', { name: 'Redo' }).click();
  await expect(saved).toBeVisible();
  await page.getByRole('button', { name: 'Share' }).click();
  await expect(page).toHaveURL(/ht=45196,377,Medved/);
  await page.reload();
  await expect(saved).toBeVisible();
  await saved.click();
  await expect(seed).toHaveValue('377');
  await page.getByRole('button', { name: 'Remove 377' }).click();
  await expect(page).not.toHaveURL(/ht=/);
  // Removing the saved jewel loads the second icon again. Let it finish before navigating.
  const pair = page.getByRole('button', { name: 'Timeless jewels', exact: true }).locator('img');
  await expect(pair).toHaveCount(2);
  for (const icon of await pair.all()) await expect(icon).not.toHaveJSProperty('naturalWidth', 0);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Timeless jewels', exact: true })).toBeVisible();
});

test('opens the guide example temporarily over a saved jewel and blocks tree edits', async ({ page }) => {
  await page.getByRole('button', { name: 'Timeless jewels' }).click();
  await page.getByRole('button', { name: 'I have a jewel' }).click();
  await page.getByLabel('Jewel seed').fill('377');
  await page.getByRole('button', { name: 'Save to build' }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: /Timeless jewels.*377/ })).toBeVisible();
  await page.goto('/guides/timeless-jewels/');
  const url = await page.getByRole('link', { name: /Try Heroic Tragedy 955/ }).getAttribute('href');
  await page.goto(url!);
  await expect(page.getByLabel('Jewel seed')).toHaveValue('955');
  const panel = await page.getByRole('region', { name: 'Timeless jewels' }).boundingBox();
  const canvas = page.locator('canvas');
  const bounds = await canvas.boundingBox();
  const position = { x: (bounds!.width + panel!.x + panel!.width) / 2, y: bounds!.height / 2 };
  await expect(async () => {
    await canvas.hover({ position });
    await expect(page.getByRole('region', { name: 'Node inspection' })).toContainText('955 · Medved · Preview', { timeout: 500 });
  }).toPass({ timeout: 10_000 });
  await canvas.click({ position });
  await expect(page.getByText('Socket · Unallocated')).toBeVisible();
  await page.getByRole('button', { name: 'Back to build' }).click();
  await expect(page.getByRole('button', { name: /Timeless jewels.*377/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Undo' })).toBeDisabled();
});

test('pasting switches jewel families, updates trade and restores the right search on reload', async ({ page }) => {
  await page.getByRole('button', { name: 'Timeless jewels' }).click();
  await page.getByRole('button', { name: 'I have a jewel' }).click();
  const seed = page.getByLabel('Jewel seed');
  await seed.fill('Glorifying the defilement of 30977 souls in tribute to Tecrod');
  await expect(page.getByLabel('Timeless jewel type')).toHaveValue('uh');
  await expect(page.getByRole('combobox', { name: 'Leader' })).toHaveValue('Tecrod');
  await page.getByLabel('Search PoE 2 trade').click();
  await expect(page.getByRole('link', { name: 'Seed 30977' })).toHaveAttribute('href', /Undying%20Hate.*3418580811%7C27/);
  await page.getByRole('button', { name: 'Save to build' }).click();
  await page.getByRole('button', { name: 'Share' }).click();
  await expect(page).toHaveURL(/uh=45196,30977,Tecrod/);
  await page.reload();
  await page.getByRole('button', { name: /Undying Hate 30977/ }).click();
  await expect(seed).toHaveValue('30977');
  await page.getByRole('button', { name: 'Find seeds', exact: true }).click();
  await page.getByLabel('Notable or stat').fill('attack damage');
  await page.getByRole('button', { name: /^Unfiltered Brutality / }).click();
  await page.getByRole('button', { name: 'Require Unfiltered Brutality' }).click();
  await page.getByLabel('Minimum copies of Unfiltered Brutality').selectOption('2');
  await page.getByRole('button', { name: 'Find matching seeds' }).click();
  await expect(page.getByText(/2,?194 matching seeds/)).toBeVisible();
  await page.getByRole('button', { name: /4 hits.*33 seeds/ }).click();
  await expect(seed).toHaveValue('1186');
  await expect(page.locator('.tj-hit')).toHaveCount(4);
  await page.getByLabel('Timeless jewel type').selectOption('ht');
  await expect(seed).toHaveValue('');
  await page.getByRole('button', { name: 'Find seeds', exact: true }).click();
  await expect(page.getByRole('button', { name: /^Scorched Earth / })).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByRole('button', { name: 'Find matching seeds' })).toBeDisabled();
});

test('switching leaders at Chaos Inoculation loads each keystone artwork', async ({ page }) => {
  await page.goto('/#jewel=1.0.1,47055,955,Medved');
  const row = page.locator('summary').filter({ hasText: 'Chaos Inoculation' });
  const icon = row.locator('img');
  const leader = page.getByRole('combobox', { name: 'Leader' });
  for (const [name, file] of [
    ['Medved', 'KalguuranDexKeystone'], ['Vorana', 'KalguuranStrKeystone'], ['Olroth', 'KalguuranIntKeystone'],
    ['Amanamu', 'AmanamusDefiance'], ['Kulemak', 'KulemaksSovereignty'], ['Kurgal', 'KurgasAmbition'],
    ['Tecrod', 'TecrodsBrutality'], ['Ulaman', 'UlamansVision'],
  ] as const) {
    if (name === 'Amanamu') {
      await page.getByLabel('Timeless jewel type').selectOption('uh');
      await page.getByLabel('Jewel seed').fill('79');
    }
    await leader.selectOption(name);
    await expect(icon).toHaveAttribute('src', '/jewels/effects/' + file + '.webp');
    await expect(icon).toHaveJSProperty('naturalWidth', 128);
  }
});

test('1.0.0 ignores jewel parameters and offers no jewel controls', async ({ page }) => {
  await page.goto('/#v=1.0.0&c=Witch&uh=45196,79,Amanamu');
  await expect(page.getByRole('button', { name: 'Update to 1.0.1' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Skills & supports/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Timeless jewels/ })).toHaveCount(0);
});

test.describe('mobile jewel sheet', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  test('the Undying Hate guide opens a temporary preview with a Tribute breakdown', async ({ page }) => {
    await page.goto('/guides/timeless-jewels/');
    const url = await page.getByRole('link', { name: /Try Undying Hate/ }).getAttribute('href');
    await page.goto(url!);
    await expect(page.getByLabel('Jewel seed')).toHaveValue('79');
    await page.getByText('Before desecration').tap();
    await expect(page.getByText(/Small passives become Tribute/)).toBeVisible();
    await page.getByText('Before desecration').tap();
    await page.locator('.tj-changes summary').filter({ hasText: 'Steadfast Resolve' }).tap();
    await expect(page.getByText(/8% increased Attack Damage per 10 Tribute/).filter({ visible: true })).toBeVisible();
    await page.getByLabel('Jewel seed').fill('30978');
    await expect(page.getByRole('button', { name: 'Save to build' })).toBeDisabled();
  });

  test('keeps the tree accessible and cancels previews', async ({ page }) => {
    await page.getByRole('button', { name: 'Open build controls' }).tap();
    await page.getByRole('button', { name: 'Timeless jewels' }).tap();
    await expectAlignedJewelFields(page);
    await page.getByRole('button', { name: 'Try seed 955' }).tap();
    await expect(page.getByLabel('Jewel seed')).toHaveValue('955');
    await expectAlignedJewelFields(page);
    const panel = page.getByRole('region', { name: 'Timeless jewels' });
    expect(await panel.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await page.getByRole('button', { name: 'Collapse jewel panel' }).tap();
    await expect(page.getByLabel('Jewel seed')).toBeHidden();
    await page.getByRole('button', { name: 'Expand jewel panel' }).tap();
    await page.getByLabel('Jewel socket').selectOption('21984');
    await page.getByLabel('Jewel seed').fill('6790');
    await expect(page.locator('summary').filter({ hasText: 'Touch of the Grave' })).toContainText('Sensible Precautions');
    await page.getByRole('button', { name: 'Back to build' }).tap();
    await expect(page.getByRole('button', { name: 'Undo' })).toBeDisabled();
  });
});
