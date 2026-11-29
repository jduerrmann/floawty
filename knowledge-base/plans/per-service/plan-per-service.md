---
type: plan
tags: [plan-map, overlay, geometry, settings]
status: active
created: 2026-11-28
updated: 2026-11-28
source: visual plan "Geometrie pro Dienst", rounds 0–1, build approved 2026-11-28
---

# Plan – Geometry per service

## Outcome
With its switches on, each service brings back its own size, place and opacity in the
floaty view; with them off (default) floawty behaves as before.
Decision: [[geometry-per-service]].

Base commit: `c986230` on `main`; branch `feat/per-service`.

## Packages

| Package | Outcome | Status |
|---|---|---|
| [[ps-01-geometry-per-service]] | stored format, capture and recall, switches, export, tests and notes | in-progress |

One package: Rust, panel and tests belong to one verifiable outcome. It touches a
stored format and the export, so it gets an independent review.
