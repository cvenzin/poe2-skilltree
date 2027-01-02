import { expect, test as base, type Page } from '@playwright/test';

type OpenPlanner = (page: Page, url: string) => Promise<void>;

export const test = base.extend<{ openPlanner: OpenPlanner; initialPath: string }>({
  initialPath: ['/', { option: true }],
  openPlanner: [async ({ page, initialPath }, use) => {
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
      if (!url.startsWith('/guides/')) await expect(target.locator('canvas')).toBeVisible();
    };
    await open(page, initialPath);
    await use(open);
    expect(errors, 'Browser errors and failed requests').toEqual([]);
  }, { auto: true }],
});

// Start on the guide so navigation doesn't cancel the planner's lazy artwork requests.
export const jewelGuideTest = test.extend({ initialPath: '/guides/timeless-jewels/' });

export function points(page: Page, kind: 'passive' | 'ascendancy' = 'passive') {
  return page.locator(`[data-kind="${kind}"] meter`);
}

// Offsets relative to socket 45196 in the 1.0.1 export.
const jewelNodeOffsets = {
  'Steadfast Resolve': [-422.63, 413],
  'Colossal Shield': [0, 493],
  'Attribute 63114': [-380.13, -967.52],
} as const;

/** The sheet resizes before Pixi reframes the socket. Wait for a stable
 * image of the exposed tree so we can send exactly one touch, without hover. */
export async function tapJewelNode(page: Page, node: keyof typeof jewelNodeOffsets) {
  const panel = page.getByRole('region', { name: 'Timeless jewels' });
  const canvas = page.locator('canvas');
  await expect(canvas).toBeVisible();
  const exposedTree = async () => {
    const { width, height } = (await canvas.boundingBox())!;
    const box = (await panel.boundingBox())!;
    const x = box.x + box.width;
    return box.x === 0 ? { x: 0, y: 0, width, height: box.y } : { x, y: 0, width: width - x, height };
  };
  let previous: Buffer | undefined;
  await expect.poll(async () => {
    const clip = await exposedTree();
    const frame = await page.screenshot({ clip: { ...clip, height: Math.floor(clip.height) } });
    const stable = previous?.equals(frame);
    previous = frame;
    return stable;
  }, { message: 'Wait for the jewel camera to settle' }).toBe(true);

  const [dx, dy] = jewelNodeOffsets[node];
  const { x, width, height } = await exposedTree();
  const scale = Math.min(width, height) / (1260 * 2.35);
  await page.touchscreen.tap(x + width / 2 + dx * scale, height / 2 + dy * scale);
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
