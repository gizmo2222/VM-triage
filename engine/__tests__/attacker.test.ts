import { describe, expect, it } from 'vitest';
import { attackerView } from '../attacker';
import { autoPick, commitFixes, createGame, nextRound } from '../game';
import { exploitProbability } from '../resolve';
import { TUNING } from '../tuning';
import type { Game, GameEvent, Id, Scenario, StrategyId } from '../types';
import { scenario as fixture } from './fixture';
import { scenarios } from '@content/index';
import { proPacks } from '@content/pro';

function play(s: Scenario, seed: number, pick: (g: Game) => Id[], opts: { deck?: Id[]; rounds?: number } = {}): Game {
  let g = createGame(s, seed, opts.deck ? { deck: opts.deck } : {});
  for (;;) {
    g = commitFixes(g, s, pick(g));
    if (g.state.phase === 'finished' || g.state.history.length === opts.rounds) return g;
    g = nextRound(g, s);
  }
}

const nothing = () => [] as Id[];
const strategy = (id: StrategyId) => (g: Game) => autoPick(g, id);

/** The invariants every attacker view must keep against the year it came from. */
function checkAgainstYear(s: Scenario, g: Game) {
  const view = attackerView(s, g);
  expect(view.map((r) => r.round)).toEqual(g.state.history.map((h) => h.round));
  for (const [i, r] of view.entries()) {
    const record = g.state.history[i]!;
    expect(r.eventId).toBe(record.eventId);
    const gotIn = r.tries.filter((t) => t.outcome === 'got-in').map((t) => t.findingId).sort();
    const exploited = record.incidents.filter((x) => x.cause === 'exploited').map((x) => x.findingId).sort();
    expect(gotIn).toEqual(exploited);
    for (const t of r.tries) {
      expect(t.round).toBe(r.round);
      if (t.outcome === 'blocked') {
        expect(t.fixedRound).toBeDefined();
        expect(t.fixedRound!).toBeLessThanOrEqual(r.round);
        expect(g.state.history[t.fixedRound! - 1]!.fixedIds).toContain(t.findingId);
        expect(t.roll).toBeLessThan(t.odds);
      } else {
        expect(t.fixedRound).toBeUndefined();
        expect(g.state.history.slice(0, r.round).some((h) => h.fixedIds.includes(t.findingId))).toBe(false);
      }
      if (t.outcome === 'close-call') {
        expect(t.roll).toBeGreaterThanOrEqual(t.odds);
        expect(t.roll).toBeLessThan(t.odds * TUNING.closeCallFactor);
      }
    }
    for (let k = 1; k < r.tries.length; k++) {
      const a = r.tries[k - 1]!;
      const b = r.tries[k]!;
      expect(a.odds > b.odds || (a.odds === b.odds && a.findingId < b.findingId)).toBe(true);
    }
    expect(new Set(r.tries.map((t) => t.findingId)).size).toBe(r.tries.length);
  }
  return view;
}

describe('attackerView (B47)', () => {
  it('matches every pack year it replays: break-ins, blocks, close calls, order', () => {
    for (const pack of [...scenarios, ...proPacks]) {
      for (let seed = 1; seed <= 8; seed++) {
        for (const pick of [nothing, strategy('blended'), strategy('cheapestFirst'), strategy('severityFirst')]) {
          checkAgainstYear(pack, play(pack, seed, pick));
        }
      }
    }
  }, 20_000);

  it('shows no blocked doors when nothing was fixed', () => {
    for (const pack of scenarios) {
      for (let seed = 1; seed <= 25; seed++) {
        const view = attackerView(pack, play(pack, seed, nothing));
        expect(view.flatMap((r) => r.tries).filter((t) => t.outcome === 'blocked')).toEqual([]);
      }
    }
  });

  it('turns a break-in into a blocked door when the same year fixes it first', () => {
    const pack = scenarios[0]!;
    let found = 0;
    for (let seed = 1; seed <= 200 && found < 5; seed++) {
      const open = play(pack, seed, nothing, { rounds: 1 });
      const hit = attackerView(pack, open)[0]!.tries.find((t) => t.outcome === 'got-in');
      if (!hit) continue;
      const cost = open.state.history[0]!.capacity;
      const card = pack.findings.find((f) => f.id === hit.findingId)!;
      if (card.fixCost > cost) continue;
      const fixed = play(pack, seed, () => [hit.findingId], { rounds: 1 });
      const blocked = attackerView(pack, fixed)[0]!.tries.find((t) => t.findingId === hit.findingId);
      expect(blocked).toMatchObject({ outcome: 'blocked', fixedRound: 1, odds: hit.odds, roll: hit.roll });
      found++;
    }
    expect(found).toBe(5);
  });

  it('keeps a door fixed earlier in the view, with the odds later news gives it', () => {
    const id = 'f-mid';
    const news: GameEvent = { id: 'e-kev', plainTitle: '', techTitle: '', plainBody: '', techBody: '', effects: [{ kind: 'markKnownExploited', findingId: id }] };
    const s: Scenario = { ...fixture, events: [news], config: { ...fixture.config, firstEventRound: 2 } };
    let blocked = 0;
    for (let seed = 1; seed <= 600; seed++) {
      const g = play(s, seed, (game) => (game.state.round === 1 ? [id] : []));
      const r2 = attackerView(s, g)[1]!;
      const card = s.findings.find((f) => f.id === id)!;
      const asset = s.assets.find((a) => a.id === card.assetId)!;
      const odds = exploitProbability({ ...card, knownExploited: true }, asset, g.truth.trueLikelihood[id]!, []);
      const roll = g.truth.rolls[id]![1]!;
      const t = r2.tries.find((x) => x.findingId === id);
      if (roll < odds) {
        expect(t).toMatchObject({ outcome: 'blocked', fixedRound: 1, odds });
        blocked++;
      } else expect(t).toBeUndefined();
    }
    expect(blocked).toBeGreaterThan(0);
  });

  it('replays a same-deck, fresh-dice year and an unfinished year', () => {
    const pack = scenarios[0]!;
    const first = createGame(pack, 7);
    const replay = play(pack, 99, strategy('blended'), { deck: first.truth.deck });
    checkAgainstYear(pack, replay);
    const half = play(pack, 7, strategy('blended'), { rounds: 2 });
    expect(checkAgainstYear(pack, half)).toHaveLength(2);
    expect(attackerView(pack, createGame(pack, 7))).toEqual([]);
  });

  it('is deterministic and leaves the game untouched', () => {
    const g = play(fixture, 42, strategy('blended'));
    const before = JSON.stringify(g);
    expect(attackerView(fixture, g)).toEqual(attackerView(fixture, g));
    expect(JSON.stringify(g)).toBe(before);
  });
});
