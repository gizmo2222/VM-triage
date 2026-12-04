import { seedFromString } from '@engine/prng';

/**
 * Seed and scenario live in the URL so a run can be shared:
 *   ?b=dental&s=1a2b3c   (s is base36 of a uint32)
 *
 * The rule is simple so it round-trips: anything that is valid base36, at most
 * 7 characters and no bigger than a uint32 (1z141z3) is a base36 number.
 * Anything else is a word and gets hashed, so big codes never wrap onto small ones.
 * seedToParam always emits at most 7 base36 characters, so what we write is
 * what we read back.
 */

export interface UrlParams {
  packId?: string;
  seed?: number;
  /** What the sender of a shared link says they lost (`l`, whole dollars). Unverified: show it as a claim. */
  claim?: number;
}

/** A sender's claimed loss: whole dollars, at most nine digits. Anything else is ignored. */
export function parseClaimParam(raw: string | null | undefined): number | undefined {
  const t = raw?.trim();
  return t && /^\d{1,9}$/.test(t) ? Number(t) : undefined;
}

export function parseSeedParam(raw: string | null | undefined): number | undefined {
  if (raw === null || raw === undefined) return undefined;
  const t = raw.trim();
  if (t === '') return undefined;
  if (/^[0-9a-z]{1,7}$/i.test(t)) {
    const code = t.toLowerCase();
    const n = parseInt(code, 36);
    // Out of range: hash it, case-insensitively like every other code.
    return n <= 0xffffffff ? n : seedFromString(code);
  }
  return seedFromString(t);
}

export function readUrl(search: string = window.location.search): UrlParams {
  const q = new URLSearchParams(search);
  const seed = parseSeedParam(q.get('s') ?? q.get('seed'));
  const packId = (q.get('b') ?? q.get('business'))?.trim().toLowerCase() || undefined;
  const claim = parseClaimParam(q.get('l'));
  return claim === undefined ? { packId, seed } : { packId, seed, claim };
}

export function seedToParam(seed: number): string {
  return (seed >>> 0).toString(36);
}

/** `claim` adds the sender's loss (`l`) for the challenge line on the receiver's intro. */
export function buildUrl(packId: string, seed: number, base: string = window.location.href, claim?: number): string {
  const u = new URL(base);
  u.search = '';
  u.hash = '';
  u.searchParams.set('b', packId);
  u.searchParams.set('s', seedToParam(seed));
  if (claim !== undefined) u.searchParams.set('l', String(Math.max(0, Math.round(claim))));
  return u.toString();
}

export function writeUrl(packId: string, seed: number): void {
  const next = buildUrl(packId, seed);
  if (next !== window.location.href) window.history.replaceState(null, '', next);
}

/** Not the engine's PRNG. Only used to pick a fresh seed when the URL has none. */
export function randomSeed(): number {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0]!;
}

/**
 * ISO 8601 week of a UTC date, as "2026-W49": weeks start on Monday and week 1
 * holds the year's first Thursday, so the last days of December can be week 1
 * of the next year.
 */
export function isoWeekKey(date: Date = new Date()): string {
  const day = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  const weekday = (new Date(day).getUTCDay() + 6) % 7; // Monday 0 ... Sunday 6
  const thursday = new Date(day + (3 - weekday) * 86_400_000);
  const year = thursday.getUTCFullYear();
  const week = 1 + Math.floor((thursday.getTime() - Date.UTC(year, 0, 1)) / (7 * 86_400_000));
  return `${year}-W${String(week).padStart(2, '0')}`;
}

/** Same backlog for everyone in the same UTC week (Monday to Sunday). The small-business intro uses this. */
export function weeklySeed(date: Date = new Date()): number {
  return seedFromString(isoWeekKey(date));
}

/** Same backlog for everyone on the same calendar day. Skin 2 uses this. */
export function dailySeed(date: Date = new Date()): number {
  const key = `${date.getUTCFullYear()}-${date.getUTCMonth() + 1}-${date.getUTCDate()}`;
  return seedFromString(key);
}
