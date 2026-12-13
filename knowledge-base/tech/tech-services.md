---
type: tech
area: services
tags: [tiles, services, webview, navigation, privacy]
status: active
created: 2026-11-17
updated: 2026-12-05
source: mvp-04 implementation, mvp-05
---

# Services and tiles

The home page in floawty's own webview shows one tile per service, the user's own
pages and "+". A tile opens the service in a second webview that lies over the home
page inside the main window.

## Invariants

- At most one service webview is **shown** (`service::current`: `SHOWN` holds its number,
  label `service-<n>`); opening another closes the shown one first.
- **Keeping awake** ([[services-stay-awake-on-request]]): with `keepAwake` `last` or
  `three`, `close` hides the shown service instead (`service/keep.rs`: page script told
  to rest, media paused, fullscreen left, sign-in window closed, then WebView2's own
  `SetIsVisible(false)` and `SetIsMuted(true)` through `webview2-com` and `windows-core`,
  and `hide()`). `open` first asks `keep::wake`: an awake webview of exactly the same
  `OpenService` shows again through the opening state (`reveal` ends it at once);
  `awake.rs` decides which ones close (pure: `room`, `on_open`, `beyond_room`,
  `removed`). Callbacks of a webview that is not shown do nothing: no reveal, page
  wake, zoom, pop-ups, and no browser (host logged: "kept a hidden service from
  leaving"). `set_keep_awake` (async command) and removed own tiles (`set_custom_tiles`
  spawns `forget_tiles`) close what has no room; both hold `SWITCHING`. Over CDP a
  hidden page still reports `visibilityState` "visible". A resting page pauses anything
  that starts playing (capture `play` listener, re-applied after loads out of sight).
  Only `fullscreen.rs`'s handler is not gated: leaving ends a page fullscreen and a
  hidden page cannot start one without a user gesture.
- **Opening** ([[service-shows-when-page-starts]]): `service::open` claims
  `Overlay::start_opening` (a second open while one is opening does nothing), emits
  `OverlayState.opening` (the service id), and adds the webview at full size just left
  of the window (`service::place`; at size 0 WebView2 shows no page popups) with
  `background_color` = `theme::ground` (`--ground-1` of the effective theme, checked
  against `tokens.css`; white again after the first `Finished`), so the tiles stay in
  sight. `open` and `close` hold `SWITCHING` (worker threads only). The first `on_page_load` event (`Started` = ContentLoading, or
  `Finished`, also after a failure) ends the opening: `lastService` is saved only
  then and `service::fit` fills the place. `close` ends an opening too. The home page
  marks the tile (`src/opening.ts` decides, `showOpening` in `tiles.ts` draws: a ring,
  `aria-busy`, a hidden description) from the click until the shell reports the end;
  other tiles step back and clicks count for nothing meanwhile. The bar stays as on the
  tiles while opening (`watch_applies`, `visibleService` in `bar.ts`), and its back
  button cancels the opening.
- Service webviews share floawty's WebView2 profile ([[shared-webview2-profile-in-mvp]])
  and need the **same browser arguments** as the main window, or WebView2 refuses the
  shared environment: main window, bar and service all take `service::browser_args`
  (from the setting `graphicsAcceleration`, `--disable-gpu` when off); `tauri.conf.json`
  sets none.
- **Service pages get no IPC:** the capability `main` lists only floawty's own
  webviews `main` and `bar` and no remote origin; `__TAURI_INTERNALS__` exists in service pages, but every
  command is refused ("not allowed by ACL", checked for all commands). Adapter page
  scripts are asked by floawty instead ([[tech-shorts]]).
- **Pop-ups:** every pop-up is denied, except a sign-in pop-up: https, its host exactly
  in the manifest's `signInHosts` (stored in `OpenService.signInHosts`, `serde(default)`),
  no sign-in window open (its label) or being built (`BUILDING`, set around `build()`, whose
  message pump can deliver a second request, a hide or a close), floawty visible and in
  the foreground (`overlay::in_front`), checked again after building. It opens as the window `sign-in`
  (`sign_in_window.rs`; decisions in pure `sign_in.rs`): the opener's WebView2
  environment (shared profile, `window.opener` intact; it brings the browser arguments),
  owned by the main window (not topmost), 480 × 640 logical at the start (resizable),
  centred over floawty inside its monitor's work area (position before size, so a move
  across monitor scales does not rescale it), titled "floawty – <host>" after each
  loaded page. Its
  navigation stays on `signInHosts` ∪ `allowedDomains` and `about:`/`blob:`/`data:`;
  anything else is cancelled (never the browser), host logged. No page or zoom script,
  no pop-ups of its own, no capability (IPC refused as in service pages). Closed with
  the service (`close_webview` first waits up to 2 s for a build: closing the service
  meanwhile deadlocks WebView2's setup), on hide, and when its page calls `window.close()`: wry then destroys only
  the webview's container, so a thread polls `IsWindow` on it (300 ms) and destroys the
  window ([[sign-in-window-for-popups]]). TikTok lists `accounts.google.com`,
  `appleid.apple.com`, `www.facebook.com` (live 2026-11-21: each flow stayed on its host).
- **floawty's own pages never load in a frame:** the CSP contains
  `frame-ancestors 'none'`, because app commands from floawty's origin skip the ACL
  (no app manifest). The CSP has no `connect-src` for `ipc.localhost`, so floawty's
  UI uses Tauri's postMessage IPC; keep it so ([[floawty-ui-never-framed]]).
- Top-level navigation stays on the service's `allowedDomains` and their subdomains;
  `about:`, `blob:` and `data:` stay; http(s)/mailto elsewhere open in the default
  browser, other schemes (e.g. `file:`) are dropped. Only the host is logged.
- With a service inside, the main window is no longer a `WebviewWindow`: window code
  uses `get_window("main")` (`overlay::main_window`).
- The last service is reopened **after** setup (async task): adding the webview
  during setup crashes WebView2.
- Service tiles show the services' redrawn logos ([[redrawn-service-logos]]): plain
  SVG shapes in white glass, each with a tight `viewBox` so wide and tall logos fill the
  tile's symbol box; trademarks of their owners, outside the GPL (`NOTICE.md`). Own
  pages keep the globe and "+" the plus from `symbols/`. A manifest's `symbol` is a
  path under `src/assets/`: `logos/<file>.svg` or `symbols/<file>.svg`.
- Tiles are colour glass ([[glass-design-follows-windows-theme]]): `brandColor` tints the
  tile, the name sits on `labelShade(brandColor)`, the lightest shade of it that keeps
  white text at WCAG AA (Vitest for every manifest). Light and dark follow the theme
  choice ([[tech-bar-and-settings]]).
- At 480 × 270 eleven tiles fit in four columns without scrolling: rows take the
  height left (`.tiles-area` is a size container), at most 16:9, at least 52 px; below
  that the tile area scrolls (small windows). Symbol and name size
  follow the tile's width and height (size container), so the name stays below the
  shade's 60 % stop in any overlay shape.
- Hover ([[tiles-tilt-with-light]]): the button stays still and only `.tile-face`
  tilts (7°), pushed back by `tiltOf` so no corner leaves the tile's box. The pointer's
  place reaches CSS as custom properties on the `<li>`, so the ⋯ button turns with the
  face. Light, rim and glow fade by opacity; focus, reduced motion and switched-off
  animations ([[animations-switch]], [[tech-bar-and-settings]]) have no tilt.
  The light sits under the pointer, on the name too ([[tile-light-follows-onto-the-name]]);
  `--light-x/-y` are registered, so it glides. Without a pointer it rests at the top,
  clear of the name. The face tilts in `--ease` and settles back in `--ease-back`, the
  ⋯ button with it; a press adds `--press` to the push-back. `tiltStyle` also sets
  `--shadow-x/-y`, which casts the logo's shadow away from the light.
  The tile area's padding against an equal negative margin gives the glow room
  without moving the grid (`tests/adapters/tile-hover.spec.ts`, headless).
- First-start notice ([[first-start-notice-over-tiles]]) and the add-page form: a
  `.card-ground` dims the page above the tiles without taking room, so the tiles keep
  their size; `home.ts` makes the tile area inert while either card is open. The notice
  waits for OK and focuses it, again when the settings close; the form is a modal
  dialog that focuses the name, closes on Save, Cancel, Escape or a click on its ground
  (no drag region there) and gives the focus back to
  its tile or "+" ([[add-page-form-over-tiles]], `tests/tiles.spec.ts`). Narrow (< 360 px) or flat (< 200 px) windows put OK beside the text;
  the text scrolls only where it cannot fit (`tests/adapters/first-start-notice.spec.ts`, headless).
- Brand intro ([[brand-intro]]): at start `intro::start` compares `introSeenVersion`
  with the app version, stores the new one at once and holds the last service back;
  `tiles_state` says `introDue` while the page has not reported the end, so a reload
  replays it. `#intro` lies over everything (bar area too) and keeps the focus: a timer
  (2 s, 1 s still), a mousedown (the drag still starts) or any key (swallowed, its
  autorepeat too until keyup) ends it, opening the settings too, also when they are
  already open as a reloaded page starts; then the element leaves the page (at once
  when not due), a waiting notice gets the focus, and once the settings are closed the
  page calls `intro_finished`, which reopens the last service only the first time. The images are `src/assets/brand/intro-*.svg`, checked against
  the icon master in `src/app-icon.test.ts`.
- "+" is a mask in the text colour, so it follows a chosen theme.
- The release CSS targets Chrome 123 (`build.cssTarget`), so `light-dark()` stays
  native and a part can pin its colour scheme; WebView2 is evergreen.
- The bar webview lies above the service; opening a service raises it again
  ([[tech-bar-and-settings]]). While the settings are open the service is paused and
  hidden (`service::cover`).

## Structure

| File | Role | Tests |
|---|---|---|
| `src/services/<id>/manifest.ts` | id, name, start URL, allowed domains (incl. sign-in), `signInHosts` (TikTok), brand colour, symbol, `shortsAutoMode` (YouTube, YouTube Shorts, TikTok), `videoOnly` (YouTube, YouTube Shorts, TikTok, Twitch, Crunchyroll; [[tech-video-only]]), `startsShortsAuto` (the Shorts and TikTok tiles turn the auto mode on before opening) | Vitest, Playwright |
| `src/services/manifest.ts` | manifest validation (`signInHosts` bare hosts), `hostAllowed` | Vitest |
| `src/custom-tiles.ts` | own pages: name and URL rules, https added, duplicates, allowed domain = host without `www.` | Vitest |
| `src/opening.ts` | which tile shows the opening: the click at once, then the shell's `opening` | Vitest |
| `src/tiles.ts`, `src/home.ts` | tiles, opening mark, options menu (rename, remove; a popover in the top layer, placed by the ⋯ button and kept inside the window), add/rename form, first-start notice | Playwright |
| `src/intro.ts`, `src/intro-plan.ts`, `src/intro.css`, `src-tauri/src/intro.rs` | brand intro: due, kind (first, update), length, end and report | Vitest, unit, `tests/intro.spec.ts` |
| `src/tilt.ts` | `tiltOf` (tilt that stays in the box), `tiltStyle` (its custom properties) | Vitest, `tests/adapters/tile-hover.spec.ts` |
| `src/tile-colors.ts` | `labelShade`, `contrastWithWhite`, the own-page colour | Vitest |
| `src/tokens.css`, `src/style.css`, `src/tiles.css` | design values as `light-dark()` pairs, page and glass cards, tiles | Playwright (fit), screenshots |
| `src/assets/logos/*.svg`, `NOTICE.md` | the services' redrawn logos (trademarks, outside the GPL) | Vitest (every service has one, shapes only) |
| `src/assets/symbols/*.svg` | floawty's own symbols (globe, plus); Vite emits all SVGs as files (`assetsInlineLimit: 0`) so the CSP needs no `data:` | Vitest |
| `src-tauri/src/service.rs` | open (beside the window until the page starts)/close the service webview, navigation guard, pause on hide, play/pause, cover for the settings, focus | Playwright (`tests/opening.spec.ts` for the opening), check scripts |
| `src-tauri/src/navigation.rs` | stay or open in the browser | unit |
| `src-tauri/src/sign_in.rs`, `sign_in_window.rs` | sign-in pop-ups: open, navigation, title and place (pure); the owned window and its close watcher | unit, `tests/sign-in.spec.ts` |
| `src/services/_zoom/page.ts` | in every service: frozen `__floawtyZoom(on)` (a frozen no-op outside http(s)); scales the largest video to the view's width when on, the view is wider than 16:9 (× 1.01), the picture (letterboxed by `object-fit: contain`) fills ≥ 95 % of the height, the box is centred, the page applies no transform of its own and the scale is ≤ 1.5; window `resize`, captured `loadedmetadata`/`resize` and a ResizeObserver on the main video, no polling | `tests/adapters/zoom.spec.ts` |
| `src/services/netflix/page.ts` | on the bridge: no page scrollbar on `/watch/` (Navigation API follows page changes), skip buttons ([[tech-skip]]) | `tests/adapters/netflix.spec.ts`, `netflix-skip.spec.ts` |
| `src-tauri/src/commands.rs` | `tiles_state`, `accept_notice`, `intro_finished` (async), `set_custom_tiles`, `open_service` / `close_service` (async) | Playwright |

Settings gain `noticeAccepted`, `introSeenVersion`, `customTiles`, `lastService` (id, URL, allowed
domains, sign-in hosts) and the hotkey `playPause` (Ctrl+Alt+Shift+Space): it pauses every playing video and audio,
or else plays the video across the middle of the window (else the page's only video) –
`src-tauri/src/play_pause.js`, tested in `tests/adapters/play-pause.spec.ts`; feeds like
TikTok keep the previous item's video in the page.

Tests run the release build with `FLOAWTY_DATA_DIR` and `WEBVIEW2_USER_DATA_FOLDER`
set to fresh temporary folders (`tests/app.ts`), so they never touch the user's data,
and with `--mute-audio`, so they stay silent. `startFloawty` marks the tested version
greeted in that folder (`tests/intro-seen.ts`) unless a test passes `introDue`.

## Known gaps

- A custom tile `http://tauri.localhost/` shows floawty's home page top-level in the
  service webview, where app commands work; accepted. The sign-in window cannot show it
  (https on its hosts only, no pop-ups), so the app manifest stays unneeded
  ([[floawty-ui-never-framed]]).

- A tile id is also its page-script key (`page/<id>.js`): `youtube-shorts` has its own
  entry that imports the YouTube script. Per-service profiles must give it the
  `youtube` profile, or the sign-in splits.

- `window.open` pop-ups are denied except a service's listed sign-in pop-ups (see
  Invariants); a service without `signInHosts` whose sign-in needs a pop-up fails. A
  provider step through another host is cancelled and logged ("sign-in window stayed
  off: <host>"), then the host belongs in `signInHosts`. Live checks 2026-11-18: [[mvp-measurements]]. Sign-in domains outside
  the service: Google (YouTube), Amazon (Prime Video, RTL+ "Sign in with Amazon").
- Prime Video's password step shows the Windows passkey dialog: Amazon's own direct
  request, the same in Edge; left alone ([[passkey-prompts-left-to-the-service]]).
- Zoom: videos inside shadow roots or iframes get none (unverified which services);
  subtitles drawn into the video picture itself are cut with the bottom.
- `lastService` stores the allowed domains and sign-in hosts it was opened with: a
  restored service keeps them until it is opened from its tile again, so manifest
  changes reach it only then – a TikTok restored from before sf-04 denies its sign-in
  pop-ups until its tile is used once.
