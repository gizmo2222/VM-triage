import { describe, expect, it } from 'vitest';
import { dailySeed, isoWeekKey, parseSeedParam, readUrl, seedToParam, weeklySeed } from './seed';

describe('weekly seed (B16)', () => {
  const utc = (y: number, m: number, d: number, h = 12) => new Date(Date.UTC(y, m - 1, d, h));

  it('names the ISO week, including the year-boundary weeks', () => {
    expect(isoWeekKey(utc(2026, 12, 4))).toBe('2026-W49'); // a Friday
    expect(isoWeekKey(utc(2026, 1, 1))).toBe('2026-W01'); // Thursday, so week 1
    expect(isoWeekKey(utc(2027, 1, 1))).toBe('2026-W53'); // Friday after a 53-week year
    expect(isoWeekKey(utc(2024, 12, 30))).toBe('2025-W01'); // Monday that starts 2025's week 1
    expect(isoWeekKey(utc(2021, 1, 3))).toBe('2020-W53'); // Sunday
  });

  it('holds from Monday 00:00 UTC to Sunday 23:59 UTC, then turns', () => {
    const monday = weeklySeed(new Date(Date.UTC(2026, 10, 30, 0, 0)));
    expect(weeklySeed(new Date(Date.UTC(2026, 11, 6, 23, 59)))).toBe(monday);
    expect(weeklySeed(new Date(Date.UTC(2026, 10, 29, 23, 59)))).not.toBe(monday);
    expect(weeklySeed(new Date(Date.UTC(2026, 11, 7, 0, 0)))).not.toBe(monday);
  });

  it('is a valid share code and differs from the daily seed', () => {
    const s = weeklySeed(utc(2026, 12, 4));
    expect(parseSeedParam(seedToParam(s))).toBe(s);
    expect(s).not.toBe(dailySeed(utc(2026, 12, 4)));
  });
});

describe('seed params', () => {
  it('round-trips every kind of uint32, including ones whose base36 is all digits', () => {
    for (const seed of [0, 1, 35, 36, 1296, 46655, 12345678, 0xffffffff, 2 ** 31, 2026]) {
      expect(parseSeedParam(seedToParam(seed))).toBe(seed);
    }
  });

  it('hashes words that are not valid base36', () => {
    expect(parseSeedParam('wednesday-morning')).toBeDefined();
    expect(parseSeedParam('wednesday-morning')).toBe(parseSeedParam(' wednesday-morning '));
    expect(parseSeedParam('a b')).not.toBe(parseSeedParam('ab'));
  });

  it('treats short words as base36, case-insensitively', () => {
    expect(parseSeedParam('TEST1')).toBe(parseSeedParam('test1'));
  });

  it('returns undefined for nothing', () => {
    expect(parseSeedParam(null)).toBeUndefined();
    expect(parseSeedParam('')).toBeUndefined();
    expect(parseSeedParam('   ')).toBeUndefined();
  });

  it('hashes 7-character codes above a uint32 instead of wrapping them', () => {
    expect(parseSeedParam('1z141z3')).toBe(0xffffffff);
    // 1z141z4 is exactly 2^32: it used to wrap to 0.
    expect(parseSeedParam('1z141z4')).not.toBe(0);
    expect(parseSeedParam('zzzzzzz')).not.toBe(parseInt('zzzzzzz', 36) >>> 0);
    expect(parseSeedParam('ZZZZZZZ')).toBe(parseSeedParam('zzzzzzz'));
  });
});

describe('readUrl', () => {
  it('matches pack ids case-insensitively', () => {
    expect(readUrl('?b=DENTAL&s=1').packId).toBe('dental');
    expect(readUrl('?business=%20Ecommerce%20').packId).toBe('ecommerce');
    expect(readUrl('?b=').packId).toBeUndefined();
    expect(readUrl('').packId).toBeUndefined();
  });
});
