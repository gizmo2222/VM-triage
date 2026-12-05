import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ALIAS_DIRS, aliases } from './aliases';

const root = resolve(import.meta.dirname, '..');
const tsconfig = JSON.parse(readFileSync(resolve(root, 'tsconfig.json'), 'utf8')) as {
  compilerOptions: { paths: Record<string, string[]> };
};

describe('import aliases', () => {
  it('tsconfig paths list the same aliases and folders as build/aliases.ts', () => {
    const expected = Object.fromEntries(
      Object.entries(ALIAS_DIRS).map(([name, dir]) => [`${name}/*`, [`./${dir}/*`]]),
    );
    expect(tsconfig.compilerOptions.paths).toEqual(expected);
  });

  it('resolves each alias to an absolute folder under the root', () => {
    expect(aliases(root)).toEqual({
      '@engine': resolve(root, 'engine'),
      '@content': resolve(root, 'content'),
      '@skins': resolve(root, 'skins'),
    });
  });
});
