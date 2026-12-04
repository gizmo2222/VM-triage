import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { buildScorecard, commitFixes, createGame, nextRound } from '@engine/index';
import { allPacks } from '@content/index';
import { copy } from '@content/copy/smallbiz';
import { Intro } from '../screens/Intro';
import { ReportCard } from '../screens/ReportCard';
import { DiceExplainer } from './DiceExplainer';

/** B25: the "How the dice work" fold, closed by default, on the Intro and the report. */
const noop = () => {};

(globalThis as unknown as { window: unknown }).window = {
  matchMedia: () => ({ matches: true, addEventListener: noop, removeEventListener: noop }),
  location: { href: 'http://localhost/' },
};

/** The fold's markup: a details element with no open attribute, its summary and every line. */
function expectClosedFold(html: string) {
  const open = html.match(/<details class="fold dice"([^>]*)>/);
  expect(open, 'dice fold present').not.toBeNull();
  expect(open![1]).not.toMatch(/\bopen\b/);
  expect(html).toContain(`<summary>${copy.dice.heading}</summary>`);
  expect(html.split('class="fold dice"').length - 1).toBe(1);
}

describe('DiceExplainer (B25)', () => {
  it('is a closed native disclosure with every line', () => {
    const html = render(<DiceExplainer />);
    expectClosedFold(html);
    for (const line of copy.dice.lines) expect(html).toContain(`<li>${line}</li>`);
  });

  it('shows on the Intro, after How it works', () => {
    const pack = allPacks[0]!;
    const html = render(<Intro packs={allPacks} packId={pack.id} seed={7} onStart={noop} />);
    expectClosedFold(html);
    expect(html.indexOf(copy.intro.howHeading)).toBeLessThan(html.indexOf(copy.dice.heading));
  });

  it('shows on the report, after the long run', () => {
    const pack = allPacks.find((p) => p.ready)!;
    let game = createGame(pack, 7);
    while (game.state.phase !== 'finished') {
      game = commitFixes(game, pack, []);
      if (game.state.phase === 'resolved') game = nextRound(game, pack);
    }
    const html = render(
      <ReportCard game={game} pack={pack} scorecard={buildScorecard(game, pack)} onReplaySame={noop} onReplayNew={noop} onReplayOther={noop} />,
    );
    expectClosedFold(html);
    expect(html.indexOf(copy.report.longRunHeading)).toBeLessThan(html.indexOf(copy.dice.heading));
  });
});
