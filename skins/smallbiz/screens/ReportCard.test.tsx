// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { autoPick, buildScorecard, commitFixes, createGame, nextRound } from '@engine/index';
import type { Game } from '@engine/types';
import { dental } from '@content/scenarios/dental';
import { copy } from '@content/copy/smallbiz';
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

function mount(game: Game) {
  act(() => {
    render(
      <ReportCard game={game} pack={dental} scorecard={buildScorecard(game, dental)} onReplaySame={noop} onReplayNew={noop} onReplayOther={noop} />,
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
