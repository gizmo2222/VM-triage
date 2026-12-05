import type { Asset, Finding, Id } from '@engine/types';
import { copy } from '@content/copy/smallbiz';
import { findingTitle } from './FindingCard';

interface Props {
  /** Radio group name; unique per page. */
  name: string;
  findings: readonly Finding[];
  assets: readonly Asset[];
  value: Id | undefined;
  onChange: (id: Id) => void;
  /** Optional plain line under each option, keyed by finding id (the report's "what happened"). */
  notes?: ReadonlyMap<Id, string>;
  /** Once the answer is locked: the choice stays shown but can no longer change. */
  disabled?: boolean;
}

/**
 * B40: the four-way "Which fix matters most?" choice. A native radio group, so
 * arrow keys move between options and the chosen one is announced; the
 * selected state shows as a filled dot and a border, never colour alone.
 */
export function GuessPicker({ name, findings, assets, value, onChange, notes, disabled }: Props) {
  const roomOf = new Map(assets.map((a) => [a.id, a.name]));
  return (
    <fieldset class="guess-pick" disabled={disabled}>
      <legend class="visually-hidden">{copy.guess.legend}</legend>
      <ul class="guess-pick__list">
        {findings.map((f) => {
          const id = `${name}-${f.id}`;
          const note = notes?.get(f.id);
          return (
            <li key={f.id} class={`guess-pick__item${value === f.id ? ' guess-pick__item--on' : ''}`}>
              <input
                type="radio"
                class="guess-pick__radio"
                id={id}
                name={name}
                value={f.id}
                checked={value === f.id}
                onChange={() => onChange(f.id)}
              />
              <label for={id} class="guess-pick__label">
                <span class="guess-pick__title">{findingTitle(f)}</span>
                <span class="guess-pick__meta">{copy.guess.meta(roomOf.get(f.assetId) ?? '', f.fixCost)}</span>
                {note && <span class="guess-pick__note">{note}</span>}
              </label>
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}
