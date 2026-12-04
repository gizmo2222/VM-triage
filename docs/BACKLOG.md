# Backlog

Shared ledger for `/backlog`. Every session reads this file first and writes to it last. Built 2026-12-04 from the Deferred list in [overhaul-state.md](overhaul-state.md), the deferred and risky rows of [overhaul-findings.md](overhaul-findings.md), the top ten in [overhaul-summary.md](overhaul-summary.md), the open notes in [SWEEP-2026-11.md](SWEEP-2026-11.md) and the ranked features in [research.md](research.md) (`#n` is the research row number).

Each batch works on `backlog/<id>` cut from `main`, merges back with `--no-ff`, and pushes. No release or deploy from a batch: the FlintScope site repo deploys `main`.

Size: S under an hour, M a session, L several sessions. Value: 3 high, 1 low. Status: todo, done, blocked, needs-decision.

| id | item | source | size | value | status |
|---|---|---|---|---|---|
| B1 | Copy-as-text result line next to the share picture: year's cost, one labelled symbol per quarter, seed link | research #2; summary 2 | S | 3 | todo |
| B2 | Challenge framing when a shared seed link is opened ("Same year, same dice. Can you lose less?"), sender's score shown only as "your friend says" | research #3; summary 3 | S | 3 | todo |
| B3 | UTM tags on the CTA, Free Six and footer links (`utm_source=whatfirst`, `utm_content` per button and pack) in skins/smallbiz/config.ts; update the "no tracking parameters" comment and the privacy line to say what the tag does | research #6; summary 4 | S | 3 | todo |
| B4 | Open Graph and Twitter tags in index.html with one fixed 1200x630 PNG for the game (absolute URL built from `BASE_PATH`); CSP unchanged | research #1; summary 1 | M | 3 | todo |
| B5 | Player-style title on the report and share picture, from the instinct nearest the player's picks; copy in `content/`, jargon-free | research #4; summary 5 | M | 3 | todo |
| B6 | Outcome-tied CTA: lead with the Free Six after a lucky year, the Starter after a bad one or a failed audit, and name the worst miss | research #5; summary 6 | M | 3 | todo |
| B7 | Keep the game on Back and Reload: sessionStorage (try/catch for private windows) or a history entry per screen | research #8; SWEEP 15; summary 7 | M | 3 | todo |
| B8 | Strategy-rank line on the report: "You beat 4 of 6 playbooks this year" | research #14 | S | 2 | todo |
| B9 | Round cash pile starts where the reveal ended instead of replaying last quarter's loss (`cashPrev`) | SWEEP 8 | S | 2 | todo |
| B10 | Result map marks the tiles hit this quarter, not just ever | findings phase 6 deferred | S | 2 | todo |
| B11 | Run the long-run simulation after first paint (first report blocks 100-200 ms on slow phones) | findings phase 6 deferred | S | 2 | todo |
| B12 | Report on a phone: collapse "How the other orders did" (report is about 4,000 px long) | SWEEP 7 | S | 2 | todo |
| B13 | `RoundResult.test` fakes an audit pass; pin a seed that really passes now that `auditAllowance` exists | state Deferred, balance and tests | S | 2 | todo |
| B14 | One jargon regex shared by packs.test.ts L7, smallbiz screens.test.tsx L17 and copy.test.ts L210; fix any copy the tighter regex catches | findings phase 5 risky | S | 2 | todo |
| B15 | Move the FlintScope CTA above the replay buttons on the report | findings phase 6 deferred; state Deferred | S | 2 | needs-decision: conversion call. Recommend folding it into B6 (outcome-tied CTA) and putting the CTA first only after a bad year. |
| B16 | Daily or weekly seed button on the small-business intro (`dailySeed` exists in skins/shared/seed.ts) | research #7; summary 9 | S | 2 | needs-decision: daily, weekly, or none? Recommend "this week's year" (a five-minute game is not a daily habit). |
| B17 | "Questions about your result?" mailto link prefilled with the seed and year cost | research #13 | S | 2 | needs-decision: which address, and is a mailto wanted? config.ts has none today. |
| B18 | Outbound email capture for the Free Six (a link to a hosted form or a Gumroad free product, never an embed) | research #12; summary 10 | S | 2 | needs-decision: policy. Changes the "no accounts" pitch, though an outbound link keeps the CSP. Recommend not now; the Free Six PDF link already works. |
| B19 | Server-log counts and an optional same-origin `done.gif` beacon on the report | research #23; summary 10 | S | 2 | needs-decision: policy. The beacon breaks "nothing leaves your browser" and needs build/csp.ts changed. Recommend server-log counts only (out of repo), no beacon. |
| B20 | Coverage and efficiency line on the report ("4 of your 20 fixes hit something that got used") | research #16 | M | 2 | todo |
| B21 | Local "games played" and "best year" in localStorage, no streaks; adjust the footer wording | research #9 | M | 2 | todo |
| B22 | Reveal on a phone: Skip in the header next to the cash pile, break-in cards and Next above the fold | SWEEP 4 and 12 | M | 2 | todo |
| B23 | Asset panel on a phone: bottom sheet or inline under the tapped row, instead of below the map | SWEEP 2 | M | 2 | todo |
| B24 | A "why" line per break-in in the reveal (exposed to the internet, attackers already using it) | research #17 | M | 2 | todo |
| B25 | "How the dice work" page or section, plain words, no jargon | research #15 | M | 2 | todo |
| B26 | Insurer framing on the report: which of the player's fixes match common questionnaire controls; never claim an insurer accepts anything | research #11 | M | 2 | todo |
| B27 | "Play it as a team" printable host sheet (one seed, three debrief questions); role prompts (#22) would build on it | research #10, #22; summary 9 | M | 2 | needs-decision: does a staff-meeting format fit the brand? Recommend yes, as a print stylesheet page. |
| B28 | Event slip summary wraps under 560 px instead of truncating | findings phase 6 deferred | S | 1 | todo |
| B29 | Duplicate coach and empty-panel text on desktop when nothing is selected | findings phase 6 deferred | S | 1 | todo |
| B30 | Small-business clean-ups: `Grade` thresholds out of smallbiz copy, local `capitalise` in ReportCard.tsx, `KIND_ICON` pack ids into `ScenarioMeta` | findings phase 5 risky | S | 1 | todo |
| B31 | Pro clean-ups: `roundLabel` render or drop, `MISS = 0.2` and the ±0.3 note read from TUNING, copy-link logic shared in skins/shared with its 2 s timer cleared on unmount | findings phase 5 risky | S | 1 | todo |
| B32 | Share the alias block between vite.config.ts, vitest.config.ts and tsconfig.json without pulling the CSP plugin into tests | findings phase 5 risky | S | 1 | todo |
| B33 | vite.config.ts imports `./build/csp` without an extension; add it and confirm the FlintScope build still works | findings phase 6 config | S | 1 | todo |
| B34 | CI hardening: `npm ci --ignore-scripts`, a Dependabot config for github-actions, actions v5 to v7 (keep SHA pins and build/ci.test.ts) | state Deferred, balance and tests | S | 1 | todo |
| B35 | Playtest review of the longest rounds with `?fix=` and `?auto=` links; write what drags into docs | research #24 | S | 1 | todo |
| B36 | Pro `cheapestFirst` leaves 3-4 points unused a sprint (greedy `pickUnderCapacity` stalls) | state Deferred; findings phase 7 | S | 1 | todo |
| B37 | `debug=1` works in production builds (skins/shared/playtest.ts) | state Deferred; findings phase 4 | S | 1 | needs-decision: keep or strip from builds? Recommend keep: it shows only the player's own odds and helps playtests of the live site. |
| B38 | Engine public surface: trim the barrel (engine/index.ts) and drop the unused `playerRank`, `bestStrategy`, `worstStrategy`, `GameState.scenarioId` | findings phase 5 risky | S | 1 | needs-decision: API call. Recommend dropping the unused fields and leaving the barrel (README documents it). B8 may use `playerRank`; decide after B8. |
| B39 | Hindsight labels on the report: Fix now / Soon / Watch / Leave, no SSVC names | research #18 | M | 1 | todo |
| B40 | Before-and-after guess: "Which fix matters most?" before quarter 1 and again on the report | research #19 | M | 1 | todo |
| B41 | Font weight trim (four Plex files) and metric-matched fallbacks to cut layout shift | findings phase 6 deferred | M | 1 | todo |
| B42 | Two-column breakpoint 900 to about 760 px (four media blocks in app.css plus the commit bar) | findings phase 6 deferred | M | 1 | todo |
| B43 | Five rarely-worth-fixing cards (manufacturer `payroll-shared-pc`, `badges-old-pc`; ecommerce `wifi-slack-password`, `newmarketplace-full-access`; dental `web-cert`): retune or accept; balance test after | state Deferred; findings phase 7 | M | 1 | todo |
| B44 | Printable 30-card deck per pack (static PDF) | research #20 | M | 1 | todo |
| B45 | preact 10 to 11 (major) with a full UI pass of both skins | findings phase 5 risky | L | 1 | todo |
| B46 | Attacker-view replay of the year | research #21 | L | 1 | todo |

Not carried over: `frame-ancestors` (flintscope.com already sends `frame-ancestors 'none'` and `X-Frame-Options: DENY`); the pro tie comparator and the unguarded pro `applyPlaytest` (fixed in phase 10); the four surviving mutants and two uncovered paths (equivalent or masked, overhaul-findings.md "Phase 3"); @types/node 26 (waits for CI to move past Node 22); CRLF files (index is LF).

## How the L items split

**B45, preact 11.** Step 1 (M): upgrade on its own branch, fix typecheck and the suite, note every JSX or runtime change. Step 2 (M): screenshot pass of both skins at 375, 768 and 1280 px plus axe, forced colours and motion-on, against the phase 6 shots; fix what moved. Merge only after step 2.

**B46, attacker-view replay.** Step 1 (M): design note in this file and engine data for it (which break-ins, in what order, from truth the engine already holds), with tests. Step 2 (M): an optional screen after the report, behind a button so the five-minute game stays five minutes, with copy in `content/` and the jargon test passing.

## Done

(Rows move here with the date and three lines on what changed.)
