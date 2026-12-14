---
type: plan
tags: [package]
status: done
created: 2026-11-29
updated: 2026-12-14
source: visual plan "Intro überspringen", rounds 0–1
---

# sk-02 – Skip on Crunchyroll and Disney+

Plan: [[plan-skip]]

## Outcome
The four switches and the hotkey work on Crunchyroll and Disney+ through the skip
module from [[sk-01-skip-on-netflix]].

## Scope
- Owns: `src/services/crunchyroll/page.ts`, `selectors.ts`; `src/services/disney/page.ts`,
  `selectors.ts` (new, Disney+'s first page script); `src/services/skip/` (`types`,
  `watch`, `engine` and tests); fixtures and adapter tests; `tech/tech-skip.md`,
  CHANGELOG.
- Non-goals: video only for Disney+; changes to the skip module beyond a real second use.
- Read first: [[skip-with-the-services-own-buttons]], `tech/tech-skip.md`, [[tech-video-only]] (Crunchyroll).

## Design (live probe 2026-12-13, [[skip-controls-probe]])
- Kind from the element's own state, language-free; the German or English label only
  when that state cannot be read (maintainer, 2026-12-13). Only intro, recap, credits
  and still watching are pressed; preview, promo and bumper never.
- Crunchyroll: `button:has([data-testid="skip-intro-icon"])` in
  `[data-testid="player-controls-root"]`, found only with `aria-hidden="false"` (a click
  while hidden only shows it). Kind: `subtype` of the hook state `{ id, type, subtype }`
  up the button's React fiber, read from the current tree (the host fiber whose
  `memoizedProps` are the element's `__reactProps$…`, else its `alternate`); only
  `intro`, `recap`, `credits` map. No ad marker exists in the page: `adCheck` answers
  "none" (maintainer, 2026-12-13: press anyway, a named gap like Netflix's).
- Disney+: path `/[xx-yy/]play/…`. Skip: `skip-overlay` → `skip-button` → `button` in
  their shadow roots, kind `skip-overlay.streamController.value.skipType`. Credits also
  the end card's `button.end-card-overlay__content-tile`, only with `variant`
  "EPISODIC". Still watching: `.inactivity-overlay__cta`. Ad: `ad-badge-overlay` with
  `isAdType` or `isSlateAd`, or its `.ad-badge-overlay--container` drawn. Recap and
  credits `skipType` values and the ad markers are read from the player script, not seen.
- Label fallback only when no state is found; a state saying preview, promo or bumper
  presses nothing, label or not.
- Skip module (advisor plan check 2026-12-13): `SkipRules` gains optional `attributes`
  (Crunchyroll only: it un-hides and relabels one button); `roots()` is asked again,
  inside a catch, on every check, so shadow roots drawn later are observed (Disney+,
  `skip-button`'s too); pressed marks are kept per element and kind.
- Crunchyroll's page script keeps video only and joins the skip module; Disney+ gets
  its first page script (landscape, no other feature).

## Acceptance criteria
- [x] Crunchyroll: "Skip intro" and "Skip credits" are pressed per switch; video only still works.
- [x] Disney+: intro, recap, next episode and still watching per switch.
- [x] Disney+: its ad badge drawn or flagged: nothing is pressed. Crunchyroll: no
      marker exists, so the gap of [[skip-series-without-a-no-ad-signal]] applies.
- [x] A broken selector presses nothing; the episode plays on.
- [x] Works with each service in German and English.

## Tests first
- Adapter tests on built pages per service: each switch on and off, an ad state with a
  skip-like button never pressed, no buttons.

## Checks
- `npm run check`; red adapter tests first; `npm run verify`.
- Live checks on Crunchyroll and Disney+ with the maintainer's accounts (asks first).
- Measure both scenarios against the predecessor build (after the maintainer's yes).
- Independent review (advisor).

## Evidence
- Live probe (2026-12-13, maintainer's floawty, CDP): [[skip-controls-probe]]; kinds from
  page state on both services; maintainer: German/English labels as the fallback,
  Crunchyroll presses without an ad marker.
- Plan check (advisor, 2026-12-13): go with changes, all taken into the design.
- Build (2026-12-14): coder, red first (engine Vitest; 39 Crunchyroll and 47 Disney+
  adapter tests); lead read the diff, `npm run check` green (277 Vitest, 299 adapter).
- Independent review (advisor, 2026-12-14): no blocker. Fixed by the lead, tests written
  with the fix: Disney+ ad check fails closed without its idle badge or with unreadable
  flags (all badges read); Crunchyroll state matched by `type: "SKIP_EVENT"`, subtype
  case-free; end card trusts only `streamController.value.variant`; label fallback from
  the button's text; roots re-observed on each sync; a stored-current-fiber test; notes.
- `npm run verify` (2026-12-14): green, all 99 hidden app tests.
- Live check (2026-12-14, maintainer's accounts, release build, German UI): seen by the
  maintainer, all switches on: Crunchyroll skipped opening and credits, Disney+ skipped
  intro/recap and started the next episode from the end card. The observer logged no
  presses (Disney+ replaces `console.debug`); after the fix it confirmed Disney+'s idle
  badge with boolean `isAdType`/`isSlateAd` (so its ad check answers "none"). Not seen:
  "still watching" on Disney+, an ad, a third UI language.
- Measurement (2026-12-14, maintainer's yes): live A/B as in sk-01, an episode playing,
  60 s per phase, medians of the tree. Disney+ off/on: 1.23 / 1.22 % CPU, 968 / 1004 MB.
  Crunchyroll on/off (reversed): 1.04 / 0.98 % CPU, 1037 / 1071 MB. RAM grows in the
  second phase either way (the players' buffers); CPU within noise.

## Resume here
Started 2026-12-13 on `feat/skip` after sk-01 (`1528ee0`) and the Shorts fix
(`58913b8`). Built, reviewed, fixed; verify, live check and measurement done;
nothing committed. Next: the commit proposal.
