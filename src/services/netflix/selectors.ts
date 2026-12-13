import { isVisible } from '../skip/visible';
import type { Found, Kind, SkipRules } from '../skip/types';

// Netflix's player lives on /watch/<id>; the path is steadier than its class names.
export const WATCH_PATH = /^\/watch\//;

// Buttons by data-uia, which Netflix keeps in every UI language; never watch-credits-seamless-button.
const BUTTONS: readonly { kind: Kind; selector: string }[] = [
  { kind: 'intro', selector: '[data-uia="player-skip-intro"]' },
  { kind: 'recap', selector: '[data-uia="player-skip-recap"]' },
  {
    kind: 'credits',
    selector:
      '[data-uia="next-episode-seamless-button"], [data-uia="next-episode-seamless-button-draining"]',
  },
  {
    kind: 'stillWatching',
    selector: '[data-uia="interrupt-autoplay"] [data-uia="interrupt-autoplay-continue"]',
  },
];

// The ad badge; Netflix draws none for some ad breaks, an accepted gap (skip-series-without-a-no-ad-signal).
const AD_MARKER = '[data-uia="ads-info-container"]';

function find(): Found[] {
  return BUTTONS.flatMap(({ kind, selector }) =>
    [...document.querySelectorAll<HTMLElement>(selector)]
      .filter(isVisible)
      .map((element) => ({ kind, element })),
  );
}

// Present counts, visible or not: the badge may hide with the player's controls during the ad.
function adCheck(): 'ad' | 'none' {
  return document.querySelector(AD_MARKER) ? 'ad' : 'none';
}

export const netflixSkip: SkipRules = {
  watching: (location) => WATCH_PATH.test(location.pathname),
  roots: () => [document],
  find,
  adCheck,
};
