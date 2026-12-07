import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Game, Id, Scorecard, StrategyId } from '@engine/types';
import { allFindings, coverage, guessOutcomes, hindsight, longRun, longRunOrder, nearestInstinct, replayLuck } from '@engine/index';
import type { HindsightTier } from '@engine/index';
import type { ScenarioPack } from '@content/types';
import { insurerYear } from '@content/insurer';
import { SMALLBIZ_STRATEGY_IDS as STRATEGY_IDS, capitalise, copy, strategyNamesFor, styleFor } from '@content/copy/smallbiz';
import { findingTitle } from '../components/FindingCard';
import { Icon } from '../components/Icon';
import { GuessPicker } from '../components/GuessPicker';
import { count, days, dollars } from '@skins/shared/format';
import { buildUrl } from '@skins/shared/seed';
import { useCopy } from '@skins/shared/clipboard';
import { CtaPanel } from '../components/CtaPanel';
import { ctaMood, worstMiss } from '../cta';
import { CashPile } from '../components/CashPile';
import { LuckStrip } from '../components/LuckStrip';
import { DiceExplainer } from '../components/DiceExplainer';
import { AttackerYear } from './AttackerYear';
import { ShareImage, type ShareData } from '../components/ShareImage';
import type { DeviceYear } from '../stats';

interface Props {
  game: Game;
  pack: ScenarioPack;
  scorecard: Scorecard;
  onReplaySame: () => void;
  onReplayNew: () => void;
  onReplayOther: () => void;
  /** B21: this year against the record on this device. Absent for playtests or when storage is blocked. */
  device?: DeviceYear;
  /** B40: the guess made before quarter 1, if the player made one. No guess, no card. */
  guess?: { candidates: readonly Id[]; picked: Id };
}

/** True when two pick lists match quarter for quarter, ignoring order within a quarter. */
function samePicks(a: readonly (readonly string[])[], b: readonly (readonly string[])[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((ids, i) => {
    const other = b[i] ?? [];
    if (ids.length !== other.length) return false;
    const sorted = [...ids].sort();
    return [...other].sort().every((id, j) => id === sorted[j]);
  });
}

/** B39: hindsight groups, most urgent first. */
const HINDSIGHT_TIERS: readonly HindsightTier[] = [3, 2, 1, 0];

/** The long run is 1,600 games; compute it once per pack per page load. */
const longRunCache = new Map<string, ReturnType<typeof longRun>>();
function cachedLongRun(pack: ScenarioPack, years: number) {
  const key = `${pack.id}:${years}`;
  let lr = longRunCache.get(key);
  if (!lr) {
    lr = longRun(pack, years, STRATEGY_IDS);
    longRunCache.set(key, lr);
  }
  return lr;
}

/** Tests only: forget the cached long runs. */
export function clearLongRunCache() {
  longRunCache.clear();
}

/**
 * B11: the long run takes 100-200 ms on a slow phone, so a report that has
 * not seen this pack yet paints first and plays the years on the next task.
 * A cached pack (the second report of a page load) renders it at once.
 */
function useLongRun(pack: ScenarioPack, years: number) {
  const key = `${pack.id}:${years}`;
  const [done, setDone] = useState<{ key: string; lr: ReturnType<typeof longRun> } | undefined>(undefined);
  useEffect(() => {
    if (longRunCache.has(key)) return;
    const id = setTimeout(() => setDone({ key, lr: cachedLongRun(pack, years) }), 0);
    return () => clearTimeout(id);
  }, [key]);
  return done?.key === key ? done.lr : longRunCache.get(key);
}

export function ReportCard({ game, pack, scorecard, onReplaySame, onReplayNew, onReplayOther, device, guess }: Props) {
  // No grade. The year the player watched comes first; then how lucky its dice were.
  const luck = useMemo(() => replayLuck(pack, game, 100), [pack, game]);
  // Player style (B5): the order the player's picks were closest to, quarter by quarter.
  const style = useMemo(() => styleFor(nearestInstinct(pack, game, STRATEGY_IDS).id), [pack, game]);
  const t = scorecard.player.totals;
  const findingById = useMemo(() => new Map(allFindings(pack).map((f) => [f.id, f])), [pack]);
  const fixesFor = (id: StrategyId | 'you') => (id === 'you' ? scorecard.player : scorecard.strategies[id]).fixedByRound;
  const names = strategyNamesFor(pack.meta);
  const auditDrawn = game.state.history.some(
    (r) => r.eventId && pack.events.find((e) => e.id === r.eventId)?.effects.some((x) => x.kind === 'audit'),
  );
  const cashLeft = pack.meta.cashOnHand - t.dollars;
  // B26: the year's fixes against common insurance form questions. No verdict, only counts.
  const insurer = useMemo(() => insurerYear(pack, game), [pack, game]);
  const insurerTotal = insurer.reduce((n, r) => n + r.total, 0);
  const insurerFixed = insurer.reduce((n, r) => n + r.fixed, 0);
  // B39: looking back, the plain label a simple rule gives every problem the year had.
  const looking = useMemo(() => hindsight(pack, game), [pack, game]);
  const fixNow = looking.filter((i) => i.tier === 3);
  const fixNowFixed = fixNow.filter((i) => i.fixedRound !== undefined);
  const fixNowFirst = fixNowFixed.filter((i) => i.fixedRound === 1).length;
  // B40: the before-guess asked again, now the year is known.
  const [againPick, setAgainPick] = useState<Id | undefined>(undefined);
  const [againLocked, setAgainLocked] = useState<Id | undefined>(undefined);
  const verdictRef = useRef<HTMLParagraphElement>(null);
  // B48: the year from the other side, an optional view over the report. The report stays
  // mounted (hidden), so its state survives, and Back hands focus to the button that opened it.
  const [attackerOpen, setAttackerOpen] = useState(false);
  const attackerButton = useRef<HTMLButtonElement>(null);
  const attackerWasOpen = useRef(false);
  useEffect(() => {
    if (attackerOpen) attackerWasOpen.current = true;
    else if (attackerWasOpen.current) attackerButton.current?.focus();
  }, [attackerOpen]);
  // The Lock button goes away once used; hand focus to the verdict so it is not lost.
  useEffect(() => {
    if (againLocked !== undefined) verdictRef.current?.focus();
  }, [againLocked]);
  const guessFindings = guess ? guess.candidates.map((id) => findingById.get(id)).filter((f) => f !== undefined) : [];
  const guessNotes = useMemo(
    () =>
      new Map(
        guess ? guessOutcomes(game, guess.candidates).map((o) => [o.id, copy.report.guessAgain.status(o.fixedRound, o.brokenRound)]) : [],
      ),
    [game, guess],
  );
  const titleOf = (id: Id) => {
    const f = findingById.get(id);
    return f ? findingTitle(f) : id;
  };

  type Row = { id: StrategyId | 'you'; name: string; sub?: string; cost: number; incidents: number };
  const rows: Row[] = [
    { id: 'you' as const, name: copy.report.you, cost: scorecard.player.totalCost, incidents: t.incidentCount },
    ...STRATEGY_IDS.map((id) => ({
      id,
      name: id === 'blended' ? copy.report.flintscopeBar : names[id],
      sub: id === 'blended' ? names[id] : undefined,
      cost: scorecard.strategies[id].totalCost,
      incidents: scorecard.strategies[id].totals.incidentCount,
    })),
  ].sort((a, b) =>
    a.cost - b.cost ||
    (a.id === 'you' ? -1 : b.id === 'you' ? 1 : STRATEGY_IDS.indexOf(a.id as StrategyId) - STRATEGY_IDS.indexOf(b.id as StrategyId)));
  const maxCost = Math.max(1, ...rows.map((r) => r.cost));
  // B12: on a phone the comparison shows you, the best other order and the
  // FlintScope order; the rest fold behind a button (CSS hides them under 560 px).
  const bestOther = rows.find((r) => r.id !== 'you')!.id;
  const folded = (r: Row) => r.id !== 'you' && r.id !== bestOther && r.id !== 'blended';
  const foldedCount = rows.filter(folded).length;
  const bestCost = rows[0]!.cost;
  const costCount = new Map<number, number>();
  rows.forEach((r) => costCount.set(r.cost, (costCount.get(r.cost) ?? 0) + 1));
  const tagFor = (r: Row) => {
    const tied = (costCount.get(r.cost) ?? 0) > 1;
    if (r.cost === bestCost) return tied ? copy.report.tiedBestTag : copy.report.bestTag;
    return tied ? copy.report.tiedTag : undefined;
  };

  // Long run: the same six orders across many years of different luck.
  const YEARS = 200;
  const lr = useLongRun(pack, YEARS);
  const longName = (id: StrategyId) => (id === 'blended' ? copy.report.flintscopeOrder : names[id].toLowerCase());
  const youBest = rows[0]!.id === 'you';
  const strategyBest = rows.find((r) => r.id !== 'you' && r.cost === bestCost);

  // Outcome line, rank, and whether the picks were a chip's picks.
  const rank = rows.filter((r) => r.cost < scorecard.player.totalCost).length + 1;
  const rankLabel = copy.report.rankLabel(rank, rows.length);
  // B8: the same dice, played by each built-in order; ties are counted apart, never as wins.
  const others = STRATEGY_IDS.map((id) => scorecard.strategies[id].totalCost);
  const beatLine = copy.report.beatLine(
    others.filter((c) => c > scorecard.player.totalCost).length,
    others.length,
    others.filter((c) => c === scorecard.player.totalCost).length,
  );
  // B20: coverage and efficiency, from the year's own dice.
  const cov = useMemo(() => coverage(pack, game), [pack, game]);
  const coverageLine = copy.report.coverageLine(cov.fixes, cov.used, cov.missed);
  const matched = STRATEGY_IDS.find((id) => samePicks(scorecard.player.fixedByRound, scorecard.strategies[id].fixedByRound));
  const matchedName = matched ? (matched === 'blended' ? copy.report.flintscopeOrder : names[matched]) : undefined;
  const lostText = dollars(scorecard.player.totalCost);
  // A matched chip that ties for best is already named in the rank line, so the lead need not repeat it.
  const matchedIsBest = matched !== undefined && scorecard.strategies[matched].totalCost === bestCost;
  const outcome = youBest && strategyBest && !matchedIsBest
    ? copy.report.outcomeTie(lostText, longName(strategyBest.id as StrategyId))
    : youBest
      ? copy.report.outcomeBest(lostText)
      : copy.report.outcomeBehind(lostText, capitalise(longName(rows[0]!.id as StrategyId)), dollars(bestCost));
  const betterPct = Math.round(luck.betterThan * 100);
  const luckLine =
    betterPct >= 80 ? copy.report.luckLucky(betterPct) : betterPct <= 20 ? copy.report.luckRough(100 - betterPct) : copy.report.luckMiddle(betterPct);
  const luckAlt = copy.report.luckAlt(luck.years, dollars(luck.costs[0]!), dollars(luck.costs[luck.costs.length - 1]!), dollars(luck.median), lostText);

  // B6: the FlintScope panel leans with the year. A rough year or a failed
  // audit puts it above the replay buttons; a lucky one leads with the Free Six.
  const mood = ctaMood(luck.betterThan, t.auditFailure);
  const ctaFirst = mood === 'rough';
  const worstIncident = worstMiss(scorecard.player.incidents);
  const worstFinding = worstIncident ? findingById.get(worstIncident.findingId) : undefined;
  const worst = worstIncident && worstFinding ? { title: findingTitle(worstFinding), cost: dollars(worstIncident.impact.dollars) } : undefined;
  const panel = <CtaPanel mood={mood} packId={pack.id} worst={worst} />;

  const lrOrder = lr ? longRunOrder(lr) : undefined;
  const longRunLine =
    lr && lrOrder
      ? copy.report.longRun(
          YEARS,
          longName(lrOrder[0]!),
          dollars(lr[lrOrder[0]!].meanCost),
          longName(lrOrder[1]!),
          dollars(lr[lrOrder[1]!].meanCost),
          longName(lrOrder[lrOrder.length - 1]!),
          dollars(lr[lrOrder[lrOrder.length - 1]!].meanCost),
        )
      : undefined;

  // Carries what this player lost, so the friend who opens it sees the number as a claim (B2).
  const shareUrl = buildUrl(pack.id, game.state.seed, undefined, t.dollars);
  const shareData: ShareData = {
    siteTitle: copy.siteTitle,
    business: pack.meta.name,
    kind: pack.meta.kind,
    rank: rankLabel,
    style: style.title,
    lost: t.dollars,
    rows: rows.map((r) => ({ name: r.name, cost: r.cost, you: r.id === 'you', best: r.cost === bestCost })),
    url: shareUrl,
  };
  const resultText = copy.report.resultLine(
    pack.meta.name,
    dollars(t.dollars),
    rankLabel,
    style.title,
    game.state.history.map((r) => copy.report.resultQuarter(r.round, r.incidents.filter((i) => i.cause === 'exploited').length)),
    shareUrl,
  );
  const [allOrders, setAllOrders] = useState(false);
  // Clipboard blocked: the link input and the result line stay selectable.
  const [copied, copyText] = useCopy<'link' | 'text'>();

  // The loss is already in the lead sentence, so the ledger does not repeat it.
  // Break-ins only: a failed audit is an incident too, but it has its own row.
  const breakIns = game.state.incidents.filter((i) => i.cause === 'exploited').length;
  const ledger: [string, string][] = [
    [copy.report.totals.breakIns, String(breakIns)],
    [copy.report.totals.daysClosed, t.downtimeDays > 0 ? days(t.downtimeDays) : '0'],
    [copy.report.totals.letters, count(t.recordsExposed)],
    [pack.meta.audit.label, !auditDrawn ? copy.report.totals.none : t.auditFailure ? copy.report.totals.failed : copy.report.totals.passed],
  ];

  return (
    <>
      <div class="report" hidden={attackerOpen}>
        <h1 tabIndex={-1}>{copy.report.heading}</h1>

        <section class="outcome" aria-labelledby="outcome-title">
          <span class="outcome__rank">
            <b>{rankLabel}</b>
            {matchedName && <> · {copy.report.sameAs(matchedName)}</>}
          </span>
          <h2 id="outcome-title" class="outcome__lead">
            {outcome}
          </h2>
          <p class="outcome__beat">{beatLine}</p>
          <p class="outcome__coverage small muted">{coverageLine}</p>
          {device && (
            <p class="outcome__device small muted">{copy.report.deviceLine(device.standing, device.played, pack.meta.name, dollars(device.best))}</p>
          )}
          <p class="outcome__style">
            <span class="outcome__style-kicker">{copy.report.styleKicker}</span>{' '}
            <strong class="outcome__style-title">{style.title}</strong>{' '}
            <span class="outcome__style-line">{style.line}</span>
          </p>
          <LuckStrip costs={luck.costs} actual={scorecard.player.totalCost} median={luck.median} label={luckAlt} />
          <p class="outcome__luck">
            {copy.report.luckLead(luck.years, dollars(luck.median))} {luckLine}
          </p>
        </section>

        <section class="ledger-card">
          <CashPile value={cashLeft} from={pack.meta.cashOnHand} ms={1100} big />
          <dl class="ledger">
            {ledger.map(([k, v]) => (
              <div key={k} class="ledger__row">
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section class="card insurer" aria-labelledby="insurer-title">
          <h2 id="insurer-title">{copy.report.insurer.heading}</h2>
          <p class="insurer__summary">{copy.report.insurer.summary(insurerFixed, insurerTotal)}</p>
          {insurer.length > 0 && (
            <details class="fold insurer__fold">
              <summary>{copy.report.insurer.toggle}</summary>
              <ul class="insurer__list">
                {insurer.map((r) => (
                  <li key={r.family} class={`insurer__row insurer__row--${r.status}`}>
                    <span class="insurer__name">{copy.report.insurer.families[r.family]}</span>
                    <span class="insurer__status">{copy.report.insurer.status(r.fixed, r.total)}</span>
                  </li>
                ))}
              </ul>
            </details>
          )}
          <p class="insurer__fine small muted">{copy.report.insurer.finePrint}</p>
        </section>

        <section class="card hindsight" aria-labelledby="hindsight-title">
          <h2 id="hindsight-title">{copy.report.hindsight.heading}</h2>
          <p class="hindsight__summary">{copy.report.hindsight.summary(fixNow.length, fixNowFixed.length, fixNowFirst)}</p>
          <p class="hindsight__explain small muted">{copy.report.hindsight.explain}</p>
          <details class="fold hindsight__fold">
            <summary>{copy.report.hindsight.toggle}</summary>
            {HINDSIGHT_TIERS.map((tier) => {
              const items = looking.filter((i) => i.tier === tier);
              return (
                <div key={tier} class={`hindsight__group hindsight__group--t${tier}`}>
                  <h3 class="hindsight__label">
                    <span class="hindsight__tier">{copy.report.hindsight.labels[tier]}</span>{' '}
                    <span class="hindsight__count">{copy.report.hindsight.count(items.length)}</span>
                  </h3>
                  {items.length === 0 ? (
                    <p class="hindsight__empty small muted">{copy.report.hindsight.empty}</p>
                  ) : (
                    <ul class="hindsight__list">
                      {items.map((i) => (
                        <li
                          key={i.finding.id}
                          class={`hindsight__row${i.brokenInto ? ' hindsight__row--broken' : i.fixedRound !== undefined ? ' hindsight__row--fixed' : ''}`}
                        >
                          <span class="hindsight__name">{findingTitle(i.finding)}</span>
                          <span class="hindsight__status">{copy.report.hindsight.status(i.fixedRound, i.brokenInto)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </details>
        </section>

        {guess && guessFindings.length > 0 && (
          <section class="card guess-again" aria-labelledby="guess-again-title">
            <h2 id="guess-again-title">{copy.report.guessAgain.heading}</h2>
            <p class="guess-again__before">{copy.report.guessAgain.before(titleOf(guess.picked))}</p>
            <p class="guess-again__ask small muted">{copy.report.guessAgain.ask}</p>
            <GuessPicker
              name="guess-after"
              findings={guessFindings}
              assets={game.state.assets}
              value={againLocked ?? againPick}
              onChange={setAgainPick}
              notes={guessNotes}
              disabled={againLocked !== undefined}
            />
            {againLocked === undefined && (
              <button
                type="button"
                class="btn btn--primary guess-again__lock"
                disabled={againPick === undefined}
                onClick={() => againPick !== undefined && setAgainLocked(againPick)}
              >
                {copy.guess.lock}
              </button>
            )}
            <div class="guess-again__verdict" role="status">
              {againLocked !== undefined && (
                <>
                  <p class="guess-again__line" ref={verdictRef} tabIndex={-1}>
                    {againLocked === guess.picked
                      ? copy.report.guessAgain.stuck(titleOf(guess.picked))
                      : copy.report.guessAgain.changed(titleOf(guess.picked), titleOf(againLocked))}
                  </p>
                  <p class="guess-again__note small muted">{copy.report.guessAgain.note}</p>
                </>
              )}
            </div>
          </section>
        )}

        <section class="card" aria-labelledby="compare-title">
          <h2 id="compare-title">{copy.report.compareHeading}</h2>
          <p class="small muted">{copy.report.compareHint}</p>
          <ol id="compare-bars" class={`bars${allOrders ? '' : ' bars--folded'}`}>
            {rows.map((r) => {
              const tag = tagFor(r);
              return (
                <li
                  key={r.id}
                  class={`bar${r.id === 'you' ? ' bar--you' : ''}${r.cost === bestCost ? ' bar--best' : ''}${folded(r) ? ' bar--fold' : ''}`}
                >
                  <span class="bar__name">
                    {r.name}
                    {r.sub && <span class="bar__sub">{r.sub}</span>}
                  </span>
                  <span class="bar__value">
                    {tag && <span class={`bar__tag${r.cost === bestCost ? ' bar__tag--best' : ' bar__tag--tie'}`}>{tag}</span>}
                    {dollars(r.cost)}
                  </span>
                  <span class="bar__track">
                    <span class="bar__fill" style={`width:${Math.max(3, (r.cost / maxCost) * 100)}%`} />
                  </span>
                  <details class="bar__fixes">
                    <summary>{r.id === 'you' ? copy.report.fixesToggleYou : copy.report.fixesToggle(longName(r.id as StrategyId))}</summary>
                    <ol class="fixlist">
                      {fixesFor(r.id).map((ids, qi) => (
                        <li key={qi}>
                          <span class="fixlist__q">{copy.report.quarterShort(qi + 1)}</span>
                          {ids.length === 0 ? (
                            <span class="muted">{copy.report.fixesNone}</span>
                          ) : (
                            <ul class="fixlist__items">
                              {ids.map((fid) => {
                                const f = findingById.get(fid);
                                return (
                                  <li key={fid}>
                                    {f && <Icon name={pack.meta.assetIcons[f.assetId]} />}
                                    {f ? findingTitle(f) : fid}
                                  </li>
                                );
                              })}
                            </ul>
                          )}
                        </li>
                      ))}
                    </ol>
                  </details>
                </li>
              );
            })}
          </ol>
          {foldedCount > 0 && (
            <button
              type="button"
              class="btn btn--sm bars__toggle"
              aria-expanded={allOrders}
              aria-controls="compare-bars"
              onClick={() => setAllOrders((v) => !v)}
            >
              {allOrders ? copy.report.ordersFewer : copy.report.ordersMore(foldedCount)}
            </button>
          )}
          <div class="longrun" aria-busy={longRunLine ? undefined : 'true'}>
            <span class="kicker">{copy.report.longRunHeading}</span>
            {longRunLine ? <p>{longRunLine}</p> : <p class="muted">{copy.report.longRunPending(YEARS)}</p>}
          </div>
          <DiceExplainer />
        </section>

        <section class="card card--quiet">
          <p class="lesson">{copy.report.lesson}</p>
          <p>{copy.report.lessonDetail}</p>
        </section>

        <div class="attacker-open">
          <button type="button" class="btn" ref={attackerButton} onClick={() => setAttackerOpen(true)}>
            {copy.report.attacker.open}
          </button>
        </div>

        {ctaFirst && panel}

        <section class="after" aria-label={copy.report.afterKicker}>
          <span class="kicker">{copy.report.afterKicker}</span>
          <div class="btn-row">
            <button type="button" class="btn" onClick={onReplaySame}>
              {copy.report.replaySame}
            </button>
            <button type="button" class="btn" onClick={onReplayNew}>
              {copy.report.replayNew}
            </button>
            <button type="button" class="btn" onClick={onReplayOther}>
              {copy.report.replayOther}
            </button>
          </div>
          <div class="after__pass">
            <ShareImage data={shareData} />
            <div class="share-row">
              <input type="text" readOnly value={shareUrl} aria-label={copy.report.shareHeading} onFocus={(e) => (e.target as HTMLInputElement).select()} />
              <button type="button" class="btn" onClick={() => copyText('link', shareUrl)} aria-live="polite">
                {copied === 'link' ? copy.report.copied : copy.report.copyLink}
              </button>
            </div>
            <div class="share-row share-row--text">
              <p class="small share-text">{resultText}</p>
              <button type="button" class="btn" onClick={() => copyText('text', resultText)} aria-live="polite">
                {copied === 'text' ? copy.report.copied : copy.report.copyResult}
              </button>
            </div>
          </div>
        </section>

        {!ctaFirst && panel}
      </div>
      {attackerOpen && <AttackerYear game={game} pack={pack} onBack={() => setAttackerOpen(false)} />}
    </>
  );
}
