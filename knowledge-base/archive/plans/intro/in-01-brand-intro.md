---
type: plan
tags: [package, brand, motion]
status: done
created: 2026-11-28
updated: 2026-11-28
source: visual plan "Animiertes Intro mit der Qualle", approved 2026-11-28
---

# in-01 – Brand intro on first start and after updates

Plan: [[plan-intro]]

## Outcome
A 2 s jellyfish intro on the brand gradient opens the first start and the first start
of every other version; then the notice or the last service follows.

## Scope
- Owns: `src-tauri/src/intro.rs`, `settings.rs` (`introSeenVersion`), `commands.rs`
  (`tiles_state`, `intro_finished`), `main.rs` (startup); `src/intro.ts`,
  `src/intro-plan.ts`, `src/intro.css`, `src/index.html`, `src/home.ts`, `src/i18n.ts`;
  `tests/intro-seen.ts`, `tests/app.ts`, `tests/intro.spec.ts`, `tests/measure/budgets.spec.ts`.
- Non-goals: an intro on every start, sound, a setting to turn the intro off, any
  change to the notice's text or card.
- Read first: [[brand-intro]], [[animations-switch]], [[first-start-notice-over-tiles]],
  [[tech-window]], [[tech-bar-and-settings]], engineering standards §1, §5, §7.

## Acceptance criteria
- [x] First start: intro, then the notice with OK focused; a key that skips never accepts the notice, held or not.
- [x] First start of another version: intro with "Version x.y.z", then the last service opens.
- [x] Same version again: no intro.
- [x] Click, key or opening the settings ends it; the last service waits until the settings close, also over a reload; "Click to skip" in EN and DE.
- [x] Animations off or reduced motion: nothing moves, a still frame for 1 s.
- [x] Fits 240 × 135; a press on it still moves the window.
- [x] Start ≤ 400 ms; idle RAM after the intro ≤ 260 MB, compared with no intro.
- [x] `introSeenVersion` survives a round trip, is not exported (export allow-list), an import keeps it.

## Tests first
- Rust: `intro::due` for missing, equal and other versions; settings round trip;
  export omits the key; `take` reports pending once.
- Vitest: `intro-plan` (kind, length, version line); `intro-seen` (merge into the file).
- App: first start shows intro then notice; seeded old version shows intro, version
  line and then the last service; a click skips.

## Checks
`npm run check`; `npm run build`; `npm run smoke:hidden -- tests/intro.spec.ts`; all
hidden app tests; after the maintainer's yes `npm run measure` (start, idle, idle after intro).

## Evidence
- Second opinion before building (advisor, 2026-11-28): version stored at start, `intro_finished`
  async and once-only, timer instead of `animationend`, central test seeding – all taken.
- Red → green: Rust `intro::due`/`take` (unimplemented → 211 cargo tests green); Vitest
  `intro-plan`, `intro-seen`; app specs for a held Enter and settings over a reload were red on
  the first build (held Enter accepted the notice; the service opened under the settings,
  partly a timing race in the spec, since fixed by opening the settings by command).
- `tests/intro.spec.ts` 10/10 hidden on a release build; screenshots at 480 × 270 and 240 × 135.
- Independent review (advisor, 2026-11-28): (1) medium, intro replayed over open settings after a
  reload → fixed, the home view feeds the latest state into the intro; (2) held key → fixed,
  repeats swallowed until keyup; (3) drag untested → spec added, passed; (4) `markIntroSeen`
  rewrote every start → skips a file that names a version; (5) `intro_finished` failure → logged;
  (6) element kept by the closure → removed when not due, the detached node of a played intro
  rejected as negligible; (7) comment nits fixed.
- After the fixes: `npm run check` green, `tests/intro.spec.ts` 10/10, all hidden app tests
  92/92 (2.8 min).
- Measurement, hidden, one build, maintainer's yes (2026-11-28): start 302 ms (median of 5:
  329, 353, 302, 268, 289); idle on the tiles 242.2 MB, idle after the intro 227.8 MB, CPU 0 %
  both. The difference is within the 15–35 MB start-to-start spread ([[idle-budget-260]]).

## Resume here
Done. Branch `feat/intro` in `.claude/worktrees/intro`; awaiting the commit.
