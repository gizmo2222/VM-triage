import { describe, expect, it } from 'vitest';
import { autoPick, commitFixes, createGame, nextRound } from '../game';
import { hindsight } from '../hindsight';
import { ssvcTier } from '../strategies';
import type { Game, GameEvent, Scenario } from '../types';
import { assets, findings, scenario } from './fixture';

function playOut(s: Scenario, seed: number, pick: (g: Game) => string[], deck?: string[]): Game {
  let g = createGame(s, seed, deck ? { deck } : {});
  for (;;) {
    g = commitFixes(g, s, pick(g));
    if (g.state.phase === 'finished') return g;
    g = nextRound(g, s);
  }
}

const tierOf = (items: ReturnType<typeof hindsight>, id: string) => items.find((i) => i.finding.id === id)?.tier;

const news: GameEvent[] = [
  {
    id: 'e-kev',
    plainTitle: 'On the list',
    techTitle: 'On the list',
    plainBody: '',
    techBody: '',
    effects: [{ kind: 'markKnownExploited', findingId: 'f-scary' }],
  },
  {
    id: 'e-open',
    plainTitle: 'Port opened',
    techTitle: 'Port opened',
    plainBody: '',
    techBody: '',
    effects: [{ kind: 'setExposure', assetId: 'a-db', internetExposed: true }],
  },
  {
    id: 'e-new',
    plainTitle: 'New laptop',
    techTitle: 'New laptop',
    plainBody: '',
    techBody: '',
    effects: [
      {
        kind: 'addAsset',
        asset: { id: 'a-lap', name: 'Laptop', criticality: 4, internetExposed: true, sensitivity: 'internal', records: 0 },
        findings: [{ ...findings[2]!, id: 'f-lap', assetId: 'a-lap', knownExploited: true }],
      },
    ],
  },
  {
    id: 'e-boost',
    plainTitle: 'Zero-day',
    techTitle: 'Zero-day',
    plainBody: '',
    techBody: '',
    effects: [{ kind: 'likelihoodBoost', tag: 'vendor:acme', multiplier: 9 }],
  },
];
const newsScenario: Scenario = { ...scenario, events: news, config: { ...scenario.config, firstEventRound: 1 } };

describe('hindsight (B39)', () => {
  it('tiers the base findings with ssvcTier when no event changed them', () => {
    const g = playOut(scenario, 3, () => []);
    const items = hindsight(scenario, g);
    expect(items).toHaveLength(findings.length);
    const byId = new Map(assets.map((a) => [a.id, a]));
    for (const f of findings) expect(tierOf(items, f.id)).toBe(ssvcTier(f, byId.get(f.assetId)!));
    expect(tierOf(items, 'f-kev')).toBe(3);
    expect(tierOf(items, 'f-mid')).toBe(2);
    expect(tierOf(items, 'f-scary')).toBe(0);
    // Ordered as the ssvc ranker: tiers never rise down the list.
    const tiers = items.map((i) => i.tier);
    expect(tiers).toEqual([...tiers].sort((a, b) => b - a));
  });

  it('replays the permanent news the year drew, even over findings already fixed', () => {
    // f-scary fixed in round 1, before the round 2 news marks it known-exploited.
    const deck = ['e-boost', 'e-kev', 'e-open', 'e-new'];
    const g = playOut(newsScenario, 5, (g) => (g.state.round === 1 ? ['f-scary'] : []), deck);
    const items = hindsight(newsScenario, g);
    expect(items).toHaveLength(findings.length + 1);
    const scary = items.find((i) => i.finding.id === 'f-scary')!;
    expect(scary.finding.knownExploited).toBe(true);
    expect(scary.tier).toBe(3);
    expect(scary.fixedRound).toBe(1);
    expect(scary.brokenInto).toBe(false);
    // The records server opened to the internet: f-mid climbs from Soon to Fix now.
    expect(tierOf(items, 'f-mid')).toBe(3);
    expect(tierOf(items, 'f-lap')).toBe(3);
    // The boost is durational and ssvcTier ignores it: f-kev stays as it was.
    expect(tierOf(items, 'f-kev')).toBe(3);
    expect(tierOf(items, 'f-cheap1')).toBe(0);
  });

  it('leaves out findings from events the year never drew', () => {
    const g = createGame(newsScenario, 5, { deck: ['e-boost', 'e-kev', 'e-open', 'e-new'] });
    // Round 1 is in play: only e-boost drawn so far.
    const items = hindsight(newsScenario, g);
    expect(items.map((i) => i.finding.id)).not.toContain('f-lap');
    expect(tierOf(items, 'f-scary')).toBe(0);
    expect(tierOf(items, 'f-mid')).toBe(2);
  });

  it('records the quarter each fix landed and every real break-in', () => {
    let sawBreakIn = false;
    for (let seed = 1; seed <= 30; seed++) {
      const g = playOut(scenario, seed, (g) => autoPick(g, 'cheapestFirst'));
      const items = hindsight(scenario, g);
      const exploited = new Set(g.state.exploited);
      for (const i of items) {
        expect(i.brokenInto).toBe(exploited.has(i.finding.id));
        const round = g.state.history.find((r) => r.fixedIds.includes(i.finding.id))?.round;
        expect(i.fixedRound).toBe(round);
        if (i.brokenInto) expect(i.fixedRound).toBeUndefined();
      }
      if (exploited.size > 0) sawBreakIn = true;
      expect(hindsight(scenario, g)).toEqual(items);
    }
    expect(sawBreakIn).toBe(true);
  });
});
