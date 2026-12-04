import type { Incident } from '@engine/types';

/**
 * Which way the report's FlintScope panel leans, from how the year went (B6).
 * - `lucky`: the dice were kind (better than 80 in 100 replays) and no audit
 *   failed. The free one-pager leads; a lucky year is no reason to spend.
 * - `rough`: the dice were unkind (worse than 80 in 100) or an audit failed.
 *   The Starter leads and the panel moves above the replay buttons.
 * - `middle`: everything else. The Starter leads, panel at the end as before.
 * Thresholds match the luck line on the report.
 */
export type CtaMood = 'lucky' | 'middle' | 'rough';

export const LUCKY_AT = 0.8;
export const ROUGH_AT = 0.2;

export function ctaMood(betterThan: number, auditFailed: boolean): CtaMood {
  const pct = Math.round(betterThan * 100);
  if (auditFailed || pct <= ROUGH_AT * 100) return 'rough';
  if (pct >= LUCKY_AT * 100) return 'lucky';
  return 'middle';
}

/**
 * The break-in that cost the most this year, or undefined for a clean year.
 * Audit failures are left out: they have their own row on the report.
 * Ties go to the earlier quarter, then the earlier entry.
 */
export function worstMiss(incidents: readonly Incident[]): Incident | undefined {
  let worst: Incident | undefined;
  for (const i of incidents) {
    if (i.cause !== 'exploited') continue;
    if (!worst || i.impact.dollars > worst.impact.dollars) worst = i;
  }
  return worst;
}
