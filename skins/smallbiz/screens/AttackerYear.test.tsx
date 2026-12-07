// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { attackerView, autoPick, buildScorecard, commitFixes, createGame, nextRound } from '@engine/index';
import type { Game } from '@engine/types';
import { JARGON } from '@content/__tests__/jargon';
import { dental } from '@content/scenarios/dental';
import { copy } from '@content/copy/smallbiz';
import { ReportCard, clearLongRunCache } from './ReportCard';
import { CLOSE_CALL_CAP } from './AttackerYear';

function finished(seed: number): Game {
  let g = createGame(dental, seed);
  for (;;) {
    g = commitFixes(g, dental, autoPick(g, 'blended'));
    if (g.state.phase === 'finished') return g;
    g = nextRound(g, dental);
  }
}

/** The first seed whose year has a quarter with more close calls than the cap, and a locked door. */
function busyYear(): Game {
  for (let seed = 1; seed < 400; seed++) {
    const g = finished(seed);
    const view = attackerView(dental, g);
    const crowded = view.some((r) => r.tries.filter((t) => t.outcome === 'close-call').length > CLOSE_CALL_CAP);
    const locked = view.some((r) => r.tries.some((t) => t.outcome === 'blocked'));
    if (crowded && locked) return g;
  }
  throw new Error('no seed with a crowded quarter');
}

const noop = () => {};
let root: HTMLDivElement;

function mount(game: Game) {
  act(() => {
    render(
      <ReportCard
        game={game}
        pack={dental}
        scorecard={buildScorecard(game, dental)}
        onReplaySame={noop}
        onReplayNew={noop}
        onReplayOther={noop}
      />,
      root,
    );
  });
}

function button(label: string): HTMLButtonElement {
  const b = Array.from(root.querySelectorAll('button')).find((x) => x.textContent?.trim() === label);
  expect(b).toBeTruthy();
  return b as HTMLButtonElement;
}

function click(el: HTMLElement) {
  act(() => {
    el.click();
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  clearLongRunCache();
  window.scrollTo = (() => {}) as never;
  root = document.createElement('div');
  document.body.appendChild(root);
});

afterEach(() => {
  act(() => {
    render(null, root);
  });
  root.remove();
  vi.useRealTimers();
});

describe('the year from the other side (B48)', () => {
  const game = busyYear();
  const view = attackerView(dental, game);

  it('is closed on the report, behind its button', () => {
    mount(game);
    expect(root.querySelector('.attacker')).toBeNull();
    expect(button(copy.report.attacker.open)).toBeTruthy();
    expect(root.querySelector<HTMLElement>('.report')!.hidden).toBe(false);
  });

  it('opens over the report with the count line, one block per quarter and no odds', () => {
    mount(game);
    click(button(copy.report.attacker.open));
    const screen = root.querySelector<HTMLElement>('.attacker')!;
    expect(screen).toBeTruthy();
    expect(root.querySelector<HTMLElement>('.report')!.hidden).toBe(true);
    expect(document.activeElement).toBe(screen.querySelector('h1'));

    const tries = view.flatMap((r) => r.tries);
    const locked = new Set(tries.filter((t) => t.outcome === 'blocked').map((t) => t.findingId)).size;
    const gotIn = game.state.incidents.filter((i) => i.cause === 'exploited').length;
    expect(screen.querySelector('.attacker__count')!.textContent).toBe(copy.report.attacker.count(locked, gotIn));

    const quarters = screen.querySelectorAll('.attacker__quarter');
    expect(quarters.length).toBe(game.state.history.length);
    let folded = 0;
    quarters.forEach((q, i) => {
      expect(q.querySelector('h2')!.textContent).toBe(copy.report.attacker.quarter(dental.meta.roundLabel, i + 1));
      const close = q.querySelectorAll('.atk--close-call').length;
      expect(close).toBeLessThanOrEqual(CLOSE_CALL_CAP);
      expect(q.querySelectorAll('.atk--got-in').length).toBe(view[i]!.tries.filter((t) => t.outcome === 'got-in').length);
      if (q.querySelector('.atk__more')) folded++;
    });
    expect(folded).toBeGreaterThan(0);
    expect(screen.querySelectorAll('.atk--blocked').length).toBeGreaterThan(0);

    const text = screen.textContent ?? '';
    expect(text).not.toMatch(/\d\s*%/);
    expect(text).not.toMatch(/\b(odds|rolls?|chance|probab\w*)\b/i);
    expect(text).not.toMatch(JARGON);
    // Every try says what it was in words, not by colour alone.
    screen.querySelectorAll('.atk').forEach((li) => expect(li.querySelector('.atk__tag')!.textContent).toMatch(/\w/));
  });

  it('Back returns to the report with focus on the button that opened it', () => {
    mount(game);
    click(button(copy.report.attacker.open));
    click(button(copy.report.attacker.back));
    expect(root.querySelector('.attacker')).toBeNull();
    expect(root.querySelector<HTMLElement>('.report')!.hidden).toBe(false);
    expect(document.activeElement).toBe(button(copy.report.attacker.open));
  });

  it('a year with no fixes locked no doors', () => {
    let g = createGame(dental, 7);
    for (;;) {
      g = commitFixes(g, dental, []);
      if (g.state.phase === 'finished') break;
      g = nextRound(g, dental);
    }
    mount(g);
    click(button(copy.report.attacker.open));
    const gotIn = g.state.incidents.filter((i) => i.cause === 'exploited').length;
    expect(root.querySelector('.attacker__count')!.textContent).toBe(copy.report.attacker.count(0, gotIn));
    expect(root.querySelectorAll('.atk--blocked').length).toBe(0);
  });
});
