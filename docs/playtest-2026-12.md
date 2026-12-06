# Playtest review of the longest rounds (B35, 2026-12-05)

Research row #24: with no drop-off tracking, find the rounds that drag by playing them. Two sources: the round report (300 seeds per pack, four players: blended, severityFirst, cheapestFirst, and fixing nothing) and a play at 375x812 in the browser pane on `?b=dental&s=4m`.

Re-run the numbers (writes `round-report.txt` to the repo root, git-ignored):

```powershell
$env:ROUND_REPORT = '1'; npx vitest run skins/smallbiz/rounds.report.test.ts; Remove-Item Env:ROUND_REPORT
```

## What the numbers say

| quarter | open cards | fit the points | event | reveal, mean (worst) |
|---|---|---|---|---|
| Q1 | 30 in every pack | 30 | never | 3.0-3.5 s (6.5 s) |
| Q2 | 23-28 | 22-27 | always, 195-250 chars | 2.7-3.4 s (6.0 s) |
| Q3 | 19-26 | 17-25 | always | 2.5-3.3 s (6.0 s) |
| Q4 | 14-25 | 13-24 | always | 2.4-3.2 s (6.0 s) |

Ranges run across the three packs and four players; fixing nothing gives the high ends.

## What drags

1. **Quarter 1 is the longest decision.** 30 problems behind 9 room tiles, every one affordable, and no event to point anywhere. Reading them all is 9 open-close cycles of the room panel (2-4 cards each) plus a `?` tap per card. Later quarters are shorter and the event slip names a room to start from. Idea, not yet a row: a one-line first-quarter nudge (for example, start with what faces the internet), or open the busiest room by default. Needs Nick's call, since it steers play.
2. **The worst reveal is long but skippable.** Fixing nothing on dental `s=4m` gives 8 break-ins in Q1: about 7 s of timed reveal and a 2,368 px page at 375 px. Skip sits in the header (B22). The mean reveal is about 3 s, so this is a worst case only.
3. **"Why: open to the internet" repeats and once misleads.** In that 8-break-in quarter every card said it, and "Card slips in an unlocked drawer" (dental `pay-paper-slips`, tagged `physical`) was called open to the internet because its asset is. Row B49 drops that reason for physical findings.
4. Quarter 2 after a bad Q1 is quick: cleanup took 2 of 5 points, so there is less to choose.

Nothing else dragged: the event slip text is 180-250 characters, and "This quarter cost" shown above and below the cards helps on a long reveal.

## Links used

- `?b=dental&s=4m&fix=q1:` plays Q1 with no fixes (8 break-ins) and stops at Q2.
- Most break-ins by quarter when fixing nothing: dental Q3 `s=23`, manufacturer Q2 `s=24`, ecommerce Q3 `s=79`. Add `&debug=1` to see each card's odds.

## B43: rarely-fixed cards

Measured with the new card report (`engine/__tests__/cards.report.test.ts`, `CARD_REPORT=1`, 500 seeds per small-business pack). Each figure is the share of all seeds in which that strategy fixes the card. Only the strategies that ever fix it are named; the rest stay at 0-2%.

| Card | Numbers before -> after (sev, likelihood, cost) | Fixed before | Fixed after | Decision |
|---|---|---|---|---|
| manufacturer `payroll-shared-pc` | 5.5, 0.2, 2 -> 6.5, 0.3, 2 | blended 7.0%, others 0 | blended 12.2%, threatFirst 2.0%, likelihoodFirst 1.8% | Retune |
| manufacturer `badges-old-pc` | 5.5, 0.15, 2 -> 5.5, 0.15, 1 | blended 1.8%, others 0 | cheapestFirst 80.6%, blended 11.8% | Retune |
| ecommerce `wifi-slack-password` | 4.5, 0.20, 1 (unchanged) | cheapestFirst 9.8%, blended 8.8% | same | Accept |
| ecommerce `newmarketplace-full-access` | 6.0, 0.20, 1 (unchanged) | cheapestFirst 24.6% (in play in 33.4% of seeds, so about 74% of the games it appears in) | same | Accept |
| dental `web-cert` | 3.0, 0.1, 1 (unchanged) | cheapestFirst 26.8%, blended 0.2% | same | Accept |

Why:
- `payroll-shared-pc`: payroll and employee tax data on a PC used for everything else is as serious as the payroll antivirus card next to it (6.5), and a shared front-desk PC gets phished more often than 0.2. Blended now fixes it in about one game in eight; it is not a must-fix.
- `badges-old-pc`: the fix is taking the badge PC off the open network, a small job, so 1 point. Cheap-first players now take it most years; blended still leaves it in nearly nine games in ten because the asset matters little. That gap is the lesson.
- `wifi-slack-password`: an attacker needs a former employee standing near the office. Two strategies fix it in about 10% of games, and the `loading-dock-wifi` event raises it. A fair "cheap but not first" card.
- `newmarketplace-full-access`: cheap-first takes it in most games where the marketplace event comes up; the risk-led orders leave it because its partner card (no second check) is the likelier way in.
- `web-cert`: an expiring certificate is real and cheap but does little harm, and cheap-first already takes it in about a quarter of games. Keep it as the plainest "not worth fixing first" card.

The figures in docs/overhaul-findings.md (0.2-4.9%) were lower than these for three of the cards; they appear to be a mean across strategies, while the table above is per strategy.

Balance gate after the change: passes. Manufacturer, 500 seeds, before -> after: blended mean cost $169,913 -> $170,765, still the lowest (next is likelihoodFirst, $179,181 -> $179,726); blended top share 34.6% -> 36.4%, the highest instinct top share 33.4% -> 32.6% (likelihoodFirst); cheapestFirst win share 14.0% -> 12.2%; every strategy still wins some seeds. Costs rise a little because the payroll card now burns more often. Dental and ecommerce did not change.
