# Scripts

One line per script: name, purpose, example. Commands are Windows PowerShell 5.1.

- `ui-shots.ps1`: screenshot pass of both skins at 375, 768 and 1280 px plus motion-on and forced colours at 375 px, with axe-core and console errors per screen, or a pixel diff of two passes (wraps `ui-shots.mjs`; needs a running server, output under the git-ignored `ui-shots\`). Example: `.\tools\ui-shots.ps1 -Mode Shoot -Url http://localhost:4311 -Out ui-shots\p11 -Strict`, then `.\tools\ui-shots.ps1 -Mode Compare -DirA ui-shots\p10 -DirB ui-shots\p11`
- `ui-shots.mjs`: the Node script behind `ui-shots.ps1` (playwright-core with the installed Chromium, axe-core, pixelmatch). Example: `node tools/ui-shots.mjs shoot --url http://localhost:4311 --out ui-shots\p11 --chromium "$env:LOCALAPPDATA\ms-playwright\chromium-1255\chrome-win64\chrome.exe"`
