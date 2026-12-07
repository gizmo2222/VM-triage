import type { ActiveModifier, Asset, Finding, GameEvent, Id, StrategyId } from '@engine/types';
import { TUNING } from '@engine/tuning';
import type { ScenarioMeta } from '../types';
import type { InsurerFamilyId } from '../insurer';
import type { AttackOutcome, HindsightTier } from '@engine/index';
import { SITE_TITLE } from './meta';

/**
 * Every string the smallbiz skin shows, except scenario narrative (that lives
 * in the scenario pack). No jargon anywhere in this file. Never CVE, CVSS,
 * EPSS or KEV. Short. The game is played, not read.
 */

/** The orders the small-business report compares. The engine knows more; the pro skin shows them. */
export const SMALLBIZ_STRATEGY_IDS: readonly StrategyId[] = [
  'severityFirst',
  'threatFirst',
  'assetFirst',
  'complianceFirst',
  'cheapestFirst',
  'blended',
];

export interface SortChip {
  id: StrategyId;
  label: string;
  hint: string;
}

/** Sort chips on the round screen. Blended is deliberately absent. */
export function sortChipsFor(meta: ScenarioMeta): SortChip[] {
  return [
    { id: 'severityFirst', label: 'Scariest', hint: 'Whatever sounds worst' },
    { id: 'cheapestFirst', label: 'Cheapest', hint: 'As many as possible' },
    { id: 'threatFirst', label: 'Attacked', hint: 'What criminals use right now' },
    { id: 'assetFirst', label: `${capitalise(meta.people)} data`, hint: 'The crown jewels' },
    { id: 'complianceFirst', label: 'The form', hint: meta.audit.instinct },
  ];
}

/** Names for every strategy on the report card, including the one we recommend. */
export function strategyNamesFor(meta: ScenarioMeta): Record<StrategyId, string> {
  return {
    severityFirst: 'Scariest first',
    cheapestFirst: 'Cheapest first',
    threatFirst: 'Attacked first',
    assetFirst: `${capitalise(meta.people)} data first`,
    complianceFirst: 'The form first',
    likelihoodFirst: 'Most likely to be hit first',
    ssvc: 'Attacked, exposed, critical: a decision tree',
    blended: 'Attacked, where it hurts most, this quarter',
  };
}

/** Upper-case the first letter (shared with the report's outcome line). */
export function capitalise(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** B25: a chance as "1 in N", rounded to a whole N. */
export function oneIn(p: number): number {
  return Math.max(1, Math.round(1 / p));
}

/** B25: a ratio in plain words, rounded to a whole number: "twice", "4 times". */
export function timesAs(ratio: number): string {
  const n = Math.max(1, Math.round(ratio));
  return n === 2 ? 'twice' : n === 1 ? 'just' : `${n} times`;
}

export const copy = {
  siteTitle: SITE_TITLE,
  siteSubtitle: 'Thirty problems. Five points a quarter.',

  intro: {
    pick: 'Pick a business',
    unknownPack: (businessName: string) => `That link's business isn't here, so you're at ${businessName}.`,
    comingSoon: 'Coming soon',
    premise: (itPerson: string, count: number) => `${itPerson} just handed you ${count} problems. You have five fix points a quarter.`,
    start: 'Play',
    /** Starts the week's shared code (weeklySeed): same dice for everyone until the week turns. */
    weekly: "Play this week's year",
    weeklyHint: 'Everyone who presses this gets the same dice this week.',
    /** B21: shown once the player has finished a year on this device. */
    playedHere: (n: number) => (n === 1 ? 'One year played on this device so far.' : `${n} years played on this device so far.`),
    howHeading: 'How it works',
    howItWorks: [
      'Tap a room to see what is wrong in it. Each problem costs 1 to 4 points to fix.',
      'You get 5 points a quarter. Spend them, or tap a sort chip and let it pick. The chips ignore the news at the top of each quarter. You do not have to.',
      'Press Fix. Whatever you leave open stays open, and some of it gets used against you.',
      "Cleanup after a break-in eats up to 2 of next quarter's points.",
      'Four quarters, then your year beside six other orders, same luck.',
    ],
    /** B27: link to the printable team host sheet at /team/ for the chosen business. */
    teamLink: 'Playing with your team? Print a host sheet',
    storyHeading: 'The story',
    seedHeading: 'Share code',
    seedHint: 'Same code, same luck. Send it to someone to compare.',
    /** Shown when the page was opened from a shared link with a code. The sender's number is their word, not ours. */
    challenge: 'Same year, same dice. Can you lose less?',
    friendSays: (lost: string) => `Your friend says they lost ${lost}.`,
  },

  /**
   * B40: the before-guess, between Play and the first quarter. A personal "did you change
   * your mind" moment, not a test: no answer is marked right, and the dice are never hinted.
   */
  guess: {
    heading: 'Before you start: which fix matters most?',
    lead: 'Four of your problems. Pick the one you would fix first if you could fix only one. You will see it again at the end.',
    legend: 'Which fix matters most?',
    /** One option: the room it is in and what it costs. The points never wrap apart (no-break space). */
    meta: (room: string, points: number) => `${room} · ${points === 1 ? '1\u00a0pt' : `${points}\u00a0pts`}`,
    lock: 'Lock it in',
    skip: 'Skip',
  },

  round: {
    title: (n: number, total: number, label: string) => `${label} ${n} of ${total}`,
    cash: 'Cash on hand',
    points: (left: number, total: number) => `${left} of ${total} left`,
    pointsLabel: 'Fix points',
    cleanupTag: (n: number) => `−${n} cleanup`,
    eventTag: (delta: number) => `${delta < 0 ? '−' : '+'}${Math.abs(delta)} event`,
    stillOn: (title: string) => `Still on from last quarter: ${title}`,
    panelEmpty: 'Tap a room to see what is wrong in it.',
    sortLabel: 'Pick for me',
    clear: 'Clear',
    tileOpen: (n: number) => (n === 1 ? '1 problem' : `${n} problems`),
    tilePicked: (n: number) => `${n} picked`,
    tileHit: (n: number) => (n === 1 ? 'hit once' : `hit ${n} times`),
    /** Result map: total hits, with the ones from this quarter called out. */
    tileHitRecent: (total: number, now: number) =>
      total === now
        ? now === 1
          ? 'hit this quarter'
          : `hit ${now} times this quarter`
        : `hit ${total} times, ${now} this quarter`,
    tileClean: 'all clear',
    panelTitle: (name: string, n: number) => `${name} · ${n === 1 ? '1 problem' : `${n} problems`}`,
    close: 'Close',
    cost: (points: number) => (points === 1 ? '1 pt' : `${points} pts`),
    tooExpensive: "Won't fit",
    more: (title: string) => `What does this mean: ${title}`,
    goToFix: 'Go to Fix button',
    panelClean: 'Nothing open here.',
    picksHeading: (n: number) => (n === 1 ? 'Your pick' : `Your picks (${n})`),
    remove: 'Remove',
    commit: (count: number) => (count === 0 ? 'Skip quarter' : count === 1 ? 'Fix 1' : `Fix ${count}`),
    commitHint: (left: number) => (left > 0 ? `${left} ${left === 1 ? 'point' : 'points'} unspent` : 'All points spent'),
    nothingFits: (left: number) => `${left} left. Nothing else fits.`,
    skipConfirm: 'Skip anyway',
    skipHint: (left: number) => `${left} ${left === 1 ? 'point goes' : 'points go'} unused.`,
    eventKicker: 'This quarter',
    coach: {
      tapRoom: 'Tap a room to see what is wrong in it.',
      tapProblem: 'Tap a problem to pick it. Watch your points.',
      pressFix: 'Press Fix when you are done.',
    },
  },

  reveal: {
    kicker: (label: string, n: number) => `${label} ${n}`,
    probing: 'Someone is trying the doors.',
    quiet: 'Nothing broke.',
    quietHint: 'Nobody tried the right door. This time.',
    quarterLost: (dollars: string) => `This quarter cost ${dollars}.`,
    auditPassed: 'You passed the questionnaire.',
    /** Spoken once when the reveal ends; the quiet case uses `quiet`. */
    doneSummary: (n: number, lost: string) => `${n} ${n === 1 ? 'break-in' : 'break-ins'}. This quarter cost ${lost}.`,
    breakIn: 'Break-in',
    auditFail: 'Failed',
    skip: 'Skip',
    closedFor: (days: string) => `Closed ${days}`,
    letters: (n: string, people: string) => `${n} ${people} letters`,
    auditFailed: (n: number, auditName: string, allowed = 0) =>
      `You failed ${auditName}: ${n} open ${n === 1 ? 'item' : 'items'} they asked about${allowed > 0 ? `, and they allow ${allowed}` : ''}.`,
    auditCost: (dollars: string, penalty: string) => `${dollars} ${penalty}`,
    emergencyNext: (points: number) => `Cleanup will eat ${points} of next quarter's points.`,
    /** B24: why a door was likely to be tried, strongest first. Picked by `breakInReasons`; no odds, only what the cards already show. */
    why: {
      exposed: 'open to the internet',
      warned: "this quarter's news was about it",
      used: 'criminals already use it',
      likely: 'an easy one to try',
    },
    whyLine: (parts: readonly string[]) => `Why: ${parts.join(', and ')}.`,
    next: 'Next quarter',
    finish: 'See your year',
    months: [
      ['Jan', 'Feb', 'Mar'],
      ['Apr', 'May', 'Jun'],
      ['Jul', 'Aug', 'Sep'],
      ['Oct', 'Nov', 'Dec'],
    ],
  },

  report: {
    heading: 'Your year',
    /** Outcome first. The player just watched this year; say what happened before anything else. */
    outcomeBest: (lost: string) => `You lost ${lost}. No other order did better this year.`,
    outcomeTie: (lost: string, name: string) => `You lost ${lost}, tied with ${name} for the least.`,
    outcomeBehind: (lost: string, name: string, theirs: string) => `You lost ${lost}. ${name} would have lost ${theirs}.`,
    rankLabel: (rank: number, of: number) => `${ordinal(rank)} of ${of}`,
    /** Strategy-rank line (B8): how many of the built-in orders the player's year beat outright, and how many it tied. */
    beatLine: (beat: number, of: number, tied: number) =>
      tied > 0
        ? `You beat ${beat} of the ${of} orders this year and tied ${tied}.`
        : beat === of
          ? `You beat all ${of} orders this year.`
          : beat === 0
            ? `You beat none of the ${of} orders this year.`
            : `You beat ${beat} of the ${of} orders this year.`,
    /**
     * Coverage and efficiency (B20), from engine `coverage`: how many fixes closed a door
     * that would have been used, and how many of the break-ins headed this way were stopped.
     */
    coverageLine: (fixes: number, used: number, missed: number) => {
      const headed = used + missed;
      const doors =
        fixes === 0
          ? 'You fixed nothing this year.'
          : fixes === 1
            ? used === 1
              ? 'Your one fix closed a door criminals would have used.'
              : 'Your one fix closed a door nobody tried this year.'
            : used === 0
              ? `None of your ${fixes} fixes closed a door criminals would have used.`
              : used === fixes
                ? `All ${fixes} of your fixes closed a door criminals would have used.`
                : `${used} of your ${fixes} fixes closed a door criminals would have used.`;
      const stopped =
        headed === 0
          ? 'No break-ins were headed your way.'
          : headed === 1
            ? used === 1
              ? 'You stopped the one break-in headed your way.'
              : 'The one break-in headed your way got in.'
            : used === headed
              ? `You stopped all ${headed} break-ins headed your way.`
              : used === 0
                ? `You stopped none of the ${headed} break-ins headed your way.`
                : `You stopped ${used} of the ${headed} break-ins headed your way.`;
      return `${doors} ${stopped}`;
    },
    /**
     * The record on this device (B21, skins/smallbiz/stats.ts): years finished here and the best
     * year at this business. Kept in this browser only. No streaks.
     */
    deviceLine: (standing: 'first' | 'firstHere' | 'newBest' | 'notBest', played: number, business: string, best: string) =>
      standing === 'first'
        ? 'Your first year on this device.'
        : standing === 'firstHere'
          ? `Year ${played} on this device, and your first at ${business}.`
          : standing === 'newBest'
            ? `Year ${played} on this device, and a new best at ${business}.`
            : `Year ${played} on this device. Your best at ${business} so far: lost ${best}.`,
    /** Shown after the rank when the player's picks matched a chip exactly, quarter for quarter. */
    sameAs: (name: string) => `same as ${name}`,
    /** Player style (B5): the order the player's picks were closest to, as a title and one line. See styleFor. */
    styleKicker: 'You played like',
    style: {
      severityFirst: { title: 'The Firefighter', line: 'You ran at whatever sounded worst.' },
      cheapestFirst: { title: 'The Bargain Hunter', line: 'You fixed as many as the points would stretch to.' },
      threatFirst: { title: 'The Lookout', line: 'You fixed what criminals were using right now.' },
      assetFirst: { title: 'The Vault Keeper', line: 'You guarded the crown jewels first.' },
      complianceFirst: { title: 'The Box Ticker', line: 'You fixed what the form asks about.' },
      blended: { title: 'The Strategist', line: 'You fixed what was under attack, on the things you cannot run without.' },
    },
    /** How lucky the dice were, so a good year is not mistaken for a good order, or a bad one for a bad order. */
    luckLead: (years: number, median: string) => `Play your picks again ${years} times with fresh luck and a typical year loses ${median}.`,
    luckLucky: (pct: number) => `Yours was one of the lucky ones, better than ${pct} in 100.`,
    luckRough: (pct: number) => `Yours was one of the rough ones, worse than ${pct} in 100.`,
    luckMiddle: (pct: number) => `Yours landed in the middle, better than ${pct} in 100.`,
    /** Labels on the luck strip. */
    luckTypical: 'Typical',
    luckYou: 'This year',
    luckBest: 'Luckiest',
    luckWorst: 'Unluckiest',
    luckAlt: (years: number, best: string, worst: string, median: string, yours: string) =>
      `${years} replays of this year, from ${best} at the luckiest to ${worst} at the unluckiest. A typical one loses ${median}. Yours lost ${yours}.`,
    fixesToggleYou: 'Show what you fixed',
    fixesToggle: (name: string) => `Show what ${name} fixed`,
    fixesNone: 'Nothing',
    quarterShort: (n: number) => `Q${n}`,
    totals: {
      lost: 'Lost',
      daysClosed: 'Days closed',
      letters: 'Letters sent',
      passed: 'Passed',
      failed: 'Failed',
      none: 'Not this year',
      breakIns: 'Break-ins',
    },
    /**
     * B26: which of the player's fixes match questions a cyber insurance form commonly asks,
     * grouped by `insurerYear` (content/insurer.ts). Never claims acceptance, discounts or premiums.
     */
    insurer: {
      heading: 'What an insurer would ask about your year',
      summary: (fixed: number, total: number) =>
        total === 0
          ? "Nothing on this year's list is a common insurance form question."
          : fixed === total
            ? `Insurance forms commonly ask about ${total} of the problems you had. You fixed all of them.`
            : fixed === 0
              ? `Insurance forms commonly ask about ${total} of the problems you had. You fixed none of them.`
              : `Insurance forms commonly ask about ${total} of the problems you had. You fixed ${fixed}.`,
      toggle: 'Show the questions',
      families: {
        mfa: 'A second check when logging in',
        backup: 'Backups kept apart and tested',
        remote: 'Remote access locked down',
        updates: 'Software kept up to date',
        training: 'Staff trained to spot scams',
        av: 'Virus protection switched on',
        segmentation: 'Networks kept apart',
        access: 'Admin rights only for who needs them',
        passwords: 'Strong passwords, not shared',
        encryption: 'Laptops and connections encrypted',
        payments: 'Card payments handled safely',
        other: 'Other things the form asks about',
      } satisfies Record<InsurerFamilyId, string>,
      status: (fixed: number, total: number) =>
        fixed === total
          ? total === 1
            ? 'Fixed'
            : `Fixed all ${total}`
          : fixed === 0
            ? total === 1
              ? 'Not fixed'
              : `Fixed none of ${total}`
            : `Fixed ${fixed} of ${total}`,
      finePrint:
        "These are common questions on insurance forms, not any one insurer's. Every insurer asks its own, and this game cannot say whether any insurer would accept your answers.",
    },
    /**
     * B39: hindsight labels from engine `hindsight`. A plain verdict per problem, never a score,
     * never the hidden dice. Never name the decision tree the rule comes from.
     */
    hindsight: {
      heading: 'Looking back',
      explain:
        'A simple rule that reads only what the cards showed (open to the internet, criminals already use it, how easy it is to try, how important the room is) would have labelled your problems like this.',
      labels: { 3: 'Fix now', 2: 'Soon', 1: 'Watch', 0: 'Leave' } satisfies Record<HindsightTier, string>,
      /** `total` problems labelled Fix now, `fixed` of them fixed, `first` of those in the first quarter. */
      summary: (total: number, fixed: number, first: number) => {
        if (total === 0) return 'A simple rule would have called none of your problems Fix now.';
        const lead = `A simple rule would have called ${total === 1 ? '1 problem' : `${total} problems`} Fix now.`;
        if (fixed === 0) return `${lead} ${total === 1 ? 'You did not fix it.' : 'You fixed none of them.'}`;
        const did = total === 1 ? 'You fixed it' : fixed === total ? 'You fixed all of them' : `You fixed ${fixed} of them`;
        const early =
          first === 0 ? '' : first === fixed ? (fixed === 1 ? ', in your first quarter' : ', all in your first quarter') : `, ${first} in your first quarter`;
        return `${lead} ${did}${early}.`;
      },
      toggle: 'Show every problem',
      count: (n: number) => (n === 1 ? '1 problem' : `${n} problems`),
      empty: 'None this year',
      /** One problem's year: a break-in outranks everything, then the quarter it was fixed. */
      status: (fixedRound: number | undefined, brokenInto: boolean): string =>
        brokenInto ? 'broken into' : fixedRound !== undefined ? `fixed in your ${ordinal(fixedRound)} quarter` : 'left open',
    },
    /** B40: the before-guess asked again, only when the player made one before quarter 1. */
    guessAgain: {
      heading: 'Which fix matters most, now?',
      before: (title: string) => `Before the year you picked ${title}.`,
      /** What the year did to one of the four: a break-in outranks a fix. */
      status: (fixedRound: number | undefined, brokenRound: number | undefined): string =>
        brokenRound !== undefined
          ? `broken into in your ${ordinal(brokenRound)} quarter`
          : fixedRound !== undefined
            ? `fixed in your ${ordinal(fixedRound)} quarter`
            : 'left open and never hit',
      ask: 'Knowing how the year went, which would you pick now?',
      changed: (first: string, second: string) => `You changed your mind: ${first}, then ${second}.`,
      stuck: (title: string) => `You stuck with ${title}.`,
      note: "There is no right answer here, only what this year's dice did. Another year would roll them differently.",
    },
    /**
     * B48: the year from the other side, from engine `attackerView`. An optional screen behind a
     * button on the report. Never the odds, the dice or a percentage: only what they tried and how it went.
     */
    attacker: {
      open: 'See the year from the other side',
      heading: 'The year from the other side',
      intro: 'The same year, seen by the people trying your doors. Each quarter they start with the easiest door.',
      /** The one-line count: distinct doors the player fixed that were later tried, and the year's break-ins. */
      count: (locked: number, gotIn: number) => {
        const lockedLine =
          locked === 0
            ? 'None of the doors you locked were tried.'
            : `You locked ${locked === 1 ? '1 door' : `${locked} doors`} they later tried.`;
        const inLine = gotIn === 0 ? 'They never got in.' : gotIn === 1 ? 'They got in once.' : `They got in ${gotIn} times.`;
        return `${lockedLine} ${inLine}`;
      },
      quarter: (label: string, n: number) => `${label} ${n}`,
      tags: { blocked: 'Locked', 'got-in': 'Got in', 'close-call': 'Nearly' } satisfies Record<AttackOutcome, string>,
      blocked: (fixedRound: number, round: number) =>
        fixedRound === round
          ? 'They tried it. It was locked: you fixed it this quarter.'
          : `They tried it. It was locked: you fixed it in your ${ordinal(fixedRound)} quarter.`,
      gotIn: 'They got in through it.',
      closeCall: 'They tried it and nearly got in.',
      /** Close calls past the cap of two a quarter, folded into one line. */
      moreClose: (n: number) => (n === 1 ? 'And 1 more near miss.' : `And ${n} more near misses.`),
      quiet: 'They found nothing worth trying.',
      back: 'Back to your year',
    },
    compareHeading: 'Same problems. Same luck. Different order.',
    compareHint: 'How the year would have gone with each order. Shorter bar is better.',
    ordersMore: (n: number) => (n === 1 ? 'Show the other order' : `Show the other ${n} orders`),
    ordersFewer: 'Show fewer orders',
    you: 'You',
    /** The bar for the recommended order carries the brand name; the chip's plain description sits under it. */
    flintscopeBar: 'FlintScope order',
    bestTag: 'Best',
    tiedBestTag: 'Tied best',
    tiedTag: 'Tied',
    longRunHeading: 'One year is luck',
    longRun: (years: number, best: string, bestAvg: string, second: string, secondAvg: string, worst: string, worstAvg: string) =>
      `Across ${years} years with different luck, ${best} loses the least: ${bestAvg} a year on average, against ${secondAvg} for ${second} and ${worstAvg} for ${worst}.`,
    longRunPending: (years: number) => `Playing the same orders through ${years} more years…`,
    flintscopeOrder: 'the FlintScope order',
    lesson: "You can't fix everything. The order is the whole game.",
    lessonDetail:
      'Any single year can go either way. Over many years, the order that wins fixes what is being attacked right now, on the things you cannot run without, and changes its mind when the news changes. The chips never read the news. You can.',
    afterKicker: 'Again, or pass it on',
    imageMake: 'Make the picture',
    imageBusy: 'Drawing',
    imageSave: 'Save or share the picture',
    imageHint: 'On a phone, you can also press and hold the picture to save it.',
    imageFailed: 'The picture could not be drawn in this browser.',
    imageAlt: (business: string, rank: string, style: string) =>
      `Your year at ${business}: ${rank}, played like ${style}, with the cost of each order as a bar chart.`,
    shareHeading: 'Share this game',
    copyLink: 'Copy link',
    copied: 'Copied',
    /** The result as one line of plain text, for chats that drop pictures. Spoiler-free: no finding names. */
    copyResult: 'Copy result as text',
    resultQuarter: (n: number, breakIns: number) =>
      `Q${n} ${breakIns === 0 ? 'safe' : breakIns === 1 ? '1 break-in' : `${breakIns} break-ins`}`,
    resultLine: (business: string, lost: string, rank: string, style: string, quarters: string[], url: string) =>
      `What First, ${business}: I lost ${lost} this year (${rank}, ${style}). ${quarters.join(' · ')}. Same dice for you: ${url}`,
    replaySame: 'Same code, lose less',
    replayNew: 'New year, new luck',
    replayOther: 'Different business',
  },

  /** B25: how the dice work, in plain words. Every figure comes from TUNING, so it stays true when tuning changes. Never a card's own odds. */
  dice: {
    heading: 'How the dice work',
    lines: [
      `Every door you leave open gets a roll each quarter. An easy one, open to the internet, is tried about 1 in ${oneIn(TUNING.baseRate)} quarters.`,
      `A door open to the internet is about ${timesAs(TUNING.exposureFactor.exposed / TUNING.exposureFactor.internal)} as likely to be tried as one only reachable from inside.`,
      `One that criminals already use is about ${timesAs(TUNING.knownExploitedMultiplier)} as likely to be tried.`,
      'The news at the top of a quarter can make some doors likelier for a while.',
      'The dice are rolled once, when the year starts, and every order in the comparison faces the same dice.',
      'So one year is still mostly luck. The report plays your picks again with fresh luck, and every order through many more years, to show the order, not the dice.',
    ],
  },

  a11y: {
    skipToContent: 'Skip to content',
    map: 'Rooms in your business',
  },
} as const;

export type StyleCopy = { readonly title: string; readonly line: string };

/** The style title and line for an order. Orders the small-business report does not compare fall back to the blended one. */
export function styleFor(id: StrategyId): StyleCopy {
  const styles: Partial<Record<StrategyId, StyleCopy>> = copy.report.style;
  return styles[id] ?? copy.report.style.blended;
}

/** 1st, 2nd, 3rd, 4th ... for the rank line and the share image. */
export function ordinal(n: number): string {
  const r = n % 100;
  if (r >= 11 && r <= 13) return `${n}th`;
  return `${n}${['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
}

export type BreakInReason = keyof typeof copy.reveal.why;

/** Visible likelihood at or above this reads as "an easy one to try". A wording threshold, not a balance constant. */
export const LIKELY_DOOR = 0.5;

/** Strongest first, by how much each one raises the odds in the engine (exposure, event boost, already used), then the card's own likelihood. */
const REASON_ORDER: readonly BreakInReason[] = ['exposed', 'warned', 'used', 'likely'];

/**
 * The one or two strongest reasons a broken-into door was likely to be tried,
 * from what the player could see: the room's exposure, this quarter's event,
 * whether criminals already use it (on the card or flagged by an event), and
 * the card's likelihood. Never the hidden dice. Empty when none applies. Pure.
 */
export function breakInReasons(
  finding: Finding,
  asset: Asset | undefined,
  modifiers: readonly ActiveModifier[],
  flagged: ReadonlySet<Id> = new Set(),
): BreakInReason[] {
  const has: Record<BreakInReason, boolean> = {
    // B49: a door you can only open in person (tagged `physical`) is never "open to the internet", whatever its room.
    exposed: asset?.internetExposed === true && !finding.tags.includes('physical'),
    warned: modifiers.some(
      (m) => m.effect.kind === 'likelihoodBoost' && m.effect.multiplier > 1 && finding.tags.includes(m.effect.tag),
    ),
    used: finding.knownExploited || flagged.has(finding.id),
    likely: finding.likelihood >= LIKELY_DOOR,
  };
  return REASON_ORDER.filter((r) => has[r]).slice(0, 2);
}

/** The "Why: ..." line for a break-in card, or undefined when no reason applies (the card then shows no line). */
export function breakInWhy(
  finding: Finding,
  asset: Asset | undefined,
  modifiers: readonly ActiveModifier[],
  flagged?: ReadonlySet<Id>,
): string | undefined {
  const reasons = breakInReasons(finding, asset, modifiers, flagged);
  return reasons.length ? copy.reveal.whyLine(reasons.map((r) => copy.reveal.why[r])) : undefined;
}

/** Findings that events drawn so far put on the "already used" list (packs flag them mid-year). Pure. */
export function flaggedByEvents(events: readonly GameEvent[], drawn: readonly (Id | undefined)[]): Set<Id> {
  const ids = new Set(drawn);
  const out = new Set<Id>();
  for (const e of events) {
    if (!ids.has(e.id)) continue;
    for (const eff of e.effects) if (eff.kind === 'markKnownExploited') out.add(eff.findingId);
  }
  return out;
}
