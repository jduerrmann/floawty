---
type: plan
tags: [package]
status: planned
created: 2026-11-29
updated: 2026-11-29
source: visual plan "Intro überspringen", rounds 2–3
---

# sk-04 – Skip ads on YouTube

Plan: [[plan-skip]]

## Outcome
With "Skip ads" on, or by the `skip` hotkey, floawty presses YouTube's own "Skip"
control of the running ad as soon as YouTube enables it; nothing else changes about ads.

## Scope
- Owns: `src/services/youtube/page.ts`, `selectors.ts`, its adapter tests,
  `tech/tech-skip.md`, CHANGELOG.
- Non-goals: Shorts and TikTok (their feed ads run once, unchanged); surveys, Premium
  offers or other dialogs; any seek, speed-up, mute or hide; trusted input when a click
  is ignored.
- Read first: [[skip-ads-with-the-services-own-button]], `tech/tech-skip.md`, [[tech-shorts]].
- Needs: the sk-01 probe showed YouTube accepts the scripted press; otherwise this
  package is dropped and the decision records why.

## Acceptance criteria
- [ ] Switch on: the skip control is pressed once it is enabled; each ad of a break alike.
- [ ] Switch off, no hotkey: nothing is pressed or sought; the ad runs as without floawty.
- [ ] Hotkey with the switch off: presses the enabled skip control; before it is enabled, nothing.
- [ ] An ad without a skip control runs in full.
- [ ] A press YouTube ignores is not repeated by other means; the ad plays on.
- [ ] The Shorts auto mode behaves exactly as before.
- [ ] Works with YouTube in German and English.

## Tests first
- Adapter tests on a built page: skip control disabled then enabled; two ads in a row;
  an ad without control; switch off; a survey and a Premium offer never pressed; no
  seek or `playbackRate` change ever.

## Checks
- `npm run check`; red adapter tests first; `npm run verify`.
- Live check on YouTube, logged out, with an ad (maintainer's yes).
- Measure the YouTube scenario against the predecessor build (after the maintainer's yes).
- Independent review (advisor), with the invariant as named risk.

## Resume here
Not started; needs sk-01 done and its probe result. Next action: read the probe
result in sk-01's evidence.
