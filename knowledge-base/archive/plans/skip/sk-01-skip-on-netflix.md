---
type: plan
tags: [package]
status: done
created: 2026-11-29
updated: 2026-12-13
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

## Design constraints
Advisor plan and format checks (2026-12-05), all built as described in [[tech-skip]]:
flat settings keys (version stays 1), hotkey `skip` moved by `migrate` on a collision,
one-shot `skipNow` only from the hotkey, pure `choose` with the ad gate
([[skip-series-without-a-no-ad-signal]]), watcher only while needed, AGENTS.md §2 #7
per [[skip-press-as-a-real-click]].

## Acceptance criteria
- [x] All switches off: Netflix behaves as today, no watcher runs; the hotkey still
      presses a visible one of the four buttons.
- [x] Each switch works alone, mouse over floawty or not, floaty view and window mode
      (window mode not tried live; the page gets the same input).
- [x] "Answer still watching" on: the prompt is confirmed; off: it stays.
- [x] Hotkey with no button: nothing happens, no seek. A later sync never presses again.
- [x] Hidden, settings open or resting: nothing is pressed.
- [x] Netflix ad marker visible, or the ad check fails: nothing is pressed.
- [x] A button that stays after the click is pressed exactly once.
- [x] A broken selector presses nothing; the episode plays on; no crash, no freeze.
- [x] Works with Netflix in German and English (attributes, not text).
- [x] A settings file from before the feature reads all four off; a wrong type resets
      the file (`.broken` copy) but refuses an import as broken.
- [x] An existing binding or an older export that already uses Ctrl+Alt+Shift+S stays
      usable; `skip` moves to the first free candidate.
- [x] Settings section "Series", the "Skip ads" switch and the hotkey row in English and German.
- [x] "Skip ads" is stored, exported and imported; Netflix has no ad skip control, so
      nothing changes there.

## Tests first
- Unit: button choice per switch and per hotkey; ad gate fails closed; input parsing
  rejects malformed values; the short-feed input still parses with the new fields.
- Rust: defaults, strict parse, export/import of the flat keys incl. wrong types;
  only the hotkey path produces `skipNow: true`; hotkey default collision.
- Adapter test on a built page with all four buttons and an ad state: each switch on
  and off, ad state never pressed, a staying button clicked once, no buttons.

## Checks
All done, see Evidence. The measurement ran live (A/B on Netflix) instead of a built
page against the predecessor build, by the maintainer's choice.

## Evidence
- Live probe (2026-11-30, 2026-12-05): [[skip-controls-probe]]; script click works on
  all series controls; YouTube ad skip needs [[skip-press-as-a-real-click]].
- Format check (advisor, 2026-12-05): OK with changes, all applied above; Netflix ad
  gate decided by the maintainer ([[skip-series-without-a-no-ad-signal]]).
- Build (2026-12-05): coder slices Rust (settings, export, hotkey, `page.rs`) and TS
  (`src/services/skip/`, Netflix), red first; lead: UI, state, notes, rules, test
  split (`settings_tests.rs`, `page_tests.rs`) and the ad marker counted when present
  (hidden too). `npm run check` green: 260 Rust tests, 32 Netflix adapter tests.
- Independent review (advisor, 2026-12-05): no blocker. Fixed: marks cleared while
  unwatched (red tests), non-object input fails closed, unused `attributes` removed,
  tests for leaving `/watch` and the settings switches, rule 9 names "still watching".
  Rejected: `checkVisibilityCSS` (WebView2 158 has `visibilityProperty`). Maintainer
  (2026-12-05): the "Ads" card stays hidden and the README's skip section waits for
  sk-03; sk-01 only fixes the README's auto mode sentence.
- Hidden app tests (2026-12-06): settings spec 7/7, then all 99 passed.
- Live check (2026-12-06, maintainer's account, release build, CDP observer): switches
  on, "Skip intro" and "Next episode" pressed ~150 ms after they showed, Netflix took
  the first click; "Watch credits" untouched. Switches off: buttons stayed, the hotkey
  pressed intro and next episode; the hotkey with no button did nothing. Not seen live:
  recap, "still watching", an ad break (built-page tests only).
- Measurement (2026-12-13, maintainer's yes): one Netflix episode playing, `spikes/measure`
  60 s per phase, medians of the tree: series switches off 1.01 % CPU, 797 MB; on
  1.00 % CPU, 803 MB. No measurable cost of the watcher.

## Resume here
Started 2026-11-30 on `feat/skip` (base `e2e1980`); code, notes ([[tech-skip]]),
rules, review, hidden app tests, live check and measurement done. Next: commit after
the maintainer's OK, then sk-02.
