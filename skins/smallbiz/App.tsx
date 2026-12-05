import { useCallback, useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Game, Id } from '@engine/types';
import { buildScorecard, commitFixes, createGame, guessCandidates, nextRound, summarize } from '@engine/index';
import { allPacks, defaultPackId, getPack } from '@content/index';
import type { ScenarioPack } from '@content/types';
import { copy } from '@content/copy/smallbiz';
import { randomSeed, readUrl, writeUrl } from '@skins/shared/seed';
import { applyPlaytest, hasPlaytest, readPlaytest } from '@skins/shared/playtest';
import { footer, tagLink } from './config';
import { Intro } from './screens/Intro';
import { Guess } from './screens/Guess';
import { Round } from './screens/Round';
import { RoundResult } from './screens/RoundResult';
import { ReportCard } from './screens/ReportCard';
import { clearYear, loadYear, replayYear, saveYear, yearOf } from './resume';
import { type DeviceYear, loadStats, recordFinishedYear, standingOf } from './stats';

type Screen = 'intro' | 'guess' | 'round' | 'result' | 'report';

/** B40: the before-guess. In memory only: never in sessionStorage or the URL. */
interface BeforeGuess {
  candidates: Id[];
  picked?: Id;
}

interface Session {
  pack: ScenarioPack;
  seed: number;
  game: Game;
  /** Started from a playtest link (`fix`/`auto`): never counted in the device record. */
  scripted?: boolean;
}

export function App() {
  const initial = useMemo(() => readUrl(), []);
  const requested = initial.packId ? getPack(initial.packId) : undefined;
  const unknownPack = !!initial.packId && !requested?.ready;
  const [packId, setPackId] = useState(() => (requested?.ready ? requested.id : defaultPackId));
  const [seed, setSeed] = useState<number>(() => initial.seed ?? randomSeed());
  // Playtest hooks from the URL (see skins/shared/playtest.ts). Read once; the URL is rewritten after.
  const playtest = useMemo(() => readPlaytest(window.location.search), []);
  // Reload or Back-then-Forward in the middle of a year: pick up where the player was (B7).
  // Only when the URL still names that year; a playtest or a freshly opened challenge link wins.
  const resumed = useMemo(() => {
    if (hasPlaytest(playtest) || initial.claim !== undefined) return undefined;
    const saved = loadYear();
    if (!saved || saved.packId !== packId || initial.seed === undefined || saved.seed !== initial.seed) return undefined;
    const p = getPack(packId);
    const game = p && p.ready ? replayYear(p, saved) : undefined;
    return p && game ? { session: { pack: p, seed, game }, screen: saved.screen } : undefined;
  }, []); // read once on load
  const [session, setSession] = useState<Session | null>(() => {
    if (resumed) return resumed.session;
    if (!hasPlaytest(playtest)) return null;
    const p = getPack(packId);
    if (!p || !p.ready) return null;
    const fresh = createGame(p, seed);
    try {
      return { pack: p, seed, game: applyPlaytest(fresh, p, playtest), scripted: true };
    } catch {
      return { pack: p, seed, game: fresh, scripted: true };
    }
  });
  // Opened from a shared link with a code (and no playtest script): frame the intro as a challenge.
  const challenge = initial.seed !== undefined && !unknownPack && !hasPlaytest(playtest);
  const [screen, setScreen] = useState<Screen>(() =>
    resumed ? resumed.screen : session ? (session.game.state.phase === 'finished' ? 'report' : 'round') : 'intro',
  );

  // B21: the record on this device. A year is counted only on the step into the
  // report (advance), never when a Reload or Back restores the report, so it counts once.
  const [deviceYear, setDeviceYear] = useState<DeviceYear | undefined>(() =>
    resumed?.screen === 'report' ? standingOf(loadStats(), resumed.session.pack.id) : undefined,
  );
  const playedHere = useMemo(() => (screen === 'intro' ? loadStats().played : 0), [screen]);
  const [guess, setGuess] = useState<BeforeGuess | undefined>(undefined);

  // Keep the URL shareable at all times.
  useEffect(() => {
    writeUrl(packId, seed);
  }, [packId, seed]);

  // Save the year after every step; back on the intro there is nothing to resume.
  // The guess screen saves as the round, so a reload goes straight to quarter 1 (B40).
  useEffect(() => {
    if (session && screen !== 'intro')
      saveYear(yearOf(session.pack.id, session.seed, session.game, screen === 'guess' ? 'round' : screen));
    else clearYear();
  }, [session, screen]);

  // Move focus to the new screen's heading so keyboard and screen-reader users land somewhere sensible.
  const mainRef = useRef<HTMLElement>(null);
  const firstMount = useRef(true);
  useEffect(() => {
    // Leave the first load alone: the page should open at the top, not jump to the heading.
    if (firstMount.current) {
      firstMount.current = false;
      return;
    }
    const target = mainRef.current?.querySelector<HTMLElement>('[data-focus-start]') ?? mainRef.current?.querySelector<HTMLElement>('h1');
    target?.focus();
    window.scrollTo({ top: 0 });
  }, [screen, session?.game.state.round]);

  const start = useCallback(
    (nextPackId: string, nextSeed: number) => {
      const pack = getPack(nextPackId);
      if (!pack || !pack.ready) return;
      setPackId(nextPackId);
      setSeed(nextSeed);
      const game = createGame(pack, nextSeed);
      setSession({ pack, seed: nextSeed, game });
      setDeviceYear(undefined);
      // B40: ask the before-guess every fresh year, but never on a playtest link.
      const candidates = hasPlaytest(playtest) ? [] : guessCandidates(game);
      setGuess(candidates.length > 0 ? { candidates } : undefined);
      setScreen(candidates.length > 0 ? 'guess' : 'round');
    },
    [playtest],
  );

  const lockGuess = useCallback((id: Id) => {
    setGuess((g) => (g ? { ...g, picked: id } : g));
    setScreen('round');
  }, []);

  const skipGuess = useCallback(() => {
    setGuess(undefined);
    setScreen('round');
  }, []);

  const commit = useCallback(
    (ids: Id[]) => {
      if (!session) return;
      setSession({ ...session, game: commitFixes(session.game, session.pack, ids) });
      setScreen('result');
    },
    [session],
  );

  const advance = useCallback(() => {
    if (!session) return;
    if (session.game.state.phase === 'finished') {
      if (!session.scripted) setDeviceYear(recordFinishedYear(session.pack.id, summarize(session.game).totalCost));
      setScreen('report');
      return;
    }
    setSession({ ...session, game: nextRound(session.game, session.pack) });
    setScreen('round');
  }, [session]);

  const scorecard = useMemo(
    () => (session && session.game.state.phase === 'finished' ? buildScorecard(session.game, session.pack) : null),
    [session],
  );

  const backToIntro = useCallback(() => {
    setSession(null);
    setGuess(undefined);
    setDeviceYear(undefined);
    setScreen('intro');
  }, []);

  // Cash on hand: the pack's starting pile minus everything lost so far.
  const lostBefore = (roundExclusive: number) =>
    session ? session.game.state.incidents.filter((i) => i.round < roundExclusive).reduce((s, i) => s + i.impact.dollars, 0) : 0;
  const cashNow = session ? session.pack.meta.cashOnHand - lostBefore(Number.POSITIVE_INFINITY) : 0;
  const cashBeforeThisRound = session ? session.pack.meta.cashOnHand - lostBefore(session.game.state.round) : 0;
  const wide = screen === 'round' || screen === 'result';

  return (
    <>
      <a class="skip-link" href="#main">
        {copy.a11y.skipToContent}
      </a>
      <div class={`shell${wide ? ' shell--wide' : ''}`}>
        <header class="masthead">
          <p class="masthead__title">{copy.siteTitle}</p>
          <p class="masthead__sub">{copy.siteSubtitle}</p>
        </header>

        <main id="main" ref={mainRef}>
          {screen === 'intro' && (
            <Intro
              packs={allPacks}
              packId={packId}
              seed={seed}
              unknownPack={unknownPack}
              challenge={challenge}
              claim={challenge ? initial.claim : undefined}
              played={playedHere}
              onStart={start}
            />
          )}
          {screen === 'guess' && session && guess && (
            <Guess game={session.game} candidates={guess.candidates} onLock={lockGuess} onSkip={skipGuess} />
          )}
          {screen === 'round' && session && (
            <Round
              key={session.game.state.round}
              game={session.game}
              pack={session.pack}
              cash={cashNow}
              debug={playtest.debug}
              onCommit={commit}
            />
          )}
          {screen === 'result' && session && (
            <RoundResult
              key={session.game.state.round}
              game={session.game}
              pack={session.pack}
              cashBefore={cashBeforeThisRound}
              onNext={advance}
            />
          )}
          {screen === 'report' && session && scorecard && (
            <ReportCard
              game={session.game}
              pack={session.pack}
              scorecard={scorecard}
              device={deviceYear}
              guess={guess?.picked !== undefined ? { candidates: guess.candidates, picked: guess.picked } : undefined}
              onReplaySame={() => start(session.pack.id, session.seed)}
              onReplayNew={() => start(session.pack.id, randomSeed())}
              onReplayOther={backToIntro}
            />
          )}
        </main>

        <footer class="site-footer">
          <p>
            {footer.line}
            {footer.homeLink && (
              <>
                {' '}
                <a href={tagLink(footer.homeLink.href, 'footer')}>{footer.homeLink.label}</a>
              </>
            )}
            {footer.proLink && (
              <>
                {' '}
                <a href={footer.proLink.href}>{footer.proLink.label}</a>
              </>
            )}
          </p>
        </footer>
      </div>
    </>
  );
}
