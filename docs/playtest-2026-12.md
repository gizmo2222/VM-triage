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
