import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { autoPick, buildScorecard, commitFixes, createGame, nextRound, replayLuck } from '@engine/index';
import { ctaMood } from './cta';
import { allPacks } from '@content/index';
import { Intro } from './screens/Intro';
import { Round } from './screens/Round';
import { RoundResult } from './screens/RoundResult';
import { ReportCard } from './screens/ReportCard';
import { AttackerYear } from './screens/AttackerYear';
import { FindingCard } from './components/FindingCard';
import { SMALLBIZ_STRATEGY_IDS, strategyNamesFor, copy, styleFor } from '@content/copy/smallbiz';
import { days } from '@skins/shared/format';
import { JARGON } from '@content/__tests__/jargon';

/**
 * Smoke tests: every screen renders for every pack without throwing, and the
 * jargon rule holds on what a player actually sees.
 */
const noop = () => {};

// Just enough window for the screens: reduced motion (so the reveal renders
// its finished state without effects) and a location for the share link.
(globalThis as unknown as { window: unknown }).window = {
  matchMedia: () => ({ matches: true, addEventListener: noop, removeEventListener: noop }),
  location: { href: 'http://localhost/' },
};

describe.each(allPacks.map((p) => [p.id, p] as const))('screens render for %s', (_id, pack) => {
  it('intro', () => {
    const html = render(<Intro packs={allPacks} packId={pack.id} seed={7} onStart={noop} />);
    expect(html).toContain(pack.meta.name);
    expect(html).not.toMatch(JARGON);
  });

  it('round, reveal and report across a whole game', () => {
    let game = createGame(pack, 7);
    let cash = pack.meta.cashOnHand;
    while (game.state.phase !== 'finished') {
      const round = render(<Round game={game} pack={pack} cash={cash} onCommit={noop} />);
      expect(round).toContain(`${pack.meta.roundLabel} ${game.state.round} of ${pack.config.rounds}`);
      expect(round).not.toMatch(JARGON);

      game = commitFixes(game, pack, autoPick(game, 'blended'));
      const reveal = render(<RoundResult game={game} pack={pack} cashBefore={cash} onNext={noop} />);
      expect(reveal).toContain(pack.meta.itPersonName);
      expect(reveal).not.toMatch(JARGON);
      cash = pack.meta.cashOnHand - game.state.incidents.reduce((s, i) => s + i.impact.dollars, 0);

      if (game.state.phase === 'resolved') game = nextRound(game, pack);
    }
    const card = buildScorecard(game, pack);
    const report = render(
      <ReportCard game={game} pack={pack} scorecard={card} onReplaySame={noop} onReplayNew={noop} onReplayOther={noop} />,
    );
    expect(report).toContain('You lost');
    expect(report).not.toContain('Grade');
    expect(report).toContain('class="luck"');
    expect(report.split('$').length).toBeGreaterThan(3);
    // B6: the panel sits above the replay buttons only after a rough year or a failed audit.
    const mood = ctaMood(replayLuck(pack, game, 100).betterThan, card.player.totals.auditFailure);
    const ctaAt = report.indexOf('class="card cta');
    expect(ctaAt).toBeGreaterThan(-1);
    if (mood === 'rough') expect(ctaAt).toBeLessThan(report.indexOf('class="after"'));
    else expect(ctaAt).toBeGreaterThan(report.indexOf('class="after"'));
    expect(report).toContain(pack.meta.audit.label);
    expect(report).not.toMatch(JARGON);
    // B1: the copy-as-text line names every quarter and ends with the seed link.
    expect(report).toContain(copy.report.copyResult);
    for (const r of game.state.history) {
      const hits = r.incidents.filter((i) => i.cause === 'exploited').length;
      expect(report).toContain(copy.report.resultQuarter(r.round, hits));
    }
    // B3: links out carry the button and business, and nothing else.
    expect(report).toContain(`href="https://flintscope.gumroad.com/l/starter?utm_source=whatfirst&amp;utm_content=starter-${pack.id}"`);
    expect(report).toContain(`utm_source=whatfirst&amp;utm_content=free-six-${pack.id}"`);
    expect(report).toMatch(/Same dice for you: http:\/\/localhost\/\?b=[a-z]+&amp;s=7&amp;l=\d+</);
  });

  it('the year from the other side (B48) has no jargon and no odds', () => {
    // A year of no fixes and a year played by the FlintScope order, so both break-ins and locked doors show.
    for (const pick of [() => [], (g: Parameters<typeof autoPick>[0]) => autoPick(g, 'blended')]) {
      let game = createGame(pack, 7);
      for (;;) {
        game = commitFixes(game, pack, pick(game));
        if (game.state.phase === 'finished') break;
        game = nextRound(game, pack);
      }
      const html = render(<AttackerYear game={game} pack={pack} onBack={noop} />);
      expect(html).toContain(copy.report.attacker.heading);
      expect(html).toContain(copy.report.attacker.quarter(pack.meta.roundLabel, pack.config.rounds));
      expect(html).not.toMatch(JARGON);
      expect(html).not.toMatch(/\d\s*%/);
    }
  });
});

describe('ReportCard ledger', () => {
  it('counts break-ins only, not a failed audit', () => {
    // Find a year with a failed audit by fixing nothing, then check the Break-ins row.
    for (const pack of allPacks.filter((p) => p.ready)) {
      for (let seed = 1; seed <= 300; seed++) {
        let game = createGame(pack, seed);
        while (game.state.phase !== 'finished') {
          game = commitFixes(game, pack, []);
          if (game.state.phase === 'resolved') game = nextRound(game, pack);
        }
        const { incidents } = game.state;
        if (!incidents.some((i) => i.cause === 'audit')) continue;
        const breakIns = incidents.filter((i) => i.cause === 'exploited').length;
        expect(breakIns).toBeLessThan(incidents.length);
        const html = render(
          <ReportCard game={game} pack={pack} scorecard={buildScorecard(game, pack)} onReplaySame={noop} onReplayNew={noop} onReplayOther={noop} />,
        );
        expect(html).toContain(`<dt>Break-ins</dt><dd>${breakIns}</dd>`);
        return;
      }
    }
    throw new Error('no seed produced a failed audit');
  });
});

describe('FindingCard', () => {
  const finding = allPacks[0]!.findings[0]!;
  it("keeps a card that won't fit focusable, marked aria-disabled", () => {
    const html = render(<FindingCard finding={finding} picked={false} fits={false} onToggle={noop} />);
    expect(html).toContain('aria-disabled="true"');
    expect(html).not.toMatch(/\sdisabled(=|\s|>)/);
  });
});

function finishedGame(pack: (typeof allPacks)[number]) {
  let game = createGame(pack, 7);
  while (game.state.phase !== 'finished') {
    game = commitFixes(game, pack, []);
    if (game.state.phase === 'resolved') game = nextRound(game, pack);
  }
  return game;
}
const reportOf = (pack: (typeof allPacks)[number], card: ReturnType<typeof buildScorecard>) =>
  render(<ReportCard game={finishedGame(pack)} pack={pack} scorecard={card} onReplaySame={noop} onReplayNew={noop} onReplayOther={noop} />);

describe('ReportCard ledger days closed', () => {
  it('shows the same label as the reveal for a 0.23-day closure', () => {
    const pack = allPacks.find((p) => p.ready)!;
    const card = buildScorecard(finishedGame(pack), pack);
    card.player = { ...card.player, totals: { ...card.player.totals, downtimeDays: 0.23 } };
    const html = reportOf(pack, card);
    expect(html).toContain(`<dt>${copy.report.totals.daysClosed}</dt><dd>${days(0.23)}</dd>`);
  });
});

describe('ReportCard row sort', () => {
  it('uses a consistent comparator and keeps tied rows in strategy order, you first', () => {
    const pack = allPacks.find((p) => p.ready)!;
    const card = buildScorecard(finishedGame(pack), pack);
    const strategies = { ...card.strategies };
    for (const id of SMALLBIZ_STRATEGY_IDS) strategies[id] = { ...strategies[id], totalCost: 1000 };
    const tied = { ...card, player: { ...card.player, totalCost: 1000 }, strategies };

    const cmps: ((a: unknown, b: unknown) => number)[] = [];
    const orig = Array.prototype.sort;
    Array.prototype.sort = function (this: unknown[], fn?: (a: never, b: never) => number) {
      if (fn && this.length === SMALLBIZ_STRATEGY_IDS.length + 1 && (this[0] as { cost?: number })?.cost === 1000) {
        cmps.push(fn as (a: unknown, b: unknown) => number);
      }
      return orig.call(this, fn as never);
    } as typeof Array.prototype.sort;
    let html = '';
    try {
      html = reportOf(pack, tied);
    } finally {
      Array.prototype.sort = orig;
    }
    expect(cmps).toHaveLength(1);
    const rows = ['you', ...SMALLBIZ_STRATEGY_IDS].map((id) => ({ id, cost: 1000 }));
    for (const a of rows) for (const b of rows) if (a !== b) expect(Math.sign(cmps[0]!(a, b))).toBe(-Math.sign(cmps[0]!(b, a)));

    const names = strategyNamesFor(pack.meta);
    const label = (id: (typeof SMALLBIZ_STRATEGY_IDS)[number]) => (id === 'blended' ? copy.report.flintscopeBar : names[id]);
    const order = [copy.report.you, ...SMALLBIZ_STRATEGY_IDS.map(label)].map((n) => html.indexOf(`>${n}`));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((x, y) => x - y)).toEqual(order);
  });
});

describe('ReportCard player style (B5)', () => {
  it('names the order the picks matched, on the report and in the result line', () => {
    for (const pack of allPacks) {
      let game = createGame(pack, 7);
      while (game.state.phase !== 'finished') {
        game = commitFixes(game, pack, autoPick(game, 'cheapestFirst'));
        if (game.state.phase === 'resolved') game = nextRound(game, pack);
      }
      const html = render(
        <ReportCard game={game} pack={pack} scorecard={buildScorecard(game, pack)} onReplaySame={noop} onReplayNew={noop} onReplayOther={noop} />,
      );
      const style = styleFor('cheapestFirst');
      expect(html, pack.id).toContain(`<span class="outcome__style-kicker">${copy.report.styleKicker}</span>`);
      expect(html, pack.id).toContain(`<strong class="outcome__style-title">${style.title}</strong>`);
      expect(html, pack.id).toContain(style.line);
      expect(html, pack.id).toMatch(new RegExp(`this year \\(\\d+(st|nd|rd|th) of \\d+, ${style.title}\\)`));
      // The style sits between the lead and the luck strip, near the top.
      expect(html.indexOf('outcome__style')).toBeLessThan(html.indexOf('class="luck"'));
    }
  });
});
describe('ReportCard strategy-rank line (B8)', () => {
  it('counts the orders the year beat outright, and ties apart', () => {
    const pack = allPacks.find((p) => p.ready)!;
    const card = buildScorecard(finishedGame(pack), pack);
    const n = SMALLBIZ_STRATEGY_IDS.length;
    const withCosts = (player: number, costs: number[]) => {
      const strategies = { ...card.strategies };
      SMALLBIZ_STRATEGY_IDS.forEach((id, i) => (strategies[id] = { ...strategies[id], totalCost: costs[i]! }));
      return { ...card, player: { ...card.player, totalCost: player }, strategies };
    };
    const beat = (html: string) => /<p class="outcome__beat">([^<]*)<\/p>/.exec(html)?.[1];
    expect(beat(reportOf(pack, withCosts(500, [100, 500, 900, 900, 900, 900])))).toBe(copy.report.beatLine(4, n, 1));
    expect(beat(reportOf(pack, withCosts(50, [100, 200, 300, 400, 500, 600])))).toBe(copy.report.beatLine(n, n, 0));
    expect(beat(reportOf(pack, withCosts(9000, [100, 200, 300, 400, 500, 600])))).toBe(copy.report.beatLine(0, n, 0));
    // The real year, over the six orders the report shows (not the engine's eight).
    const html = reportOf(pack, card);
    const costs = SMALLBIZ_STRATEGY_IDS.map((id) => card.strategies[id].totalCost);
    const p = card.player.totalCost;
    expect(beat(html)).toBe(copy.report.beatLine(costs.filter((c) => c > p).length, n, costs.filter((c) => c === p).length));
    expect(html.indexOf('outcome__beat')).toBeLessThan(html.indexOf('outcome__style'));
  });
});
describe('ReportCard CTA placement (B6)', () => {
  const pack = allPacks[0]!;
  const play = (seed: number) => {
    let game = createGame(pack, seed);
    while (game.state.phase !== 'finished') {
      game = commitFixes(game, pack, autoPick(game, 'blended'));
      if (game.state.phase === 'resolved') game = nextRound(game, pack);
    }
    return game;
  };

  it('puts the panel above the replay buttons after a rough year, below them otherwise', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 60 && seen.size < 3; seed++) {
      const game = play(seed);
      const card = buildScorecard(game, pack);
      const mood = ctaMood(replayLuck(pack, game, 100).betterThan, card.player.totals.auditFailure);
      if (seen.has(mood)) continue;
      seen.add(mood);
      const html = render(<ReportCard game={game} pack={pack} scorecard={card} onReplaySame={noop} onReplayNew={noop} onReplayOther={noop} />);
      const before = html.indexOf(`class="card cta cta--${mood}"`) < html.indexOf('class="after"');
      expect(before, `seed ${seed} ${mood}`).toBe(mood === 'rough');
      // The costliest break-in is named whenever there was one.
      if (card.player.incidents.some((i) => i.cause === 'exploited')) expect(html, `seed ${seed}`).toContain('class="cta__miss"');
    }
    expect([...seen].sort()).toEqual(['lucky', 'middle', 'rough']);
  });
});
