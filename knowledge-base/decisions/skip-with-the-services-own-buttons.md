---
type: decision
area: services
tags: [netflix, prime, disney, crunchyroll, page-script, hotkeys, settings]
status: active
created: 2026-11-29
updated: 2026-12-05
source: visual plan "Intro überspringen", rounds 0–3 (`.claude/plans/auto-skip.md`); advisor plan check
---

# floawty presses the services' own skip buttons for intros, recaps and credits

**Partly superseded by [[skip-series-without-a-no-ad-signal]]** (2026-12-05): the
series buttons need "no ad marker visible" instead of a positive "no ad" signal.

## Context
In a small overlay, and in click-through not at all, the services' "Skip intro",
"Skip recap" and "Next episode" buttons are hard to hit, so series stop at every
episode. None of Netflix, Prime Video, Disney+ or Crunchyroll skips automatically on
the web (checked 2026-11-29); browser extensions do, and many of them skip ads too.

## Decision
- Two ways, both pressing only the button the service shows: automatically as soon as
  it appears, and by a hotkey that presses the visible one.
- Four switches in a "Series" settings section, all off by default: skip intros, skip
  recaps, go to the next episode during the credits (Netflix/Prime/Disney+ "Next
  episode", Crunchyroll "Skip credits"), and answer "Are you still watching?". The
  last one was the maintainer's explicit choice as its own opt-in switch.
- Hotkey `skip`, default Ctrl+Alt+Shift+S, works with every switch off and presses any
  visible one of the four buttons, "Still watching?" included, and during an ad the
  ad's own skip control ([[skip-ads-with-the-services-own-button]]); without one it
  does nothing. Never a jump by time (that would be sponsor skipping, out of scope).
- The automatic press happens at once and also while the mouse is over floawty; no
  hint is shown, the jump in the video is the feedback. No bar button.
- Nothing is pressed, automatically or by hotkey, while floawty is hidden, its
  settings are open or the service rests out of sight (`active` false). Skipping
  works in the floaty view and in window mode alike.
- Each button element is pressed once; a button that stays after the click is not
  pressed again.
- Netflix, Prime Video, Disney+ and Crunchyroll first; RTL+ and Apple TV+ after their
  own maintainer test.
- Buttons are found by attributes, not by their text, where the service has them, so
  the service's language does not matter.
- **The four series buttons never during an ad, failing closed:** every adapter
  supplies an ad check; on a service with ad plans a series press needs a positive
  "no ad break" signal, so a missing or broken ad marker means nothing is pressed.
  Selectors match only the four controls. An ad's own skip control is a separate case
  with its own switch ([[skip-ads-with-the-services-own-button]]).
- A broken skip selector cannot be told apart from an episode without an intro: it
  presses nothing and the episode plays on, without a hint dot.
- Stored as four flat top-level keys `skipIntro`, `skipRecap`, `skipCredits`,
  `skipStillWatching` (an older floawty keeps them, a fifth is another key), plus a
  hotkey slot `skip`; all exported and imported, no version bump.

## Alternatives
- Automatic only, or hotkey only – the maintainer wanted both (round 0).
- Automatic for intro and recap only, credits left to the service's countdown –
  rejected in round 0.
- One switch for all buttons – rejected for separate switches (round 1).
- A bar button like the auto mode – the bar stays as narrow as today.
- Holding while the mouse is over floawty – the mouse often rests there by chance.
- A short "Intro skipped" hint over the video – covers the picture.
- Skipping by a fixed time when no button shows – sponsor skipping.
- A nested `skip` object – an older floawty would drop a later fifth member, and an
  import would replace it as a whole (advisor).

## Consequences
- AGENTS.md rule 9 names skipping intros, recaps and credits through the services'
  own buttons as in scope; ads follow [[skip-ads-with-the-services-own-button]].
- The page bridge input gains the switches and a one-shot hotkey request, read per
  call and never stored on either side.
- The page script watches the page only while a switch is on, `active` is true and a
  player page is open; with all switches off the hotkey looks once.
- Netflix's page script joins the bridge; Prime Video and Disney+ get their first page
  scripts. Every service needs a live check with the maintainer's account; resources
  are measured on the changed page scripts.
- Implemented by [[plan-skip]].
