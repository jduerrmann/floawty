// Adapter test: the Netflix script presses the service's own skip buttons, never during an ad.
import { existsSync } from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const ROOT = path.join(import.meta.dirname, '..', '..');
const ORIGIN = 'https://www.netflix.com';
const WATCH = '/watch/80100172';
const SETTLE_MS = 450;
const LANDSCAPE = { aspect: 'landscape', problems: [] };

type Kind = 'intro' | 'recap' | 'credits' | 'stillWatching' | 'ad';
const KINDS: Kind[] = ['intro', 'recap', 'credits', 'stillWatching', 'ad'];

// Each button as the fixture adds it: the data-uia, and the wrapper the prompt sits in.
interface Button {
  kind: Kind;
  uia: string;
  wrapper?: string;
}
const INTRO: Button = { kind: 'intro', uia: 'player-skip-intro' };
const RECAP: Button = { kind: 'recap', uia: 'player-skip-recap' };
const CREDITS: Button = { kind: 'credits', uia: 'next-episode-seamless-button' };
const DRAINING: Button = { kind: 'credits', uia: 'next-episode-seamless-button-draining' };
const CONTINUE: Button = {
  kind: 'stillWatching',
  uia: 'interrupt-autoplay-continue',
  wrapper: 'interrupt-autoplay',
};
const BUTTONS = [INTRO, RECAP, CREDITS, DRAINING, CONTINUE];

interface Options {
  on?: Kind[];
  now?: boolean;
  active?: boolean;
}

function input({ on = [], now = false, active = true }: Options) {
  const skip = Object.fromEntries(KINDS.map((kind) => [kind, on.includes(kind)]));
  return {
    shorts: { auto: false, pauseSeconds: 1, holdOnHover: true },
    hover: false,
    active,
    videoOnly: false,
    skip,
    skipNow: now,
  };
}

async function open(page: Page, pathname: string, origin = ORIGIN): Promise<void> {
  const script = path.join(ROOT, 'dist', 'page', 'netflix.js');
  if (!existsSync(script)) throw new Error(`${script} is missing: run npm run build:ui`);
  await page.addInitScript({ path: script });
  await page.route(`${origin}/**`, (route) =>
    route.fulfill({
      path: path.join(ROOT, 'test', 'fixtures', 'netflix', 'player.html'),
      contentType: 'text/html',
    }),
  );
  await page.goto(origin + pathname);
}

function sync(page: Page, value: unknown): Promise<unknown> {
  return page.evaluate(
    (arg) =>
      (window as unknown as { __floawty: { sync: (v: unknown) => unknown } }).__floawty.sync(arg),
    value,
  );
}

function add(page: Page, button: Button): Promise<void> {
  return page.evaluate(
    ({ uia, wrapper }) =>
      (window as unknown as { addButton: (u: string, w?: string) => void }).addButton(uia, wrapper),
    button,
  );
}

function addAd(page: Page): Promise<void> {
  return page.evaluate(() => (window as unknown as { addAdMarker: () => void }).addAdMarker());
}

function drop(page: Page, uia: string): Promise<void> {
  return page.evaluate((u) => (window as unknown as { drop: (u: string) => void }).drop(u), uia);
}

function clicks(page: Page): Promise<Record<string, number>> {
  return page.evaluate(() => ({ ...(window as unknown as { clicks: object }).clicks }));
}

const settle = (page: Page) => page.waitForTimeout(SETTLE_MS);

for (const target of BUTTONS) {
  test(`switch "${target.kind}" presses ${target.uia} and nothing else`, async ({ page }) => {
    await open(page, WATCH);
    await sync(page, input({ on: [target.kind] }));
    for (const button of BUTTONS) {
      await add(page, button);
      await page.waitForTimeout(200);
    }
    // Both credits variants are credits buttons; each is pressed once, one per check.
    const expected = Object.fromEntries(
      BUTTONS.filter((button) => button.kind === target.kind).map((button) => [button.uia, 1]),
    );
    await expect.poll(() => clicks(page)).toEqual(expected);
    await settle(page);
    expect(await clicks(page)).toEqual(expected);
  });

  test(`with all switches off ${target.uia} is left alone`, async ({ page }) => {
    await open(page, WATCH);
    await sync(page, input({}));
    await add(page, target);
    await settle(page);
    expect(await clicks(page)).toEqual({});
  });
}

test('with every switch on a credits button is pressed', async ({ page }) => {
  await open(page, WATCH);
  await sync(page, input({ on: KINDS }));
  await add(page, CREDITS);
  await expect.poll(() => clicks(page)).toEqual({ 'next-episode-seamless-button': 1 });
});

test('the watch-credits button is never pressed', async ({ page }) => {
  await open(page, WATCH);
  await sync(page, input({ on: KINDS, now: true }));
  await page.evaluate(() =>
    (window as unknown as { addButton: (u: string) => void }).addButton(
      'watch-credits-seamless-button',
    ),
  );
  await settle(page);
  expect(await clicks(page)).toEqual({});
});

test('an ad marker blocks every press, also by hotkey, and lifting it presses', async ({
  page,
}) => {
  await open(page, WATCH);
  await addAd(page);
  await sync(page, input({ on: KINDS, now: true }));
  await add(page, INTRO);
  await settle(page);
  expect(await clicks(page)).toEqual({});
  await drop(page, 'ads-info-container');
  await expect.poll(() => clicks(page)).toEqual({ 'player-skip-intro': 1 });
});

test('an ad marker blocks also while it is hidden', async ({ page }) => {
  await open(page, WATCH);
  await addAd(page);
  await page.evaluate(() => {
    const marker = document.querySelector<HTMLElement>('[data-uia="ads-info-container"]');
    if (marker) marker.style.display = 'none';
  });
  await sync(page, input({ on: KINDS, now: true }));
  await add(page, INTRO);
  await settle(page);
  expect(await clicks(page)).toEqual({});
});

test('a button that stays after the click is pressed exactly once', async ({ page }) => {
  await open(page, WATCH);
  await sync(page, input({ on: ['intro'] }));
  await add(page, INTRO);
  await expect.poll(() => clicks(page)).toEqual({ 'player-skip-intro': 1 });
  await page.evaluate(() =>
    document.getElementById('overlay')?.append(document.createElement('i')),
  );
  await sync(page, input({ on: ['intro'] }));
  await settle(page);
  expect(await clicks(page)).toEqual({ 'player-skip-intro': 1 });
});

test('the same button hidden and shown again is pressed again', async ({ page }) => {
  await open(page, WATCH);
  await sync(page, input({ on: ['intro'] }));
  await add(page, INTRO);
  await expect.poll(() => clicks(page)).toEqual({ 'player-skip-intro': 1 });
  const toggle = (hidden: boolean) =>
    page.evaluate((h) => {
      const button = document.querySelector<HTMLElement>('[data-uia="player-skip-intro"]');
      if (button) button.style.display = h ? 'none' : '';
      document.getElementById('overlay')?.append(document.createElement('i'));
    }, hidden);
  await toggle(true);
  await settle(page);
  await toggle(false);
  await expect.poll(() => clicks(page)).toEqual({ 'player-skip-intro': 2 });
});

test('a hidden or zero-size button is not pressed', async ({ page }) => {
  await open(page, WATCH);
  await sync(page, input({ on: ['intro', 'recap'], now: true }));
  await page.evaluate(() => {
    const w = window as unknown as { addButton: (u: string) => void };
    w.addButton('player-skip-intro');
    w.addButton('player-skip-recap');
    const hide: [string, string][] = [
      ['player-skip-intro', 'display:none'],
      ['player-skip-recap', 'width:0;height:0;padding:0;border:0'],
    ];
    for (const [uia, css] of hide) {
      const element = document.querySelector<HTMLElement>(`[data-uia="${uia}"]`);
      if (element) element.style.cssText = css;
    }
  });
  await settle(page);
  expect(await clicks(page)).toEqual({});
});

test('turning a switch on presses a button that is already shown', async ({ page }) => {
  await open(page, WATCH);
  await sync(page, input({ on: ['recap'] }));
  await add(page, INTRO);
  await settle(page);
  expect(await clicks(page)).toEqual({});
  await sync(page, input({ on: ['recap', 'intro'] }));
  await expect.poll(() => clicks(page)).toEqual({ 'player-skip-intro': 1 });
});

test('the hotkey presses a visible button with all switches off, once', async ({ page }) => {
  await open(page, WATCH);
  await sync(page, input({}));
  await add(page, RECAP);
  await settle(page);
  expect(await clicks(page)).toEqual({});
  await sync(page, input({ now: true }));
  expect(await clicks(page)).toEqual({ 'player-skip-recap': 1 });
  await sync(page, input({ now: false }));
  await add(page, INTRO);
  await settle(page);
  await sync(page, input({ now: false }));
  expect(await clicks(page)).toEqual({ 'player-skip-recap': 1 });
});

test('the hotkey presses a button again that was hidden and shown with nothing watching', async ({
  page,
}) => {
  await open(page, WATCH);
  await add(page, RECAP);
  await sync(page, input({ now: true }));
  const display = (value: string) =>
    page.evaluate((v) => {
      const button = document.querySelector<HTMLElement>('[data-uia="player-skip-recap"]');
      if (button) button.style.display = v;
    }, value);
  await display('none');
  await display('');
  await sync(page, input({ now: true }));
  expect(await clicks(page)).toEqual({ 'player-skip-recap': 2 });
});

test('leaving the title without a reload stops watching', async ({ page }) => {
  await open(page, WATCH);
  await sync(page, input({ on: ['intro'] }));
  await page.evaluate(() => history.pushState(null, '', '/browse'));
  await add(page, INTRO);
  await settle(page);
  expect(await clicks(page)).toEqual({});
});

test('an input that is no object stops watching', async ({ page }) => {
  await open(page, WATCH);
  await sync(page, input({ on: ['intro'] }));
  await sync(page, 'x');
  await add(page, INTRO);
  await settle(page);
  expect(await clicks(page)).toEqual({});
});

test('the hotkey with no button presses nothing, and a later button is left alone', async ({
  page,
}) => {
  await open(page, WATCH);
  await sync(page, input({ now: true }));
  await sync(page, input({ now: false }));
  await add(page, INTRO);
  await settle(page);
  expect(await clicks(page)).toEqual({});
});

test('an inactive page presses nothing', async ({ page }) => {
  await open(page, WATCH);
  await sync(page, input({ on: KINDS, now: true, active: false }));
  await add(page, INTRO);
  await settle(page);
  expect(await clicks(page)).toEqual({});
  await sync(page, input({ on: KINDS, active: true }));
  await expect.poll(() => clicks(page)).toEqual({ 'player-skip-intro': 1 });
});

test('browsing presses nothing', async ({ page }) => {
  await open(page, '/browse');
  await sync(page, input({ on: KINDS, now: true }));
  await add(page, INTRO);
  await settle(page);
  expect(await clicks(page)).toEqual({});
});

test('moving from browse to a title without a reload starts watching', async ({ page }) => {
  await open(page, '/browse');
  await sync(page, input({ on: ['intro'] }));
  await page.evaluate(() => history.pushState(null, '', '/watch/80100172'));
  await add(page, INTRO);
  await expect.poll(() => clicks(page)).toEqual({ 'player-skip-intro': 1 });
});

for (const broken of ['ads-info-container', 'player-skip-intro']) {
  test(`a failing selector (${broken}) presses nothing and the sync still answers`, async ({
    page,
  }) => {
    await open(page, WATCH);
    await page.evaluate((needle) => {
      const all = document.querySelectorAll.bind(document);
      const one = document.querySelector.bind(document);
      const guard = (selector: string) => {
        if (selector.includes(needle)) throw new Error('broken selector');
      };
      document.querySelectorAll = ((selector: string) => {
        guard(selector);
        return all(selector);
      }) as typeof document.querySelectorAll;
      document.querySelector = ((selector: string) => {
        guard(selector);
        return one(selector);
      }) as typeof document.querySelector;
    }, broken);
    expect(await sync(page, input({ on: KINDS, now: true }))).toEqual(LANDSCAPE);
    await add(page, INTRO);
    await settle(page);
    expect(await clicks(page)).toEqual({});
    expect(await sync(page, input({ on: KINDS }))).toEqual(LANDSCAPE);
  });
}

test('every sync answers landscape, also for malformed input', async ({ page }) => {
  await open(page, WATCH);
  for (const value of [input({}), input({ on: KINDS }), null, 'x', { skip: 3 }, {}]) {
    expect(await sync(page, value)).toEqual(LANDSCAPE);
  }
});

test('a malformed skip switches everything off', async ({ page }) => {
  await open(page, WATCH);
  await sync(page, { ...input({ on: KINDS }), skip: { intro: true } });
  await add(page, INTRO);
  await settle(page);
  expect(await clicks(page)).toEqual({});
});

test('other hosts get no bridge answer', async ({ page }) => {
  await open(page, WATCH, 'https://example.com');
  expect(await sync(page, input({ on: KINDS, now: true }))).toBeNull();
});
