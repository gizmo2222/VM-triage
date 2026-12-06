import { useEffect, useState } from 'preact/hooks';
import type { ScenarioPack } from '@content/types';
import { allPacks, defaultPackId } from '@content/index';
import { team } from '@content/copy/team';
import { buildUrl, randomSeed, readUrl, seedToParam, writeUrl } from '@skins/shared/seed';

/** Blank ruled lines under each debrief question, for written answers. */
const ANSWER_LINES = 4;

interface Props {
  packs?: ScenarioPack[];
}

/** The game's own page: the deploy base (`/` locally, `/game/` on FlintScope). */
export function gameBase(): string {
  return new URL(import.meta.env.BASE_URL, window.location.href).href;
}

/** B44: the printable card deck for a business, beside this sheet under the deploy base. */
export function deckHref(packId: string): string {
  return `${import.meta.env.BASE_URL}deck/?b=${encodeURIComponent(packId)}`;
}

/** The business and code from the URL; an unknown or unready business falls back, a missing code is picked fresh. */
function initial(packs: ScenarioPack[]): { packId: string; seed: number } {
  const url = readUrl();
  const known = packs.find((p) => p.id === url.packId && p.ready);
  const fallback = packs.find((p) => p.id === defaultPackId && p.ready) ?? packs.find((p) => p.ready) ?? packs[0]!;
  return { packId: (known ?? fallback).id, seed: url.seed ?? randomSeed() };
}

/**
 * B27: a printable host sheet for running one year as a team. The code is
 * fixed in the URL on first load, so a reload or a printout shows the same
 * game; the picker changes only the business.
 */
export function HostSheet({ packs = allPacks }: Props) {
  const [start] = useState(() => initial(packs));
  const [packId, setPackId] = useState(start.packId);
  const seed = start.seed;
  const pack = packs.find((p) => p.id === packId) ?? packs[0]!;
  const link = buildUrl(pack.id, seed, gameBase());

  useEffect(() => writeUrl(pack.id, seed), [pack.id, seed]);

  return (
    <div class="sheet">
      <header class="sheet__top">
        <p class="sheet__eyebrow">{team.eyebrow}</p>
        <a class="sheet__back no-print" href={gameBase()}>
          {team.backToGame}
        </a>
      </header>

      <main class="sheet__body">
        <h1>{team.heading}</h1>
        <p class="sheet__lead">{team.lead}</p>

        <div class="sheet__controls no-print">
          <label class="sheet__label" for="team-business">
            {team.pickLabel}
          </label>
          <select id="team-business" value={pack.id} onChange={(e) => setPackId((e.target as HTMLSelectElement).value)}>
            {packs.map((p) => (
              <option key={p.id} value={p.id} disabled={!p.ready}>
                {p.ready ? p.meta.name : `${p.meta.name} (${team.comingSoon})`}
              </option>
            ))}
          </select>
          <button type="button" class="sheet__print" onClick={() => window.print()}>
            {team.print}
          </button>
          <p class="sheet__hint">{team.printHint}</p>
        </div>

        <dl class="sheet__game">
          <div>
            <dt>{team.businessLabel}</dt>
            <dd class="sheet__business">{pack.meta.name}</dd>
          </div>
          <div>
            <dt>{team.codeLabel}</dt>
            <dd class="sheet__code">{seedToParam(seed)}</dd>
          </div>
          <div class="sheet__link">
            <dt>{team.linkLabel}</dt>
            <dd>
              <a href={link}>{link}</a>
            </dd>
          </div>
        </dl>
        <p class="sheet__hint">{team.linkHint}</p>

        <section class="sheet__section" aria-labelledby="team-run">
          <h2 id="team-run">{team.runHeading}</h2>
          <ol class="sheet__steps">
            {team.runSteps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </section>

        <section class="sheet__section" aria-labelledby="team-debrief">
          <h2 id="team-debrief">{team.debriefHeading}</h2>
          <ol class="sheet__questions">
            {team.questions.map((q) => (
              <li key={q}>
                <p class="sheet__question">{q}</p>
                <div class="sheet__lines" aria-hidden="true">
                  {Array.from({ length: ANSWER_LINES }, (_, i) => (
                    <span key={i} />
                  ))}
                </div>
              </li>
            ))}
          </ol>
        </section>

        <p class="sheet__deck no-print">
          <a href={deckHref(pack.id)}>{team.deckLink}</a>
        </p>
      </main>

      <footer class="sheet__footer no-print">
        <p>{team.footer}</p>
      </footer>
    </div>
  );
}
