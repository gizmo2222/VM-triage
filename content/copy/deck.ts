/**
 * B44: the printable card deck at /deck/. One card per problem in a business,
 * to lay out on a table and argue over. Plain words, no jargon; the card
 * faces reuse the game's own strings (copy.round.cost, the pack's headlines).
 */
export const deck = {
  /** The browser tab. */
  pageTitle: 'What First · Card deck',
  eyebrow: 'What First, on paper',
  heading: 'The card deck',
  lead: (cards: number, business: string) =>
    `${cards} cards, one for each problem at ${business}. Print them, cut them out, lay them on a table.`,
  backToGame: 'Back to the game',

  pickLabel: 'Business',
  comingSoon: 'coming soon',
  print: 'Print or save as PDF',
  printHint: 'In the print dialog, choose "Save as PDF" to keep a copy. Pick the business first.',

  howHeading: 'How to use this deck',
  howSteps: (points: number, quarters: number) => [
    'Lay all the cards out where everyone can see them.',
    `Each person gets ${points} points to spend in a quarter. A card shows what it costs to fix.`,
    'Pick what you would fix first, then say why. Expect to disagree.',
    `A year has ${quarters} quarters. Pick again each quarter, with the problems you left open.`,
    'Then play the same year online to see what the dice do to the problems you left.',
  ],
  playLink: (business: string) => `Play ${business} online`,

  cardsHeading: 'The cards',
  cardCount: (n: number) => `${n} cards`,
  roomLabel: 'Where',
  cardLabel: (n: number, total: number) => `Card ${n} of ${total}`,

  footer: 'What First is a free game from FlintScope. Nothing you do on this page leaves your browser.',
};
