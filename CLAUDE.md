# triage-game

A vulnerability triage simulation: a backlog of security problems, a budget that covers a fraction of them each round, and seeded hidden dice that decide which of the rest get exploited. One pure TypeScript engine, two Preact skins. The small-business skin ("What First") is the published one, a five-minute lead magnet for FlintScope at https://flintscope.com/game/. The practitioner skin at `/pro/` is parked: it runs in dev but is left out of builds unless `GAME_PRO=1`. Static site: no backend, no accounts, no analytics, no network calls at runtime. README.md explains the engine's design; `.impeccable.md` holds the design context.

## Build, run, test (Windows PowerShell 5.1)

Node 22 or newer (CI uses 22). Each block is one command.

```powershell
npm install
```
```powershell
npm run dev
```
Dev server on http://localhost:5173 (`.claude/launch.json` config `dev` pins the port). `/` is the small-business skin, `/pro/` the practitioner skin.

```powershell
npm test
```
Vitest, 56 files and 608 tests, about 6 seconds warm (up to 25 cold). DOM tests (screens, components, App flows) run under happy-dom, chosen per file by a `// @vitest-environment happy-dom` docblock; the rest run in Node. The balance test (500 seeds per scenario, all strategies, both configurations) is the slow part and is the gate on any change to findings, events or `engine/tuning.ts`. One file:
```powershell
npx vitest run engine/__tests__/game.test.ts
```
Balance tables (writes `balance-report-<scenario>.txt` to the repo root, git-ignored):
```powershell
$env:BALANCE_REPORT = '1'; npm test; Remove-Item Env:BALANCE_REPORT
```
Round lengths per quarter (B35; writes `round-report.txt`, git-ignored; findings in docs/playtest-2026-12.md):
```powershell
$env:ROUND_REPORT = '1'; npx vitest run skins/smallbiz/rounds.report.test.ts; Remove-Item Env:ROUND_REPORT
```
Card fix rates per strategy (B43; writes `card-report.txt`, git-ignored; findings in docs/playtest-2026-12.md):
```powershell
$env:CARD_REPORT = '1'; npx vitest run engine/__tests__/cards.report.test.ts; Remove-Item Env:CARD_REPORT
```
Typecheck only, and the production build (typecheck then Vite into `dist/`):
```powershell
npm run typecheck
```
```powershell
npm run build
```
Build with the pro skin, or at the deploy base path:
```powershell
$env:GAME_PRO = '1'; npm run build; Remove-Item Env:GAME_PRO
```
```powershell
$env:BASE_PATH = '/game/'; npm run build; Remove-Item Env:BASE_PATH
```
Screenshot pass (B46, see `tools/README.md`): build with `GAME_PRO=1`, serve it with `npx vite preview --port 4311 --strictPort`, then shoot every screen of both skins at 375, 768 and 1280 px plus motion-on and forced colours at 375 px, with axe-core and console errors (installed Playwright Chromium, no download; output in the git-ignored `ui-shots\`). A run against another build is pixel-diffed with `-Mode Compare -DirA ... -DirB ...`.
```powershell
.\tools\ui-shots.ps1 -Mode Shoot -Url http://localhost:4311 -Out ui-shots\now -Strict
```
There is no deploy step here. The FlintScope site repo checks out `main`, runs the tests, builds with `BASE_PATH=/game/` and syncs `dist/` to the server.

Playtest links (both skins): `?b=<pack>&s=<seed>&fix=q1:id,id;q2:id&auto=<strategy>&debug=1`. `fix` scripts quarters and stops at the first unscripted one, `auto` plays the rest with a strategy, `debug` prints each card's hidden exploit odds. Finding ids are the first argument of each `f(...)` in a pack file.

## Rules of the codebase

- All randomness happens once in `createGame`; play is deterministic from truth plus choices, and every counterfactual strategy faces the same dice.
- Every tuning constant lives in `engine/tuning.ts`. Changing numbers or tags in a pack means re-running the balance test.
- Every player-facing string lives in `content/`, never in components. The small-business skin must never show CVE, CVSS, EPSS, KEV or similar jargon; `content/__tests__/packs.test.ts` and `skins/smallbiz/screens.test.tsx` fail on it.
- Brand tokens live in `skins/smallbiz/theme.css`; `theme.test.ts` fails if a text pairing drops under 4.5:1.
- Mobile first, keyboard playable, nothing carried by colour alone, reduced motion respected. No state library.
- Builds carry a strict Content-Security-Policy meta tag (`build/csp.ts`, build only; `connect-src 'none'`). New runtime needs such as a fetch, an external font or an inline script must change that policy and its test.
- Imports use the aliases `@engine`, `@content`, `@skins` (one block in `build/aliases.ts`, used by both Vite configs; `build/aliases.test.ts` checks that tsconfig `paths` match).

## Doc map (short)

The full map with every symbol is [docs/doc-map.md](docs/doc-map.md). Its table rows carry line ranges checked by `Test-DocMap.ps1` (last fixed 2026-12-09). The line numbers below were refreshed on that date and drift with the code, so check them before relying on one:

```powershell
& $HOME\.claude\tools\Test-DocMap.ps1 -Path . -Quiet
```

Add `-Fix` to move drifted ranges, `-Missing` to list source files that have no row. Line counts in parentheses are as of the same date.

### Engine, `engine/` (pure TS, no DOM; about 1,160 lines plus 1,180 of tests)
- `types.ts` (253): all shared types. `Finding` L23-44, `EventEffect` L48-60, `GameEvent` L62-71, `Scenario` L98-105, `StrategyId`/`STRATEGY_IDS` L120-129, `GroundTruth` L158-165, `GameState` L204-227, `Game` L229-232, `Scorecard` L250-253.
- `game.ts` (355): lifecycle. `validateScenario` L26-72, `rollTruth` L87-106, `createGame` L189-210, `commitFixes` L226-267, `nextRound` L270-280, `autoPick` L283, `rankBacklog` L289, `commitScripted` L298-307, `playOut` L310, `runScript` L319-326, `runStrategy` L329-331, `summarize` L333-355.
- `resolve.ts` (126): `exploitProbability` L16-31, `impactOf` L34-47, `resolveRound` L74-126.
- `strategies.ts` (184): eight rankers L40-120 (`severityFirst` L40, `threatFirst` L46, `assetFirst` L53, `complianceFirst` L61, `cheapestFirst` L67, `likelihoodFirst` L73, `ssvc` L94, `blended` L117), `blendedScore` L105-115, `STRATEGIES` L122-131, `pickUnderCapacity` L143-154 (greedy, not a knapsack).
- `scorecard.ts` (192): `buildScorecard` L10, `longRun` L30, `longRunOrder` L51, `replaySeeds` L66, `replayGrade` L83-106, `replayLuck` L123-136 (ties count as half).
- `attacker.ts` (B47): `attackerView(scenario, game)`, the year from the attacker's side for the B48 screen: per quarter, got-in, blocked and close-call tries, easiest door first, replayed from the game's own truth.
- `style.ts` (51): `nearestInstinct` L28-51, the player-style title (B5): mean per-quarter overlap of the player's fixes with each strategy's pick from the same backlog, ties to the earliest id.
- `prng.ts` (55): `mulberry32` L16-25, `createRng` L27-45, `seedFromString` L48-55 (FNV-1a).
- `tuning.ts` (44): `TUNING` L7-39 (baseRate 0.22, maxRoundProbability 0.9, exposure factors, KEV multiplier 1.8, likelihood noise 0.3, impact table), `SENSITIVITY_WEIGHT` L41.
- `index.ts` (46): barrel for everything above.
- Tests: `game.test.ts` (319) lifecycle and scoring; `balance.test.ts` (110) the gate: 500 seeds, no strategy wins over 70% overall, every strategy wins somewhere, blended has the lowest mean cost in every scenario, no instinct tops over 40% of seeds; `edges.test.ts` (264) edge cases; `scorecard.test.ts` (140); `strategies.test.ts` (142); `prng.test.ts` (61); `robust.test.ts` (48); `replay.test.ts` (44); `cards.report.test.ts` (B43, per-card fix rates, `CARD_REPORT=1`); `fixture.ts` (86) shared scenario fixture.

### Content, `content/` (packs and copy; about 1,720 lines plus 500 of tests)
- `types.ts` (71): `ScenarioMeta` L8-52, `ScenarioPack` L54-58, `applyHeadlines` L61-71.
- `index.ts` (16): `allPacks` L7, `scenarios` L10, `getPack` L12, `defaultPackId` L16 (dental).
- `pro.ts` (32): `PRO_CONFIG` L10 (8 rounds, 5 points, event from round 1), `toPro` L12, `proPacks` L20, `getProPack` L23, `baseIdOf` L29, `defaultProPackId` L32.
- `scenarios/dental.ts`, `manufacturer.ts`, `ecommerce.ts` (389 each, identical shape): `f(...)` builder from `scenarios/builder.ts` (24), (dental numbers; the other two sit a line later up to `events`) `assets` L16-26, 30 `findings` L28-166, event-added asset L168-175, 7 `events` L177-280 (the `new-*` event adds 2 findings), `base` with config, `economics.auditAllowance` and `meta` L282-353, `headlines` L355-388.
- `copy/smallbiz.ts` (535): `SMALLBIZ_STRATEGY_IDS` L15-22, `sortChipsFor` L31-39, `strategyNamesFor` L42, `copy` L71-466 (keys `intro` L75, `round` L118, `reveal` L162 with break-in `whyLine` L187, `report` L198, player style `style` L262), `styleFor` L471, `ordinal` L477, `capitalise` (exported), B24 `breakInReasons` L497, `breakInWhy` L516, `flaggedByEvents` L527.
- `insurer.ts` (94): B26, `insurerFamilyOf` and `insurerYear` group questionnaire findings into plain control families for the report (labels in `copy.report.insurer`).
- `copy/pro.ts` (195): `METHODS` L21-36, `FORMULA` L41-52 (published blended weights, checked by `formula.test.ts`), `pro` L54-178.
- Tests: `copy.test.ts` (649) copy builders for both skins; `packs.test.ts` (47) validation, jargon regex in `__tests__/jargon.ts`, headline length, icon ids, voice and cash; `formula.test.ts` (53) published formula equals `blendedScore`; `events.test.ts` (27) event copy per pack.

### Small-business skin, `skins/smallbiz/` (served at `/`; about 1,860 lines of TSX plus 1,670 of CSS)
- `main.tsx` (14) mounts; `App.tsx` (251): state and URL sync, `start` L105, `commit` L132, `advance` L141, screens rendered in the body. Screen order Intro, Guess (B40, skippable; not on playtest links or a resumed year), Round, RoundResult, ReportCard. Before-guess: `screens/Guess.tsx`, `components/GuessPicker.tsx` (radio group), candidates from `engine/guess.ts`; the report asks again in `section.guess-again`.
- `config.ts` (75): `tagLink` L15, CTA L22-67 (mood copy `worstMiss` L46, `rough` L52, `lucky` L60) and footer L69-75. `cta.ts` (36): `ctaMood` L17 (lucky/middle/rough from the luck line and the audit), `worstMiss` L29 (B6). `hooks.ts` (22): `usePrefersReducedMotion` L3-22. `reveal.ts` (69): `startReveal` L27-69, the timed month-by-month reveal. `resume.ts` (97): B7, the year in sessionStorage (pack, seed, picks per quarter, screen) and `replayYear`, so Reload and Back keep the game.
- `screens/Intro.tsx` (131) `teamSheetHref` L24 (B27), `Intro` L28; `screens/Round.tsx` (351) `narrowScreen` L16, `Round` L28, `toggle` L75, `useChip` L85, `clear` L92, `closePanel` L99, `removePick` L105, panel focus effect (bottom sheet under 760px, B23), `odds` L147; `screens/RoundResult.tsx` (228) `RoundResult` L27, reveal effect, break-in why lines; `screens/ReportCard.tsx` (506) `samePicks` L37-45, `ReportCard` L83, player style, B48 attacker toggle and button; `screens/AttackerYear.tsx` (94, B48) the year from the other side, copy in `copy.report.attacker`.
- `components/`: `FindingCard` (65, `findingTitle` L15), `BusinessMap` (88, `exploitsByAsset`, `openOn`), `CashPile` (75, own tween), `LuckStrip` (56), `DiceExplainer` (20, B25 "How the dice work" fold on Intro and report, copy in `copy.dice`), `Icon` (56, `ICONS` map L6-28), `QuarterPips` (18), `CtaPanel` (53, FlintScope panel per mood), `ShareImage` (258, canvas `draw` L38-163, 1200x630).
- `theme.css` (89): metric-matched fallback faces L15-38, brand tokens, `:root` L39-89. `app.css` (2111): one section comment per block, all rows in the doc map (Base L3, Shell L139, Cards and bits L184, Buttons L261, Intro L323, Guess L458, Round head L562, Round grid L669, Event slip L686, Chips L740, Map L782, Panel L931 with the phone bottom sheet under 760px, Picks strip L1119, Commit bar L1174, Reveal L1210, Report L1338, then the B25, B26, B39, B48 and B6 blocks, Motion L2059, Forced colours L2091). Breakpoints: min-width 760px and max-width 759px (two-column layouts, bottom sheet, reveal order), 560px and 559px (map, event slip, comparison fold, replay buttons), pointer coarse (toggle target). Motion is opt-in under `prefers-reduced-motion: no-preference`; `forced-colors: active` blocks sit in Guess, Report, the attacker year and Forced colours.
- Tests: `components/components.test.tsx` (723), `screens/Round.test.tsx` (441), `screens/RoundResult.test.tsx` (338), `App.flow.test.tsx` (455), `screens.test.tsx` (257) renders every pack through a whole game with no jargon, `reveal.test.ts` (67) skip and stop semantics, `theme.test.ts` (85) contrast, `App.test.tsx` (24).

### Team host sheet, `/team/` (B27, always built)
- `team/index.html` -> `skins/smallbiz/team/main.tsx`; `HostSheet.tsx` (120): one code in the URL, business picker, full game link, run steps, three debrief questions, `window.print()`; `team.css` imports `theme.css` and holds the `@media print` one-page sheet. Copy in `content/copy/team.ts`. Tests `HostSheet.test.tsx`, `content/__tests__/team.test.ts`.

### Card deck, `/deck/` (B44, always built)
- `deck/index.html` -> `skins/smallbiz/deck/main.tsx`; `DeckSheet.tsx`: business picker (`?b=`), a how-to block (points and quarters read from the pack config), one card per base finding (headline, plain sentence, room and icon, `copy.round.cost`, form badge; no hidden numbers). `deck.css` prints the how-to on page one, then 3 x 3 cards per page with dashed cut lines; "Save as PDF" in the print dialog is the PDF (no committed file, so it cannot drift from the packs). Copy in `content/copy/deck.ts`; the host sheet links to it (`deckHref`). Tests `DeckSheet.test.tsx`, `content/__tests__/deck.test.ts`.

### Shared helpers, `skins/shared/` (about 150 lines plus 270 of tests)
- `seed.ts` (98): `parseSeedParam` L27-38 (1-7 base36 chars up to 0xffffffff, else FNV hash of the word), `readUrl` L40-46 (`b`/`business`, `s`/`seed`), `seedToParam` L48, `buildUrl` L53-61, `writeUrl` L63-66, `randomSeed` L69, `dailySeed` L95-98 (UTC date hash; pro only).
- `format.ts` (19): `dollars` L4, `count` L8, `days` L13.
- `clipboard.ts`: B31 `useCopy` hook, the "Copied" flag for both reports with its 2 s timer cleared on unmount.
- `playtest.ts` (60): `readPlaytest` L21-38 (`fix`, `auto`, `debug` grammar), `hasPlaytest` L40, `applyPlaytest` L45-60.
- Tests: `url.test.ts` (117), `playtest.test.ts` (68), `format.test.ts` (57), `seed.test.ts` (68).

### Practitioner skin, `skins/pro/` (served at `/pro/`, dev only; about 850 lines of TSX plus 790 of CSS)
- `App.tsx` (147): `App` L31-147, daily seed default. Screens: `ProIntro` (86), `ProRound` (157, `rowTags` L38, `applyMethod` L60-69), `ProResult` (78), `ProReport` (243, miss threshold `TRUTH_MISS` from copy/pro.ts, replay grade, 200-year long run, ground-truth table). Components: `FindingTable` (114, cards under 700px), `Pips` (18). `pro.css` (791): one breakpoint `max-width: 699px` L631, reduced-motion block L31.
- Tests: `flow.test.tsx` (208) App flow; `screens.test.tsx` (257) full 8-sprint game per pack. `README.md` describes the skin.

### Build, `build/`
- `csp.ts` (40): the CSP policy, `cspTag`, `cspPlugin` (build only). Test `csp.test.ts` (37).
- `meta.ts` (62): description, Open Graph and Twitter tags for `index.html` only, absolute URLs from `SITE_ORIGIN` (default https://flintscope.com) plus `BASE_PATH`; copy in `content/copy/meta.ts`. The card picture is `public/og.png` (1200x630), drawn from `build/og-card.html` (redraw steps in its header comment). Test `meta.test.ts`.

## Known loose ends (as of phase 10)

[docs/overhaul-summary.md](docs/overhaul-summary.md) lists everything the overhaul left open and the top ten next steps. In short: the risky clean-ups (docs/overhaul-findings.md, "Phase 5"), `frame-ancestors` for the FlintScope server, and the open design notes in docs/SWEEP-2026-11.md from line 62. The full Deferred list is at the end of docs/overhaul-state.md; work it with `/backlog`.

## Overhaul

A ten-phase quality pass ran across sessions and landed on `main` on 2026-11-11; the ledger is [docs/overhaul-state.md](docs/overhaul-state.md) and the outcome is [docs/overhaul-summary.md](docs/overhaul-summary.md). Read the ledger before working on an `overhaul/phase-N` branch.
