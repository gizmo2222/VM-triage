import { describe, expect, it } from 'vitest';
import { allPacks, getPack } from '@content/index';
import { dental } from '@content/scenarios/dental';
import { ecommerce } from '@content/scenarios/ecommerce';
import type { StrategyId } from '@engine/types';
import { STRATEGY_IDS } from '@engine/types';
import { applyHeadlines } from '@content/types';
import type { ScenarioPack } from '@content/types';
import { defaultProPackId, getProPack, proPacks, toPro, PRO_CONFIG } from '@content/pro';
import {
  copy,
  styleFor,
  ordinal,
  SMALLBIZ_STRATEGY_IDS,
  sortChipsFor,
  strategyNamesFor,
  capitalise,
  breakInReasons,
  breakInWhy,
  flaggedByEvents,
  LIKELY_DOOR,
  oneIn,
  timesAs,
} from '@content/copy/smallbiz';
import { TUNING } from '@engine/tuning';
import type { ActiveModifier, Asset, Finding } from '@engine/types';
import { allFindings } from '@engine/index';
import { pro, METHODS, methodById, gradeForRatio, FORMULA, TRUTH_MISS } from '@content/copy/pro';
import { JARGON } from './jargon';

/** True when a generated string leaks a placeholder. */
function bad(s: string): boolean {
  return /undefined|NaN|\[object|null/.test(s);
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

describe('sortChipsFor', () => {
  it.each(allPacks.map((p) => [p.id, p] as const))('pack %s: five chips, no blended, capitalised people', (_id, pack) => {
    const chips = sortChipsFor(pack.meta);
    expect(chips.map((c) => c.id)).toEqual(['severityFirst', 'cheapestFirst', 'threatFirst', 'assetFirst', 'complianceFirst']);
    expect(chips.map((c) => c.id)).not.toContain('blended');
    expect(chips.find((c) => c.id === 'assetFirst')!.label).toBe(`${cap(pack.meta.people)} data`);
    expect(chips.find((c) => c.id === 'complianceFirst')!.hint).toBe(pack.meta.audit.instinct);
    for (const c of chips) {
      expect(c.label).toBeTruthy();
      expect(c.hint).toBeTruthy();
      expect(bad(c.label + c.hint)).toBe(false);
    }
    expect(new Set(chips.map((c) => c.label)).size).toBe(chips.length);
  });
});

describe('strategyNamesFor', () => {
  it.each(allPacks.map((p) => [p.id, p] as const))('pack %s: names every engine strategy', (_id, pack) => {
    const names = strategyNamesFor(pack.meta);
    expect(Object.keys(names).sort()).toEqual([...STRATEGY_IDS].sort());
    for (const id of STRATEGY_IDS) {
      expect(names[id], id).toBeTruthy();
      expect(bad(names[id])).toBe(false);
    }
    expect(names.assetFirst).toBe(`${cap(pack.meta.people)} data first`);
  });

  it('chip labels and report names agree on the shared orders', () => {
    const names = strategyNamesFor(dental.meta);
    for (const chip of sortChipsFor(dental.meta)) {
      if (chip.id === 'complianceFirst') continue;
      expect(names[chip.id].toLowerCase().startsWith(chip.label.toLowerCase())).toBe(true);
    }
  });

  it('small-business report orders are all named and include blended', () => {
    const names = strategyNamesFor(dental.meta);
    for (const id of SMALLBIZ_STRATEGY_IDS) expect(names[id as StrategyId]).toBeTruthy();
    expect(SMALLBIZ_STRATEGY_IDS).toContain('blended');
  });

  it('capitalises the first letter and survives an empty noun', () => {
    const meta = { ...dental.meta, people: 'guest' };
    expect(strategyNamesFor(meta).assetFirst).toBe('Guest data first');
    expect(sortChipsFor(meta)[3]!.label).toBe('Guest data');
    expect(() => strategyNamesFor({ ...dental.meta, people: '' })).not.toThrow();
    expect(capitalise('patient data first')).toBe('Patient data first');
    expect(capitalise('')).toBe('');
  });
});

describe('gradeForRatio', () => {
  it.each([
    [0.5, 'A'],
    [1, 'A'],
    [1.05, 'A'],
    [1.0501, 'B'],
    [1.15, 'B'],
    [1.1501, 'C'],
    [1.3, 'C'],
    [1.3001, 'D'],
    [1.5, 'D'],
    [1.5001, 'F'],
    [10, 'F'],
    [Number.POSITIVE_INFINITY, 'F'],
  ])('ratio %s grades %s', (ratio, grade) => {
    expect(gradeForRatio(ratio)).toBe(grade);
  });

  it('lives with the pro copy only (B30)', async () => {
    const smallbiz: Record<string, unknown> = await import('@content/copy/smallbiz');
    expect(smallbiz.gradeForRatio).toBeUndefined();
  });
});

describe('ordinal', () => {
  it.each([
    [1, '1st'], [2, '2nd'], [3, '3rd'], [4, '4th'], [10, '10th'],
    [11, '11th'], [12, '12th'], [13, '13th'], [21, '21st'], [22, '22nd'],
    [23, '23rd'], [101, '101st'], [111, '111th'], [112, '112th'], [113, '113th'],
  ])('%s is %s', (n, s) => {
    expect(ordinal(n)).toBe(s);
  });
});


describe('smallbiz copy builders', () => {
  const r = copy.round;

  it('singular and plural problem counts', () => {
    expect(r.tileOpen(0)).toBe('0 problems');
    expect(r.tileOpen(1)).toBe('1 problem');
    expect(r.tileOpen(2)).toBe('2 problems');
    expect(r.panelTitle('Front desk', 1)).toBe('Front desk · 1 problem');
    expect(r.panelTitle('Front desk', 3)).toBe('Front desk · 3 problems');
    expect(r.panelTitle('Front desk', 0)).toBe('Front desk · 0 problems');
  });

  it('hit and picked counts', () => {
    expect(r.tileHit(1)).toBe('hit once');
    expect(r.tileHit(2)).toBe('hit 2 times');
    expect(r.tilePicked(3)).toBe('3 picked');
  });

  it('point costs', () => {
    expect(r.cost(1)).toBe('1 pt');
    expect(r.cost(2)).toBe('2 pts');
    expect(r.cost(4)).toBe('4 pts');
  });

  it('picks heading and commit button', () => {
    expect(r.picksHeading(1)).toBe('Your pick');
    expect(r.picksHeading(2)).toBe('Your picks (2)');
    expect(r.commit(0)).toBe('Skip quarter');
    expect(r.commit(1)).toBe('Fix 1');
    expect(r.commit(3)).toBe('Fix 3');
  });

  it('commit hint', () => {
    expect(r.commitHint(0)).toBe('All points spent');
    expect(r.commitHint(1)).toBe('1 point unspent');
    expect(r.commitHint(4)).toBe('4 points unspent');
  });

  it('titles and counters', () => {
    expect(r.title(2, 4, 'Quarter')).toBe('Quarter 2 of 4');
    expect(r.points(3, 5)).toBe('3 of 5 left');
    expect(r.cleanupTag(2)).toBe('−2 cleanup');
    expect(copy.intro.premise('Sam', 30)).toBe('Sam just handed you 30 problems. You have five fix points a quarter.');
  });

  it('reveal lines: audit, emergency, letters, months', () => {
    const v = copy.reveal;
    expect(v.auditFailed(1, 'the form')).toBe('You failed the form: 1 open item they asked about.');
    expect(v.auditFailed(0, 'the form')).toContain('0 open items');
    expect(v.auditFailed(3, 'the form')).toContain('3 open items');
    expect(v.emergencyNext(2)).toContain('eat 2 of next quarter');
    expect(v.letters('1,200', 'patient')).toBe('1,200 patient letters');
    expect(v.closedFor('3 days')).toBe('Closed 3 days');
    expect(v.auditCost('$5,000', 'premium increase')).toBe('$5,000 premium increase');
    expect(v.kicker('Quarter', 3)).toBe('Quarter 3');
    expect(v.months).toHaveLength(4);
    for (const q of v.months) expect(q).toHaveLength(3);
    expect(new Set(v.months.flat()).size).toBe(12);
  });

  it('report lines', () => {
    const p = copy.report;
    expect(p.outcomeBest('$10')).toContain('lost $10');
    expect(p.outcomeBest('$10')).toContain('No other order did better');
    expect(p.outcomeTie('$10', 'Cheapest first')).toBe('You lost $10, tied with Cheapest first for the least.');
    expect(p.outcomeBehind('$10', 'Blended', '$4')).toBe('You lost $10. Blended would have lost $4.');
    expect(p.rankLabel(1, 7)).toBe('1st of 7');
    expect(p.rankLabel(12, 12)).toBe('12th of 12');
    expect(p.sameAs('Scariest first')).toBe('same as Scariest first');
    expect(p.beatLine(4, 6, 0)).toBe('You beat 4 of the 6 orders this year.');
    expect(p.beatLine(6, 6, 0)).toBe('You beat all 6 orders this year.');
    expect(p.beatLine(0, 6, 0)).toBe('You beat none of the 6 orders this year.');
    expect(p.beatLine(3, 6, 2)).toBe('You beat 3 of the 6 orders this year and tied 2.');
    expect(p.coverageLine(20, 4, 3)).toBe(
      '4 of your 20 fixes closed a door criminals would have used. You stopped 4 of the 7 break-ins headed your way.',
    );
    expect(p.coverageLine(0, 0, 0)).toBe('You fixed nothing this year. No break-ins were headed your way.');
    expect(p.coverageLine(0, 0, 1)).toBe('You fixed nothing this year. The one break-in headed your way got in.');
    expect(p.coverageLine(0, 0, 5)).toBe('You fixed nothing this year. You stopped none of the 5 break-ins headed your way.');
    expect(p.coverageLine(1, 1, 0)).toBe(
      'Your one fix closed a door criminals would have used. You stopped the one break-in headed your way.',
    );
    expect(p.coverageLine(1, 0, 2)).toContain('Your one fix closed a door nobody tried this year.');
    expect(p.coverageLine(6, 0, 2)).toContain('None of your 6 fixes');
    expect(p.coverageLine(3, 3, 0)).toBe(
      'All 3 of your fixes closed a door criminals would have used. You stopped all 3 break-ins headed your way.',
    );
    expect(p.luckLead(200, '$7')).toContain('again 200 times');
    expect(p.luckLucky(90)).toContain('better than 90 in 100');
    expect(p.luckRough(90)).toContain('worse than 90 in 100');
    expect(p.luckMiddle(50)).toContain('better than 50 in 100');
    expect(p.quarterShort(3)).toBe('Q3');
    expect(p.fixesToggle('Blended')).toBe('Show what Blended fixed');
    expect(p.luckAlt(100, '$1', '$9', '$5', '$6')).toBe(
      '100 replays of this year, from $1 at the luckiest to $9 at the unluckiest. A typical one loses $5. Yours lost $6.',
    );
    expect(p.imageAlt('Bright Smile', '2nd of 7', 'The Lookout')).toContain('Bright Smile: 2nd of 7, played like The Lookout');
    const lr = p.longRun(200, 'A', '$1', 'B', '$2', 'C', '$3');
    expect(lr).toContain('Across 200 years');
    expect(lr.indexOf('$1')).toBeLessThan(lr.indexOf('$2'));
    expect(lr.indexOf('$2')).toBeLessThan(lr.indexOf('$3'));
  });

  it('no generated or static string leaks undefined or NaN, or jargon', () => {
    const out: string[] = [];
    for (const n of [0, 1, 2, 5]) {
      out.push(
        r.tileOpen(n), r.tilePicked(n), r.tileHit(n), r.panelTitle('Room', n), r.cost(n), r.picksHeading(n),
        r.commit(n), r.commitHint(n), r.cleanupTag(n), copy.reveal.auditFailed(n, 'x'), copy.reveal.emergencyNext(n),
        copy.report.rankLabel(n || 1, 7), copy.report.luckLucky(n), copy.report.luckRough(n), copy.report.luckMiddle(n),
        copy.report.quarterShort(n), copy.report.beatLine(n, 6, 0), copy.report.beatLine(n, 6, 1),
      );
      for (const used of [0, 1, 2]) for (const missed of [0, 1, 2]) out.push(copy.report.coverageLine(Math.max(n, used), used, missed));
    }
    out.push(
      copy.siteTitle, copy.siteSubtitle, ...copy.intro.howItWorks, copy.report.lesson, copy.report.lessonDetail,
      ...copy.reveal.months.flat(),
    );
    for (const s of out) {
      expect(bad(s), s).toBe(false);
      expect(s, s).not.toMatch(JARGON);
    }
  });
});

describe('every pack feeds the copy builders cleanly', () => {
  it.each(allPacks.map((p) => [p.id, p] as const))('pack %s', (_id, pack) => {
    const m = pack.meta;
    const strings = [
      ...sortChipsFor(m).flatMap((c) => [c.label, c.hint]),
      ...Object.values(strategyNamesFor(m)),
      copy.intro.premise(m.itPersonName, 30),
      copy.reveal.letters('10', m.people),
      copy.reveal.auditFailed(2, m.audit.name),
      copy.reveal.auditCost('$1,000', m.audit.penalty),
      copy.report.imageAlt(m.name, copy.report.rankLabel(1, 7), styleFor('blended').title),
    ];
    for (const s of strings) expect(bad(s), s).toBe(false);
    expect(copy.reveal.auditFailed(1, m.audit.name)).toContain(m.audit.name);
    expect(copy.reveal.letters('10', m.people)).toContain(m.people);
  });
});

describe('pro copy', () => {
  it('seed lines: daily and custom', () => {
    expect(pro.intro.seedDaily('abc')).toBe('Daily seed abc · resets at midnight UTC');
    expect(pro.intro.seedCustom('abc')).toBe('Seed abc');
    expect(pro.report.seedLine('x1', true)).toBe('Daily seed x1');
    expect(pro.report.seedLine('x1', false)).toBe('Seed x1');
  });

  it('sprint, commit and result builders', () => {
    expect(pro.round.sprint(3, 8)).toBe('Sprint 3 of 8');
    expect(pro.round.commit(0)).toBe('Skip sprint');
    expect(pro.round.commit(2)).toBe('Commit 2');
    expect(pro.round.capacity(1, 5)).toBe('1/5 pts');
    expect(pro.round.picked(3, 5)).toBe('3 of 5 points');
    expect(pro.round.debt(2)).toBe('−2 burn');
    expect(pro.round.boostTag(2.5)).toBe('×2.5 this sprint');
    expect(pro.result.heading(4)).toBe('Sprint 4 resolved');
    expect(pro.result.exploited(2)).toBe('2 exploited');
    expect(pro.result.burnNext(2)).toContain('2 points');
    expect(pro.report.outcomeFixed(3)).toBe('fixed S3');
    expect(pro.report.outcomeExploited(3)).toBe('exploited S3');
    expect(pro.report.longRunHeading(200)).toBe('Long run, 200 years');
  });

  it('replayBody: zero or negative percent says as good as any method, positive names the best', () => {
    const none = pro.report.replayBody(200, '$5', '$5', 0, 'Blended');
    expect(none).toContain('As good as any method.');
    expect(none).not.toContain('above');
    expect(pro.report.replayBody(200, '$5', '$5', -3, 'Blended')).toContain('As good as any method.');
    const some = pro.report.replayBody(200, '$6', '$5', 20, 'Blended');
    expect(some).toContain('20% above Blended at $5');
    expect(some).not.toContain('As good as any method');
    expect(some).toContain('average $6');
  });

  it('truthSummary: nothing exploited omits the under-0.5 clause', () => {
    const zero = pro.report.truthSummary(4, 30, 0, 0);
    expect(zero).toContain('4 of 30 findings');
    expect(zero).toContain('Nothing was exploited this year.');
    expect(zero).not.toContain('showed EPSS');
    const some = pro.report.truthSummary(4, 30, 2, 5);
    expect(some).toContain('2 of the 5 exploited showed EPSS under 0.5.');
    expect(some).not.toContain('Nothing was exploited');
  });

  it('reads the miss threshold and the noise band from one place (B31)', () => {
    expect(pro.report.truthSummary(4, 30, 0, 0)).toContain(`more than ${TRUTH_MISS} on`);
    expect(FORMULA.note).toContain(`±${TUNING.likelihoodNoise} of it`);
    expect(FORMULA.note).toContain('±0.3');
  });

  it('no builder leaks undefined or NaN', () => {
    const out = [
      pro.report.replayBody(200, '$1', '$1', 0, 'X'), pro.report.replayBody(200, '$1', '$1', 5, 'X'),
      pro.report.truthSummary(0, 30, 0, 0), pro.report.truthSummary(1, 30, 1, 1),
      pro.intro.seedDaily('s'), pro.intro.seedCustom('s'), ...pro.intro.rules,
    ];
    for (const s of out) expect(bad(s), s).toBe(false);
  });

  it('METHODS cover every engine strategy once, five primary, and methodById indexes them', () => {
    expect(METHODS.map((m) => m.id).sort()).toEqual([...STRATEGY_IDS].sort());
    expect(METHODS.filter((m) => m.primary)).toHaveLength(5);
    for (const m of METHODS) expect(methodById[m.id]).toBe(m);
  });
});

describe('content/pro', () => {
  it('toPro overlays the pro config without touching the source pack', () => {
    const before = JSON.stringify(dental.config);
    const p = toPro(dental);
    expect(p.id).toBe(`${dental.id}-pro`);
    expect(p.config).toMatchObject(PRO_CONFIG);
    // B31: the pro skin's copy owns the word Sprint; meta passes through unchanged.
    expect(p.meta).toBe(dental.meta);
    expect(JSON.stringify(dental.config)).toBe(before);
    expect(p.findings).toBe(dental.findings);
  });

  it('proPacks has one pro pack per ready pack', () => {
    expect(proPacks.map((p) => p.id)).toEqual(allPacks.filter((p) => p.ready).map((p) => `${p.id}-pro`));
  });

  it('getProPack resolves base ids and returns undefined for empty, missing or unknown ids', () => {
    expect(getProPack(undefined)).toBeUndefined();
    expect(getProPack('')).toBeUndefined();
    expect(getProPack('nope')).toBeUndefined();
    expect(getProPack(`${dental.id}-pro`)).toBeUndefined();
    for (const p of allPacks.filter((x) => x.ready)) expect(getProPack(p.id)?.id).toBe(`${p.id}-pro`);
  });

  it('defaultProPackId is a base id that resolves', () => {
    expect(defaultProPackId.endsWith('-pro')).toBe(false);
    expect(getProPack(defaultProPackId)).toBeDefined();
    expect(getPack(defaultProPackId)).toBeDefined();
    expect(`${defaultProPackId}-pro`).toBe(proPacks[0]!.id);
  });
});

describe('applyHeadlines', () => {
  const pack: ScenarioPack = ecommerce;
  const addAssetEvents = pack.events.filter((e) => e.effects.some((x) => x.kind === 'addAsset'));

  it('overrides by id and keeps the existing headline when the id is absent', () => {
    const first = pack.findings[0]!;
    const second = pack.findings[1]!;
    const out = applyHeadlines(pack, { [first.id]: 'Brand new headline' });
    expect(out.findings[0]!.headline).toBe('Brand new headline');
    expect(out.findings[1]!.headline).toBe(second.headline);
    expect(out.findings).toHaveLength(pack.findings.length);
  });

  it('with an empty map every headline is unchanged', () => {
    const out = applyHeadlines(pack, {});
    expect(out.findings.map((f) => f.headline)).toEqual(pack.findings.map((f) => f.headline));
  });

  it('reaches findings added by events and leaves other effects alone', () => {
    expect(addAssetEvents.length).toBeGreaterThan(0);
    const ev = addAssetEvents[0]!;
    const eff = ev.effects.find((x) => x.kind === 'addAsset')!;
    if (eff.kind !== 'addAsset') throw new Error('unreachable');
    const target = eff.findings[0]!;
    const out = applyHeadlines(pack, { [target.id]: 'Event headline' });
    const outEv = out.events.find((e) => e.id === ev.id)!;
    const outEff = outEv.effects.find((x) => x.kind === 'addAsset')!;
    if (outEff.kind !== 'addAsset') throw new Error('unreachable');
    expect(outEff.findings[0]!.headline).toBe('Event headline');
    expect(outEff.asset).toEqual(eff.asset);
    const other = pack.events.find((e) => e.effects.some((x) => x.kind !== 'addAsset'))!;
    const outOther = out.events.find((e) => e.id === other.id)!;
    expect(outOther.effects.filter((x) => x.kind !== 'addAsset')).toEqual(other.effects.filter((x) => x.kind !== 'addAsset'));
  });

  it('does not mutate the input pack', () => {
    const snapshot = JSON.stringify(pack);
    applyHeadlines(pack, { [pack.findings[0]!.id]: 'x' });
    expect(JSON.stringify(pack)).toBe(snapshot);
  });

  it('every shipped pack has a headline on every finding including event findings', () => {
    for (const p of allPacks) {
      for (const f of p.findings) expect(f.headline, `${p.id}/${f.id}`).toBeTruthy();
      for (const e of p.events) {
        for (const x of e.effects) {
          if (x.kind === 'addAsset') for (const f of x.findings) expect(f.headline, `${p.id}/${f.id}`).toBeTruthy();
        }
      }
    }
  });
});

describe('smallbiz result line (B1)', () => {
  it('labels each quarter in words, not symbols alone', () => {
    expect(copy.report.resultQuarter(1, 0)).toBe('Q1 safe');
    expect(copy.report.resultQuarter(2, 1)).toBe('Q2 1 break-in');
    expect(copy.report.resultQuarter(3, 4)).toBe('Q3 4 break-ins');
  });
  it('builds one spoiler-free line with the seed link last', () => {
    const line = copy.report.resultLine('Bright Dental', '$12,000', '2nd of 7', 'The Lookout', ['Q1 safe', 'Q2 1 break-in'], 'https://x/?b=dental&s=7');
    expect(line).toBe('What First, Bright Dental: I lost $12,000 this year (2nd of 7, The Lookout). Q1 safe · Q2 1 break-in. Same dice for you: https://x/?b=dental&s=7');
    expect(line).not.toMatch(JARGON);
  });
});

describe('smallbiz player style (B5)', () => {
  it('has one distinct, short, jargon-free title and line for every order the report compares', () => {
    const titles = SMALLBIZ_STRATEGY_IDS.map((id) => styleFor(id).title);
    expect(new Set(titles).size).toBe(SMALLBIZ_STRATEGY_IDS.length);
    for (const id of SMALLBIZ_STRATEGY_IDS) {
      const s = styleFor(id);
      expect(s).toBe(copy.report.style[id as keyof typeof copy.report.style]);
      expect(s.title).toMatch(/^The [A-Z]/);
      expect(s.title.length).toBeLessThanOrEqual(20);
      expect(s.line.length).toBeLessThanOrEqual(80);
      expect(`${s.title} ${s.line}`).not.toMatch(JARGON);
      expect(`${s.title} ${s.line}`).not.toMatch(/\b(patch(es)?|vulnerabilit(y|ies))\b/i);
    }
    expect(copy.report.styleKicker).toBeTruthy();
  });
  it('falls back to the blended style for orders the report does not show', () => {
    expect(styleFor('ssvc')).toBe(copy.report.style.blended);
    expect(styleFor('likelihoodFirst')).toBe(copy.report.style.blended);
  });
});

describe('smallbiz break-in why line (B24)', () => {
  const room = (internetExposed: boolean): Asset => ({ id: 'a', name: 'Front desk', criticality: 3, internetExposed, sensitivity: 'none', records: 0 });
  const door = (o: Partial<Finding> = {}): Finding => ({
    id: 'x', plainTitle: 'A door', techTitle: 't', severity: 5, likelihood: 0.1, knownExploited: false,
    assetId: 'a', fixCost: 1, compliance: false, tags: ['email'], ...o,
  });
  const boost = (tag: string, multiplier = 4): ActiveModifier => ({ effect: { kind: 'likelihoodBoost', tag, multiplier }, expiresAfterRound: 2 });
  const w = copy.reveal.why;

  it('names each reason on its own', () => {
    expect(breakInReasons(door(), room(true), [])).toEqual(['exposed']);
    expect(breakInReasons(door(), room(false), [boost('email')])).toEqual(['warned']);
    expect(breakInReasons(door({ knownExploited: true }), room(false), [])).toEqual(['used']);
    expect(breakInReasons(door({ likelihood: LIKELY_DOOR }), room(false), [])).toEqual(['likely']);
    expect(breakInWhy(door(), room(true), [])).toBe(`Why: ${w.exposed}.`);
    expect(breakInWhy(door({ knownExploited: true }), room(false), [])).toBe('Why: criminals already use it.');
  });

  it('combines the two strongest, strongest first, and drops the rest', () => {
    const all = door({ knownExploited: true, likelihood: 0.9 });
    expect(breakInReasons(all, room(true), [boost('email')])).toEqual(['exposed', 'warned']);
    expect(breakInReasons(all, room(true), [])).toEqual(['exposed', 'used']);
    expect(breakInReasons(all, room(false), [])).toEqual(['used', 'likely']);
    expect(breakInWhy(all, room(true), [])).toBe('Why: open to the internet, and criminals already use it.');
  });

  it('never calls a physical door open to the internet (B49)', () => {
    const slips = door({ tags: ['payments', 'physical'] });
    expect(breakInReasons(slips, room(true), [])).toEqual([]);
    expect(breakInWhy(slips, room(true), [])).toBeUndefined();
    expect(breakInReasons({ ...slips, knownExploited: true }, room(true), [])).toEqual(['used']);
    const pack = getPack('dental')!;
    const real = pack.findings.find((x) => x.id === 'pay-paper-slips')!;
    const asset = pack.assets.find((a) => a.id === real.assetId);
    expect(asset?.internetExposed).toBe(true);
    expect(breakInWhy(real, asset, []) ?? '').not.toContain(w.exposed);
  });

  it('gives no line when nothing applies (internal room, quiet quarter, unflagged, unlikely)', () => {
    expect(breakInReasons(door(), room(false), [])).toEqual([]);
    expect(breakInWhy(door(), room(false), [])).toBeUndefined();
    expect(breakInWhy(door(), undefined, [])).toBeUndefined();
    expect(breakInWhy(door(), room(false), [boost('wifi'), boost('email', 0.5), { effect: { kind: 'audit' }, expiresAfterRound: 2 }])).toBeUndefined();
  });

  it('counts a door an event flagged as already used', () => {
    expect(breakInReasons(door(), room(false), [], new Set(['x']))).toEqual(['used']);
    const flagEvent = dental.events.find((e) => e.effects.some((f) => f.kind === 'markKnownExploited'))!;
    const flagged = flaggedByEvents(dental.events, [undefined, flagEvent.id]);
    expect(flagged.has('remote-vpn-firmware')).toBe(true);
    expect(flaggedByEvents(dental.events, [undefined]).size).toBe(0);
  });

  it('every reason line and every pack finding reads without jargon or numbers', () => {
    for (const pack of allPacks) {
      for (const f of allFindings(pack)) {
        for (const exposed of [true, false]) {
          const line = breakInWhy(f, room(exposed), f.tags.map((t) => boost(t)));
          if (!line) continue;
          expect(line).not.toMatch(JARGON);
          expect(line).not.toMatch(/\d|exploit/i);
          expect(bad(line)).toBe(false);
          expect(line.length).toBeLessThanOrEqual(80);
        }
      }
    }
  });
});

describe('smallbiz dice explainer (B25)', () => {
  const text = copy.dice.lines.join(' ');

  it('takes every figure from TUNING', () => {
    const exposure = Math.round(TUNING.exposureFactor.exposed / TUNING.exposureFactor.internal);
    const used = Math.round(TUNING.knownExploitedMultiplier);
    const word = (n: number) => (n === 2 ? 'twice' : `${n} times`);
    expect(text).toContain(`about 1 in ${Math.round(1 / TUNING.baseRate)} quarters`);
    expect(text).toContain(`about ${word(exposure)} as likely to be tried as one only reachable from inside`);
    expect(text).toContain(`already use is about ${word(used)} as likely`);
    expect(oneIn(TUNING.baseRate)).toBe(Math.round(1 / TUNING.baseRate));
    expect(timesAs(4.2)).toBe('4 times');
    expect(timesAs(1.8)).toBe('twice');
  });

  it('says the comparison shares the dice, once, and stays plain', () => {
    expect(text.match(/same dice/g)).toHaveLength(1);
    expect(copy.dice.lines.length).toBeGreaterThanOrEqual(4);
    expect(copy.dice.lines.length).toBeLessThanOrEqual(6);
    for (const s of [copy.dice.heading, ...copy.dice.lines]) {
      expect(s, s).not.toMatch(JARGON);
      expect(bad(s), s).toBe(false);
      expect(s, s).not.toMatch(/exploit|%/i);
    }
  });
});

describe('smallbiz hindsight labels (B39)', () => {
  const h = copy.report.hindsight;

  it('labels the four tiers in plain words', () => {
    expect([h.labels[3], h.labels[2], h.labels[1], h.labels[0]]).toEqual(['Fix now', 'Soon', 'Watch', 'Leave']);
  });

  it('writes the summary for none, one and many, with the first-quarter clause', () => {
    expect(h.summary(6, 4, 2)).toBe('A simple rule would have called 6 problems Fix now. You fixed 4 of them, 2 in your first quarter.');
    expect(h.summary(6, 4, 0)).toBe('A simple rule would have called 6 problems Fix now. You fixed 4 of them.');
    expect(h.summary(6, 6, 6)).toBe('A simple rule would have called 6 problems Fix now. You fixed all of them, all in your first quarter.');
    expect(h.summary(6, 1, 1)).toBe('A simple rule would have called 6 problems Fix now. You fixed 1 of them, in your first quarter.');
    expect(h.summary(3, 0, 0)).toBe('A simple rule would have called 3 problems Fix now. You fixed none of them.');
    expect(h.summary(1, 1, 1)).toBe('A simple rule would have called 1 problem Fix now. You fixed it, in your first quarter.');
    expect(h.summary(1, 1, 0)).toBe('A simple rule would have called 1 problem Fix now. You fixed it.');
    expect(h.summary(1, 0, 0)).toBe('A simple rule would have called 1 problem Fix now. You did not fix it.');
    expect(h.summary(0, 0, 0)).toBe('A simple rule would have called none of your problems Fix now.');
  });

  it('gives each problem a status, a break-in first', () => {
    expect(h.status(2, false)).toBe('fixed in your 2nd quarter');
    expect(h.status(undefined, false)).toBe('left open');
    expect(h.status(undefined, true)).toBe('broken into');
    expect(h.count(1)).toBe('1 problem');
    expect(h.count(3)).toBe('3 problems');
  });

  it('never names the decision tree or its verdicts, and stays plain', () => {
    const all = [
      h.heading, h.explain, h.toggle, ...Object.values(h.labels),
      h.summary(6, 4, 2), h.summary(1, 0, 0), h.summary(0, 0, 0),
      h.status(1, false), h.status(undefined, false), h.status(undefined, true),
    ];
    for (const s of all) {
      expect(s, s).not.toMatch(JARGON);
      expect(s, s).not.toMatch(/\b(Act|Attend|Track)\b/);
      expect(bad(s), s).toBe(false);
      expect(s, s).not.toMatch(/exploit|%|odds/i);
    }
  });
});

describe('smallbiz before-and-after guess (B40)', () => {
  const g = copy.guess;
  const a = copy.report.guessAgain;

  it('asks before quarter 1 in plain words, with a room-and-points line per option', () => {
    expect(g.heading).toBe('Before you start: which fix matters most?');
    expect(g.meta('Front desk', 1)).toBe('Front desk · 1\u00a0pt');
    expect(g.meta('Front desk', 3)).toBe('Front desk · 3\u00a0pts');
    expect([g.lock, g.skip]).toEqual(['Lock it in', 'Skip']);
  });

  it('says what the year did to each problem: a break-in outranks a fix', () => {
    expect(a.status(undefined, 2)).toBe('broken into in your 2nd quarter');
    expect(a.status(1, 3)).toBe('broken into in your 3rd quarter');
    expect(a.status(4, undefined)).toBe('fixed in your 4th quarter');
    expect(a.status(undefined, undefined)).toBe('left open and never hit');
  });

  it('names the first pick, then the change of mind or the stick', () => {
    expect(a.before('The door')).toBe('Before the year you picked The door.');
    expect(a.changed('The door', 'The window')).toBe('You changed your mind: The door, then The window.');
    expect(a.stuck('The door')).toBe('You stuck with The door.');
    expect(a.note).toMatch(/no right answer/);
  });

  it('carries no jargon and never mentions odds', () => {
    const all = [g.heading, g.lead, g.legend, g.lock, g.skip, g.meta('Room', 2), a.heading, a.ask, a.note, a.status(undefined, 1)].join(' ');
    expect(all).not.toMatch(JARGON);
    expect(all).not.toMatch(/%|odds|chance|exploit/i);
  });
});

describe('smallbiz year from the other side (B48)', () => {
  const a = copy.report.attacker;

  it('leads with the count, singular and plural', () => {
    expect(a.count(3, 4)).toBe('You locked 3 doors they later tried. They got in 4 times.');
    expect(a.count(1, 1)).toBe('You locked 1 door they later tried. They got in once.');
    expect(a.count(0, 0)).toBe('None of the doors you locked were tried. They never got in.');
    expect(a.count(2, 0)).toBe('You locked 2 doors they later tried. They never got in.');
  });

  it('says when a locked door was fixed, and folds extra near misses', () => {
    expect(a.blocked(2, 3)).toBe('They tried it. It was locked: you fixed it in your 2nd quarter.');
    expect(a.blocked(3, 3)).toBe('They tried it. It was locked: you fixed it this quarter.');
    expect(a.moreClose(1)).toBe('And 1 more near miss.');
    expect(a.moreClose(3)).toBe('And 3 more near misses.');
    expect(a.quarter('Quarter', 2)).toBe('Quarter 2');
  });

  it('carries no jargon and never mentions odds', () => {
    const all = [
      ...[a.open, a.heading, a.intro, a.count(2, 3), a.blocked(1, 2), a.gotIn, a.closeCall, a.moreClose(2), a.quiet, a.back],
      ...Object.values(a.tags),
    ].join(' ');
    expect(all).not.toMatch(JARGON);
    expect(all).not.toMatch(/%|odds|chance|exploit|\broll/i);
  });
});
