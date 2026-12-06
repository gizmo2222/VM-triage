import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { STRATEGY_IDS, type Id, type Scenario, type StrategyId } from '../types';
import { commitFixes, createGame, nextRound, runStrategy } from '../game';
import { scenarios } from '@content/index';

/**
 * B43: how often each card gets fixed. For every small-business pack and every
 * finding (event-added ones included), the share of seeds in which each
 * strategy fixes it, the share of seeds it is in play at all, and how often it
 * burns when nobody fixes anything. Set CARD_REPORT=1 to write card-report.txt.
 * Findings from the first run are in docs/playtest-2026-12.md.
 */
export interface CardStats {
  id: Id;
  /** Share of seeds in which the card is in the backlog at some point (event-added cards are not always). */
  seen: number;
  /** Share of seeds in which it burns when the player fixes nothing. */
  burnedIdle: number;
  fixed: Record<StrategyId, number>;
}

export function cardStats(sc: Scenario, seeds: number): CardStats[] {
  const ids = new Set<Id>(sc.findings.map((f) => f.id));
  for (const ev of sc.events) for (const e of ev.effects) if (e.kind === 'addAsset') for (const f of e.findings) ids.add(f.id);
  const rows = new Map<Id, CardStats>(
    [...ids].map((id) => [id, { id, seen: 0, burnedIdle: 0, fixed: Object.fromEntries(STRATEGY_IDS.map((s) => [s, 0])) as Record<StrategyId, number> }]),
  );
  for (let seed = 1; seed <= seeds; seed++) {
    for (const sid of STRATEGY_IDS) {
      for (const round of runStrategy(sc, seed, sid).fixedByRound) for (const id of round) rows.get(id)!.fixed[sid] += 1 / seeds;
    }
    // Idle play: which cards show up, and which burn, when nothing is fixed.
    let g = createGame(sc, seed);
    const seen = new Set<Id>();
    while (g.state.phase !== 'finished') {
      for (const f of g.state.backlog) seen.add(f.id);
      g = commitFixes(g, sc, []);
      if (g.state.phase === 'resolved') g = nextRound(g, sc);
    }
    for (const id of seen) rows.get(id)!.seen += 1 / seeds;
    for (const id of g.state.exploited) rows.get(id)!.burnedIdle += 1 / seeds;
  }
  return [...rows.values()];
}

const pct = (x: number) => `${Math.round(x * 1000) / 10}`.padStart(5);

describe('card fix rates (B43)', () => {
  it('counts every card of every pack', () => {
    for (const sc of scenarios) {
      const rows = cardStats(sc, 3);
      expect(rows.length).toBeGreaterThanOrEqual(sc.findings.length);
      for (const r of rows) for (const sid of STRATEGY_IDS) expect(r.fixed[sid]).toBeLessThanOrEqual(r.seen + 1e-9);
    }
  });

  it('writes card-report.txt when CARD_REPORT is set', () => {
    if (!process.env.CARD_REPORT) return;
    const seeds = 500;
    const lines: string[] = [];
    for (const sc of scenarios) {
      lines.push(`== ${sc.id} (${seeds} seeds; % of seeds fixed by each strategy; seen = in play, idle = burns with no fixes) ==`);
      lines.push(`${'card'.padEnd(30)} ${'seen'.padStart(5)} ${'idle'.padStart(5)} ${STRATEGY_IDS.map((s) => s.slice(0, 8).padStart(8)).join(' ')}   min   max`);
      const rows = cardStats(sc, seeds).sort((a, b) => Math.max(...Object.values(a.fixed)) - Math.max(...Object.values(b.fixed)));
      for (const r of rows) {
        const v = STRATEGY_IDS.map((s) => r.fixed[s]);
        lines.push(
          `${r.id.padEnd(30)} ${pct(r.seen)} ${pct(r.burnedIdle)} ${v.map((x) => pct(x).padStart(8)).join(' ')} ${pct(Math.min(...v))} ${pct(Math.max(...v))}`,
        );
      }
      lines.push('');
    }
    writeFileSync('card-report.txt', lines.join('\n'));
  }, 300_000);
});
