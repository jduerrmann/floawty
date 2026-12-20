// All Prime Video DOM selectors of the adapter (player and React 16 stores seen live, 2026-12-20).
import { isVisible } from '../skip/visible';
import type { Found, Kind, SkipRules } from '../skip/types';

const HOST = 'www.primevideo.com';
// Stays in the page over /detail/<id>, 0 x 0 while closed; the video lies outside.
const CONTAINER = '.atvwebplayersdk-player-container';
const CARDS = '.atvwebplayersdk-nextupcard-button, #atvwebplayersdk-next-up-button';
const AD_SKIP = '.atvwebplayersdk-skip-ad-button';
// The bar's own buttons (seeks, next episode) carry ids with this prefix; none is a skip button.
const BAR_BUTTONS = 'button:not([id^="atvwebplayersdk-"])';

// The player's own element types; any other readable one (a preview, say) is never pressed.
const ELEMENT_KINDS = new Map<string, Kind>([
  ['INTRO', 'intro'],
  ['RECAP', 'recap'],
]);

// Only when no element prop can be found: the German or English label.
const LABEL_KINDS: readonly { kind: Kind; words: RegExp }[] = [
  { kind: 'intro', words: /\bintro\b/ },
  { kind: 'recap', words: /zusammenfassung|rückblick|recap/ },
];
const AD_LABEL = /werbung|\bad\b|anzeige/;
// Other player buttons may name a recap or intro (X-Ray); a skip button says so.
const SKIP_WORD = /überspringen|\bskip\b/;

// The skip state sits a few fibers up; the stores come from a class component higher up.
const MAX_LEVELS = 6;
const MAX_STORE_LEVELS = 60;
const MAX_STORE_ELEMENTS = 50;

interface Fiber {
  memoizedProps?: unknown;
  stateNode?: unknown;
  return?: Fiber | null;
  alternate?: Fiber | null;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/** A chain of named properties; anything that is no object on the way gives undefined. */
function dig(value: unknown, ...path: string[]): unknown {
  let current = value;
  for (const key of path) {
    if (!isRecord(current)) return undefined;
    current = current[key];
  }
  return current;
}

function fiberOf(element: Element): Fiber | undefined {
  const data = element as unknown as Record<string, unknown>;
  const key = Object.keys(data).find(
    (name) => name.startsWith('__reactInternalInstance$') || name.startsWith('__reactFiber$'),
  );
  return key ? (data[key] as Fiber) : undefined;
}

const containers = (): Element[] => [...document.querySelectorAll(CONTAINER)];

/** The fiber's props: a class instance holds the current ones, a function component the memoized. */
function propsOf(fiber: Fiber): unknown {
  const instance = fiber.stateNode;
  return isRecord(instance) && isRecord(instance['props'])
    ? instance['props']
    : fiber.memoizedProps;
}

/** The `element` prop's type: undefined when none is found, null when the fibers disagree. */
function elementType(element: Element): string | null | undefined {
  let fiber = fiberOf(element);
  for (let level = 0; fiber && level <= MAX_LEVELS; level += 1) {
    const own = dig(propsOf(fiber), 'element');
    if (isRecord(own) && own['elementType'] !== undefined) {
      const other = fiber.alternate
        ? dig(propsOf(fiber.alternate), 'element', 'elementType')
        : undefined;
      const type = own['elementType'];
      if (typeof type !== 'string' || (other !== undefined && other !== type)) return null;
      return type;
    }
    fiber = fiber.return ?? undefined;
  }
  return undefined;
}

function labelKind(button: HTMLElement): Kind | null {
  const label = (button.getAttribute('aria-label') ?? button.textContent ?? '').toLowerCase();
  if (AD_LABEL.test(label) || !SKIP_WORD.test(label)) return null;
  return LABEL_KINDS.find(({ words }) => words.test(label))?.kind ?? null;
}

function skipKind(button: HTMLElement): Kind | null {
  const type = elementType(button);
  if (type === undefined) return labelKind(button);
  return type === null ? null : (ELEMENT_KINDS.get(type) ?? null);
}

/** The player's stores, found on a class component above the container's first elements. */
function storesOf(container: Element): unknown {
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_ELEMENT);
  for (let count = 0; count < MAX_STORE_ELEMENTS && walker.nextNode(); count += 1) {
    let fiber = fiberOf(walker.currentNode as Element);
    for (let level = 0; fiber && level < MAX_STORE_LEVELS; level += 1) {
      const stores = dig(fiber.stateNode, 'context', 'stores');
      if (isRecord(stores)) return stores;
      fiber = fiber.return ?? undefined;
    }
  }
  return undefined;
}

/** Only the next episode of the same series; a movie's card or an unreadable store is no credits. */
function isNextEpisode(container: Element): boolean {
  const stores = storesOf(container);
  return (
    dig(stores, 'nextTitle', 'nextTitleInfo', 'type') === 'EPISODE' &&
    dig(stores, 'nextTitle', 'nextTitleInfo', 'autoplaySettings', 'inSameSeries') === true
  );
}

const isStillWatchingShown = (container: Element): boolean =>
  dig(storesOf(container), 'nextTitle', 'areYouStillWatchingShowing') === true;

/** The skip button of the ad: pressed only once its component's state says it is skippable. */
function isSkippable(button: Element): boolean {
  let fiber = fiberOf(button);
  for (let level = 0; fiber && level <= MAX_LEVELS; level += 1) {
    const state = dig(fiber.stateNode, 'state');
    if (isRecord(state) && 'isSkippable' in state) return state['isSkippable'] === true;
    fiber = fiber.return ?? undefined;
  }
  return false;
}

function stillWatchingButton(container: Element): HTMLElement | null {
  const modal = container.querySelector('[class*="are-you-still-watching"]');
  return modal?.querySelector<HTMLElement>('footer button, [class*="footer"] button') ?? null;
}

function findIn(container: Element): Found[] {
  const found: Found[] = [];
  for (const element of container.querySelectorAll<HTMLElement>(BAR_BUTTONS)) {
    const kind = skipKind(element);
    if (kind) found.push({ kind, element });
  }
  const cards = [...container.querySelectorAll<HTMLElement>(CARDS)];
  if (cards.length > 0 && isNextEpisode(container)) {
    for (const element of cards) found.push({ kind: 'credits', element });
  }
  const still = stillWatchingButton(container);
  if (still && isStillWatchingShown(container))
    found.push({ kind: 'stillWatching', element: still });
  for (const element of container.querySelectorAll<HTMLElement>(AD_SKIP)) {
    if (isSkippable(element)) found.push({ kind: 'ad', element });
  }
  return found;
}

function find(): Found[] {
  return containers()
    .flatMap(findIn)
    .filter(({ element }) => isVisible(element));
}

/** One container's ad state; a store that cannot be read throws, so the check fails closed. */
function containerAdState(container: Element): 'ad' | 'none' {
  const stores = storesOf(container);
  const breakInfo = dig(stores, 'adPlayback', 'currentAdBreakInfo');
  const clipInfo = dig(stores, 'adPlayback', 'currentAdClipInfo');
  if (breakInfo === undefined || clipInfo === undefined) throw new Error('ad stores unreadable');
  if (breakInfo !== null || clipInfo !== null) return 'ad';
  return container.querySelector(`.atvwebplayersdk-ad-timer, ${AD_SKIP}`) ? 'ad' : 'none';
}

function adCheck(): 'ad' | 'none' {
  const list = containers();
  if (list.length === 0) throw new Error('no player');
  return list.map(containerAdState).includes('ad') ? 'ad' : 'none';
}

export const primeSkip: SkipRules = {
  watching: (location) => location.hostname === HOST,
  roots: () => [document],
  find,
  adCheck,
};
