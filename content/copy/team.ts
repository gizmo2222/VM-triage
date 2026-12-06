/**
 * B27: the "Play it as a team" host sheet at /team/. One code, one screen, a
 * room that agrees each quarter's picks out loud, then three questions. Plain
 * words, no jargon (content/__tests__/copy.test.ts checks every string).
 */
export const team = {
  /** The browser tab and the printed page header. */
  pageTitle: 'What First · Team host sheet',
  eyebrow: 'What First, as a team',
  heading: 'Play it as a team',
  lead: 'One game on one screen, about 15 minutes. Everyone sees the same problems and the same dice.',
  backToGame: 'Back to the game',

  pickLabel: 'Business',
  comingSoon: 'coming soon',
  print: 'Print this sheet',
  printHint: 'It fits on one page. Pick the business first.',

  businessLabel: 'Business',
  codeLabel: 'Year code',
  linkLabel: 'Game link',
  linkHint: 'Open this link on the shared screen. The same link gives the same dice every time.',

  runHeading: 'How to run it (about 15 minutes)',
  runSteps: [
    'Put the game on one screen the whole room can see. One person clicks; nobody else needs a device.',
    'Open the link, read the story out loud, then press Play.',
    'Each quarter, look at the problems together and agree out loud what to fix with the five points. Two or three minutes is enough.',
    'The person at the screen makes the agreed picks and presses Fix. Watch what gets used against you.',
    'After four quarters, read the report card together, then talk through the questions below.',
  ],

  debriefHeading: 'Talk it through (about 5 minutes)',
  questions: [
    'What did we fix first, and why?',
    'Which break-in surprised us?',
    'What is the one thing we would fix at our real business this month?',
  ],

  /** B44: link from the host sheet to the printable cards, for the chosen business. */
  deckLink: 'Want the problems on paper? Print the card deck',

  footer: 'What First is a free game from FlintScope. Nothing you do on this page leaves your browser.',
};
