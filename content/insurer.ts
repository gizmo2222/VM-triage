import type { Finding, Game, Id, Scenario } from '@engine/types';

/**
 * B26: "What an insurer would ask about your year". Groups a pack's
 * questionnaire findings (`compliance: true`) into a handful of plain control
 * families, the kind of question a cyber insurance form commonly asks, and
 * says per family how many the player fixed. Pure; the labels live in
 * `copy.report.insurer`. It never says whether an insurer would accept anything.
 */
export const INSURER_FAMILIES = [
  'mfa',
  'backup',
  'remote',
  'updates',
  'training',
  'av',
  'segmentation',
  'access',
  'passwords',
  'encryption',
  'payments',
  'other',
] as const;

export type InsurerFamilyId = (typeof INSURER_FAMILIES)[number];

/** Tags that put a finding in a family. The first family in this order whose tags match wins; nothing matched is 'other'. */
const FAMILY_TAGS: Record<Exclude<InsurerFamilyId, 'other'>, readonly string[]> = {
  mfa: ['mfa'],
  backup: ['backup'],
  remote: ['remote', 'rdp', 'vpn'],
  updates: ['eol', 'patching'],
  training: ['training', 'bec', 'process'],
  av: ['av'],
  segmentation: ['segmentation'],
  access: ['access'],
  passwords: ['password'],
  encryption: ['encryption', 'tls'],
  payments: ['payments', 'checkout'],
};

/** The one family a finding belongs to, by its tags. */
export function insurerFamilyOf(f: Finding): InsurerFamilyId {
  for (const id of INSURER_FAMILIES) {
    if (id === 'other') break;
    if (FAMILY_TAGS[id].some((t) => f.tags.includes(t))) return id;
  }
  return 'other';
}

export type InsurerStatus = 'all' | 'some' | 'none';

export interface InsurerRow {
  family: InsurerFamilyId;
  /** Questionnaire findings in this family that existed this year. */
  total: number;
  /** How many of them the player fixed. */
  fixed: number;
  status: InsurerStatus;
}

/**
 * The questionnaire findings that existed in this year: the pack's own, plus
 * those added by events the year actually drew.
 */
export function questionnaireFindings(scenario: Scenario, game: Game): Finding[] {
  const drawn = new Set(game.state.history.map((r) => r.eventId).filter((id): id is Id => id !== undefined));
  const out = scenario.findings.filter((f) => f.compliance);
  for (const e of scenario.events) {
    if (!drawn.has(e.id)) continue;
    for (const eff of e.effects) {
      if (eff.kind === 'addAsset') out.push(...eff.findings.filter((f) => f.compliance));
    }
  }
  return out;
}

/** One row per family that had questionnaire findings this year, in family order. */
export function insurerYear(scenario: Scenario, game: Game): InsurerRow[] {
  const fixed = new Set(game.state.fixed);
  const tally = new Map<InsurerFamilyId, { total: number; fixed: number }>();
  for (const f of questionnaireFindings(scenario, game)) {
    const fam = insurerFamilyOf(f);
    const t = tally.get(fam) ?? { total: 0, fixed: 0 };
    t.total++;
    if (fixed.has(f.id)) t.fixed++;
    tally.set(fam, t);
  }
  return INSURER_FAMILIES.filter((id) => tally.has(id)).map((family) => {
    const t = tally.get(family)!;
    const status: InsurerStatus = t.fixed === t.total ? 'all' : t.fixed === 0 ? 'none' : 'some';
    return { family, total: t.total, fixed: t.fixed, status };
  });
}
