// Adapter test: the Prime Video script's ad guard, the ad skip button, the container and its failures.
import { expect, test, type Page } from '@playwright/test';
import {
  AD_BREAK,
  AD_CLIP,
  CONTROLS,
  INTRO,
  KINDS,
  LANDSCAPE,
  SERIES,
  STORES,
  clicks,
  element,
  fixture,
  input,
  open,
  settle,
  sync,
} from './prime-helpers';

const UNREADABLE: { name: string; apply: (page: Page) => Promise<void> }[] = [
  { name: 'no stores', apply: (page) => fixture(page, 'unsetPath', STORES) },
  { name: 'no fiber', apply: (page) => fixture(page, 'dropFibers') },
  { name: 'no adPlayback', apply: (page) => fixture(page, 'unsetPath', [...STORES, 'adPlayback']) },
  { name: 'no break property', apply: (page) => fixture(page, 'unsetPath', AD_BREAK) },
  { name: 'undefined break', apply: (page) => fixture(page, 'setUndefined', AD_BREAK) },
  { name: 'no clip property', apply: (page) => fixture(page, 'unsetPath', AD_CLIP) },
  { name: 'undefined clip', apply: (page) => fixture(page, 'setUndefined', AD_CLIP) },
  {
    name: 'a second player without stores',
    apply: (page) => fixture(page, 'addContainer', { readable: false }),
  },
  {
    name: 'a second, closed player without stores',
    apply: (page) => fixture(page, 'addContainer', { readable: false, open: false }),
  },
];

for (const { name, apply } of UNREADABLE) {
  test(`an ad marker that cannot be read (${name}) presses nothing, the hotkey included`, async ({
    page,
  }) => {
    await open(page);
    await sync(page, input({ on: KINDS, now: true }));
    await apply(page);
    await INTRO.show(page);
    await settle(page);
    await sync(page, input({ on: KINDS, now: true }));
    expect(await clicks(page)).toEqual({});
  });
}

async function showAllSeries(page: Page) {
  for (const control of CONTROLS) await control.show(page);
  await fixture(page, 'addSkip', {
    name: 'recap',
    label: 'Zusammenfassung überspringen',
    element: element('RECAP'),
  });
}

const AD_MARKERS: { name: string; apply: (page: Page) => Promise<void> }[] = [
  { name: 'an ad break', apply: (page) => fixture(page, 'setPath', AD_BREAK, { id: 'break' }) },
  { name: 'an ad clip', apply: (page) => fixture(page, 'setPath', AD_CLIP, { id: 'clip' }) },
  { name: 'the ad timer', apply: (page) => fixture(page, 'addAdTimer') },
  {
    name: 'the ad skip button in its countdown',
    apply: (page) => fixture(page, 'addAdSkip', { name: 'ad', isSkippable: false }),
  },
  {
    name: 'a second player in an ad break',
    apply: (page) => fixture(page, 'addContainer', { adBreak: true }),
  },
];

for (const { name, apply } of AD_MARKERS) {
  test(`${name} blocks every series control, the hotkey included`, async ({ page }) => {
    await open(page);
    await sync(page, input({ on: SERIES, now: true }));
    await apply(page);
    await showAllSeries(page);
    await settle(page);
    await sync(page, input({ on: SERIES, now: true }));
    expect(await clicks(page)).toEqual({});
  });
}

test('lifting the ad break lets the next press through', async ({ page }) => {
  await open(page);
  await sync(page, input({ on: ['intro'] }));
  await fixture(page, 'setPath', AD_BREAK, { id: 'break' });
  await INTRO.show(page);
  await settle(page);
  expect(await clicks(page)).toEqual({});
  await fixture(page, 'setPath', AD_BREAK, null);
  await sync(page, input({ now: true }));
  expect(await clicks(page)).toEqual({ skip: 1 });
});

async function showAdSkip(page: Page, isSkippable: unknown, name = 'ad') {
  await fixture(page, 'addAdSkip', { name, isSkippable });
}

test('"Skip ads" presses the ad skip once it is skippable, and only once', async ({ page }) => {
  await open(page);
  await sync(page, input({ on: ['ad'] }));
  await showAdSkip(page, false);
  await settle(page);
  expect(await clicks(page)).toEqual({});
  await fixture(page, 'setSkippable', 'ad', true);
  await expect.poll(() => clicks(page)).toEqual({ ad: 1 });
  await fixture(page, 'relabel', 'ad', 'x');
  await sync(page, input({ on: ['ad'] }));
  await settle(page);
  expect(await clicks(page)).toEqual({ ad: 1 });
});

test('an ad skip shown again is pressed again', async ({ page }) => {
  await open(page);
  await sync(page, input({ on: ['ad'] }));
  await showAdSkip(page, true);
  await expect.poll(() => clicks(page)).toEqual({ ad: 1 });
  await fixture(page, 'removeNamed', 'ad');
  await settle(page);
  await showAdSkip(page, true);
  await expect.poll(() => clicks(page)).toEqual({ ad: 2 });
  await settle(page);
  expect(await clicks(page)).toEqual({ ad: 2 });
});

for (const value of [1, 'true', null, undefined, 0]) {
  test(`an isSkippable of ${JSON.stringify(value) ?? 'undefined'} is not pressed, the hotkey included`, async ({
    page,
  }) => {
    await open(page);
    await sync(page, input({ on: KINDS, now: true }));
    await showAdSkip(page, value);
    await settle(page);
    await sync(page, input({ on: KINDS, now: true }));
    expect(await clicks(page)).toEqual({});
  });
}

test('without "Skip ads" and the hotkey the ad skip is never pressed', async ({ page }) => {
  await open(page);
  await sync(page, input({ on: SERIES }));
  await showAdSkip(page, false);
  await fixture(page, 'setSkippable', 'ad', true);
  await settle(page);
  expect(await clicks(page)).toEqual({});
});

test('the hotkey presses a skippable ad skip, not one in its countdown', async ({ page }) => {
  await open(page);
  await sync(page, input({}));
  await showAdSkip(page, false);
  await settle(page);
  await sync(page, input({ now: true }));
  expect(await clicks(page)).toEqual({});
  await fixture(page, 'setSkippable', 'ad', true);
  await sync(page, input({ now: true }));
  expect(await clicks(page)).toEqual({ ad: 1 });
});

test('with a skippable ad and every series control, the hotkey presses only the ad skip', async ({
  page,
}) => {
  await open(page);
  await sync(page, input({}));
  await showAllSeries(page);
  await showAdSkip(page, true);
  await settle(page);
  await sync(page, input({ now: true }));
  expect(await clicks(page)).toEqual({ ad: 1 });
});

test('an ad skip whose marker cannot be read is not pressed', async ({ page }) => {
  await open(page);
  await sync(page, input({ on: KINDS, now: true }));
  await fixture(page, 'unsetPath', STORES);
  await showAdSkip(page, true);
  await settle(page);
  await sync(page, input({ on: KINDS, now: true }));
  expect(await clicks(page)).toEqual({});
});

test('nothing seeks, mutes or changes the speed of the video', async ({ page }) => {
  await open(page);
  await sync(page, input({ on: KINDS }));
  await showAdSkip(page, true);
  await settle(page);
  await fixture(page, 'removeNamed', 'ad');
  await showAllSeries(page);
  await sync(page, input({ on: KINDS, now: true }));
  await settle(page);
  expect(Object.keys(await clicks(page)).length).toBeGreaterThan(1);
  expect(await page.evaluate(() => (window as unknown as { touched: string[] }).touched)).toEqual(
    [],
  );
});

test('a player container opened after the start is noticed', async ({ page }) => {
  await open(page);
  await fixture(page, 'openPlayer', false);
  await sync(page, input({ on: ['intro'] }));
  await settle(page);
  await fixture(page, 'openPlayer', true);
  await INTRO.show(page);
  await expect.poll(() => clicks(page)).toEqual({ skip: 1 });
});

test('a player container that appears after the start is noticed', async ({ page }) => {
  await open(page);
  await fixture(page, 'removePlayer');
  await sync(page, input({ on: ['intro'] }));
  await settle(page);
  await fixture(page, 'restorePlayer');
  await INTRO.show(page);
  await expect.poll(() => clicks(page)).toEqual({ skip: 1 });
});

test('a broken selector presses nothing, raises no page error and the sync answers', async ({
  page,
}) => {
  const errors = await open(page);
  await sync(page, input({}));
  await page.evaluate(() => {
    const all = document.querySelectorAll.bind(document);
    document.querySelectorAll = ((selector: string) => {
      if (selector.includes('atvwebplayersdk')) throw new Error('broken selector');
      return all(selector);
    }) as typeof document.querySelectorAll;
  });
  expect(await sync(page, input({ on: KINDS, now: true }))).toEqual(LANDSCAPE);
  await INTRO.show(page);
  await settle(page);
  expect(await sync(page, input({ on: KINDS }))).toEqual(LANDSCAPE);
  expect(await clicks(page)).toEqual({});
  expect(errors).toEqual([]);
});

test('a throwing React fiber presses nothing and the sync still answers', async ({ page }) => {
  const errors = await open(page);
  await sync(page, input({}));
  await INTRO.show(page);
  await page.evaluate(() => {
    const button = document.querySelector('[data-name="skip"]') as unknown as Record<
      string,
      unknown
    >;
    button['__reactInternalInstance$test'] = {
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

test('the bridge answers on primevideo.com', async ({ page }) => {
  await open(page);
  expect(await sync(page, input({}))).toEqual(LANDSCAPE);
});

test('a page on an Amazon host gets no bridge answer', async ({ page }) => {
  await open(page, 'https://www.amazon.de');
  expect(await sync(page, input({ on: KINDS, now: true }))).toBeNull();
});
