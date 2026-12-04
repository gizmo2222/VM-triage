import type { Game, Id, Scenario, StrategyId } from './types';
import { autoPick, commitFixes, createGame, nextRound } from './game';

export interface NearestInstinct {
  /** The strategy whose picks were closest to the player's. Ties go to the earliest id in the list given. */
  id: StrategyId;
  /** Mean overlap per strategy across the quarters played: 1 = the same picks every quarter, 0 = none shared. */
  scores: Record<StrategyId, number>;
}

/** Shared picks over all picks. Two empty lists match. */
function overlap(a: readonly Id[], b: readonly Id[]): number {
  const sa = new Set(a);
  const sb = new Set(b);
  let both = 0;
  for (const id of sa) if (sb.has(id)) both++;
  const either = sa.size + sb.size - both;
  return either === 0 ? 1 : both / either;
}

/**
 * Which order the player played most like. Replays the player's own year
 * quarter by quarter and, at the start of each quarter, asks every strategy
 * what it would have fixed from the backlog the player actually faced. Each
 * quarter scores the overlap (Jaccard) between those picks and the player's;
 * the scores are averaged. Pure and deterministic: same game, same answer.
 */
export function nearestInstinct(scenario: Scenario, game: Game, ids: readonly StrategyId[]): NearestInstinct {
  if (ids.length === 0) throw new Error('nearestInstinct needs at least one strategy');
  const history = game.state.history;
  const totals = {} as Record<StrategyId, number>;
  for (const id of ids) totals[id] = 0;

  // Same seed and same event order rebuild the year the player saw, dice and all.
  let g = createGame(scenario, game.state.seed, { deck: game.truth.deck });
  for (const record of history) {
    if (g.state.phase !== 'choose' || g.state.round !== record.round) throw new Error('nearestInstinct could not replay this game');
    for (const id of ids) totals[id] += overlap(record.fixedIds, autoPick(g, id));
    g = commitFixes(g, scenario, record.fixedIds);
    if (g.state.phase === 'resolved') g = nextRound(g, scenario);
  }

  const rounds = Math.max(1, history.length);
  const scores = {} as Record<StrategyId, number>;
  let best = ids[0]!;
  for (const id of ids) {
    scores[id] = totals[id] / rounds;
    if (scores[id] > scores[best]!) best = id;
  }
  return { id: best, scores };
}
