---
type: plan
tags: [package]
status: planned
created: 2026-11-29
updated: 2026-11-29
source: visual plan "Intro überspringen", rounds 0–1; advisor plan check
---

# sk-01 – Skip on Netflix

Plan: [[plan-skip]]

## Outcome
Four series switches and a hotkey press Netflix's own skip buttons, never during an ad;
the settings (incl. "Skip ads"), export, bridge input, the amended invariant 7 and the
shared skip module are ready for the other services.

## Scope
- Owns: `src/services/skip/` (new: pure choice of the button to press, ad gate, DOM
  watcher), `src/services/netflix/page.ts`, `selectors.ts` (joins the bridge),
  `src-tauri/src/settings.rs`, `page.rs` (sync input, pinned input test), `hotkeys.rs`,
  `export_format.rs` (+ tests), `src/settings-panel.ts`, `src/index.html`, `src/i18n.ts`,
  `src/hotkey-list.ts`, adapter tests, AGENTS.md §2 #7 and §9, the "Amended by" line in
  `decisions/core-principles.md`, README, PRIVACY if it mentions ads, `tech/tech-skip.md`
  (new) with its `INDEX.md` hook, `tech/tech-shorts.md` (wake causes, input shape), CHANGELOG.
- Non-goals: other services' adapters, YouTube's ad skip included (sk-04); a bar
  button; a hint after skipping; any jump by time; RTL+ and Apple TV+.
- Read first: [[skip-with-the-services-own-buttons]], [[skip-ads-with-the-services-own-button]],
  [[tech-shorts]] (Invariants),
  [[page-scripts-polled-on-title-change]], [[settings-export-without-logins]],
  engineering standards §7–8.

## Design constraints (advisor plan check)
- Stored flat: `skipIntro`, `skipRecap`, `skipCredits`, `skipStillWatching`, `skipAds` in
  `Settings`, `Preferences`, `Export`, `ALLOWED_KEYS`, `copy_allowed`; `CURRENT_VERSION` stays 1.
- Hotkey request: `skipNow: true` only in the sync the hotkey sends, a call argument,
  never stored in `Page`; the page reads it per call, never latches it.
- Every adapter supplies an ad check; no series press without a positive "no ad"
  signal. An ad's skip control is its own kind, allowed only by `skipAds` or the hotkey.
- Watcher only while a switch is on, `active` is true and a watch page is open;
  `childList` only, checks coalesced; each button element pressed once.
- Invariant 7 and rule 9 get the wording the maintainer approved on 2026-11-29
  ([[skip-ads-with-the-services-own-button]]); rule 9 in scope adds "skipping intros,
  recaps and credits through the services' own buttons".
- The rule edit lands only after the probe: if YouTube ignores the scripted press,
  the exception still stands for Prime Video, and sk-04 is dropped.

## Acceptance criteria
- [ ] All switches off: Netflix behaves as today, no watcher runs; the hotkey still
      presses a visible one of the four buttons.
- [ ] Each switch works alone, mouse over floawty or not, floaty view and window mode.
- [ ] "Answer still watching" on: the prompt is confirmed; off: it stays.
- [ ] Hotkey with no button: nothing happens, no seek. A later sync never presses again.
- [ ] Hidden, settings open or resting: nothing is pressed.
- [ ] Ad break, or no positive "no ad" signal: nothing is pressed.
- [ ] A button that stays after the click is pressed exactly once.
- [ ] A broken selector presses nothing; the episode plays on; no crash, no freeze.
- [ ] Works with Netflix in German and English (attributes, not text).
- [ ] A settings file from before the feature reads all four off; a wrong type resets
      the file (`.broken` copy) but refuses an import as broken.
- [ ] An existing binding or an older export that already uses Ctrl+Alt+Shift+S stays
      usable; how the new slot is filled then is fixed in the format check.
- [ ] Settings section "Series", the "Skip ads" switch and the hotkey row in English and German.
- [ ] "Skip ads" is stored, exported and imported; Netflix has no ad skip control, so
      nothing changes there.

## Tests first
- Unit: button choice per switch and per hotkey; ad gate fails closed; input parsing
  rejects malformed values; the short-feed input still parses with the new fields.
- Rust: defaults, strict parse, export/import of the flat keys incl. wrong types;
  only the hotkey path produces `skipNow: true`; hotkey default collision.
- Adapter test on a built page with all four buttons and an ad state: each switch on
  and off, ad state never pressed, a staying button clicked once, no buttons.

## Checks
- Live probe of all four players first (maintainer's yes): attributes of each button,
  inserted or toggled, shadow root or not, the ad-break signal. Plus YouTube logged out
  with an ad: does a scripted click on its skip control work? The module's contract is
  fixed after it; the result goes into this package's evidence.
- Advisor format check before the build (flat keys, bridge input, hotkey collision).
- `npm run check`; red adapter tests first; `npm run verify`.
- Live check on Netflix with the maintainer's account (asks first, ~5 min).
- Measurement: a built page that mutates like a player, switches on, against the
  predecessor build; plus CPU observed during a live episode (maintainer's yes).
- Independent review (advisor).

## Resume here
Not started. Next action: branch `feat/skip` from `main` (record the base commit in
[[plan-skip]]), ask for the live probe of the four players, then the format check.
