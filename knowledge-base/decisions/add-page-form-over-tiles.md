---
type: decision
area: ui
tags: [tiles, own-pages, form]
status: active
created: 2026-11-28
updated: 2026-11-28
source: conversation, the maintainer's choice, 2026-11-28
---

# The add-page form is a centred card over the dimmed tiles

## Context
The form for adding or renaming an own page sat under the tiles in the page flow.
Opening it took height from the tile area, so the rows shrank and the logos nearly
vanished. The maintainer wanted the form to lie over the tiles instead.

## Decision
- The form opens like the first-start notice ([[first-start-notice-over-tiles]]): a
  card in the middle on the shared `.card-ground`, which dims the page; the tile area is
  inert until Save or Cancel and keeps its size.
- The card is a modal dialog named "Add page" or "Rename"; the name field takes the
  focus. On close the focus goes back to the tile it was for, or to "+".
- In windows too flat for the card it scrolls inside itself, and an error scrolls into
  view.
- Escape and a click on the dimmed ground beside the card close it like Cancel
  (maintainer, 2026-11-28); so that ground is no drag region for the window.

## Alternatives
- At the bottom over the last row, tiles not dimmed and still clickable – not chosen.

## Consequences
- `tests/tiles.spec.ts` checks that the tiles keep their size, that the tile area is
  inert while the card is open, that Escape and the ground close it, and where the focus
  goes after Save, Cancel and Rename.
