<#
.SYNOPSIS
Screenshot pass for both skins: shots at 375, 768 and 1280 px with axe-core and console errors, or a pixel diff of two passes.

.DESCRIPTION
Thin wrapper around tools/ui-shots.mjs. Shoot mode drives the installed Playwright Chromium (no download)
through every screen of the small-business skin, /team/, /deck/ and the pro skin with reduced motion,
then once at 375 px with motion on and once with forced colours. Compare mode writes diff PNGs and
compare.txt. Start a server first, for example a GAME_PRO=1 build served by vite preview.
Exits non-zero when node does.

.PARAMETER Mode
Shoot or Compare.

.PARAMETER Url
Shoot: the base URL of a running server, for example http://localhost:4311.

.PARAMETER Out
Output folder. Defaults to ui-shots\run (shoot) or ui-shots\diff (compare); ui-shots\ is git-ignored.

.PARAMETER DirA
Compare: the baseline shots folder.

.PARAMETER DirB
Compare: the shots folder to check against the baseline.

.PARAMETER Chromium
Path to chrome.exe. Defaults to the newest chromium-* under $env:LOCALAPPDATA\ms-playwright.

.PARAMETER Only
Shoot: a comma-separated list of screen names (sb-intro, sb-guess, sb-round, sb-round-panel, sb-result,
sb-report, team, deck, pro-intro, pro-round, pro-result, pro-report).

.PARAMETER Strict
Shoot: exit 2 when axe finds violations or the console logs errors or warnings.

.PARAMETER FailAbove
Compare: exit 2 when any shot differs by more than this percentage of pixels.

.EXAMPLE
.\tools\ui-shots.ps1 -Mode Shoot -Url http://localhost:4311 -Out ui-shots\p11 -Strict

.EXAMPLE
.\tools\ui-shots.ps1 -Mode Compare -DirA ui-shots\p10 -DirB ui-shots\p11 -Out ui-shots\diff
#>
[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)][ValidateSet('Shoot', 'Compare')][string]$Mode,
    [string]$Url,
    [string]$Out,
    [string]$DirA,
    [string]$DirB,
    [string]$Chromium,
    [string]$Only,
    [switch]$Strict,
    [double]$FailAbove = -1
)

$script = Join-Path $PSScriptRoot 'ui-shots.mjs'
$nodeArgs = @($script)
if ($Mode -eq 'Shoot') {
    if (-not $Url) { Write-Error 'Shoot needs -Url'; exit 1 }
    if (-not $Out) { $Out = 'ui-shots\run' }
    $nodeArgs += @('shoot', '--url', $Url, '--out', $Out)
    if ($Only) { $nodeArgs += @('--only', $Only) }
    if ($Strict) { $nodeArgs += '--strict' }
}
else {
    if (-not $DirA -or -not $DirB) { Write-Error 'Compare needs -DirA and -DirB'; exit 1 }
    if (-not $Out) { $Out = 'ui-shots\diff' }
    $nodeArgs += @('compare', $DirA, $DirB, '--out', $Out)
    if ($FailAbove -ge 0) { $nodeArgs += @('--fail-above', [string]$FailAbove) }
}
if ($Chromium) { $nodeArgs += @('--chromium', $Chromium) }

& node @nodeArgs
exit $LASTEXITCODE
