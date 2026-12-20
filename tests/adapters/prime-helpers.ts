// Shared helpers of the Prime Video skip adapter tests: open the fixture, sync, press counts, controls.
import { existsSync } from 'node:fs';
import path from 'node:path';
import type { Page } from '@playwright/test';

const ROOT = path.join(import.meta.dirname, '..', '..');
const ORIGIN = 'https://www.primevideo.com';
const DETAIL = '/detail/B0TEST0000';
const SETTLE_MS = 450;
export const LANDSCAPE = { aspect: 'landscape', problems: [] };

export type Kind = 'intro' | 'recap' | 'credits' | 'stillWatching' | 'ad';
export const KINDS: Kind[] = ['intro', 'recap', 'credits', 'stillWatching', 'ad'];
export const SERIES = KINDS.filter((kind) => kind !== 'ad');

export interface Options {
  on?: Kind[];
  now?: boolean;
}

export function input({ on = [], now = false }: Options) {
  return {
    shorts: { auto: false, pauseSeconds: 1, holdOnHover: true },
    hover: false,
    active: true,
    videoOnly: false,
    skip: Object.fromEntries(KINDS.map((kind) => [kind, on.includes(kind)])),
    skipNow: now,
  };
}

export async function open(page: Page, origin = ORIGIN): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const script = path.join(ROOT, 'dist', 'page', 'prime.js');
  if (!existsSync(script)) throw new Error(`${script} is missing: run npm run build:ui`);
  await page.addInitScript({ path: script });
  await page.route(`${origin}/**`, (route) =>
    route.fulfill({
      path: path.join(ROOT, 'test', 'fixtures', 'prime', 'player.html'),
      contentType: 'text/html',
    }),
  );
  await page.goto(origin + DETAIL);
  return errors;
}

export function sync(page: Page, value: unknown): Promise<unknown> {
  return page.evaluate(
    (arg) =>
      (window as unknown as { __floawty: { sync: (v: unknown) => unknown } }).__floawty.sync(arg),
    value,
  );
}

/** Calls one of the fixture's helpers (window.addSkip, window.setPath, ...). */
export function fixture(page: Page, name: string, ...args: unknown[]): Promise<void> {
  return page.evaluate(
    ([fn, list]) => {
      const helpers = window as unknown as Record<string, (...a: unknown[]) => void>;
      helpers[fn as string]?.(...(list as unknown[]));
    },
    [name, args] as const,
  );
}

export function clicks(page: Page): Promise<Record<string, number>> {
  return page.evaluate(() => ({ ...(window as unknown as { clicks: object }).clicks }));
}

export const settle = (page: Page) => page.waitForTimeout(SETTLE_MS);
export const element = (elementType: string) => ({ elementType, startTimecodeMs: 0, show: true });
export const STORES = ['stores'];
export const AD_BREAK = [...STORES, 'adPlayback', 'currentAdBreakInfo'];
export const AD_CLIP = [...STORES, 'adPlayback', 'currentAdClipInfo'];
export const STILL_WATCHING = [...STORES, 'nextTitle', 'areYouStillWatchingShowing'];
export const NEXT_TITLE = [...STORES, 'nextTitle', 'nextTitleInfo'];

export interface Control {
  kind: Kind;
  name: string;
  show: (page: Page) => Promise<void>;
}

export const INTRO: Control = {
  kind: 'intro',
  name: 'skip',
  show: (page) =>
    fixture(page, 'addSkip', {
      name: 'skip',
      label: 'Intro überspringen',
      element: element('INTRO'),
    }),
};
export const RECAP: Control = {
  kind: 'recap',
  name: 'skip',
  show: (page) =>
    fixture(page, 'addSkip', {
      name: 'skip',
      label: 'Zusammenfassung überspringen',
      element: element('RECAP'),
    }),
};
export const CARD: Control = {
  kind: 'credits',
  name: 'card',
  show: (page) =>
    fixture(page, 'addPlain', {
      name: 'card',
      className: 'atvwebplayersdk-nextupcard-button',
      wrapper: 'atvwebplayersdk-nextupcard-wrapper',
    }),
};
export const NEXT_UP: Control = {
  kind: 'credits',
  name: 'next-up',
  show: (page) =>
    fixture(page, 'addPlain', { name: 'next-up', id: 'atvwebplayersdk-next-up-button' }),
};
export const STILL: Control = {
  kind: 'stillWatching',
  name: 'yes',
  show: async (page) => {
    await fixture(page, 'setPath', STILL_WATCHING, true);
    await fixture(page, 'addStillWatching');
  },
};
export const CONTROLS = [INTRO, RECAP, CARD, NEXT_UP, STILL];
