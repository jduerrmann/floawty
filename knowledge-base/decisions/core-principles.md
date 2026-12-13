---
type: decision
area: process
tags: [principles, license, privacy]
status: active
created: 2026-11-16
updated: 2026-12-05
source: conversation
---

# floawty is free, local and fair to the services

## Context

floawty should be usable by anyone who finds it on GitHub, without trusting a
company, creating an account or paying. It displays content from commercial streaming
services, which brings legal and ethical constraints.

## Decision

1. License **GPL-3.0**, so forks and redistributions stay open source. Amended by
   [[redrawn-service-logos]]: the services' redrawn logos are trademarks of their
   owners, outside the GPL, kept apart with a NOTICE (exception to "no closed parts"
   approved by the maintainer, 2026-11-21).
2. **No ads, no monetization** inside the app.
3. **No server** operated by the project. Outgoing connections only to the services
   the user opens and to GitHub Releases for an update check the user triggers or
   turns on (off by default). Amended by [[webview2-diagnostics-disclosed]]
   and [[webview2-component-updates-disclosed]], and by [[updates-by-tauri-updater]]:
   GitHub Releases to check, download and install updates, only on the user's click
   or with automatic updates on (maintainer, 2026-11-20).
4. **No telemetry or tracking**, not even opt-in.
5. **No accounts and no API keys.**
6. Distribution only via **GitHub Releases**, built by GitHub Actions; portable build
   and installer, no admin rights. Windows first.
7. Only the **official web players** are embedded: no DRM circumvention, no
   downloading or recording, no ad blocking, no credential handling. Amended by
   [[overlay-shape-free-with-zoom]] (a zoom the user switches on also crops ads),
   [[skip-ads-with-the-services-own-button]] and [[skip-press-as-a-real-click]] (an
   ad's own skip control may be pressed, as the user's click where needed).
8. **Light on resources:** runs next to other work on an ordinary PC.

## Alternatives

- MIT license – rejected: would allow closed, ad-supported forks without sharing code.
- Opt-in telemetry or crash reports – rejected: every network call needs trust; bug
  reports go through GitHub issues.
- YouTube Data API for Shorts – rejected: needs an API key and a quota owner.

## Consequences

- Features that need a backend (sync, shared playlists, remote config) are out of
  scope.
- Adapters depend on public websites and break when sites change; the adapter
  architecture must keep those fixes cheap.
- Unsigned Windows builds trigger SmartScreen warnings until a free OSS code-signing
  option (e.g. SignPath Foundation) is set up.
