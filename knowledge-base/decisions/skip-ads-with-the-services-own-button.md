---
type: decision
area: process
tags: [invariants, ads, youtube, prime, hotkeys, settings]
status: active
created: 2026-11-29
updated: 2026-11-30
source: visual plan "Intro überspringen", rounds 2–3 (`.claude/plans/auto-skip.md`); advisor second opinion
---

# floawty may press an ad's own skip button, on the user's setting or hotkey

Amends [[core-principles]] #7. Maintainer's explicit OK to the wording below: 2026-11-29
(visual plan round 3, "Passt so").

**Partly superseded by [[skip-press-as-a-real-click]]** (2026-11-30): a control the
service ignores a script click on is pressed as the user's click, and the invariant 7
wording there replaces the one below. Seeking stays forbidden.

## Context
While planning [[skip-with-the-services-own-buttons]] the maintainer asked to use the
"Skip" control that YouTube (after a few seconds) and Prime Video (before films) show
for an ad. His reasoning: floawty never skips on its own, only by the user's setting;
the ad plays normally, unlike an ad blocker, which suppresses it; without a skip
control the ad runs in full. Invariant 7 forbade skipping ads by any means.

## Decision
- New wording of invariant 7 (AGENTS.md §2): "**Play fair with the services.** Embed
  the official web players only. Never circumvent or inspect DRM; never download,
  record or cache content; never block or modify ads and never treat an ad differently
  from the content around it – no hiding, muting, shortening, speeding up or seeking
  past it; never read, store or transmit credentials. **The one exception:** floawty
  may press the skip control the service itself shows for the running ad, once the
  service has enabled it, through a setting the user turned on (off by default) or the
  user's own hotkey. If a service ignores the press, nothing else is tried."
- Rule 9 out of scope: "ad blocking, sponsor skipping, and skipping ads by any means
  other than the service's own skip button". The auto mode sentence becomes: "It never
  likes, follows, subscribes or comments, and never moves past an ad: an ad in the feed
  runs once in full."
- Its own switch "Skip ads as soon as the service allows it", outside "Series", stored
  as the flat key `skipAds`, off by default, exported and imported like every setting.
- Only the "Skip" control of the running ad; never surveys, Premium offers or other
  dialogs. Each ad of a break is skipped as soon as it allows it.
- The `skip` hotkey also presses an ad's skip control, with the switch off.
- Shorts and TikTok stay unchanged: their feed ads have no such control and run once.
- An ignored press ends there: no seeking, no native or "human-like" input, no delays
  to look human.
- YouTube and Prime Video first; another service only after its control was seen live.
- The README says: ads play; floawty presses their skip button only if you ask it to.

## Alternatives
- Keep invariant 7 unchanged – the advisor's advice; the maintainer chose otherwise.
- Hotkey only – keeps "floawty never skips on its own"; rejected for switch and hotkey.
- Seeking or trusted input when a click is ignored – stays forbidden.

## Consequences
- Accepted by the maintainer as "egal" (round 2): creators lose the payout of a
  skipped ad; YouTube's terms call ad blockers a violation, and floawty is not one.
- Unverified (round 2): YouTube may ignore scripted clicks (`isTrusted`); a live probe
  logged out decides before the rule is edited. If ignored, YouTube gets no ad skip.
- Prime Video's pre-roll skip cannot be seen with the maintainer's ad-free plan: built
  and tested on a built page; checked later on a plan with ads, or fixed from a GitHub
  issue (maintainer, round 3).
- Withdraw the exception for a service that objects or ignores the press.
- To update: AGENTS.md §2 #7 and §9, an "Amended by" line in [[core-principles]],
  README, PRIVACY if it mentions ads, [[tech-shorts]]; a test that nothing is pressed
  or sought with the switch off and no hotkey. Implemented by [[plan-skip]].
