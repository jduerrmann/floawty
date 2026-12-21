---
type: plan
tags: [package]
status: done
created: 2026-11-29
updated: 2026-12-21
source: visual plan "Intro überspringen", rounds 2–3
---

# sk-04 – Skip ads on YouTube

Plan: [[plan-skip]]

## Outcome
With "Skip ads" on, or by the `skip` hotkey, floawty presses YouTube's own "Skip"
control of the running ad as soon as YouTube enables it; nothing else changes about ads.

## Scope
- Owns: `src/services/youtube/page.ts`, `selectors.ts`, its adapter tests; the press
  as the user's click in the Rust shell (press request in `page.rs`, its checks, the
  once-a-second sync for that kind); `tech/tech-skip.md`, CHANGELOG.
- Non-goals: Shorts and TikTok (their feed ads run once, unchanged); surveys, Premium
  offers or other dialogs; any seek, speed-up, mute or hide; OS input; a second
  attempt another way when the click is ignored.
- Read first: [[skip-ads-with-the-services-own-button]], [[skip-press-as-a-real-click]],
  `tech/tech-skip.md`, [[tech-shorts]].
- Needs: the sk-01 probe showed YouTube ignores a script click (2026-11-30), so the
  press goes as the user's click. First a spike (`spike/*` branch): `isTrusted` in
  WebView2 on a built page, in click-through, at 150 % display scale and with page
  zoom, then on YouTube logged out. If it fails, the package is dropped.

## Design (after the spike, 2026-12-21; advisor plan check: go with changes, applied)
- **Page (YouTube, both tiles):** a second skip part beside the Shorts feed, behind the
  one bridge, run after video only is applied. It has no watcher: `sync` looks for the
  control. On a `/watch` page, with `active`, and the `ad` switch on or `skipNow`:
  `adCheck` is `#movie_player.ad-showing`; `find()` is a visible
  `.ytp-skip-ad-button` inside the watch player (selector and visibility only, so a
  passing tooltip never clears its mark). Only emitting the request is gated: the
  button `contains` the element at its centre, `visualViewport.scale` is 1, and this
  sync did not toggle video only. The mark is set when a request is emitted, so one
  appearance gives one request.
- **Answer:** `Status` gains optional `press?: { kind: 'ad', x, y }` (the centre, CSS
  pixels) and optional `watching?: boolean` (the path is `/watch`); both
  `#[serde(default)]` in Rust, so today's answers still parse (test).
  `deny_unknown_fields` stays; `MAX_ANSWER_LEN` rises from 128 to 256.
- **Rust checks** (`page.rs`, a new `press.rs` for the hit test and the click), before `apply`'s early
  return; all must hold or the request is dropped and logged once per page: the kind is
  in the current service's real-click kinds (a fixed table in Rust: `youtube`,
  `youtube-shorts` → `ad`); the stored `skip_ads` switch is on or this very ask was the
  hotkey's; `x`, `y` finite and inside the CSS viewport (logical size / zoom
  factor); the webview URL is a YouTube `/watch` page; at least 2 s since the last
  press and at most 4 in 60 s; right before the click, Rust's own hit test (spike 2,
  [[real-click-checked-in-rust]]): the node at the point lies inside the table's
  selector and is no frame element; `active` and the same generation when the click
  goes out. The click: `Input.dispatchMouseEvent` pressed and released, left button,
  `clickCount` 1, through `CallDevToolsProtocolMethod` (spike).
- **Trigger:** `page.rs` keeps a one-second ticker while `skip_ads` is on, `active`,
  the service has a real-click kind and the last answer said `watching`; a tick is
  skipped while an ask is pending; it stops when any of these turns false, and on
  reset. It runs while the video is paused too (accepted by the decision; measured). The
  hotkey keeps its own ask.
- **Unchanged:** the series kinds and other services; Shorts and their feed ads; seek,
  speed, mute and hiding stay forbidden; a press YouTube ignores is not repeated (the
  element keeps its mark while it stays).
- **Tests first, added:** Rust unit tests for every check, the table and the limiter
  (injected clock); parse tests with and without the new fields; a hidden app test on a built page
  (one trusted click with the switch on, none with it off); video only keeps the button
  the hit target; a `/watch` press, then Shorts' auto mode unchanged.
- **Measure** with "Skip ads" on: a paused `/watch` page (idle budget) and playback,
  and off, against the predecessor build.
- **Live check, added:** requests per ad (is the button re-created within one ad?); the
  click takes no focus from another app.

## Acceptance criteria
- [x] Switch on: the skip control is pressed once it is enabled; each ad of a break alike.
- [x] Switch off, no hotkey: nothing is pressed or sought; the ad runs as without floawty.
- [x] Hotkey with the switch off: presses the enabled skip control; before it is enabled, nothing.
- [x] An ad without a skip control runs in full.
- [x] A press YouTube ignores is not repeated by other means; the ad plays on.
- [x] The Shorts auto mode behaves exactly as before.
- [x] Works with YouTube in German and English (class selector, no text matched).

## Tests first
- Adapter tests on a built page: skip control disabled then enabled; two ads in a row;
  an ad without control; switch off; a survey and a Premium offer never pressed; no
  seek or `playbackRate` change ever.

## Checks
- `npm run check`; red adapter tests first; `npm run verify`.
- Live check on YouTube, logged out, with an ad (maintainer's yes).
- Measure the YouTube scenario against the predecessor build (after the maintainer's yes).
- Independent review (advisor), with the invariant as named risk.

## Evidence
- Spike (2026-12-21, branch `spike/real-click`, release build, fresh profile, logged
  out): a Tauri command sends `Input.dispatchMouseEvent` pressed and released through
  `CallDevToolsProtocolMethod` on the service webview, at a rectangle's centre in CSS
  pixels. Every event (`pointerdown`, `mousedown`, `mouseup`, `click`) arrived
  with `isTrusted: true` and a user activation, on the element at that point:
  - a test button in the YouTube page, plain, at WebView2 page zoom 150 %
    (`devicePixelRatio` 1.5, same rectangle maths) and in click-through (confirmed on);
  - YouTube's own `ytp-skip-ad-button` of a running ad: the ad ended at once, the
    video played on; one press.
- Spike 2, Rust's own hit test (2026-12-21, same branch and profile, YouTube page):
  `DOM.getNodeForLocation` (the spike looked through `pointer-events: none`; the build
  does not, review), then `Page.getFrameTree`,
  `Page.createIsolatedWorld` on the main frame, `DOM.resolveNode` into that world and
  `Runtime.callFunctionOn` with `closest(selector)`; about 60 ms for the chain. A child
  span and the edge of a `.ytp-skip-ad-button` passed; a plain div failed, also after
  the page replaced `Element.prototype.closest` (the isolated world keeps the real one);
  a cross-origin iframe came back as the `IFRAME` element in the main frame and failed.
  An iframe placed inside an element of that class would pass `closest`, so frame
  elements (`iframe`, `frame`, `object`, `embed`) are rejected by tag.
- Not tested: 150 % Windows display scale (maintainer declined, 2026-12-21); covered by
  the page-zoom case, since the coordinates are CSS pixels.
- Build (2026-12-21): two coders in parallel, red first (page: 14 of 28 adapter tests
  red, Rust: 18 unit tests red); lead read both diffs, wrote `tests/skip-ads.spec.ts`
  (hidden: one trusted click with the switch on, none off, one by the hotkey).
- Independent review (advisor, 2026-12-21): fix first. Resolved by the lead:
  - the hit test looked through `pointer-events: none` (a hostile overlay could pass
    it while the click lands below): now as a real click hits;
  - the node was found four round trips before the click: the isolated world comes
    first now, two round trips remain between hit test and click, and `may_click`
    rechecks the address (residual in [[real-click-checked-in-rust]]);
  - no negative end-to-end test: three hidden cases with a forged page answer (another
    element, a `pointer-events: none` button over one, a frame inside the button): no
    trusted pointer event anywhere, Rust logs the refusal;
  - `watching` stayed on a page without floawty's script: reset on an unparsed answer;
  - nits: host exactly `www.youtube.com`, `FENCEDFRAME` refused (unit tests red first).
  - Rejected: "a `/watch` press, then Shorts' auto mode" – a trusted gesture only lifts
    the feed's `blocked` phase (`shorts.ts`), as the user's own click there would; the
    next Short resets it.
- Live check 1 (2026-12-21, fresh profile, "Skip ads" on): an ad's skip button showed,
  Rust refused ("the node at the point is not the control"): `DOM.getNodeForLocation`
  answered the button's `::after`. Fixed red first (a `::after` on the fixture's
  button in `skip-ads.spec.ts`): the hit test is `elementFromPoint` in the isolated
  world now, one round trip before the click; the frame case puts its frame above the
  `::after`. All five hidden `skip-ads` cases green.
- Live check 2 (2026-12-21, fixed build, same profile): with the settings open nothing
  was pressed (inactive, as designed); closed, floawty pressed the ad's skip button with
  one trusted click, the ad ended, nothing refused in the log. The maintainer's other
  window kept the focus.
- Follow-up review (advisor, 2026-12-21): fix first; `elementFromPoint` answers a shadow
  host, so a frame in a closed shadow root of a skip-class `div` got the click (red in
  a fourth forged case). Fixed: the element hit must itself be
  `button.ytp-skip-ad-button` (no shadow host possible), and the visual viewport
  unzoomed; six hidden `skip-ads` cases green. Live check 2 hit exactly that `BUTTON`.
  Kept rejected: the Shorts test (see above). Open nit: the ticker stop/start race
  (healed by the next title change).
- Verify (2026-12-21, final code): `npm run verify` green, 280 Vitest, 411 adapter, 285 Rust, all 105
  hidden app tests.
- Measurement (2026-12-21, maintainer's yes): live A/B on a `/watch` page, release build,
  fresh profile, logged out, 60 s per phase, medians of the tree, "Skip ads" off/on.
  Paused (an ad not yet skippable on screen, nothing pressed): 0 / 0.05 % CPU,
  855 / 834 MB. Playing: 0.30 / 0.25 % CPU, 830 / 832 MB; the off phase still held the
  end of that ad, the on phase plain video at 24.5 fps. The once-a-second ask is within
  noise.

## Resume here
Done (2026-12-21): build, two advisor reviews resolved, live checks 1 and 2, verify and
the measurement recorded above. Open nit: the ticker stop/start race.
