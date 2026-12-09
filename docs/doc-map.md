# Doc map

Every source file, its purpose, and line ranges for the key symbols. Written in overhaul phase 1 (2026-11-07) against `main` at 6f9b078; refreshed in phase 9 (2026-11-11); converted to the table format and re-checked on 2026-12-09. The short version lives in [CLAUDE.md](../CLAUDE.md).

Each area has a Files list (purpose and line count of every file, tests included) and a table with one row per key symbol: `| File | Symbol | Lines | What |`. The Lines column is the checked one: `$HOME\.claude\tools\Test-DocMap.ps1 -Path . -Fix` verifies that the first line of each range declares the symbol and moves drifted ranges. Prose in the What column and in the Files lists carries no line numbers, because nothing would keep them true; find those places by symbol name. Check after any code change:

```powershell
& $HOME\.claude\tools\Test-DocMap.ps1 -Path . -Quiet
```

Source size at the phase 9 refresh: about 12,300 lines in engine, content, skins and build, of which about 2,460 are CSS and about 4,050 are tests and fixtures.

## Engine (`engine/`)

Pure TypeScript, no DOM. A seed goes into `createGame`, which rolls all ground truth once (true likelihood per finding, one uniform roll per finding per round, event deck order); each round the player (or a strategy ranker) commits fixes under capacity and `resolveRound` exploits findings whose roll is under their probability; a finished game goes to `buildScorecard` / `replayGrade` / `replayLuck` / `longRun` / `coverage`, which compare the player against every strategy on the same dice.

Files (line counts as of 2026-12-09):

- `engine/types.ts` (253 lines): All shared types; no logic except `STRATEGY_IDS`.
- `engine/game.ts` (355 lines): Game lifecycle: validation, creation, round commit/advance, scripted and strategy play.
- `engine/resolve.ts` (126 lines): Round resolution: exploit odds and impact maths.
- `engine/strategies.ts` (184 lines): Eight pure rankers plus greedy capacity fill.
- `engine/scorecard.ts` (192 lines): Post-game comparison and long-run / replay statistics.
- `engine/style.ts` (51 lines): Player style for the report (B5).
- `engine/attacker.ts` (91 lines): B47
  - `attackerView(scenario, game)`: the year from the attacker's side, one `AttackerRound` per played quarter. Replays the recorded fixes over the game's own truth (`createGame` with the same seed and deck, then truth swapped in) and lists, easiest door first (odds descending, ties by id), each `AttackerTry`: `got-in` (equals that quarter's exploited incidents), `blocked` (fixed this quarter or earlier and the die would have won; carries `fixedRound`), `close-call` (open, die missed by under `TUNING.closeCallFactor` x odds). Fixed doors keep later known-exploited marks. Audit failures are not tries. Tests: `engine/__tests__/attacker.test.ts`.
- `engine/hindsight.ts` (52 lines): Hindsight labels for the report (B39).
- `engine/guess.ts` (56 lines): The before-and-after guess (B40).
- `engine/prng.ts` (55 lines): Seeded randomness.
- `engine/tuning.ts` (44 lines): Every magic number. Balance test gates changes.
  - `BLENDED_AUDIT_BONUS` (end of file): 0.12, score bonus for items an open audit asks about; moved here from strategies.ts.
- `engine/index.ts` (46 lines): Barrel: re-exports all of types, prng, tuning, strategies, resolve, game, scorecard, style, hindsight, attacker and guess (public API of the engine). Does not re-export `ResolveInput` / `ResolveResult`.
- `engine/__tests__/game.test.ts` (319 lines): validateScenario, createGame, commitFixes (capacity, exploit rolls, emergency debt, finish), events, impactOf, autoPick/runStrategy, buildScorecard, deck override, script replay, replayGrade, replayLuck, longRun.
- `engine/__tests__/balance.test.ts` (110 lines): Balance gate over `[...smallbizScenarios, ...proPacks]` (from `@content`), 500 seeds per scenario (`SEEDS = 500`), all strategies via `runStrategy`. Gates:
  - No strategy wins more than 70% of seeds overall (`MAX_SHARE = 0.7`, ties split).
  - Every strategy wins at least one seed (wins > 0) in every scenario.
  - `blended` mean cost is strictly lower than every other strategy's in every scenario.
  - No non-blended strategy is top or tied-top in more than 40% of seeds in any scenario (`MAX_TOP_SHARE = 0.4`).
  - Plus a sanity check that at least one scenario exists.
  - `BALANCE_REPORT`: read at via `process.env.BALANCE_REPORT` inside the test 'prints a report when BALANCE_REPORT is set'. If set, it writes `balance-report-<scenario id>.txt` (win share, top share, mean cost, mean incidents) to the cwd. Documented at balance.test.ts:21 and README.md:30. Without it the test returns immediately.
- `engine/__tests__/strategies.test.ts` (142 lines): Each ranker's ordering (severity, threat, asset, compliance, cheapest, likelihood, ssvc, blended), purity and stable tie-break, unknown-asset throw, `pickUnderCapacity`.
- `engine/__tests__/prng.test.ts` (61 lines): mulberry32 determinism, range and mean; createRng `int` and `shuffle`; `seedFromString` stability.
- `engine/__tests__/replay.test.ts` (44 lines): Full-game reproduction from seed + choices, different seeds give different truth, every strategy deterministic on the dental pack, strategies differ on one seed.
- `engine/__tests__/scorecard.test.ts` (140 lines): `buildScorecard`, `longRun`, `longRunOrder`, `replayGrade`.
- `engine/__tests__/coverage.test.ts` (89 lines): `coverage` (B20): hand-built dice cases (used vs not used, later-quarter fix), a no-fix year, and a property over fixture and dental seeds that used + missed equals the break-ins of a no-fix year.
- `engine/__tests__/edges.test.ts` (264 lines): Edge cases added in phase 3: `validateScenario` event effects, `commitFixes` validation, `state.currentEvent`, durational events leave the backlog alone, `resolveRound` error branches and audit, `exploitProbability` clamp, strategy tie-breaks and lookup, `pickUnderCapacity`.
- `engine/__tests__/robust.test.ts` (48 lines): `commitScripted` duplicates, `validateScenario` NaN, `replayLuck` ties.
- `engine/__tests__/cards.report.test.ts` (76 lines): B43: `cardStats` (per pack and card: share of seeds in play, burned with no fixes, and fixed by each strategy), smoke test, `CARD_REPORT=1` writes `card-report.txt`.
- `engine/__tests__/fixture.ts` (86 lines): Test fixture, not a test: `assets`, `findings`, `events`, `scenario`, `scenarioWithOnlyEvent`.

| File | Symbol | Lines | What |
|---|---|---|---|
| `engine/types.ts` | `Id` | 8 | string alias for ids. |
| `engine/types.ts` | `Sensitivity` | 11 | 'none' \| 'internal' \| 'customer' \| 'regulated'. |
| `engine/types.ts` | `Asset` | 13-21 | a business asset (criticality, sensitivity, records, exposure). |
| `engine/types.ts` | `Finding` | 23-44 | a vulnerability card (severity, visible likelihood, cost, tags, compliance, known-exploited, asset ref). |
| `engine/types.ts` | `EventEffect` | 48-60 | union of event effects (likelihoodBoost, capacityDelta, audit, addAsset, markKnownExploited, setExposure ...); end line approximate. |
| `engine/types.ts` | `GameEvent` | 62-71 | a scheduled news event wrapping an effect, with duration and tags. |
| `engine/types.ts` | `Economics` | 75-86 | dollar figures used by `impactOf`. |
| `engine/types.ts` | `ScenarioConfig` | 88-96 | rounds, capacity, first event round, etc. |
| `engine/types.ts` | `Scenario` | 98-105 | assets + findings + events + config + economics + meta. |
| `engine/types.ts` | `StrategyId` | 109-117 | union of the eight strategy ids. |
| `engine/types.ts` | `STRATEGY_IDS` | 120-129 | readonly array of all eight ids (end line approximate). |
| `engine/types.ts` | `RankContext` | 135-137 | ranker input carrying active modifiers. |
| `engine/types.ts` | `Ranker` | 140 | `(findings, assets, ctx?) => Finding[]`. |
| `engine/types.ts` | `Strategy` | 142-147 | id + ranker. |
| `engine/types.ts` | `GroundTruth` | 158-165 | seeded truth: true likelihoods, per-round rolls, event deck. |
| `engine/types.ts` | `Impact` | 169-175 | downtime, records, dollars for one incident. |
| `engine/types.ts` | `Incident` | 177-185 | an exploited finding in a round, with its impact. |
| `engine/types.ts` | `ActiveModifier` | 187-191 | a durational event effect still in force. |
| `engine/types.ts` | `Phase` | 193 | 'choose' \| 'resolved' \| 'finished'. |
| `engine/types.ts` | `RoundRecord` | 195-202 | what was fixed, what burned, audit result for one round. |
| `engine/types.ts` | `GameState` | 204-227 | backlog, assets, round, capacity, debt, modifiers, history. |
| `engine/types.ts` | `Game` | 229-232 | state + truth + seed. |
| `engine/types.ts` | `OutcomeTotals` | 236-239 | Impact plus incidentCount. |
| `engine/types.ts` | `OutcomeSummary` | 241-248 | totals and totalCost of a finished game. |
| `engine/types.ts` | `Scorecard` | 250-253 | player vs each strategy, rank/grade. |
| `engine/game.ts` | `validateScenario` | 26-72 | throws on inconsistent scenarios (duplicate ids, unaffordable finding, bad refs); also used by content tests. |
| `engine/game.ts` | `allFindings` | 77-85 | scenario findings plus event-added ones. |
| `engine/game.ts` | `rollTruth` | 87-106 | (private): all seeded randomness; optional deck override keeps the same dice. |
| `engine/game.ts` | `computeCapacity` | 110-117 | (private): base capacity + modifiers - emergency debt, floored at `minCapacity`. |
| `engine/game.ts` | `applyImmediate` | 125-152 | (exported for `hindsight`, not in the barrel): applies addAsset/markKnownExploited/setExposure effects. |
| `engine/game.ts` | `beginRound` | 159-177 | (private): draws the round's event, expires modifiers, sets capacity. |
| `engine/game.ts` | `CreateOptions` | 181-187 | options for `createGame` (deck override). |
| `engine/game.ts` | `createGame` | 189-210 | seed -> Game in round 1, 'choose' phase. |
| `engine/game.ts` | `costOf` | 212-220 | capacity cost of a set of findings. |
| `engine/game.ts` | `commitFixes` | 226-267 | validates picks, resolves the round, records it, accrues debt, finishes after the last round. |
| `engine/game.ts` | `nextRound` | 270-280 | 'resolved' -> next 'choose'. |
| `engine/game.ts` | `autoPick` | 283-286 | ids a strategy would fix this round. |
| `engine/game.ts` | `rankBacklog` | 289-291 | a strategy's ranked backlog with this round's events. |
| `engine/game.ts` | `commitScripted` | 298-307 | forgiving commit of a scripted pick list (skips burned/unaffordable). |
| `engine/game.ts` | `runScript` | 319-326 | play a whole game from per-round scripts. |
| `engine/game.ts` | `runStrategy` | 329-331 | play a whole game with one strategy (the counterfactual). |
| `engine/game.ts` | `summarize` | 333-355 | Game -> OutcomeSummary. |
| `engine/resolve.ts` | `exploitProbability` | 16-31 | trueLikelihood * baseRate * exposure * KEV * event boosts, capped at `maxRoundProbability`. |
| `engine/resolve.ts` | `impactOf` | 34-47 | downtime, records and dollars for a finding on an asset. |
| `engine/resolve.ts` | `ResolveInput` | 53-60 | inputs to `resolveRound`. |
| `engine/resolve.ts` | `ResolveResult` | 62-68 | exploited incidents and round outcome. |
| `engine/resolve.ts` | `resolveRound` | 74-126 | rolls each open finding against its probability, builds incidents, audit outcome, emergency debt. |
| `engine/strategies.ts` | `byKeys` | 21-35 | (private): builds a multi-key comparator with stable tie-break. |
| `engine/strategies.ts` | `severityFirst` | 40-43 | severity desc. |
| `engine/strategies.ts` | `threatFirst` | 46-50 | known-exploited, then likelihood. |
| `engine/strategies.ts` | `assetFirst` | 53-58 | asset criticality, then severity. |
| `engine/strategies.ts` | `complianceFirst` | 61-64 | compliance items first. |
| `engine/strategies.ts` | `cheapestFirst` | 67-70 | cost asc, then severity. |
| `engine/strategies.ts` | `likelihoodFirst` | 73-76 | likelihood only (EPSS-style). |
| `engine/strategies.ts` | `ssvcTier` | 83-92 | SSVC-style decision tier for a finding. |
| `engine/strategies.ts` | `ssvc` | 94-98 | ranker on `ssvcTier`. |
| `engine/strategies.ts` | `blendedScore` | 105-115 | blended score; reads active events via ctx. |
| `engine/strategies.ts` | `blended` | 117-120 | ranker on `blendedScore`; the only strategy that uses events. |
| `engine/strategies.ts` | `STRATEGIES` | 122-131 | Record of all eight `Strategy` objects. |
| `engine/strategies.ts` | `getStrategy` | 133-137 | lookup by id. |
| `engine/strategies.ts` | `pickUnderCapacity` | 143-154 | greedy fill, not a knapsack. |
| `engine/scorecard.ts` | `buildScorecard` | 10-16 | requires a finished game; ranks the player against every strategy on the same seed. |
| `engine/scorecard.ts` | `LongRunRow` | 18-23 | meanCost + winShare. |
| `engine/scorecard.ts` | `longRun` | 30-48 | all strategies over seeds 1..n. |
| `engine/scorecard.ts` | `longRunOrder` | 51-53 | strategy ids sorted by mean cost. |
| `engine/scorecard.ts` | `ReplayGrade` | 55-63 | yourMean, strategyMeans, ratio, years. |
| `engine/scorecard.ts` | `replayGrade` | 83-106 | replays the player's picks as a script through `years` fresh-dice years; ratio vs best strategy mean. |
| `engine/scorecard.ts` | `ReplayLuck` | 108-116 | sorted replay costs + share of replays costlier than the real year. |
| `engine/scorecard.ts` | `replayLuck` | 123-136 | where the actual year sits in the replay distribution (default 100 years); feedback only. |
| `engine/scorecard.ts` | `Coverage` | 138-145 | fixes, used, missed. |
| `engine/scorecard.ts` | `coverage(scenario, game)` | 161-192 | B20: replays the player's year under its own truth; a fix is used when its roll in its fix round or later falls under the probability it would have had open then. used + missed = break-ins of a no-fix year. |
| `engine/style.ts` | `NearestInstinct` | 4-9 | winning id plus mean overlap per strategy. |
| `engine/style.ts` | `overlap` | 12-19 | Jaccard of two pick lists; two empty lists match. |
| `engine/style.ts` | `nearestInstinct(scenario, game, ids)` | 28-51 | replays the player's year (same seed and deck) and, each quarter, scores every strategy's `autoPick` against the player's fixes; mean over quarters; ties go to the earliest id. Tests: `engine/__tests__/style.test.ts` (65). |
| `engine/hindsight.ts` | `HindsightTier` | 6 | 0..3. |
| `engine/hindsight.ts` | `HindsightItem` | 8-16 | Finding, tier, fixedRound, brokenInto. |
| `engine/hindsight.ts` | `hindsight(scenario, game)` | 28-52 | every finding the year had (pack plus event-added from draws so far), with each drawn event's permanent effects replayed via `applyImmediate` (fixed findings included); tier from `ssvcTier`, ordered by the `ssvc` ranker; durational effects ignored. Tests: `engine/__tests__/hindsight.test.ts` (125). |
| `engine/guess.ts` | `GUESS_STRATEGIES` | 5 | severityFirst, threatFirst, assetFirst, cheapestFirst (visible info only). |
| `engine/guess.ts` | `guessCandidates(game, ids?, n = 4)` | 14-37 | round-robin over the instincts' `rankBacklog` orders, each offering its best problem not yet offered, until n distinct; no randomness, never the dice. |
| `engine/guess.ts` | `GuessOutcome` | 39-46 | |
| `engine/guess.ts` | `guessOutcomes(game, ids)` | 48-56 | fixed round and first real break-in round per id. Tests: `engine/__tests__/guess.test.ts`. |
| `engine/prng.ts` | `Rng` | 7-14 | interface with `next`, `int`, `shuffle`. |
| `engine/prng.ts` | `mulberry32` | 16-25 | seed -> uniform [0,1) generator. |
| `engine/prng.ts` | `createRng` | 27-45 | wraps mulberry32 into an `Rng`. |
| `engine/prng.ts` | `seedFromString` | 48-55 | FNV-1a 32-bit string -> uint32. |
| `engine/tuning.ts` | `TUNING` | 7-39 | `baseRate` 0.22; `maxRoundProbability` 0.9; `exposureFactor` { exposed: 1.0, internal: 0.25 }; `knownExploitedMultiplier` 1.8; `likelihoodNoise` 0.3; `likelihoodFloor` 0.02; `minCapacity` 1; `maxEmergencyDebt` 2; `impact.downtimeDaysByCriticality` [0, 0.25, 0.5, 1, 2, 4]; `impact.downtimeSeverityMin` 0.4; `impact.downtimeSeveritySpan` 0.8; `impact.recordsFraction` { none: 0, internal: 0, customer: 0.35, regulated: 0.5 }; `impact.dollarsPerSeverityPoint` 350 |
| `engine/tuning.ts` | `SENSITIVITY_WEIGHT` | 41 | { none: 0.2, internal: 0.5, customer: 0.8, regulated: 1.0 }. |

### Markers
- No TODO, FIXME or commented-out code found in `engine/` or `engine/__tests__/`.

## Content (`content/`)

Scenario packs (dental, manufacturer, ecommerce) plus all player-facing copy for the two skins (smallbiz, pro). A pack is an engine `Scenario` (id, assets, findings, events, config) wrapped in `meta` (name, tagline, intro, IT person, audit text, icons, voice, asset notes), with short `headlines` merged in by `applyHeadlines`. Every pack has 30 findings built with `f(...)`, 2 more findings added by its `new-*` event, and 7 events.

Files (line counts as of 2026-12-09):

- `content/types.ts` (71 lines): Pack and meta types, plus the helper that applies headlines.
- `content/index.ts` (16 lines): Pack registry.
- `content/insurer.ts` (94 lines): B26: questionnaire findings (`compliance: true`) grouped into plain control families for the report. Pure; labels in `copy.report.insurer`.
  - Tests: `content/__tests__/insurer.test.ts` (124): every questionnaire finding in one family, scripted counts, event-added findings, copy never claims acceptance.
- `content/pro.ts` (32 lines): Practitioner edition configuration over the same packs.
- `content/copy/smallbiz.ts` (535 lines): All smallbiz skin strings (no jargon allowed), plus grading helpers.
- `content/copy/pro.ts` (195 lines): All pro skin strings, method descriptions and the published scoring formula.
  - `Grade` type and `gradeForRatio(ratio)` (B30: moved here from smallbiz copy).
- `content/scenarios/dental.ts` (390 lines): Bright Smile Family Dental, a dental office; 30 findings plus 2 event-added, 7 events, IT person Marcus, cash 250000.
  - `f(id, assetId, plainTitle, techTitle, severity, likelihood, fixCost, opts{kev, compliance, tags})`: finding builder, now in `content/scenarios/builder.ts` (shared by all three packs). Line numbers below for dental, manufacturer and ecommerce are approximate, about 23 lines earlier than listed.
  - `dental` export: `applyHeadlines(base, headlines)`.
- `content/scenarios/manufacturer.ts` (390 lines): Kessler Precision Machining, a machine shop; 30 findings plus 2 event-added, 7 events, IT person Dave, cash 400000.
- `content/scenarios/ecommerce.ts` (390 lines): Hollow Oak Goods, an online store; 30 findings plus 2 event-added, 7 events, IT person Priya, cash 350000.
- `content/__tests__/packs.test.ts` (47 lines): Runs per pack via `describe.each(allPacks)`: pack validates; every finding has a short jargon-free headline and jargon-free plain title (JARGON regex: CVE, CVSS, EPSS, KEV, RCE, TLS, MFA, etc.); event plain text is jargon-free; every asset (including event-added) has an icon and a note; pack has voice lines and cash.
- `content/__tests__/formula.test.ts` (53 lines): Checks the published formula against the engine: `blendedScore` is reproduced from the published weights, and `FORMULA` copy states the same constants. No TODO, FIXME or commented-out code found in `content/`.
- `content/__tests__/copy.test.ts` (649 lines): `sortChipsFor`, `strategyNamesFor`, `gradeForRatio`, `ordinal`, smallbiz copy builders, every pack feeds the copy builders, pro copy, `content/pro`, `applyHeadlines`, result line (B1), player style (B5), break-in why line (B24), dice explainer (B25) (figures computed from `TUNING`, jargon-free, "same dice" once).
- `content/__tests__/events.test.ts` (27 lines): Per pack (`describe.each`): event copy checks.
- `content/scenarios/builder.ts` (24 lines): The `f(...)` finding builder shared by the three packs.

| File | Symbol | Lines | What |
|---|---|---|---|
| `content/types.ts` | `ScenarioMeta` | 8-52 | name, kind, tagline, intro[], itPersonName, people, audit{}, roundLabel, assetIcons, cashOnHand, voice{handover, quiet[], breach[], audit, emergency}, assetNotes. |
| `content/types.ts` | `ScenarioPack` | 54-58 | `Scenario` plus `meta` and `ready` flag (false shows as coming soon). |
| `content/types.ts` | `applyHeadlines(pack, headlines)` | 61-71 | sets `headline` on every finding, including event-added ones (addAsset effects). |
| `content/index.ts` | `allPacks` | 7 | [dental, manufacturer, ecommerce]. |
| `content/index.ts` | `scenarios` | 10 | ready packs only. |
| `content/index.ts` | `getPack(id)` | 12-14 | |
| `content/index.ts` | `defaultPackId` | 16 | Dental. |
| `content/insurer.ts` | `INSURER_FAMILIES` | 10-23 | mfa, backup, remote, updates, training, av, segmentation, access, passwords, encryption, payments, other. |
| `content/insurer.ts` | `FAMILY_TAGS` | 28-40 | tag to family map; first match wins. |
| `content/insurer.ts` | `insurerFamilyOf` | 43-49 | |
| `content/insurer.ts` | `questionnaireFindings` | 66-76 | pack findings plus those added by events the year drew. |
| `content/insurer.ts` | `insurerYear` | 79-94 | one row per family: total, fixed, all/some/none. |
| `content/pro.ts` | `PRO_CONFIG` | 10 | rounds 8, capacityPerRound 5, firstEventRound 1. |
| `content/pro.ts` | `toPro(pack)` | 12-18 | copies a pack with PRO_CONFIG applied; meta passes through (B31 dropped the unread `roundLabel: 'Sprint'` override; pro copy says Sprint itself). |
| `content/pro.ts` | `proPacks` | 20 | ready packs mapped through `toPro`. |
| `content/pro.ts` | `getProPack(baseId)` | 23-26 | |
| `content/pro.ts` | `baseIdOf(pack)` | 29 | base pack id of a pro variant (inverse of `toPro`'s id) |
| `content/pro.ts` | `defaultProPackId` | 32 | |
| `content/copy/smallbiz.ts` | `SMALLBIZ_STRATEGY_IDS` | 15-22 | strategy order shown in the report. |
| `content/copy/smallbiz.ts` | `sortChipsFor(meta)` | 31-39 | sort chips for the round screen; `SortChip` is its type. |
| `content/copy/smallbiz.ts` | `strategyNamesFor(meta)` | 42-53 | a private `cap` helper follows it. |
| `content/copy/smallbiz.ts` | `oneIn(p)` | 61 | B25 figure helper: "1 in N". |
| `content/copy/smallbiz.ts` | `timesAs(ratio)` | 66 | B25 figure helper: "twice", "4 times". |
| `content/copy/smallbiz.ts` | `copy` | 71-466 | all player-facing strings, no jargon. Top-level keys: `siteTitle`/`siteSubtitle`, `intro` (`playedHere` (B21), howItWorks), `round` (coach), `reveal` (`why`/`whyLine` (B24), months), `report` (`beatLine`, `coverageLine` (B20), `deviceLine` (B21), player style `styleKicker`/`style`, totals, B39 `hindsight`: labels Fix now/Soon/Watch/Leave, `summary(total, fixed, first)`, `status(fixedRound, brokenInto)`, never the decision tree's names; B40 `guessAgain`: `before`, `status(fixedRound, brokenRound)`, `changed`, `stuck`, `note`), B40 `guess` (before-guess screen: heading, lead, `meta(room, points)`, lock, skip), `dice` (B25, heading and six lines; figures from `TUNING` baseRate, exposureFactor, knownExploitedMultiplier), `a11y`. The key rows below point into it. |
| `content/copy/smallbiz.ts` | `siteSubtitle` | 73-74 | |
| `content/copy/smallbiz.ts` | `intro` | 75 | |
| `content/copy/smallbiz.ts` | `playedHere` | 85 | |
| `content/copy/smallbiz.ts` | `round` | 118 | |
| `content/copy/smallbiz.ts` | `reveal` | 162 | |
| `content/copy/smallbiz.ts` | `whyLine` | 187 | |
| `content/copy/smallbiz.ts` | `report` | 198 | |
| `content/copy/smallbiz.ts` | `beatLine` | 206 | |
| `content/copy/smallbiz.ts` | `coverageLine` | 218 | |
| `content/copy/smallbiz.ts` | `deviceLine` | 250 | |
| `content/copy/smallbiz.ts` | `style` | 262 | |
| `content/copy/smallbiz.ts` | `hindsight` | 341-362 | |
| `content/copy/smallbiz.ts` | `guessAgain` | 364 | |
| `content/copy/smallbiz.ts` | `guess` | 108 | |
| `content/copy/smallbiz.ts` | `dice` | 450 | |
| `content/copy/smallbiz.ts` | `a11y` | 462 | |
| `content/copy/smallbiz.ts` | `StyleCopy` | 468 | |
| `content/copy/smallbiz.ts` | `styleFor(id)` | 471 | style title and line, blended for ids the report does not show. |
| `content/copy/smallbiz.ts` | `ordinal(n)` | 477 | `capitalise` is exported too (B30, also used by ReportCard). `Grade` and `gradeForRatio` moved to copy/pro.ts (B30). |
| `content/copy/smallbiz.ts` | `BreakInReason` | 483 | B24 break-in "why" line. `LIKELY_DOOR` (0.5, a wording threshold); `breakInReasons(finding, asset, modifiers, flagged)` (at most two of exposed, warned, used, likely, in that order; empty when none); `breakInWhy` (the "Why: ..." line or undefined); `flaggedByEvents(events, drawnIds)` (findings events marked as already used). |
| `content/copy/smallbiz.ts` | `LIKELY_DOOR` | 486 | |
| `content/copy/smallbiz.ts` | `breakInReasons(finding, asset, modifiers, flagged)` | 497 | |
| `content/copy/smallbiz.ts` | `breakInWhy` | 516 | |
| `content/copy/smallbiz.ts` | `flaggedByEvents(events, drawnIds)` | 527 | |
| `content/copy/pro.ts` | `Method` | 11 | |
| `content/copy/pro.ts` | `METHODS` | 21-36 | |
| `content/copy/pro.ts` | `methodById` | 38 | strategy descriptions. |
| `content/copy/pro.ts` | `FORMULA` | 41-52 | the published scoring formula: heading, lines, note; tested against the engine by formula.test.ts. |
| `content/copy/pro.ts` | `lines` | 43 | |
| `content/copy/pro.ts` | `pro` | 54-178 | all pro skin strings: `title`/`edition`/`subtitle`, `intro` (rules), `round` (cols), `result`, `report` (nav, cols, longRunCols, truthCols), `footer` (link flintscope.com). The key rows below point into it. |
| `content/copy/pro.ts` | `subtitle` | 57-59 | |
| `content/copy/pro.ts` | `intro` | 59 | |
| `content/copy/pro.ts` | `round` | 80 | |
| `content/copy/pro.ts` | `result` | 116 | |
| `content/copy/pro.ts` | `report` | 129 | |
| `content/copy/pro.ts` | `footer` | 167 | |
| `content/scenarios/dental.ts` | `assets` | 16-26 | asset list. |
| `content/scenarios/dental.ts` | `findings` | 28-166 | 30 `f(...)` calls. |
| `content/scenarios/dental.ts` | `hygienistLaptop` | 168-175 | asset added by the new-hygienist event. |
| `content/scenarios/dental.ts` | `events` | 177-280 | 7 events (vpn-zero-day, slow-quarter, quiet-quarter, insurance-form, invoice-phishing, new-hygienist with 2 findings, billing-sync). |
| `content/scenarios/dental.ts` | `base` | 282-353 | id, ready, config (4 rounds, economics), meta (intro, audit, roundLabel, assetIcons, cashOnHand, voice, assetNotes). |
| `content/scenarios/dental.ts` | `headlines` | 355-388 | id to short headline map, about 31 entries. |
| `content/scenarios/manufacturer.ts` | `assets` | 17-27 | `f(...)` imported from `scenarios/builder.ts`. |
| `content/scenarios/manufacturer.ts` | `findings` | 29-167 | 30 `f(...)` calls. |
| `content/scenarios/manufacturer.ts` | `newMachine` | 169-176 | asset added by the new-machine event. |
| `content/scenarios/manufacturer.ts` | `events` | 178-280 | 7 events (vendor-tool-zero-day, rush-order, slow-quarter, customer-questionnaire, po-phishing, new-machine with 2 findings, shop-floor-exposed). |
| `content/scenarios/manufacturer.ts` | `base` | 282-353 | config, meta (intro, audit, assetIcons, cashOnHand, voice, assetNotes). |
| `content/scenarios/manufacturer.ts` | `headlines` | 355-388 | `manufacturer` export. |
| `content/scenarios/ecommerce.ts` | `assets` | 17-27 | `f(...)` imported from `scenarios/builder.ts`. |
| `content/scenarios/ecommerce.ts` | `findings` | 29-167 | 30 `f(...)` calls. |
| `content/scenarios/ecommerce.ts` | `newMarketplace` | 169-176 | asset added by the new-marketplace event. |
| `content/scenarios/ecommerce.ts` | `events` | 178-280 | 7 events (payment-plugin-zero-day, peak-season, slow-quarter, processor-questionnaire, password-dump, new-marketplace with 2 findings, warehouse-exposed). |
| `content/scenarios/ecommerce.ts` | `base` | 282-353 | config, meta (intro, audit, assetIcons, cashOnHand, voice, assetNotes). |
| `content/scenarios/ecommerce.ts` | `headlines` | 355-388 | `ecommerce` export. |

## Small-business skin (`skins/smallbiz/`, served at `/`)

Screen flow is Intro -> Guess (B40, skippable; never on a playtest link) -> Round -> RoundResult -> ReportCard (`Screen` = intro | guess | round | result | report). All state lives in `App.tsx` (pack id, seed, session with game, screen); the URL carries pack and seed (`b`, `s`, rewritten by `writeUrl` on every change) plus playtest params.

Files (line counts as of 2026-12-09):

- `index.html` (17 lines): repo root Entry page: title "What First", inline SVG favicon, `<div id="app">`, loads `/skins/smallbiz/main.tsx`.
- `skins/smallbiz/main.tsx` (14 lines): Mounts `App` into `#app`; throws if `#app` is missing.
- `skins/smallbiz/App.tsx` (251 lines): Top-level state, URL sync, screen switch and footer.
  - URL params (parsed in `@skins/shared`, called from App): `b` (alias `business`) and `s` (alias `seed`) via `readUrl()` (impl in `skins/shared/seed.ts`); `fix` (`q<round>:id,id;...`), `auto` (strategy id) and `debug` (`1`/`true`) via `readPlaytest(window.location.search)` (impl in `skins/shared/playtest.ts`). `applyPlaytest` builds a pre-played session when `hasPlaytest`; `debug` is passed to `Round`.
  - Effects: `writeUrl(packId, seed)` on every change; focus the screen heading and scroll to top on screen/round change (skips first mount).
- `skins/smallbiz/config.ts` (75 lines): Skin copy config.
- `skins/smallbiz/hooks.ts` (22 lines)
- `skins/smallbiz/stats.ts` (104 lines): The record on this device (B21): years played and best (lowest) year cost per pack, in localStorage key `whatfirst:stats` (`STATS_KEY`), every access in try/catch. No streaks.
- `skins/smallbiz/reveal.ts` (69 lines): Timed month-by-month reveal engine for RoundResult (no Preact).
- `skins/smallbiz/theme.css` (89 lines): brand tokens in `:root`, the metric-matched fallback faces before it. Tokens: --brass, --brass-deep, --brass-text, --brass-soft, --ink, --ink-soft, --slate, --slate-soft, --paper, --paper-deep, --card, --line, --good, --good-soft, --bad, --bad-soft, --warn, --warn-soft, --font-body, --font-display, --font-mono, --text, --text-sm, --text-lg, --text-xl, --text-2xl, --leading, --space-1..6, --space-8, --radius, --radius-sm, --measure, --shadow, --focus.
- `skins/smallbiz/app.css` (2111 lines): imports theme.css. The table has one row per section comment. Breakpoints: `min-width: 760px` (desktop two-column layouts) and `max-width: 759px` (asset panel as a bottom sheet, reveal order on phones); `min-width: 560px` (map, attacker year) and `max-width: 559px` (event slip, comparison fold, replay buttons); `pointer: coarse` (full-size toggle target). Motion is opt-in under `prefers-reduced-motion: no-preference` (several blocks), with no `reduce` block; keyframes shake, crack, drop, grow, sheet-in, rise. `forced-colors: active` blocks sit in Guess, Report, the attacker year and Forced colours.
- `skins/smallbiz/screens/Intro.tsx` (131 lines)
  - Picker icon from `pack.meta.kindIcon` (B30; was a `KIND_ICON` map of pack ids).
- `skins/smallbiz/screens/Round.tsx` (351 lines)
- `skins/smallbiz/screens/RoundResult.tsx` (228 lines)
- `skins/smallbiz/screens/ReportCard.tsx` (506 lines)
  - `capitalise` imported from smallbiz copy (B30).
- `skins/smallbiz/screens/AttackerYear.tsx` (94 lines)
  - `CLOSE_CALL_CAP` (2) and `AttackerYear` (B48): the year from the attacker's side from engine `attackerView`. h1 takes focus on mount; the count line (`copy.report.attacker.count`: distinct locked doors later tried, break-ins); one `.card` per quarter with each try as `.atk--{outcome}` (a word tag, title, room, line); close calls past the cap fold into `moreClose`; never odds or rolls. Back button calls `onBack`. Styles in app.css after the hindsight block. Tests `AttackerYear.test.tsx`, plus a per-pack jargon render in `screens.test.tsx`.
- `skins/smallbiz/screens/Guess.tsx` (42 lines)
  - `Guess` (B40): before quarter 1, h1 "Before you start: which fix matters most?", `GuessPicker` of the four candidates, Lock it in (disabled until a pick) and a Skip link-button.
- `skins/smallbiz/components/GuessPicker.tsx` (54 lines)
  - `GuessPicker` (B40): native radio group in a fieldset (visually hidden legend), one row per problem with title, room and points, optional note line, `disabled` once locked. Used by Guess and ReportCard.
- `skins/smallbiz/components/FindingCard.tsx` (65 lines)
- `skins/smallbiz/components/BusinessMap.tsx` (95 lines)
- `skins/smallbiz/components/CashPile.tsx` (75 lines)
- `skins/smallbiz/components/LuckStrip.tsx` (56 lines)
- `skins/smallbiz/components/DiceExplainer.tsx` (20 lines)
- `skins/smallbiz/components/Icon.tsx` (56 lines)
- `skins/smallbiz/components/QuarterPips.tsx` (18 lines)
- `skins/smallbiz/cta.ts` (36 lines)
- `skins/smallbiz/components/CtaPanel.tsx` (53 lines)
- `skins/smallbiz/components/ShareImage.tsx` (258 lines)
- `skins/smallbiz/screens.test.tsx` (257 lines): Render smoke tests over every pack: Intro renders; a whole auto-played game through Round, RoundResult and ReportCard with no jargon terms; ReportCard ledger counts break-ins only, not a failed audit; FindingCard that will not fit stays focusable with aria-disabled.
- `skins/smallbiz/reveal.test.ts` (67 lines): `startReveal`: plays every month and hit then finishes once; skip cancels pending; skip after end or twice does not re-finish; stop cancels without finishing.
- `skins/smallbiz/App.test.tsx` (24 lines): App-level render test.
- `skins/smallbiz/App.flow.test.tsx` (455 lines): App flow tests (intro to report, URL sync, playtest links); Reload keeps the year (B7); the record on this device (B21: counted once, not on a reload of the report, not for playtests, no line when storage is blocked).
- `skins/smallbiz/stats.test.ts` (84 lines): `stats.ts` (B21): malformed storage, best per pack, played count, storage that throws.
- `skins/smallbiz/components/components.test.tsx` (723 lines): Component tests: Icon (including fallback to monitor), FindingCard, BusinessMap, CashPile, LuckStrip, QuarterPips, ShareImage.
- `skins/smallbiz/components/DiceExplainer.test.tsx` (54 lines): B25: the dice fold renders closed with every line, on the Intro after How it works and on the report after the long run.
- `skins/smallbiz/screens/Round.test.tsx` (441 lines): Round screen tests.
- `skins/smallbiz/screens/RoundResult.test.tsx` (338 lines): RoundResult screen tests; each revealed break-in shows its why line (B24).
- `skins/smallbiz/theme.test.ts` (85 lines): Reads theme.css and checks every listed text/background token pairing clears WCAG AA 4.5:1.

| File | Symbol | Lines | What |
|---|---|---|---|
| `skins/smallbiz/App.tsx` | `Screen` | 18 | intro, guess, round, result or report. |
| `skins/smallbiz/App.tsx` | `BeforeGuess` | 21-25 | B40: candidates and picked; App state only, never sessionStorage or the URL. `start` sets it from `guessCandidates` unless `hasPlaytest`; the guess screen saves the year as `round` so a reload skips it; passed to ReportCard as `guess` only when picked. |
| `skins/smallbiz/App.tsx` | `Session` | 26-32 | pack, seed, game, `scripted` (playtest start, never counted in the device record). |
| `skins/smallbiz/App.tsx` | `lockGuess` | 122 | |
| `skins/smallbiz/App.tsx` | `skipGuess` | 127 | |
| `skins/smallbiz/App.tsx` | `App` | 34-251 | state (packId, seed, session, screen, device record); `advance` records the finished year in `stats.ts` on the step into the report, so a resumed report never counts twice; renders the four screens and the footer. |
| `skins/smallbiz/App.tsx` | `deviceYear` | 72 | |
| `skins/smallbiz/App.tsx` | `playedHere` | 75 | |
| `skins/smallbiz/App.tsx` | `start` | 105 | |
| `skins/smallbiz/App.tsx` | `commit` | 132 | |
| `skins/smallbiz/App.tsx` | `advance` | 141 | |
| `skins/smallbiz/config.ts` | `tagLink` | 15 | UTM tags on links out (B3). |
| `skins/smallbiz/config.ts` | `cta` | 22-67 | call-to-action content used by CtaPanel; per-mood copy `worstMiss`, `rough`, `lucky` (B6). |
| `skins/smallbiz/config.ts` | `worstMiss` | 46 | |
| `skins/smallbiz/config.ts` | `rough` | 52 | |
| `skins/smallbiz/config.ts` | `lucky` | 60 | |
| `skins/smallbiz/config.ts` | `footer` | 69-75 | footer line (games and record stay on this device, B21) and home/pro links (App; also exported name collides with content/copy/pro.ts, separate symbol). |
| `skins/smallbiz/hooks.ts` | `usePrefersReducedMotion` | 3-22 | reads and tracks the media query. |
| `skins/smallbiz/stats.ts` | `DeviceStats` | 9 | |
| `skins/smallbiz/stats.ts` | `DeviceStanding` | 18 | first, firstHere, newBest or notBest. |
| `skins/smallbiz/stats.ts` | `DeviceYear` | 20 | |
| `skins/smallbiz/stats.ts` | `emptyStats` | 30 | pure; the pure helpers are `emptyStats`, `parseStats`, `recordYear` and `standingOf`. |
| `skins/smallbiz/stats.ts` | `parseStats` | 37 | malformed storage reads as empty. |
| `skins/smallbiz/stats.ts` | `recordYear` | 55 | |
| `skins/smallbiz/stats.ts` | `standingOf` | 64 | for a resumed report. |
| `skins/smallbiz/stats.ts` | `loadStats` | 77 | storage access: `loadStats`, `saveStats`, `recordFinishedYear`. |
| `skins/smallbiz/stats.ts` | `saveStats` | 86 | false when storage is blocked. |
| `skins/smallbiz/stats.ts` | `recordFinishedYear` | 101 | undefined when it could not save, so the report shows no line. |
| `skins/smallbiz/reveal.ts` | `MONTH_MS` | 3 | |
| `skins/smallbiz/reveal.ts` | `BREAK_MS` | 4 | exported, only used in reveal.ts. |
| `skins/smallbiz/reveal.ts` | `LEAD_MS` | 5 | |
| `skins/smallbiz/reveal.ts` | `RevealHandlers` | 7-14 | |
| `skins/smallbiz/reveal.ts` | `RevealRun` | 16-21 | interface. |
| `skins/smallbiz/reveal.ts` | `startReveal` | 27-69 | schedules months and hits, returns `{skip, stop}`; finishes once. |
| `skins/smallbiz/screens/Intro.tsx` | `teamSheetHref` | 24 | B27, `<BASE_URL>team/?b=<pack>`, the team host sheet for a business. |
| `skins/smallbiz/screens/Intro.tsx` | `Intro` | 28-131 | pick a business and seed text, start button; `DiceExplainer` fold (B25, after How it works); team host sheet link (B27, `copy.intro.teamLink`); years played on this device (B21, when over 0). |
| `skins/smallbiz/screens/Round.tsx` | `narrowScreen` | 16 | under 760 px, where the asset panel is a bottom sheet (B23). |
| `skins/smallbiz/screens/Round.tsx` | `Round` | 28-351 | choose up to the quarter's fix budget. State selected/chip/order/active; an effect focuses after render and another when the panel opens (focus the title; on phones no page scroll, sheet back to top); helpers `toggle`, `useChip`, `clear`, `closePanel`, `removePick`, `odds`; Go to Fix closes the sheet first on phones; renders BusinessMap, FindingCard list, picks strip, commit bar. |
| `skins/smallbiz/screens/Round.tsx` | `toggle` | 75 | |
| `skins/smallbiz/screens/Round.tsx` | `useChip` | 85 | |
| `skins/smallbiz/screens/Round.tsx` | `clear` | 92 | |
| `skins/smallbiz/screens/Round.tsx` | `closePanel` | 99 | |
| `skins/smallbiz/screens/Round.tsx` | `removePick` | 105 | |
| `skins/smallbiz/screens/Round.tsx` | `odds` | 147 | |
| `skins/smallbiz/screens/RoundResult.tsx` | `RoundResult` | 27-228 | plays the reveal via `startReveal`; state month/revealedCount/breaking; an effect runs the reveal; hits per asset; per-break-in `why` lines (B24, `breakInWhy`, shown as `.hit__why small`); renders BusinessMap, CashPile and the one Skip button (header, `.round-head__stats`), hit list, next button; root gets `reveal--done` when over (phones put the side column first). |
| `skins/smallbiz/screens/ReportCard.tsx` | `samePicks` | 37-45 | compares two games' picks. |
| `skins/smallbiz/screens/ReportCard.tsx` | `ReportCard` | 83-506 | player style from `nearestInstinct` (shown under the lead), coverage line from `coverage` (B20, under the beat line), device record line (B21, `device` prop), final ledger by quarter (break-ins only), insurer questions from `insurerYear` (B26, section after the ledger: summary, closed fold of families with status in words, fine print), looking back from `hindsight` (B39, section after the insurer card: Fix now summary, one-line explanation, closed fold of four labelled groups `HINDSIGHT_TIERS` with each finding's status), B40 guess again (optional `guess` prop; `section.guess-again` right after the hindsight card: first pick, the four with `guessOutcomes` status lines, `GuessPicker` again, then a changed/stuck line and note in a `role=status` box that takes focus), cost ties, LuckStrip, ShareImage data, copy-link state, `DiceExplainer` fold under the long run (B25), CTA mood (panel above the replay buttons after a rough year, else below), replay buttons. B48: `attackerOpen` state with a focus-back effect; the "See the year from the other side" button `.attacker-open` after the lesson card; while open the report stays mounted with `hidden` and `AttackerYear` renders after it, so Back keeps the report's state and focuses the button. |
| `skins/smallbiz/screens/ReportCard.tsx` | `HINDSIGHT_TIERS` | 48 | |
| `skins/smallbiz/components/FindingCard.tsx` | `findingTitle` | 15 | shared `headline ?? plainTitle` helper (used by Round, RoundResult, ReportCard). |
| `skins/smallbiz/components/FindingCard.tsx` | `FindingCard` | 17-65 | one problem card; expandable, picked/fits/badge/debug, aria-disabled when it will not fit. |
| `skins/smallbiz/components/BusinessMap.tsx` | `exploitsByAsset` | 5 | exploited incidents per asset, optional `beforeRound`; shared by Round and RoundResult. |
| `skins/smallbiz/components/BusinessMap.tsx` | `openOn` | 11 | open problems on an asset; shared by Round and RoundResult. |
| `skins/smallbiz/components/BusinessMap.tsx` | `TileInfo` | 14-24 | tile data interface. |
| `skins/smallbiz/components/BusinessMap.tsx` | `BusinessMap` | 38-95 | grid of asset tiles with shake/break states; onSelect. |
| `skins/smallbiz/components/CashPile.tsx` | `CashPile` | 17-75 | animated cash number (own tween; skips under reduced motion). |
| `skins/smallbiz/components/LuckStrip.tsx` | `LuckStrip` | 20-56 | 100-replay cost strip with this year's marker and median. |
| `skins/smallbiz/components/DiceExplainer.tsx` | `DiceExplainer` | 9-20 | B25: closed native `details.fold.dice` "How the dice work" with `copy.dice.lines`; on the Intro and the report. |
| `skins/smallbiz/components/Icon.tsx` | `ICONS` | 6-28 | name -> SVG path map (also read by content/__tests__/packs.test.ts). |
| `skins/smallbiz/components/Icon.tsx` | `Icon` | 37-56 | renders an icon by name. |
| `skins/smallbiz/components/QuarterPips.tsx` | `QuarterPips` | 8-18 | progress pips for the quarters. |
| `skins/smallbiz/cta.ts` | `ctaMood` | 17 | `lucky` (luck line 80+ and no failed audit), `rough` (20 or under, or a failed audit), else `middle`. |
| `skins/smallbiz/cta.ts` | `LUCKY_AT` | 14-15 | thresholds `LUCKY_AT` and `ROUGH_AT`. |
| `skins/smallbiz/cta.ts` | `worstMiss` | 29 | the costliest break-in, audit failures left out. |
| `skins/smallbiz/components/CtaPanel.tsx` | `CtaPanel` | 16 | lucky leads with the Free Six, Starter underneath; rough and middle lead with the Starter; names the worst miss. Test `CtaPanel.test.tsx`. |
| `skins/smallbiz/components/ShareImage.tsx` | `ShareRow` | 5 | |
| `skins/smallbiz/components/ShareImage.tsx` | `ShareData` | 12 | exported interface (with `ShareRow`); `style` is the title. |
| `skins/smallbiz/components/ShareImage.tsx` | `H` | 26 | `W` and `H`, the 1200x630 card size. |
| `skins/smallbiz/components/ShareImage.tsx` | `token` | 29-36 | read a CSS custom property with fallback. |
| `skins/smallbiz/components/ShareImage.tsx` | `draw` | 38-163 | async canvas painter for the 1200x630 share card (`async function draw(canvas, d: ShareData)`); player style beside the loss at x 420. |
| `skins/smallbiz/components/ShareImage.tsx` | `roundRect` | 165-173 | |
| `skins/smallbiz/components/ShareImage.tsx` | `truncate` | 175-180 | |
| `skins/smallbiz/components/ShareImage.tsx` | `ShareImage` | 186-258 | renders the canvas to a PNG data URL (state src/busy/failed, effect). |
| `skins/smallbiz/theme.css` | `@font-face` | 15-38 | metric-matched fallback faces. |
| `skins/smallbiz/theme.css` | `:root` | 39-89 | brand tokens. |
| `skins/smallbiz/app.css` | `Base` | 3-138 | includes the shared `summary` rule, the forced-colors focus note, the in-flow "Go to Fix" skip link and the small-caps label. |
| `skins/smallbiz/app.css` | `Shell` | 139-183 | |
| `skins/smallbiz/app.css` | `Cards and bits` | 184-260 | |
| `skins/smallbiz/app.css` | `Buttons` | 261-322 | |
| `skins/smallbiz/app.css` | `Intro` | 323-457 | |
| `skins/smallbiz/app.css` | `Guess` | 458-561 | B40: `.guess`, `.guess-pick__*`. |
| `skins/smallbiz/app.css` | `Round head` | 562-668 | |
| `skins/smallbiz/app.css` | `Round grid` | 669-685 | |
| `skins/smallbiz/app.css` | `Event slip` | 686-739 | |
| `skins/smallbiz/app.css` | `Chips` | 740-781 | |
| `skins/smallbiz/app.css` | `Map` | 782-930 | |
| `skins/smallbiz/app.css` | `Panel` | 931-1118 | phone bottom sheet under 760 px (B23): fixed, 60vh, own scroll, covers the commit bar; `.round--sheet` pads the page. |
| `skins/smallbiz/app.css` | `Picks strip` | 1119-1173 | |
| `skins/smallbiz/app.css` | `Commit bar` | 1174-1209 | |
| `skins/smallbiz/app.css` | `Reveal` | 1210-1337 | |
| `skins/smallbiz/app.css` | `Report` | 1338-1716 | luck strip, player style, then the folds below. |
| `skins/smallbiz/app.css` | `the dice fold under the long run` | 1717-1722 | B25. |
| `skins/smallbiz/app.css` | `what an insurer would ask` | 1723-1763 | B26 `.insurer__*`. |
| `skins/smallbiz/app.css` | `looking back` | 1764-1838 | B39 `.hindsight__*`; B40 `.guess-again__*` follows it. |
| `skins/smallbiz/app.css` | `the year from the other side` | 1839-1967 | B48 `.atk--*` styles for AttackerYear. |
| `skins/smallbiz/app.css` | `the costliest miss` | 1968-2058 | B6. |
| `skins/smallbiz/app.css` | `Motion` | 2059-2090 | sheet slide-in (phones only). |
| `skins/smallbiz/app.css` | `Forced colours` | 2091-2111 | sheet top edge. |

### Team host sheet (B27, `team/index.html`, served at `/team/`, always built)
- `team/index.html` (18 lines): loads `skins/smallbiz/team/main.tsx` (13), which sets `document.title` and mounts `HostSheet`.
- `skins/smallbiz/team/HostSheet.tsx` (120): `gameBase` (the deploy base), `initial` (URL pack and code; unknown pack -> default, no code -> `randomSeed`), `HostSheet` (picker, print button, business, code, full `buildUrl` link, run steps, three questions with ruled answer lines; `writeUrl` keeps the code on reload).
- `skins/smallbiz/team/team.css`: imports `../theme.css`; screen styles, one 560px breakpoint, forced colours, then `@media print` (one A4/Letter page, black on white, `.no-print` hidden).
- Copy: `content/copy/team.ts` (`team`). Tests: `skins/smallbiz/team/HostSheet.test.tsx` (sheet and Intro link, happy-dom), `content/__tests__/team.test.ts` (jargon, three questions).

### Card deck (B44, `deck/index.html`, served at `/deck/`, always built)
- `deck/index.html` loads `skins/smallbiz/deck/main.tsx`, which sets `document.title` and mounts `DeckSheet`.
- `skins/smallbiz/deck/DeckSheet.tsx`: `initialPack` (URL `b`, unknown -> default), `gameLink` (game URL with `b` only), `DeckSheet` (picker, print button, how-to from `deck.howSteps(points, quarters)`, one `.dcard` per `pack.findings`, using `findingTitle`, `Icon`, `copy.round.cost`, `meta.audit.badge`).
- `skins/smallbiz/deck/deck.css`: imports `../theme.css`; responsive grid on screen, then `@media print` (how-to page, 3 x 3 cards of 80mm rows, dashed borders, `.no-print` hidden).
- Copy: `content/copy/deck.ts` (`deck`); `team.deckLink` and `deckHref` in `HostSheet.tsx` link to it. Tests: `skins/smallbiz/deck/DeckSheet.test.tsx`, `content/__tests__/deck.test.ts`, `build/csp.test.ts` page list.

### Flags
- No TODO, FIXME or commented-out code in the skin.
- `MONTH_MS` (reveal.ts:3) and `BREAK_MS` (reveal.ts:4), `ShareRow` (ShareImage.tsx:5) are exported but never imported elsewhere.

## Shared skin helpers (`skins/shared/`)

Both skins take URL seed/pack parsing, playtest URL hooks and number formatters from here.

Files (line counts as of 2026-12-09):

- `skins/shared/seed.ts` (98 lines): Seed and pack id live in the URL (`?b=<pack>&s=<base36>`) so a run can be shared.
  - Seed parsing: `parseSeedParam` trims the input; empty, null or undefined gives `undefined`. If it matches `/^[0-9a-z]{1,7}$/i` it is lowercased and read as base36 (`parseInt(code, 36)`); if that is at most 0xffffffff (`1z141z3`) it is the seed. A 7-character code above uint32 is hashed with `seedFromString(code)` (lowercased, so case-insensitive). Anything else (longer than 7, or non-alphanumeric characters) is a word and is hashed with `seedFromString(trimmed)`, original case kept. The same function handles the `s`/`seed` URL param and the share code typed on the intro (ProIntro calls it).
- `skins/shared/format.ts` (19 lines): Number and word formatters.
- `skins/shared/playtest.ts` (60 lines): URL playtest hooks, shared by both skins.
- `skins/shared/seed.test.ts` (68 lines): `describe('seed params')`: round-trips uint32 values including all-digit base36; hashes non-base36 words; short words are case-insensitive base36; nothing gives undefined; 7-character codes above uint32 are hashed, not wrapped. `describe('readUrl')`: pack ids match case-insensitively.
- `skins/shared/playtest.test.ts` (68 lines): `describe('playtest hooks')`: parses fix, auto and debug; replays scripted quarters, skips unknown or unaffordable ids, stops at the first unscripted quarter; autoplays to the end with a strategy.
- `skins/shared/format.test.ts` (57 lines): `dollars`, `count`, `days`.
- `skins/shared/url.test.ts` (117 lines): `buildUrl`, `writeUrl`, `randomSeed`, `dailySeed`.

| File | Symbol | Lines | What |
|---|---|---|---|
| `skins/shared/seed.ts` | `UrlParams` | 14-19 | `{ packId?, seed? }`. |
| `skins/shared/seed.ts` | `parseSeedParam` | 27-38 | see above. |
| `skins/shared/seed.ts` | `readUrl` | 40-46 | reads `s` or `seed` through `parseSeedParam`, and `b` or `business` (trimmed, lowercased) as packId. |
| `skins/shared/seed.ts` | `seedToParam` | 48-50 | `(seed >>> 0).toString(36)`, at most 7 characters, round-trips with the parser. |
| `skins/shared/seed.ts` | `buildUrl` | 53-61 | share URL with only `b` and `s` set, query and hash cleared. |
| `skins/shared/seed.ts` | `writeUrl` | 63-66 | `history.replaceState` to the built URL when it differs. |
| `skins/shared/seed.ts` | `randomSeed` | 69-73 | `crypto.getRandomValues` uint32, not the engine PRNG. |
| `skins/shared/seed.ts` | `dailySeed` | 95-98 | `seedFromString("<UTC year>-<month>-<day>")`. |
| `skins/shared/format.ts` | `dollars` | 4-6 | whole USD via `Intl.NumberFormat`. |
| `skins/shared/format.ts` | `count` | 8-10 | whole number with thousands separators. |
| `skins/shared/format.ts` | `days` | 13-19 | "0 days", "half a day" under 0.75, else rounded to 0.5 ("1 day", "2.5 days"). |
| `skins/shared/playtest.ts` | `PlaytestParams` | 15-19 | `{ fixes: Id[][], auto?: StrategyId, debug: boolean }`. |
| `skins/shared/playtest.ts` | `readPlaytest` | 21-38 | grammar below. `fix=q<N>:<id>,<id>;q<M>:<id>`: parts split on `;`, each must match `^q(\d+):(.*)$` after trim, N an integer 1 to 20 (others skipped). Ids split on `,`, trimmed, blanks dropped. Stored at `fixes[N-1]`, so gaps are holes.; `auto=<strategy>`: must be one of `STRATEGY_IDS`, otherwise ignored.; `debug=1` or `debug=true`: shows hidden exploit odds. |
| `skins/shared/playtest.ts` | `hasPlaytest` | 40-42 | true if any round has fixes or `auto` is set. |
| `skins/shared/playtest.ts` | `applyPlaytest` | 45-60 | loops until finished. Scripted round uses `commitScripted` (unknown or unaffordable ids skipped); else with `auto` uses `commitFixes(autoPick(...))`; else stops at the first unscripted round. Calls `nextRound` after each resolved round. |

## Practitioner skin (`skins/pro/`, served at `/pro/`, dev only unless GAME_PRO=1)

Flow is intro (pack + seed) -> round (pick a method, choose fixes) -> result -> round ... -> report, using the `-pro` pack variants (`@content/pro`) and `@content/copy/pro`. Differs from smallbiz by 8 sprints, a methodology picker over a ten-column findings table, a UTC daily seed by default, and a debrief with replay grade, 200-year long run and ground truth.

Files (line counts as of 2026-12-09):

- `pro/index.html` (18 lines): Entry page for `/pro/`: meta description, dark color-scheme, `#app`, loads `/skins/pro/main.tsx`.
- `skins/pro/main.tsx` (13 lines): Imports fontsource (Spectral, IBM Plex Sans/Mono) and `pro.css`, renders `App` into `#app` (throws if missing).
- `skins/pro/App.tsx` (147 lines): Root state machine for the pro skin.
- `skins/pro/screens/ProIntro.tsx` (86 lines)
- `skins/pro/screens/ProRound.tsx` (157 lines)
- `skins/pro/screens/ProResult.tsx` (78 lines)
- `skins/pro/screens/ProReport.tsx` (243 lines)
  - Miss threshold is `TRUTH_MISS` (0.2) exported by content/copy/pro.ts (B31), also used in `truthSummary`; `FORMULA.note` reads the ±noise from `TUNING.likelihoodNoise`.
- `skins/pro/components/FindingTable.tsx` (114 lines)
- `skins/pro/components/Pips.tsx` (18 lines)
- `skins/pro/screens.test.tsx` (44 lines): `describe.each` over `proPacks`: intro renders pack name and "CVSS-first"; full 8-sprint game with `ssvc` autoplay renders round, result and report, asserting "Sprint N of 8", EPSS, Manual, "SSVC-style", "Ground truth", "Long run". Stubs `window` (matchMedia, location).
- `skins/pro/flow.test.tsx` (208 lines): `describe('pro App flow')`: App-level flow through the pro skin under happy-dom.
- `skins/pro/pro.css` (791 lines): single stylesheet; one table row per block. Reduced motion is a `prefers-reduced-motion: reduce` block near the top; no `@keyframes`, no `forced-colors` block.
- `skins/pro/README.md` (23 lines): Describes the skin: terminology, methodology picker, daily seed, debrief, added strategies `likelihoodFirst` and `ssvc` (in `engine/strategies.ts`), and not-done items (no leaderboard, SSVC approximation).

| File | Symbol | Lines | What |
|---|---|---|---|
| `skins/pro/App.tsx` | `Screen` | 14 | `'intro' \| 'round' \| 'result' \| 'report'`. |
| `skins/pro/App.tsx` | `Session` | 16-22 | `{ pack, baseId, seed, game }`. |
| `skins/pro/App.tsx` | `App` | 31-147 | initial pack and seed from `readUrl` (seed falls back to `dailySeed()`), playtest hooks start mid-game or at report, `start`/`commit`/`advance` callbacks, URL sync via `writeUrl`, focuses `h1` and scrolls to top on screen or round change, builds scorecard when finished, renders masthead, active screen, footer. |
| `skins/pro/screens/ProIntro.tsx` | `ProIntro` | 15-86 | pack picker, seed text box (prefilled with `seedToParam`, parsed by `parseSeedParam`, falls back to current seed), daily-seed notice, start button. |
| `skins/pro/screens/ProRound.tsx` | `ProRound` | 17-157 | one sprint. Holds selected set, method, row order, show-more state. Computes budget left, loss to date, audit flag, tag boosts, per-row event tags (`rowTags`,), `toggle`, `applyMethod` (sets selection from `autoPick` and order from `rankBacklog`), debug `odds`, primary and secondary method pills from `METHODS`, event card, renders `FindingTable` and `Pips`. |
| `skins/pro/screens/ProRound.tsx` | `toggle` | 51 | |
| `skins/pro/screens/ProRound.tsx` | `applyMethod` | 60-69 | |
| `skins/pro/screens/ProRound.tsx` | `odds` | 71-76 | |
| `skins/pro/screens/ProResult.tsx` | `ProResult` | 14-78 | post-sprint view of the last history record: exploited incidents, audit incident, loss this sprint and to date, next or finish button. |
| `skins/pro/screens/ProReport.tsx` | `ProReport` | 33-243 | debrief. Player vs every strategy table, `replayGrade` over 100 replays with `gradeForRatio`, `longRun` over 200 years with order, ground-truth table (`truthRows` with shown, true and delta, fixed/exploited sprint), miss counts, share link with copy button (`buildUrl`, `useCopy` from skins/shared/clipboard.ts), again/new/other buttons. |
| `skins/pro/components/FindingTable.tsx` | `FindingTable` | 24-114 | ten-column findings table with checkbox, asset, tags, boosts, debug odds; becomes cards under 700px using `data-label` chips. |
| `skins/pro/components/Pips.tsx` | `Pips` | 8-18 | sprint progress list, done and current pips. |
| `skins/pro/pro.css` | `:root` | 7-35 | tokens. |
| `skins/pro/pro.css` | `body` | 36-332 | |
| `skins/pro/pro.css` | `Round head` | 333-414 | |
| `skins/pro/pro.css` | `Method pills` | 415-465 | |
| `skins/pro/pro.css` | `Tables` | 466-629 | |
| `skins/pro/pro.css` | `Phone: the findings table becomes cards.` | 632-711 | the only breakpoint, `max-width: 699px`. |
| `skins/pro/pro.css` | `Result` | 710-751 | |
| `skins/pro/pro.css` | `Report` | 752-791 | |

### Notes
- No TODO or FIXME found in this area.
- Commented-out code: none found.
- Unused exports: `UrlParams` (seed.ts:14) and `PlaytestParams` (playtest.ts:15) are exported but only used inside their own files.

## Build and config files

- `package.json`: scripts `dev`, `build` (tsc --noEmit then vite build), `preview`, `test` (vitest run), `test:watch`, `typecheck`. Runtime deps: preact and three fontsource packages. Dev deps: vite, vitest, typescript, preact preset, preact-render-to-string, @types/node.
- `vite.config.ts`: `base` from `BASE_PATH` (default `/`); aliases `@engine`, `@content`, `@skins`; plugins `preact()` and `cspPlugin()`; `team/index.html` (B27 host sheet) is always an entry; the `pro/index.html` entry is included only when `GAME_PRO=1`.
- `build/csp.ts` (40): `CSP` policy string, `cspTag`, `cspPlugin` (apply: 'build', prepends the CSP meta to every built page). Test `build/csp.test.ts` (37 lines, `describe('cspPlugin')`; every page including `/team/`).
- `build/meta.ts` (63): `DEFAULT_ORIGIN`, `OG_IMAGE`, `pageUrl`, `metaTags`, `metaPlugin` (small-business `index.html` only; reads `SITE_ORIGIN` and the Vite base). Copy in `content/copy/meta.ts` (`pageMeta`). Picture `public/og.png`, source `build/og-card.html`. Test `build/meta.test.ts`.
- `vitest.config.ts`: same aliases; includes `engine/**/*.test.ts`, `content/**/*.test.ts`, `skins/**/*.test.{ts,tsx}`; and `build/**/*.test.ts`; default environment `node`, with DOM tests opting into happy-dom by a `// @vitest-environment happy-dom` docblock.
- `tsconfig.json`: strict, `noUncheckedIndexedAccess`, Preact JSX, bundler resolution; includes engine, content, skins and the two config files.
- `.claude/launch.json`: `dev` (`npm run dev -- --port 5173 --strictPort`) and `preview` (`npm run preview -- --port 4173 --strictPort`, serves the last `dist/` build, which carries the CSP).
- `.github/workflows/ci.yml`: Node 22, `npm ci`, `npm test`, `npm run build` on push to main and on pull requests. Publishing is done by the FlintScope site repo, not here.
- `.impeccable.md`: design context for the design skills (audience, tone, brand tokens, constraints).
- `docs/SWEEP-2026-11.md`: the November 2026 bug sweep: 13 fixed findings and 15 open design and gameplay notes (the notes start at line 62).
