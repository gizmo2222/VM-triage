import { copy } from './smallbiz';

/**
 * What a pasted link shows: the page description and the Open Graph and
 * Twitter card text. Crawlers do not run JavaScript, so this is one fixed card
 * for the whole game; a `?b=` or `?s=` link shares the same card.
 * build/meta.ts writes these into index.html. No jargon here either.
 */
export const pageMeta = {
  title: copy.siteTitle,
  description: 'Thirty problems, five fix points a quarter. A five-minute game about the order you fix things in.',
  /** Shorter line for the card under the title. */
  cardDescription: 'Thirty problems, five fix points a quarter, and a year of dice. Which do you fix first?',
  imageAlt: 'What First: thirty problems, five fix points a quarter. A five-minute game from FlintScope.',
  siteName: 'FlintScope',
};
