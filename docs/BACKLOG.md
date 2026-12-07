# Backlog

Shared ledger for `/backlog`. Every session reads this file first and writes to it last. Built 2026-12-04 from the Deferred list in [overhaul-state.md](overhaul-state.md), the deferred and risky rows of [overhaul-findings.md](overhaul-findings.md), the top ten in [overhaul-summary.md](overhaul-summary.md), the open notes in [SWEEP-2026-11.md](SWEEP-2026-11.md) and the ranked features in [research.md](research.md) (`#n` is the research row number).

Each batch works on `backlog/<id>` cut from `main`, merges back with `--no-ff`, and pushes. No release or deploy from a batch: the FlintScope site repo deploys `main`.

Size: S under an hour, M a session, L several sessions. Value: 3 high, 1 low. Status: todo, done, blocked, needs-decision.

| id | item | source | size | value | status |
|---|---|---|---|---|---|
| B1 | Copy-as-text result line next to the share picture: year's cost, one labelled symbol per quarter, seed link | research #2; summary 2 | S | 3 | done 2026-12-04 |
| B2 | Challenge framing when a shared seed link is opened ("Same year, same dice. Can you lose less?"), sender's score shown only as "your friend says" | research #3; summary 3 | S | 3 | done 2026-12-04 |
| B3 | UTM tags on the CTA, Free Six and footer links (`utm_source=whatfirst`, `utm_content` per button and pack) in skins/smallbiz/config.ts; update the "no tracking parameters" comment and the privacy line to say what the tag does | research #6; summary 4 | S | 3 | done 2026-12-04 |
| B4 | Open Graph and Twitter tags in index.html with one fixed 1200x630 PNG for the game (absolute URL built from `BASE_PATH`); CSP unchanged | research #1; summary 1 | M | 3 | done 2026-12-04 |
| B5 | Player-style title on the report and share picture, from the instinct nearest the player's picks; copy in `content/`, jargon-free | research #4; summary 5 | M | 3 | done 2026-12-04 |
| B6 | Outcome-tied CTA: lead with the Free Six after a lucky year, the Starter after a bad one or a failed audit, and name the worst miss; after a bad year the CTA sits above the replay buttons (B15) | research #5; summary 6; B15 | M | 3 | done 2026-12-04 |
| B7 | Keep the game on Back and Reload: sessionStorage (try/catch for private windows) or a history entry per screen | research #8; SWEEP 15; summary 7 | M | 3 | done 2026-12-04 |
| B8 | Strategy-rank line on the report: "You beat 4 of 6 playbooks this year" | research #14 | S | 2 | done 2026-12-04 |
| B9 | Round cash pile starts where the reveal ended instead of replaying last quarter's loss (`cashPrev`) | SWEEP 8 | S | 2 | done 2026-12-04 |
| B10 | Result map marks the tiles hit this quarter, not just ever | findings phase 6 deferred | S | 2 | done 2026-12-04 |
| B11 | Run the long-run simulation after first paint (first report blocks 100-200 ms on slow phones) | findings phase 6 deferred | S | 2 | done 2026-12-04 |
| B12 | Report on a phone: collapse "How the other orders did" (report is about 4,000 px long) | SWEEP 7 | S | 2 | done 2026-12-04 |
| B13 | `RoundResult.test` fakes an audit pass; pin a seed that really passes now that `auditAllowance` exists | state Deferred, balance and tests | S | 2 | done 2026-12-04 |
| B14 | One jargon regex shared by packs.test.ts L7, smallbiz screens.test.tsx L17 and copy.test.ts L210; fix any copy the tighter regex catches | findings phase 5 risky | S | 2 | done 2026-12-04 |
| B15 | Move the FlintScope CTA above the replay buttons on the report | findings phase 6 deferred; state Deferred | S | 2 | folded into B6 (Nick, 2026-12-04): CTA first only after a bad year |
| B16 | "This week's year" seed button on the small-business intro: a weekly UTC seed next to `dailySeed` in skins/shared/seed.ts (Nick chose weekly, 2026-12-04) | research #7; summary 9 | S | 2 | done 2026-12-04 |
| B17 | "Questions about your result?" mailto link prefilled with the seed and year cost | research #13 | S | 2 | needs-decision: parked until Nick gives an address (config.ts has none) |
| B18 | Outbound email capture for the Free Six (a link to a hosted form or a Gumroad free product, never an embed) | research #12; summary 10 | S | 2 | won't do (Nick, 2026-12-04): not now; the Free Six PDF link already works |
| B19 | Server-log counts and an optional same-origin `done.gif` beacon on the report | research #23; summary 10 | S | 2 | won't do here (Nick, 2026-12-04): server-log counts only, outside this repo; no beacon |
| B20 | Coverage and efficiency line on the report ("4 of your 20 fixes hit something that got used") | research #16 | M | 2 | done 2026-12-04 |
| B21 | Local "games played" and "best year" in localStorage, no streaks; adjust the footer wording | research #9 | M | 2 | done 2026-12-04 |
| B22 | Reveal on a phone: Skip in the header next to the cash pile, break-in cards and Next above the fold | SWEEP 4 and 12 | M | 2 | done 2026-12-04 |
| B23 | Asset panel on a phone: bottom sheet or inline under the tapped row, instead of below the map | SWEEP 2 | M | 2 | done 2026-12-04 |
| B24 | A "why" line per break-in in the reveal (exposed to the internet, attackers already using it) | research #17 | M | 2 | done 2026-12-04 |
| B25 | "How the dice work" page or section, plain words, no jargon | research #15 | M | 2 | done 2026-12-04 |
| B26 | Insurer framing on the report: which of the player's fixes match common questionnaire controls; never claim an insurer accepts anything | research #11 | M | 2 | done 2026-12-04 |
| B27 | "Play it as a team" printable host sheet as a print-stylesheet page (one seed, three debrief questions); role prompts (#22) would build on it (Nick approved, 2026-12-04) | research #10, #22; summary 9 | M | 2 | done 2026-12-04 |
| B28 | Event slip summary wraps under 560 px instead of truncating | findings phase 6 deferred | S | 1 | done 2026-12-04 |
| B29 | Duplicate coach and empty-panel text on desktop when nothing is selected | findings phase 6 deferred | S | 1 | done 2026-12-04 |
| B30 | Small-business clean-ups: `Grade` thresholds out of smallbiz copy, local `capitalise` in ReportCard.tsx, `KIND_ICON` pack ids into `ScenarioMeta` | findings phase 5 risky | S | 1 | done 2026-12-04 |
| B31 | Pro clean-ups: `roundLabel` render or drop, `MISS = 0.2` and the ±0.3 note read from TUNING, copy-link logic shared in skins/shared with its 2 s timer cleared on unmount | findings phase 5 risky | S | 1 | done 2026-12-04 |
| B32 | Share the alias block between vite.config.ts, vitest.config.ts and tsconfig.json without pulling the CSP plugin into tests | findings phase 5 risky | S | 1 | done 2026-12-05 |
| B33 | vite.config.ts imports `./build/csp` without an extension; add it and confirm the FlintScope build still works | findings phase 6 config | S | 1 | done 2026-12-05 |
| B34 | CI hardening: `npm ci --ignore-scripts`, a Dependabot config for github-actions, actions v5 to v7 (keep SHA pins and build/ci.test.ts) | state Deferred, balance and tests | S | 1 | done 2026-12-05 |
| B35 | Playtest review of the longest rounds with `?fix=` and `?auto=` links; write what drags into docs | research #24 | S | 1 | done 2026-12-05 |
| B36 | Pro `cheapestFirst` leaves 3-4 points unused a sprint (greedy `pickUnderCapacity` stalls) | state Deferred; findings phase 7 | S | 1 | done 2026-12-05 |
| B37 | `debug=1` works in production builds (skins/shared/playtest.ts) | state Deferred; findings phase 4 | S | 1 | won't do (Nick, 2026-12-04): keep `debug=1`; it shows only the player's own odds |
| B38 | Drop whichever of `playerRank`, `bestStrategy`, `worstStrategy`, `GameState.scenarioId` are still unread after B8; keep the engine barrel as is (Nick, 2026-12-04) | findings phase 5 risky | S | 1 | done 2026-12-05 |
| B39 | Hindsight labels on the report: Fix now / Soon / Watch / Leave, no SSVC names | research #18 | M | 1 | done 2026-12-05 |
| B40 | Before-and-after guess: "Which fix matters most?" before quarter 1 and again on the report | research #19 | M | 1 | done 2026-12-05 |
| B41 | Font weight trim (four Plex files) and metric-matched fallbacks to cut layout shift | findings phase 6 deferred | M | 1 | done 2026-12-05 |
| B42 | Two-column breakpoint 900 to about 760 px (four media blocks in app.css plus the commit bar) | findings phase 6 deferred | M | 1 | done 2026-12-06 |
| B43 | Five rarely-worth-fixing cards (manufacturer `payroll-shared-pc`, `badges-old-pc`; ecommerce `wifi-slack-password`, `newmarketplace-full-access`; dental `web-cert`): retune or accept; balance test after | state Deferred; findings phase 7 | M | 1 | done 2026-12-06 |
| B44 | Printable 30-card deck per pack (static PDF) | research #20 | M | 1 | done 2026-12-06 |
| B45 | preact 11, step 1: upgrade on its own branch, fix typecheck and the suite, note every JSX or runtime change (do not merge until B46) | findings phase 5 risky | M | 1 | done 2026-12-06 |
| B46 | preact 11, step 2: screenshot pass of both skins at 375, 768, 1280 px plus axe, forced colours and motion-on; fix what moved; then merge B45 and B46 together | findings phase 5 risky | M | 1 | done 2026-12-06 |
| B47 | Attacker-view replay, step 1: design note in this file and engine data (which break-ins, in what order, from truth the engine holds), with tests | research #21 | M | 1 | done 2026-12-06 |
| B48 | Attacker-view replay, step 2: optional screen after the report behind a button, copy in `content/`, jargon test passing | research #21 | M | 1 | done 2026-12-07 |
| B49 | Break-in "Why:" line drops "open to the internet" for findings tagged `physical` (dental `pay-paper-slips` read "Card slips in an unlocked drawer. Why: open to the internet"); `breakInReasons` in content/copy/smallbiz.ts plus a copy test | B35 playtest | S | 1 | done 2026-12-07 |

Not carried over: `frame-ancestors` (flintscope.com already sends `frame-ancestors 'none'` and `X-Frame-Options: DENY`); the pro tie comparator and the unguarded pro `applyPlaytest` (fixed in phase 10); the four surviving mutants and two uncovered paths (equivalent or masked, overhaul-findings.md "Phase 3"); @types/node 26 (waits for CI to move past Node 22); CRLF files (index is LF).

## Orchestrator hand-over (2026-12-04)

Nick asked for every todo row to be completed, then a commit, push and deploy. The first orchestrator ran batches through B31 (862a301) and handed over at the context limit. A new orchestrator session runs `/backlog`: one `/backlog work` batch at a time until no todo rows remain. Then it checks main (`npm test`, `npm run typecheck`, `npm run build`, and a `BASE_PATH=/game/` build), looks in a browser at the rows not yet checked by eye (B5 share picture, B22 phone reveal, B26 insurer card, B28, B29-B31), and deploys. There is no deploy step in this repo: the FlintScope site repo builds `main`, so find how that repo is triggered before deploying. B17 stays parked (needs-decision); B15, B18, B19 and B37 are settled.

Final check, 2026-12-07, on ba1f8dc. No todo rows left; B17 still needs-decision. `npm test` (56 files, 608 tests), typecheck, the build and the `BASE_PATH=/game/` build (assets under `/game/`) pass. Checked by eye in Playwright on the dev server, no console errors: B5 share picture and style title, B22 phone reveal (Skip in the header, break-in and Next above the fold at 375 px), B26 insurer card, B28 collapsed slip at 375 px, B29 one coach line at 1280 px, B40 guess before quarter 1 and on the report, B41 (layout shift 0 on the intro), B48 attacker screen (focus returns to its button on Back). Deploy: the FlintScope site workflow (`site/.github/workflows/deploy.yml` in gizmo2222/FlintScope) checks out gizmo2222/VM-triage `main`, runs its tests, builds for `/game/` and mirrors `game/`; it runs daily on a schedule (recent runs about 18:00 UTC), on pushes to the site repo, and by hand with `gh workflow run deploy.yml -R gizmo2222/FlintScope`.

Deployed 2026-12-07 with Nick's yes: run 47888399909 built VM-triage bb44644 (56 test files passed) and uploaded. flintscope.com/game/ serves `smallbiz-D4RLjGY9.js`, the same hash as the local `/game/` build, and the attacker screen opens live with no console errors.

## How the L items split

Both L items were split on 2026-12-04 (Nick): preact 11 is B45-B46, the attacker-view replay is B47-B48.

## B47 design: attacker-view replay (2026-12-06)

The report gets an optional "See the year from the other side" screen (B48). It must not lengthen the five minutes, so it sits behind a button after the report and is never in the main flow.

- Data (B47, done): `attackerView(scenario, game)` in engine/attacker.ts. No new state and no new randomness: it replays the recorded fixes over the game's own truth, so it works for any finished year, a resumed year and a same-deck replay. Per quarter it lists three kinds of attacker try, easiest door first: `got-in` (the year's break-ins, same set as the incidents), `blocked` (a door the player fixed, this quarter or earlier, that the dice would have opened then) and `close-call` (an open door the dice missed by less than `TUNING.closeCallFactor`, 1.5, times its odds). Audit failures are not attacker tries and stay out.
- Screen (B48): one block per quarter, in order: "They tried the X. It was locked: you fixed it in your 2nd quarter." / "They got in through the Y." / "They tried the Z and nearly got in." Use `plainTitle` (or the pack headline) and the room name; no odds, rolls or percentages on the small-business skin (the pro skin may show `odds`). Lead with a one-line count ("You locked 3 doors they later tried. They got in 4 times.") and cap close calls at two per quarter so the screen stays short. Copy in content/copy/smallbiz.ts under `report.attacker`; jargon test must cover it. Back returns to the report with focus on the button that opened it.
- Open for Nick, not blocking: whether the share picture or result line should carry the "doors locked" count. Recommendation: no, keep the share line as it is.

## Done

(Rows move here with the date and three lines on what changed.)

- **B1, 2026-12-04** (d1fbc70). The report shows a spoiler-free result line (business, cost, rank, break-ins per quarter, seed link) with a "Copy result as text" button next to "Copy link".
  Copy is `copy.report.resultQuarter` and `resultLine` in content/copy/smallbiz.ts; ReportCard's copy state is now `'link' | 'text' | null`.
  B5's player-style title can join this line later.
- **B2, 2026-12-04** (f90af09). A link with a code opens on an intro that says "Same year, same dice. Can you lose less?"; changing the business or the code removes it.
  The report's share link (picture, copy link, result line) now carries `l=<lost>`, shown on the friend's intro only as "Your friend says they lost $X". `parseClaimParam` and `buildUrl(..., claim)` in skins/shared/seed.ts; `writeUrl` drops `l`, so a claim never travels on.
  No comparison against the claim on the report yet; B6 or B8 could add one.
- **B3, 2026-12-04** (900f3cb). `tagLink` in skins/smallbiz/config.ts adds `utm_source=whatfirst` and `utm_content` = `starter-<pack>`, `free-six-<pack>` or `footer`.
  Footer line and CTA fine print now say the links tell FlintScope only that the visit came from the game (and which business); the "no tracking parameters" comment is gone.
  Nothing else is added and the CSP is unchanged. B6's outcome-tied CTA should keep using `tagLink`.
- **B4, 2026-12-04** (796353f). build/meta.ts injects description, Open Graph and Twitter card tags into index.html only, with absolute URLs from `SITE_ORIGIN` (default https://flintscope.com) plus `BASE_PATH`; copy in content/copy/meta.ts.
  The card picture is public/og.png (1200x630, 43 KB), screenshotted from build/og-card.html; redraw steps are in its header comment. CSP unchanged.
  Crawlers run no JavaScript, so `?b=`/`?s=` links share the same generic card; a per-result card would need a server.
- **B5, 2026-12-04** (bd905c5). The report, share picture and result line name a player style ("You played like The Firefighter"), from `nearestInstinct` in engine/style.ts: mean per-quarter overlap with each instinct's picks, ties to the earliest.
  Six titles in `copy.report.style` (content/copy/smallbiz.ts), `styleFor` falls back to The Strategist.
  The share picture layout (style at x 420 beside the loss) was not eye-checked in a browser.
- **B6, 2026-12-04** (e95c8ae). The FlintScope panel (components/CtaPanel.tsx) leans with the year: `ctaMood` in skins/smallbiz/cta.ts is lucky at a luck line of 80+, rough at 20 or under or on a failed audit.
  Lucky leads with the Free Six and puts the Starter underneath; rough leads with the Starter, takes its own heading and sits above the replay buttons; both name the costliest break-in (`worstMiss`). Copy in config.ts.
  It names the miss only, without claiming which Starter step covers it, since the Starter's step list is not in this repo. Rough is common (5 of 12 blended dental seeds), mostly from failed audits.
- **B7, 2026-12-04** (a7ddd0f). skins/smallbiz/resume.ts keeps the year in sessionStorage (`whatfirst:year`: pack, seed, fixes per quarter, screen), every access in try/catch; App replays it with `replayYear` on load.
  It resumes only when the URL's `b` and `s` match the save and there is no playtest script or `l` claim; the intro clears it. Back still leaves the site, but returning reloads into the same screen.
  Replay is strict, so a save that no longer fits the content falls back to the intro. Not eye-checked in a browser (the pane was hidden); App.flow tests reload through the DOM.
- **B8, 2026-12-04** (da26764). The report's outcome block says "You beat 4 of the 6 orders this year" (`copy.report.beatLine`), ties counted apart ("and tied 2"), under the lead sentence.
  It counts the six orders the report shows, computed in ReportCard from `scorecard.strategies`; it does not read `scorecard.playerRank`, which counts all eight engine strategies.
  For B38: `playerRank`, `bestStrategy` and `worstStrategy` are still unread by the small-business skin.
- **B9, 2026-12-04** (aa850ee). Round no longer takes `cashPrev`; the round cash pile opens on the cash left, since the reveal already showed the loss. App's `cashBeforeLastRound` is gone.
  Round.test checks the first figure with motion allowed.
- **B10, 2026-12-04** (6870e79). The reveal's map marks tiles hit in the quarter being revealed: `tile--recent` (tinted fill, heavier ring, dashed outline in forced colours) and the hit line reads "hit 3 times, 1 this quarter".
  `TileInfo.recent` in components/BusinessMap.tsx, filled by RoundResult as break-ins reveal; copy `copy.round.tileHitRecent`. Two contrast pairings on `bad-soft` added to theme.test.ts.
  The Round screen's map is unchanged (it shows totals only).
- **B11, 2026-12-04** (ed4564a). The report paints first and plays the 200-year long run on the next task (`useLongRun` in screens/ReportCard.tsx); until then the long-run block shows `copy.report.longRunPending` with `aria-busy`.
  A pack already cached this page load renders at once. `replayLuck` (100 years) and the style title still run in the first render, since the CTA placement needs the luck line.
  New DOM test file screens/ReportCard.test.tsx (`clearLongRunCache` is exported for it). Server-rendered tests see the placeholder.
- **B12, 2026-12-04** (4250a58). Under 560 px the order comparison shows only you, the best other order and the FlintScope order; the rest fold behind "Show the other N orders" (`bars__toggle`, aria-expanded, CSS-only hiding so desktop is unchanged).
  Copy `copy.report.ordersMore` / `ordersFewer`. Checked at 375 px in the browser pane: 3 rows and the toggle, page about 3,200 px.
  B22 (reveal on a phone) can reuse the same fold-by-class pattern.
- **B13, 2026-12-04** (867a622). RoundResult.test's audit-pass case now searches for a quarter where the audit ran and the engine raised no audit incident, instead of stripping the incident from a failed audit.
  Test only; the screen is unchanged.
- **B14, 2026-12-04** (be0d187). One regex, `JARGON` in content/__tests__/jargon.ts, used by packs.test.ts, copy.test.ts, skins/smallbiz/screens.test.tsx and build/meta.test.ts (the union of their lists plus SSVC and NVD).
  The tighter rule caught no existing copy. copy.test's style check and meta.test keep their extra plain-word checks (patch, vulnerability, exploitability) locally.
- **B16, 2026-12-04** (446d541). "Play this week's year" sits under Play on the intro with a one-line hint; it starts the chosen business on `weeklySeed()` (skins/shared/seed.ts, from `isoWeekKey`: ISO week in UTC, Monday to Sunday).
  Copy `copy.intro.weekly` / `weeklyHint`. Checked at 375 px in the browser pane. The URL carries the code as usual, so a shared link keeps the week's dice after the week turns.
- **B20, 2026-12-04** (35becaf). The report says "4 of your 20 fixes closed a door criminals would have used. You stopped 4 of the 7 break-ins headed your way." under the beat line (`copy.report.coverageLine`).
  `coverage(scenario, game)` in engine/scorecard.ts replays the year under its own truth: a fix is "used" when its roll in its fix quarter or later falls under the odds it would have had left open; missed counts real break-ins only, not failed audits.
  `.outcome > :nth-child(n + 4)` now carries the last rise delay, so later lines in the outcome block keep the stagger.
- **B21, 2026-12-04** (91d6d05). skins/smallbiz/stats.ts keeps `whatfirst:stats` in localStorage (years played, lowest cost per business), every access in try/catch; the report shows `copy.report.deviceLine` and the intro `copy.intro.playedHere`. No streaks.
  A year counts only on the step into the report, so a Reload or Back on the report does not count it twice; playtest links never count; blocked storage shows no line. The footer now says the record stays on this device.
  Edge left: a playtest page reloaded mid-year resumes without its `scripted` mark (the URL is already cleaned) and that year would count.
- **B22, 2026-12-04** (5152bf7). The reveal's one Skip button sits in the header beside the cash pile at every width; under 900 px, once the quarter is over (`reveal--done`) the break-ins and Next come before the map, and the reveal map is 3 columns with smaller tiles and no tile status.
  At 375x812 after Skip, cards and Next sit above the fold. Mid-reveal only about one card shows above the fold, so that part is only partly fixed. Measured with JS, not screenshotted (the pane was hidden).
  Desktop layout is unchanged. Visual order differs from DOM order under 900 px after the reveal; focus still goes to Next.
- **B23, 2026-12-04** (8a13fbb). Under 900 px the open asset panel is a bottom sheet: fixed, full width, max-height 60vh with its own scroll, covering the commit bar while open; desktop is unchanged. The narrow-screen `scrollIntoView` is gone, so a tile tap no longer scrolls the page; focus still moves to the panel title and Esc/Close return it.
  "Go to Fix" on a phone closes the sheet and focuses the commit bar. `.round--sheet` adds 60vh of bottom padding so the last rows scroll clear. Slide-in only with motion allowed.
  Checked at 375x812 in the browser pane: the sheet top sits at 325 px, so only the first row of tiles stays visible; a later row may want max-height nearer 45vh.
- **B24, 2026-12-04** (b70ea03). Each break-in card in the reveal carries a "Why:" line with at most two reasons, strongest first: open to the internet, this quarter's news was about it, criminals already use it (card or an event this year), an easy one to try (visible likelihood 0.5+).
  `breakInReasons`, `breakInWhy`, `flaggedByEvents` and `LIKELY_DOOR` live in content/copy/smallbiz.ts; copy `copy.reveal.why` / `whyLine`. No reason, no line. Never the hidden dice.
  Not eye-checked in a browser; RoundResult.test checks each revealed card's line.
- **B25, 2026-12-04** (afe3121). "How the dice work", a closed `<details class="fold dice">` (components/DiceExplainer.tsx) on the Intro after "How it works" and on the report after the long run.
  Copy `copy.dice`: every figure is computed from `TUNING` with `oneIn` / `timesAs` (about 1 in 5 quarters, about 4 times when exposed, about twice when already used); "same dice" once; never a card's own odds.
  Not eye-checked in a browser; DiceExplainer.test renders it on both screens.
- **Build fix, 2026-12-04** (cd041ac). B25's `TUNING` import in content/copy/smallbiz.ts reached vite.config.ts through build/meta.ts and content/copy/meta.ts, where aliases do not resolve, so `npm run build` and `npm run dev` failed on main while the suite passed.
  `SITE_TITLE` now lives in content/copy/meta.ts, which imports nothing; smallbiz.ts reads it from there. New build/config.test.ts loads the config with Vite's `loadConfigFromFile`, so the suite catches this now.
  Rule for later rows: nothing reachable from vite.config.ts (build/*.ts and what they import) may use `@engine`, `@content` or `@skins`, except type-only imports.
- **B26, 2026-12-04** (04ad4a4). The report has a "What an insurer would ask about your year" card between the ledger and the order comparison: a summary line ("…ask about N of the problems you had. You fixed n."), a closed fold with one row per control family and its status in words, and fine print that the game cannot say whether any insurer would accept anything.
  content/insurer.ts groups the questionnaire findings (`compliance: true`, plus those from events the year drew) into 12 families by tag, first match wins, `other` as the fallback (router, USB, shared PCs); labels in `copy.report.insurer`. insurer.test.ts checks every finding lands in one family and the copy never mentions acceptance, discounts or premiums.
  Not eye-checked in a browser (pane hidden). Role prompts or the host sheet could reuse the family list.
- **B28, 2026-12-04** (5a879ac). Under 560 px the event slip summary wraps: the kicker takes its own line and the title gets the full width beside the +/- marker (`flex-wrap` plus `.slip__kicker + .slip__title` basis in app.css). Nothing in the CSS truncated the title; it was squeezed into the width the nowrap kicker left.
  New skins/smallbiz/layout.test.ts reads app.css and checks the phone rule and that no slip rule clips the title.
  Not eye-checked in a browser (pane hidden); carried "Still on" slips have no kicker and are unchanged.
- **B27, 2026-12-04** (f60633b). New page /team/ (team/index.html, always built, same CSP): a printable host sheet with a business picker, one year code fixed in the URL, the full game link, five run steps and three debrief questions with ruled answer lines; `@media print` fits one A4 or Letter page. The Intro links to it under the folds (`teamSheetHref`, `b` only).
  Copy in content/copy/team.ts (jargon-checked by content/__tests__/team.test.ts); skins/smallbiz/team/ holds HostSheet.tsx, team.css, main.tsx and HostSheet.test.tsx; csp.test.ts covers /team/.
  Print layout eye-checked by the worker with Playwright print emulation; a `BASE_PATH=/game/` build is not checked by hand. Role prompts (#22) would add a section to this sheet.
- **B29, 2026-12-04** (c3fb7e7). In quarter 1, with nothing picked and no room open, the coach line "Tap a room…" and the desktop empty-panel hint said the same thing side by side. Round.tsx now shows the coach alone (`coachRoom`); the empty-panel hint appears once a pick is made or from quarter 2.
  Round.test.tsx checks both states. Phones were unaffected (the hint is hidden under 900 px).
  Not eye-checked in a browser.
- **B30, 2026-12-04** (d8aa79c). `Grade` and `gradeForRatio` moved from content/copy/smallbiz.ts to content/copy/pro.ts (only the pro report grades). smallbiz copy exports `capitalise`, and ReportCard uses it instead of its own copy.
  New `ScenarioMeta.kindIcon` (tooth, gear, cart in the three packs) replaces the Intro's `KIND_ICON` map of pack ids; packs.test.ts checks the icon exists in Icon.tsx. A new pack needs a `kindIcon`.
  Doc map entries updated.
- **B31, 2026-12-04** (6ee3581). Dropped the pro `roundLabel: 'Sprint'` override in `toPro` (the pro skin never read it; its copy says Sprint itself). `TRUTH_MISS` (0.2) lives in content/copy/pro.ts and feeds both ProReport and `truthSummary`; `FORMULA.note` reads ±`TUNING.likelihoodNoise`.
  New skins/shared/clipboard.ts `useCopy` hook backs the copy buttons on both reports, clears its 2 s timer on unmount and sets nothing after unmount; clipboard.test.tsx covers it.
  Suite 45 files, 521 tests; both builds (default and `GAME_PRO=1`) pass.
- **B32, 2026-12-05** (9de7aac). New build/aliases.ts holds the one alias block (`ALIAS_DIRS`, `aliases(root)`); vite.config.ts and vitest.config.ts both use it, and vitest still leaves out the CSP and meta plugins.
  tsconfig.json cannot import TS, so build/aliases.test.ts checks its `paths` list the same names and folders. A new alias goes in aliases.ts and tsconfig together.
  CLAUDE.md's alias rule updated.
- **B33, 2026-12-05** (da25185). Relative imports in vite.config.ts, vitest.config.ts and build/meta.ts name their `.ts` extension; tsconfig gains `allowImportingTsExtensions` (fine with `noEmit`).
  build/config.test.ts now also checks that every relative import in the config chain (both configs, build/csp.ts, meta.ts, aliases.ts) ends in `.ts`.
  `BASE_PATH=/game/` build checked: assets under /game/, og:image https://flintscope.com/game/og.png.
- **B34, 2026-12-05** (1bd17bc). ci.yml runs `npm ci --ignore-scripts` (the lockfile has no install scripts), checkout v7.0.1 with `persist-credentials: false`, setup-node v7.2.0, both still SHA-pinned.
  New .github/dependabot.yml opens weekly github-actions updates; build/ci.test.ts checks the flag, the credentials line and the Dependabot entry.
  Dependabot runs started on push; its PRs must keep the `# vN` comment that ci.test.ts requires. Suite 46 files, 531 tests.
- **B38, 2026-12-05** (2d5cdf1). `Scorecard.playerRank`, `bestStrategy`, `worstStrategy` and `GameState.scenarioId` are gone; no skin read them. The engine barrel is unchanged.
  scorecard.test.ts now checks the replay beside the player (same picks, same cost) and that an unfinished game is refused.
  Pro and small-business skins needed no change.
- **B36, 2026-12-05** (491e068). cheapestFirst now fills with `topUp` (engine/strategies.ts, exported): after the greedy fill it swaps picks, last first, for the unpicked finding that uses most of the leftover. Same number of fixes, more points spent.
  `Strategy.fill` is optional (types.ts) and `autoPick` uses it, defaulting to `pickUnderCapacity`; only cheapestFirst sets it. Pro cheapestFirst leaves 1.1-1.5 points a game, down from 3.3-4.2; small business 0.1-0.3 down to about 0.
  Balance gate and seed-pinned tests pass unchanged. cheapestFirst's picks (the "Cheapest" chip, its report bar) can differ slightly from before on the same seed.
- **B35, 2026-12-05** (f8c2ad8). docs/playtest-2026-12.md: quarter 1 is the longest decision (30 cards behind 9 rooms, all affordable, no event); the worst reveal is about 7 s (8 break-ins) and skippable; mean reveal about 3 s.
  `ROUND_REPORT=1` with skins/smallbiz/rounds.report.test.ts writes round-report.txt (git-ignored); command in CLAUDE.md. `LEAD_MS` in reveal.ts is exported for it.
  Found B49 (physical findings called open to the internet). A first-quarter nudge is written up as an idea only; it steers play, so it needs Nick before it becomes a row.
- **B41, 2026-12-05** (113d221). Plex Sans 700 is gone (22.8 KB); the six `font-weight: 700` rules in app.css are 600, so `<strong>` resolves to the 600 face with no faux bold. Plex files 5 to 4 (Sans 400/600, Mono 500/600); Spectral 500, 500-italic (`.voice`) and 600 stay.
  theme.css adds Plex Sans Fallback (Arial), Spectral Fallback (Georgia) and Plex Mono Fallback (Courier New) with size-adjust and ascent/descent/line-gap overrides read from the font files; each sits after its brand face in the three variables. theme.test.ts checks the stacks, the faces and at most four Plex imports.
  Mono 600 (about 22 rules) kept; folding it into 500 would save another 15.6 KB but changes the labels. No layout-shift measurement in a real browser.
- **B39, 2026-12-05** (c065aa6). The report has a "Looking back" card after the insurer card: "A simple rule would have called 8 problems Fix now. You fixed 6 of them, 3 in your first quarter.", a one-line note on what the rule reads, and a fold with Fix now / Soon / Watch / Leave groups, each problem with "fixed in your 2nd quarter", "left open" or "broken into".
  engine/hindsight.ts `hindsight(scenario, game)` gives every finding (events' added ones too) its `ssvcTier`, after replaying the drawn events' permanent effects (`applyImmediate`, now exported from game.ts, not the barrel); copy `copy.report.hindsight`. No decision-tree names; jargon test covers it.
  Checked in the browser pane (dental, blended auto): card and fold render. B40's report card sits right after it.
- **B40, 2026-12-05** (a56d4e3). After Play, a "Before you start: which fix matters most?" screen offers four quarter-1 problems (a radio group, Lock it in or Skip); the report asks again in a card after Looking back, shows what the year did to each of the four, and says "You changed your mind: X, then Y." or "You stuck with X." with a no-right-answer note.
  engine/guess.ts `guessCandidates` (top picks of severityFirst, threatFirst, assetFirst, cheapestFirst, deduped) and `guessOutcomes`; screens/Guess.tsx and components/GuessPicker.tsx; copy `copy.guess` and `copy.report.guessAgain`. The guess lives in App state only; playtest links skip it; the guess screen saves as the round, so a reload lands on quarter 1 and the report shows no card.
  The worker hit a usage limit before its browser check; the session committed its finished work after typecheck, 571 tests and the build passed. Not eye-checked in a browser.
- **B45, 2026-12-06** (82cd1e4, merged with B46). preact 10.29.8 to 11.3.0. No source change was needed: the skins have no numeric style objects, `defaultProps`, `forwardRef`, refs on components, `render` third argument, custom `on*` events or `JSX.*` types; typecheck, the suite and all three builds passed unchanged. preact-render-to-string 6.8.2 and @prefresh 2.4 already accept preact 11.
  New skins/shared/preact11.test.ts keeps out what typecheck cannot see: style objects (11 no longer adds `px`), `defaultProps`/`forwardRef`, and refs on components (11 hands them the DOM node).
  `npm audit` reports one high advisory in `ws` (a dev-only dependency), there before this row; not touched.
- **B49, 2026-12-07** (be4cf9b, merged cbdfa83). `breakInReasons` drops `exposed` for findings tagged `physical`, so dental `pay-paper-slips` no longer reads "Why: open to the internet" (it now shows no Why line unless criminals already use it or the news named it). Copy test covers the rule and the real dental card.
  Only one card in the packs carries `physical`. Untagged candidates that are physical too: dental `frontdesk-sticky-notes`, `xray-usb`; manufacturer `wifi-whiteboard`, `cnc-usb-programs`. Tagging them is a pack change (balance re-run); not done here.
- **B48, 2026-12-07** (f506928, merged 1bedc71). Report button "See the year from the other side" (after the lesson card) opens `screens/AttackerYear.tsx` as a view inside ReportCard: the report stays mounted and `hidden`, so its state survives, and Back focuses the opening button. App.tsx and resume.ts unchanged; a reload lands on the report.
  Count line, one card per quarter with a word tag per try (Locked / Got in / Nearly), title and room, close calls capped at two with "And N more near misses"; no odds. Copy `copy.report.attacker`; screens.test.tsx renders it for every pack under the jargon check; AttackerYear.test.tsx covers cap, counts and focus. Suite 56 files, 608 tests.
  Not eye-checked in a browser (the new app.css block after the hindsight section). Open for Nick: should the share picture carry the "doors locked" count? Recommendation: leave it off.
- **B47, 2026-12-06** (103e660, test trimmed in f7cd27c). engine/attacker.ts `attackerView(scenario, game)`: per played quarter, the attacker's tries easiest first: `got-in` (equals the exploited incidents), `blocked` (fixed at or before that quarter and the die would have won; `fixedRound`), `close-call` (open, die under `TUNING.closeCallFactor` 1.5 x odds). Replays recorded fixes over the game's own truth, so resumed years and same-deck replays work.
  Design for the B48 screen is in "B47 design" above: behind a button after the report, no odds on the small-business skin, copy under `report.attacker`, close calls capped at two per quarter.
  attacker.test.ts checks it against every pack (both configurations) and strategy for 8 seeds, a fix turning a break-in into a block, and later news on a fixed door.
- **B46, 2026-12-06** (82cd1e4, merged with B45). Screenshot pass, preact 10 (main) against preact 11 (B45): 12 screens at 375, 768 and 1280 px plus motion-on and forced colours at 375 px, 60 shots per build, both GAME_PRO=1 builds served under one origin. 0 pixels differ in every shot (pixelmatch threshold 0), the axe lists are identical, and there are no console errors, warnings or failed requests. Nothing to fix.
  New `tools/ui-shots.ps1` and `tools/ui-shots.mjs` (shoot and compare; playwright-core, axe-core, pixelmatch and pngjs as devDependencies; compare is tested in `tools/ui-shots.test.ts`). Preact 10 draws one Math.random at load and 11 does not, so the script pins Math.random and crypto as separate streams.
  Pre-existing axe findings on both builds, not from preact: the pro round `dl` has `role="status"` on a `div` (definition-list, dlitem) and `.is-nofit` rows fail contrast; under forced colours, color-contrast on the pro masthead and the small-business meter (probably axe reading author colours). The headless forced pass applies the `forced-colors: active` CSS blocks but not the system-colour repaint, so it is no substitute for a real High Contrast check.
- **B44, 2026-12-06** (8e882b9). New page /deck/ (deck/index.html, always built, same CSP): a business picker, a how-to block (points per quarter and quarters read from the pack config), a "Print or save as PDF" button, and one card per base finding: headline, plain sentence when it differs, room with icon, cost (`copy.round.cost`) and the insurer badge on compliance cards. No hidden numbers or tech titles.
  No committed PDF (it would drift from the packs); print is a how-to page then 3 x 3 cards with dashed cut lines. Copy in content/copy/deck.ts; skins/smallbiz/deck/ holds DeckSheet.tsx, deck.css, main.tsx and its test; the host sheet links to it (`deckHref`, `team.deckLink`).
  Print emulation checked by the worker with Playwright (fallback fonts, worktree); real page breaks not seen in a print dialog. The deck carries no code, so its play link starts a fresh year.
- **B42, 2026-12-06** (397405c). The small-business two-column breakpoint is 760 px (was 900): every `min-width: 900px` / `max-width: 899px` in app.css is 760 / 759, and Round.tsx exports `DESKTOP_MIN_WIDTH = 760` for `narrowScreen` (the bottom sheet). layout.test.ts checks the CSS uses the same number and no 900/899 is left.
  At 768 px (checked in a browser by the worker) the round grid is two columns (map about 410 px, panel about 293 px), the panel sits inline, the reveal shows the map beside the cards; no horizontal overflow at 768, 800, 1280 or on the report at 375. No CSS fixes were needed.
  Exactly 760 px and the round screen at 800 were not checked by eye. The pro skin is unchanged.
- **B43, 2026-12-06** (cca49e0). Two manufacturer cards retuned: `payroll-shared-pc` severity 5.5 to 6.5, likelihood 0.2 to 0.3 (blended fixes it in 12% of seeds, was 7%); `badges-old-pc` cost 2 to 1 (cheapestFirst 81%, blended 12%, was about 2% and 0). The other three are accepted as fair "not first" cards: `wifi-slack-password` (cheapest 10%, blended 9%), `newmarketplace-full-access` (cheapest 25% of seeds, about 74% when its event appears), `web-cert` (cheapest 27%).
  New opt-in report `CARD_REPORT=1` (engine/__tests__/cards.report.test.ts, writes git-ignored card-report.txt; command in CLAUDE.md); before/after table in docs/playtest-2026-12.md "B43: rarely-fixed cards". The old 0.2-4.9% figures were a mean across strategies.
  Balance gate passes; manufacturer blended mean cost $169,913 to $170,765, still lowest. No seed-pinned test changed. Suite 52 files, 584 tests.
