import { useState } from 'preact/hooks';
import type { ScenarioPack } from '@content/types';
import { copy } from '@content/copy/smallbiz';
import { parseSeedParam, seedToParam, weeklySeed } from '@skins/shared/seed';
import { dollars } from '@skins/shared/format';
import { Icon } from '../components/Icon';
import { DiceExplainer } from '../components/DiceExplainer';

interface Props {
  packs: ScenarioPack[];
  packId: string;
  seed: number;
  unknownPack?: boolean;
  /** Opened from a shared link with a code: invite the player to beat it. */
  challenge?: boolean;
  /** The sender's claimed loss, shown only as their word. */
  claim?: number;
  /** B21: years finished on this device. */
  played?: number;
  onStart: (packId: string, seed: number) => void;
}

/** B27: the team host sheet for a business, under the deploy base. */
export function teamSheetHref(packId: string): string {
  return `${import.meta.env.BASE_URL}team/?b=${encodeURIComponent(packId)}`;
}

const KIND_ICON: Record<string, string> = { dental: 'tooth', manufacturer: 'gear', ecommerce: 'cart' };

export function Intro({ packs, packId, seed, unknownPack, challenge, claim, played = 0, onStart }: Props) {
  const [chosen, setChosen] = useState(packId);
  const [picked, setPicked] = useState(false);
  const [seedText, setSeedText] = useState(seedToParam(seed));
  const pack = packs.find((p) => p.id === chosen) ?? packs[0]!;
  const resolveSeed = (): number => parseSeedParam(seedText) ?? seed;
  // The challenge holds only while the player keeps the link's business and code.
  const challenged = !!challenge && chosen === packId && resolveSeed() === seed;

  return (
    <div class="intro">
      {unknownPack && !picked && (
        <p class="small muted" role="status">
          {copy.intro.unknownPack(packs.find((p) => p.id === packId)?.meta.name ?? packs[0]!.meta.name)}
        </p>
      )}
      <p class="eyebrow" id="pick-label" data-focus-start tabIndex={-1}>
        {copy.intro.pick}
      </p>
      <ul class="pickers" aria-labelledby="pick-label">
        {packs.map((p) => (
          <li key={p.id}>
            <button type="button" class="picker" aria-pressed={p.id === chosen} disabled={!p.ready} onClick={() => {
                setChosen(p.id);
                setPicked(true);
              }}>
              <span class="picker__icon">
                <Icon name={KIND_ICON[p.id]} size="1.9rem" />
              </span>
              <span class="picker__name">{p.meta.name}</span>
              <span class="picker__kind">{p.ready ? p.meta.kind : copy.intro.comingSoon}</span>
            </button>
          </li>
        ))}
      </ul>

      <section class="premise">
        {challenged && (
          <div class="challenge" role="status">
            <p class="challenge__lead">{copy.intro.challenge}</p>
            {claim !== undefined && <p class="small">{copy.intro.friendSays(dollars(claim))}</p>}
          </div>
        )}
        <span class="kicker">{pack.meta.kind}</span>
        <h1 tabIndex={-1}>{pack.meta.name}</h1>
        {/* Only the text that changes with the business is live; the picker button already says its name. */}
        <div aria-live="polite">
          <p class="premise__tagline">{pack.meta.tagline}</p>
          <p>{copy.intro.premise(pack.meta.itPersonName, pack.findings.length)}</p>
        </div>
        <button type="button" class="btn btn--brass btn--big btn--block" onClick={() => onStart(pack.id, resolveSeed())}>
          {copy.intro.start}
        </button>
        <button type="button" class="btn btn--block intro__weekly" aria-describedby="weekly-hint" onClick={() => onStart(pack.id, weeklySeed())}>
          {copy.intro.weekly}
        </button>
        <p class="small muted intro__weekly-hint" id="weekly-hint">
          {copy.intro.weeklyHint}
        </p>
      </section>

      <details class="fold">
        <summary>{copy.intro.howHeading}</summary>
        <ol class="how">
          {copy.intro.howItWorks.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ol>
      </details>

      <DiceExplainer />

      <details class="fold">
        <summary>{copy.intro.storyHeading}</summary>
        {pack.meta.intro.map((para) => (
          <p key={para}>{para}</p>
        ))}
        <p class="voice">
          <span class="voice__who">{pack.meta.itPersonName}</span> “{pack.meta.voice.handover}”
        </p>
      </details>

      <details class="fold">
        <summary>{copy.intro.seedHeading}</summary>
        <p class="small muted">{copy.intro.seedHint}</p>
        <div class="seed-row">
          <input
            id="seed"
            type="text"
            inputMode="text"
            autoComplete="off"
            aria-label={copy.intro.seedHeading}
            value={seedText}
            onInput={(e) => setSeedText((e.target as HTMLInputElement).value)}
          />
        </div>
      </details>
      <p class="small intro__team">
        <a href={teamSheetHref(pack.id)}>{copy.intro.teamLink}</a>
      </p>
      {played > 0 && <p class="small muted intro__played">{copy.intro.playedHere(played)}</p>}
    </div>
  );
}
