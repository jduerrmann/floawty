// Disney+'s player draws each overlay into the shadow root of its own custom element (seen live, 2026-12-13).
import { isVisible } from '../skip/visible';
import type { Found, Kind, SkipRules } from '../skip/types';

// Player pages: /de-de/play/<id>, also without the locale prefix.
const PLAY_PATH = /^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?play\//;
const PLAYER = 'disney-web-player-ui';

// A skip type of the player's own; any other readable one (a preview, say) is never pressed.
const SKIP_TYPES = new Map<string, Kind>([
  ['intro', 'intro'],
  ['recap', 'recap'],
  ['credits', 'credits'],
]);

// Only when the skip type cannot be read: the label, German or English.
const LABEL_KINDS: readonly { kind: Kind; words: RegExp }[] = [
  { kind: 'intro', words: /intro/ },
  { kind: 'recap', words: /recap|zusammenfassung|rückblick/ },
  { kind: 'credits', words: /credits|abspann/ },
];

interface Controller {
  streamController?: { value?: Record<string, unknown> };
}

const host = (tag: string): HTMLElement | null => document.querySelector(`${PLAYER} ${tag}`);

const valueOf = (element: Element): Record<string, unknown> | undefined =>
  (element as Controller).streamController?.value;

function skipButton(): { overlay: HTMLElement; button: HTMLElement } | null {
  const overlay = host('skip-overlay');
  const inner = overlay?.shadowRoot?.querySelector(
    'skip-button[data-qa="skip-overlay.skipButton"]',
  );
  const button = inner?.shadowRoot?.querySelector<HTMLElement>('button');
  return overlay && button ? { overlay, button } : null;
}

function skipKind({ overlay, button }: { overlay: HTMLElement; button: HTMLElement }) {
  const skipType = valueOf(overlay)?.['skipType'];
  if (typeof skipType === 'string') return SKIP_TYPES.get(skipType.toLowerCase()) ?? null;
  const label = (button.textContent ?? '').toLowerCase();
  return LABEL_KINDS.find(({ words }) => words.test(label))?.kind ?? null;
}

// Only the episode end card; a movie's is not the next episode.
function endCardButton(): HTMLElement | null {
  const card = host('end-card-overlay');
  if (!card || valueOf(card)?.['variant'] !== 'EPISODIC') return null;
  return (
    card.shadowRoot?.querySelector<HTMLElement>('button.end-card-overlay__content-tile') ?? null
  );
}

function stillWatchingButton(): HTMLElement | null {
  return (
    host('inactivity-overlay')?.shadowRoot?.querySelector<HTMLElement>(
      'button.inactivity-overlay__cta',
    ) ?? null
  );
}

function find(): Found[] {
  const skip = skipButton();
  const skipKindOrNull = skip ? skipKind(skip) : null;
  const candidates: { kind: Kind | null; element: HTMLElement | null }[] = [
    { kind: skipKindOrNull, element: skip?.button ?? null },
    { kind: 'credits', element: endCardButton() },
    { kind: 'stillWatching', element: stillWatchingButton() },
  ];
  return candidates.flatMap(({ kind, element }) =>
    kind && element && isVisible(element) ? [{ kind, element }] : [],
  );
}

function isAd(badge: Element): boolean {
  const { isAdType, isSlateAd } = valueOf(badge) ?? {};
  if (typeof isAdType !== 'boolean' || typeof isSlateAd !== 'boolean') {
    throw new Error('ad flags unreadable');
  }
  return isAdType || isSlateAd || !!badge.shadowRoot?.querySelector('.ad-badge-overlay--container');
}

// The player always holds its idle badge; without one, or unreadable, the check cannot run.
function adCheck(): 'ad' | 'none' {
  const badges = [...document.querySelectorAll(`${PLAYER} ad-badge-overlay`)];
  if (badges.length === 0) throw new Error('no ad badge');
  return badges.some(isAd) ? 'ad' : 'none';
}

// Shadow roots are not reached by the document's observer; each exists only once its element does.
function roots(): readonly Node[] {
  const overlays = ['skip-overlay', 'end-card-overlay', 'inactivity-overlay', 'ad-badge-overlay'];
  const shadows = overlays.map((tag) => host(tag)?.shadowRoot);
  const inner = host('skip-overlay')?.shadowRoot?.querySelector('skip-button')?.shadowRoot;
  return [document, ...shadows, inner].filter((root): root is ShadowRoot | Document => !!root);
}

export const disneySkip: SkipRules = {
  watching: (location) => PLAY_PATH.test(location.pathname),
  roots,
  find,
  adCheck,
};
