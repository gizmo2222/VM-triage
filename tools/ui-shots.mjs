#!/usr/bin/env node
// UI screenshot pass for both skins (B46). Two modes:
//
//   node tools/ui-shots.mjs shoot --url http://localhost:4311 --out ui-shots/p11
//   node tools/ui-shots.mjs compare ui-shots/p10 ui-shots/p11 --out ui-shots/diff
//
// `shoot` drives the installed Playwright Chromium (no download) through every
// screen at 375, 768 and 1280 px with reduced motion (pass "main"), then once at
// 375 px with motion on (pass "motion") and once with forced colours (pass
// "forced"). Each screen gets a PNG, an axe-core run and the console errors,
// written to <out>/<pass>/<screen>-<width>.png, <out>/axe.json,
// <out>/console.json and <out>/summary.txt.
// `compare` pixel-diffs every PNG present in both folders and writes diff PNGs
// plus <out>/compare.txt (percentage of differing pixels per shot).
//
// Exit codes: 0 done, 1 a failure (a screen could not be reached, bad arguments),
// 2 with --strict when axe found violations or the console had errors, or with
// --fail-above <pct> when a diff is larger than that.
// The clock, Math.random and crypto.getRandomValues are pinned, and every run is
// served from one origin (http://ui-shots.test, routed to --url), so two runs
// against different servers render the same thing.

import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative } from 'node:path';

const require = createRequire(import.meta.url);

function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--')) out[key] = true;
      else {
        out[key] = next;
        i++;
      }
    } else out._.push(a);
  }
  return out;
}

function fail(msg) {
  console.error(`ui-shots: ${msg}`);
  process.exit(1);
}

function defaultChromium() {
  if (process.env.UI_SHOTS_CHROMIUM) return process.env.UI_SHOTS_CHROMIUM;
  const root = join(process.env.LOCALAPPDATA ?? join(process.env.HOME ?? '', '.cache'), 'ms-playwright');
  if (!existsSync(root)) return undefined;
  // Prefer the headless shell (it starts where the full browser may be blocked), newest first.
  const rank = (d) => Number(d.split('-').pop()) * 2 + (d.startsWith('chromium_headless_shell') ? 1 : 0);
  const dirs = readdirSync(root)
    .filter((d) => /^chromium(_headless_shell)?-\d+$/.test(d))
    .sort((a, b) => rank(b) - rank(a));
  for (const d of dirs) {
    for (const exe of [
      'chrome-headless-shell-win64/chrome-headless-shell.exe',
      'chrome-headless-shell-linux64/chrome-headless-shell',
      'chrome-win64/chrome.exe',
      'chrome-win/chrome.exe',
      'chrome-linux/chrome',
      'chrome-mac/Chromium.app/Contents/MacOS/Chromium',
    ]) {
      const p = join(root, d, exe);
      if (existsSync(p)) return p;
    }
  }
  return undefined;
}

// ---- screens ---------------------------------------------------------------

const SEED = 'b46';
const ORIGIN = 'http://ui-shots.test';
const FIX = 'q1:wifi-password,email-mfa';

/** Each screen: a path to open and optional steps to reach the state to shoot. */
function screens() {
  const game = `?b=dental&s=${SEED}`;
  return [
    { name: 'sb-intro', path: '/' },
    { name: 'sb-guess', path: '/', steps: [['click', '.intro .btn--brass.btn--big'], ['wait', 'section.guess']] },
    { name: 'sb-round', path: `/${game}&fix=${FIX}`, steps: [['wait', 'button[data-asset]']] },
    {
      name: 'sb-round-panel',
      path: `/${game}&fix=${FIX}`,
      full: false,
      steps: [['click', 'button[data-asset]'], ['wait', '#asset-panel .fcard__main']],
    },
    {
      name: 'sb-result',
      path: `/${game}&fix=${FIX}`,
      steps: [
        ['click', 'button[data-asset]'],
        ['click', '#asset-panel .fcard__main:not([aria-disabled])'],
        // Close the panel first: on a phone the bottom sheet covers the commit bar.
        ['click', '#asset-panel .panel__head .btn'],
        ['click', '#commit'],
        ['reveal'],
      ],
    },
    { name: 'sb-report', path: `/${game}&auto=blended`, full: true, steps: [['wait', '.report']] },
    { name: 'team', path: '/team/', full: true },
    { name: 'deck', path: '/deck/?b=dental', full: true },
    { name: 'pro-intro', path: '/pro/', full: true },
    { name: 'pro-round', path: `/pro/${game}&fix=${FIX}`, full: true },
    {
      name: 'pro-result',
      path: `/pro/${game}&fix=${FIX}`,
      full: true,
      steps: [['click', '.commit button.btn'], ['wait', 'main .btn--brass.btn--big']],
    },
    { name: 'pro-report', path: `/pro/${game}&auto=blended`, full: true },
  ];
}

async function runSteps(page, steps = []) {
  for (const [kind, sel] of steps) {
    if (kind === 'click') {
      await page.locator(sel).first().click({ timeout: 10_000 });
    } else if (kind === 'wait') {
      await page.locator(sel).first().waitFor({ state: 'visible', timeout: 10_000 });
    } else if (kind === 'reveal') {
      // The reveal is a timed month-by-month run; its last state shows the Next button.
      await page
        .locator('main .btn--brass.btn--big')
        .first()
        .waitFor({ state: 'visible', timeout: 30_000 });
    }
  }
}

async function shoot(args) {
  const base = String(args.url ?? '').replace(/\/$/, '');
  if (!base) fail('shoot needs --url <base>');
  const outDir = String(args.out ?? 'ui-shots/run');
  const exe = args.chromium ? String(args.chromium) : defaultChromium();
  if (!exe || !existsSync(exe)) fail(`no Chromium found; pass --chromium <path to chrome.exe> (tried ${exe ?? 'nothing'})`);
  const widths = String(args.widths ?? '375,768,1280').split(',').map(Number).filter((n) => n > 0);
  const only = args.only ? String(args.only).split(',') : undefined;

  const { chromium } = require('playwright-core');
  const axeSource = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

  const passes = [
    ...widths.map((w) => ({ pass: 'main', width: w, reducedMotion: 'reduce', forcedColors: 'none' })),
    { pass: 'motion', width: 375, reducedMotion: 'no-preference', forcedColors: 'none' },
    { pass: 'forced', width: 375, reducedMotion: 'reduce', forcedColors: 'active' },
  ];
  const list = screens().filter((s) => !only || only.includes(s.name));

  const browser = await chromium.launch({ executablePath: exe, headless: true });
  const axeResults = [];
  const consoleResults = [];
  const failures = [];
  try {
    for (const p of passes) {
      mkdirSync(join(outDir, p.pass), { recursive: true });
      for (const s of list) {
        // A fresh context per screen: empty sessionStorage and localStorage (resume.ts, stats.ts).
        const context = await browser.newContext({
          viewport: { width: p.width, height: p.width < 700 ? 812 : p.width < 1000 ? 1024 : 800 },
          deviceScaleFactor: 1,
          reducedMotion: p.reducedMotion,
          forcedColors: p.forcedColors,
          colorScheme: 'light',
          locale: 'en-US',
          timezoneId: 'UTC',
        });
        await context.addInitScript(() => {
          // Pinned randomness, one stream per source: libraries may draw from Math.random at load
          // (preact 10 does, preact 11 does not), which must not shift the codes drawn from crypto.
          const stream = (seed) => () => {
            seed = (seed + 0x6d2b79f5) | 0;
            let r = Math.imul(seed ^ (seed >>> 15), 1 | seed);
            r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
            return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
          };
          Math.random = stream(0x2f6b46);
          // randomSeed() in skins/shared/seed.ts draws from crypto.
          const bytes = stream(0x5eed46);
          crypto.getRandomValues = (arr) => {
            for (let i = 0; i < arr.length; i++) arr[i] = Math.floor(bytes() * 2 ** (8 * arr.BYTES_PER_ELEMENT));
            return arr;
          };
        });
        // Every run is served from one fixed origin, so links that print the host match across servers.
        await context.route(`${ORIGIN}/**`, async (route) => {
          const u = new URL(route.request().url());
          const response = await route.fetch({ url: base + u.pathname + u.search });
          await route.fulfill({ response });
        });
        const page = await context.newPage();
        await page.clock.setFixedTime(new Date('2026-12-02T12:00:00Z'));
        const msgs = [];
        page.on('console', (m) => {
          if (m.type() === 'error' || m.type() === 'warning') msgs.push(`${m.type()}: ${m.text()}`);
        });
        page.on('pageerror', (e) => msgs.push(`pageerror: ${e.message}`));
        page.on('response', (r) => {
          if (r.status() >= 400) msgs.push(`http ${r.status()}: ${r.url()}`);
        });
        page.on('requestfailed', (r) => {
          if (!r.url().startsWith('data:')) msgs.push(`request failed: ${r.url()} ${r.failure()?.errorText ?? ''}`);
        });
        const id = `${p.pass}/${s.name}-${p.width}`;
        try {
          await page.goto(ORIGIN + s.path, { waitUntil: 'networkidle' });
          await runSteps(page, s.steps);
          await page.evaluate(() => document.fonts.ready);
          await page.waitForTimeout(p.reducedMotion === 'reduce' ? 300 : 1500);
          await page.screenshot({ path: join(outDir, `${id}.png`), fullPage: s.full ?? true, animations: 'disabled', caret: 'hide' });
          await page.evaluate(axeSource);
          const axe = await page.evaluate(async () => {
            // eslint-disable-next-line no-undef
            const r = await window.axe.run(document, { resultTypes: ['violations'] });
            return r.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, targets: v.nodes.map((n) => n.target.join(' ')) }));
          });
          axeResults.push({ shot: id, violations: axe });
        } catch (e) {
          failures.push(`${id}: ${e.message.split('\n')[0]}`);
        }
        consoleResults.push({ shot: id, messages: msgs });
        await context.close();
        process.stdout.write('.');
      }
    }
  } finally {
    await browser.close();
  }
  process.stdout.write('\n');

  writeFileSync(join(outDir, 'axe.json'), JSON.stringify(axeResults, null, 2));
  writeFileSync(join(outDir, 'console.json'), JSON.stringify(consoleResults, null, 2));
  const violations = axeResults.flatMap((r) => r.violations.map((v) => `${r.shot}: ${v.id} (${v.impact}) x${v.targets.length} ${v.targets.slice(0, 3).join(' | ')}`));
  const errors = consoleResults.flatMap((r) => r.messages.map((m) => `${r.shot}: ${m}`));
  const shots = axeResults.length;
  const summary = [
    `url ${base}  shots ${shots}  failures ${failures.length}  axe violations ${violations.length}  console messages ${errors.length}`,
    ...failures.map((f) => `FAIL ${f}`),
    ...violations.map((v) => `AXE  ${v}`),
    ...errors.map((m) => `LOG  ${m}`),
  ].join('\n');
  writeFileSync(join(outDir, 'summary.txt'), summary + '\n');
  console.log(summary);
  if (failures.length) process.exit(1);
  if (args.strict && (violations.length || errors.length)) process.exit(2);
}

// ---- compare ---------------------------------------------------------------

function pngsUnder(dir) {
  const found = [];
  const walk = (d) => {
    for (const name of readdirSync(d)) {
      const p = join(d, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (name.endsWith('.png')) found.push(relative(dir, p).replace(/\\/g, '/'));
    }
  };
  walk(dir);
  return found.sort();
}

function padTo(png, width, height, PNG) {
  if (png.width === width && png.height === height) return png;
  const out = new PNG({ width, height });
  // Opaque magenta, so the extra rows of a taller page always count as different.
  for (let i = 0; i < out.data.length; i += 4) out.data.set([255, 0, 255, 255], i);
  PNG.bitblt(png, out, 0, 0, png.width, png.height, 0, 0);
  return out;
}

async function compare(args) {
  const [a, b] = args._;
  if (!a || !b) fail('compare needs <dirA> <dirB>');
  if (!existsSync(a) || !existsSync(b)) fail(`missing folder: ${existsSync(a) ? b : a}`);
  const outDir = String(args.out ?? 'ui-shots/diff');
  const threshold = args.threshold ? Number(args.threshold) : 0.1;
  const { PNG } = require('pngjs');
  const pixelmatch = (await import('pixelmatch')).default;

  const left = pngsUnder(a);
  const right = new Set(pngsUnder(b));
  const lines = [];
  let worst = 0;
  for (const rel of left) {
    if (!right.has(rel)) {
      lines.push(`MISSING in B  ${rel}`);
      continue;
    }
    right.delete(rel);
    const pa = PNG.sync.read(readFileSync(join(a, rel)));
    const pb = PNG.sync.read(readFileSync(join(b, rel)));
    const w = Math.max(pa.width, pb.width);
    const h = Math.max(pa.height, pb.height);
    const diff = new PNG({ width: w, height: h });
    const n = pixelmatch(padTo(pa, w, h, PNG).data, padTo(pb, w, h, PNG).data, diff.data, w, h, { threshold });
    const pct = (100 * n) / (w * h);
    worst = Math.max(worst, pct);
    const size = pa.width === pb.width && pa.height === pb.height ? `${w}x${h}` : `${pa.width}x${pa.height} vs ${pb.width}x${pb.height}`;
    lines.push(`${pct.toFixed(3).padStart(8)}%  ${String(n).padStart(8)} px  ${size.padEnd(22)} ${rel}`);
    if (n > 0) {
      const target = join(outDir, rel);
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, PNG.sync.write(diff));
    }
  }
  for (const rel of right) lines.push(`MISSING in A  ${rel}`);
  mkdirSync(outDir, { recursive: true });
  const text = [`compare ${a} -> ${b}  threshold ${threshold}  worst ${worst.toFixed(3)}%`, ...lines].join('\n');
  writeFileSync(join(outDir, 'compare.txt'), text + '\n');
  console.log(text);
  if (args['fail-above'] !== undefined && worst > Number(args['fail-above'])) process.exit(2);
}

// ---- main ------------------------------------------------------------------

const args = parseArgs(process.argv.slice(2));
const mode = args._.shift();
const run = mode === 'shoot' ? shoot : mode === 'compare' ? compare : undefined;
if (!run) fail('usage: ui-shots.mjs shoot --url <base> --out <dir> [--chromium <exe>] [--widths 375,768,1280] [--only a,b] [--strict]\n       ui-shots.mjs compare <dirA> <dirB> --out <dir> [--threshold 0.1] [--fail-above <pct>]');
run(args).catch((e) => fail(e.stack ?? String(e)));
