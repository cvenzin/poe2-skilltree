import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { addSitemapDates } from '../scripts/sitemap';
import { DEFAULT_VERSION } from '../src/data/versions';
import { EXPORT_GUIDE_DESCRIPTION, PLANNER_DESCRIPTION, plannerTitle } from '../src/siteMetadata';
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

  it.each(['1.0.0', '1.0.1', '1.1.3', '2.10.0'])(
    'keeps the full patch in the title for tree %s', version => {
      expect(plannerTitle(version)).toBe(`PoE2 Passive Skill Tree Planner – Path of Exile 2 (${version})`);
    },
  );

  it('uses the default release in the page and social titles', () => {
    expect(config.define?.['import.meta.env.PLANNER_TITLE']).toBe(JSON.stringify(plannerTitle(DEFAULT_VERSION)));
    expect(planner).toContain('<title>%PLANNER_TITLE%</title>');
    expect(planner).toContain('property="og:title" content="%PLANNER_TITLE%"');
    expect(planner).toContain('name="twitter:title" content="%PLANNER_TITLE%"');
  });

  it('shares the description and excludes the About button and panel from snippets', () => {
    expect(config.define?.['import.meta.env.PLANNER_DESCRIPTION']).toBe(JSON.stringify(PLANNER_DESCRIPTION));
    expect(planner).toContain('name="description" content="%PLANNER_DESCRIPTION%"');
    expect(planner).toContain('<p>%PLANNER_DESCRIPTION%</p>');
    expect(about).toMatch(/<div [^>]*data-nosnippet[^>]*><button [^>]*aria-label="About this site"/);
    expect(about).toContain(`<p>${PLANNER_DESCRIPTION}</p>`);
  });

  it('keeps the full default patch in social descriptions and structured data', () => {
    expect(config.define?.['import.meta.env.TREE_PATCH']).toBe(JSON.stringify(DEFAULT_VERSION));
    for (const key of ['og:description', 'twitter:description']) {
      const tag = planner.split('\n').find(line => line.includes(`"${key}" content=`));
      expect(tag).toContain('%TREE_PATCH%');
    }
    const html = planner.replaceAll('%TREE_PATCH%', DEFAULT_VERSION);
    const documents = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
      .map(match => JSON.parse(match[1]!) as { '@type': string, description?: string });
    expect(documents.find(doc => doc['@type'] === 'WebApplication')?.description).toContain(DEFAULT_VERSION);
  });

  it('shares the export description across search, social cards and structured data', () => {
    expect(config.define?.['import.meta.env.EXPORT_GUIDE_DESCRIPTION']).toBe(JSON.stringify(EXPORT_GUIDE_DESCRIPTION));
    for (const key of ['description', 'og:description', 'twitter:description']) {
      expect(guide).toContain(`"${key}" content="%EXPORT_GUIDE_DESCRIPTION%"`);
    }
    expect(guide).toContain('"description": "%EXPORT_GUIDE_DESCRIPTION%"');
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
