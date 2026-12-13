---
type: tech
area: services
tags: [skip, page-script, netflix, hotkeys, ads]
status: active
created: 2026-12-05
updated: 2026-12-05
source: sk-01 implementation
---

# Skipping with the services' own buttons

floawty presses a player's own "Skip intro", "Skip recap", "Next episode" and "Still
watching?" buttons – automatically per switch or by the `skip` hotkey – and never
anything else. Decisions: [[skip-with-the-services-own-buttons]],
[[skip-series-without-a-no-ad-signal]], [[skip-ads-with-the-services-own-button]],
[[skip-press-as-a-real-click]]. Player findings: [[skip-controls-probe]]. Services so
far: Netflix ([[plan-skip]] adds the others).

## Invariants

- **Series buttons only with "no ad marker":** the adapter's `adCheck` answers `ad` or
  `none`; a throw is `unknown`. Series kinds need `none`, the `ad` kind needs `ad`.
  Netflix's marker is `[data-uia="ads-info-container"]`, counted when it is in the page,
  visible or not (the badge may hide with the player's controls).
- **Nothing while inactive:** a press needs `active` (window shown, settings closed,
  the service not resting) and the adapter's `watching(location)` (a player page).
- **`skipNow` is one-shot:** Rust sends `true` only in the sync the `skip` hotkey makes
  (`page::sync_skip`), ANDed with `active`; `wake`, `rest`, preferences and hover send
  `false`. The page reads it per call and never keeps it.
- **Each control is pressed once while it stays found.** The mark clears when the
  control is no longer found (removed, hidden or zero-sized), so a reused button counts
  as new when it shows again; all marks clear whenever nothing watches (switches off,
  inactive, no player page), because a control may hide and show unseen meanwhile. A
  control that stays is so pressed once more after the settings were open. The hotkey
  honours the marks while the watcher runs.
- **One press per check**, by priority: stillWatching > recap > intro > credits > ad.
- **Fail closed on input:** an input that is no object switches everything off.
- **Fail soft:** a throw in `find`, `adCheck`, `watching` or the click presses nothing;
  the sync still answers its normal status. A broken selector looks like an episode
  without an intro: no hint dot, no log.
- **Light:** a MutationObserver (`childList`, `subtree`) on the adapter's roots runs
  only while a switch is on, `active` holds and a player page is open; checks are
  coalesced to one per 150 ms. No polling, no attribute observation yet.
- Buttons are found by attributes (`data-uia` on Netflix), never by their text.
- Never `watch-credits-seamless-button` (Netflix's "watch credits").

## Flow

1. Rust's sync input carries `skip: { intro, recap, credits, stillWatching, ad }` from
   the five flat settings and `skipNow` ([[tech-shorts]] lists the whole input).
2. `createSkip(rules)` (`watch.ts`) reads it (`readSkipInput`: malformed switches mean
   all off, a missing `active` means inactive), starts or stops the observer, and runs
   one check at once when the watcher just started or a switch went on.
3. A sync with `skipNow` runs one check with `now = true`, whatever the switches.
4. Mutations and Navigation API `currententrychange` (a title opened without a load)
   lead to a coalesced check with `now = false`.
5. `engine.check` finds the visible controls, drops pressed marks of gone ones, asks
   `adCheck` only when an unpressed control is there, and `choose` picks at most one;
   `engine.press` marks it and calls `element.click()`. Check and press are separate
   so sk-04 can add the user-click press.

## Structure

| File | Role | Tests |
|---|---|---|
| `src/services/skip/types.ts` | `Kind`, `Switches`, `AdState`, `Found`, `SkipRules` (watching, roots, find, adCheck) | – |
| `src/services/skip/choose.ts` | pure choice by switch, `now`, ad state and priority | Vitest |
| `src/services/skip/input.ts` | `readSkipInput`, the input read as untrusted data | Vitest |
| `src/services/skip/engine.ts` | check, press, pressed marks, forget; no DOM | Vitest |
| `src/services/skip/visible.ts` | connected, `checkVisibility`, non-zero box | via adapter tests |
| `src/services/skip/watch.ts` | observer, coalescing, immediate checks | `tests/adapters/netflix-skip.spec.ts` |
| `src/services/netflix/selectors.ts`, `page.ts` | Netflix's buttons and ad marker; the page joins the bridge, answers landscape | `tests/adapters/netflix-skip.spec.ts` |
| `src-tauri/src/page.rs` | `SyncSkip`, `skipNow`, `sync_skip` | unit (`page_tests.rs`) |
| `src-tauri/src/hotkeys.rs` | `Action::Skip`, `free_skip` (first free of ten Ctrl+Alt+Shift candidates S K N J U Y G B X L, parsed compare; run by `settings::migrate`) | unit |
| `src-tauri/src/settings.rs`, `export_format.rs` | `skipIntro`, `skipRecap`, `skipCredits`, `skipStillWatching`, `skipAds`: flat, default off, exported | unit |
| `src/settings-panel.ts`, `src/index.html` | card "Series" (four switches), card "Ads" (one; `hidden` until a service has an ad skip control), hotkey row | `tests/settings.spec.ts` |

## Known gaps

- Netflix ad breaks it does not mark ("NO_INDICATION") are not seen; a series button
  shown then may be pressed (accepted, [[skip-series-without-a-no-ad-signal]]).
- A control shown only by an attribute change is not noticed until the next inserted
  node; Netflix inserts its buttons. Crunchyroll un-hides one button (sk-02).
- The "Skip ads" switch is stored and exported, its card hidden: no service has an ad
  skip control yet (Netflix has none).
