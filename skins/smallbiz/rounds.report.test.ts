import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { autoPick, commitFixes, createGame, nextRound } from '@engine/index';
import type { Scenario, StrategyId } from '@engine/index';
import { scenarios } from '@content/index';
import { BREAK_MS, LEAD_MS, MONTH_MS } from './reveal';

/**
 * B35: how long each quarter is, to find the rounds that drag. Per quarter:
 * open cards, cards that fit the points, how often an event shows and how
 * long its text is, break-ins and the timed reveal (lead + three months +
 * one beat per break-in). Set ROUND_REPORT=1 to write round-report.txt.
 * Findings from the first run are in docs/playtest-2026-12.md.
 */
type Player = StrategyId | 'none';

export interface QuarterStats {
  cards: number;
  maxCards: number;
  affordable: number;
  eventShare: number;
  eventChars: number;
  breakIns: number;
  maxBreakIns: number;
  /** Seed (base36, as in `?s=`) of the first year with the most break-ins this quarter. */
  maxSeed: string;
  revealMs: number;
  maxRevealMs: number;
}

export const revealMs = (breakIns: number) => LEAD_MS + 3 * MONTH_MS + BREAK_MS * breakIns;

export function roundStats(sc: Scenario, player: Player, seeds: number): QuarterStats[] {
  const acc = Array.from({ length: sc.config.rounds }, () => ({
    cards: 0, maxCards: 0, affordable: 0, events: 0, eventChars: 0, breakIns: 0, maxBreakIns: -1, maxSeed: 0, ms: 0, maxMs: 0,
  }));
  for (let seed = 1; seed <= seeds; seed++) {
    let g = createGame(sc, seed);
    while (g.state.phase !== 'finished') {
      const a = acc[g.state.round - 1]!;
      const open = g.state.backlog;
      a.cards += open.length;
      a.maxCards = Math.max(a.maxCards, open.length);
      a.affordable += open.filter((f) => f.fixCost <= g.state.capacity).length;
      const ev = g.state.currentEvent;
      if (ev) {
        a.events++;
        a.eventChars += ev.plainTitle.length + ev.plainBody.length;
      }
      g = commitFixes(g, sc, player === 'none' ? [] : autoPick(g, player));
      const rec = g.state.history[g.state.history.length - 1]!;
      const n = rec.incidents.filter((i) => i.cause === 'exploited').length;
      a.breakIns += n;
      if (n > a.maxBreakIns) {
        a.maxBreakIns = n;
        a.maxSeed = seed;
      }
      a.ms += revealMs(n);
      a.maxMs = Math.max(a.maxMs, revealMs(n));
      if (g.state.phase === 'resolved') g = nextRound(g, sc);
    }
  }
  return acc.map((a) => ({
    cards: a.cards / seeds,
    maxCards: a.maxCards,
    affordable: a.affordable / seeds,
    eventShare: a.events / seeds,
    eventChars: a.events ? a.eventChars / a.events : 0,
    breakIns: a.breakIns / seeds,
    maxBreakIns: a.maxBreakIns,
    maxSeed: a.maxSeed.toString(36),
    revealMs: a.ms / seeds,
    maxRevealMs: a.maxMs,
  }));
}

const PLAYERS: Player[] = ['blended', 'severityFirst', 'cheapestFirst', 'none'];

describe('round lengths (B35)', () => {
  it('counts every quarter of every pack', () => {
    for (const sc of scenarios) {
      const stats = roundStats(sc, 'none', 3);
      expect(stats).toHaveLength(sc.config.rounds);
      expect(stats[0]!.cards).toBe(sc.findings.length);
      expect(stats[0]!.revealMs).toBeGreaterThanOrEqual(revealMs(0));
      for (const q of stats) expect(q.affordable).toBeLessThanOrEqual(q.cards);
    }
  });

  it('writes round-report.txt when ROUND_REPORT is set', () => {
    if (!process.env.ROUND_REPORT) return;
    const lines: string[] = [];
    for (const sc of scenarios) {
      for (const p of PLAYERS) {
        lines.push(`${sc.id} / ${p} (300 seeds)`);
        roundStats(sc, p, 300).forEach((q, i) =>
          lines.push(
            `  Q${i + 1}: cards ${q.cards.toFixed(1)} (max ${q.maxCards}), fit ${q.affordable.toFixed(1)}, ` +
              `event ${Math.round(q.eventShare * 100)}% ${Math.round(q.eventChars)} chars, ` +
              `break-ins ${q.breakIns.toFixed(2)} (max ${q.maxBreakIns}, s=${q.maxSeed}), ` +
              `reveal ${(q.revealMs / 1000).toFixed(1)} s (max ${(q.maxRevealMs / 1000).toFixed(1)} s)`,
          ),
        );
      }
    }
    writeFileSync('round-report.txt', lines.join('\n') + '\n');
  }, 120_000);
});
