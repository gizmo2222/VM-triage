import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { resolve } from 'node:path';
import { cspPlugin } from './build/csp';
import { metaPlugin } from './build/meta';

// BASE_PATH is set by the FlintScope site deploy to "/game/".
// Locally it defaults to "/" so `npm run dev` works without config.
// SITE_ORIGIN (default https://flintscope.com) and BASE_PATH make the
// absolute share-card URLs in build/meta.ts.
//
// The practitioner edition is parked and is not published. It still runs under
// `npm run dev` at /pro/, but a build only includes it when GAME_PRO=1.
// The team host sheet (B27, team/index.html) is always built.
const withPro = process.env.GAME_PRO === '1';

export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  plugins: [preact(), cspPlugin(), metaPlugin()],
  resolve: {
    alias: {
      '@engine': resolve(import.meta.dirname, 'engine'),
      '@content': resolve(import.meta.dirname, 'content'),
      '@skins': resolve(import.meta.dirname, 'skins'),
    },
  },
  build: {
    rollupOptions: {
      input: {
        smallbiz: resolve(import.meta.dirname, 'index.html'),
        team: resolve(import.meta.dirname, 'team/index.html'),
        ...(withPro ? { pro: resolve(import.meta.dirname, 'pro/index.html') } : {}),
      },
    },
  },
});
