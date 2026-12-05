// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { autoPick, buildScorecard, commitFixes, coverage, createGame, guessCandidates, guessOutcomes, hindsight, nextRound } from '@engine/index';
import { JARGON } from '@content/__tests__/jargon';
import type { Game, Id } from '@engine/types';
import { dental } from '@content/scenarios/dental';
import { copy } from '@content/copy/smallbiz';
import { insurerYear } from '@content/insurer';
import { ReportCard, clearLongRunCache } from './ReportCard';

function finished(seed: number): Game {
  let g = createGame(dental, seed);
  for (;;) {
    g = commitFixes(g, dental, autoPick(g, 'blended'));
    if (g.state.phase === 'finished') return g;
    g = nextRound(g, dental);
  }
}

const noop = () => {};
let root: HTMLDivElement;

function mount(game: Game, guess?: { candidates: Id[]; picked: Id }) {
  act(() => {
    render(
      <ReportCard
        game={game}
        pack={dental}
        scorecard={buildScorecard(game, dental)}
        onReplaySame={noop}
        onReplayNew={noop}
        onReplayOther={noop}
        guess={guess}
      />,
      root,
    );
  });
}
const longRunText = () => root.querySelector('.longrun p')!.textContent ?? '';
const unmount = () =>
  act(() => {
    render(null, root);
  });

beforeEach(() => {
  vi.useFakeTimers();
  clearLongRunCache();
  root = document.createElement('div');
  document.body.appendChild(root);
});

afterEach(() => {
  unmount();
  root.remove();
  vi.useRealTimers();
});

describe('ReportCard long run (B11)', () => {
  const game = finished(7);

  it('paints first with a placeholder, then fills the long run in on the next task', () => {
    mount(game);
    expect(longRunText()).toBe(copy.report.longRunPending(200));
    expect(root.querySelector('.longrun')!.getAttribute('aria-busy')).toBe('true');
    act(() => {
      vi.advanceTimersByTime(0);
    });
    expect(longRunText()).toMatch(/^Across 200 years/);
    expect(root.querySelector('.longrun')!.hasAttribute('aria-busy')).toBe(false);
  });

  it('renders a cached long run at once on the next report', () => {
    mount(game);
    act(() => {
      vi.advanceTimersByTime(0);
    });
    unmount();
    mount(finished(8));
    expect(longRunText()).toMatch(/^Across 200 years/);
  });

  it('drops the pending work when the report goes away first', () => {
    mount(game);
    unmount();
    act(() => {
      vi.runAllTimers();
    });
    mount(game);
    expect(longRunText()).toBe(copy.report.longRunPending(200));
  });
});

describe('ReportCard order comparison on a phone (B12)', () => {
  it('folds all but you, the best other order and the FlintScope order behind a toggle', () => {
    for (const seed of [7, 8, 9]) {
      mount(finished(seed));
      const bars = root.querySelector('#compare-bars')!;
      const rows = [...bars.querySelectorAll(':scope > li.bar')];
      const folded = rows.filter((r) => r.classList.contains('bar--fold'));
      const shown = rows.filter((r) => !r.classList.contains('bar--fold'));
      // You first or not, the first row that is not you is the best other order, and stays shown.
      const firstOther = rows.find((r) => !r.classList.contains('bar--you'))!;
      expect(shown).toContain(firstOther);
      expect(shown.some((r) => r.classList.contains('bar--you'))).toBe(true);
      expect(shown.some((r) => r.querySelector('.bar__name')!.textContent!.startsWith(copy.report.flintscopeBar))).toBe(true);
      expect(shown.length + folded.length).toBe(7);
      expect([2, 3]).toContain(shown.length);

      const toggle = root.querySelector<HTMLButtonElement>('button.bars__toggle')!;
      expect(toggle.textContent).toBe(copy.report.ordersMore(folded.length));
      expect(toggle.getAttribute('aria-expanded')).toBe('false');
      expect(toggle.getAttribute('aria-controls')).toBe('compare-bars');
      expect(bars.classList.contains('bars--folded')).toBe(true);
      act(() => toggle.click());
      expect(bars.classList.contains('bars--folded')).toBe(false);
      expect(toggle.getAttribute('aria-expanded')).toBe('true');
      expect(toggle.textContent).toBe(copy.report.ordersFewer);
      act(() => toggle.click());
      expect(bars.classList.contains('bars--folded')).toBe(true);
      unmount();
    }
  });
});

describe('ReportCard coverage line (B20)', () => {
  it('shows how many fixes were used and how many break-ins were stopped, under the beat line', () => {
    for (const seed of [7, 8]) {
      const game = finished(seed);
      mount(game);
      const c = coverage(dental, game);
      const line = root.querySelector('.outcome__coverage')!;
      expect(line.textContent).toBe(copy.report.coverageLine(c.fixes, c.used, c.missed));
      expect(line.previousElementSibling!.classList.contains('outcome__beat')).toBe(true);
      unmount();
    }
  });

  it('a year of no fixes says so', () => {
    let g = createGame(dental, 3);
    for (;;) {
      g = commitFixes(g, dental, []);
      if (g.state.phase === 'finished') break;
      g = nextRound(g, dental);
    }
    mount(g);
    expect(root.querySelector('.outcome__coverage')!.textContent).toContain('You fixed nothing this year.');
  });
});

describe('ReportCard insurer questions (B26)', () => {
  it('lists each family with its status in words, after the ledger, with the fine print', () => {
    const game = finished(7);
    mount(game);
    const section = root.querySelector('section.insurer')!;
    expect(section).not.toBeNull();
    expect(section.previousElementSibling!.classList.contains('ledger-card')).toBe(true);
    expect(section.querySelector('h2')!.textContent).toBe(copy.report.insurer.heading);
    const rows = insurerYear(dental, game);
    const fixed = rows.reduce((n, r) => n + r.fixed, 0);
    const total = rows.reduce((n, r) => n + r.total, 0);
    expect(fixed).toBeGreaterThan(0);
    expect(section.querySelector('.insurer__summary')!.textContent).toBe(copy.report.insurer.summary(fixed, total));
    const fold = section.querySelector('details')!;
    expect(fold.open).toBe(false);
    expect(fold.querySelector('summary')!.textContent).toBe(copy.report.insurer.toggle);
    const items = [...section.querySelectorAll('.insurer__row')];
    expect(items.map((li) => li.querySelector('.insurer__name')!.textContent)).toEqual(
      rows.map((r) => copy.report.insurer.families[r.family]),
    );
    expect(items.map((li) => li.querySelector('.insurer__status')!.textContent)).toEqual(
      rows.map((r) => copy.report.insurer.status(r.fixed, r.total)),
    );
    expect(section.querySelector('.insurer__fine')!.textContent).toBe(copy.report.insurer.finePrint);
  });
});

describe('ReportCard looking back (B39)', () => {
  it('follows the insurer card with the summary and four labelled groups in a closed fold', () => {
    const game = finished(7);
    mount(game);
    const section = root.querySelector('section.hindsight')!;
    expect(section).not.toBeNull();
    expect(section.previousElementSibling!.classList.contains('insurer')).toBe(true);
    expect(section.querySelector('h2')!.textContent).toBe(copy.report.hindsight.heading);
    const items = hindsight(dental, game);
    const fixNow = items.filter((i) => i.tier === 3);
    const fixed = fixNow.filter((i) => i.fixedRound !== undefined);
    const first = fixed.filter((i) => i.fixedRound === 1).length;
    expect(fixNow.length).toBeGreaterThan(0);
    expect(section.querySelector('.hindsight__summary')!.textContent).toBe(
      copy.report.hindsight.summary(fixNow.length, fixed.length, first),
    );
    expect(section.querySelector('.hindsight__explain')!.textContent).toBe(copy.report.hindsight.explain);
    const fold = section.querySelector('details')!;
    expect(fold.open).toBe(false);
    const labels = [...section.querySelectorAll('.hindsight__tier')].map((n) => n.textContent);
    expect(labels).toEqual(['Fix now', 'Soon', 'Watch', 'Leave']);
    const rows = [...section.querySelectorAll('.hindsight__row')];
    expect(rows).toHaveLength(items.length);
    const groups = [3, 2, 1, 0].flatMap((t) => items.filter((i) => i.tier === t));
    expect(rows.map((li) => li.querySelector('.hindsight__name')!.textContent)).toEqual(
      groups.map((i) => i.finding.headline ?? i.finding.plainTitle),
    );
    expect(rows.map((li) => li.querySelector('.hindsight__status')!.textContent)).toEqual(
      groups.map((i) => copy.report.hindsight.status(i.fixedRound, i.brokenInto)),
    );
    expect(section.textContent).not.toMatch(JARGON);
    expect(section.textContent).not.toMatch(/\b(Act|Attend|Track)\b|%/);
  });
});
describe('ReportCard guess again (B40)', () => {
  const game = finished(7);
  const candidates = guessCandidates(createGame(dental, 7));
  const titleOf = (id: Id) => {
    const f = dental.findings.find((x) => x.id === id)!;
    return f.headline ?? f.plainTitle;
  };
  const card = () => root.querySelector('section.guess-again');
  const radios = () => [...root.querySelectorAll<HTMLInputElement>('section.guess-again input[type="radio"]')];
  const lock = () => [...card()!.querySelectorAll('button')].find((b) => b.textContent === copy.guess.lock);
  function choose(i: number) {
    act(() => radios()[i]!.click());
    act(() => lock()!.click());
  }

  it('shows no card without a before-guess', () => {
    mount(game);
    expect(card()).toBeNull();
  });

  it('follows the hindsight card, names the first pick and says what happened to each of the four', () => {
    mount(game, { candidates, picked: candidates[1]! });
    const section = card()!;
    expect(section.previousElementSibling!.classList.contains('hindsight')).toBe(true);
    expect(section.querySelector('h2')!.textContent).toBe(copy.report.guessAgain.heading);
    expect(section.querySelector('.guess-again__before')!.textContent).toBe(copy.report.guessAgain.before(titleOf(candidates[1]!)));
    expect([...section.querySelectorAll('.guess-pick__title')].map((n) => n.textContent)).toEqual(candidates.map(titleOf));
    expect([...section.querySelectorAll('.guess-pick__note')].map((n) => n.textContent)).toEqual(
      guessOutcomes(game, candidates).map((o) => copy.report.guessAgain.status(o.fixedRound, o.brokenRound)),
    );
    expect(radios().some((r) => r.checked)).toBe(false);
    expect(lock()!.disabled).toBe(true);
    expect(section.querySelector('.guess-again__line')).toBeNull();
    expect(section.textContent).not.toMatch(JARGON);
  });

  it('after the second pick says the player changed their mind, with the honest note', () => {
    mount(game, { candidates, picked: candidates[0]! });
    choose(3);
    const section = card()!;
    expect(section.querySelector('.guess-again__line')!.textContent).toBe(
      copy.report.guessAgain.changed(titleOf(candidates[0]!), titleOf(candidates[3]!)),
    );
    expect(section.querySelector('.guess-again__note')!.textContent).toBe(copy.report.guessAgain.note);
    expect(lock()).toBeUndefined();
    expect(section.querySelector('fieldset')!.disabled).toBe(true);
    expect(document.activeElement).toBe(section.querySelector('.guess-again__line'));
  });

  it('says the player stuck with it when the second pick matches the first', () => {
    mount(game, { candidates, picked: candidates[2]! });
    choose(2);
    expect(card()!.querySelector('.guess-again__line')!.textContent).toBe(copy.report.guessAgain.stuck(titleOf(candidates[2]!)));
  });
});
