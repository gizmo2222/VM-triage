import { describe, expect, it } from 'vitest';
import { autoPick, commitFixes, createGame, nextRound, runScript } from '../game';
import { coverage } from '../scorecard';
import { STRATEGY_IDS } from '../types';
import type { Game, Id, Scenario, StrategyId } from '../types';
import { scenario } from './fixture';
import { dental } from '@content/scenarios/dental';

function play(sc: Scenario, seed: number, strategy: StrategyId): Game {
  let g = createGame(sc, seed);
  while (g.state.phase !== 'finished') {
    g = commitFixes(g, sc, autoPick(g, strategy));
    if (g.state.phase === 'resolved') g = nextRound(g, sc);
  }
  return g;
}

const breakIns = (incidents: readonly { cause: string }[]) => incidents.filter((i) => i.cause === 'exploited').length;

describe('coverage (B20)', () => {
  it('counts a fix as used only when its own later roll would have hit', () => {
    // Hand-built dice: 0.99 never hits (the cap is 0.9), 0 always does.
    const base = createGame(scenario, 1);
    const never = [0.99, 0.99, 0.99, 0.99];
    const rolls: Record<Id, number[]> = {};
    for (const id of Object.keys(base.truth.rolls)) rolls[id] = never;
    rolls['f-cheap1'] = [0.99, 0, 0.99, 0.99]; // fixed in Q1, would have been hit in Q2: used
    rolls['f-cheap2'] = never; // fixed in Q1, never hit: not used
    rolls['f-mid'] = [0, 0.99, 0.99, 0.99]; // left open, hit in Q1: a break-in that got in
    let g: Game = { state: base.state, truth: { ...base.truth, rolls } };
    g = commitFixes(g, scenario, ['f-cheap1', 'f-cheap2']);
    while (g.state.phase !== 'finished') {
      g = nextRound(g, scenario);
      g = commitFixes(g, scenario, []);
    }
    expect(breakIns(g.state.incidents)).toBe(1);
    expect(coverage(scenario, g)).toEqual({ fixes: 2, used: 1, missed: 1 });
  });

  it('a later-quarter fix counts the rolls from its own quarter on', () => {
    const base = createGame(scenario, 1);
    const rolls: Record<Id, number[]> = {};
    for (const id of Object.keys(base.truth.rolls)) rolls[id] = [0.99, 0.99, 0.99, 0.99];
    rolls['f-kev'] = [0.99, 0.99, 0.99, 0]; // fixed in Q2, would have been hit in Q4
    let g: Game = { state: base.state, truth: { ...base.truth, rolls } };
    g = commitFixes(g, scenario, []);
    g = nextRound(g, scenario);
    g = commitFixes(g, scenario, ['f-kev']);
    while (g.state.phase !== 'finished') {
      g = nextRound(g, scenario);
      g = commitFixes(g, scenario, []);
    }
    expect(coverage(scenario, g)).toEqual({ fixes: 1, used: 1, missed: 0 });
  });

  it('a year of no fixes: zero fixes, every break-in missed', () => {
    let g = createGame(scenario, 5);
    while (g.state.phase !== 'finished') {
      g = commitFixes(g, scenario, []);
      if (g.state.phase === 'resolved') g = nextRound(g, scenario);
    }
    const c = coverage(scenario, g);
    expect(c.fixes).toBe(0);
    expect(c.used).toBe(0);
    expect(c.missed).toBe(breakIns(g.state.incidents));
  });

  it('stays in bounds, and used + missed equals the break-ins of a year with no fixes', () => {
    for (const sc of [scenario, dental] as Scenario[]) {
      const seeds = sc === scenario ? 150 : 25;
      for (let seed = 1; seed <= seeds; seed++) {
        const nothing = breakIns(runScript(sc, seed, []).incidents);
        for (const id of STRATEGY_IDS) {
          const g = play(sc, seed, id);
          const c = coverage(sc, g);
          expect(c.fixes).toBe(g.state.fixed.length);
          expect(c.used).toBeGreaterThanOrEqual(0);
          expect(c.used).toBeLessThanOrEqual(c.fixes);
          expect(c.missed).toBe(breakIns(g.state.incidents));
          expect(c.used + c.missed, `${sc.id} seed ${seed} ${id}`).toBe(nothing);
        }
      }
    }
  });

  it('refuses an unfinished game', () => {
    expect(() => coverage(scenario, createGame(scenario, 1))).toThrow(/finished/);
  });
});
