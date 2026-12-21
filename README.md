<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/brand/logo-dark.svg">
    <img src="assets/brand/logo-light.svg" alt="floawty" width="420">
  </picture>
</h1>

<p align="center">
  <b>Watch videos in a small, always-on-top overlay – while you do something else.</b>
</p>

<p align="center">
  <a href="../../releases"><img src="https://img.shields.io/github/v/release/jduerrmann/floawty?include_prereleases&label=release&color=0e8ea6" alt="Latest release"></a>
  <img src="https://img.shields.io/badge/Windows-10%20%7C%2011-7d3ced" alt="Windows 10 and 11">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-GPL--3.0-dc2978" alt="GPL-3.0 license"></a>
</p>

<p align="center">
  <img src="assets/readme/hero.svg" alt="A floawty overlay plays a video over an editor, turns see-through with its opacity slider, snaps into the top corner, and with click-through on lets a click pass through to the editor" width="860">
</p>

floawty is a free, open-source desktop app that shows YouTube, Netflix, Prime Video
and other streaming services in a floating window. You choose how big it is, how
transparent it is and where on the screen it sits. It stays on top of everything
else, and can even let your mouse click right through it.

> **Status:** first public version, [v0.1.0](../../releases/latest). Try it and
> [tell us what breaks](../../issues).

## Features

- Floating overlay, always on top
- Adjustable size, opacity and position (snap to corners, multi-monitor)
- Click-through mode – the overlay stays visible, your clicks go to the app behind it
- Global hotkeys (show/hide, opacity, click-through, play/pause)
- Services: YouTube, TikTok, Netflix, Prime Video, Disney+, Twitch, RTL+, Crunchyroll,
  Apple TV, or any custom URL
- **Auto mode for YouTube Shorts and TikTok** – automatically moves on to the next video
- **Skips intros, recaps and credits** on Netflix, Prime Video, Disney+ and Crunchyroll
  with the services' own buttons
- English and German interface

### See-through and click-through

Drag the opacity slider in the bar down to see your work behind the video. With
click-through on (<kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>D</kbd>), your
clicks go to the app underneath; a small dot in the corner shows that it is on.

<p align="center">
  <img src="assets/readme/see-through.svg" alt="The opacity slider turns the overlay from solid to see-through; with click-through on, a click on a checkbox behind the overlay ticks it" width="860">
</p>

### Snaps into place, on any monitor

Drag the overlay by its grip: near an edge or corner of a screen it snaps into place,
and floawty remembers where it was.

<p align="center">
  <img src="assets/readme/snap.svg" alt="The overlay is dragged into the bottom-right corner of the first monitor, where it snaps, then over to the top-left corner of the second monitor" width="860">
</p>

### Auto mode for Shorts and TikTok

*Finally, you can focus on what really matters again.*

When a short ends, floawty moves on to the next one the way you would – through the
service's own controls. You choose the pause before the next video and whether it
waits while your mouse is over floawty. It never likes, follows or comments, and an ad
in the feed runs once in full.

<p align="center">
  <img src="assets/readme/auto-mode.svg" alt="A portrait overlay next to a thesis plays a short of the floawty jellyfish running an endless lane game; when it ends, the next short starts" width="860">
</p>

### Skip intros, recaps and credits

Each switch – skip intro, skip recap, next episode, "Are you still watching?" – presses
the button the service itself shows, in any language; a hotkey presses the one on
screen. These buttons are not pressed while the service marks an ad. Ads play;
floawty presses their skip button only if you ask it to, once the service offers it
(Prime Video, YouTube).

### Your services, one click away

<p align="center">
  <img src="assets/readme/tiles.svg" alt="floawty's home with tiles for YouTube, YouTube Shorts, TikTok, Twitch, Netflix, Prime Video, Disney+, RTL+, Crunchyroll and Apple TV: the mouse wanders over a few, which tilt and light up under it, then clicks Prime Video, which opens while the others step back" width="860">
</p>

Missing a service? Add any website as your own tile: give it a name and its web
address, and it opens in floawty like the others.

<p align="center">
  <img src="assets/readme/add-page.svg" alt="A click on Add page opens a form over the dimmed tiles; the name Plex and the web address app.plex.tv are typed in, and Save adds a Plex tile with a globe" width="860">
</p>

## Promises

- **Free forever**, licensed under GPL-3.0
- **No ads**, no affiliate links, no sponsored anything
- **No server, no account, no tracking.** floawty only talks to the streaming sites
  you open, and to GitHub only to check for, download and install updates when you
  click "Check for updates" or turn on automatic updates (off by default): it asks
  github.com and downloads from GitHub's download servers, which see your IP address
  like any download. Honest
  footnote: floawty uses Windows' WebView2 component, which sends diagnostic data to
  Microsoft, which cannot be stopped, and loads updates of its own parts (such as the
  video DRM module) from Microsoft, which floawty keeps on because some services need
  that module. floawty tells you at the first start. See [PRIVACY.md](PRIVACY.md).
- **Light on resources.** Made to run next to your work on an ordinary PC: a 4 MB
  download, about 250 MB of memory when idle.
- **Fair to the services.** You sign in on the official websites; floawty does not
  touch DRM, does not download content and does not block ads. "Continue with
  Google / Apple / Facebook" opens the provider's own page in a small window; that
  sign-in stays in floawty until "Reset all data".

## Install

Download the latest version from the [Releases](../../releases) page – the portable
build (`floawty-…-portable.exe`) or the installer (`floawty-…-setup.exe`), no admin
rights needed. Windows 10 and 11 only for now. Both use the same settings and logins.
If WebView2 is missing (rare on Windows 10 and 11), the installer downloads it from
Microsoft; the portable build shows a link to Microsoft's download page instead.
This version was tested with WebView2 158.0.4370.45; Windows keeps WebView2 up to
date on its own.

floawty is not code-signed yet, so Windows SmartScreen may warn the first time you
start it ("unknown publisher"): click "Run anyway" (on older Windows first "More
info"). To check that your download is the one
GitHub built, compare its hash with the line in `SHA256SUMS.txt` on the release page:

```powershell
Get-FileHash .\floawty-0.1.0-setup.exe -Algorithm SHA256
```

To take floawty to another PC, use Settings → Data → "Export settings" and "Import
settings": settings, own tiles and hotkeys come along, sign-ins never do. To back up
the sign-ins on the same PC and Windows account, copy the folder
`%LOCALAPPDATA%\io.github.floawty` while floawty is closed; they do not work on
another PC or account.

## Contributing

Contributions are welcome – especially fixes when a streaming site changes its
layout. Read [CONTRIBUTING.md](CONTRIBUTING.md) and the project rules in
[AGENTS.md](AGENTS.md) first.

## License

[GPL-3.0](LICENSE). floawty is not affiliated with YouTube, Netflix, Amazon, Disney,
Twitch or any other service it can display. All trademarks belong to their owners.

The service logos on the tiles (`src/assets/logos/`, and the tile pictures
`assets/readme/tiles.svg` and `add-page.svg` built from them) are the one exception to
the GPL: they are trademarks of their owners, redrawn only to name each service, and
not licensed under GPL-3.0. See [the logo notice](src/assets/logos/NOTICE.md).
