// Adapter test: the Prime Video script presses the player's own series buttons, found by React fibers and stores.
import { expect, test, type Page } from '@playwright/test';
import {
  CARD,
  CONTROLS,
  INTRO,
  KINDS,
  NEXT_TITLE,
  NEXT_UP,
  STILL_WATCHING,
  STORES,
  clicks,
  element,
  fixture,
  input,
  open,
  settle,
  sync,
  type Kind,
} from './prime-helpers';

for (const { kind, name, show } of CONTROLS) {
  test(`switch "${kind}" presses ${name} once, also shown after the start`, async ({ page }) => {
    await open(page);
    await sync(page, input({ on: [kind] }));
    await show(page);
    await expect.poll(() => clicks(page)).toEqual({ [name]: 1 });
    await settle(page);
    expect(await clicks(page)).toEqual({ [name]: 1 });
  });

  test(`${name} (${kind}) is left alone with its switch off`, async ({ page }) => {
    await open(page);
    await sync(page, input({ on: KINDS.filter((other) => other !== kind) }));
    await show(page);
    await settle(page);
    expect(await clicks(page)).toEqual({});
  });

  test(`${name} (${kind}) is pressed by the hotkey with all switches off`, async ({ page }) => {
    await open(page);
    await sync(page, input({}));
    await show(page);
    await settle(page);
    expect(await clicks(page)).toEqual({});
    await sync(page, input({ now: true }));
    expect(await clicks(page)).toEqual({ [name]: 1 });
  });
}

test('turning a switch on presses a control that is already shown', async ({ page }) => {
  await open(page);
  await sync(page, input({ on: ['recap'] }));
  await INTRO.show(page);
  await settle(page);
  expect(await clicks(page)).toEqual({});
  await sync(page, input({ on: ['recap', 'intro'] }));
  await expect.poll(() => clicks(page)).toEqual({ skip: 1 });
});

test('a skip button that stays after the click is pressed once', async ({ page }) => {
  await open(page);
  await sync(page, input({ on: ['intro'] }));
  await INTRO.show(page);
  await expect.poll(() => clicks(page)).toEqual({ skip: 1 });
  await fixture(page, 'relabel', 'skip', 'Intro überspringen');
  await sync(page, input({ on: ['intro'] }));
  await settle(page);
  expect(await clicks(page)).toEqual({ skip: 1 });
});

test('both React fiber keys are read', async ({ page }) => {
  await open(page);
  await sync(page, input({ on: ['recap'] }));
  await fixture(page, 'addSkip', {
    name: 'skip',
    label: 'Weiter',
    element: element('RECAP'),
    key: '__reactFiber$test',
  });
  await expect.poll(() => clicks(page)).toEqual({ skip: 1 });
});

test('a class instance props decide over the fiber memoized props', async ({ page }) => {
  await open(page);
  await sync(page, input({ on: ['recap'] }));
  await fixture(page, 'addSkip', {
    name: 'skip',
    label: 'Weiter',
    element: element('RECAP'),
    instance: true,
    memoized: { element: element('INTRO') },
  });
  await expect.poll(() => clicks(page)).toEqual({ skip: 1 });
});

test('a stale alternate disagreeing with the fiber leaves the button alone', async ({ page }) => {
  await open(page);
  await sync(page, input({ on: KINDS, now: true }));
  await fixture(page, 'addSkip', {
    name: 'skip',
    label: 'Zusammenfassung überspringen',
    element: element('RECAP'),
    alternate: element('INTRO'),
  });
  await settle(page);
  await sync(page, input({ on: KINDS, now: true }));
  expect(await clicks(page)).toEqual({});
});

test('an element type that is no series kind is never pressed, the hotkey included', async ({
  page,
}) => {
  await open(page);
  await sync(page, input({ on: KINDS, now: true }));
  await fixture(page, 'addSkip', {
    name: 'skip',
    label: 'Intro überspringen',
    element: element('OTHER'),
  });
  await settle(page);
  await sync(page, input({ on: KINDS, now: true }));
  expect(await clicks(page)).toEqual({});
});

test('an element six fibers up is still read', async ({ page }) => {
  await open(page);
  await sync(page, input({ on: ['intro'] }));
  await fixture(page, 'addSkip', {
    name: 'skip',
    label: 'Weiter',
    element: element('INTRO'),
    level: 6,
  });
  await expect.poll(() => clicks(page)).toEqual({ skip: 1 });
});

test('an element out of reach is not read, so only the label counts', async ({ page }) => {
  await open(page);
  await sync(page, input({ on: ['intro'] }));
  await fixture(page, 'addSkip', {
    name: 'far',
    label: 'Weiter',
    element: element('INTRO'),
    level: 9,
  });
  await settle(page);
  expect(await clicks(page)).toEqual({});
});

const LABELS: { label: string; on: Kind; pressed: boolean }[] = [
  { label: 'Zusammenfassung überspringen', on: 'recap', pressed: true },
  { label: 'Rückblick überspringen', on: 'recap', pressed: true },
  { label: 'Skip Recap', on: 'recap', pressed: true },
  { label: 'Intro überspringen', on: 'intro', pressed: true },
  { label: 'Skip Intro', on: 'intro', pressed: true },
  { label: 'Weiter', on: 'intro', pressed: false },
  { label: 'Werbung überspringen', on: 'intro', pressed: false },
  { label: 'Skip ad', on: 'recap', pressed: false },
  { label: 'Anzeige überspringen', on: 'recap', pressed: false },
  { label: 'Werbung: Intro überspringen', on: 'intro', pressed: false },
  { label: 'Recap', on: 'recap', pressed: false },
  { label: 'Intro', on: 'intro', pressed: false },
];

for (const { label, on, pressed } of LABELS) {
  test(`with no element prop the label "${label}" ${pressed ? 'is pressed' : 'presses nothing'}`, async ({
    page,
  }) => {
    await open(page);
    await sync(page, pressed ? input({ on: [on] }) : input({ on: KINDS, now: true }));
    await fixture(page, 'addSkip', { name: 'skip', label });
    await settle(page);
    expect(await clicks(page)).toEqual(pressed ? { skip: 1 } : {});
  });
}

test('a button with no fiber falls back to its text', async ({ page }) => {
  await open(page);
  await sync(page, input({ on: ['intro'] }));
  await fixture(page, 'addSkip', { name: 'skip', text: 'Intro überspringen', plain: true });
  await expect.poll(() => clicks(page)).toEqual({ skip: 1 });
});

test('the label only passes its own switch', async ({ page }) => {
  await open(page);
  await sync(page, input({ on: ['credits'] }));
  await fixture(page, 'addSkip', { name: 'skip', label: 'Intro überspringen' });
  await settle(page);
  expect(await clicks(page)).toEqual({});
});

test('the bar buttons are never pressed, whatever their label', async ({ page }) => {
  await open(page);
  await sync(page, input({ on: KINDS, now: true }));
  const bar = ['skip-forward', 'skip-backward', 'next-episode'];
  for (const id of bar) {
    await fixture(page, 'addSkip', {
      name: id,
      id: `atvwebplayersdk-${id}-button`,
      label: 'Intro überspringen',
      element: element('INTRO'),
    });
  }
  await fixture(page, 'addPlain', {
    name: 'watch-credits',
    id: 'atvwebplayersdk-watch-credits-button',
  });
  await fixture(page, 'addPlain', {
    name: 'hide',
    className: 'atvwebplayersdk-nextupcardhide-button',
    wrapper: 'atvwebplayersdk-nextupcard-wrapper',
  });
  await settle(page);
  await sync(page, input({ on: KINDS, now: true }));
  expect(await clicks(page)).toEqual({});
});

test('a hidden or zero-sized skip button is not pressed', async ({ page }) => {
  await open(page);
  await sync(page, input({ on: KINDS, now: true }));
  await INTRO.show(page);
  await fixture(page, 'hideNamed', 'skip');
  await fixture(page, 'addSkip', { name: 'flat', label: 'Intro überspringen', size: false });
  await settle(page);
  await sync(page, input({ on: KINDS, now: true }));
  expect(await clicks(page)).toEqual({});
});

const CARDS: { name: string; patch: (page: Page) => Promise<void> }[] = [
  { name: 'a movie', patch: (page) => fixture(page, 'setPath', [...NEXT_TITLE, 'type'], 'MOVIE') },
  {
    name: 'another series',
    patch: (page) =>
      fixture(page, 'setPath', [...NEXT_TITLE, 'autoplaySettings', 'inSameSeries'], false),
  },
  {
    name: 'an inSameSeries that is not a boolean',
    patch: (page) =>
      fixture(page, 'setPath', [...NEXT_TITLE, 'autoplaySettings', 'inSameSeries'], 'true'),
  },
  { name: 'no nextTitleInfo', patch: (page) => fixture(page, 'setPath', NEXT_TITLE, null) },
  {
    name: 'no nextTitle store',
    patch: (page) => fixture(page, 'unsetPath', [...STORES, 'nextTitle']),
  },
  { name: 'no stores', patch: (page) => fixture(page, 'unsetPath', STORES) },
];

for (const { name, patch } of CARDS) {
  test(`the next-up card is not pressed for ${name}, the hotkey included`, async ({ page }) => {
    await open(page);
    await sync(page, input({ on: KINDS, now: true }));
    await patch(page);
    await CARD.show(page);
    await NEXT_UP.show(page);
    await settle(page);
    await sync(page, input({ on: KINDS, now: true }));
    expect(await clicks(page)).toEqual({});
  });
}

test('the still-watching modal needs areYouStillWatchingShowing to be true', async ({ page }) => {
  await open(page);
  await sync(page, input({ on: KINDS, now: true }));
  await fixture(page, 'addStillWatching');
  await settle(page);
  await sync(page, input({ on: KINDS, now: true }));
  expect(await clicks(page)).toEqual({});
  await fixture(page, 'setPath', STILL_WATCHING, 'yes');
  await sync(page, input({ on: KINDS, now: true }));
  expect(await clicks(page)).toEqual({});
});

test('a still-watching modal outside the player is left alone', async ({ page }) => {
  await open(page);
  await sync(page, input({ on: KINDS, now: true }));
  await fixture(page, 'setPath', STILL_WATCHING, true);
  await fixture(page, 'addStillWatching', { inside: 'outside' });
  await settle(page);
  await sync(page, input({ on: KINDS, now: true }));
  expect(await clicks(page)).toEqual({});
});
