import { describe, expect, it } from 'vitest';
import { team } from '../copy/team';
import { JARGON } from './jargon';

/** Every string in a copy object, however deep. */
function strings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  if (value && typeof value === 'object') return Object.values(value).flatMap(strings);
  return [];
}

describe('team host sheet copy (B27)', () => {
  it('has no jargon', () => {
    const all = strings(team);
    expect(all.length).toBeGreaterThan(10);
    for (const s of all) expect(s, s).not.toMatch(JARGON);
  });

  it('asks exactly three debrief questions', () => {
    expect(team.questions).toHaveLength(3);
    for (const q of team.questions) expect(q.endsWith('?'), q).toBe(true);
  });
});
