# Changelog

User-facing changes, in plain language. Format based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versions follow
[Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.2.0] - 2026-12-21

- Settings → Series: floawty can press Netflix's own "Skip intro", "Skip recap" and
  "Next episode" buttons and answer "Are you still watching?" for you, each with its
  own switch, all off by default. Ctrl+Alt+Shift+S presses the button that is showing,
  with the switches off too. Nothing is pressed while Netflix shows its ad badge.
- The same switches and the hotkey now work on Crunchyroll (skip opening, recap and
  credits) and Disney+ (skip intro and recap, next episode, "Are you still watching?"),
  in any language the service shows. On Disney+ nothing is pressed during an ad.
- Prime Video joins them: skip intro and recap, next episode and "Are you still
  watching?", never during an ad. New in Settings → Ads: "Skip ads as soon as the
  service allows it" presses the skip button Prime Video shows on an ad, once it
  becomes available; off by default, ads without one play in full.
- YouTube too: with "Skip ads" on, or by Ctrl+Alt+Shift+S, floawty presses the
  "Skip" button of a YouTube ad once YouTube shows it, like your own click inside the
  page; your mouse does not move. Ads without the button play in full.
- "Video only" works again on YouTube Shorts after YouTube changed the layout of its
  Shorts page.

## [0.1.0] - 2026-11-29

- On the start page the light on a tile now sits under the mouse pointer, down to the
  name, and glides after it. A tile settles back softly, gives a little when clicked,
  and its logo casts a shadow away from the light.
- floawty greets you with a short intro: the jellyfish swims in on floawty's colours,
  on the first start and once after every update, then with the new version number.
  A click or any key skips it; with animations off it stands still for a second.
- "Add page" opens its form as a card in the middle, over the dimmed tiles, which keep
  their size instead of shrinking. Escape or a click beside the card closes it.
- Settings → General → "Remember per service": with "Size", "Place" or "Opacity" on,
  each service comes back in the floaty view the way you left it, for example YouTube
  small in a corner and Netflix big. All three are off by default. The opacity per
  service goes into the settings export, size and place stay on this PC.
- "Update automatically" (off by default) checks GitHub at start and once a day. The
  installed floawty downloads a found update in the background and installs it when
  you quit; the portable build shows it with a dot on the settings button.
- Starting floawty while it already runs brings the open window to the front instead
  of a second floawty.
- Settings → Data can export your settings, own tiles and hotkeys to a file and import
  them on another PC. Sign-ins never go into the file. A file from a newer floawty or
  a damaged one changes nothing and says why.
- The update check now uses the proxy set up in Windows.
- The settings show floawty's version and a "Check for updates" button. A found update
  downloads, checks its signature, installs and restarts floawty in the new version;
  the portable build shows the new version and opens its release page. floawty asks
  GitHub only when you click.
- A new setting keeps services awake: off by default, or the last service, or up to
  three. A service you leave then stays loaded, quiet and paused, and comes back at once
  where you left it; each one kept uses extra memory.
- A page's fullscreen button now fills only the floawty window, in the small overlay
  and in window mode, so you can keep working next to the video. A new switch in the
  settings (General) brings back the whole screen.
- A tile shows at once that its service is opening, the other tiles step back, and a
  second click no longer starts the opening again. Until the page draws, the area
  stays in floawty's own colour instead of flashing white.
- floawty comes as an installer and as a portable exe, both without admin rights and
  sharing the same settings and logins. Uninstalling keeps them unless you tick
  "delete app data". If WebView2 is missing, the installer fetches it from Microsoft
  and the portable build says so with a link instead of failing silently.
- A change right after floawty starts, such as switching to window mode, now always
  shows in the bar and on the start screen instead of being missed now and then.
- A new switch turns floawty's animations off: tiles then only glow, and from the next
  start pointing at them takes less memory.
- The notice at the first start lies over the start screen instead of pushing the
  tiles away, waits for OK, and its OK fits the smallest window too.
- A new setting makes floawty light or dark on its own, or like Windows (the default);
  the window mode's title bar follows it, the services keep following Windows.
- Tiles tilt gently towards the mouse under a moving light and glow in the service's
  colour; with reduced motion they only glow.
- Pointing at a tile on the edge of the start screen no longer shows a scrollbar or
  cuts the tile off.
- New look for the start screen: tiles of coloured glass, light or dark like Windows,
  with names that stay easy to read; the notice and the add-page form match.
- The tiles show the services' own logos, redrawn in white glass.
- The settings are one page of glass cards (General, Hotkeys, Shorts and TikTok,
  Data) with switches and hotkeys shown as keys; they follow Windows light or dark.
- The bar has new icons; over a video it is always dark, on the tiles and in the
  settings it follows Windows.
- Small window that stays on top: bottom right at first, snaps to corners and edges,
  remembers where it was.
- Adjustable transparency, click-through with a dot in the corner, hide/show – all
  with hotkeys (Ctrl+Alt+Shift + ↑/↓, D, O).
- Window mode: a normal window for signing in and browsing (Ctrl+Alt+Shift+F).
- Tiles for YouTube, Twitch, Netflix, Prime Video, Disney+ and RTL+, plus your own
  pages; floawty reopens the last service on start.
- Hiding pauses the video; Ctrl+Alt+Shift+Space plays and pauses.
- A one-time notice explains that Windows' WebView2 sends diagnostic data to Microsoft
  and loads updates of its own parts, such as the DRM module, from Microsoft.
- A bar appears over the video when you rest the mouse on floawty: back to the
  services, transparency, click-through, Shorts auto mode, window mode, settings and
  close. Drag the window by the bar.
- Settings inside floawty (the video pauses meanwhile): language, your own hotkeys
  (press the new keys, conflicts are shown), pause between Shorts and "Reset all data".
- English and German everywhere; German shows hotkeys as Strg+Alt+Umschalt.
- The click-through dot is now visible over a service too.
- Window mode shows the bar above the page, so buttons at the top of a site (like
  "Log in") can be clicked; over a video the bar is only as wide as its buttons.
- Service tiles: four per row, growing with the window; new tiles for Crunchyroll (with
  "video only") and Apple TV.
- RTL+: "Sign in with Amazon" stays inside floawty.
- Netflix shows no page scrollbar while a title plays.
- Dragging only the top or bottom edge of the overlay keeps the new height.
- The overlay snaps right into corners and onto edges, without a gap.
- The overlay can take any shape; near 16:9 or cinema scope (2.40) it snaps onto it.
- Zoom (⤢ in the bar or Ctrl+Alt+Shift+Z, off at first): in an overlay wider than
  16:9 the video fills the width, so films with bars in the picture show without them;
  only top and bottom are cut.
- "Video only" on YouTube also works in a large overlay, where YouTube uses a wider layout.
- YouTube Shorts auto mode (▶ in the bar): each Short – and each ad between them –
  plays once in full, rests on its first frame for the chosen pause, then YouTube's
  own "next" button moves on. The mouse over floawty holds it (can be turned off).
- While Shorts play, the overlay turns upright (9:16) and turns back afterwards; in the
  settings choose "same size, turned" or "its own size" for the upright overlay.
- A "YouTube Shorts" tile opens the Shorts feed directly with the auto mode on.
- If YouTube changes its page so the auto mode cannot work, Shorts simply loop as
  before and an amber dot on ▶ says so.
- "Video only" (▣ in the bar or Ctrl+Alt+Shift+V): on YouTube, YouTube Shorts and
  Twitch the video fills the overlay, the rest of the page is hidden beneath it. It
  stays on until you switch it off; window mode always shows the whole page.
- A TikTok tile opens the For You feed upright with the auto mode on: each video – and
  each ad – plays once in full, rests for the chosen pause, then TikTok's own "next"
  button moves on. A photo slideshow moves on once all its pictures were shown (or its
  music has played, if that is sooner); a LIVE stays.
  The ▶ button is called "Auto mode", its settings "Shorts and TikTok".
  Without a TikTok account, TikTok shows its sign-in prompt every few videos and the
  feed waits until you deal with it; floawty leaves the prompt alone.
- "Continue with Google / Apple / Facebook" on TikTok opens the provider's page in a small
  floawty window (titled with the provider's address); after the sign-in TikTok is signed
  in and the window closes. Other pop-ups stay blocked.
- Ctrl+Alt+Shift+Space pauses whatever plays, also a slideshow's music, or plays the
  video in the middle of the window (or the page's only video), so on TikTok it never
  starts a neighbouring video. Hiding floawty also pauses a slideshow's music.
- With "video only" on, YouTube Shorts show just the video, and the mouse wheel or a
  swipe moves to the next or previous Short with YouTube's own animation. YouTube's own
  seek bar runs along the bottom; with the mouse over the video, its play button, volume
  control (the slider opens over the speaker) and ⋮ menu appear right above it.
- With "video only" on, TikTok shows just the video on its feeds and video pages, and the
  mouse wheel moves to the next or previous video as on TikTok. TikTok's progress bar runs
  along the bottom, its volume control sits low on the left; videos of another shape show
  whole, with bars; TikTok's small labels stay on
  the video. Video pages (`/@…/video/…`) now count as TikTok's feed too: upright and with
  the auto mode.
- Settings: "Use graphics acceleration" (on at first). Turning it off makes floawty
  restart without the graphics card, like the same switch in Edge; it needs more CPU,
  and services with copy protection may play in lower quality.
- "Always on top" can be switched off (🖈 in the bar or Ctrl+Alt+Shift+T), so other
  windows can cover floawty; floawty remembers the choice. Click-through keeps floawty
  on top while it is on. While floawty is not kept on top, Ctrl+Alt+Shift+O first brings
  it to the front (also when minimized), a second press hides it.
- A new app icon and logo: a smiling jellyfish whose face is a screen.
