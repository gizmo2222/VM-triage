import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Contrast gate on the theme. Every pairing the skin uses for text must
 * clear WCAG AA (4.5:1). Change a colour, this tells you what broke.
 */
const css = readFileSync(resolve(import.meta.dirname, 'theme.css'), 'utf-8');

function token(name: string): string {
  const m = css.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`));
  if (!m) throw new Error(`token --${name} not found in theme.css`);
  return m[1]!;
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r!) + 0.7152 * lin(g!) + 0.0722 * lin(b!);
}

function contrast(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** [text token, surface token, where it is used] */
const textPairs: [string, string, string][] = [
  ['ink', 'paper', 'body text'],
  ['ink', 'card', 'card text'],
  ['ink', 'brass', 'brass button label'],
  ['ink', 'brass-soft', 'picked card text'],
  ['paper', 'ink', 'primary button, coach bubble'],
  ['brass', 'ink', 'stamp, CTA kicker'],
  ['slate-soft', 'ink', 'CTA fine print'],
  ['brass-text', 'paper', 'kickers'],
  ['paper', 'brass-text', 'open tile count'],
  ['brass-text', 'card', 'badge, bar chart you row'],
  ['brass-text', 'brass-soft', 'cash label'],
  ['slate', 'paper', 'masthead subtitle, hints'],
  ['slate', 'card', 'tile status, card meta'],
  ['slate', 'paper-deep', 'report totals labels'],
  ['bad', 'card', 'break-in kicker'],
  ['bad', 'bad-soft', 'cleanup strip, negative cash'],
  ['ink', 'bad-soft', 'result tile hit this quarter'],
  ['slate', 'bad-soft', 'result tile status, hit this quarter'],
  ['warn', 'card', 'event kicker'],
  ['good', 'good-soft', 'quiet quarter'],
];

describe('theme contrast', () => {
  it.each(textPairs)('%s on %s (%s) clears 4.5:1', (fg, bg) => {
    expect(contrast(token(fg), token(bg))).toBeGreaterThanOrEqual(4.5);
  });
});

describe('font fallbacks (B41)', () => {
  const stacks: [string, string][] = [
    ['font-body', 'Plex Sans Fallback'],
    ['font-display', 'Spectral Fallback'],
    ['font-mono', 'Plex Mono Fallback'],
  ];

  it.each(stacks)('--%s lists %s right after the brand face', (name, fallback) => {
    const m = css.match(new RegExp(`--${name}:\\s*'[^']+',\\s*'([^']+)'`));
    expect(m?.[1]).toBe(fallback);
  });

  it.each(stacks)('%s: %s is a local face with size-adjust and overrides', (_name, fallback) => {
    const block = css.match(new RegExp(`@font-face\\s*\\{[^}]*'${fallback}'[^}]*\\}`))?.[0] ?? '';
    expect(block).toMatch(/src:\s*local\(/);
    expect(block).not.toMatch(/url\(/);
    for (const prop of ['size-adjust', 'ascent-override', 'descent-override', 'line-gap-override']) {
      expect(block).toContain(`${prop}:`);
    }
  });

  it('the small-business entry loads at most four IBM Plex files', () => {
    const main = readFileSync(resolve(import.meta.dirname, 'main.tsx'), 'utf-8');
    const plex = main.match(/@fontsource\/ibm-plex-[a-z]+\/[^']+/g) ?? [];
    expect(plex.length).toBeLessThanOrEqual(4);
  });
});
