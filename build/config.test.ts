import { describe, expect, it } from 'vitest';
import { loadConfigFromFile } from 'vite';
import { readFileSync } from 'node:fs';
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

// B33: the files Node loads for the config name their relative imports with the
// extension, so they keep working under a loader that does not guess one.
describe('config import chain', () => {
  const chain = ['vite.config.ts', 'vitest.config.ts', 'build/csp.ts', 'build/meta.ts', 'build/aliases.ts'];
  it.each(chain)('%s imports relative files with their extension', (file) => {
    const text = readFileSync(resolve(import.meta.dirname, '..', file), 'utf8');
    const relative = [...text.matchAll(/from\s+'(\.{1,2}\/[^']+)'/g)].map((m) => m[1]);
    for (const spec of relative) expect(spec, `${file}: ${spec}`).toMatch(/\.ts$/);
  });
});
