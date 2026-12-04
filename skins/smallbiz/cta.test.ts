import { describe, expect, it } from 'vitest';
import type { Incident } from '@engine/types';
import { ctaMood, worstMiss } from './cta';

const inc = (round: number, findingId: string, dollars: number, cause: Incident['cause'] = 'exploited'): Incident => ({
  round,
  findingId,
  assetId: 'a',
  cause,
  impact: { dollars, downtimeDays: 0, recordsExposed: 0, auditFailure: cause === 'audit' },
});

describe('ctaMood', () => {
  it('leans on the free one-pager after a lucky year', () => {
    expect(ctaMood(0.8, false)).toBe('lucky');
    expect(ctaMood(0.97, false)).toBe('lucky');
  });

  it('leans on the Starter after a rough year or a failed audit', () => {
    expect(ctaMood(0.2, false)).toBe('rough');
    expect(ctaMood(0.03, false)).toBe('rough');
    expect(ctaMood(0.95, true)).toBe('rough');
    expect(ctaMood(0.5, true)).toBe('rough');
  });

  it('stays as it was in between', () => {
    expect(ctaMood(0.21, false)).toBe('middle');
    expect(ctaMood(0.5, false)).toBe('middle');
    expect(ctaMood(0.79, false)).toBe('middle');
  });

  it('rounds the way the luck line does', () => {
    expect(ctaMood(0.795, false)).toBe('lucky');
    expect(ctaMood(0.204, false)).toBe('rough');
  });
});

describe('worstMiss', () => {
  it('is undefined for a clean year', () => {
    expect(worstMiss([])).toBeUndefined();
  });

  it('picks the costliest break-in and skips audit failures', () => {
    const list = [inc(1, 'a', 4000), inc(2, 'b', 9000), inc(3, 'audit', 50000, 'audit'), inc(4, 'c', 7000)];
    expect(worstMiss(list)?.findingId).toBe('b');
    expect(worstMiss([inc(1, 'audit', 50000, 'audit')])).toBeUndefined();
  });

  it('breaks ties toward the earlier entry', () => {
    expect(worstMiss([inc(1, 'a', 5000), inc(2, 'b', 5000)])?.findingId).toBe('a');
  });
});
