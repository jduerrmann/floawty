---
type: decision
area: ui
tags: [brand, motion, first-start, settings]
status: active
created: 2026-11-28
updated: 2026-11-28
source: visual plan "Animiertes Intro mit der Qualle", rounds 1–2, approved 2026-11-28
---

# A short jellyfish intro greets the first start and every new version

Amends [[jellyfish-brand]] ("the start screen and the notice stay free of it"): the
start screen stays free; the intro covers it only for its two seconds.

## Context
At first start floawty opened on the grey WebView2 notice over dimmed tiles; the
jellyfish was known only from the icon and the README. The maintainer wanted floawty
to greet with its brand.

## Decision
- Due on the first start and on the first start of every other version number
  (release candidates and downgrades included). floawty stores the version it greeted
  as `introSeenVersion` in settings.json (a string; file version stays 1), at start,
  not at the intro's end: a page that never reports back must not hold the last
  service on every start. Quitting within the two seconds skips that version's intro.
- About 2 s over the whole window: the brand gradient (#6467f1 → #7d3ced → #dc2978),
  the white jellyfish swims up, the lettering below; after an update "Version x.y.z"
  under it. No sound. A timer ends it, not the animation, because a hidden window may
  never finish one.
- First start: intro, then the notice. After an update: intro, then the last service
  reopens.
- A click, a key or a click in the bar's settings ends it; "Click to skip" stands
  small at the bottom, English and German. Dragging the window still works.
- Animations off or reduced motion in Windows: a still frame for 1 s, then a cut.
- Not exported; "Reset all data" shows it again; who comes from 0.1.0-rc.1 sees it once.

## Alternatives
- Only the first start – the brand is seen once; an update passes unnoticed.
- Every start – each start two seconds longer.
- The jellyfish behind the notice card or only in its head – less stage for the brand.
- No intro when a service reopens – who always quits inside a service never sees it.
- Remember the version at the intro's end – a broken page would delay the last service
  on every start.
- App icon on the app background, or the jellyfish across the tiles – chosen against.

## Consequences
- Every start compares the stored version once; after an update the last service opens
  about two seconds later unless the user skips.
- Using the portable and the installed build of different versions in turn shows the
  intro on every switch: both use the same data folder.
- App tests start with the current version marked seen (`tests/intro-seen.ts`); only
  the intro's own tests leave it due.
- The intro's element leaves the page when it ends; idle RAM after it is measured
  against a start without it ([[animations-switch]] showed motion can keep memory).
