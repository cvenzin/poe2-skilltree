import { expect } from '@playwright/test';
import { test } from './planner';

const first = 'Glorifying the defilement of 20173 souls in tribute to Ulaman';
const notable = 'One Conquered Notable Passive Skill becomes Certain Hand';
const attribute = 'Conquered Attribute Passive Skills also grant +2 to Tribute (desecrated)';

test('pastes an owned jewel, compares final rolls and replaces same-seed mods across reloads', async ({ page }) => {
  await page.getByRole('button', { name: 'Timeless jewels' }).click();
  await page.getByRole('button', { name: 'I have a jewel' }).click();
  const seed = page.getByLabel('Jewel seed');
  const paste = async (lines: string[]) => {
    await seed.evaluate((input, text) => {
      const clipboardData = new DataTransfer();
      clipboardData.setData('text/plain', text);
      input.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }));
    }, lines.join('\r\n'));
  };
  const small = 'Conquered Small Passive Skills also grant 3% increased Armour';
  await paste([first, attribute, attribute]);
  await expect(page.getByText(/Undying Hate allows one attribute bonus/)).toBeVisible();
  await paste([first, attribute, small, notable, 'One Conquered Notable Passive Skill becomes Unburdened Shadow']);
  await expect(seed).toHaveValue('20173');
  await page.getByLabel('Jewel socket').selectOption('60735');
  await page.getByText('4 desecrated mods').click();
  await expect(page.getByText('Each attribute passive · +2 to Tribute')).toBeVisible();
  const trade = page.getByLabel('Search PoE 2 trade');
  await trade.click();
  const link = page.getByRole('link', { name: 'Seed 20173' });
  await expect(link).toHaveAttribute('href', /desecrated.stat_1119086588/);
  await expect(page.getByText('Trade can’t filter for Certain Hand or Unburdened Shadow. Check the listing.')).toBeVisible();
  await page.getByText(/^Desecrated modifiers/).click();
  await expect(page.getByLabel('Minimum Tribute')).toHaveValue('2');
  await page.getByLabel('Minimum Tribute').selectOption('4');
  await expect(page.getByLabel('Minimum Armour')).toHaveValue('3');
  await expect(page.getByLabel('Minimum Modifier count')).toHaveValue('4');
  await expect(page.getByLabel('Add desecrated modifier')).toHaveCount(0);
  await expect(link).toHaveAttribute('href', /desecrated.stat_1119086588.*min%22%3A4.*desecrated.stat_970480050.*min%22%3A3.*pseudo_number_of_desecrated_mods.*min%22%3A4/);
  await expect(page.getByText('Each attribute passive · +2 to Tribute')).toBeVisible();
  await trade.click();
  await expect(page.locator('.tj-changes summary').filter({ hasText: 'Catapult' })).toContainText('Certain Hand');
  await page.getByText('Find best socket').click();
  await page.getByLabel('Desired notable or stat').fill('Certain Hand');
  await expect(page.locator('.tj-card').first()).toContainText('Certain Hand');
  await expect(page.locator('.tj-card').first()).toContainText('0 Tribute');
  await page.getByRole('button', { name: 'Back to preview' }).click();
  await page.getByRole('button', { name: 'Save to build' }).click();
  const saved = page.getByRole('button', { name: /Timeless jewels.*20173/ });
  await page.reload();
  await saved.click();
  await expect(page.getByText('4 desecrated mods')).toBeVisible();
  await paste([first, notable]);
  await trade.click();
  await expect(link).not.toHaveAttribute('href', /desecrated.stat/);
  await trade.click();
  await page.getByRole('button', { name: 'Replace jewel' }).click();
  await page.getByRole('button', { name: 'Undo' }).click();
  await page.getByRole('button', { name: 'Share', exact: true }).click();
  await expect(page).toHaveURL(/uh=60735,20173,Ulaman,tribute2,armour3,n19,n3/);
  await page.reload();
  await saved.click();
  await expect(page.getByText('4 desecrated mods')).toBeVisible();
  await page.getByRole('button', { name: 'Next seed' }).click();
  await expect(page.getByText('Before desecration')).toBeVisible();
});

test.describe('mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  test('edits the guide’s trade minimums without changing the jewel', async ({ page }) => {
    await page.goto('/guides/timeless-jewels/');
    const url = await page.getByRole('link', { name: /two-filter example/ }).getAttribute('href');
    await page.goto(url!);
    const more = page.getByLabel('More jewel actions');
    await more.tap();
    await page.getByLabel('Search PoE 2 trade').tap();
    await expect(page.getByText('2 active')).toBeVisible();
    await page.getByText(/^Desecrated modifiers/).tap();
    await expect(page.getByLabel('Minimum Tribute')).toHaveValue('4');
    await expect(page.getByLabel('Minimum Armour')).toHaveValue('3');
    const add = page.getByLabel('Add desecrated modifier');
    await expect(add.locator('option')).toHaveText(['+ Add modifier', 'Modifier count']);
    await page.getByLabel('Remove Armour filter').tap();
    await expect(add.locator('option[value="str"]')).toHaveCount(0);
    await expect(add.locator('option[value="armour"]')).toHaveCount(1);
    await expect(add.locator('option[value="tribute"]')).toHaveCount(0);
    await add.selectOption('count');
    await page.getByLabel('Minimum Modifier count').selectOption('4');
    await page.getByLabel('Remove Tribute filter').tap();
    await page.getByLabel('Back to preview').tap();
    await expect(page.getByText('2 desecrated mods')).toBeVisible();
    await more.tap();
    await page.getByLabel('Search PoE 2 trade').tap();
    const link = page.getByRole('link', { name: 'Seed 79' });
    await expect(link).toHaveAttribute('href', /pseudo.pseudo_number_of_desecrated_mods.*min%22%3A4/);
    await expect(link).not.toHaveAttribute('href', /desecrated.stat/);
  });

  test('opens the guide example and inspects both overrides', async ({ page }) => {
    await page.goto('/guides/timeless-jewels/');
    const url = await page.getByRole('link', { name: /Undying Hate 20173/ }).getAttribute('href');
    await page.goto(url!);
    await expect(page.getByText('4 desecrated mods')).toBeVisible();
    for (const name of ['Certain Hand', 'Unburdened Shadow']) {
      const row = page.locator('.tj-changes details').filter({ hasText: name });
      await row.locator('summary').tap();
      await expect(row.locator('.tj-stats')).toContainText('Desecrated');
      await expect(row.locator('.tj-stats')).toContainText('100 Tribute');
    }
    await page.getByLabel('More jewel actions').tap();
    await page.getByLabel('Search PoE 2 trade').tap();
    await expect(page.getByText('3 active')).toBeVisible();
    await page.getByText(/^Desecrated modifiers/).tap();
    await expect(page.getByLabel('Minimum Modifier count')).toHaveValue('4');
    await expect(page.getByText('Trade can’t filter for Certain Hand or Unburdened Shadow. Check the listing.')).toBeVisible();
    await page.setViewportSize({ width: 1280, height: 720 });
    await expect(page.getByText('4 desecrated mods')).toBeVisible();
    await expect(page.getByLabel('More jewel actions')).toHaveCount(0);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByLabel('More jewel actions')).toBeVisible();
    await expect(page.getByText('4 desecrated mods')).toBeVisible();
  });
});
