---
type: research
tags: [netflix, crunchyroll, disney, prime, youtube, page-script, ads]
status: active
created: 2026-11-30
updated: 2026-12-20
source: live probe in floawty and the built-in browser (sk-01)
---

# Skip controls of the players, probed live

**Verification:** observed on 2026-11-30 with the maintainer's accounts (German UI)
unless marked; services change their pages without notice.

Method: the maintainer's floawty with WebView2's debug port; a recorder logged
skip-like buttons (inserted, removed, attribute changes, shadow root) while he played.
Each "script click" is `element.click()` from the page.

## Summary for the skip module
- A script click works on every series control of Netflix, Crunchyroll, Disney+ and
  Prime Video; only YouTube's ad skip ignores it.
- Controls appear by insertion (Netflix, Disney+, Prime) or by un-hiding one element
  (Crunchyroll); Disney+ in shadow roots. The watcher must see both.
- Kind by attribute only on Netflix; Crunchyroll, Disney+ and Prime need the label or
  text per UI language. Prime's skip button has no stable attribute at all.
- Some controls vanish after a few seconds (Crunchyroll ~5 s, Prime ~7 s, Disney+'s
  intro): press at once when shown.

## Netflix
- `button[data-uia]`: `player-skip-intro`, `player-skip-recap`,
  `watch-credits-seamless-button` ("watch credits", never press),
  `next-episode-seamless-button-draining` (with countdown), then
  `next-episode-seamless-button`. All inserted and removed in the light DOM.
- Script click works: recap 4.9 s → 117.1 s, the button was removed.
- "Still watching?" (not seen live; from the player script the page had loaded):
  `[data-uia="interrupt-autoplay"]` with `interrupt-autoplay-continue` (press this),
  `-restart`, `-back`; same button component as the skip buttons. Shown after
  `autoPlayMaxConsecutive` episodes in a row.
- No ad plan, so no ad signal seen.

## Crunchyroll
- Player in the top frame. One `button[data-variant="primary"]` in
  `[data-testid="player-controls-root"]` holding `[data-testid="skip-intro-icon"]`
  (`button:has([data-testid="skip-intro-icon"])`), for opening and credits alike;
  only its `aria-label` tells which ("Opening überspringen", "Credits überspringen").
- It stays in the DOM and hides after about 5 s (`aria-hidden="true"`,
  `tabindex="-1"`). A script click while hidden only shows it; while shown it skips
  (opening 104.5 s → 195.8 s, credits 1362 s → 1418.7 s of 1420 s).
- `[data-testid="next-episode-button"]` sits in the bottom controls.
- Open: telling opening from credits in other languages.
- Kind without the language (2026-12-13): the button's React fiber (`__reactFiber$…`)
  has, four levels up, a hook state `{ id, type: "SKIP_EVENT", subtype: "credits",
  localizedLabel, alwaysVisible }`. The player takes the label from the stream's
  `localizedLabel` (German from Crunchyroll's server) or its own English
  `skip.<subtype>` text: "Skip Intro", "Skip Recap", "Skip Credits", "Skip Preview",
  "Skip Promo", "Skip Bumper". Shown: `aria-hidden="false"`, `tabindex="0"`.
- No ad element in the page: the player only fires events (`adbreakstart`, `adplay`)
  and stitches ads into the stream; no ad plan to see more.

## YouTube (logged out, built-in browser)
- `button.ytp-skip-ad-button` in the light DOM, shown after about 5 s; ad state
  `#movie_player.ad-showing`.
- Script click ignored on two ads (20 s, 108 s): the button stayed, the ad ran on. A
  click the page takes for the user's (`isTrusted`) ended a 15 s ad at once →
  [[skip-press-as-a-real-click]]. Not yet tried inside WebView2.

## Disney+
- The player UI is in shadow roots, marked with `data-qa`: `skip-overlay` (shadow) →
  `skip-button[data-qa="skip-overlay.skipButton"]` (shadow) → a `button` without
  attributes; only its text tells which ("ZUSAMMENFASSUNG ÜBERSPRINGEN", "INTRO
  ÜBERSPRINGEN"). It is inserted when the segment starts; the intro button followed
  right after a skipped recap and showed only briefly.
- Script click works: the recap was skipped twice (seen by the maintainer; next
  episode at 67 s of 44:32 about 31 s after its start); the button was removed. The
  playing `video` reports `duration` Infinity and a `currentTime` unlike the episode's;
  the position is `aria-valuenow` of `[data-qa="progress-bar.seekableRange"]`. A
  second, hidden `video` exists. `ad-markers[data-qa="progress-bar.adMarkers"]` sits
  in the progress bar (an ad-free plan; a candidate for the ad gate).
- `[data-qa="play-next.button-container"]` (role button, "NÄCHSTE FOLGE ABSPIELEN") is
  the permanent control in the bar, not the credits prompt.
- At the end: `end-card-overlay` (shadow) with `[data-qa="end-card-overlay.contentTile"]`
  (a `button`, the next episode) and `end-card-overlay.closeButton`. A script click on
  the tile started the next episode at once.
- "Still watching?" (not seen live; from the loaded player scripts): the
  `inactivity-overlay` element, a Lit component with a "Yes" CTA in `.button-container`.
  Its `data-qa` follows the `<tag>.<key>` pattern, so likely
  `[data-qa="inactivity-overlay.button-container"]` (inferred, check in sk-02).
- `data-qa` names follow `<component>.<part>`; the attribute `data-qa-contract="1"`
  hints that Disney keeps them stable for its own tests.
- Probed again 2026-12-13: the overlays are custom elements in the light DOM under
  `disney-web-player-ui` (`skip-overlay`, `end-card-overlay`, `inactivity-overlay`,
  `ad-badge-overlay`, `up-next-lite`), each drawing into its own shadow root and
  carrying a `streamController.value`:
  - `skip-overlay`: `skipType` `"intro"` (seen; the player script also has RECAP and
    CREDITS), `visible`; it renders `skip-button` only while shown, its `.label` the
    translated "SKIP INTRO" / "SKIP RECAP" / "SKIP CREDITS" ("INTRO ÜBERSPRINGEN" seen).
  - `ad-badge-overlay`: `isAdType`, `isSlateAd`, `currentSession`; it renders
    `.ad-badge-overlay--container` (badge "Ad", time left) only during an ad (player
    script; no ad seen, ad-free plan).
  - `end-card-overlay`: `variant` (`"EPISODIC"` seen), content tile
    `button.end-card-overlay__content-tile`.
  - `inactivity-overlay`: `inactivityPromptVisible`; its "Yes" is a button with the
    class `inactivity-overlay__cta` (player script).

## Prime Video
- The skip control is a `button` with hashed classes and no `id` or `data-*`, nor on
  its ancestors; only its `aria-label` tells it ("Zusammenfassung überspringen").
  Other controls carry stable ids: `atvwebplayersdk-next-episode-button` ("Nächste
  Folge", in the bar), `atvwebplayersdk-skip-forward-button` / `-backward-button`
  (10 s seeks, never press).
- It is inserted, removed after about 7 s and inserted again when the mouse moves.
- Script click works: recap 39.3 s → 71.9 s, the button was removed.
- At the end: `.atvwebplayersdk-nextupcard-wrapper` with
  `.atvwebplayersdk-nextupcard-button` (a `div`, "Jetzt folgt: F 3") and
  `.atvwebplayersdk-nextupcardhide-button` ("Verbergen"). A script click on the card
  started the next episode at once. The player script also has a variant with
  `#atvwebplayersdk-next-up-button` and `#atvwebplayersdk-watch-credits-button`.
- "Still watching?" (not seen live; from the loaded player script): a modal whose
  class ends in `are-you-still-watching` (`debugClassName` joins prefix and name with
  `-`), footer with two buttons without ids: "yes" first, "no" second.
- No ad plan, so no pre-roll skip control seen.
- Probed again 2026-12-20 (German UI, ad-free plan): the player opens over the
  `/detail/<id>` page (no own path) in `.atvwebplayersdk-player-container`; React 16
  (`__reactInternalInstance$…` on elements).
  - Skip: `button[aria-label="Zusammenfassung überspringen"]`, hashed classes; three
    fibers up a component with `element = { elementType: "RECAP", startTimecodeMs,
    endTimecodeMs, buttonShowtimeMs: 7000, show }`. The player script maps `SKIP_INTRO`
    to `"INTRO"` and `SKIP_RECAP` to `"RECAP"`.
  - Class components carry the player's stores in `stateNode.context.stores`:
    `adPlayback` (`getAdBreakInfo()`, `currentAdBreakInfo` null outside an ad),
    `nextTitle` (`nextTitleInfo`: `type: "EPISODE"`, `autoplaySettings.inSameSeries`,
    `areYouStillWatchingShowing`), `nextUpController` (`getState()`: `display`,
    labels "Nächste Folge in 1", "Abspann ansehen").
  - The next-up card shows about 5 s before the next episode starts by itself; it was
    not caught in the log this time (selector from 2026-11-30).
  - Ad skip (player script, not seen): a `div` with class
    `atvwebplayersdk-skip-ad-button`; its click handler acts only while its state
    `isSkippable` holds (`adPlayback.skipClicked()`); before that it shows a countdown.
  - The ad timer (`atvwebplayersdk-ad-timer`) is drawn only during an ad.
