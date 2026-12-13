---
type: decision
area: services
tags: [netflix, disney, prime, ads, page-script]
status: active
created: 2026-12-05
updated: 2026-12-05
source: conversation; sk-01 format check (advisor); Netflix player script
---

# Series buttons are pressed while no ad marker of the service is present

Amends [[skip-with-the-services-own-buttons]] (the ad gate "failing closed").
Maintainer's choice: 2026-12-05 ("Automatisch ohne Hinweis").

## Context
The series buttons were to be pressed only on a positive "no ad break" signal. Netflix
gives none: its ad badge `[data-uia="ads-info-container"]` is not rendered for ad
breaks marked "NO_INDICATION", and "Skip intro" depends only on the content position,
not on the ad state (player script, 2026-12-05, [[skip-controls-probe]]). Disney+ and
Prime Video were probed only on ad-free plans. Requiring a positive signal would leave
the automatic switches without effect on these services.

## Decision
- An adapter's ad check answers "ad", "no ad marker" or "unknown". Series buttons are
  pressed, automatically or by hotkey, only on "no ad marker": none of the service's
  known ad markers is in the page, visible or not (a badge may hide with the player's
  controls), and the page answered the check without error.
- "Unknown" (a check that throws or cannot run) still presses nothing.
- Each adapter lists its known ad markers; Netflix: `ads-info-container`. A marker seen
  later (a GitHub issue, a plan with ads) is added to the adapter.
- An ad's own skip control stays governed by [[skip-ads-with-the-services-own-button]]
  and needs "ad".

## Alternatives
- Hotkey only on services without a positive signal – the switches would do nothing
  on Netflix; rejected by the maintainer.
- Keep "fails closed" literally – same effect.

## Consequences
- Accepted gap: during an ad break the service does not mark, a series button the
  service shows may be pressed. On an ad-free plan nothing changes.
- tech-skip and the adapters name their ad markers; sk-01 tests the gate with a marker
  shown, absent and a throwing check.
