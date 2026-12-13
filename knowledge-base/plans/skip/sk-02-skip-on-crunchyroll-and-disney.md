---
type: plan
tags: [package]
status: planned
created: 2026-11-29
updated: 2026-12-05
source: visual plan "Intro überspringen", rounds 0–1
---

# sk-02 – Skip on Crunchyroll and Disney+

Plan: [[plan-skip]]

## Outcome
The four switches and the hotkey work on Crunchyroll and Disney+ through the skip
module from [[sk-01-skip-on-netflix]].

## Scope
- Owns: `src/services/crunchyroll/page.ts`, `selectors.ts`; `src/services/disney/page.ts`,
  `selectors.ts` (new, Disney+'s first page script); their adapter tests; `tech/tech-skip.md`
  (table of services), CHANGELOG.
- Non-goals: video only for Disney+; changes to the skip module beyond a real second use.
- Read first: [[skip-with-the-services-own-buttons]], `tech/tech-skip.md`, [[tech-video-only]] (Crunchyroll).

## Acceptance criteria
- [ ] Crunchyroll: "Skip intro" and "Skip credits" are pressed per switch; video only still works.
- [ ] Disney+: intro, recap, next episode and still watching per switch.
- [ ] Ad break, or no positive "no ad" signal: nothing is pressed (both have ad plans).
- [ ] A broken selector presses nothing; the episode plays on.
- [ ] Works with each service in German and English.

## Tests first
- Adapter tests on built pages per service: each switch on and off, an ad state with a
  skip-like button never pressed, no buttons.

## Checks
- `npm run check`; red adapter tests first; `npm run verify`.
- Live checks on Crunchyroll and Disney+ with the maintainer's accounts (asks first).
- Measure both scenarios against the predecessor build (after the maintainer's yes).
- Independent review (advisor).

## Resume here
Not started; needs sk-01 done. Live probe done ([[skip-controls-probe]]). Next action:
choose how to tell the kinds apart by label per UI language.
