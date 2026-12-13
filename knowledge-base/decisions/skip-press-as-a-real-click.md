---
type: decision
area: process
tags: [invariants, ads, youtube, page-script, ipc]
status: active
created: 2026-11-30
updated: 2026-11-30
source: conversation; live probe sk-01; advisor second opinion
---

# floawty presses a control the service ignores a script click on as the user's click

Amends [[core-principles]] #7 and [[skip-ads-with-the-services-own-button]].
Maintainer's OK to the wording below: 2026-11-30 ("Formulierung und so passt"). A
WebView2 spike confirms the mechanism before sk-04 builds on it.

## Context
Live probe 2026-11-30 (logged out, built-in browser, Chromium like WebView2): YouTube
ignored a script click (`click()`) on its ad's skip control twice (20 s and 108 s
ads; the button stayed, the ad ran on). A click the page cannot tell from the user's
(`isTrusted`) ended a 15 s ad at once. Ignoring untrusted clicks is plausibly
YouTube's deliberate filter. [[skip-ads-with-the-services-own-button]] ended an
ignored press there; the maintainer wants the press to work (2026-11-30).

## Decision
- Each adapter declares per control kind how it is pressed: a script click, or the
  user's click delivered inside the page. Never a fallback from one to the other.
  The user's click only where a live probe showed the script click ignored; so far
  YouTube's ad skip control.
- The user's click: the Rust shell sends mouse pressed and released at the control's
  centre through WebView2's own DevTools input (`CallDevToolsProtocolMethod`,
  `Input.dispatchMouseEvent`). No debug port, no OS input, the cursor never moves.
- Rust checks every press request from the page, whose answer stays untrusted: a
  closed kind the adapter declared; allowed by its stored switch or a hotkey request
  Rust issued; finite rectangle with its centre inside the webview; one request per
  answer, a minimum interval and a small cap per page generation; still `active` and
  the same generation when it clicks. The page checks that the control is the element
  at that point (`elementFromPoint`), so a stale click cannot hit the video.
- Trigger: the page never calls floawty ([[page-scripts-polled-on-title-change]]).
  For kinds pressed as the user's click, floawty syncs once a second while their
  switch is on, `active` is true and the last answer reported a player; the page
  looks for the control in `sync`, without its own watcher. This reverses the
  maintainer's earlier "no polling once a second" for this case only.
- Invariant 7, the exception becomes: "**The one exception:** floawty may press the
  skip control the service itself shows for the running ad, once the service has
  enabled it, through a setting the user turned on (off by default) or the user's
  own hotkey. The press is a single click on that control, delivered inside the page
  as the user's own click would arrive – never OS input, never delays or movements to
  look human. If the service ignores it, nothing else is tried."

## Alternatives
- Keep "an ignored press ends there" – YouTube gets no ad skip; the maintainer
  rejected it (2026-11-30).
- The user's click for every press – one path, but every series user pays for the
  polling and gives the page a user activation; only if a service also ignores the
  script click on its series buttons.
- OS input (`SendInput`) – moves the user's cursor and fails in click-through.
- A message from the page (`chrome.webview.postMessage`) – instant, but any script in
  the page could call floawty (engineering standards §8).

## Consequences
- Supersedes in [[skip-ads-with-the-services-own-button]]: "An ignored press ends
  there: no seeking, no native or 'human-like' input" (the native part), "Seeking or
  trusted input when a click is ignored – stays forbidden" (the trusted part), "If
  ignored, YouTube gets no ad skip" and "Withdraw the exception for a service that …
  ignores the press" (ignoring a script click no longer counts). Seeking stays
  forbidden. sk-04 stays in [[plan-skip]].
- floawty now passes YouTube's filter against scripted clicks; YouTube may object, and
  then the exception is withdrawn for it.
- Residual: a script in the service's top frame gets rate-limited clicks the page
  takes for the user's, one user activation each; pop-ups stay limited to the sign-in
  hosts. Bounded by the adapter's hosts, kinds and the user's switches.
- The answer grows by one press request; `MAX_ANSWER_LEN` is raised on purpose, and
  unknown fields stay rejected.
- Before sk-04: a spike checks `isTrusted` in WebView2 on a built page, in
  click-through, at 150 % display scale and with page zoom, then on YouTube logged
  out. The once-a-second sync is measured on an idle page and during a video.
- "Video only" must leave the skip controls visible and clickable.
