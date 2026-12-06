import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/** Layout rules that tests in happy-dom cannot see, checked in app.css itself. */
const css = readFileSync(resolve(import.meta.dirname, 'app.css'), 'utf-8');

/** The bodies of every `@media (max-width: 559px)` block. */
function phoneBlocks(): string[] {
  const out: string[] = [];
  const re = /@media \(max-width: 559px\) \{/g;
  for (let m = re.exec(css); m; m = re.exec(css)) {
    let depth = 1;
    let i = m.index + m[0].length;
    const start = i;
    while (depth > 0 && i < css.length) {
      if (css[i] === '{') depth++;
      else if (css[i] === '}') depth--;
      i++;
    }
    out.push(css.slice(start, i - 1));
  }
  return out;
}

describe('event slip on a phone (B28)', () => {
  it('wraps the summary so the title takes a full line under the kicker', () => {
    const block = phoneBlocks().find((b) => b.includes('.slip summary'));
    expect(block).toBeDefined();
    expect(block).toMatch(/\.slip summary \{[^}]*flex-wrap: wrap/);
    expect(block).toMatch(/\.slip__kicker \+ \.slip__title \{[^}]*flex: 1 1 calc\(100% - 3rem\)/);
  });

  it('never clips the title at any width', () => {
    const slipRules = css.match(/\.slip[^{]*\{[^}]*\}/g) ?? [];
    for (const rule of slipRules) {
      expect(rule).not.toMatch(/text-overflow|line-clamp|white-space: nowrap[^}]*\.slip__title/);
    }
    expect(css).not.toMatch(/\.slip__title \{[^}]*(text-overflow|line-clamp|white-space: nowrap)/);
  });
});

describe('two-column breakpoint (B42)', () => {
  it('uses DESKTOP_MIN_WIDTH in the media queries and never the old 900 px', async () => {
    const { DESKTOP_MIN_WIDTH } = await import('./screens/Round');
    const mins = [...css.matchAll(/@media[^{]*\(min-width: (\d+)px\)/g)].map((m) => Number(m[1]));
    const maxes = [...css.matchAll(/@media[^{]*\(max-width: (\d+)px\)/g)].map((m) => Number(m[1]));
    expect(mins).toContain(DESKTOP_MIN_WIDTH);
    expect(maxes).toContain(DESKTOP_MIN_WIDTH - 1);
    expect(css).not.toMatch(/\b(900|899)px/);
  });
});
