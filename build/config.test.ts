import { describe, expect, it } from 'vitest';
import { loadConfigFromFile } from 'vite';
import { resolve } from 'node:path';

// vite.config.ts is bundled and run by Node before any alias exists, so anything it
// imports (build/csp.ts, build/meta.ts and what they pull from content/) must not use
// @engine, @content or @skins. The rest of the suite resolves aliases and cannot see that.
describe('vite.config.ts', () => {
  it('loads outside Vite, as `npm run build` and `npm run dev` load it', async () => {
    const loaded = await loadConfigFromFile(
      { command: 'build', mode: 'production' },
      resolve(import.meta.dirname, '..', 'vite.config.ts'),
    );
    expect(loaded?.config.plugins?.length).toBeGreaterThan(0);
  }, 30_000);
});
