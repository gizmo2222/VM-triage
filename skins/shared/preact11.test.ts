import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

/**
 * Preact 11 changed runtime behaviour that neither typecheck nor happy-dom shows (B45):
 * core no longer adds `px` to numeric style values, no longer applies `defaultProps`,
 * and a `ref` on a component now reaches the DOM node it renders rather than the instance.
 * The skins avoid all three; this keeps them out.
 */
const skinsDir = resolve(import.meta.dirname, '..');

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return sources(p);
    return /\.tsx?$/.test(e.name) && !/\.test\.tsx?$/.test(e.name) ? [p] : [];
  });
}

const files = sources(skinsDir).map((p) => ({ p, text: readFileSync(p, 'utf-8') }));

describe('preact 11 runtime rules (B45)', () => {
  it('runs on preact 11', () => {
    const pkg = JSON.parse(readFileSync(resolve(skinsDir, '..', 'package.json'), 'utf-8'));
    expect(pkg.dependencies.preact).toMatch(/^\^11\./);
  });

  it('finds the skin sources', () => {
    expect(files.length).toBeGreaterThan(20);
  });

  it('writes inline styles as strings with units, never style objects', () => {
    expect(files.filter((f) => /style=\{\{/.test(f.text)).map((f) => f.p)).toEqual([]);
  });

  it('uses no defaultProps or forwardRef', () => {
    expect(files.filter((f) => /defaultProps|forwardRef/.test(f.text)).map((f) => f.p)).toEqual([]);
  });

  it('puts refs only on DOM elements, not on components', () => {
    expect(files.filter((f) => /<[A-Z]\w*\b[^>]*\bref=/.test(f.text)).map((f) => f.p)).toEqual([]);
  });
});
