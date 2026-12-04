import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { cta } from '../config';
import { CtaPanel } from './CtaPanel';

const starterHref = 'href="https://flintscope.gumroad.com/l/starter?utm_source=whatfirst&amp;utm_content=starter-dental"';
const freeHref = 'utm_source=whatfirst&amp;utm_content=free-six-dental"';
/** Which link the brass button carries. */
const buttonHref = (html: string) => /class="btn btn--brass" href="([^"]+)"/.exec(html)?.[1] ?? '';

describe('CtaPanel (B6)', () => {
  it('leads with the Free Six after a lucky year, Starter underneath', () => {
    const html = render(<CtaPanel mood="lucky" packId="dental" />);
    expect(html).toContain(cta.lucky.heading);
    expect(buttonHref(html)).toContain('utm_content=free-six-dental');
    expect(html).toContain(cta.secondary!.linkLabel);
    expect(html).toContain(cta.lucky.starterLinkLabel);
    expect(html).toContain(starterHref);
    expect(html).not.toContain(cta.buttonLabel);
  });

  it('leads with the Starter after a rough year, with its own heading', () => {
    const html = render(<CtaPanel mood="rough" packId="dental" />);
    expect(html).toContain(cta.rough.heading);
    expect(buttonHref(html)).toContain('utm_content=starter-dental');
    expect(html).toContain(cta.buttonLabel);
    expect(html).toContain(freeHref);
  });

  it('stays as it was in a middle year', () => {
    const html = render(<CtaPanel mood="middle" packId="dental" />);
    expect(html).toContain(cta.heading);
    expect(html).toContain(cta.body);
    expect(buttonHref(html)).toContain('utm_content=starter-dental');
  });

  it('names the worst miss when there was one, and not otherwise', () => {
    const worst = { title: 'The front-desk PC still takes any password', cost: '$12,000' };
    for (const mood of ['lucky', 'middle', 'rough'] as const) {
      expect(render(<CtaPanel mood={mood} packId="dental" worst={worst} />)).toContain(cta.worstMiss(worst.title, worst.cost));
      expect(render(<CtaPanel mood={mood} packId="dental" />)).not.toContain('class="cta__miss"');
    }
  });

  it('keeps one heading id and the fine print in every mood', () => {
    for (const mood of ['lucky', 'middle', 'rough'] as const) {
      const html = render(<CtaPanel mood={mood} packId="dental" />);
      expect(html.split('id="cta-title"').length).toBe(2);
      expect(html).toContain('class="small cta__fine"');
    }
  });
});
