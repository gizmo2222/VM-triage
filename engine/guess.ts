import type { Game, Id, StrategyId } from './types';
import { rankBacklog } from './game';

/** The four instincts whose top picks make the before-and-after guess (B40). All read only what the cards show. */
export const GUESS_STRATEGIES: readonly StrategyId[] = ['severityFirst', 'threatFirst', 'assetFirst', 'cheapestFirst'];

/**
 * B40: the candidates for "Which fix matters most?". Each instinct in turn
 * offers its highest-ranked problem not already offered, round after round,
 * until `n` distinct problems are chosen or the backlog runs out. Reads only
 * the current backlog through visible-info rankers, never the hidden dice, and
 * draws no randomness: same game, same candidates, in the instincts' order.
 */
export function guessCandidates(game: Game, ids: readonly StrategyId[] = GUESS_STRATEGIES, n = 4): Id[] {
  if (ids.length === 0) return [];
  const orders = ids.map((id) => rankBacklog(game, id));
  const cursor = orders.map(() => 0);
  const chosen: Id[] = [];
  const taken = new Set<Id>();
  const want = Math.min(n, game.state.backlog.length);
  while (chosen.length < want) {
    let moved = false;
    for (let i = 0; i < orders.length && chosen.length < want; i++) {
      const order = orders[i]!;
      let at = cursor[i]!;
      while (at < order.length && taken.has(order[at]!.id)) at++;
      const next = order[at];
      cursor[i] = at + 1;
      if (!next) continue;
      chosen.push(next.id);
      taken.add(next.id);
      moved = true;
    }
    if (!moved) break;
  }
  return chosen;
}

export interface GuessOutcome {
  id: Id;
  /** 1-based round the player fixed it in, or undefined if never fixed. */
  fixedRound?: number;
  /** 1-based round of its first real break-in (exploited, not an audit), or undefined. */
  brokenRound?: number;
}

/** B40: what the year did to each guessed problem, in the order given. Pure. */
export function guessOutcomes(game: Game, ids: readonly Id[]): GuessOutcome[] {
  const fixedIn = new Map<Id, number>();
  for (const r of game.state.history) for (const fid of r.fixedIds) if (!fixedIn.has(fid)) fixedIn.set(fid, r.round);
  const brokenIn = new Map<Id, number>();
  for (const inc of game.state.incidents) {
    if (inc.cause === 'exploited' && !brokenIn.has(inc.findingId)) brokenIn.set(inc.findingId, inc.round);
  }
  return ids.map((id) => ({ id, fixedRound: fixedIn.get(id), brokenRound: brokenIn.get(id) }));
}
