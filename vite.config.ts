/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { DEFAULT_VERSION } from './src/data/versions.ts'
import { GGG_UPLOAD_URL, pageMetadata, SUPPORT_URL } from './src/siteMetadata.ts'
import { sitemapDates } from './scripts/sitemap.ts'

// https://vite.dev/config/
export default defineConfig({
  base: '/',
  define: Object.fromEntries(
    Object.entries({ GGG_UPLOAD_URL, SUPPORT_URL, TREE_PATCH: DEFAULT_VERSION, ...pageMetadata(DEFAULT_VERSION) })
      .map(([key, value]) => [`import.meta.env.${key}`, JSON.stringify(value)]),
  ),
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
