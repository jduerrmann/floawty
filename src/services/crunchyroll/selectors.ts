// All Crunchyroll DOM selectors of the adapter (player nesting seen live, 2026-11-18).
import { isVisible } from '../skip/visible';
import type { Found, Kind, SkipRules } from '../skip/types';
import type { VideoOnlyRules } from '../video-only';

const HOST = 'www.crunchyroll.com';
// Episode pages, with or without a language prefix such as /de/ or /pt-br/.
const EPISODE_PATH = /^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?watch\//;
const PLAYER = '.video-player-wrapper';
// Above the fixed header (100) and the layout overlay (99), below the consent dialog.
const LAYER = 200;

export const VIDEO_ONLY: VideoOnlyRules = {
  pages: [{ matches: (host, path) => host === HOST && EPISODE_PATH.test(path), player: PLAYER }],
  css: `
    html.floawty-video-only ${PLAYER} {
      position: fixed !important; inset: 0 !important; width: 100vw !important;
      height: 100vh !important; max-height: none !important; z-index: ${LAYER} !important;
      background: #000 !important;
    }
    html.floawty-video-only ${PLAYER} #player-container {
      width: 100% !important; height: 100% !important; padding: 0 !important;
    }
  `,
};

// One button serves every segment and hides in place; a click while hidden only shows it.
const SKIP_BUTTON =
  '[data-testid="player-controls-root"] button[aria-hidden="false"]:has([data-testid="skip-intro-icon"])';

// The player's own segment type; any other subtype (preview, promo, bumper) is never pressed.
const SUBTYPE_KINDS = new Map<string, Kind>([
  ['intro', 'intro'],
  ['recap', 'recap'],
  ['credits', 'credits'],
]);

// Only when React's state cannot be read: the German or English label.
const LABEL_KINDS: readonly { kind: Kind; words: RegExp }[] = [
  { kind: 'intro', words: /\b(intro|opening)\b/i },
  { kind: 'recap', words: /\b(recap|rückblick|zusammenfassung)\b/i },
  { kind: 'credits', words: /\b(credits|abspann|ending)\b/i },
];

// The skip state sits a few fibers up, in the first hooks of a function component.
const MAX_LEVELS = 8;
const MAX_HOOKS = 40;

interface Fiber {
  memoizedProps?: unknown;
  memoizedState?: unknown;
  return?: Fiber | null;
  alternate?: Fiber | null;
}
interface Hook {
  memoizedState?: unknown;
  next?: Hook | null;
}
interface SkipState {
  type: 'SKIP_EVENT';
  subtype: string;
}

function isSkipState(value: unknown): value is SkipState {
  const state = value as Partial<SkipState> | null;
  return (
    typeof state === 'object' && state?.type === 'SKIP_EVENT' && typeof state.subtype === 'string'
  );
}

/** The element's fiber in the current tree: React keeps the other one as `alternate`. */
function currentFiber(element: Element): Fiber | undefined {
  const data = element as unknown as Record<string, unknown>;
  const keys = Object.keys(data);
  const fiberKey = keys.find((key) => key.startsWith('__reactFiber$'));
  if (!fiberKey) return undefined;
  const propsKey = keys.find((key) => key.startsWith('__reactProps$'));
  const fiber = data[fiberKey] as Fiber;
  const props = propsKey ? data[propsKey] : undefined;
  return fiber.memoizedProps === props ? fiber : (fiber.alternate ?? fiber);
}

function skipState(element: Element): SkipState | undefined {
  let fiber = currentFiber(element);
  for (let level = 0; fiber && level <= MAX_LEVELS; level += 1) {
    let hook = fiber.memoizedState as Hook | null | undefined;
    for (let count = 0; hook && count < MAX_HOOKS; count += 1) {
      if (isSkipState(hook.memoizedState)) return hook.memoizedState;
      hook = hook.next;
    }
    fiber = fiber.return ?? undefined;
  }
  return undefined;
}

function kindOf(element: HTMLElement): Kind | null {
  const state = skipState(element);
  if (state) return SUBTYPE_KINDS.get(state.subtype.toLowerCase()) ?? null;
  const label = element.getAttribute('aria-label') ?? '';
  return LABEL_KINDS.find(({ words }) => words.test(label))?.kind ?? null;
}

function find(): Found[] {
  return [...document.querySelectorAll<HTMLElement>(SKIP_BUTTON)]
    .filter(isVisible)
    .flatMap((element) => {
      const kind = kindOf(element);
      return kind ? [{ kind, element }] : [];
    });
}

// No ad element exists in the page (skip-series-without-a-no-ad-signal): an accepted gap.
export const crunchyrollSkip: SkipRules = {
  watching: (location) => EPISODE_PATH.test(location.pathname),
  roots: () => [document],
  attributes: ['aria-hidden', 'aria-label'],
  find,
  adCheck: () => 'none',
};
