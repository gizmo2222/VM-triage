import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { PNG } from 'pngjs';

// B46: the compare mode of tools/ui-shots.mjs on scratch folders (shoot needs a browser and a server).
const script = join(__dirname, 'ui-shots.mjs');
const scratch: string[] = [];

function solid(path: string, w: number, h: number, paint?: (x: number, y: number) => boolean) {
  const png = new PNG({ width: w, height: h });
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const dark = paint?.(x, y) ?? false;
      png.data[i] = png.data[i + 1] = png.data[i + 2] = dark ? 0 : 255;
      png.data[i + 3] = 255;
    }
  mkdirSync(join(path, '..'), { recursive: true });
  writeFileSync(path, PNG.sync.write(png));
}

afterEach(() => {
  for (const d of scratch.splice(0)) rmSync(d, { recursive: true, force: true });
});

describe('ui-shots compare', () => {
  it('reports identical, changed, resized and missing shots and writes diff images', () => {
    const root = mkdtempSync(join(tmpdir(), 'ui-shots-'));
    scratch.push(root);
    const a = join(root, 'a');
    const b = join(root, 'b');
    solid(join(a, 'main', 'same-375.png'), 10, 10);
    solid(join(b, 'main', 'same-375.png'), 10, 10);
    solid(join(a, 'main', 'moved-375.png'), 10, 10);
    solid(join(b, 'main', 'moved-375.png'), 10, 10, (x, y) => x < 5 && y < 2);
    solid(join(a, 'main', 'taller-375.png'), 10, 10);
    solid(join(b, 'main', 'taller-375.png'), 10, 20);
    solid(join(a, 'main', 'gone-375.png'), 10, 10);

    const out = join(root, 'diff');
    const stdout = execFileSync(process.execPath, [script, 'compare', a, b, '--out', out], { encoding: 'utf8' });
    const text = readFileSync(join(out, 'compare.txt'), 'utf8');
    expect(stdout.trim()).toBe(text.trim());
    expect(text).toMatch(/0\.000%\s+0 px\s+10x10\s+main\/same-375\.png/);
    expect(text).toMatch(/10\.000%\s+10 px\s+10x10\s+main\/moved-375\.png/);
    expect(text).toMatch(/50\.000%\s+100 px\s+10x10 vs 10x20\s+main\/taller-375\.png/);
    expect(text).toContain('MISSING in B  main/gone-375.png');
    expect(existsSync(join(out, 'main', 'moved-375.png'))).toBe(true);
    expect(existsSync(join(out, 'main', 'same-375.png'))).toBe(false);

    // --fail-above turns a large diff into exit code 2; re-running over the same folder is safe.
    const strict = spawnSync(process.execPath, [script, 'compare', a, b, '--out', out, '--fail-above', '20'], { encoding: 'utf8' });
    expect(strict.status).toBe(2);
  });

  it('exits 1 on a missing folder or an unknown mode', () => {
    const missing = spawnSync(process.execPath, [script, 'compare', join(tmpdir(), 'no-such-a'), join(tmpdir(), 'no-such-b')], { encoding: 'utf8' });
    expect(missing.status).toBe(1);
    expect(spawnSync(process.execPath, [script, 'nope'], { encoding: 'utf8' }).status).toBe(1);
  });
});
