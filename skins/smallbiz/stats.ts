/**
 * The player's record on this device (B21): how many years they have finished
 * and their best (lowest) year cost per business. Costs differ by business, so
 * the best is kept per pack. No streaks of any kind. It lives in localStorage
 * under one key and never leaves the browser. Every access is wrapped: private
 * windows and locked-down browsers can throw on the getter itself.
 */

export interface DeviceStats {
  v: 1;
  /** Finished years on this device, every business together. */
  played: number;
  /** Lowest year cost per pack id. */
  best: Record<string, number>;
}

/** What the report says about this year against the record. */
export type DeviceStanding = 'first' | 'firstHere' | 'newBest' | 'notBest';

export interface DeviceYear {
  /** This year's number on this device (the count after recording it). */
  played: number;
  /** The best year cost at this business, this year included. */
  best: number;
  standing: DeviceStanding;
}

export const STATS_KEY = 'whatfirst:stats';

export function emptyStats(): DeviceStats {
  return { v: 1, played: 0, best: {} };
}

const isCount = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0;

/** A parsed record, or empty when anything about it is off. */
export function parseStats(raw: string | null | undefined): DeviceStats {
  if (!raw) return emptyStats();
  try {
    const s = JSON.parse(raw) as Partial<DeviceStats> | null;
    if (!s || s.v !== 1 || !isCount(s.played)) return emptyStats();
    if (!s.best || typeof s.best !== 'object' || Array.isArray(s.best)) return emptyStats();
    const best: Record<string, number> = {};
    for (const [k, c] of Object.entries(s.best)) {
      if (!isCount(c)) return emptyStats();
      best[k] = c;
    }
    return { v: 1, played: s.played, best };
  } catch {
    return emptyStats();
  }
}

/** Add one finished year. Pure: returns the new record and where this year stands. */
export function recordYear(prev: DeviceStats, packId: string, cost: number): { stats: DeviceStats; year: DeviceYear } {
  const before = prev.best[packId];
  const played = prev.played + 1;
  const best = before === undefined ? cost : Math.min(before, cost);
  const standing: DeviceStanding = played === 1 ? 'first' : before === undefined ? 'firstHere' : cost < before ? 'newBest' : 'notBest';
  return { stats: { v: 1, played, best: { ...prev.best, [packId]: best } }, year: { played, best, standing } };
}

/** The record as it stands, for a report shown again after a reload (nothing new recorded). */
export function standingOf(stats: DeviceStats, packId: string): DeviceYear | undefined {
  const best = stats.best[packId];
  return stats.played > 0 && best !== undefined ? { played: stats.played, best, standing: 'notBest' } : undefined;
}

function storage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

export function loadStats(): DeviceStats {
  try {
    return parseStats(storage()?.getItem(STATS_KEY));
  } catch {
    return emptyStats();
  }
}

/** True when the record was written; false when storage is missing, full or blocked. */
export function saveStats(stats: DeviceStats): boolean {
  try {
    const s = storage();
    if (!s) return false;
    s.setItem(STATS_KEY, JSON.stringify(stats));
    return true;
  } catch {
    return false;
  }
}

/**
 * Record a finished year in storage. Undefined when it could not be saved, so
 * the report never claims a record this device is not keeping.
 */
export function recordFinishedYear(packId: string, cost: number): DeviceYear | undefined {
  const { stats, year } = recordYear(loadStats(), packId, cost);
  return saveStats(stats) ? year : undefined;
}
