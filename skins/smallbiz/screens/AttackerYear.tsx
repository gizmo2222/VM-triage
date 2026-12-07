import { useEffect, useMemo, useRef } from 'preact/hooks';
import type { Game, Id } from '@engine/types';
import { allFindings, attackerView } from '@engine/index';
import type { AttackerTry } from '@engine/index';
import type { ScenarioPack } from '@content/types';
import { copy } from '@content/copy/smallbiz';
import { findingTitle } from '../components/FindingCard';

/** Close calls shown per quarter; the rest fold into one line so the screen stays short. */
export const CLOSE_CALL_CAP = 2;

interface Props {
  game: Game;
  pack: ScenarioPack;
  onBack: () => void;
}

/**
 * B48: the year from the attacker's side, behind a button on the report. One block per
 * quarter: the doors they tried, easiest first, and how each went. Never the odds or the dice.
 */
export function AttackerYear({ game, pack, onBack }: Props) {
  const c = copy.report.attacker;
  const view = useMemo(() => attackerView(pack, game), [pack, game]);
  const titleOf = useMemo(() => {
    const byId = new Map(allFindings(pack).map((f) => [f.id, findingTitle(f)]));
    return (id: Id) => byId.get(id) ?? id;
  }, [pack]);
  const roomOf = useMemo(() => {
    const byId = new Map([...pack.assets, ...game.state.assets].map((a) => [a.id, a.name]));
    return (id: Id) => byId.get(id) ?? id;
  }, [pack, game]);

  const tries = view.flatMap((r) => r.tries);
  const locked = new Set(tries.filter((t) => t.outcome === 'blocked').map((t) => t.findingId)).size;
  const gotIn = tries.filter((t) => t.outcome === 'got-in').length;

  // Land on the heading, at the top, when the screen opens.
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    headingRef.current?.focus();
    if (typeof window.scrollTo === 'function') window.scrollTo({ top: 0 });
  }, []);

  const line = (t: AttackerTry) =>
    t.outcome === 'blocked' ? c.blocked(t.fixedRound ?? t.round, t.round) : t.outcome === 'got-in' ? c.gotIn : c.closeCall;

  return (
    <div class="attacker">
      <h1 tabIndex={-1} ref={headingRef}>
        {c.heading}
      </h1>
      <p class="attacker__intro">{c.intro}</p>
      <p class="attacker__count">{c.count(locked, gotIn)}</p>

      <ol class="attacker__quarters">
        {view.map((r) => {
          const close = r.tries.filter((t) => t.outcome === 'close-call');
          const shownClose = new Set(close.slice(0, CLOSE_CALL_CAP));
          const shown = r.tries.filter((t) => t.outcome !== 'close-call' || shownClose.has(t));
          const folded = close.length - shownClose.size;
          return (
            <li key={r.round} class="card attacker__quarter">
              <h2>{c.quarter(pack.meta.roundLabel, r.round)}</h2>
              {shown.length === 0 ? (
                <p class="muted">{c.quiet}</p>
              ) : (
                <ul class="attacker__tries">
                  {shown.map((t) => (
                    <li key={t.findingId} class={`atk atk--${t.outcome}`}>
                      <span class="atk__tag">{c.tags[t.outcome]}</span>
                      <span class="atk__body">
                        <span class="atk__title">{titleOf(t.findingId)}</span>
                        <span class="atk__room">{roomOf(t.assetId)}</span>
                        <span class="atk__line">{line(t)}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {folded > 0 && <p class="atk__more small muted">{c.moreClose(folded)}</p>}
            </li>
          );
        })}
      </ol>

      <div class="btn-row">
        <button type="button" class="btn" onClick={onBack}>
          {c.back}
        </button>
      </div>
    </div>
  );
}
