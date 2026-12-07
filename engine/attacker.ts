import type { Finding, Game, Id, Scenario } from './types';
import { commitFixes, createGame, nextRound } from './game';
import { exploitProbability } from './resolve';
import { TUNING } from './tuning';

/**
 * What one attacker try at one door came to.
 * - `got-in`: the door was open and the dice beat the odds (the year's break-in).
 * - `blocked`: the player had fixed it, this quarter or earlier, and the dice would have beaten the odds.
 * - `close-call`: the door was open and the dice missed by less than `TUNING.closeCallFactor` times the odds.
 */
export type AttackOutcome = 'got-in' | 'blocked' | 'close-call';

export interface AttackerTry {
  round: number;
  findingId: Id;
  assetId: Id;
  outcome: AttackOutcome;
  /** This quarter's exploit odds for the door, events included (the pro skin may show it; small business must not). */
  odds: number;
  /** The pre-rolled die for this door and quarter. */
  roll: number;
  /** 1-based quarter the player fixed it in, for `blocked`. */
  fixedRound?: number;
}

export interface AttackerRound {
  round: number;
  eventId?: Id;
  /** Easiest door first (highest odds), ties by id: the order an attacker would try them. */
  tries: AttackerTry[];
}

/**
 * B47: the year seen from the attacker's side. Replays the recorded fixes over the
 * game's own ground truth (same rolls, same deck), and at each quarter scores every door
 * the attacker could try, with the odds that quarter's events gave it: open doors
 * whose die beat the odds (`got-in`, exactly the year's exploited incidents), fixed
 * doors whose die would have (`blocked`), and open doors the die only just missed
 * (`close-call`). A fixed door keeps the known-exploited mark later news would have
 * given it. Doors that broke earlier are gone; audit failures are not attacker tries.
 * Works on a finished or unfinished year. Pure and deterministic.
 */
export function attackerView(scenario: Scenario, game: Game): AttackerRound[] {
  const { history } = game.state;
  const created = createGame(scenario, game.state.seed, { deck: game.truth.deck });
  let g: Game = { state: created.state, truth: game.truth };

  /** Every door seen so far, as the news has left it; fixed doors stay here. */
  const doors = new Map<Id, Finding>();
  const fixedIn = new Map<Id, number>();
  const out: AttackerRound[] = [];

  for (const record of history) {
    const { state, truth } = g;
    for (const f of state.backlog) doors.set(f.id, f);
    for (const eff of state.currentEvent?.effects ?? []) {
      const door = eff.kind === 'markKnownExploited' ? doors.get(eff.findingId) : undefined;
      if (door) doors.set(door.id, { ...door, knownExploited: true });
    }
    for (const id of record.fixedIds) fixedIn.set(id, record.round);

    const open = new Set(state.backlog.map((f) => f.id));
    const assets = new Map(state.assets.map((a) => [a.id, a]));
    const tries: AttackerTry[] = [];
    for (const f of doors.values()) {
      const fixedRound = fixedIn.get(f.id);
      const isOpen = open.has(f.id) && fixedRound === undefined;
      if (!isOpen && fixedRound === undefined) continue;
      const asset = assets.get(f.assetId);
      const tl = truth.trueLikelihood[f.id];
      const roll = truth.rolls[f.id]?.[record.round - 1];
      if (!asset || tl === undefined || roll === undefined) throw new Error(`No ground truth for finding ${f.id}`);
      const odds = exploitProbability(f, asset, tl, state.modifiers);
      const base = { round: record.round, findingId: f.id, assetId: f.assetId, odds, roll };
      if (!isOpen) {
        if (roll < odds) tries.push({ ...base, outcome: 'blocked', fixedRound });
      } else if (roll < odds) {
        tries.push({ ...base, outcome: 'got-in' });
      } else if (roll < odds * TUNING.closeCallFactor) {
        tries.push({ ...base, outcome: 'close-call' });
      }
    }
    tries.sort((a, b) => b.odds - a.odds || (a.findingId < b.findingId ? -1 : 1));
    out.push({ round: record.round, eventId: record.eventId, tries });

    g = commitFixes(g, scenario, record.fixedIds);
    if (g.state.phase === 'resolved') g = nextRound(g, scenario);
  }
  return out;
}
