import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { addSitemapDates } from '../scripts/sitemap';
import { DEFAULT_VERSION } from '../src/data/versions';
import config from '../vite.config';

const sitemap = readFileSync('public/sitemap.xml', 'utf8');
const planner = readFileSync('index.html', 'utf8');
const guide = readFileSync('guides/export-to-poe2/index.html', 'utf8');

describe('public page metadata', () => {
  it('uses the default tree patch for search, social cards and structured data', () => {
    expect(config.define?.['import.meta.env.TREE_PATCH']).toBe(JSON.stringify(DEFAULT_VERSION));
    for (const key of ['description', 'og:description', 'twitter:description']) {
      const tag = planner.split('\n').find(line => line.includes(`"${key}" content=`));
      expect(tag).toContain('%TREE_PATCH%');
    }
    const html = planner.replaceAll('%TREE_PATCH%', DEFAULT_VERSION);
    const documents = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
      .map(match => JSON.parse(match[1]!) as { '@type': string, description?: string });
    expect(documents.find(doc => doc['@type'] === 'WebApplication')?.description).toContain(DEFAULT_VERSION);
  });

  it('dates each canonical URL independently and leaves missing history undated', () => {
    const xml = addSitemapDates(sitemap, paths => {
      if (paths.includes('guides/export-to-poe2/index.html')) return '2026-11-05';
      if (paths.includes(`public/trees/${DEFAULT_VERSION}/data.json`)) return '2026-12-11';
      return '';
    });
    for (const [page, date] of [[planner, '2026-12-11'], [guide, '2026-11-05']] as const) {
      const url = page.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
      expect(xml).toContain(`<loc>${url}</loc>\n    <lastmod>${date}</lastmod>`);
    }
    expect(addSitemapDates(sitemap, () => '')).toBe(sitemap);
  });
});
