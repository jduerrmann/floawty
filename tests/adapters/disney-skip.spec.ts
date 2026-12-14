// Adapter test: the Disney+ script presses the player's own buttons in its shadow roots.
import { existsSync } from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const ROOT = path.join(import.meta.dirname, '..', '..');
const ORIGIN = 'https://www.disneyplus.com';
const PLAY = '/de-de/play/6b3a1c1e-0000-4000-8000-000000000000';
const SETTLE_MS = 450;
const LANDSCAPE = { aspect: 'landscape', problems: [] };

type Kind = 'intro' | 'recap' | 'credits' | 'stillWatching' | 'ad';
const KINDS: Kind[] = ['intro', 'recap', 'credits', 'stillWatching', 'ad'];

interface Options {
  on?: Kind[];
  now?: boolean;
  active?: boolean;
}

function input({ on = [], now = false, active = true }: Options) {
  return {
    shorts: { auto: false, pauseSeconds: 1, holdOnHover: true },
    hover: false,
    active,
    videoOnly: false,
    skip: Object.fromEntries(KINDS.map((kind) => [kind, on.includes(kind)])),
    skipNow: now,
  };
}

async function open(page: Page, pathname: string, origin = ORIGIN): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const script = path.join(ROOT, 'dist', 'page', 'disney.js');
  if (!existsSync(script)) throw new Error(`${script} is missing: run npm run build:ui`);
  await page.addInitScript({ path: script });
  await page.route(`${origin}/**`, (route) =>
    route.fulfill({
      path: path.join(ROOT, 'test', 'fixtures', 'disney', 'player.html'),
      contentType: 'text/html',
    }),
  );
  await page.goto(origin + pathname);
  return errors;
}

function sync(page: Page, value: unknown): Promise<unknown> {
  return page.evaluate(
    (arg) =>
      (window as unknown as { __floawty: { sync: (v: unknown) => unknown } }).__floawty.sync(arg),
    value,
  );
}

/** Calls one of the fixture's helpers (window.addHost, window.drawSkip, ...). */
function fixture(page: Page, name: string, ...args: unknown[]): Promise<void> {
  return page.evaluate(
    ([fn, list]) => {
      const helpers = window as unknown as Record<string, (...a: unknown[]) => void>;
      helpers[fn as string]?.(...(list as unknown[]));
    },
    [name, args] as const,
  );
}

function clicks(page: Page): Promise<Record<string, number>> {
  return page.evaluate(() => ({ ...(window as unknown as { clicks: object }).clicks }));
}

const settle = (page: Page) => page.waitForTimeout(SETTLE_MS);

/** A skip-overlay with its skip-button drawn at once. */
async function showSkip(page: Page, skipType: unknown, label: string, name = 'skip') {
  await fixture(page, 'addHost', 'skip-overlay', { visible: true, skipType });
  await fixture(page, 'drawSkip');
  await fixture(page, 'fillSkip', label, name);
}

async function showEndCard(page: Page, variant: string) {
  await fixture(page, 'addHost', 'end-card-overlay', { variant });
  await fixture(page, 'drawIn', 'end-card-overlay', 'end-card-overlay__content-tile', 'end-card');
}

async function showInactivity(page: Page) {
  await fixture(page, 'addHost', 'inactivity-overlay', { inactivityPromptVisible: true });
  await fixture(page, 'drawIn', 'inactivity-overlay', 'inactivity-overlay__cta', 'yes');
}

const CONTROLS: { kind: Kind; name: string; show: (page: Page) => Promise<void> }[] = [
  { kind: 'intro', name: 'skip', show: (page) => showSkip(page, 'intro', 'INTRO ÜBERSPRINGEN') },
  {
    kind: 'recap',
    name: 'skip',
    show: (page) => showSkip(page, 'recap', 'ZUSAMMENFASSUNG ÜBERSPRINGEN'),
  },
  {
    kind: 'credits',
    name: 'skip',
    show: (page) => showSkip(page, 'credits', 'ABSPANN ÜBERSPRINGEN'),
  },
  { kind: 'credits', name: 'end-card', show: (page) => showEndCard(page, 'EPISODIC') },
  { kind: 'stillWatching', name: 'yes', show: showInactivity },
];

for (const { kind, name, show } of CONTROLS) {
  test(`switch "${kind}" presses ${name} once, also drawn after the start`, async ({ page }) => {
    await open(page, PLAY);
    await sync(page, input({ on: [kind] }));
    await show(page);
    await expect.poll(() => clicks(page)).toEqual({ [name]: 1 });
    await settle(page);
    expect(await clicks(page)).toEqual({ [name]: 1 });
  });

  test(`${name} (${kind}) is left alone with its switch off`, async ({ page }) => {
    await open(page, PLAY);
    await sync(page, input({ on: KINDS.filter((other) => other !== kind) }));
    await show(page);
    await settle(page);
    expect(await clicks(page)).toEqual({});
  });

  test(`${name} (${kind}) is pressed by the hotkey with all switches off`, async ({ page }) => {
    await open(page, PLAY);
    await sync(page, input({}));
    await show(page);
    await settle(page);
    expect(await clicks(page)).toEqual({});
    await sync(page, input({ now: true }));
    expect(await clicks(page)).toEqual({ [name]: 1 });
  });
}

test('a host and its button drawn after the start are found with no light-DOM change between', async ({
  page,
}) => {
  await open(page, PLAY);
  await sync(page, input({ on: ['intro'] }));
  await fixture(page, 'addHost', 'skip-overlay', { visible: true, skipType: 'intro' });
  await settle(page);
  await fixture(page, 'drawSkip');
  await settle(page);
  await fixture(page, 'fillSkip', 'INTRO ÜBERSPRINGEN', 'skip');
  await expect.poll(() => clicks(page)).toEqual({ skip: 1 });
});

test('the inner button drawn after the first check is found', async ({ page }) => {
  await open(page, PLAY);
  await sync(page, input({ on: ['intro'] }));
  await fixture(page, 'addHost', 'skip-overlay', { visible: true, skipType: 'intro' });
  await fixture(page, 'drawSkip');
  await settle(page);
  expect(await clicks(page)).toEqual({});
  await fixture(page, 'fillSkip', 'INTRO ÜBERSPRINGEN', 'skip');
  await expect.poll(() => clicks(page)).toEqual({ skip: 1 });
});

test('a host that was there before the start is watched too', async ({ page }) => {
  await open(page, PLAY);
  await fixture(page, 'addHost', 'skip-overlay', { visible: true, skipType: 'recap' });
  await fixture(page, 'drawSkip');
  await sync(page, input({ on: ['recap'] }));
  await settle(page);
  await fixture(page, 'fillSkip', 'ZUSAMMENFASSUNG ÜBERSPRINGEN', 'skip');
  await expect.poll(() => clicks(page)).toEqual({ skip: 1 });
});

test('turning a switch on presses a control that is already shown', async ({ page }) => {
  await open(page, PLAY);
  await sync(page, input({ on: ['recap'] }));
  await showSkip(page, 'intro', 'INTRO ÜBERSPRINGEN');
  await settle(page);
  expect(await clicks(page)).toEqual({});
  await sync(page, input({ on: ['recap', 'intro'] }));
  await expect.poll(() => clicks(page)).toEqual({ skip: 1 });
});

test('the skip type is compared without regard to case', async ({ page }) => {
  await open(page, PLAY);
  await sync(page, input({ on: ['credits'] }));
  await showSkip(page, 'CREDITS', 'ABSPANN ÜBERSPRINGEN');
  await expect.poll(() => clicks(page)).toEqual({ skip: 1 });
});

test('a skip type that is no series kind is never pressed, the hotkey included', async ({
  page,
}) => {
  await open(page, PLAY);
  await sync(page, input({ on: KINDS, now: true }));
  await showSkip(page, 'preview', 'INTRO ÜBERSPRINGEN');
  await settle(page);
  await sync(page, input({ on: KINDS, now: true }));
  expect(await clicks(page)).toEqual({});
});

const LABELS: { label: string; on: Kind; pressed: boolean }[] = [
  { label: 'INTRO ÜBERSPRINGEN', on: 'intro', pressed: true },
  { label: 'SKIP INTRO', on: 'intro', pressed: true },
  { label: 'SKIP RECAP', on: 'recap', pressed: true },
  { label: 'ZUSAMMENFASSUNG ÜBERSPRINGEN', on: 'recap', pressed: true },
  { label: 'RÜCKBLICK ÜBERSPRINGEN', on: 'recap', pressed: true },
  { label: 'SKIP CREDITS', on: 'credits', pressed: true },
  { label: 'ABSPANN ÜBERSPRINGEN', on: 'credits', pressed: true },
  { label: 'WEITER', on: 'intro', pressed: false },
];

for (const { label, on, pressed } of LABELS) {
  test(`with no readable skip type the label "${label}" ${pressed ? 'is pressed' : 'presses nothing'}`, async ({
    page,
  }) => {
    await open(page, PLAY);
    await sync(page, pressed ? input({ on: [on] }) : input({ on: KINDS, now: true }));
    await showSkip(page, undefined, label);
    await settle(page);
    expect(await clicks(page)).toEqual(pressed ? { skip: 1 } : {});
  });
}

test('the end card is pressed only for the EPISODIC variant', async ({ page }) => {
  await open(page, PLAY);
  await sync(page, input({ on: KINDS, now: true }));
  await showEndCard(page, 'MOVIE');
  await settle(page);
  await sync(page, input({ on: KINDS, now: true }));
  expect(await clicks(page)).toEqual({});
});

test('an end card variant only on the element is not trusted', async ({ page }) => {
  await open(page, PLAY);
  await sync(page, input({ on: KINDS, now: true }));
  await fixture(page, 'addHost', 'end-card-overlay', {}, { variant: 'EPISODIC' });
  await fixture(page, 'drawIn', 'end-card-overlay', 'end-card-overlay__content-tile', 'end-card');
  await settle(page);
  await sync(page, input({ on: KINDS, now: true }));
  expect(await clicks(page)).toEqual({});
});

test('the play-next container and up-next-lite are never pressed', async ({ page }) => {
  await open(page, PLAY);
  await sync(page, input({ on: KINDS, now: true }));
  await fixture(page, 'addPlayNext');
  await fixture(page, 'addHost', 'up-next-lite', {});
  await fixture(page, 'drawIn', 'up-next-lite', 'up-next__button', 'up-next');
  await settle(page);
  await sync(page, input({ on: KINDS, now: true }));
  expect(await clicks(page)).toEqual({});
});

test('a hidden skip button is not pressed', async ({ page }) => {
  await open(page, PLAY);
  await sync(page, input({ on: KINDS, now: true }));
  await showSkip(page, 'intro', 'INTRO ÜBERSPRINGEN');
  await page.evaluate(() => {
    const host = document.querySelector('skip-overlay');
    const button = host?.shadowRoot
      ?.querySelector('skip-button')
      ?.shadowRoot?.querySelector('button');
    if (button) button.style.display = 'none';
  });
  await settle(page);
  await sync(page, input({ on: KINDS, now: true }));
  expect(await clicks(page)).toEqual({});
});

const AD_STATES: { name: string; value: object }[] = [
  { name: 'isAdType', value: { isAdType: true, isSlateAd: false } },
  { name: 'isSlateAd', value: { isAdType: false, isSlateAd: true } },
];

for (const { name, value } of AD_STATES) {
  test(`${name} blocks every press, the hotkey included`, async ({ page }) => {
    await open(page, PLAY);
    await sync(page, input({ on: KINDS, now: true }));
    await fixture(page, 'setValue', 'ad-badge-overlay', value);
    await showSkip(page, 'intro', 'INTRO ÜBERSPRINGEN');
    await settle(page);
    await sync(page, input({ on: KINDS, now: true }));
    expect(await clicks(page)).toEqual({});
  });
}

test('a drawn ad badge blocks every press and lifting it presses', async ({ page }) => {
  await open(page, PLAY);
  await sync(page, input({ on: KINDS, now: true }));
  await fixture(page, 'setValue', 'ad-badge-overlay', { isAdType: false, isSlateAd: false });
  await fixture(page, 'drawBadge');
  await showSkip(page, 'intro', 'INTRO ÜBERSPRINGEN');
  await settle(page);
  await sync(page, input({ on: KINDS, now: true }));
  expect(await clicks(page)).toEqual({});
  await fixture(page, 'dropBadge');
  await expect.poll(() => clicks(page)).toEqual({ skip: 1 });
});

test('without its ad badge the check cannot run and nothing is pressed', async ({ page }) => {
  await open(page, PLAY);
  await page.evaluate(() => document.querySelector('ad-badge-overlay')?.remove());
  await sync(page, input({ on: KINDS, now: true }));
  await showSkip(page, 'intro', 'INTRO ÜBERSPRINGEN');
  await settle(page);
  await sync(page, input({ on: KINDS, now: true }));
  expect(await clicks(page)).toEqual({});
});

test('unreadable ad flags press nothing', async ({ page }) => {
  await open(page, PLAY);
  await fixture(page, 'setValue', 'ad-badge-overlay', { isAdType: undefined });
  await sync(page, input({ on: KINDS, now: true }));
  await showSkip(page, 'intro', 'INTRO ÜBERSPRINGEN');
  await settle(page);
  await sync(page, input({ on: KINDS, now: true }));
  expect(await clicks(page)).toEqual({});
});

test('an idle ad badge element does not block', async ({ page }) => {
  await open(page, PLAY);
  await sync(page, input({ on: ['intro'] }));
  await fixture(page, 'setValue', 'ad-badge-overlay', { isAdType: false, isSlateAd: false });
  await showSkip(page, 'intro', 'INTRO ÜBERSPRINGEN');
  await expect.poll(() => clicks(page)).toEqual({ skip: 1 });
});

for (const pathname of ['/play/6b3a1c1e-0000-4000-8000-000000000000', '/en-gb/play/abc']) {
  test(`${pathname} is a player page`, async ({ page }) => {
    await open(page, pathname);
    await sync(page, input({ on: ['intro'] }));
    await showSkip(page, 'intro', 'INTRO ÜBERSPRINGEN');
    await expect.poll(() => clicks(page)).toEqual({ skip: 1 });
  });
}

test('browsing presses nothing', async ({ page }) => {
  await open(page, '/de-de/home');
  await sync(page, input({ on: KINDS, now: true }));
  await showSkip(page, 'intro', 'INTRO ÜBERSPRINGEN');
  await settle(page);
  expect(await clicks(page)).toEqual({});
});

test('an inactive page presses nothing', async ({ page }) => {
  await open(page, PLAY);
  await sync(page, input({ on: KINDS, now: true, active: false }));
  await showSkip(page, 'intro', 'INTRO ÜBERSPRINGEN');
  await settle(page);
  expect(await clicks(page)).toEqual({});
  await sync(page, input({ on: KINDS }));
  await expect.poll(() => clicks(page)).toEqual({ skip: 1 });
});

test('a button that stays after the click is pressed exactly once', async ({ page }) => {
  await open(page, PLAY);
  await sync(page, input({ on: ['intro'] }));
  await showSkip(page, 'intro', 'INTRO ÜBERSPRINGEN');
  await expect.poll(() => clicks(page)).toEqual({ skip: 1 });
  await fixture(page, 'addPlayNext');
  await sync(page, input({ on: ['intro'] }));
  await settle(page);
  expect(await clicks(page)).toEqual({ skip: 1 });
});

/** Makes `host.shadowRoot` throw, as a page quirk could. */
function breakShadow(page: Page, tag: string): Promise<void> {
  return page.evaluate((selector) => {
    const host = document.querySelector(selector);
    if (host) {
      Object.defineProperty(host, 'shadowRoot', {
        configurable: true,
        get() {
          throw new Error('shadow root');
        },
      });
    }
  }, tag);
}

test('a throwing roots() from the start presses nothing and raises no page error', async ({
  page,
}) => {
  const errors = await open(page, PLAY);
  await fixture(page, 'setValue', 'ad-badge-overlay', { isAdType: false, isSlateAd: false });
  await breakShadow(page, 'ad-badge-overlay');
  expect(await sync(page, input({ on: KINDS, now: true }))).toEqual(LANDSCAPE);
  await showSkip(page, 'intro', 'INTRO ÜBERSPRINGEN');
  await settle(page);
  expect(await sync(page, input({ on: KINDS, now: true }))).toEqual(LANDSCAPE);
  expect(await clicks(page)).toEqual({});
  expect(errors).toEqual([]);
});

test('a roots() that throws during a check presses nothing, and the watcher recovers', async ({
  page,
}) => {
  const errors = await open(page, PLAY);
  await fixture(page, 'setValue', 'ad-badge-overlay', { isAdType: false, isSlateAd: false });
  await sync(page, input({ on: ['intro'] }));
  await breakShadow(page, 'ad-badge-overlay');
  await showSkip(page, 'intro', 'INTRO ÜBERSPRINGEN');
  await settle(page);
  expect(await clicks(page)).toEqual({});
  await page.evaluate(() => {
    delete (document.querySelector('ad-badge-overlay') as unknown as Record<string, unknown>)
      .shadowRoot;
  });
  await fixture(page, 'addPlayNext');
  await expect.poll(() => clicks(page)).toEqual({ skip: 1 });
  expect(errors).toEqual([]);
});

test('a broken selector presses nothing, raises no page error and the sync answers', async ({
  page,
}) => {
  const errors = await open(page, PLAY);
  await page.evaluate(() => {
    const one = document.querySelector.bind(document);
    document.querySelector = ((selector: string) => {
      if (selector.includes('skip-overlay')) throw new Error('broken selector');
      return one(selector);
    }) as typeof document.querySelector;
  });
  expect(await sync(page, input({ on: KINDS, now: true }))).toEqual(LANDSCAPE);
  await showSkip(page, 'intro', 'INTRO ÜBERSPRINGEN');
  await settle(page);
  expect(await sync(page, input({ on: KINDS }))).toEqual(LANDSCAPE);
  expect(await clicks(page)).toEqual({});
  expect(errors).toEqual([]);
});

test('every sync answers landscape, also for malformed input', async ({ page }) => {
  await open(page, PLAY);
  for (const value of [input({}), input({ on: KINDS }), null, 'x', { skip: 3 }, {}]) {
    expect(await sync(page, value)).toEqual(LANDSCAPE);
  }
});

test('other hosts get no bridge answer', async ({ page }) => {
  await open(page, PLAY, 'https://example.com');
  expect(await sync(page, input({ on: KINDS, now: true }))).toBeNull();
});
