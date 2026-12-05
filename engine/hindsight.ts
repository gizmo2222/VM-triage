import type { Finding, Game, GameState, Id, Scenario } from './types';
import { applyImmediate } from './game';
import { ssvc, ssvcTier } from './strategies';

/** 3 is the most urgent, 0 the least. Same buckets as `ssvcTier`. */
export type HindsightTier = 0 | 1 | 2 | 3;

export interface HindsightItem {
  /** The finding as the year's drawn events left it (known-exploited flag set by news). */
  finding: Finding;
  tier: HindsightTier;
  /** 1-based round the player fixed it in, or undefined if never fixed. */
  fixedRound?: number;
  /** A real break-in (exploited), not an audit failure. */
  brokenInto: boolean;
}

/**
 * B39: looking back on a year, the plain verdict a simple decision tree
 * (`ssvcTier`) gives every finding the year had: the scenario's own plus those
 * added by events the year drew. Each drawn event's permanent effects are
 * replayed over all of them, fixed or not, so a finding the news later marked
 * as known-exploited counts as such. Durational effects (likelihood boosts,
 * budget changes, audits) are left out: `ssvcTier` reads only the card and its
 * room, never this quarter's modifiers. Ordered as the `ssvc` ranker orders
 * them. Pure and deterministic.
 */
export function hindsight(scenario: Scenario, game: Game): HindsightItem[] {
  const { state, truth } = game;
  let view: GameState = {
    ...state,
    assets: scenario.assets.map((a) => ({ ...a })),
    backlog: scenario.findings.map((f) => ({ ...f, tags: f.tags.slice() })),
  };
  for (const id of truth.deck.slice(0, state.deckCursor)) {
    const event = scenario.events.find((e) => e.id === id);
    if (!event) throw new Error(`Deck references unknown event ${id}`);
    for (const eff of event.effects) view = applyImmediate(view, eff);
  }

  const fixedIn = new Map<Id, number>();
  for (const r of state.history) for (const fid of r.fixedIds) fixedIn.set(fid, r.round);
  const broken = new Set(state.exploited);
  const assetById = new Map(view.assets.map((a) => [a.id, a]));

  return ssvc(view.backlog, view.assets).map((finding) => ({
    finding,
    tier: ssvcTier(finding, assetById.get(finding.assetId)!) as HindsightTier,
    fixedRound: fixedIn.get(finding.id),
    brokenInto: broken.has(finding.id),
  }));
}
