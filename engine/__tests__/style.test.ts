import { describe, expect, it } from 'vitest';
import { autoPick, commitFixes, createGame, nextRound } from '../game';
import { nearestInstinct } from '../style';
import type { Game, Id, Scenario, StrategyId } from '../types';
import { scenario as fixture } from './fixture';
import { dental } from '@content/scenarios/dental';

const IDS: readonly StrategyId[] = ['severityFirst', 'threatFirst', 'assetFirst', 'complianceFirst', 'cheapestFirst', 'blended'];

function play(sc: Scenario, seed: number, step: (g: Game) => Id[]): Game {
  let g = createGame(sc, seed);
  while (g.state.phase !== 'finished') {
    g = commitFixes(g, sc, step(g));
    if (g.state.phase === 'resolved') g = nextRound(g, sc);
  }
  return g;
}

describe('nearestInstinct', () => {
  it('a player who copies a strategy scores 1 for it, and the title goes to the first id scoring the top', () => {
    for (const sc of [dental, fixture]) {
      for (const seed of [1, 2, 3, 4, 5]) {
        for (const id of IDS) {
          const r = nearestInstinct(sc, play(sc, seed, (g) => autoPick(g, id)), IDS);
          expect(r.scores[id]).toBe(1);
          const top = Math.max(...IDS.map((x) => r.scores[x]));
          expect(r.id).toBe(IDS.find((x) => r.scores[x] === top));
        }
      }
    }
  });

  it('each instinct, copied exactly, earns its own title on some dental seed', () => {
    for (const id of IDS) {
      const seeds = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
      const won = seeds.some((seed) => nearestInstinct(dental, play(dental, seed, (g) => autoPick(g, id)), IDS).id === id);
      expect(won, id).toBe(true);
    }
  });

  it('is deterministic and breaks ties by the order of ids given', () => {
    // Fixing nothing shares no picks with anyone, so every strategy ties at 0.
    const idle = play(dental, 7, () => []);
    const a = nearestInstinct(dental, idle, IDS);
    expect(a).toEqual(nearestInstinct(dental, idle, IDS));
    expect(IDS.every((id) => a.scores[id] === 0)).toBe(true);
    expect(a.id).toBe('severityFirst');
    expect(nearestInstinct(dental, idle, ['cheapestFirst', 'severityFirst']).id).toBe('cheapestFirst');
  });

  it('scores a mixed year between 0 and 1 and picks the closest', () => {
    const g = play(dental, 3, (g) => (g.state.round <= 3 ? autoPick(g, 'cheapestFirst') : autoPick(g, 'threatFirst')));
    const r = nearestInstinct(dental, g, IDS);
    for (const id of IDS) expect(r.scores[id]).toBeGreaterThanOrEqual(0);
    expect(r.scores.cheapestFirst).toBeLessThan(1);
    expect(r.scores.cheapestFirst).toBeGreaterThan(0);
    expect(r.scores[r.id]).toBe(Math.max(...IDS.map((x) => r.scores[x])));
  });

  it('works on an unfinished game and refuses an empty strategy list', () => {
    const g = createGame(dental, 1);
    expect(nearestInstinct(dental, g, IDS).id).toBe('severityFirst');
    expect(() => nearestInstinct(dental, g, [])).toThrow();
  });
});
