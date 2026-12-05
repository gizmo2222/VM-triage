// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { copy } from '@content/copy/smallbiz';
import { allPacks, defaultPackId, getPack } from '@content/index';
import { App } from './App';
import { tagLink } from './config';
import { seedToParam, weeklySeed } from '@skins/shared/seed';
import { dollars } from '@skins/shared/format';
import { STATS_KEY, loadStats } from './stats';

const realMatchMedia = window.matchMedia;
let root: HTMLDivElement;

function go(search: string) {
  window.history.replaceState(null, '', '/' + search);
}

/** Unmount and mount again, as a reload does (the URL and sessionStorage stay). */
async function reload() {
  render(null, root);
  root.remove();
  await mount();
}

async function mount() {
  root = document.createElement('div');
  document.body.appendChild(root);
  await act(() => {
    render(<App />, root);
  });
}

function button(label: string): HTMLButtonElement | undefined {
  return Array.from(root.querySelectorAll('button')).find((b) => b.textContent?.trim() === label) as HTMLButtonElement | undefined;
}

async function click(el: Element | undefined) {
  expect(el).toBeTruthy();
  await act(() => {
    (el as HTMLElement).click();
  });
}

const h1 = () => root.querySelector('h1')?.textContent ?? '';
const onIntro = () => !!root.querySelector('.intro');
const onRound = () => /\d+ of \d+/.test(root.querySelector('.round-head, main')?.textContent ?? '') && !!button(copy.round.commit(0));
const onReport = () => !!button(copy.report.replaySame);
const onGuess = () => !!root.querySelector('.guess');

/** B40: Play opens the before-guess; tests that only want the round skip it. */
async function skipGuess() {
  expect(onGuess()).toBe(true);
  await click(button(copy.guess.skip));
}

beforeEach(() => {
  window.matchMedia = vi.fn().mockReturnValue({ matches: true, addEventListener: () => {}, removeEventListener: () => {} }) as never;
  window.scrollTo = (() => {}) as never;
  sessionStorage.clear();
});

afterEach(() => {
  render(null, root);
  root.remove();
  window.matchMedia = realMatchMedia;
});

describe('App flow', () => {
  it('says so when ?b= names no known business, and hides the note once one is picked', async () => {
    go('?b=nope&s=7');
    await mount();
    const note = () => root.querySelector('.intro [role="status"]');
    expect(note()?.textContent).toBe(copy.intro.unknownPack(getPack(defaultPackId)!.meta.name));
    await click(root.querySelector<HTMLButtonElement>('.picker:not([disabled])') ?? undefined);
    expect(note()).toBeNull();
  });

  it('does not focus anything on first load, and focuses the pick label on Try another business', async () => {
    go('?b=dental&s=7&auto=blended');
    await mount();
    expect(onReport()).toBe(true);
    expect(document.activeElement?.tagName).not.toBe('H1');
    await click(button(copy.report.replayOther));
    expect(onIntro()).toBe(true);
    expect(document.activeElement?.id).toBe('pick-label');
  });

  it("starts this week's shared code from the intro (B16)", async () => {
    go('?b=manufacturer&s=7');
    await mount();
    await click(button(copy.intro.weekly));
    expect(onIntro()).toBe(false);
    const q = new URLSearchParams(window.location.search);
    expect(q.get('b')).toBe('manufacturer');
    expect(q.get('s')).toBe(seedToParam(weeklySeed()));
  });

  it('plays a whole game through the DOM, writing b and s to the URL', async () => {
    go('?b=dental&s=7');
    await mount();
    const pack = getPack('dental')!;
    expect(onIntro()).toBe(true);
    expect(h1()).toBe(pack.meta.name);

    await click(button(copy.intro.start));
    await skipGuess();
    expect(onIntro()).toBe(false);
    const q = new URLSearchParams(window.location.search);
    expect(q.get('b')).toBe('dental');
    expect(q.get('s')).toBe('7');

    for (let round = 1; round <= pack.config.rounds; round++) {
      expect(root.textContent).toContain(`${pack.meta.roundLabel} ${round} of ${pack.config.rounds}`);
      expect(onRound()).toBe(true);
      await click(button(copy.round.commit(0)));
      await click(button(copy.round.skipConfirm));
      // Result screen: round screen's commit button is gone, Next/Finish present.
      expect(button(copy.round.commit(0))).toBeUndefined();
      const next = button(copy.reveal.next) ?? button(copy.reveal.finish);
      expect(next).toBeTruthy();
      if (round < pack.config.rounds) expect(button(copy.reveal.next)).toBeTruthy();
      else expect(button(copy.reveal.finish)).toBeTruthy();
      await click(next);
    }
    expect(onReport()).toBe(true);
    expect(onRound()).toBe(false);
  });

  it('replay same code restarts at round 1 with the same seed; other business returns to the intro', async () => {
    go('?b=dental&s=7&auto=blended');
    await mount();
    expect(onReport()).toBe(true);
    await click(button(copy.report.replaySame));
    expect(root.textContent).toContain(`${getPack('dental')!.meta.roundLabel} 1 of`);
    expect(new URLSearchParams(window.location.search).get('s')).toBe('7');
  });

  it('report offers a way back to the intro', async () => {
    go('?b=dental&s=7&auto=blended');
    await mount();
    await click(button(copy.report.replayOther));
    expect(onIntro()).toBe(true);
  });

  it('a playtest link with auto lands on the report card', async () => {
    go('?b=dental&s=7&auto=blended');
    await mount();
    expect(onReport()).toBe(true);
    expect(onIntro()).toBe(false);
  });

  it('a partial fix script stops on the round screen', async () => {
    go('?b=dental&s=7&fix=q1:wifi-password');
    await mount();
    expect(onIntro()).toBe(false);
    expect(root.textContent).toContain(' 2 of ');
    expect(onReport()).toBe(false);
  });

  it('an unknown ?b= falls back to the default pack without throwing', async () => {
    go('?b=nonsense&s=7');
    await mount();
    expect(onIntro()).toBe(true);
    expect(h1()).toBe(getPack(defaultPackId)!.meta.name);
    expect(new URLSearchParams(window.location.search).get('b')).toBe(defaultPackId);
  });

  it('an unknown ?b= with auto still falls back to the default pack and plays', async () => {
    go('?b=nonsense&s=7&auto=blended');
    await mount();
    expect(onReport()).toBe(true);
  });

  it('the business picker changes the pack shown and the pack started', async () => {
    go('?b=dental&s=7');
    await mount();
    const other = allPacks.find((p) => p.ready && p.id !== 'dental')!;
    expect(h1()).not.toBe(other.meta.name);
    const picker = Array.from(root.querySelectorAll<HTMLButtonElement>('.picker')).find((b) => b.textContent?.includes(other.meta.name));
    expect(picker).toBeTruthy();
    expect(picker!.getAttribute('aria-pressed')).toBe('false');
    await click(picker);
    expect(h1()).toBe(other.meta.name);
    expect(picker!.getAttribute('aria-pressed')).toBe('true');
    expect(root.textContent).toContain(other.meta.tagline);

    await click(button(copy.intro.start));
    await skipGuess();
    expect(new URLSearchParams(window.location.search).get('b')).toBe(other.id);
    expect(root.textContent).toContain(`${other.meta.roundLabel} 1 of ${other.config.rounds}`);
  });

  it('the seed field overrides the URL seed on start', async () => {
    go('?b=dental&s=7');
    await mount();
    const input = root.querySelector<HTMLInputElement>('input#seed')!;
    expect(input.value).toBe('7');
    await act(() => {
      input.value = 'abc';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await click(button(copy.intro.start));
    await skipGuess();
    expect(new URLSearchParams(window.location.search).get('s')).toBe('abc');
  });

  it("a shared link with a code frames the intro as a challenge, with the sender's loss as their word (B2)", async () => {
    go('?b=dental&s=7&l=145890');
    await mount();
    const box = () => root.querySelector('.challenge');
    expect(box()?.textContent).toContain(copy.intro.challenge);
    expect(box()?.textContent).toContain(copy.intro.friendSays('$145,890'));
    // The claim is not kept in the rewritten URL, so this player's own link never repeats it.
    expect(new URLSearchParams(window.location.search).get('l')).toBeNull();
    // Another business or another code ends the challenge.
    const input = root.querySelector<HTMLInputElement>('input#seed')!;
    await act(() => {
      input.value = 'abc';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(box()).toBeNull();
  });

  it('no challenge without a code, and no claim line without l (B2)', async () => {
    go('?b=dental');
    await mount();
    expect(root.querySelector('.challenge')).toBeNull();
    render(null, root);
    root.remove();
    go('?b=dental&s=7&l=not-a-number');
    await mount();
    expect(root.querySelector('.challenge')?.textContent).toBe(copy.intro.challenge);
  });

  it("the report's share link carries what this player lost (B2)", async () => {
    go('?b=dental&s=7&auto=blended');
    await mount();
    expect(onReport()).toBe(true);
    const link = root.querySelector<HTMLInputElement>('.share-row input[readonly]')!.value;
    expect(new URL(link).searchParams.get('l')).toMatch(/^\d+$/);
  });

  it('the footer link back to FlintScope is tagged, and tagLink keeps existing parameters (B3)', async () => {
    go('?b=dental');
    await mount();
    expect(root.querySelector<HTMLAnchorElement>('.site-footer a')!.getAttribute('href')).toBe('https://flintscope.com/?utm_source=whatfirst&utm_content=footer');
    expect(tagLink('https://x.test/p?a=1&utm_content=old', 'starter', 'dental')).toBe('https://x.test/p?a=1&utm_content=starter-dental&utm_source=whatfirst');
  });

  describe('the before-guess (B40)', () => {
    const radios = () => Array.from(root.querySelectorAll<HTMLInputElement>('.guess input[type="radio"]'));
    async function skipQuarters() {
      for (;;) {
        await click(button(copy.round.commit(0)));
        await click(button(copy.round.skipConfirm));
        const finish = button(copy.reveal.finish);
        if (finish) return click(finish);
        await click(button(copy.reveal.next));
      }
    }

    it('Play opens the guess; locking a pick goes to quarter 1 and the report asks again', async () => {
      go('?b=dental&s=7');
      await mount();
      await click(button(copy.intro.start));
      expect(onGuess()).toBe(true);
      expect(h1()).toBe(copy.guess.heading);
      expect(document.activeElement?.tagName).toBe('H1');
      expect(radios()).toHaveLength(4);
      expect(button(copy.guess.lock)!.disabled).toBe(true);
      const pick = radios()[2]!;
      await click(pick);
      expect(pick.checked).toBe(true);
      expect(button(copy.guess.lock)!.disabled).toBe(false);
      await click(button(copy.guess.lock));
      expect(onRound()).toBe(true);
      expect(root.textContent).toContain(`${getPack('dental')!.meta.roundLabel} 1 of`);
      // Kept in memory only: nothing about the guess in the saved year or the URL.
      expect(sessionStorage.getItem('whatfirst:year') ?? '').not.toContain('guess');
      expect(window.location.search).not.toContain(pick.value);

      await skipQuarters();
      expect(onReport()).toBe(true);
      expect(root.querySelector('section.guess-again')).toBeTruthy();

      // Replaying the same year asks again.
      await click(button(copy.report.replaySame));
      expect(onGuess()).toBe(true);
    });

    it('Skip goes straight to quarter 1 and leaves no card on the report', async () => {
      go('?b=dental&s=7');
      await mount();
      await click(button(copy.intro.start));
      await click(button(copy.guess.skip));
      expect(onRound()).toBe(true);
      await skipQuarters();
      expect(onReport()).toBe(true);
      expect(root.querySelector('section.guess-again')).toBeNull();
    });

    it('a playtest link never shows the guess', async () => {
      go(`?b=dental&s=7&fix=q1:${getPack('dental')!.findings[0]!.id}`);
      await mount();
      expect(onGuess()).toBe(false);
      expect(onRound()).toBe(true);
    });

    it('a reload on the guess resumes at quarter 1, not the guess', async () => {
      go('?b=dental&s=7');
      await mount();
      await click(button(copy.intro.start));
      expect(onGuess()).toBe(true);
      await reload();
      expect(onGuess()).toBe(false);
      expect(onRound()).toBe(true);
      expect(root.textContent).toContain(' 1 of ');
    });
  });

  describe('Reload keeps the year (B7)', () => {
    it('a reload on a result screen comes back to it, and Next carries on into quarter 2', async () => {
      go('?b=dental&s=7');
      await mount();
      await click(button(copy.intro.start));
      await skipGuess();
      await click(button(copy.round.commit(0)));
      await click(button(copy.round.skipConfirm));
      await reload();
      expect(onIntro()).toBe(false);
      expect(button(copy.reveal.next)).toBeTruthy();
      await click(button(copy.reveal.next));
      expect(root.textContent).toContain(' 2 of ');
      await reload();
      expect(root.textContent).toContain(' 2 of ');
      expect(onRound()).toBe(true);
    });

    it('a finished year reloads onto the report', async () => {
      go('?b=dental&s=7&auto=blended');
      await mount();
      expect(onReport()).toBe(true);
      go('?b=dental&s=7');
      await reload();
      expect(onReport()).toBe(true);
    });

    it('a different code, a challenge link or going back to the intro starts fresh', async () => {
      go('?b=dental&s=7');
      await mount();
      await click(button(copy.intro.start));
      await skipGuess();
      go('?b=dental&s=8');
      await reload();
      expect(onIntro()).toBe(true);

      go('?b=dental&s=7');
      await mount();
      await click(button(copy.intro.start));
      await skipGuess();
      go('?b=dental&s=7&l=1000');
      await reload();
      expect(onIntro()).toBe(true);

      go('?b=dental&s=7&auto=blended');
      await reload();
      await click(button(copy.report.replayOther));
      go('?b=dental&s=7');
      await reload();
      expect(onIntro()).toBe(true);
    });
  });

  describe('the record on this device (B21)', () => {
    beforeEach(() => localStorage.clear());

    /** From the round screen, skip every quarter through to the report. */
    async function finishYear() {
      for (;;) {
        await click(button(copy.round.commit(0)));
        await click(button(copy.round.skipConfirm));
        const finish = button(copy.reveal.finish);
        if (finish) {
          await click(finish);
          return;
        }
        await click(button(copy.reveal.next));
      }
    }
    const deviceText = () => root.querySelector('.outcome__device')?.textContent;
    const name = getPack('dental')!.meta.name;

    it('counts a finished year once, and a reload on the report does not count it again', async () => {
      go('?b=dental&s=7');
      await mount();
      expect(root.querySelector('.intro__played')).toBeNull();
      await click(button(copy.intro.start));
      await skipGuess();
      await finishYear();
      expect(onReport()).toBe(true);
      expect(deviceText()).toBe(copy.report.deviceLine('first', 1, name, ''));
      const stats = loadStats();
      expect(stats.played).toBe(1);
      const cost = stats.best.dental!;

      await reload();
      expect(onReport()).toBe(true);
      expect(loadStats().played).toBe(1);
      expect(deviceText()).toBe(copy.report.deviceLine('notBest', 1, name, dollars(cost)));

      // The same year again with the same picks: counted, and it ties the best rather than beating it.
      await click(button(copy.report.replaySame));
      await skipGuess();
      await finishYear();
      expect(loadStats().played).toBe(2);
      expect(deviceText()).toBe(copy.report.deviceLine('notBest', 2, name, dollars(cost)));

      await click(button(copy.report.replayOther));
      expect(root.querySelector('.intro__played')?.textContent).toBe(copy.intro.playedHere(2));
    });

    it('a playtest link counts nothing and shows no record line', async () => {
      go('?b=dental&s=7&auto=blended');
      await mount();
      expect(onReport()).toBe(true);
      expect(deviceText()).toBeUndefined();
      // A fix script that stops early: the player finishes the year by hand, still not counted.
      go(`?b=dental&s=7&fix=q1:${getPack('dental')!.findings[0]!.id}`);
      await reload();
      await finishYear();
      expect(onReport()).toBe(true);
      expect(deviceText()).toBeUndefined();
      expect(localStorage.getItem(STATS_KEY)).toBeNull();
    });

    it('plays on with no record line when storage is blocked', async () => {
      const spy = vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
        throw new Error('SecurityError');
      });
      try {
        go('?b=dental&s=7');
        await mount();
        await click(button(copy.intro.start));
        await skipGuess();
        await finishYear();
        expect(onReport()).toBe(true);
        expect(deviceText()).toBeUndefined();
      } finally {
        spy.mockRestore();
      }
    });
  });
});
