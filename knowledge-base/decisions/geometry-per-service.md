---
type: decision
area: window
tags: [overlay, geometry, opacity, settings]
status: active
created: 2026-11-28
updated: 2026-11-28
source: visual plan "Geometrie pro Dienst", rounds 0–1 (`.claude/plans/geometrie-pro-dienst.md`)
---

# Services can remember size, place and opacity, off by default

## Context
Switching between services means resizing the overlay each time: Netflix big,
YouTube small in a corner. Upright Shorts and TikTok are already handled by turning
([[tech-window]]); the gap is between landscape services.

## Decision
- Three switches under "Keep services awake": remember **size**, **place** and
  **opacity** per service. All off is today's behaviour and the default.
- Floaty view only; window mode keeps one shared geometry.
- Size without place grows from the snapped corner, like turning; place without size
  takes the service's place with the current size, keeping the edge it was snapped
  to, on that place's monitor.
- A service seen for the first time takes the overlay as it is, then keeps its own
  values. Going back to the tiles leaves the overlay as it was.
- With the "separate" upright size, the upright size is per service as well; a Short
  in the YouTube tile counts as YouTube.
- The opacity hotkey changes only the open service while opacity is remembered.
- Own tiles count as services; deleting a tile forgets its values. Switching off
  keeps the values; "Reset all data" wipes them. An awake service gets its values
  back when switched to. The switch is instant, no animation.
- Per-service opacity is exported, size and place are not (monitor-specific,
  [[settings-export-without-logins]]). A place on a missing monitor is ignored
  (`geometry::restore`).
- Stored as new top-level keys, no version bump, so an older floawty keeps them
  (`Settings.extra`): flat switches `rememberSize`, `rememberPlace`,
  `rememberOpacity` (a fourth switch later is another top-level key) and the maps
  `serviceGeometry` (never exported) and `serviceOpacity` (exported; an import
  replaces it, and the open service shows its imported value at once). The maps are
  read strictly like every other key, so a broken file keeps its `.broken` copy and
  an import with a wrong value is refused (advisor, 2026-11-28).
- A new field inside a `serviceGeometry` entry would be lost by an older floawty, so
  it needs a version bump.

## Accepted limits
- An older floawty keeps the maps but never prunes them; as own-tile ids are given
  out again, a downgrade and upgrade can hand a new own tile an old tile's values.
- Capture follows the saved `lastService`, which is set at start before the service
  shows; a change on the tiles while that reopen fails lands in that service.
- A place on a monitor that is gone is ignored and then overwritten by the current
  place: undocked, opening Netflix once forgets its place on the external monitor.
- Not verified: moving between monitors with different scaling (size, then position)
  may resize the window once more; a manual check on such a setup is open.

## Alternatives
- One map `perService: {id: {floaty, floatyPortrait, opacity}}` – rejected: export and
  import would need a per-entry merge, and a new attribute would be lost by an older
  floawty.
- Lenient reading of the new keys – rejected: no `.broken` copy, and an import could
  silently empty the user's map.
- Size per service only, place stays in the user's corner – kept as a combination
  of the switches instead of the only mode.
- Two sizes toggled by a hotkey, independent of the service – rejected: one key
  press per switch and yet another hotkey.
- One switch for everything, or one choice list – rejected: no opacity alone, or no
  size without place.

## Consequences
- Turning, opening and waking a service read the per-service values; settings panel,
  i18n, export allow-list and reset change with it.
- Origin: [[ideas]] item 1.
