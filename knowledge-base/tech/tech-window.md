---
type: tech
area: window
tags: [overlay, settings, hotkeys, logging]
status: active
created: 2026-11-17
updated: 2026-12-05
source: mvp-02 implementation, mvp-05
---

# Main window (floaty view and window mode), settings, hotkeys, log

The Rust shell in `src-tauri/src/` owns the window. Pure logic is unit-tested; the
wiring talks to Tauri and Win32.

## Invariants

- Geometry always means the **visible client area** in physical pixels; Windows adds
  invisible resize borders around a frameless window, so positions are corrected by
  `inner_position - outer_position` before `set_position`.
- Opacity is applied **after** `show()`: showing resets the layered style. Same after
  every window-flag change (click-through, always on top), which rewrites the extended style.
- A broken settings file is copied to `settings.json.broken` before defaults are used
  (AGENTS.md rule 5: settings are never disposable).
- Forward compatibility: an unknown top-level key survives a save (`Settings.extra`).
  A new key inside `hotkeys` or `shorts`, or a new value of an enum (language, theme,
  portraitSize, keepAwake) or inside a `serviceGeometry` entry, would be lost or read as the default by an older floawty,
  so such a change bumps `version`; an older floawty then copies the file to
  `settings.json.newer` and saves only the keys it knows.
- A hotkey another app holds is logged, never fatal; changing one keeps the old one
  if the new one is taken ([[tech-bar-and-settings]]).
- The main window is created in `setup` (`create: false` in `tauri.conf.json`), after
  a requested reset has wiped the profile.
- **Floaty view** = frameless, always on top unless switched off (`alwaysOnTop`; click-through
  keeps it on top while on, `mode::stays_on_top`), stored opacity, click-through allowed,
  snapping, any landscape shape with magnets at 16:9 and 12:5. **Window mode** = title bar, not on top, fully opaque,
  click-through off and ignored, no snapping. Each mode keeps its own geometry
  ([[mvp-scope-and-controls]]).
- **Turning:** while the service page reports a Short ([[tech-shorts]]) the floaty
  view turns 9:16 (`overlay::set_aspect`, runtime only, starts landscape); window mode
  never turns but turns on entering the floaty view. `geometry::turn` keeps a snapped
  edge per axis, else the centre, pulls inside the work area, keeps the 240 px
  minimum width and shrinks to fit. Turning back restores the exact pre-turn
  landscape size unless the user resized the upright view; a move only shifts it.
  The smallest overlay (240 × 135) turns to 240 × 427.
  Size: `rotated` turns any landscape shape into a true 9:16 that keeps its long side
  (back: the swapped sides), `separate` uses `floaty` / `floatyPortrait`
  (`mode::floaty_size`). While portrait, `floaty` stores the landscape equivalent so a
  restart opens landscape in place (`mode::remember_turned`).
- **Per service** ([[geometry-per-service]], `per_service.rs`, `overlay/recall.rs`): with
  `rememberSize`, `rememberPlace` or `rememberOpacity` on (all off by default), every
  `Overlay::update` copies `floaty` / `floatyPortrait` and `opacity` of the open service
  (`lastService`) into `serviceGeometry` / `serviceOpacity`, after pruning own tiles
  that are gone (their ids are given out again). When a page takes over (`reveal`, also
  for a woken service), one main-thread task sets `lastService` and brings the
  service's record back in the same update (size alone: `geometry::turn` from the
  current rect on its monitor; place alone: `geometry::turn` of the saved rect to the
  current size on the saved rect's monitor, so a snapped edge stays; a place on a
  missing monitor counts as none; with size, also a missing upright size). Only a
  changed `floaty` moves the floaty view, placed as recalled and never pulled inside
  (a moved overlay may hang over the edge); then `settled` and the turn are reset.
  Opacity applies only when it changed. A first visit has no record and keeps the
  overlay as it is. A task that finds another service shown (`service::shown_id`),
  before or after its update, leaves `lastService` to that one or clears it. The tiles and window mode never move for
  a service. Capture follows the saved `lastService`, so a change on the tiles during
  a failed reopen lands in that service.
- **Show/hide** (Ctrl+Alt+Shift+O, `mode::show_hide_step`): a floaty view that is not on
  top and not the foreground window (nor a dialog it owns) comes to the front instead of
  hiding, restored first if minimized (`unminimize`, `set_focus`);
  otherwise it hides (pausing the video) or shows. Switching always on top off takes
  effect when another window is activated (`HWND_NOTOPMOST`); a covered floawty stays
  in the taskbar and Alt+Tab ([[always-on-top-switch]]).
- **Page fullscreen** ([[page-fullscreen-stays-in-window]], `fullscreen.rs`): Tauri hangs a
  `ContainsFullScreenElementChanged` handler on every webview that always fills the screen.
  `service::open` registers floawty's own on the service webview (`webview2-com`) and
  removes the 64 tokens below its own, among them Tauri's (it keeps its token; WebView2
  counts tokens up across webviews). With `fullscreenInWindow` on (default) the window
  never changes and WebView2 lays the element over the service webview, in both modes;
  off, floawty sets the window fullscreen itself, as a main-thread task that reads the
  current wish (never inside WebView2's callback). Switching or closing the service
  while a page is fullscreen puts the window right. Should Tauri's handler survive, a
  `Resized` into fullscreen the switch does not want is undone at once and logged
  ("window went fullscreen against the switch"). A fullscreen window is never settled
  or saved; the mode switch and turning for a Short do nothing meanwhile.
- Logs stay local ([[core-principles]] #4).

## Structure

| File | Role | Tests |
|---|---|---|
| `geometry.rs` | first placement (floaty: flush bottom right, 480 × 270; window: centred 1280 × 720 or smaller to fit with 16 px room; scaled), per-axis snapping flush within 32 px ([[overlay-snaps-flush]]), landscape shape free with magnets at 16:9 and 12:5 within 4 % (`fit_landscape`, never below the minimum height), 9:16 while a Short plays (`fit_resized`); a height-only drag keeps its height, anything else the width ([[overlay-shape-free-with-zoom]]), restore on the monitor with the largest overlap | unit |
| `settings.rs` | `Settings` v1 (opacity, geometry, hotkeys, tiles, language, animations, Shorts, update check, graphics acceleration, video only, zoom, always on top, page fullscreen in the window, five skip switches ([[tech-skip]])), tolerant `parse` (unknown language → system), Shorts pause 0–10 s | unit |
| `opacity.rs` | opacity clamp 10–100 %, 10 % steps | unit |
| `persistence.rs` | `%APPDATA%\floawty\settings.json`, atomic write (temp + rename), keeps broken (`.broken`, also one wrong type) and newer (`.newer`) files; unknown keys survive a save (`Settings.extra`) | unit (temp dir) |
| `mode.rs` | `Mode` (floaty / window), switch and remember geometry per mode | unit |
| `per_service.rs`, `overlay/recall.rs` | size, place and opacity per service: capture, recall, prune, the open service's opacity after an import | unit, `per-service.spec.ts` |
| `overlay.rs` | place and show in the saved mode, mode style (decorations, on top), layered-window opacity, click-through, hide/show, settle 250 ms after the last move/resize, not before the mouse button is up (floaty: aspect, back onto the work area, snap; both: save) | Win32 check scripts |
| `overlay/state.rs` | `Overlay`, what the main window knows besides its geometry (settings, click-through, open settings, aspect and turn, page problems, the opening service, the found update) and the `OverlayState` both pages get | via the app tests |
| `hotkeys.rs` | registers the hotkeys from the settings (default Ctrl+Alt+Shift + O / D / ↑ / ↓ / F / Space / V / Z / T / S; `skip` moves to a free key on a clash, `free_skip`), changes one at once, pauses all while recording | unit, check scripts |
| `logbook.rs` | `%APPDATA%\floawty\logs\floawty.log`, UTC timestamps | unit |
| `bar.rs`, `hover.rs`, `reset.rs` | the bar over the service, hover, reset all data | [[tech-bar-and-settings]] |

Settings file (v1):

```json
{
  "version": 1,
  "opacity": 0.8,
  "mode": "floaty",
  "floaty": { "x": 16, "y": 16, "width": 624, "height": 351 },
  "window": { "x": 208, "y": 181, "width": 984, "height": 561 },
  "hotkeys": {
    "toggleVisible": "Ctrl+Alt+Shift+O",
    "clickThrough": "Ctrl+Alt+Shift+D",
    "opacityUp": "Ctrl+Alt+Shift+Up",
    "opacityDown": "Ctrl+Alt+Shift+Down",
    "windowMode": "Ctrl+Alt+Shift+F",
    "playPause": "Ctrl+Alt+Shift+Space",
    "videoOnly": "Ctrl+Alt+Shift+V",
    "zoom": "Ctrl+Alt+Shift+Z",
    "alwaysOnTop": "Ctrl+Alt+Shift+T",
    "skip": "Ctrl+Alt+Shift+S"
  },
  "noticeAccepted": true,
  "introSeenVersion": "0.1.0",
  "customTiles": [],
  "lastService": null,
  "language": "system",
  "theme": "system",
  "animations": true,
  "floatyPortrait": null,
  "shorts": { "auto": false, "pauseSeconds": 1, "holdOnHover": true, "portraitSize": "rotated" },
  "updateCheck": false,
  "videoOnly": false,
  "zoom": false,
  "graphicsAcceleration": true,
  "alwaysOnTop": true,
  "fullscreenInWindow": true,
  "rememberSize": false,
  "rememberPlace": false,
  "rememberOpacity": false,
  "skipIntro": false,
  "skipRecap": false,
  "skipCredits": false,
  "skipStillWatching": false,
  "skipAds": false,
  "serviceGeometry": { "netflix": { "floaty": { "x": 0, "y": 0, "width": 1280, "height": 720 }, "floatyPortrait": null } },
  "serviceOpacity": { "netflix": 0.9 }
}
```

The two maps are read strictly like every other key: a wrong type keeps the file as
`.broken` and starts with defaults. `serviceOpacity` values are clamped on reading.

Commands for the UI: `overlay_state`, `set_opacity`, `toggle_mode`, `toggle_always_on_top`, `webview_version`,
plus the bar and settings commands ([[tech-bar-and-settings]]); event `overlay-state`
on every change.

## Working on X → read Y

- New setting → `settings.rs` (default + parse test), then this note's example.
- Window behaviour → `geometry.rs` tests first, then `overlay.rs`.
- Changing the stored format → bump `CURRENT_VERSION` and add a migration test.
