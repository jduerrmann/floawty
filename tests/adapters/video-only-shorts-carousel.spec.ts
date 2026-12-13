// Adapter tests: "video only" on YouTube Shorts in the carousel layout (live since 2026-12): one
// player slot over thumbnail slides, the carousel scrolls instead of the list.
import { expect, test, type Page } from '@playwright/test';
import {
  SETTLE_TIMEOUT,
  YOUTUBE,
  open,
  input,
  sync,
  covers,
  rectOf,
  box,
  centre,
  viewport,
  scrollLocked,
  CORNERS,
} from './video-only-helpers';

const openShort = (page: Page) => open(page, YOUTUBE, 'shorts-carousel.html', '/shorts/short0');
const shown = (page: Page, selector: string) =>
  page.evaluate((s) => document.querySelector(s)?.checkVisibility(), selector);

test.describe('YouTube Shorts, carousel layout', () => {
  test('video only lays the Shorts list over the page, the Short fills the window', async ({
    page,
  }) => {
    await openShort(page);
    expect(await sync(page, input(true))).toEqual({ aspect: 'portrait', problems: [] });
    for (const id of ['#shorts-container', 'ytd-shorts-carousel', '#shorts-player']) {
      expect(await rectOf(page, id)).toEqual(await viewport(page));
    }
    expect(await covers(page, '#shorts-player', CORNERS.slice(0, 3))).toEqual([true, true, true]);
    expect(await scrollLocked(page)).toBe(true);
    for (const id of ['#self-visible', '#beside-player-text', '#beside-wrapper-text']) {
      expect(await shown(page, id)).toBe(false);
    }
  });

  test("YouTube's control row and seek bar sit at the bottom, clear of floawty's bar", async ({
    page,
  }) => {
    await openShort(page);
    await sync(page, input(true));
    const { width, height } = await viewport(page);
    const bar = await box(page, '#scrubber yt-progress-bar');
    expect(bar.y + bar.height).toBeLessThanOrEqual(height);
    expect(bar.y + bar.height).toBeGreaterThan(height - 8);
    expect([bar.x, bar.width]).toEqual([0, width]);
    expect(await covers(page, '#scrubber', [await centre(page, bar)])).toEqual([true]);
    const row = await box(page, '.ytdReelVideoRendererPlayerControls');
    expect([row.x, row.width]).toEqual([0, width]);
    expect(Math.abs(row.y + row.height - bar.y)).toBeLessThanOrEqual(2);
    for (const id of ['#yt-play', '#yt-mute', '#yt-more']) {
      const button = await box(page, id);
      expect(button.y).toBeGreaterThanOrEqual(height / 2);
      expect(await covers(page, id, [await centre(page, button)])).toEqual([true]);
    }
  });

  test('on an ad Short the ad card stays visible over the video', async ({ page }) => {
    await openShort(page);
    await page.evaluate(() => document.querySelector('#ads-overlay')?.removeAttribute('hidden'));
    await sync(page, input(true));
    expect(await shown(page, '#ad-card')).toBe(true);
    const card = await box(page, '#ads-overlay');
    expect(await covers(page, '#ads-overlay', [await centre(page, card)])).toEqual([true]);
  });

  test('a wheel over the video reaches the carousel, one slide per window height', async ({
    page,
  }) => {
    await openShort(page);
    await sync(page, input(true));
    const { width, height } = await viewport(page);
    expect((await box(page, '.ytdShortsCarouselSlide:nth-child(2)')).y).toBe(height);
    await page.mouse.move(width / 2, height / 2);
    await page.mouse.wheel(0, height);
    await expect
      .poll(() => page.evaluate(() => document.querySelector('ytd-shorts-carousel')?.scrollTop))
      .toBe(height);
  });

  test("in a window smaller than YouTube's smallest Short, the Short still fills it", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 270, height: 480 });
    await openShort(page);
    await sync(page, input(true));
    for (const id of ['#carousel-player-slide', 'ytd-player', '#shorts-player']) {
      expect(await rectOf(page, id)).toEqual(await viewport(page));
    }
    const bar = await box(page, '#scrubber yt-progress-bar');
    expect(bar.y + bar.height).toBeLessThanOrEqual(480);
    expect((await box(page, '.ytdShortsCarouselSlide:nth-child(2)')).y).toBe(480);
  });

  test('the auto mode still moves on through the covered next control', async ({ page }) => {
    await openShort(page);
    await sync(page, {
      ...input(true),
      shorts: { auto: true, pauseSeconds: 0, holdOnHover: true },
    });
    await page.evaluate(() => document.querySelector('video')?.dispatchEvent(new Event('ended')));
    await expect
      .poll(() =>
        page.evaluate(() =>
          (window as unknown as { __calls: { name: string }[] }).__calls.map((c) => c.name),
        ),
      )
      .toContain('advance');
  });

  test('a YouTube dialog stays above the Shorts list', async ({ page }) => {
    await openShort(page);
    await sync(page, input(true));
    await page.evaluate(() => document.querySelector('#dialog')?.removeAttribute('hidden'));
    expect(await covers(page, '#dialog', [[0.5, 0.5]])).toEqual([true]);
  });

  test('without video only the Shorts page stays as it is', async ({ page }) => {
    await openShort(page);
    expect(await sync(page, input(false))).toEqual({ aspect: 'portrait', problems: [] });
    expect(await covers(page, '#masthead-container', [[0.5, 0.02]])).toEqual([true]);
    expect(await scrollLocked(page)).toBe(false);
  });

  test('a renamed player slide leaves the page as it is and reports the missing player', async ({
    page,
  }) => {
    await openShort(page);
    await page.evaluate(() => {
      const slide = document.querySelector('#carousel-player-slide');
      if (slide) slide.className = 'reel';
    });
    await expect
      .poll(() => sync(page, input(true)), { timeout: SETTLE_TIMEOUT })
      .toEqual({ aspect: 'portrait', problems: ['player-missing'] });
    expect(await scrollLocked(page)).toBe(false);
  });
});
