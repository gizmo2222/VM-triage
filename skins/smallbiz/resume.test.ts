// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { autoPick, commitFixes, createGame, nextRound } from '@engine/index';
import { getPack } from '@content/index';
import { RESUME_KEY, clearYear, loadYear, replayYear, saveYear, yearOf } from './resume';

const pack = getPack('dental')!;

afterEach(() => {
  vi.restoreAllMocks();
  sessionStorage.clear();
});

/** Play `rounds` quarters with the blended pick, stopping on the result of the last one. */
function playTo(rounds: number) {
  let g = createGame(pack, 7);
  for (let r = 1; r <= rounds; r++) {
    if (r > 1) g = nextRound(g, pack);
    g = commitFixes(g, pack, autoPick(g, 'blended'));
  }
  return g;
}

describe('resume (B7)', () => {
  it('round-trips a year through sessionStorage and replays it to the same state', () => {
    const g = playTo(2);
    saveYear(yearOf('dental', 7, g, 'result'));
    const saved = loadYear()!;
    expect(saved).toMatchObject({ v: 1, packId: 'dental', seed: 7, screen: 'result' });
    expect(saved.picks).toHaveLength(2);
    expect(replayYear(pack, saved)!.state).toEqual(g.state);
  });

  it('a saved round screen replays into the next quarter, ready to choose', () => {
    const g = nextRound(playTo(1), pack);
    const back = replayYear(pack, { v: 1, ...yearOf('dental', 7, g, 'round') })!;
    expect(back.state.round).toBe(2);
    expect(back.state.phase).toBe('choose');
    expect(back.state).toEqual(g.state);
  });

  it('a round screen with no picks is quarter 1', () => {
    const back = replayYear(pack, { v: 1, packId: 'dental', seed: 7, picks: [], screen: 'round' })!;
    expect(back.state.round).toBe(1);
  });

  it('a finished year replays only onto the report', () => {
    const g = playTo(pack.config.rounds);
    expect(g.state.phase).toBe('finished');
    const year = yearOf('dental', 7, g, 'report');
    expect(replayYear(pack, { v: 1, ...year })!.state).toEqual(g.state);
    expect(replayYear(pack, { v: 1, ...year, screen: 'round' })).toBeUndefined();
    expect(replayYear(pack, { v: 1, ...yearOf('dental', 7, playTo(1), 'report') })).toBeUndefined();
  });

  it('a fix that no longer exists, or more quarters than the year has, gives undefined', () => {
    expect(replayYear(pack, { v: 1, packId: 'dental', seed: 7, picks: [['no-such-fix']], screen: 'result' })).toBeUndefined();
    const tooMany = Array.from({ length: pack.config.rounds + 1 }, () => [] as string[]);
    expect(replayYear(pack, { v: 1, packId: 'dental', seed: 7, picks: tooMany, screen: 'report' })).toBeUndefined();
    expect(replayYear(pack, { v: 1, packId: 'dental', seed: 7, picks: [], screen: 'result' })).toBeUndefined();
  });

  it('malformed or foreign data reads as nothing saved', () => {
    for (const raw of ['not json', '{}', JSON.stringify({ v: 2, packId: 'dental', seed: 7, picks: [], screen: 'round' }),
      JSON.stringify({ v: 1, packId: 'dental', seed: 1.5, picks: [], screen: 'round' }),
      JSON.stringify({ v: 1, packId: 'dental', seed: 7, picks: [[3]], screen: 'round' }),
      JSON.stringify({ v: 1, packId: 'dental', seed: 7, picks: [], screen: 'intro' })]) {
      sessionStorage.setItem(RESUME_KEY, raw);
      expect(loadYear()).toBeUndefined();
    }
  });

  it('clearYear removes the save', () => {
    saveYear({ packId: 'dental', seed: 7, picks: [], screen: 'round' });
    clearYear();
    expect(loadYear()).toBeUndefined();
  });

  it('blocked storage never throws (private windows)', () => {
    const fail = () => {
      throw new Error('SecurityError');
    };
    vi.spyOn(window, 'sessionStorage', 'get').mockReturnValue({ setItem: fail, getItem: fail, removeItem: fail } as unknown as Storage);
    expect(() => saveYear({ packId: 'dental', seed: 7, picks: [], screen: 'round' })).not.toThrow();
    expect(loadYear()).toBeUndefined();
    expect(() => clearYear()).not.toThrow();
  });

  it('a sessionStorage getter that throws is treated as no storage', () => {
    vi.spyOn(window, 'sessionStorage', 'get').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    expect(() => saveYear({ packId: 'dental', seed: 7, picks: [], screen: 'round' })).not.toThrow();
    expect(loadYear()).toBeUndefined();
  });
});
