---
type: plan
tags: [package, release, dist]
status: done
created: 2026-11-20
updated: 2026-11-29
source: visual plan "Phase 3 – Release-Pipeline", approved 2026-11-20; advisor review
---

# rel-07 – floawty 0.1.0 is public

Plan: [[plan-release]]

## Outcome
After release candidates proved install and update, 0.1.0 is published from a tag,
and README, CHANGELOG and the notes describe the released state.

## Scope
- Owns: README (status, download, SmartScreen warning, checksums, measured size),
  CHANGELOG `[0.1.0]`, the phases table in [[overview]], a release measurement in
  [[mvp-measurements]], the minimum tested WebView2 version ([[stack-by-spike]]
  "Risk: Microsoft updates WebView2").
- Non-goals: signing (rel-08), new features. PRIVACY is owned by rel-03.
- Waits for: rel-04 to rel-06 and the short-feeds packages sf-01 to sf-04
  ([[plan-short-feeds]]), which ship in 0.1.0.
- Read first: [[release-pipeline]], [[unsigned-first-then-signpath]],
  [[webview2-diagnostics-disclosed]].

## Acceptance criteria
- [x] Fresh Windows in Windows Sandbox (the maintainer turns it on once; a `.wsb`
      logon script creates a standard local account, as the Sandbox user is an
      administrator): setup and portable start without UAC, the first-start notice
      shows, YouTube plays; SmartScreen behaviour noted.
- [x] Update path proven before 0.1.0: rc.1 → rc.2 by click and automatically.
      `/releases/latest` skips pre-releases and no stable release exists yet, so rc.2
      is briefly made the latest full release and the unchanged CI-built rc.1 updates
      through its real endpoint; then rc.2 is a pre-release again (maintainer,
      2026-11-29, instead of a test build with another endpoint).
- [x] Live service checks by the maintainer on the installed, CI-built rc, including
      the three "Remember per service" switches and a mixed-DPI monitor switch
      ([[ps-01-geometry-per-service]]).
- [x] Budgets met on the CI-built exe (`npm run measure`): rc.2, [[mvp-measurements]].
- [x] `npm run smoke:real` (the `@real` set, about a minute, asked) green on a local
      build of the commit to be tagged ([[app-tests-run-hidden]]): 2/2, 2026-11-29.
- [x] Minimum tested WebView2 version written down: 158.0.4370.45 (README,
      [[tech-distribution]]); lowered only if a later release check passes on an
      older runtime.
- [x] Tag `v0.1.0` pushed on the maintainer's explicit request; release public (2026-11-29).

## Checks
- `npm run verify`, `npm run smoke:real`, `npm run measure`, fresh-Windows run, live
  checks (maintainer).

## Evidence
- 2026-11-28, local check of the CI-built `v0.1.0-rc.1` setup (CONTRIBUTING step 2):
  downloaded, checksums verified, installed silently (exit 0), all hidden app tests
  82/82 against the installed exe (`FLOAWTY_TEST_EXE`). Started from Claude Code, the
  install lands in the Claude app's AppData container, not the real
  `%LOCALAPPDATA%`; the maintainer's own install comes from Explorer.
- 2026-11-29, Windows Sandbox with `v0.1.0-rc.1` (config outside the repo in
  `C:\Projects\floawty-sandbox`; the Sandbox only starts as administrator on this PC, as
  started normally its client crashes on a missing `WinRT.Runtime`): a logon script
  made the standard account `floawty-test` (not in Administrators) and ran the setup
  as it, exit 0, installed in its `%LOCALAPPDATA%` without any elevation. Maintainer:
  first-start notice shows, YouTube plays, the portable build starts as the same
  account. No desktop shortcut showed on the visible desktop, which belongs to the
  Sandbox's admin account; whether `floawty.lnk` landed on `floawty-test`'s desktop
  is unchecked (the script now logs it). SmartScreen not tried yet.
- 2026-11-29, `v0.1.0-rc.2` (`fee3d12`; before it `release-check` and `npm run verify`
  with 98/98 hidden app tests): both workflow jobs green, the four assets verify
  against `SHA256SUMS.txt`, `latest.json` names 0.1.0-rc.2 and its signature is bound
  to that version. Made the latest full release for the update test, the real
  endpoint served 0.1.0-rc.2; afterwards a pre-release again
  (`/releases/latest` 404 by the API).
- 2026-11-29, update path (maintainer, Explorer install): rc.1 → rc.2 by click, then
  rc.1 reinstalled, "Update automatically" on, downloaded in the background and
  installed on quit → rc.2. The intro played after the click update, not after the
  automatic one: expected, as the click update had already greeted 0.1.0-rc.2 and rc.1 keeps the unknown
  `introSeenVersion` key when it saves ([[settings-export-without-logins]]).
- 2026-11-29, live checks on the installed rc.2 (maintainer): services, the three
  "Remember per service" switches and the switch to another monitor work.
- 2026-11-29, WebView2: this PC's runtime is 158.0.4370.45 (EdgeUpdate `pv`, the only
  folder under `EdgeWebView\Application`), so very likely the one rc.2's
  `npm run verify` ran on (its log does not name it).
  Earlier builds ran on 157.0.4341.46 to 158.0.4370.33, but not this code.
- 2026-11-29, measurement on the installed CI-built rc.2: all six budgets met
  ([[mvp-measurements]] "Release 0.1.0").
- 2026-11-29, Windows Sandbox with `v0.1.0-rc.2`: setup as `floawty-test` exit 0,
  desktop shortcut and Start menu entry present (script log). SmartScreen on a copy
  marked as downloaded (`Zone.Identifier` ZoneId=3): "Der Computer wurde durch Windows
  geschützt", publisher "Unbekannter Herausgeber", with "Trotzdem ausführen" shown at
  once (no "Weitere Informationen" step); README says so. The tiles showed no tilt
  there, very likely as the Sandbox turns Windows' animation effects off (reduced
  motion, tiles only glow).
- 2026-11-29, 0.1.0 prepared (versions, CHANGELOG `[0.1.0]` folding both rc sections,
  README status, SmartScreen and checksums, phases in [[overview]]): `release-check
  v0.1.0` OK, `npm run verify` green with 98/98 hidden app tests.
- 2026-11-29, `v0.1.0` (`3910326`): both workflow jobs green, published as the latest
  release (not a pre-release); the four assets verify against `SHA256SUMS.txt`,
  `latest.json` names 0.1.0 with a signature bound to that version, and the updater
  endpoint `/releases/latest/download/latest.json` serves 0.1.0.

## Resume here
Done: 0.1.0 is public since 2026-11-29. The release plan stays active only for rel-08
(SignPath).
