---
type: decision
area: dist
tags: [readme, pictures, brand]
status: active
created: 2026-11-28
updated: 2026-11-28
source: visual plan "README mit animierten Bildern", round 1, and the maintainer's answers, 2026-11-28
---

# The README's animated pictures are drawn by hand and show only real behaviour

## Context
The README was text only and showed nothing of the app. The maintainer wanted
animated SVGs like agent-crew's, whose pictures are drawn by the mod itself in a test.
floawty's UI is HTML in WebView2, and a real video can't be shown.

## Decision
- Five hand-drawn SVGs in `assets/readme/`: `hero.svg` (overlay over an editor:
  opacity slider, snapping, click-through), `see-through.svg`, `snap.svg`,
  `auto-mode.svg` and `tiles.svg`.
- CSS animations only, no script and no external resource; light and dark via
  `prefers-color-scheme`, still frames under `prefers-reduced-motion`; loops of 10 to
  12 s, no flashing; little English text.
- The overlay shows floawty's jellyfish instead of a video. The auto-mode picture
  pokes fun at the "distraction video" cliché with the jellyfish in an endless lane
  game: own art, not a copy of any game.
- Scenes show only what the app does, with its real controls and texts: the opacity
  slider in the bar, the click-through dot and hint with `Ctrl+Alt+Shift+D`, snapping
  flush to corners, the auto mode's pause and hold on hover.
- `tiles.svg` shows the redrawn service logos as on the home screen, in tile order,
  with the tile colours of `src/tile-colors.ts` ([[redrawn-service-logos]]).

## Alternatives
- A script that builds the pictures from `tokens.css` and the logos – more work, the
  scenes would still be hand-written.
- Screenshots from hidden app tests – exact, but still images with an empty video.

## Consequences
- The pictures can drift from the app: redraw the affected picture when the bar, the
  tiles, the click-through hint, the default hotkeys or the brand colours change.
  `tiles.svg` was composed from `src/assets/logos/*.svg`; a changed logo or a new
  tile service means composing it again.
- The service logos now appear on the project page too; `src/assets/logos/NOTICE.md`
  and the README's licence section name `assets/readme/tiles.svg`.
