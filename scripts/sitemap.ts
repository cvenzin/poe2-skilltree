import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';
import { DEFAULT_VERSION } from '../src/data/versions.ts';

const sources = {
  'https://poe2planner.app/': [
    'index.html', 'src/App.tsx', 'src/ui', 'src/data/versions.ts', 'src/siteMetadata.ts',
    `public/trees/${DEFAULT_VERSION}/data.json`,
  ],
  'https://poe2planner.app/guides/': [
    'guides/index.html', 'public/passive-tree-square.jpg', 'public/guides/*.jpg', 'src/siteMetadata.ts',
  ],
  'https://poe2planner.app/guides/passive-skill-tree/': [
    'src/siteMetadata.ts', 'src/data/versions.ts',
    'guides/passive-skill-tree/index.html', 'public/guides/ranger.jpg',
    'public/guides/savagery.webp', 'public/guides/attribute.webp',
  ],
  'https://poe2planner.app/guides/campaign-rewards/': [
    'src/siteMetadata.ts', 'src/data/versions.ts',
    'guides/campaign-rewards', 'public/guides/campaign-rewards.jpg', 'src/data/campaign.ts',
  ],
  'https://poe2planner.app/guides/master-at-arms/': [
    'src/siteMetadata.ts', 'src/data/versions.ts',
    'guides/master-at-arms/index.html', 'guides/master-at-arms/build.css',
    'public/guides/master-at-arms.jpg', 'public/skills-1.0.webp',
  ],
  'https://poe2planner.app/guides/weapon-set-points/': [
    'src/siteMetadata.ts', 'src/data/versions.ts',
    'guides/weapon-set-points/index.html', 'public/guides/sets-hero.jpg',
    'public/guides/budget.webp', 'public/guides/set-*.webp',
  ],
  'https://poe2planner.app/guides/timeless-jewels/': [
    'src/siteMetadata.ts', 'src/data/versions.ts',
    'guides/timeless-jewels/index.html', 'public/guides/timeless.jpg', 'public/guides/undying-hate.jpg',
    'public/guides/jewel-targets.jpg', 'src/jewels', 'src/ui/jewels',
  ],
  'https://poe2planner.app/guides/export-to-poe2/': [
    'guides/export-to-poe2/index.html', 'public/guides/export-*', 'src/siteMetadata.ts',
  ],
};

function git(...args: string[]) {
  const result = spawnSync('git', args, { encoding: 'utf8' });
  return result.status === 0 ? result.stdout.trim() : '';
}

export function addSitemapDates(xml: string, lastChange: (paths: string[]) => string) {
  for (const [url, paths] of Object.entries(sources)) {
    const date = lastChange(paths);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    const location = `<loc>${url}</loc>`;
    xml = xml.replace(location, `${location}\n    <lastmod>${date}</lastmod>`);
  }
  return xml;
}

/** Only annotate the production copy. A shallow checkout can give every file the same date. */
export function sitemapDates(): Plugin {
  return {
    name: 'sitemap-dates',
    apply: 'build',
    writeBundle({ dir }) {
      if (!dir || git('rev-parse', '--is-shallow-repository') !== 'false') return;
      const file = join(dir, 'sitemap.xml');
      const xml = readFileSync(file, 'utf8');
      writeFileSync(file, addSitemapDates(xml, (paths) => git('log', '-1', '--format=%cs', '--', ...paths)));
    },
  };
}
