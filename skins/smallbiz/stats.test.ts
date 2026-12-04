// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { STATS_KEY, emptyStats, loadStats, parseStats, recordFinishedYear, recordYear, saveStats, standingOf } from './stats';

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('device stats (B21)', () => {
  it('reads anything malformed as an empty record', () => {
    for (const raw of [
      null,
      '',
      'not json',
      'null',
      '[]',
      '{"v":2,"played":1,"best":{}}',
      '{"v":1,"played":-1,"best":{}}',
      '{"v":1,"played":1.5,"best":{}}',
      '{"v":1,"played":"3","best":{}}',
      '{"v":1,"played":1}',
      '{"v":1,"played":1,"best":[]}',
      '{"v":1,"played":1,"best":{"dental":"12"}}',
      '{"v":1,"played":1,"best":{"dental":-5}}',
    ]) {
      expect(parseStats(raw)).toEqual(emptyStats());
    }
    expect(parseStats('{"v":1,"played":3,"best":{"dental":1200},"extra":true}')).toEqual({ v: 1, played: 3, best: { dental: 1200 } });
  });

  it('counts every year and keeps the lowest cost per business', () => {
    let s = emptyStats();
    const step = (pack: string, cost: number) => {
      const r = recordYear(s, pack, cost);
      s = r.stats;
      return r.year;
    };
    expect(step('dental', 5000)).toEqual({ played: 1, best: 5000, standing: 'first' });
    expect(step('dental', 7000)).toEqual({ played: 2, best: 5000, standing: 'notBest' });
    expect(step('ecommerce', 90000)).toEqual({ played: 3, best: 90000, standing: 'firstHere' });
    expect(step('dental', 5000)).toEqual({ played: 4, best: 5000, standing: 'notBest' });
    expect(step('dental', 0)).toEqual({ played: 5, best: 0, standing: 'newBest' });
    expect(s).toEqual({ v: 1, played: 5, best: { dental: 0, ecommerce: 90000 } });
  });

  it('does not change the record it was given', () => {
    const prev = { v: 1 as const, played: 2, best: { dental: 100 } };
    recordYear(prev, 'dental', 50);
    expect(prev).toEqual({ v: 1, played: 2, best: { dental: 100 } });
  });

  it('round-trips through localStorage under one key', () => {
    expect(loadStats()).toEqual(emptyStats());
    expect(recordFinishedYear('dental', 3000)).toEqual({ played: 1, best: 3000, standing: 'first' });
    expect(recordFinishedYear('dental', 2000)).toEqual({ played: 2, best: 2000, standing: 'newBest' });
    expect(JSON.parse(localStorage.getItem(STATS_KEY)!)).toEqual({ v: 1, played: 2, best: { dental: 2000 } });
    expect(standingOf(loadStats(), 'dental')).toEqual({ played: 2, best: 2000, standing: 'notBest' });
    expect(standingOf(loadStats(), 'ecommerce')).toBeUndefined();
  });

  it('survives storage that throws, and says so by recording nothing', () => {
    const throwing = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('full');
      },
    };
    vi.spyOn(window, 'localStorage', 'get').mockReturnValue(throwing as unknown as Storage);
    expect(loadStats()).toEqual(emptyStats());
    expect(saveStats(emptyStats())).toBe(false);
    expect(recordFinishedYear('dental', 10)).toBeUndefined();
  });

  it('survives a window whose localStorage getter throws', () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    expect(loadStats()).toEqual(emptyStats());
    expect(recordFinishedYear('dental', 10)).toBeUndefined();
  });
});
