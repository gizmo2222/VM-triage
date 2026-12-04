import type { Game, Id, Scenario } from '@engine/types';
import { commitFixes, createGame, nextRound } from '@engine/index';

/**
 * Keep a year alive across Reload and Back (B7). The game is deterministic from
 * pack, seed and the fixes chosen each quarter, so that is all we store, in
 * sessionStorage (this tab only, gone when it closes). Every access is wrapped:
 * private windows and locked-down browsers can throw on the getter itself.
 */

export type SavedScreen = 'round' | 'result' | 'report';

export interface SavedYear {
  v: 1;
  packId: string;
  seed: number;
  /** Fixes committed in each finished quarter, in order. */
  picks: Id[][];
  screen: SavedScreen;
}

export const RESUME_KEY = 'whatfirst:year';

function storage(): Storage | undefined {
  try {
    return window.sessionStorage;
  } catch {
    return undefined;
  }
}

export function saveYear(year: Omit<SavedYear, 'v'>): void {
  try {
    storage()?.setItem(RESUME_KEY, JSON.stringify({ v: 1, ...year }));
  } catch {
    // Full or blocked storage: the game still plays, it just won't survive a reload.
  }
}

export function clearYear(): void {
  try {
    storage()?.removeItem(RESUME_KEY);
  } catch {
    // Nothing to clear.
  }
}

const SCREENS: readonly string[] = ['round', 'result', 'report'];

/** The saved year, if one parses cleanly. Anything malformed reads as none. */
export function loadYear(): SavedYear | undefined {
  let raw: string | null | undefined;
  try {
    raw = storage()?.getItem(RESUME_KEY);
  } catch {
    return undefined;
  }
  if (!raw) return undefined;
  try {
    const y = JSON.parse(raw) as Partial<SavedYear>;
    if (y.v !== 1 || typeof y.packId !== 'string' || typeof y.seed !== 'number' || !Number.isInteger(y.seed)) return undefined;
    if (typeof y.screen !== 'string' || !SCREENS.includes(y.screen)) return undefined;
    if (!Array.isArray(y.picks) || !y.picks.every((r) => Array.isArray(r) && r.every((id) => typeof id === 'string'))) return undefined;
    return { v: 1, packId: y.packId, seed: y.seed, picks: y.picks, screen: y.screen };
  } catch {
    return undefined;
  }
}

/**
 * Replay a saved year. Strict: any fix that no longer applies (content changed
 * since it was saved) or a screen that does not match the replayed phase gives
 * undefined, and the player starts from the intro instead of a wrong year.
 */
export function replayYear(scenario: Scenario, year: SavedYear): Game | undefined {
  try {
    let g = createGame(scenario, year.seed);
    year.picks.forEach((ids, i) => {
      if (i > 0) g = nextRound(g, scenario);
      g = commitFixes(g, scenario, ids);
    });
    const phase = g.state.phase;
    if (year.screen === 'round') {
      if (phase === 'resolved') g = nextRound(g, scenario);
      return g.state.phase === 'choose' ? g : undefined;
    }
    if (year.screen === 'result') return year.picks.length > 0 && phase !== 'choose' ? g : undefined;
    return phase === 'finished' ? g : undefined;
  } catch {
    return undefined;
  }
}

/** What to save for a game on a given screen. */
export function yearOf(packId: string, seed: number, game: Game, screen: SavedScreen): Omit<SavedYear, 'v'> {
  return { packId, seed, picks: game.state.history.map((r) => r.fixedIds.slice()), screen };
}
