---
type: plan
tags: [package]
status: done
created: 2026-11-29
updated: 2026-12-20
source: visual plan "Intro überspringen", rounds 0–3
---

# sk-03 – Skip on Prime Video

Plan: [[plan-skip]]

## Outcome
The four series switches and the hotkey work on Prime Video and are never pressed
during an ad break; with "Skip ads" on, or by the hotkey, the pre-roll ad's own skip
control is pressed once Prime Video enables it.

## Scope
- Owns: `src/services/prime/page.ts`, `selectors.ts` (new, Prime Video's first page
  script), its fixture and adapter tests, `tests/settings.spec.ts` (the "Ads" card is
  visible), `tech/tech-skip.md`, CHANGELOG; shows the "Ads" card
  (`hidden` in `src/index.html` since sk-01) and adds the README's skip section with
  "ads play; floawty presses their skip button only if you ask it to" (maintainer,
  2026-12-05).
- Non-goals: any seek, mute, hide or speed-up of an ad; surveys or offers; video only
  for Prime Video.
- Read first: [[skip-with-the-services-own-buttons]], [[skip-ads-with-the-services-own-button]],
  `tech/tech-skip.md`.

## Design (live probe 2026-12-20, [[skip-controls-probe]])
- Player: `.atvwebplayersdk-player-container` over the `/detail/<id>` page. Opening and
  closing it changes no URL and fires no navigation event; the container stays in the
  page, 0 × 0 while closed; the `video` lies outside it (live 2026-12-20). So
  `watching` is the host `www.primevideo.com`, and `roots()` the document (review). Bridge on `primevideo.com` only, never the Amazon sign-in
  hosts. React 16: fibers under `__reactInternalInstance$…` (also `__reactFiber$…`).
- Kind from page state, German/English label only as the fallback (as in sk-02):
  - Skip button: a `button` in the container whose fiber ancestors (≤ 6) hold the prop
    `element.elementType` `"INTRO"` → intro, `"RECAP"` → recap; any other type never.
    Read from the current tree (a class instance's `stateNode.props` first; fiber and
    alternate disagreeing → no kind). The label fallback needs the skip word
    ("überspringen", "skip"); a label naming an ad ("Werbung", "Ad") is never a series kind.
  - Next episode: `.atvwebplayersdk-nextupcard-button` (and `#atvwebplayersdk-next-up-button`)
    → credits, only when the `nextTitle` store's `nextTitleInfo` says `type: "EPISODE"`
    and `autoplaySettings.inSameSeries`; never the bar's `#atvwebplayersdk-next-episode-button`,
    "watch credits" or "hide".
  - Still watching: the first button of the `[class*="are-you-still-watching"]` modal's
    footer, inside the container, only while `nextTitle.areYouStillWatchingShowing` is
    `true` (the modal is not seen live).
  - Ad skip: `.atvwebplayersdk-skip-ad-button` → ad, only while its component state
    `isSkippable` is strictly `true`. Pressed once per appearance: shown again, it may be
    pressed again (maintainer, 2026-12-20); never anything else.
- Ad check from the player's stores (`stateNode.context.stores` up the fibers, every
  container): `adPlayback.currentAdBreakInfo` or `currentAdClipInfo` set → "ad"; both
  strictly `null` → "none", unless `.atvwebplayersdk-ad-timer` or the ad skip button is
  in a container ("ad"); no store, a missing property or `undefined` → throw
  ("unknown", fails closed). Named properties only, no store method, never logged or
  returned (`nextTitleInfo` holds titles). Both properties seen live, `null`.
- Settings: the "Ads" card is shown; README gets its skip section.

## Acceptance criteria
- [x] Intro, recap, next episode and still watching per switch (adapter tests; not seen live).
- [x] During an ad break no series button is pressed.
- [x] A missing or broken ad marker presses no series button (fails closed); the episode plays on.
- [x] "Skip ads" on: the pre-roll's own skip control is pressed once enabled; off and
      no hotkey: the ad runs as without floawty; an ad without control runs in full.
- [x] An ignored press is not repeated by other means.
- [x] Works with Prime Video in German and English (kinds from page state; labels only as fallback).

## Tests first
- Adapter tests on built pages: each button per switch; during an ad break no series
  button; the pre-roll skip control per "Skip ads" and hotkey, disabled then enabled;
  no seek or `playbackRate` change ever; no buttons.

## Checks
- `npm run check`; red adapter tests first; `npm run verify`.
- Live check on Prime Video with the maintainer's ad-free account (asks first): series
  buttons. The pre-roll skip is checked live later on a plan with ads, or fixed from
  a GitHub issue (maintainer, 2026-11-29).
- Measure the Prime Video scenario against the predecessor build (after the maintainer's yes).
- Independent review (advisor), with the ad guard as named risk.

## Evidence
- Live probe (2026-12-20, maintainer's floawty, CDP): [[skip-controls-probe]]; player
  open/close without navigation; both `adPlayback` properties seen `null`.
- Plan check (advisor, 2026-12-20): go with changes, all in the design; maintainer: an
  ad's skip button is pressed once per appearance.
- Build (2026-12-20): coder, red first (28 positive tests red on a stub), 76 adapter
  tests in `prime-skip.spec.ts` and `prime-ads.spec.ts`; lead read the diff.
- Verify (2026-12-20): `npm run verify` green, 277 Vitest, 383 adapter, all 99 hidden app
  tests.
- Independent review (advisor, 2026-12-20): no blocker. Fixed by the lead: the label
  fallback needs the skip word (tests "Recap", "Intro"), roots the document only,
  README "not pressed while the service marks an ad", fixture's skippable switch as in
  the player script, tests for an unreadable second player and the hotkey with a
  skippable ad beside every series control; known gaps recorded in [[tech-skip]].
- Live check: skipped by the maintainer (2026-12-20), straight to the measurement. The
  probe saw the controls and stores live; no press by floawty on Prime was seen.
- Measurement (2026-12-20, maintainer's yes): live A/B as in sk-01, an episode playing,
  60 s per phase, medians of the tree, all five switches. Off/on: 0.82 / 0.85 % CPU,
  745 / 740 MB; video played on at 24 fps in both phases. CPU within noise.

## Resume here
Started 2026-12-20 on `feat/skip` after sk-02 (`8372cc3`). Built, reviewed, fixed;
verify and measurement done, live check skipped by the maintainer; nothing committed.
Next: the commit proposal, then sk-04.
