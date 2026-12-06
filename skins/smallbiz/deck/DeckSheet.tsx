import { useEffect, useState } from 'preact/hooks';
import type { ScenarioPack } from '@content/types';
import { allPacks, defaultPackId } from '@content/index';
import { copy } from '@content/copy/smallbiz';
import { deck } from '@content/copy/deck';
import { readUrl } from '@skins/shared/seed';
import { findingTitle } from '../components/FindingCard';
import { Icon } from '../components/Icon';
import { gameBase } from '../team/HostSheet';

interface Props {
  packs?: ScenarioPack[];
}

/** The business from the URL; an unknown or unready one falls back to the default. */
function initialPack(packs: ScenarioPack[]): string {
  const url = readUrl();
  const known = packs.find((p) => p.id === url.packId && p.ready);
  const fallback = packs.find((p) => p.id === defaultPackId && p.ready) ?? packs.find((p) => p.ready) ?? packs[0]!;
  return (known ?? fallback).id;
}

/** The game's own page for a business, with no code: the game picks a fresh one. */
function gameLink(packId: string): string {
  const u = new URL(gameBase());
  u.searchParams.set('b', packId);
  return u.toString();
}

/**
 * B44: a printable deck, one card per base problem of a business. Cards show
 * only what the round screen shows: headline, plain sentence, room, cost and
 * the form badge. No hidden numbers. In print: a how-to page, then 3 x 3 cards.
 */
export function DeckSheet({ packs = allPacks }: Props) {
  const [packId, setPackId] = useState(() => initialPack(packs));
  const pack = packs.find((p) => p.id === packId) ?? packs[0]!;
  const cards = pack.findings;
  const steps = deck.howSteps(pack.config.capacityPerRound, pack.config.rounds);

  useEffect(() => {
    const u = new URL(window.location.href);
    u.search = '';
    u.searchParams.set('b', pack.id);
    if (u.href !== window.location.href) window.history.replaceState(null, '', u.href);
  }, [pack.id]);

  return (
    <div class="deck">
      <header class="deck__top no-print">
        <p class="deck__eyebrow">{deck.eyebrow}</p>
        <a class="deck__back" href={gameBase()}>
          {deck.backToGame}
        </a>
      </header>

      <main>
        <section class="deck__how" aria-labelledby="deck-how">
          <h1>{deck.heading}</h1>
          <p class="deck__lead">{deck.lead(cards.length, pack.meta.name)}</p>

          <div class="deck__controls no-print">
            <label class="deck__label" for="deck-business">
              {deck.pickLabel}
            </label>
            <select id="deck-business" value={pack.id} onChange={(e) => setPackId((e.target as HTMLSelectElement).value)}>
              {packs.map((p) => (
                <option key={p.id} value={p.id} disabled={!p.ready}>
                  {p.ready ? p.meta.name : `${p.meta.name} (${deck.comingSoon})`}
                </option>
              ))}
            </select>
            <button type="button" class="deck__print" onClick={() => window.print()}>
              {deck.print}
            </button>
            <p class="deck__hint">{deck.printHint}</p>
          </div>

          <h2 id="deck-how">{deck.howHeading}</h2>
          <ol class="deck__steps">
            {steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <p class="deck__play">
            <a href={gameLink(pack.id)}>{deck.playLink(pack.meta.name)}</a>
          </p>
        </section>

        <section class="deck__cards" aria-labelledby="deck-cards">
          <h2 id="deck-cards" class="no-print">
            {deck.cardsHeading} <span class="deck__count">({deck.cardCount(cards.length)})</span>
          </h2>
          <ul class="deck__grid">
            {cards.map((f, i) => {
              const headline = findingTitle(f);
              const room = pack.assets.find((a) => a.id === f.assetId)?.name ?? '';
              return (
                <li key={f.id} class="dcard">
                  <p class="dcard__room">
                    <Icon name={pack.meta.assetIcons[f.assetId]} />
                    <span class="visually-hidden">{deck.roomLabel}: </span>
                    {room}
                  </p>
                  <h3 class="dcard__headline">{headline}</h3>
                  {f.plainTitle !== headline && <p class="dcard__plain">{f.plainTitle}</p>}
                  <p class="dcard__meta">
                    <span class="dcard__cost">{copy.round.cost(f.fixCost)}</span>
                    {f.compliance && <span class="dcard__badge">{pack.meta.audit.badge}</span>}
                    <span class="dcard__n">{deck.cardLabel(i + 1, cards.length)}</span>
                  </p>
                </li>
              );
            })}
          </ul>
        </section>
      </main>

      <footer class="deck__footer no-print">
        <p>{deck.footer}</p>
      </footer>
    </div>
  );
}
