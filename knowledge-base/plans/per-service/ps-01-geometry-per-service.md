---
type: plan
tags: [package]
status: in-progress
created: 2026-11-28
updated: 2026-11-28
source: conversation
---

# ps-01 – Geometry per service

Plan: [[plan-per-service]]

## Outcome
Three switches remember size, place and opacity per service in the floaty view,
off by default ([[geometry-per-service]]).

## Scope
- Owns: `src-tauri/src/per_service.rs` (pure logic), `src-tauri/src/overlay/recall.rs`,
  `settings.rs`, `overlay/state.rs`, `service.rs` (`reveal`), `commands.rs`
  (`set_custom_tiles`), `export_format.rs` (+ tests), `src/settings-panel.ts`,
  `src/state.ts`, `src/i18n.ts`, `src/index.html`, `src/settings.css`, an app test.
- Non-goals: window mode per service; animation; more hotkeys; other ideas in [[ideas]].
- Read first: [[tech-window]] (Invariants), [[settings-export-without-logins]].

## Acceptance criteria
- [ ] All switches off: no new keys change behaviour; opening services never moves the window.
- [ ] Size on: YouTube small → Netflix big → YouTube small again, without dragging.
- [ ] Size on, place off: the overlay grows from its snapped corner.
- [ ] Place on, size off: the overlay moves to the service's place, keeps its size.
- [ ] Opacity on: the opacity hotkey changes only the open service; another service keeps its own.
- [ ] First visit: the service takes the overlay as it is.
- [ ] Back to the tiles: nothing moves. Window mode: nothing moves, the values apply on return to the floaty view.
- [ ] "Separate" upright size is per service; Shorts and TikTok still turn.
- [ ] A remembered place on a missing monitor is ignored (size still applies).
- [ ] An awake service gets its values back when switched to.
- [ ] Deleting an own tile forgets its values; switching off keeps them; reset wipes them.
- [ ] Export carries the switches and per-service opacity, never size or place; import checks them.
- [ ] A broken per-service entry is read like any broken value: `.broken` copy, defaults (advisor).

## Tests first
- Unit (Rust): capture per switch; recall for size+place, size only (snapped corner),
  place only (snapped corner, its monitor), missing monitor; first visit; prune of
  removed own tiles; strict parse like every key;
  export/import of the new keys incl. rejected shapes.
- App test (hidden): with size on, YouTube → Netflix → YouTube restores both sizes.

## Checks
- `npm run check`, then `npm run verify` (hidden app tests).

## Evidence
- Format check (advisor, before the build): flat switches instead of one object,
  strict reading instead of lenient (keeps `.broken`, import refuses), prune in
  `migrate` and every update, one main-thread task for `lastService` plus recall,
  reset `settled` and the turn, import shows the open service's opacity. All applied.
- Independent review (advisor, 2026-11-28/29), resolution:
  1. Re-placing clamped a hanging-over overlay → only a changed `floaty` moves, placed
     as recalled; same size skips `geometry::turn` (its clamp). Fixed, tests added.
  2. Place alone could land on the wrong monitor → `turn` of the saved rect on its
     monitor; size alone uses the overlay's monitor. Fixed, tests added.
  3. Stale acceptance text → updated.
  4. `lastService` lost on a failed window call → set always. Fixed.
  5. Close racing the task → `shown_id` check before and after, undo restores the
     values. Fixed.
  6. Missing monitor overwrites the place → accepted limit, in the decision.
  7. Mixed-DPI moves → unverified, named for a manual check.
  Nits: early return with size and place off, hostile `serviceGeometry` in the import
  test, app test checks position too. A deferred fit on the wake path was caught in
  the re-check and reverted (`reveal` emits again before the task).

- Measurement (hidden, 2026-11-29, `--grep "download size|idle on the tiles"`), base
  `c986230` → this package: download 4.1 → 4.1 MiB; start to visible window 261 →
  255 ms (median of 5); idle on the tiles 216.2 → 221.6 MB RAM (inside the usual
  15–35 MB spread, budget 260), CPU 0 → 0 %. YouTube 1080p not measured: a live page,
  and the video path did not change.

## Resume here
2026-11-29 on `feat/per-service`, nothing committed. Code, notes and review done.
`npm run check` green (Rust 242 tests). On the final build: stage 1
(`per-service.spec.ts`) 3/3; stage 2 all hidden app tests 97 passed, 1 failed
(`settings-transfer.spec.ts` listed the old export keys; list updated, that spec
5/5 on the same build).
Measured (see Evidence), no regression. Not done: a look at the three switches in
the settings panel; a mixed-DPI monitor switch (both need the maintainer).
Next: commit after the maintainer's OK, then set `done` and archive the plan.
