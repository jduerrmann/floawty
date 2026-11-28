---
type: decision
area: ui
tags: [tiles, hover, motion, contrast]
status: active
created: 2026-11-28
updated: 2026-11-28
source: visual plan "Kachel-Licht folgt der Maus", round 1, 2026-11-28
---

# The tile light follows the pointer onto the name

Amends [[tiles-tilt-with-light]] and, while a tile is hovered, the AA rule of
[[glass-design-follows-windows-theme]].

## Context
The light only reached 26 % of the tile's height, so it shone above the pointer, not
under it. The reason: the shade under the name is the lightest one that keeps white
text at AA (4.5 : 1), so any light on it breaks AA.

## Decision
- The light sits under the pointer everywhere, the name included, at the same
  strength: 36 % white over 50 × 42 % of the face (was 28 % over 45 × 32 %).
- While hovered the name may fall below AA, down to about 2.6 : 1 in light and
  3.3 : 1 in dark. A service tile is still named by its logo; own pages share one
  symbol, so there the hovered name is the only label, accepted knowingly.
- At rest, under keyboard focus, with reduced motion and with animations off the light
  stands at the top (50 %, 10 %), clear of the name, which keeps AA.
- With it: the light glides after the pointer (registered `--light-x/-y`), the face
  settles back in 380 ms (`--ease-back`) while it tilts in 150 ms, a press sinks the face
  back by 3 % of its perspective, and the logo's shadow falls away from the light.

## Alternatives
- Light fades out before the name – the rim alone follows at the bottom.
- Lower part darkens while hovered, light dimmed over the name – keeps AA, light
  weaker there.
- The rest of the tile dims, the spot under the pointer stays bright – keeps AA,
  less glassy.
- Full light, name on a dark pill while hovered – keeps AA, adds a new shape.
- A dark text shadow – raises the contrast only to about 2.7–3.0, not AA.

## Consequences
- `tests/adapters/tile-hover.spec.ts` checks that the light peaks under the pointer
  and that focus and switched-off animations leave the name untouched; it no longer
  checks the name under the moving light.
- No new RAM measurement: the maintainer waived it for this change.
