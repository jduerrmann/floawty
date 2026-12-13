---
type: plan
tags: [package]
status: planned
created: 2026-11-29
updated: 2026-12-05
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
  script), its adapter tests, `tech/tech-skip.md`, CHANGELOG; shows the "Ads" card
  (`hidden` in `src/index.html` since sk-01) and adds the README's skip section with
  "ads play; floawty presses their skip button only if you ask it to" (maintainer,
  2026-12-05).
- Non-goals: any seek, mute, hide or speed-up of an ad; surveys or offers; video only
  for Prime Video.
- Read first: [[skip-with-the-services-own-buttons]], [[skip-ads-with-the-services-own-button]],
  `tech/tech-skip.md`.

## Acceptance criteria
- [ ] Intro, recap, next episode and still watching per switch.
- [ ] During an ad break no series button is pressed.
- [ ] A missing or broken ad marker presses no series button (fails closed); the episode plays on.
- [ ] "Skip ads" on: the pre-roll's own skip control is pressed once enabled; off and
      no hotkey: the ad runs as without floawty; an ad without control runs in full.
- [ ] An ignored press is not repeated by other means.
- [ ] Works with Prime Video in German and English.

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

## Resume here
Not started; needs sk-01 done. Series controls probed ([[skip-controls-probe]]); the
pre-roll ad needs a plan with ads. Next action: label match per UI language.
