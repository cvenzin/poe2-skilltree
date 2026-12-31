/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { DEFAULT_VERSION } from './src/data/versions.ts'
import { EXPORT_GUIDE_DESCRIPTION, PLANNER_DESCRIPTION, plannerTitle } from './src/siteMetadata.ts'
import { sitemapDates } from './scripts/sitemap.ts'

// https://vite.dev/config/
export default defineConfig({
  base: '/',
  define: {
    'import.meta.env.PLANNER_TITLE': JSON.stringify(plannerTitle(DEFAULT_VERSION)),
    'import.meta.env.PLANNER_DESCRIPTION': JSON.stringify(PLANNER_DESCRIPTION),
    'import.meta.env.EXPORT_GUIDE_DESCRIPTION': JSON.stringify(EXPORT_GUIDE_DESCRIPTION),
    'import.meta.env.GUIDES_DESCRIPTION': JSON.stringify('Plan a Path of Exile 2 passive tree, compare Timeless Jewel seeds, split points between weapon sets and export your build to the game.'),
    'import.meta.env.JEWEL_GUIDE_DESCRIPTION': JSON.stringify('Check Undying Hate and Heroic Tragedy seeds with the free PoE 2 Timeless Jewel calculator. Compare sockets, preview Tribute and find matching notables on 1.0.1.'),
    'import.meta.env.PASSIVE_GUIDE_DESCRIPTION': JSON.stringify('Follow an eight-point Ranger path in PoE 2. Learn how passives, attributes and keystones work, count your points and respec a route.'),
    'import.meta.env.WEAPON_GUIDE_DESCRIPTION': JSON.stringify('See how PoE 2 weapon set passive points work. Unlock specialization points, compare two Ranger branches and check how many points each set uses.'),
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
