// Shared helpers of the YouTube ad skip adapter tests: open the watch fixture, sync, drive the fixture.
import type { Page } from '@playwright/test';
import { YOUTUBE, open } from './video-only-helpers';

export interface Answer {
  aspect: string;
  problems: string[];
  press?: { kind: string; x: number; y: number };
  watching?: boolean;
}

export interface Options {
  ad?: boolean;
  now?: boolean;
  videoOnly?: boolean;
  active?: boolean;
}

export function input({ ad = true, now = false, videoOnly = false, active = true }: Options = {}) {
  return {
    shorts: { auto: false, pauseSeconds: 1, holdOnHover: true },
    hover: false,
    active,
    videoOnly,
    skip: { intro: false, recap: false, credits: false, stillWatching: false, ad },
    skipNow: now,
  };
}

export function sync(page: Page, value: unknown): Promise<Answer> {
  return page.evaluate(
    (arg) =>
      (window as unknown as { __floawty: { sync: (v: unknown) => Answer } }).__floawty.sync(arg),
    value,
  );
}

/** Opens the watch fixture with a running ad whose skip control is shown. */
export async function openAd(page: Page, pathname = '/watch?v=abc'): Promise<void> {
  await open(page, YOUTUBE, 'watch-ad.html', pathname);
  await fixture(page, 'setAd', true);
  await fixture(page, 'showSkip');
}

/** Calls one of the fixture's helpers (window.showSkip, window.cover, ...). */
export function fixture(page: Page, name: string, ...args: unknown[]): Promise<void> {
  return page.evaluate(
    ([fn, list]) => {
      const helpers = window as unknown as Record<string, (...a: unknown[]) => void>;
      helpers[fn as string]?.(...(list as unknown[]));
    },
    [name, args] as const,
  );
}

/** The centre of the skip control in viewport CSS pixels. */
export function centreOfSkip(page: Page): Promise<{ x: number; y: number }> {
  return page.evaluate(() => {
    const button = document.querySelector('ytd-watch-flexy:not([hidden]) .ytp-skip-ad-button');
    if (!button) throw new Error('the skip control is missing');
    const box = button.getBoundingClientRect();
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  });
}

export function pageClicks(page: Page): Promise<number> {
  return page.evaluate(() => (window as unknown as { clicks: number }).clicks);
}
