// Adapter test: the Crunchyroll script presses the player's own skip button by its React state.
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { CRUNCHYROLL, EPISODE, ROOT, open, rectOf, sync, viewport } from './video-only-helpers';

const SETTLE_MS = 450;
const LANDSCAPE = { aspect: 'landscape', problems: [] };

type Kind = 'intro' | 'recap' | 'credits' | 'stillWatching' | 'ad';
const KINDS: Kind[] = ['intro', 'recap', 'credits', 'stillWatching', 'ad'];

interface Options {
  on?: Kind[];
  now?: boolean;
  videoOnly?: boolean;
}

function input({ on = [], now = false, videoOnly = false }: Options) {
  return {
    shorts: { auto: false, pauseSeconds: 1, holdOnHover: true },
    hover: false,
    active: true,
    videoOnly,
    skip: Object.fromEntries(KINDS.map((kind) => [kind, on.includes(kind)])),
    skipNow: now,
  };
}

interface Add {
  name: string;
  label: string;
  state?: { id: string; type: string; subtype: string } | null;
  stateLevel?: number;
  hidden?: boolean;
  plain?: boolean;
  staleState?: unknown;
  storedCurrent?: boolean;
  inside?: string;
}

const stateOf = (subtype: string) => ({ id: 'e1', type: 'SKIP_EVENT', subtype });

interface Fixture {
  addSkip(opts: Add): void;
  setHidden(name: string, hidden: boolean): void;
  setLabel(name: string, label: string): void;
  setSubtype(name: string, subtype: string): void;
  removeSkip(name: string): void;
}

function call<K extends keyof Fixture>(
  page: Page,
  method: K,
  ...args: Parameters<Fixture[K]>
): Promise<void> {
  return page.evaluate(
    ([name, list]) =>
      (
        (window as unknown as Record<string, (...a: unknown[]) => void>)[name] as (
          ...a: unknown[]
        ) => void
      )(...(list as unknown[])),
    [method, args] as const,
  );
}

function clicks(page: Page): Promise<Record<string, number>> {
  return page.evaluate(() => ({ ...(window as unknown as { clicks: object }).clicks }));
}

const settle = (page: Page) => page.waitForTimeout(SETTLE_MS);

async function start(page: Page, options: Options, pathname = EPISODE): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await open(page, CRUNCHYROLL, 'player.html', pathname);
  await sync(page, input(options));
  return errors;
}

const TARGETS: { kind: Kind; subtype: string; label: string }[] = [
  { kind: 'intro', subtype: 'intro', label: 'Opening überspringen' },
  { kind: 'recap', subtype: 'recap', label: 'Rückblick überspringen' },
  { kind: 'credits', subtype: 'credits', label: 'Credits überspringen' },
];

for (const { kind, subtype, label } of TARGETS) {
  test(`switch "${kind}" presses a ${subtype} button, also one shown later`, async ({ page }) => {
    await start(page, { on: [kind] });
    await call(page, 'addSkip', { name: kind, label, state: stateOf(subtype) });
    await expect.poll(() => clicks(page)).toEqual({ [kind]: 1 });
    await settle(page);
    expect(await clicks(page)).toEqual({ [kind]: 1 });
  });

  test(`a ${subtype} button is left alone with its switch off`, async ({ page }) => {
    const others = KINDS.filter((other) => other !== kind);
    await start(page, { on: others });
    await call(page, 'addSkip', { name: kind, label, state: stateOf(subtype) });
    await settle(page);
    expect(await clicks(page)).toEqual({});
  });
}

test('a button shown before the switch went on is pressed when it does', async ({ page }) => {
  await start(page, {});
  await call(page, 'addSkip', {
    name: 'a',
    label: 'Credits überspringen',
    state: stateOf('credits'),
  });
  await settle(page);
  expect(await clicks(page)).toEqual({});
  await sync(page, input({ on: ['credits'] }));
  await expect.poll(() => clicks(page)).toEqual({ a: 1 });
});

test('un-hiding by attribute alone leads to a press', async ({ page }) => {
  await start(page, { on: ['credits'] });
  await call(page, 'addSkip', {
    name: 'a',
    label: 'Credits überspringen',
    state: stateOf('credits'),
    hidden: true,
  });
  await settle(page);
  expect(await clicks(page)).toEqual({});
  await call(page, 'setHidden', 'a', false);
  await expect.poll(() => clicks(page)).toEqual({ a: 1 });
});

test('a hidden button is never clicked, the hotkey included', async ({ page }) => {
  await start(page, { on: KINDS, now: true });
  await call(page, 'addSkip', {
    name: 'a',
    label: 'Opening überspringen',
    state: stateOf('intro'),
    hidden: true,
  });
  await settle(page);
  await sync(page, input({ on: KINDS, now: true }));
  expect(await clicks(page)).toEqual({});
});

test('a button that stays after the click is pressed exactly once', async ({ page }) => {
  await start(page, { on: ['intro'] });
  await call(page, 'addSkip', {
    name: 'a',
    label: 'Opening überspringen',
    state: stateOf('intro'),
  });
  await expect.poll(() => clicks(page)).toEqual({ a: 1 });
  await call(page, 'setLabel', 'a', 'Opening überspringen');
  await sync(page, input({ on: ['intro'] }));
  await settle(page);
  expect(await clicks(page)).toEqual({ a: 1 });
});

test('intro, hide, credits: each is pressed by its own switch', async ({ page }) => {
  await start(page, { on: ['intro', 'credits'] });
  await call(page, 'addSkip', {
    name: 'a',
    label: 'Opening überspringen',
    state: stateOf('intro'),
  });
  await expect.poll(() => clicks(page)).toEqual({ a: 1 });
  await call(page, 'setHidden', 'a', true);
  await settle(page);
  await call(page, 'setSubtype', 'a', 'credits');
  await call(page, 'setLabel', 'a', 'Credits überspringen');
  await call(page, 'setHidden', 'a', false);
  await expect.poll(() => clicks(page)).toEqual({ a: 2 });
});

test('the second kind is left alone when its switch is off', async ({ page }) => {
  await start(page, { on: ['intro'] });
  await call(page, 'addSkip', {
    name: 'a',
    label: 'Opening überspringen',
    state: stateOf('intro'),
  });
  await expect.poll(() => clicks(page)).toEqual({ a: 1 });
  await call(page, 'setHidden', 'a', true);
  await settle(page);
  await call(page, 'setSubtype', 'a', 'credits');
  await call(page, 'setLabel', 'a', 'Credits überspringen');
  await call(page, 'setHidden', 'a', false);
  await settle(page);
  expect(await clicks(page)).toEqual({ a: 1 });
});

test('a relabel without hiding (recap to intro) presses the second kind', async ({ page }) => {
  await start(page, { on: ['recap', 'intro'] });
  await call(page, 'addSkip', {
    name: 'a',
    label: 'Rückblick überspringen',
    state: stateOf('recap'),
  });
  await expect.poll(() => clicks(page)).toEqual({ a: 1 });
  await call(page, 'setSubtype', 'a', 'intro');
  await call(page, 'setLabel', 'a', 'Opening überspringen');
  await expect.poll(() => clicks(page)).toEqual({ a: 2 });
  await settle(page);
  expect(await clicks(page)).toEqual({ a: 2 });
});

for (const subtype of ['preview', 'promo', 'bumper']) {
  test(`a ${subtype} state is never pressed, the hotkey included, whatever its label`, async ({
    page,
  }) => {
    await start(page, { on: KINDS, now: true });
    await call(page, 'addSkip', { name: 'a', label: 'Skip Intro', state: stateOf(subtype) });
    await settle(page);
    await sync(page, input({ on: KINDS, now: true }));
    expect(await clicks(page)).toEqual({});
  });
}

const FALLBACKS: { label: string; on: Kind; pressed: boolean }[] = [
  { label: 'Opening überspringen', on: 'intro', pressed: true },
  { label: 'Skip Intro', on: 'intro', pressed: true },
  { label: 'Skip Recap', on: 'recap', pressed: true },
  { label: 'Zusammenfassung überspringen', on: 'recap', pressed: true },
  { label: 'Credits überspringen', on: 'credits', pressed: true },
  { label: 'Abspann überspringen', on: 'credits', pressed: true },
  { label: 'Skip Preview', on: 'intro', pressed: false },
  { label: 'Vorschau überspringen', on: 'credits', pressed: false },
  { label: 'Weiter', on: 'recap', pressed: false },
];

for (const { label, on, pressed } of FALLBACKS) {
  test(`with no state the label "${label}" ${pressed ? 'is pressed' : 'presses nothing'}`, async ({
    page,
  }) => {
    // A label that means nothing is tried with every switch and the hotkey.
    await start(page, pressed ? { on: [on] } : { on: KINDS, now: true });
    await call(page, 'addSkip', { name: 'a', label, state: null });
    await settle(page);
    expect(await clicks(page)).toEqual(pressed ? { a: 1 } : {});
  });
}

test('with no state the label only passes its own switch', async ({ page }) => {
  await start(page, { on: ['credits'] });
  await call(page, 'addSkip', { name: 'a', label: 'Opening überspringen', state: null });
  await settle(page);
  expect(await clicks(page)).toEqual({});
});

test('an element without any React data falls back to its label', async ({ page }) => {
  await start(page, { on: ['credits'] });
  await call(page, 'addSkip', { name: 'a', label: 'Skip Credits', plain: true });
  await expect.poll(() => clicks(page)).toEqual({ a: 1 });
});

test('the state is found a few levels up', async ({ page }) => {
  await start(page, { on: ['intro'] });
  await call(page, 'addSkip', {
    name: 'deep',
    label: 'Weiter',
    state: stateOf('intro'),
    stateLevel: 7,
  });
  await expect.poll(() => clicks(page)).toEqual({ deep: 1 });
});

test('a state out of reach is not found, so only the label counts', async ({ page }) => {
  await start(page, { on: KINDS, now: true });
  await call(page, 'addSkip', {
    name: 'far',
    label: 'Weiter',
    state: stateOf('intro'),
    stateLevel: 12,
  });
  await settle(page);
  expect(await clicks(page)).toEqual({});
});

test('a stale alternate does not decide: the current tree wins', async ({ page }) => {
  await start(page, { on: ['intro'] });
  await call(page, 'addSkip', {
    name: 'a',
    label: 'Weiter',
    state: stateOf('intro'),
    staleState: stateOf('preview'),
  });
  await expect.poll(() => clicks(page)).toEqual({ a: 1 });
});

test('a stored current fiber wins over its stale alternate', async ({ page }) => {
  await start(page, { on: KINDS, now: true });
  await call(page, 'addSkip', {
    name: 'a',
    label: 'Skip Intro',
    state: stateOf('preview'),
    staleState: stateOf('intro'),
    storedCurrent: true,
  });
  await settle(page);
  await sync(page, input({ on: KINDS, now: true }));
  expect(await clicks(page)).toEqual({});
});

test('a state that is no skip event leaves the label to decide', async ({ page }) => {
  await start(page, { on: ['intro'] });
  await call(page, 'addSkip', {
    name: 'a',
    label: 'Opening überspringen',
    state: { id: 'e1', type: 'OTHER', subtype: 'preview' },
  });
  await expect.poll(() => clicks(page)).toEqual({ a: 1 });
});

test('a stale alternate saying intro does not press a current preview', async ({ page }) => {
  await start(page, { on: KINDS, now: true });
  await call(page, 'addSkip', {
    name: 'a',
    label: 'Skip Intro',
    state: stateOf('preview'),
    staleState: stateOf('intro'),
  });
  await settle(page);
  await sync(page, input({ on: KINDS, now: true }));
  expect(await clicks(page)).toEqual({});
});

test('the hotkey presses a visible button with all switches off, once', async ({ page }) => {
  await start(page, {});
  await call(page, 'addSkip', {
    name: 'a',
    label: 'Credits überspringen',
    state: stateOf('credits'),
  });
  await settle(page);
  expect(await clicks(page)).toEqual({});
  await sync(page, input({ now: true }));
  await sync(page, input({ now: false }));
  await settle(page);
  expect(await clicks(page)).toEqual({ a: 1 });
});

test('a skip-like button outside the player controls is left alone', async ({ page }) => {
  await start(page, { on: KINDS, now: true });
  await call(page, 'addSkip', {
    name: 'a',
    label: 'Credits überspringen',
    state: stateOf('credits'),
    inside: 'elsewhere',
  });
  await settle(page);
  expect(await clicks(page)).toEqual({});
});

test('a page that is no episode presses nothing', async ({ page }) => {
  await start(page, { on: KINDS, now: true }, '/de/series/G0000000/show');
  await call(page, 'addSkip', {
    name: 'a',
    label: 'Credits überspringen',
    state: stateOf('credits'),
  });
  await settle(page);
  expect(await clicks(page)).toEqual({});
});

test('a broken selector presses nothing, raises no page error and the sync answers', async ({
  page,
}) => {
  const errors = await start(page, {});
  await page.evaluate(() => {
    const all = document.querySelectorAll.bind(document);
    document.querySelectorAll = ((selector: string) => {
      if (selector.includes('skip-intro-icon')) throw new Error('broken selector');
      return all(selector);
    }) as typeof document.querySelectorAll;
  });
  expect(await sync(page, input({ on: KINDS, now: true }))).toEqual(LANDSCAPE);
  await call(page, 'addSkip', {
    name: 'a',
    label: 'Credits überspringen',
    state: stateOf('credits'),
  });
  await settle(page);
  expect(await sync(page, input({ on: KINDS }))).toEqual(LANDSCAPE);
  expect(await clicks(page)).toEqual({});
  expect(errors).toEqual([]);
});

test('a throwing React state presses nothing and the sync still answers', async ({ page }) => {
  const errors = await start(page, {});
  await call(page, 'addSkip', {
    name: 'a',
    label: 'Credits überspringen',
    state: stateOf('credits'),
  });
  await page.evaluate(() => {
    const button = document.querySelector('[data-name="a"]') as unknown as Record<string, unknown>;
    button['__reactFiber$test'] = {
      get memoizedProps(): never {
        throw new Error('fiber');
      },
    };
  });
  expect(await sync(page, input({ on: KINDS, now: true }))).toEqual(LANDSCAPE);
  await settle(page);
  expect(await clicks(page)).toEqual({});
  expect(errors).toEqual([]);
});

test('video only still works next to skipping', async ({ page }) => {
  await start(page, { videoOnly: true });
  expect(await sync(page, input({ videoOnly: true }))).toEqual(LANDSCAPE);
  expect(await rectOf(page, '.video-player-wrapper')).toEqual(await viewport(page));
});

test('video only still reports a missing player, also when skipping throws', async ({ page }) => {
  await open(page, CRUNCHYROLL, 'no-player.html', EPISODE);
  await page.evaluate(() => {
    document.querySelectorAll = (() => {
      throw new Error('broken selector');
    }) as typeof document.querySelectorAll;
  });
  const wanted = input({ on: KINDS, now: true, videoOnly: true });
  expect(await sync(page, wanted)).toEqual(LANDSCAPE);
  await page.waitForTimeout(2200);
  expect(await sync(page, wanted)).toEqual({ aspect: 'landscape', problems: ['player-missing'] });
});

test('other hosts get no bridge answer', async ({ page }) => {
  await page.addInitScript({ path: path.join(ROOT, 'dist', 'page', 'crunchyroll.js') });
  await page.route('https://example.com/**', (route) =>
    route.fulfill({ body: '<html></html>', contentType: 'text/html' }),
  );
  await page.goto('https://example.com/de/watch/G0000000/x');
  expect(await sync(page, input({ on: KINDS, now: true }))).toBeNull();
});
