---
type: note
tags: [ideas, backlog]
status: active
created: 2026-11-28
updated: 2026-11-28
source: conversation
---

# Feature ideas

Rough ideas the maintainer liked, not yet planned or decided. Each one goes through a
visual plan before it is built ([[planning]]); once planned, it moves to its plan map
and leaves this list. Checked against [[core-principles]] only roughly.

| # | Idea | Maintainer's take | Notes |
|---|---|---|---|
| 1 | **Geometry per service:** each tile remembers size, place and opacity (Shorts and TikTok upright, Netflix wide) | wanted | Built: [[geometry-per-service]], [[plan-per-service]] |
| 2 | **Hidden in screen shares:** `SetWindowDisplayAffinity(WDA_EXCLUDEFROMCAPTURE)` keeps the overlay out of Teams, Zoom and screenshots | setting, off by default | Own window only, does not touch DRM |
| 3 | **Step aside for full-screen apps:** pause and hide while a game, presentation or full-screen app runs (`SHQueryUserNotificationState`), back afterwards | setting only | |
| 4 | **See through:** while a hotkey is held or the cursor is over the overlay, it turns nearly transparent | setting | Complements click-through |
| 5 | **More hotkeys:** volume, seek ±10 s, playback speed, generic over the `<video>` element | wanted, with item 8 as one hotkey package | Hotkeys cannot be unassigned today (`hotkeys::usable` requires all nine); the package should allow an empty slot. Check whether keyboard media keys already reach WebView2 |
| 6 | **Pause on lock:** pause when Windows locks (Win+L), optionally play on return | wanted | |
| 7 | **Paste a link:** Ctrl+V on the tiles opens a YouTube, Twitch or Netflix link in the matching service | wanted | |
| 8 | **Corner hotkey:** move the overlay to the next corner or monitor | setting, with item 5 | Keyboard form of snapping |
| 9 | **Start with Windows:** switch, no admin (`HKCU\…\Run`), off by default | option | The last service already reopens on every start (`last_service`); a switch for that could join this item |

Not now: more services. New tiles only for services the maintainer subscribes to or
that users ask for.
