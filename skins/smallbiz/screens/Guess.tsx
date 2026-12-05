import { useState } from 'preact/hooks';
import type { Game, Id } from '@engine/types';
import { copy } from '@content/copy/smallbiz';
import { GuessPicker } from '../components/GuessPicker';

interface Props {
  game: Game;
  /** The four candidates from engine `guessCandidates`, in order. */
  candidates: readonly Id[];
  onLock: (id: Id) => void;
  onSkip: () => void;
}

/** B40: before quarter 1, "Which fix matters most?". Kept in memory only; Skip goes straight to the round. */
export function Guess({ game, candidates, onLock, onSkip }: Props) {
  const [picked, setPicked] = useState<Id | undefined>(undefined);
  const byId = new Map(game.state.backlog.map((f) => [f.id, f]));
  const findings = candidates.map((id) => byId.get(id)).filter((f) => f !== undefined);

  return (
    <section class="guess card" aria-labelledby="guess-title">
      <h1 id="guess-title" tabIndex={-1}>
        {copy.guess.heading}
      </h1>
      <p class="guess__lead">{copy.guess.lead}</p>
      <GuessPicker name="guess-before" findings={findings} assets={game.state.assets} value={picked} onChange={setPicked} />
      <div class="guess__actions">
        <button
          type="button"
          class="btn btn--brass btn--big btn--block"
          disabled={picked === undefined}
          onClick={() => picked !== undefined && onLock(picked)}
        >
          {copy.guess.lock}
        </button>
        <button type="button" class="guess__skip" onClick={onSkip}>
          {copy.guess.skip}
        </button>
      </div>
    </section>
  );
}
