---
type: tech
area: services
tags: [skip, page-script, netflix, crunchyroll, disney, prime, hotkeys, ads]
status: active
created: 2026-12-05
updated: 2026-12-20
source: sk-01 to sk-03 implementation
---

# Skipping with the services' own buttons

floawty presses a player's own "Skip intro", "Skip recap", "Next episode" and "Still
watching?" buttons – automatically per switch or by the `skip` hotkey – and never
anything else. Decisions: [[skip-with-the-services-own-buttons]],
[[skip-series-without-a-no-ad-signal]], [[skip-ads-with-the-services-own-button]],
[[skip-press-as-a-real-click]]. Player findings: [[skip-controls-probe]]. Services so
far: Netflix, Crunchyroll, Disney+, Prime Video ([[plan-skip]] adds YouTube ads).

## Invariants

- **Series buttons only with "no ad marker":** the adapter's `adCheck` answers `ad` or
  `none`; a throw is `unknown`. Series kinds need `none`, the `ad` kind needs `ad`.
  Netflix's marker is `[data-uia="ads-info-container"]`, counted when it is in the page,
  visible or not (the badge may hide with the player's controls). Disney+'s is
  `ad-badge-overlay` flagged (`isAdType`, `isSlateAd`) or drawing
  `.ad-badge-overlay--container`; the player always holds an idle one, so none in the page
  or unreadable flags mean "unknown". Prime Video's are its `adPlayback` store
  (`currentAdBreakInfo`, `currentAdClipInfo`, both `null` outside an ad, read through
  React) and, as a cross-check, its ad timer or ad skip button in the player; a missing
  store or property means "unknown". Crunchyroll has none in the page (accepted gap).
- **Nothing while inactive:** a press needs `active` (window shown, settings closed,
  the service not resting) and the adapter's `watching(location)` (a player page).
- **`skipNow` is one-shot:** Rust sends `true` only in the sync the `skip` hotkey makes
  (`page::sync_skip`), ANDed with `active`; `wake`, `rest`, preferences and hover send
  `false`. The page reads it per call and never keeps it.
- **Each control is pressed once per kind while it stays found.** The mark clears when the
  control is no longer found as that kind: removed, hidden, zero-sized or relabelled
  (Crunchyroll reuses one button), so a reused button counts as new when it shows
  again; all marks clear whenever nothing watches (switches off, inactive, no player
  page), because a control may hide and show unseen meanwhile. A control that stays is
  so pressed once more after the settings were open. The hotkey honours the marks while
  the watcher runs.
- **One press per check**, by priority: stillWatching > recap > intro > credits > ad.
- **Fail closed on input:** an input that is no object switches everything off.
- **Fail soft:** a throw in `find`, `adCheck`, `watching` or the click presses nothing;
  the sync still answers its normal status. A broken selector looks like an episode
  without an intro: no hint dot, no log.
- **Light:** a MutationObserver (`childList`, `subtree`; plus the adapter's
  `attributes`, Crunchyroll's `aria-hidden` and `aria-label`) on the adapter's roots runs
  only while a switch is on, `active` holds and a player page is open; checks are
  coalesced to one per 150 ms. `roots()` is asked again, in a catch, on every check, so
  shadow roots drawn later are observed (Disney+), also on each sync. No polling.
- **The kind comes from the page, not the language:** `data-uia` on Netflix; the player's
  own state on Crunchyroll (the hook state `{ id, subtype }` up the button's React fiber,
  current tree), Disney+ (`skip-overlay.streamController.value.skipType`) and Prime Video
  (the `element.elementType` prop up the button's fibers). The German
  or English label decides only when no state can be read; a state saying preview,
  promo or bumper presses nothing.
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
| `src/services/skip/types.ts` | `Kind`, `Switches`, `AdState`, `Found`, `SkipRules` (watching, roots, attributes, find, adCheck) | – |
| `src/services/skip/choose.ts` | pure choice by switch, `now`, ad state and priority | Vitest |
| `src/services/skip/input.ts` | `readSkipInput`, the input read as untrusted data | Vitest |
| `src/services/skip/engine.ts` | check, press, pressed marks, forget; no DOM | Vitest |
| `src/services/skip/visible.ts` | connected, `checkVisibility`, non-zero box | via adapter tests |
| `src/services/skip/watch.ts` | observer, coalescing, immediate checks | `tests/adapters/netflix-skip.spec.ts` |
| `src/services/netflix/selectors.ts`, `page.ts` | Netflix's buttons and ad marker; the page joins the bridge, answers landscape | `tests/adapters/netflix-skip.spec.ts` |
| `src/services/crunchyroll/selectors.ts`, `page.ts` | the one skip button (`aria-hidden="false"`), its kind from React state or label; one bridge with video only | `tests/adapters/crunchyroll-skip.spec.ts` |
| `src/services/prime/selectors.ts`, `page.ts` | skip button, next-up card (next episode of the same series only), "still watching", the ad's skip button once `isSkippable`; ad check from the player's stores; first page script, answers landscape | `tests/adapters/prime-skip.spec.ts` |
| `src/services/disney/selectors.ts`, `page.ts` | skip button, episode end card, "still watching" in the overlays' shadow roots, ad badge; first page script, answers landscape | `tests/adapters/disney-skip.spec.ts` |
| `src-tauri/src/page.rs` | `SyncSkip`, `skipNow`, `sync_skip` | unit (`page_tests.rs`) |
| `src-tauri/src/hotkeys.rs` | `Action::Skip`, `free_skip` (first free of ten Ctrl+Alt+Shift candidates S K N J U Y G B X L, parsed compare; run by `settings::migrate`) | unit |
| `src-tauri/src/settings.rs`, `export_format.rs` | `skipIntro`, `skipRecap`, `skipCredits`, `skipStillWatching`, `skipAds`: flat, default off, exported | unit |
| `src/settings-panel.ts`, `src/index.html` | card "Series" (four switches), card "Ads" (one), hotkey row | `tests/settings.spec.ts` |

## Known gaps

- Netflix ad breaks it does not mark ("NO_INDICATION") are not seen; a series button
  shown then may be pressed (accepted, [[skip-series-without-a-no-ad-signal]]).
- A control shown only by an attribute change is not noticed until the next inserted
  node on Netflix and Disney+ (both insert their controls).
- Crunchyroll has no ad marker in the page (ads are stitched into the stream); a skip
  button shown during an ad would be pressed (maintainer, 2026-12-13).
- Disney+'s recap and credits `skipType` values, its ad markers and the "still watching"
  button `.inactivity-overlay__cta` are read from the player script, not seen live.
- Crunchyroll's current fiber is the one whose `memoizedProps` are the element's props:
  right as long as a new segment also changes the label, which it does.
- With all switches off, every hotkey press presses again: no watcher keeps the marks.
- Only Prime Video has an ad skip control so far; it, the ad markers during a real ad
  and the "still watching" modal are read from the player script, not seen live
  (ad-free plan). The press is a script click, once per appearance: should Prime
  re-create an ignored ad button by itself, it is pressed again each time (to watch
  in the first live ad check). The switch to skippable is seen through the arrow
  element the button then draws (player script).
- Prime Video's player opens without a URL change or navigation event; its watcher
  observes the whole document on every Prime Video page while a switch is on.
