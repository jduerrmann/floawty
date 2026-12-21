---
type: tech
area: services
tags: [skip, page-script, netflix, crunchyroll, disney, prime, hotkeys, ads]
status: active
created: 2026-12-05
updated: 2026-12-21
source: sk-01 to sk-03 implementation
---

# Skipping with the services' own buttons

floawty presses a player's own "Skip intro", "Skip recap", "Next episode" and "Still
watching?" buttons – automatically per switch or by the `skip` hotkey – and never
anything else. Decisions: [[skip-with-the-services-own-buttons]],
[[skip-series-without-a-no-ad-signal]], [[skip-ads-with-the-services-own-button]],
[[skip-press-as-a-real-click]], [[real-click-checked-in-rust]]. Player findings:
[[skip-controls-probe]]. Services so far: Netflix, Crunchyroll, Disney+, Prime Video,
and YouTube's ad skip control.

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
- **The user's click (YouTube's ad skip only):** YouTube ignores a script click there,
  so the page never clicks it: `createUserPress` names the control's centre in the
  answer (`press: { kind: 'ad', x, y }`), once per appearance, only when the button
  contains the element at that point, the visual viewport is unzoomed and the sync did
  not toggle video only. Rust (`press.rs`) then checks the service against its fixed
  table (`youtube`, `youtube-shorts`: `ad`, `button.ytp-skip-ad-button`, `www.youtube.com`,
  `/watch`), the
  stored `skipAds` switch or this ask's hotkey, the point inside the CSS viewport, the
  webview URL, at least 2 s since the last press and at most 4 in 60 s, and right
  before the click its own hit test: `document.elementFromPoint` evaluated in an
  isolated world of the main frame, which the page cannot patch; it skips
  `pointer-events: none` as a click does and answers a pseudo-element's owner (YouTube's
  button has a `::after` over its centre), but a shadow tree's host: so the element hit
  must itself match the selector, a `<button>`, which can host no shadow root; the
  visual viewport must be unzoomed; the address is checked again. The click is `Input.dispatchMouseEvent`
  pressed and released through WebView2's `CallDevToolsProtocolMethod`: no OS input,
  no second attempt. Refusals are logged once per page, without URL or title.
- **The one poll:** while `skipAds` is on, `active`, the service has a table row and
  the page answered `watching` (a `/watch` page, reported only with the switch on),
  `page.rs` asks once a second; a tick waits for a pending ask. It runs while the
  video is paused too ([[skip-press-as-a-real-click]]).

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
   `engine.press` marks it and calls `element.click()`.
6. YouTube instead: each sync (the hotkey's, a wake, or the ticker's) runs
   `createUserPress` after video only inside the Shorts feed's `sync` (`extend`);
   `engine.mark` marks the control and the answer carries the point; Rust's
   `page::apply` hands it to `press::request` before anything else and starts the
   ticker.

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
| `src/services/skip/user-press.ts` | the request for a press floawty delivers: gates, mark, point | `tests/adapters/youtube-ad-skip.spec.ts` |
| `src/services/youtube/selectors.ts`, `page.ts` | `youtubeAdSkip`: the skip button in the watch player, `.ad-showing`; joined to the Shorts feed through `extend` (both YouTube tiles) | `tests/adapters/youtube-ad-skip.spec.ts` |
| `src-tauri/src/page.rs` | `SyncSkip`, `skipNow`, `sync_skip`; the answer's `press` and `watching`; asks in flight | unit (`page_tests.rs`) |
| `src-tauri/src/press.rs`, `press/run.rs`, `press/cdp.rs` | table, checks, limiter, ticker decision, hit-test verdict (pure); request and ticker; the DevTools chain and click | unit (`press_tests.rs`), `tests/skip-ads.spec.ts` |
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
- YouTube: a visible but disabled `.ytp-skip-ad-button` would be requested (YouTube
  inserts it only once skippable, probe 2026-11-30). Not seen live: whether YouTube
  re-creates the button within one ad, and that the click takes no focus from another
  app. Not tested with floawty's ⤢ zoom; the page's and Rust's hit tests guard it.
- Prime Video's ad skip control, the ad markers during a real ad
  and the "still watching" modal are read from the player script, not seen live
  (ad-free plan). The press is a script click, once per appearance: should Prime
  re-create an ignored ad button by itself, it is pressed again each time (to watch
  in the first live ad check). The switch to skippable is seen through the arrow
  element the button then draws (player script).
- Prime Video's player opens without a URL change or navigation event; its watcher
  observes the whole document on every Prime Video page while a switch is on.
