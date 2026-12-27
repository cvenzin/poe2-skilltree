import { expect, test as base, type Page } from '@playwright/test';

type OpenPlanner = (page: Page, url: string) => Promise<void>;

export const test = base.extend<{ openPlanner: OpenPlanner }>({
  openPlanner: [async ({ page }, use) => {
    const errors: string[] = [];
    const open: OpenPlanner = async (target, url) => {
      target.on('pageerror', error => errors.push(error.message));
      target.on('console', message => {
        if (message.type() === 'error') errors.push(message.text());
      });
      target.on('response', response => {
        if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
      });
      target.on('requestfailed', request => errors.push(`${request.failure()?.errorText} ${request.url()}`));
      await target.goto(url);
      await expect(target.locator('canvas')).toBeVisible();
    };
    await open(page, '/');
    await use(open);
    expect(errors, 'Browser errors and failed requests').toEqual([]);
  }, { auto: true }],
});

export function points(page: Page, kind: 'passive' | 'ascendancy' = 'passive') {
  return page.locator(`[data-kind="${kind}"] meter`);
}

/** Search centres the selected node in the space beside the toolbar. Check
 * the actual Pixi hit target before clicking, including after camera moves. */
export async function clickNode(page: Page, name: string, preview?: string, query = name) {
  const search = page.getByRole('searchbox');
  await search.fill(query);
  await search.press('Enter');
  const panel = await page.getByRole('region', { name: 'Build planner' }).boundingBox();
  const canvas = page.locator('canvas');
  const bounds = await canvas.boundingBox();
  if (!panel || !bounds) throw new Error('Expected the toolbar and canvas to be visible');
  const position = { x: (bounds.width + panel.x + panel.width) / 2, y: bounds.height / 2 };
  const tooltip = page.getByRole('region', { name: 'Node inspection' });
  await expect(async () => {
    await canvas.hover({ position });
    await expect(tooltip).toContainText(name, { timeout: 500 });
  }).toPass({ timeout: 10_000 });
  if (preview) await expect(tooltip).toContainText(preview);
  await canvas.click({ position });
}
