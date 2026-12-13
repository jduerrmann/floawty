---
type: plan
tags: [plan-map, services, page-script, hotkeys, settings]
status: active
created: 2026-11-29
updated: 2026-12-13
source: visual plan "Intro überspringen", rounds 0–3 (`.claude/plans/auto-skip.md`)
---

# Plan – Skip intros, recaps, credits and an ad's own skip button

## Outcome
Series and videos run on in the overlay: floawty presses the services' own "Skip
intro", "Skip recap", "Next episode" and, if wanted, "Still watching?" buttons, and with
its own switch an ad's own "Skip" control – automatically per switch or by a hotkey.
Ads without such a control run in full; nothing is ever blocked, hidden, muted,
shortened or sought past.
Decisions: [[skip-with-the-services-own-buttons]], [[skip-ads-with-the-services-own-button]],
[[skip-series-without-a-no-ad-signal]],
[[skip-press-as-a-real-click]].

Base commit: `e2e1980` (`feat/skip` from `main`, 2026-11-30).

## Acceptance (whole plan)
- [ ] Intro and recap pass without a click on Netflix, Prime Video, Disney+ and Crunchyroll
- [ ] The series buttons are never pressed while a known ad marker shows or the check fails
- [ ] With "Skip ads" on, the ad's own skip control is pressed on YouTube and Prime Video
- [ ] An ad without a skip control runs in full; an ignored press is not retried another way
- [ ] A missing or broken button presses nothing, the video plays on as usual
- [ ] Each of the five switches turns its part off; all are off after the update
- [ ] Nothing is pressed while floawty is hidden, its settings are open or the service rests

## Packages

| Package | Outcome | Status |
|---|---|---|
| [[sk-01-skip-on-netflix]] | live probe of all players, settings, hotkey, export, rules, shared module, Netflix | done |
| [[sk-02-skip-on-crunchyroll-and-disney]] | Crunchyroll and Disney+ (its first page script) | planned |
| [[sk-03-skip-on-prime-video]] | Prime Video: series buttons with the ad guard, and the pre-roll skip control | planned |
| [[sk-04-skip-ads-on-youtube]] | YouTube: the ad's own skip control, pressed as the user's click after a WebView2 spike | planned |

Order: sk-01 first (it owns the format, the rules and the module); the others only add
adapters and may swap. sk-04 is dropped if the WebView2 spike fails (probe 2026-11-30:
YouTube ignores a script click, [[skip-press-as-a-real-click]]).
Each package touches a page script, a stored format or the rules, so each gets its own
independent review, a live check with the maintainer's account and a measurement of
the changed page script.

## Notes from planning
- Advisor plan check (2026-11-29): plan OK after changes; applied: fail-closed ad gate
  for the series buttons, flat keys, one-shot hotkey request per call, `active`
  respected, watcher conditions, press once, hotkey collision, all players probed
  before sk-01 fixes the module. Rejected with evidence: Crunchyroll's player in an
  iframe (it is in the page, [[tech-video-only]]); new page scripts need a build entry
  (the build picks up every `page.ts`, `scripts/build-page-scripts.mjs`). Kept sk-01 as
  one package: switches without an effect are no useful step on their own.
- Advisor second opinion on invariant 7 (2026-11-29): keep it, or hotkey only after a
  probe. The maintainer chose switch and hotkey ([[skip-ads-with-the-services-own-button]]).
- Accounts (maintainer, 2026-11-29): Netflix, Crunchyroll, Disney+ and Prime Video, all
  without ads; RTL+ with ads (not in this plan). Facts (web, 2026-11-29): Netflix ads
  cannot be skipped (Netflix help); Crunchyroll ended its free ad tier at the end of
  2025; Prime Video shows skippable ads before films (maintainer).
- The series ad guard and Prime Video's pre-roll skip are checked on built pages; live
  later on a plan with ads, or fixed from a GitHub issue (maintainer, round 3).
