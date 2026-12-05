import { resolve } from 'node:path';

/**
 * The import aliases, shared by vite.config.ts and vitest.config.ts so the two cannot
 * drift. tsconfig.json cannot import this file, so build/aliases.test.ts checks that its
 * `paths` list the same names and folders.
 *
 * vite.config.ts loads this before any alias exists: keep it free of alias imports.
 */
export const ALIAS_DIRS = {
  '@engine': 'engine',
  '@content': 'content',
  '@skins': 'skins',
} as const;

/** The alias map for Vite's `resolve.alias`, with absolute folders under `root`. */
export function aliases(root: string): Record<string, string> {
  return Object.fromEntries(
    Object.entries(ALIAS_DIRS).map(([name, dir]) => [name, resolve(root, dir)]),
  );
}
