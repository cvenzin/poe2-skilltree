import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { addSitemapDates } from '../scripts/sitemap';
import { DEFAULT_VERSION } from '../src/data/versions';
import { pageMetadata, PLANNER_DESCRIPTION } from '../src/siteMetadata';
import Attribution from '../src/ui/Attribution';
import config from '../vite.config';

const sitemap = readFileSync('public/sitemap.xml', 'utf8');
const planner = readFileSync('index.html', 'utf8');
const guide = readFileSync('guides/export-to-poe2/index.html', 'utf8');
const overview = readFileSync('guides/index.html', 'utf8');
const passive = readFileSync('guides/passive-skill-tree/index.html', 'utf8');
const weapons = readFileSync('guides/weapon-set-points/index.html', 'utf8');
const jewels = readFileSync('guides/timeless-jewels/index.html', 'utf8');
const campaign = readFileSync('guides/campaign-rewards/index.html', 'utf8');
const eviscerate = readFileSync('guides/master-at-arms/index.html', 'utf8');
const about = renderToStaticMarkup(createElement(Attribution));

describe('public page metadata', () => {
  it('keeps the project disclaimer on all public pages and in the license', () => {
    const disclaimer = "This product isn't affiliated with or endorsed by Grinding Gear Games in any way.";
    for (const text of [readFileSync('LICENSE', 'utf8'), about, guide, overview, passive, weapons, jewels, eviscerate, campaign]) {
      expect(text.replace(/&(?:#x27|#39|apos);/gi, "'").replace(/\s+/g, ' ')).toContain(disclaimer);
    }
  });

  it('directs crawlers to the sitemap on the planner canonical origin', () => {
    const canonical = planner.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
    expect(canonical).toBe('https://poe2planner.app/');
    expect(readFileSync('public/robots.txt', 'utf8').split(/\r?\n/)).toContain(`Sitemap: ${canonical}sitemap.xml`);
  });

  const pages = [
    ['PLANNER', planner, true],
    ['GUIDES', overview, false],
    ['PASSIVE_GUIDE', passive, true],
    ['WEAPON_GUIDE', weapons, true],
    ['EXPORT_GUIDE', guide, false],
    ['JEWEL_GUIDE', jewels, true],
    ['EVISCERATE_GUIDE', eviscerate, true],
    ['CAMPAIGN_GUIDE', campaign, true],
  ] as const;

  it.each(pages)('keeps %s search, social and structured metadata in sync', (key, html, versioned) => {
    const metadata = pageMetadata(DEFAULT_VERSION);
    const title = metadata[`${key}_TITLE`];
    const description = metadata[`${key}_DESCRIPTION`];
    const future = pageMetadata('2.10.0');
    expect(future[`${key}_TITLE`]).toBe(versioned ? title.replace(DEFAULT_VERSION, '2.10.0') : title);
    expect(title.includes(`(${DEFAULT_VERSION})`)).toBe(versioned);
    const rendered = html.replace(/%([A-Z_]+)%/g, (token, name: string) => {
      const value = config.define?.[`import.meta.env.${name}`];
      return value ? JSON.parse(value) : token;
    });
    expect(rendered).toContain(`<title>${title}</title>`);
    expect(rendered).toContain(`name="description" content="${description}"`);
    for (const card of ['og', 'twitter']) {
      expect(rendered).toContain(`"${card}:title" content="${title}"`);
      expect(rendered).toContain(`"${card}:description" content="${description}"`);
    }
    const docs = [...rendered.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
      .map(match => JSON.parse(match[1]!));
    expect(docs).toContainEqual(expect.objectContaining({
      '@type': html === overview ? 'CollectionPage' : 'WebPage', name: title, description,
    }));
    if (html === planner) {
      expect(docs).toContainEqual(expect.objectContaining({
        '@type': 'WebApplication', description: expect.stringContaining(DEFAULT_VERSION),
      }));
    }
  });

  it('shares the description and excludes the About button and panel from snippets', () => {
    expect(planner).toContain('<p>%PLANNER_DESCRIPTION%</p>');
    expect(about).toMatch(/<div [^>]*data-nosnippet[^>]*><button [^>]*aria-label="About this site"/);
    expect(about).toContain(`<p>${PLANNER_DESCRIPTION}</p>`);
  });

  it('uses page-specific square images for search and Open Graph and wide cards for X', async () => {
    const wide = 'https://poe2planner.app/passive-tree.jpg';
    const plannerImage = 'https://poe2planner.app/passive-tree-square.jpg';
    const guideImage = 'https://poe2planner.app/guides/export-passive-tree.jpg';
    expect(guide).toContain(`<img src="%BASE_URL%${new URL(guideImage).pathname.slice(1)}"`);
    expect(sitemap).toContain('xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"');
    const entries = addSitemapDates(sitemap, () => '2026-12-22').split('<url>');
    const pages = [
      [planner, plannerImage], [guide, guideImage], [overview, plannerImage],
      [passive, 'https://poe2planner.app/guides/ranger.jpg'],
      [weapons, 'https://poe2planner.app/guides/sets-hero.jpg'],
      [jewels, 'https://poe2planner.app/guides/timeless.jpg'],
      [campaign, 'https://poe2planner.app/guides/campaign-rewards.jpg'],
      [eviscerate, 'https://poe2planner.app/guides/master-at-arms.jpg'],
    ] as const;
    expect(entries).toHaveLength(pages.length + 1);
    for (const [html, square] of pages) {
      const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
      const entry = entries.find(item => item.includes(`<loc>${canonical}</loc>`));
      expect(entry).toContain(`<image:loc>${square}</image:loc>`);
      expect(html).toContain('name="robots" content="index, follow, max-image-preview:large"');
      const documents = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
        .map(match => JSON.parse(match[1]!) as { '@type': string, primaryImageOfPage?: string, image?: string });
      const pageType = html === overview ? 'CollectionPage' : 'WebPage';
      expect(documents.find(doc => doc['@type'] === pageType)?.primaryImageOfPage).toBe(square);
      if (html === planner) {
        expect(documents.find(doc => doc['@type'] === 'WebApplication')?.image).toBe(square);
      }
      expect(html).toContain(`property="og:image" content="${square}"`);
      expect(html).toContain('property="og:image:type" content="image/jpeg"');
      expect(html).toContain('property="og:image:width" content="1200"');
      expect(html).toContain('property="og:image:height" content="1200"');
      expect(html).toContain(`name="twitter:image" content="${wide}"`);
      expect(html).toContain('name="twitter:card" content="summary_large_image"');
    }
    for (const url of new Set([wide, ...pages.map(([, image]) => image)])) {
      const metadata = await sharp(`public${new URL(url).pathname}`).metadata();
      expect(metadata).toMatchObject({ format: 'jpeg', width: 1200, height: url === wide ? 630 : 1200 });
    }
  });

  it('dates each canonical URL independently and leaves missing history undated', () => {
    const xml = addSitemapDates(sitemap, paths => {
      if (paths.includes('guides/index.html')) return '2026-12-25';
      if (paths.includes('guides/campaign-rewards')) return '2026-12-30';
      if (paths.includes('guides/master-at-arms/index.html')) return '2027-01-01';
      if (paths.includes('guides/timeless-jewels/index.html')) return '2026-12-31';
      if (paths.includes('guides/passive-skill-tree/index.html')) return '2026-12-26';
      if (paths.includes('guides/weapon-set-points/index.html')) return '2026-12-27';
      if (paths.includes('guides/export-to-poe2/index.html')) return '2026-11-05';
      if (paths.includes(`public/trees/${DEFAULT_VERSION}/data.json`)) return '2026-12-11';
      return '';
    });
    for (const [page, date] of [
      [planner, '2026-12-11'], [guide, '2026-11-05'], [overview, '2026-12-25'],
      [passive, '2026-12-26'], [weapons, '2026-12-27'], [jewels, '2026-12-31'],
      [eviscerate, '2027-01-01'], [campaign, '2026-12-30'],
    ] as const) {
      const url = page.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
      expect(xml).toContain(`<loc>${url}</loc>\n    <lastmod>${date}</lastmod>`);
    }
    expect(addSitemapDates(sitemap, () => '')).toBe(sitemap);
  });
});
