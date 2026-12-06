import { describe, expect, it } from 'vitest';
import { deck } from '../copy/deck';
import { team } from '../copy/team';
import { allPacks } from '../index';
import { JARGON } from './jargon';

/** Every string in a copy object; functions are called with sample arguments. */
function strings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (typeof value === 'function') return strings((value as (...a: unknown[]) => unknown)(5, 'Bright Smile Family Dental', 4));
  if (Array.isArray(value)) return value.flatMap(strings);
  if (value && typeof value === 'object') return Object.values(value).flatMap(strings);
  return [];
}

describe('card deck copy (B44)', () => {
  it('has no jargon', () => {
    const all = strings(deck);
    expect(all.length).toBeGreaterThan(15);
    for (const s of all) expect(s, s).not.toMatch(JARGON);
    expect(team.deckLink).not.toMatch(JARGON);
  });

  it('has no jargon in any pack, for the how-to as the game reads it', () => {
    for (const p of allPacks) {
      const text = [
        deck.lead(p.findings.length, p.meta.name),
        ...deck.howSteps(p.config.capacityPerRound, p.config.rounds),
        deck.playLink(p.meta.name),
        p.meta.audit.badge,
      ];
      for (const s of text) expect(s, `${p.id}: ${s}`).not.toMatch(JARGON);
    }
  });
});
