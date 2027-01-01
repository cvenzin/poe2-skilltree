/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { DEFAULT_VERSION } from './src/data/versions.ts'
import { EXPORT_GUIDE_DESCRIPTION, PLANNER_DESCRIPTION, plannerTitle, SUPPORT_URL } from './src/siteMetadata.ts'
import { sitemapDates } from './scripts/sitemap.ts'

// https://vite.dev/config/
export default defineConfig({
  base: '/',
  define: {
    'import.meta.env.SUPPORT_URL': JSON.stringify(SUPPORT_URL),
    'import.meta.env.CAMPAIGN_GUIDE_DESCRIPTION': JSON.stringify('Find PoE 2 campaign rewards by act, including 100 Spirit, resistances and 24 passive skill points. Compare permanent bonuses and track them on your tree.'),
    'import.meta.env.EVISCERATE_GUIDE_DESCRIPTION': JSON.stringify('Open a level 90 PoE 2 Master at Arms Eviscerate build. See how to unlock Weapon Set 3, generate Frenzy Charges with Engage and break armour with Sandblast.'),
    'import.meta.env.PLANNER_TITLE': JSON.stringify(plannerTitle(DEFAULT_VERSION)),
    'import.meta.env.PLANNER_DESCRIPTION': JSON.stringify(PLANNER_DESCRIPTION),
    'import.meta.env.EXPORT_GUIDE_DESCRIPTION': JSON.stringify(EXPORT_GUIDE_DESCRIPTION),
    'import.meta.env.GUIDES_DESCRIPTION': JSON.stringify('Plan a Path of Exile 2 passive tree, compare Timeless Jewel seeds, split points between weapon sets and export your build to the game.'),
    'import.meta.env.JEWEL_GUIDE_DESCRIPTION': JSON.stringify('Find Heroic Tragedy and Undying Hate seeds in PoE 2. Preview transformed passives, compare jewel outcomes and share your results.'),
    'import.meta.env.PASSIVE_GUIDE_DESCRIPTION': JSON.stringify('Learn how the PoE 2 passive skill tree works, how many passive points you get, how to change attributes and how to respec your build.'),
    'import.meta.env.WEAPON_GUIDE_DESCRIPTION': JSON.stringify('Learn how weapon set passive points work in PoE 2, where to get them, how to allocate and refund them, and why you might be unable to spend them.'),
    'import.meta.env.TREE_PATCH': JSON.stringify(DEFAULT_VERSION),
  },
  plugins: [react(), sitemapDates()],
  test: {
    include: ['tests/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      reporter: ['text-summary', 'html', 'json-summary'],
      thresholds: {
        lines: 70,
        branches: 70,
        'src/{interaction/pathing,state/allocation,state/persistence,state/shareHash}.ts': {
          perFile: true, lines: 95, branches: 90,
        },
      },
    },
  },
  build: {
    chunkSizeWarningLimit: 750,
    rolldownOptions: {
      input: {
        planner: fileURLToPath(new URL('./index.html', import.meta.url)),
        guides: fileURLToPath(new URL('./guides/index.html', import.meta.url)),
        campaignGuide: fileURLToPath(new URL('./guides/campaign-rewards/index.html', import.meta.url)),
        eviscerateGuide: fileURLToPath(new URL('./guides/master-at-arms/index.html', import.meta.url)),
        jewelGuide: fileURLToPath(new URL('./guides/timeless-jewels/index.html', import.meta.url)),
        passiveGuide: fileURLToPath(new URL('./guides/passive-skill-tree/index.html', import.meta.url)),
        weaponGuide: fileURLToPath(new URL('./guides/weapon-set-points/index.html', import.meta.url)),
        exportGuide: fileURLToPath(new URL('./guides/export-to-poe2/index.html', import.meta.url)),
      },
    },
  },
  resolve: {
    // Force every import of react / react-dom (incl. transitive ones from
    // zustand, @floating-ui/react etc.) to resolve to the *same* module
    // instance — otherwise dev mode can serve a CJS copy alongside the ESM
    // copy and hooks fail with "Cannot read properties of null".
    dedupe: ['react', 'react-dom'],
  },
  optimizeDeps: {
    // Pre-bundle these at server start instead of discovering them lazily.
    // Avoids the "✨ new dependencies optimized → reloading" mid-session
    // cycle that drops in-flight dynamic imports when pixi/viewport are
    // first hit.
    include: ['pixi.js', 'pixi-viewport', 'zustand', '@floating-ui/react'],
  },
})
