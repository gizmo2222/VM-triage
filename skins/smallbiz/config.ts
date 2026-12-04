/**
 * Things the site owner changes without touching game code.
 * The CTA panel at the end of the report card reads from here.
 *
 * Facts below come from the FlintScope brief and the product pages. Prices,
 * file lists and credentials must match flintscope.com exactly.
 */

/**
 * Tags a link out to FlintScope with where the click came from, so FlintScope's
 * own analytics can count which button and business sent a visit (B3).
 * Only these two tags are added; the game itself still makes no network calls.
 * `utm_content` is the button, plus the business when there is one.
 */
export function tagLink(url: string, button: string, packId?: string): string {
  const u = new URL(url);
  u.searchParams.set('utm_source', 'whatfirst');
  u.searchParams.set('utm_content', packId ? `${button}-${packId}` : button);
  return u.toString();
}

export const cta = {
  /** Small line above the heading. */
  kicker: 'From FlintScope',
  heading: 'The real list, for your real business',
  body:
    'The Security Starter is the eighteen-step version of what you just played: plain English, in the order that matters, with the free steps first. It comes with a printable wallchart, a progress tracker, and a tab of ready answers for the insurance questionnaire. One-time, no subscription.',
  buttonLabel: 'Get the Security Starter, $49',
  /** Configurable link. Opens in the same tab. The report adds UTM tags with `tagLink` (`starter-<pack>`). */
  url: 'https://flintscope.gumroad.com/l/starter',
  /** A no-cost path under the button. Null hides it. */
  secondary: {
    text: 'Not ready to spend anything? Start with the Free Six: the six steps that stop the scams that actually hit small businesses.',
    linkLabel: 'Get the Free Six one-pager',
    /** Tagged `free-six-<pack>` by the report. */
    url: 'https://flintscope.com/FlintScope-Free-The-Free-Six.pdf',
  } as { text: string; linkLabel: string; url: string } | null,
  /** Optional fine print under the button. Empty string hides it. */
  finePrint:
    'Written by Nick Strupp, CISSP, who built and ran vulnerability management for more than 5,000 applications at Accenture. The link tells FlintScope only that you came from this game and which business you played.',
  /**
   * Names the break-in that cost the most this year (B6). Shown in every mood
   * when there was one. It names the miss only: it does not claim which
   * Starter step covers it.
   */
  worstMiss: (title: string, cost: string) => `Your costliest miss this year: ${title}, at ${cost}.`,
  /**
   * After a rough year (most replays went better) or a failed audit, the panel
   * moves above the replay buttons and the Starter leads (B6). Only the heading
   * changes; the body, button and Free Six line are the ones above.
   */
  rough: {
    heading: 'After a year like that, start with the real list',
  },
  /**
   * After a lucky year (most replays went worse) the Free Six leads and the
   * Starter becomes the line under the button (B6). Needs `secondary`; with it
   * set to null the panel stays as above.
   */
  lucky: {
    heading: 'Lucky this time. Make the next year less about luck',
    body: 'Most replays of this year went worse than yours. The Free Six costs nothing: six steps that stop the scams that actually hit small businesses.',
    starterText: 'Want the whole list, in order? The Security Starter has all eighteen steps. One-time, $49.',
    starterLinkLabel: 'See the Security Starter',
  },
};

/** Shown in the page footer. */
export const footer = {
  line: 'Built by FlintScope. No accounts. Your games and your record stay on this device, and nothing leaves your browser; links to FlintScope say only that you came from here.',
  /** Link back to the main site, tagged `footer` by App. Null hides it. */
  homeLink: { label: 'Back to flintscope.com', href: 'https://flintscope.com/' } as { label: string; href: string } | null,
  /** Set to a { label, href } once the practitioner skin exists. Null hides the link. */
  proLink: null as { label: string; href: string } | null,
};
