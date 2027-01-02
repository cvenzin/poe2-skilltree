import { expect, test, type Page } from '@playwright/test';

const passive = '/guides/passive-skill-tree/';
const weapons = '/guides/weapon-set-points/';
const campaign = '/guides/campaign-rewards/';
const eviscerate = '/guides/master-at-arms/';
const exportGuide = '/guides/export-to-poe2/';
const upload = 'https://pathofexile2.com/my-account/builds/upload';
const pages = ['/guides/', passive, weapons, exportGuide, '/guides/timeless-jewels/', eviscerate, campaign];

async function checkSupportLink(page: Page) {
  const support = page.getByRole('link', { name: 'Buy me a coffee', exact: true });
  await expect(support).toBeVisible();
  await expect(support).toHaveAttribute('href', 'https://ko-fi.com/poe2planner');
  await expect(support).toHaveAttribute('target', '_blank');
  await expect(support).toHaveAttribute('rel', 'noopener noreferrer');
}

test('About links to all guides and the export dialog links directly to export instructions', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'About this site' }).click();
  await checkSupportLink(page);
  await expect(page.getByRole('link', { name: 'Guides & tutorials' })).toHaveAttribute('href', '/guides/');
  await page.getByRole('button', { name: 'Close site information' }).click();
  await page.getByRole('button', { name: 'Export to PoE 2' }).click();
  await expect(page.getByRole('dialog').getByRole('link', { name: /Import help/ }))
    .toHaveAttribute('href', exportGuide);
});

test('phone users can reach import help before allocating a passive', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Open build controls' }).click();
  const trigger = page.getByRole('button', { name: 'Export to PoE 2' });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'Export to PoE 2' });
  await expect(dialog.getByRole('button', { name: 'Download build' })).toBeDisabled();
  await expect(dialog.getByRole('link', { name: 'Open GGG upload page' })).toHaveAttribute('href', upload);
  const help = dialog.getByRole('link', { name: /Import help/ });
  await expect(help).toBeInViewport({ ratio: 1 });
  const popup = page.waitForEvent('popup');
  await help.click();
  const guide = await popup;
  await expect(guide).toHaveURL(exportGuide);
  await guide.close();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
});

test('guides work on narrow screens without the planner or JavaScript', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, viewport: { width: 360, height: 800 }, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/');
  await page.getByRole('link', { name: 'PoE 2 Planner guides' }).click();
  await expect(page).toHaveURL('/guides/');
  for (const path of pages) {
    await page.goto(path);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://poe2planner.app' + path);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /^[^%]{40,}$/);
    await expect(page.locator('script[src]')).toHaveCount(0);
    await checkSupportLink(page);
    await expect(page.locator('.site-header .ui-primary')).toHaveAttribute('href', '/');
    for (const other of pages.filter(url => url !== path)) {
      await expect(page.locator(`a[href="${other}"]`).first()).toBeVisible();
    }
    for (const picture of await page.locator('img').all()) {
      await expect.poll(() => picture.evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
      if ((await picture.getAttribute('src'))?.startsWith('/guides/')) {
        expect(await picture.evaluate(el => {
          const img = el as HTMLImageElement;
          return [img.naturalWidth, img.naturalHeight];
        })).toEqual([Number(await picture.getAttribute('width')), Number(await picture.getAttribute('height'))]);
      }
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  }
  await page.goto(exportGuide);
  await expect(page).toHaveTitle('How to Export & Import Builds in PoE 2 – Build Planner');
  const shortcut = page.getByRole('link', { name: /Upload it to GGG/ });
  await expect(shortcut).toHaveAttribute('href', upload);
  await expect(shortcut).toBeInViewport();
  const contents = page.getByRole('navigation', { name: 'On this page' });
  for (const id of ['steps', 'console', 'phone', 'windows', 'included', 'help']) {
    await contents.locator(`a[href="#${id}"]`).click();
    await expect(page.locator(`#${id} h2`)).toBeInViewport();
  }
  await expect(page.locator('#phone a[target="_blank"]')).toHaveAttribute('href', upload);
  await page.getByRole('link', { name: 'All guides' }).click();
  await page.getByRole('link', { name: 'Weapon sets', exact: true }).click();
  await page.locator('summary').click();
  await expect(page.locator('details li')).toHaveCount(6);
  await expect(page.locator('details li').last()).toBeVisible();
  await context.close();
});

test('Ranger examples restore the routes and budgets shown in the guides', async ({ page }) => {
  for (const path of [passive, weapons]) {
    await page.goto(path);
    const popup = page.waitForEvent('popup');
    await page.getByRole('link', { name: /Open the (eight-point )?Ranger tree/ }).click();
    const planner = await popup;
    await expect(planner.getByLabel('Game patch')).toHaveValue('1.0.1');
    await expect(planner.getByRole('combobox', { name: 'Class' })).toHaveValue('Ranger');
    await expect(planner.getByRole('button', { name: 'Default for new attribute nodes: Dexterity' })).toBeVisible();
    if (path === passive) {
      await expect(planner.locator('[data-kind="passive"] meter')).toHaveAttribute('value', '8');
    } else {
      const budgets = planner.getByRole('table', { name: 'Active passive totals by weapon set' });
      await expect(budgets.locator('[data-kind="passive"] .budget-chip__value')).toHaveText(['11 / 123', '12 / 123']);
      await expect(budgets.locator('[data-kind="weaponSet1"] .budget-chip__value')).toHaveText('3 / 24');
      await expect(budgets.locator('[data-kind="weaponSet2"] .budget-chip__value')).toHaveText('4 / 24');
    }
    await planner.close();
  }
});

test('the Witch path in the Undying Hate caption has the pictured Tribute and notable', async ({ page }) => {
  await page.goto('/guides/timeless-jewels/');
  const url = await page.getByRole('link', { name: /Open this Witch path/ }).getAttribute('href');
  await page.goto(url!);
  await page.getByRole('button', { name: /Timeless jewels, Undying Hate 79/ }).click();
  await expect(page.getByText('18 Tribute · Main', { exact: true })).toBeVisible();
  await expect(page.locator('.tj-changes summary').filter({ hasText: 'Steadfast Resolve · Main' }))
    .toContainText('Unfiltered Brutality');
});

test('campaign links focus rewards and preserve the existing draft', async ({ page }) => {
  await page.goto('/#v=1.0.1&c=Duelist&q=46213');
  await expect(page.getByRole('combobox', { name: 'Class' })).toHaveValue('Duelist');
  await page.goto(campaign);
  for (const [name, summary] of [
    ['Show all 19 rewards', '19 matches'], ['Highlight the four Spirit rewards', '4 matches'],
    ['Gembloom Skull', '1 / 1'],
  ] as const) {
    const popup = page.waitForEvent('popup');
    await page.getByRole('link', { name }).click();
    const planner = await popup;
    await expect(planner.locator('canvas')).toBeVisible();
    await expect(planner.locator('.tree-search__count')).toHaveText(summary);
    if (name === 'Gembloom Skull') {
      await expect(planner.getByRole('button', { name: 'Mark uncollected' })).toBeVisible();
      await planner.getByRole('button', { name: 'Close inspection' }).click();
    }
    await expect(planner.getByRole('combobox', { name: 'Class' })).toHaveValue('Duelist');
    await planner.close();
  }
});

test('the Eviscerate guide restores three specialised sets, their masteries and six skills', async ({ page }) => {
  await page.goto(weapons + '#weapon-set-3');
  await page.getByRole('link', { name: 'level 90 Eviscerate example' }).click();
  await expect(page).toHaveURL(eviscerate);
  const popup = page.waitForEvent('popup');
  await page.getByRole('link', { name: /Open the level 90 Eviscerate build/ }).click();
  const planner = await popup;
  await expect(planner.getByLabel('Game patch')).toHaveValue('1.0.1');
  await expect(planner.getByRole('combobox', { name: 'Ascendancy' })).toHaveValue('Duelist1');
  const budgets = planner.getByRole('table', { name: 'Active passive totals by weapon set' });
  await expect(budgets.locator('[data-kind="passive"] .budget-chip__value')).toHaveText(Array(3).fill('114 / 124'));
  await expect(budgets.locator('[data-kind^="weaponSet"] .budget-chip__value')).toHaveText(Array(3).fill('17 / 30'));
  await expect(planner.locator('[data-kind="ascendancy"] meter')).toHaveAttribute('value', '8');
  await expect(planner.locator('.toolbar-masteries option:checked')).toHaveText(['Ruin', 'Pinpoint', 'Determination']);
  await planner.getByRole('button', { name: /Skills & supports/ }).click();
  await expect(planner.getByRole('dialog').locator('.gem-row .gem-name')).toHaveText([
    /^Eviscerate/, /^Sandblast/, /^Infernal Cry/, /^Engage/, /^Rending Dash/, /^Scavenged Plating/,
  ]);
  await planner.close();
});

test('the Set 3 section opens a Master at Arms example with three distinct branches', async ({ page }) => {
  await page.goto(weapons);
  await page.getByRole('link', { name: 'Weapon Set 3', exact: true }).click();
  await expect(page).toHaveURL(weapons + '#weapon-set-3');
  await expect(page.getByRole('heading', { name: 'How to unlock Weapon Set 3 in PoE 2' })).toBeInViewport();
  const popup = page.waitForEvent('popup');
  await page.getByRole('link', { name: /Open the Master at Arms tree/ }).click();
  const planner = await popup;
  await expect(planner.getByRole('combobox', { name: 'Class' })).toHaveValue('Duelist');
  await expect(planner.getByRole('combobox', { name: 'Ascendancy' })).toHaveValue('Duelist1');
  const budgets = planner.getByRole('table', { name: 'Active passive totals by weapon set' });
  await expect(budgets.locator('[data-kind^="weaponSet"] .budget-chip__value')).toHaveText(['1 / 30', '1 / 30', '1 / 30']);
  await planner.close();
});
