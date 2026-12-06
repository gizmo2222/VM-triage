// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { allPacks, defaultPackId, getPack } from '@content/index';
import { team } from '@content/copy/team';
import { copy } from '@content/copy/smallbiz';
import { parseSeedParam, readUrl, seedToParam } from '@skins/shared/seed';
import { HostSheet } from './HostSheet';
import { Intro, teamSheetHref } from '../screens/Intro';

/** B27: the printable team host sheet at /team/, and the Intro's link to it. */
let root: HTMLDivElement;

async function mount(search: string, node = <HostSheet />) {
  window.history.replaceState(null, '', '/team/' + search);
  root = document.createElement('div');
  document.body.appendChild(root);
  await act(() => {
    render(node, root);
  });
}

afterEach(() => {
  render(null, root);
  root.remove();
  vi.restoreAllMocks();
});

const text = () => root.textContent ?? '';
const gameLink = () => root.querySelector<HTMLAnchorElement>('.sheet__link a')!;

describe('HostSheet (B27)', () => {
  it('shows the business, the code, the full game link and the three questions', async () => {
    await mount('?b=manufacturer&s=abc12');
    const pack = getPack('manufacturer')!;
    expect(root.querySelector('.sheet__business')!.textContent).toBe(pack.meta.name);
    expect(root.querySelector('.sheet__code')!.textContent).toBe('abc12');
    const href = gameLink().getAttribute('href')!;
    expect(gameLink().textContent).toBe(href);
    const u = new URL(href);
    expect(u.pathname).toBe('/');
    expect(u.searchParams.get('b')).toBe('manufacturer');
    expect(u.searchParams.get('s')).toBe('abc12');
    expect(team.questions).toHaveLength(3);
    const asked = Array.from(root.querySelectorAll('.sheet__question')).map((p) => p.textContent);
    expect(asked).toEqual(team.questions);
    for (const step of team.runSteps) expect(text()).toContain(step);
  });

  it('picks a code when the URL has none and writes it back, so a reload keeps it', async () => {
    await mount('');
    const url = readUrl();
    expect(url.packId).toBe(defaultPackId);
    expect(url.seed).toBeDefined();
    expect(root.querySelector('.sheet__code')!.textContent).toBe(seedToParam(url.seed!));
    expect(window.location.pathname).toBe('/team/');
  });

  it('falls back to the default business for an unknown one', async () => {
    await mount('?b=bakery&s=7');
    expect(root.querySelector('.sheet__business')!.textContent).toBe(getPack(defaultPackId)!.meta.name);
    expect(readUrl().packId).toBe(defaultPackId);
  });

  it('changes the business from the picker and keeps the code', async () => {
    await mount('?b=dental&s=7');
    const select = root.querySelector<HTMLSelectElement>('#team-business')!;
    expect(select.options).toHaveLength(allPacks.length);
    await act(() => {
      select.value = 'ecommerce';
      select.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(root.querySelector('.sheet__business')!.textContent).toBe(getPack('ecommerce')!.meta.name);
    expect(new URL(gameLink().href).searchParams.get('b')).toBe('ecommerce');
    expect(readUrl()).toEqual({ packId: 'ecommerce', seed: parseSeedParam('7') });
  });

  it('links to the card deck for the chosen business (B44)', async () => {
    await mount('?b=dental&s=7');
    const link = () => Array.from(root.querySelectorAll('a')).find((a) => a.textContent === team.deckLink)!;
    expect(link().getAttribute('href')).toBe('/deck/?b=dental');
    expect(link().closest('.no-print')).not.toBeNull();
    const select = root.querySelector<HTMLSelectElement>('#team-business')!;
    await act(() => {
      select.value = 'ecommerce';
      select.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(link().getAttribute('href')).toBe('/deck/?b=ecommerce');
  });

  it('prints from the button', async () => {
    await mount('?b=dental&s=7');
    // happy-dom has no window.print; stand one in for the browser's.
    const realPrint = window.print;
    const print = vi.fn();
    window.print = print;
    try {
      const button = Array.from(root.querySelectorAll('button')).find((b) => b.textContent === team.print)!;
      await act(() => button.click());
      expect(print).toHaveBeenCalledOnce();
    } finally {
      window.print = realPrint;
    }
  });

  it('marks the picker, button and chrome as screen-only', async () => {
    await mount('?b=dental&s=7');
    const noPrint = Array.from(root.querySelectorAll('.no-print'));
    expect(noPrint.some((el) => el.querySelector('select'))).toBe(true);
    expect(noPrint.some((el) => el.querySelector('button'))).toBe(true);
    expect(noPrint.some((el) => el.matches('footer'))).toBe(true);
    expect(gameLink().closest('.no-print')).toBeNull();
  });
});

describe('Intro team link (B27)', () => {
  it('points at the team sheet for the chosen business', async () => {
    await mount('', <Intro packs={allPacks} packId="dental" seed={7} onStart={() => {}} />);
    const link = () => Array.from(root.querySelectorAll('a')).find((a) => a.textContent === copy.intro.teamLink)!;
    expect(link().getAttribute('href')).toBe(teamSheetHref('dental'));
    expect(teamSheetHref('dental')).toBe('/team/?b=dental');
    const picker = Array.from(root.querySelectorAll<HTMLButtonElement>('.picker')).find((b) =>
      b.textContent?.includes(getPack('manufacturer')!.meta.name),
    )!;
    await act(() => picker.click());
    expect(link().getAttribute('href')).toBe('/team/?b=manufacturer');
  });
});
