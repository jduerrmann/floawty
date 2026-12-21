---
type: decision
area: process
tags: [invariants, ads, youtube, page-script, ipc]
status: active
created: 2026-12-21
updated: 2026-12-21
source: conversation; sk-04 spikes 1 and 2; advisor plan check
---

# Rust checks the target of a click pressed as the user's, from its own table

Amends [[skip-press-as-a-real-click]] for the build of [[sk-04-skip-ads-on-youtube]].
Maintainer: Rust checks the target itself, at most 4 presses a minute, and the table in
Rust as an exception to AGENTS.md §7 (2026-12-21).

## Context
The advisor's plan check found that the page names the point of a trusted click. A
script in YouTube's top frame can bend the page's own checks (`elementFromPoint`,
`getBoundingClientRect`) and steer that click into a cross-origin frame (payment,
consent), which the same-origin policy otherwise denies. YouTube is also one page
generation for hours, so a cap per generation does not bound a session. Spike 2 showed
Rust can find and check the node at a point itself in about 60 ms.

## Decision
- The page names a point (the control's centre, CSS pixels), not a rectangle.
- Right before the click, Rust checks the element at that point through WebView2's own
  DevTools: `document.elementFromPoint` evaluated in an isolated world of the main
  frame the page cannot patch (`DOM.getNodeForLocation` was tried first: it answers
  YouTube's `::after` over the button, which no script can resolve; live check
  2026-12-21). `elementFromPoint` answers a shadow tree's host, so the element hit must
  itself match the table's selector, `button.ytp-skip-ad-button`: a `<button>` can host
  no shadow root (review). A frame element is always refused, and a pinch-zoomed visual
  viewport too. The page's own
  `elementFromPoint` check stays as a first filter only.
- Which service may ask for which kind, with which selector and on which path, is a
  fixed table in Rust (`youtube`, `youtube-shorts`: `ad`, `button.ytp-skip-ad-button`,
  `www.youtube.com`, `/watch`). It is data like a `selectors.ts`, never a service `if` in the core logic.
- Rate: at least 2 s between presses and at most 4 in 60 s, without a cap per
  generation or session.

## Alternatives
- Accept the residual and record it – the maintainer chose the check (2026-12-21).
- Kinds and selector from the TypeScript manifest – they would have to travel through
  `OpenService`, which is stored in the settings file; the page answer cannot carry
  them, since it is untrusted.
- An extra cap per hour or session – the maintainer kept 4 per minute (2026-12-21).

## Consequences
- Supersedes in [[skip-press-as-a-real-click]]: "finite rectangle with its centre inside
  the webview", "a small cap per page generation" and "the page checks that the control
  is the element at that point" as the only target check.
- A named exception to AGENTS.md §7 "Core code never contains service-specific `if`s":
  the real-click table in Rust; a new service with a real-click kind adds a row there.
- A hostile top-frame script on YouTube can still get trusted clicks on elements of
  that class in its own page, 4 a minute; the residual of [[skip-press-as-a-real-click]]
  stays.
- The protocol has no atomic check-and-click: one round trip (a few milliseconds)
  remain between the hit test and the click, in which a hostile script could swap the
  node at the point (independent review; accepted by the maintainer, 2026-12-21).
