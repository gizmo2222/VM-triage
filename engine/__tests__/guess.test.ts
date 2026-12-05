import { describe, expect, it } from 'vitest';
import { autoPick, commitFixes, createGame, nextRound, rankBacklog } from '../game';
import { GUESS_STRATEGIES, guessCandidates, guessOutcomes } from '../guess';
import type { Game, Scenario } from '../types';
import { scenario } from './fixture';

function playOut(s: Scenario, seed: number, pick: (g: Game) => string[]): Game {
  let g = createGame(s, seed);
  for (;;) {
    g = commitFixes(g, s, pick(g));
    if (g.state.phase === 'finished') return g;
    g = nextRound(g, s);
  }
}

describe('guessCandidates (B40)', () => {
  it('gives four distinct problems from the first backlog, led by the first instinct\'s top pick', () => {
    const g = createGame(scenario, 7);
    const ids = guessCandidates(g);
    expect(ids).toHaveLength(Math.min(4, g.state.backlog.length));
    expect(new Set(ids).size).toBe(ids.length);
    const backlog = new Set(g.state.backlog.map((f) => f.id));
    expect(ids.every((id) => backlog.has(id))).toBe(true);
    expect(ids[0]).toBe(rankBacklog(g, GUESS_STRATEGIES[0]!)[0]!.id);
  });

  it('every instinct offers its best problem not already offered', () => {
    const g = createGame(scenario, 7);
    const ids = guessCandidates(g);
    const taken = new Set<string>();
    GUESS_STRATEGIES.forEach((sid, i) => {
      const best = rankBacklog(g, sid).find((f) => !taken.has(f.id))!;
      expect(ids[i]).toBe(best.id);
      taken.add(best.id);
    });
  });

  it('fills from the next pick when instincts agree, and stops when the backlog runs out', () => {
    const g = createGame(scenario, 7);
    // One instinct four times: its top four, in order.
    const top4 = rankBacklog(g, 'severityFirst').slice(0, 4).map((f) => f.id);
    expect(guessCandidates(g, ['severityFirst', 'severityFirst'])).toEqual(top4);
    const small: Game = { ...g, state: { ...g.state, backlog: g.state.backlog.slice(0, 2) } };
    expect(guessCandidates(small)).toHaveLength(2);
    expect(guessCandidates(g, [])).toEqual([]);
  });

  it('is deterministic and does not depend on the seed\'s hidden dice', () => {
    const a = guessCandidates(createGame(scenario, 7));
    expect(guessCandidates(createGame(scenario, 7))).toEqual(a);
    // Same first backlog, different dice: the same candidates.
    expect(guessCandidates(createGame(scenario, 12345))).toEqual(a);
  });
});

describe('guessOutcomes (B40)', () => {
  it('reports the quarter each problem was fixed in or first broken into', () => {
    const g = playOut(scenario, 7, (x) => autoPick(x, 'blended'));
    const all = [...new Set([...g.state.history.flatMap((r) => r.fixedIds), ...g.state.exploited])];
    const out = guessOutcomes(g, all);
    expect(out.map((o) => o.id)).toEqual(all);
    for (const o of out) {
      const fixed = g.state.history.find((r) => r.fixedIds.includes(o.id))?.round;
      const broken = g.state.incidents.find((i) => i.cause === 'exploited' && i.findingId === o.id)?.round;
      expect(o.fixedRound).toBe(fixed);
      expect(o.brokenRound).toBe(broken);
    }
  });

  it('leaves both empty for a problem the year never touched', () => {
    const g = playOut(scenario, 7, () => []);
    const open = g.state.backlog.find((f) => !g.state.exploited.includes(f.id));
    if (!open) return;
    expect(guessOutcomes(g, [open.id])).toEqual([{ id: open.id, fixedRound: undefined, brokenRound: undefined }]);
  });
});
