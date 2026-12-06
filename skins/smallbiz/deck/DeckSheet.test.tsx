// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { allPacks, defaultPackId, getPack } from '@content/index';
import { copy } from '@content/copy/smallbiz';
import { deck } from '@content/copy/deck';
import { JARGON } from '@content/__tests__/jargon';
import { DeckSheet } from './DeckSheet';

/** B44: the printable card deck at /deck/. */
let root: HTMLDivElement;

async function mount(search: string) {
  window.history.replaceState(null, '', '/deck/' + search);
  root = document.createElement('div');
  document.body.appendChild(root);
  await act(() => {
    render(<DeckSheet />, root);
  });
}

afterEach(() => {
  render(null, root);
  root.remove();
  vi.restoreAllMocks();
});

const cards = () => Array.from(root.querySelectorAll<HTMLElement>('.dcard'));

describe('DeckSheet (B44)', () => {
  for (const pack of allPacks.filter((p) => p.ready)) {
    it(`${pack.id}: one card per base finding with the right cost`, async () => {
      await mount(`?b=${pack.id}`);
      expect(pack.findings).toHaveLength(30);
      expect(cards()).toHaveLength(30);
      cards().forEach((card, i) => {
        const f = pack.findings[i]!;
        expect(card.querySelector('.dcard__cost')!.textContent).toBe(copy.round.cost(f.fixCost));
        expect(card.querySelector('.dcard__headline')!.textContent).toBe(f.headline ?? f.plainTitle);
        const badge = card.querySelector('.dcard__badge');
        expect(!!badge).toBe(f.compliance);
        expect(card.textContent, card.textContent ?? '').not.toMatch(JARGON);
        expect(card.textContent).not.toContain(f.techTitle);
      });
    });
  }

  it('reads the points per quarter and the quarters from the pack', async () => {
    await mount('?b=manufacturer');
    const c = getPack('manufacturer')!.config;
    const how = root.querySelector('.deck__steps')!.textContent!;
    expect(how).toContain(`${c.capacityPerRound} points`);
    expect(how).toContain(`${c.rounds} quarters`);
  });

  it('falls back to the default business and links to the game with b', async () => {
    await mount('?b=bakery');
    expect(root.textContent).toContain(getPack(defaultPackId)!.meta.name);
    const play = root.querySelector<HTMLAnchorElement>('.deck__play a')!;
    expect(play.textContent).toBe(deck.playLink(getPack(defaultPackId)!.meta.name));
    expect(new URL(play.href).searchParams.get('b')).toBe(defaultPackId);
    expect(new URL(play.href).pathname).toBe('/');
  });

  it('changes the business from the picker and keeps b in the URL', async () => {
    await mount('?b=dental');
    const select = root.querySelector<HTMLSelectElement>('#deck-business')!;
    expect(select.options).toHaveLength(allPacks.length);
    await act(() => {
      select.value = 'ecommerce';
      select.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(cards()[0]!.querySelector('.dcard__headline')!.textContent).toBe(
      getPack('ecommerce')!.findings[0]!.headline ?? getPack('ecommerce')!.findings[0]!.plainTitle,
    );
    expect(new URL(window.location.href).searchParams.get('b')).toBe('ecommerce');
  });

  it('prints from the button and hides picker and button in print', async () => {
    await mount('?b=dental');
    const realPrint = window.print;
    const print = vi.fn();
    window.print = print;
    try {
      const button = Array.from(root.querySelectorAll('button')).find((b) => b.textContent === deck.print)!;
      await act(() => button.click());
      expect(print).toHaveBeenCalledOnce();
      expect(button.closest('.no-print')).not.toBeNull();
      expect(root.querySelector('select')!.closest('.no-print')).not.toBeNull();
      expect(root.querySelector('.deck__steps')!.closest('.no-print')).toBeNull();
    } finally {
      window.print = realPrint;
    }
  });
});
