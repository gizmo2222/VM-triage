import { defineConfig } from 'vitest/config';
import preact from '@preact/preset-vite';
import { aliases } from './build/aliases.ts';

// Tests share the alias block but not vite.config.ts itself, which adds the build-only
// CSP and meta plugins and the page inputs.
export default defineConfig({
  plugins: [preact()],
  resolve: { alias: aliases(import.meta.dirname) },
  test: {
    include: ['engine/**/*.test.ts', 'content/**/*.test.ts', 'skins/**/*.test.{ts,tsx}', 'build/**/*.test.ts', 'tools/**/*.test.ts'],
    environment: 'node',
  },
});
