import { describe, expect, it } from 'vitest';
import { STRATEGIES, pickUnderCapacity, topUp } from '../strategies';
import { autoPick, commitFixes, createGame, nextRound } from '../game';
import { STRATEGY_IDS } from '../types';
import { proPacks } from '@content/pro';
import { assets, findings } from './fixture';

const ids = (fs: { id: string }[]) => fs.map((f) => f.id);

describe('rankers', () => {
  it('severityFirst orders by severity desc', () => {
    expect(ids(STRATEGIES.severityFirst.rank(findings, assets))).toEqual([
      'f-scary', 'f-kev', 'f-mid', 'f-comp', 'f-cheap2', 'f-cheap1',
    ]);
  });

  it('threatFirst puts known-exploited first, then likelihood', () => {
    const r = ids(STRATEGIES.threatFirst.rank(findings, assets));
    expect(r[0]).toBe('f-kev');
    expect(r[1]).toBe('f-mid');
    expect(r[r.length - 1]).toBe('f-comp');
  });

  it('assetFirst groups by asset criticality then severity', () => {
    const r = ids(STRATEGIES.assetFirst.rank(findings, assets));
    expect(r.slice(0, 3)).toEqual(['f-scary', 'f-mid', 'f-comp']);
    expect(r.slice(3)).toEqual(['f-kev', 'f-cheap2', 'f-cheap1']);
  });

  it('complianceFirst puts compliance items first', () => {
    const r = ids(STRATEGIES.complianceFirst.rank(findings, assets));
    expect(r.slice(0, 2)).toEqual(['f-comp', 'f-cheap2']);
  });

  it('cheapestFirst orders by cost asc then severity desc', () => {
    const r = ids(STRATEGIES.cheapestFirst.rank(findings, assets));
    expect(r.slice(0, 3)).toEqual(['f-comp', 'f-cheap2', 'f-cheap1']);
    expect(r[r.length - 1]).toBe('f-scary');
  });

  it('blended puts the exposed known-exploited item ahead of the scary internal one', () => {
    const r = ids(STRATEGIES.blended.rank(findings, assets));
    expect(r.indexOf('f-kev')).toBeLessThan(r.indexOf('f-scary'));
  });

  it('every ranker is a pure permutation with a stable tie-break', () => {
    for (const id of STRATEGY_IDS) {
      const copy = findings.map((f) => ({ ...f }));
      const a = ids(STRATEGIES[id].rank(copy, assets));
      const b = ids(STRATEGIES[id].rank(copy.slice().reverse(), assets));
      expect(a).toEqual(b);
      expect(a.slice().sort()).toEqual(ids(findings).sort());
      expect(copy).toEqual(findings);
    }
  });

  it('likelihoodFirst orders by likelihood alone', () => {
    const r = ids(STRATEGIES.likelihoodFirst.rank(findings, assets));
    expect(r[0]).toBe('f-kev');
    expect(r[1]).toBe('f-mid');
    expect(r[r.length - 1]).toBe('f-comp');
  });

  it('ssvc puts the exposed known-exploited item in the top tier and the internal unlikely one at the bottom', () => {
    const r = ids(STRATEGIES.ssvc.rank(findings, assets));
    expect(r[0]).toBe('f-kev');
    expect(r.indexOf('f-comp')).toBeGreaterThan(r.indexOf('f-mid'));
  });

  it('throws on a finding with an unknown asset', () => {
    const bad = [{ ...findings[0]!, assetId: 'nope' }, findings[1]!];
    expect(() => STRATEGIES.severityFirst.rank(bad, assets)).toThrow(/unknown asset/);
  });
});

describe('pickUnderCapacity', () => {
  it('walks the list and takes what fits', () => {
    const ranked = STRATEGIES.severityFirst.rank(findings, assets);
    // scary(3), kev(2), mid(2), comp(1), cheap2(1), cheap1(1) with capacity 4 -> scary + comp
    expect(pickUnderCapacity(ranked, 4)).toEqual(['f-scary', 'f-comp']);
  });

  it('returns empty when nothing fits', () => {
    expect(pickUnderCapacity(findings, 0)).toEqual([]);
  });

  it('never exceeds capacity', () => {
    for (let cap = 0; cap <= 12; cap++) {
      const picks = pickUnderCapacity(findings, cap);
      const cost = picks.reduce((s, id) => s + findings.find((f) => f.id === id)!.fixCost, 0);
      expect(cost).toBeLessThanOrEqual(cap);
    }
  });
});

describe('topUp (B36)', () => {
  const cost = (picks: string[]) => picks.reduce((s, id) => s + findings.find((f) => f.id === id)!.fixCost, 0);

  it('spends the leftover by swapping a pick for a costlier one, keeping the count', () => {
    const ranked = STRATEGIES.cheapestFirst.rank(findings, assets);
    const greedy = pickUnderCapacity(ranked, 4);
    expect(cost(greedy)).toBe(3);
    const filled = topUp(ranked, 4, greedy);
    expect(filled).toHaveLength(greedy.length);
    expect(cost(filled)).toBe(4);
  });

  it('changes nothing when the fill is already full or nothing costlier fits', () => {
    const ranked = STRATEGIES.cheapestFirst.rank(findings, assets);
    expect(topUp(ranked, 3, pickUnderCapacity(ranked, 3))).toEqual(pickUnderCapacity(ranked, 3));
    expect(topUp(ranked, 0, [])).toEqual([]);
  });

  it('never exceeds capacity and never loses a fix', () => {
    const ranked = STRATEGIES.cheapestFirst.rank(findings, assets);
    for (let cap = 0; cap <= 12; cap++) {
      const greedy = pickUnderCapacity(ranked, cap);
      const filled = topUp(ranked, cap, greedy);
      expect(cost(filled)).toBeLessThanOrEqual(cap);
      expect(cost(filled)).toBeGreaterThanOrEqual(cost(greedy));
      expect(filled).toHaveLength(greedy.length);
    }
  });

  it('pro cheapestFirst leaves under 2 points a game unused (was 3-4; now about 1.1-1.5)', () => {
    for (const sc of proPacks) {
      let unused = 0;
      const seeds = 60;
      for (let seed = 1; seed <= seeds; seed++) {
        let g = createGame(sc, seed);
        while (g.state.phase !== 'finished') {
          const picks = autoPick(g, 'cheapestFirst');
          const spent = picks.reduce((s, id) => s + g.state.backlog.find((f) => f.id === id)!.fixCost, 0);
          unused += g.state.capacity - spent;
          g = commitFixes(g, sc, picks);
          if (g.state.phase === 'resolved') g = nextRound(g, sc);
        }
      }
      expect(unused / seeds, sc.id).toBeLessThan(2);
    }
  });
});
