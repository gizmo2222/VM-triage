import { describe, expect, it } from 'vitest';
import { allPacks } from '@content/index';
import { dental } from '@content/scenarios/dental';
import { INSURER_FAMILIES, insurerFamilyOf, insurerYear, questionnaireFindings } from '@content/insurer';
import { copy } from '@content/copy/smallbiz';
import { allFindings, commitScripted, createGame, nextRound } from '@engine/index';
import type { Game, Id, Scenario } from '@engine/types';
import { JARGON } from './jargon';

/** Play a whole year from a script of picks per quarter; quarters past the script fix nothing. */
function play(s: Scenario, seed: number, script: readonly (readonly Id[])[], deck?: readonly Id[]): Game {
  let g = createGame(s, seed, deck ? { deck } : {});
  for (;;) {
    g = commitScripted(g, s, script[g.state.round - 1] ?? []);
    if (g.state.phase === 'finished') return g;
    g = nextRound(g, s);
  }
}

const eventIds = (s: Scenario) => s.events.map((e) => e.id);
const hygienistFirst = ['new-hygienist', ...eventIds(dental).filter((id) => id !== 'new-hygienist')];
const hygienistLast = [...eventIds(dental).filter((id) => id !== 'new-hygienist'), 'new-hygienist'];

describe('insurer families (B26)', () => {
  it('puts every questionnaire finding in every pack in exactly one family, and few in the fallback', () => {
    for (const pack of allPacks) {
      const compliance = allFindings(pack).filter((f) => f.compliance);
      const fams = compliance.map(insurerFamilyOf);
      fams.forEach((fam) => expect(INSURER_FAMILIES).toContain(fam));
      // The fallback stays a fallback: most questions land in a named family.
      expect(fams.filter((f) => f === 'other').length).toBeLessThanOrEqual(Math.ceil(compliance.length / 4));
    }
  });

  it('a year with every event drawn counts each questionnaire finding once', () => {
    for (const pack of allPacks) {
      const all = allFindings(pack).filter((f) => f.compliance);
      const fakeYear = { state: { history: pack.events.map((e, i) => ({ round: i + 1, eventId: e.id })), fixed: [] } } as unknown as Game;
      const rows = insurerYear(pack, fakeYear);
      expect(rows.reduce((n, r) => n + r.total, 0)).toBe(all.length);
      expect(new Set(rows.map((r) => r.family)).size).toBe(rows.length);
    }
  });

  it('sorts by the first matching tag family', () => {
    const byId = new Map(allFindings(dental).map((f) => [f.id, f]));
    expect(insurerFamilyOf(byId.get('email-mfa')!)).toBe('mfa');
    expect(insurerFamilyOf(byId.get('backup-always-connected')!)).toBe('backup');
    expect(insurerFamilyOf(byId.get('remote-rdp')!)).toBe('remote');
    expect(insurerFamilyOf(byId.get('pms-eol-os')!)).toBe('updates');
    expect(insurerFamilyOf(byId.get('pms-default-password')!)).toBe('passwords');
    expect(insurerFamilyOf(byId.get('pms-everyone-admin')!)).toBe('access');
    expect(insurerFamilyOf(byId.get('frontdesk-no-lock')!)).toBe('other');
  });
});

describe('insurerYear (B26)', () => {
  // Quarter one: 2 + 1 + 2 = 5 points, fixed before any dice roll.
  const script = [['email-mfa', 'backup-always-connected', 'remote-rdp']];

  it('counts the scripted fixes per family: all, some, none', () => {
    const g = play(dental, 11, script, hygienistLast);
    const rows = new Map(insurerYear(dental, g).map((r) => [r.family, r]));
    expect(rows.get('mfa')).toEqual({ family: 'mfa', total: 1, fixed: 1, status: 'all' });
    expect(rows.get('remote')).toEqual({ family: 'remote', total: 1, fixed: 1, status: 'all' });
    expect(rows.get('backup')).toEqual({ family: 'backup', total: 2, fixed: 1, status: 'some' });
    expect(rows.get('updates')).toMatchObject({ fixed: 0, status: 'none' });
    expect(rows.has('encryption')).toBe(false);
  });

  it('a year of no fixes is none everywhere', () => {
    const rows = insurerYear(dental, play(dental, 11, []));
    expect(rows.every((r) => r.fixed === 0 && r.status === 'none')).toBe(true);
  });

  it('counts event-added questionnaire findings only when the year drew that event', () => {
    const without = play(dental, 5, [], hygienistLast);
    const withIt = play(dental, 5, [], hygienistFirst);
    expect(questionnaireFindings(dental, without).some((f) => f.id === 'laptop-auto-login')).toBe(false);
    expect(questionnaireFindings(dental, withIt).some((f) => f.id === 'laptop-auto-login')).toBe(true);
    const pw = (g: Game) => insurerYear(dental, g).find((r) => r.family === 'passwords')!.total;
    expect(pw(withIt)).toBe(pw(without) + 1);
  });

  it('follows the order of INSURER_FAMILIES', () => {
    const rows = insurerYear(dental, play(dental, 3, script));
    const idx = rows.map((r) => INSURER_FAMILIES.indexOf(r.family));
    expect(idx).toEqual([...idx].sort((a, b) => a - b));
  });
});

describe('copy.report.insurer (B26)', () => {
  const c = copy.report.insurer;

  it('labels every family in plain words', () => {
    for (const id of INSURER_FAMILIES) {
      expect(c.families[id].length).toBeGreaterThan(0);
      expect(c.families[id]).not.toMatch(JARGON);
    }
  });

  it('says the status in words', () => {
    expect(c.status(1, 1)).toBe('Fixed');
    expect(c.status(3, 3)).toBe('Fixed all 3');
    expect(c.status(0, 1)).toBe('Not fixed');
    expect(c.status(0, 4)).toBe('Fixed none of 4');
    expect(c.status(2, 5)).toBe('Fixed 2 of 5');
  });

  it('summarises the year', () => {
    expect(c.summary(0, 0)).toMatch(/^Nothing/);
    expect(c.summary(4, 4)).toMatch(/You fixed all of them\.$/);
    expect(c.summary(0, 4)).toMatch(/You fixed none of them\.$/);
    expect(c.summary(2, 9)).toMatch(/about 9 .* You fixed 2\.$/);
  });

  it('never claims an insurer accepts anything, and says every insurer asks its own', () => {
    const all = [c.heading, c.toggle, c.finePrint, c.summary(3, 3), ...Object.values(c.families)].join(' ');
    expect(all).not.toMatch(JARGON);
    expect(all).not.toMatch(/\b(accepted|approved|discount|premium|qualif|eligible|guarantee|cheaper)/i);
    expect(c.finePrint).toMatch(/Every insurer asks its own/);
    expect(c.finePrint).toMatch(/cannot say whether any insurer would accept/);
  });
});
