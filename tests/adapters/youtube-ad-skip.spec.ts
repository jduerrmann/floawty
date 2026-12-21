// Adapter tests: the YouTube script asks floawty to press the ad's skip control as the user's click.
import { expect, test, type Page } from '@playwright/test';
import { YOUTUBE, covers, open } from './video-only-helpers';
import { centreOfSkip, fixture, input, openAd, pageClicks, sync } from './youtube-ad-helpers';

async function expectPress(page: Page, value: unknown): Promise<void> {
  const answer = await sync(page, value);
  const centre = await centreOfSkip(page);
  expect(answer.press?.kind).toBe('ad');
  expect(answer.press?.x).toBeCloseTo(centre.x, 0);
  expect(answer.press?.y).toBeCloseTo(centre.y, 0);
}

test.describe('the request', () => {
  test('a running ad with its skip control, switch on: the centre of the control', async ({
    page,
  }) => {
    await openAd(page);
    const answer = await sync(page, input());
    const centre = await centreOfSkip(page);
    expect(answer).toMatchObject({ aspect: 'landscape', problems: [], watching: true });
    expect(answer.press?.kind).toBe('ad');
    expect(Math.abs((answer.press?.x ?? 0) - centre.x)).toBeLessThanOrEqual(1);
    expect(Math.abs((answer.press?.y ?? 0) - centre.y)).toBeLessThanOrEqual(1);
  });

  test('the same control on the next sync is not requested again', async ({ page }) => {
    await openAd(page);
    expect((await sync(page, input())).press).toBeDefined();
    expect((await sync(page, input())).press).toBeUndefined();
    expect((await sync(page, input())).press).toBeUndefined();
  });

  test('a control inserted again is requested again', async ({ page }) => {
    await openAd(page);
    await sync(page, input());
    await fixture(page, 'removeSkip');
    expect((await sync(page, input())).press).toBeUndefined();
    await fixture(page, 'showSkip');
    await expectPress(page, input());
  });

  test('a control hidden and shown again is requested again', async ({ page }) => {
    await openAd(page);
    await sync(page, input());
    await fixture(page, 'hideSkip', 'display');
    expect((await sync(page, input())).press).toBeUndefined();
    await fixture(page, 'unhideSkip');
    await expectPress(page, input());
  });

  test('the answer stays within 256 characters', async ({ page }) => {
    await openAd(page);
    const answer = await sync(page, input());
    expect(answer.press).toBeDefined();
    expect(JSON.stringify(answer).length).toBeLessThanOrEqual(256);
  });
});

test.describe('the switch and the hotkey', () => {
  test('switch off, no hotkey: no request', async ({ page }) => {
    await openAd(page);
    expect((await sync(page, input({ ad: false }))).press).toBeUndefined();
  });

  test('switch off, hotkey: a request', async ({ page }) => {
    await openAd(page);
    await expectPress(page, input({ ad: false, now: true }));
  });

  test('inactive: no request, also with the hotkey', async ({ page }) => {
    await openAd(page);
    expect((await sync(page, input({ active: false, now: true }))).press).toBeUndefined();
    await expectPress(page, input());
  });

  test('input that is not floawty’s: no request', async ({ page }) => {
    await openAd(page);
    for (const value of [null, 'x', 7, {}, { active: true, skip: { ad: 'yes' } }]) {
      expect((await sync(page, value)).press).toBeUndefined();
    }
  });
});

test.describe('only a running ad with a visible control', () => {
  test('no ad-showing class: no request', async ({ page }) => {
    await openAd(page);
    await fixture(page, 'setAd', false);
    expect((await sync(page, input({ now: true }))).press).toBeUndefined();
    await fixture(page, 'setAd', true);
    await expectPress(page, input());
  });

  for (const how of ['display', 'collapse']) {
    test(`a control that is not visible (${how}): no request`, async ({ page }) => {
      await openAd(page);
      await fixture(page, 'hideSkip', how);
      expect((await sync(page, input({ now: true }))).press).toBeUndefined();
    });
  }

  test('the hidden old watch page is not asked, even when drawn', async ({ page }) => {
    await open(page, YOUTUBE, 'watch-ad.html', '/watch?v=abc');
    await fixture(page, 'setAd', true);
    await fixture(page, 'showOldPage');
    expect((await sync(page, input({ now: true }))).press).toBeUndefined();
  });

  test('survey and Premium buttons are never requested', async ({ page }) => {
    await open(page, YOUTUBE, 'watch-ad.html', '/watch?v=abc');
    await fixture(page, 'setAd', true);
    await fixture(page, 'addSurvey');
    expect((await sync(page, input({ now: true }))).press).toBeUndefined();
  });

  test('a player that cannot be read: no request, a valid status', async ({ page }) => {
    await openAd(page);
    await page.evaluate(() => {
      const original = DOMTokenList.prototype.contains;
      DOMTokenList.prototype.contains = function (token: string) {
        if (token === 'ad-showing') throw new Error('unreadable');
        return original.call(this, token);
      };
    });
    expect(await sync(page, input({ now: true }))).toMatchObject({
      aspect: 'landscape',
      problems: [],
    });
    expect((await sync(page, input({ now: true }))).press).toBeUndefined();
  });

  test('no player at all: no request, a valid status', async ({ page }) => {
    await openAd(page);
    await page.evaluate(() => document.getElementById('movie_player')?.removeAttribute('id'));
    const answer = await sync(page, input({ now: true }));
    expect(answer.press).toBeUndefined();
    expect(answer.aspect).toBe('landscape');
    expect(Array.isArray(answer.problems)).toBe(true);
  });
});

test.describe('the gates leave the mark alone', () => {
  test('a cover over the centre: no request; later, uncovered: a request', async ({ page }) => {
    await openAd(page);
    await fixture(page, 'cover');
    expect((await sync(page, input())).press).toBeUndefined();
    expect((await sync(page, input())).press).toBeUndefined();
    await fixture(page, 'uncover');
    await expectPress(page, input());
  });

  test('a pinch-zoomed page: no request', async ({ page }) => {
    await openAd(page);
    await page.evaluate(() => {
      Object.defineProperty(window.visualViewport, 'scale', { value: 2, configurable: true });
    });
    expect((await sync(page, input())).press).toBeUndefined();
    await page.evaluate(() => delete (window.visualViewport as { scale?: number }).scale);
    await expectPress(page, input());
  });
});

test.describe('video only', () => {
  test('the sync that toggles it asks nothing; the next one does', async ({ page }) => {
    await openAd(page);
    expect((await sync(page, input({ videoOnly: true }))).press).toBeUndefined();
    await expectPress(page, input({ videoOnly: true }));
  });

  test('turning it off asks nothing in that sync either', async ({ page }) => {
    await openAd(page);
    await sync(page, input({ videoOnly: true }));
    await sync(page, input({ videoOnly: true }));
    await fixture(page, 'removeSkip');
    await fixture(page, 'showSkip');
    expect((await sync(page, input({ videoOnly: false }))).press).toBeUndefined();
    await expectPress(page, input({ videoOnly: false }));
  });

  test('the control stays the element at its centre', async ({ page }) => {
    await openAd(page);
    await sync(page, input({ videoOnly: true }));
    const answer = await sync(page, input({ videoOnly: true }));
    const x = (answer.press?.x ?? 0) / (await page.evaluate(() => innerWidth));
    const y = (answer.press?.y ?? 0) / (await page.evaluate(() => innerHeight));
    expect(await covers(page, '.ytp-skip-ad-button', [[x, y]])).toEqual([true]);
  });
});

test.describe('other pages', () => {
  for (const pathname of ['/shorts/abc', '/', '/results?search_query=x', '/watch/x']) {
    test(`${pathname}: never a request, not watching`, async ({ page }) => {
      await openAd(page, pathname);
      const answer = await sync(page, input({ now: true }));
      expect(answer.press).toBeUndefined();
      expect(answer.watching).not.toBe(true);
    });
  }

  test('a watch page: watching only with the switch on', async ({ page }) => {
    await openAd(page);
    expect((await sync(page, input({ ad: false }))).watching).not.toBe(true);
    expect((await sync(page, input({ ad: true }))).watching).toBe(true);
  });

  test('another YouTube host is not watching', async ({ page }) => {
    await open(
      page,
      { ...YOUTUBE, origin: 'https://music.youtube.com' },
      'watch-ad.html',
      '/watch',
    );
    await fixture(page, 'setAd', true);
    await fixture(page, 'showSkip');
    const answer = await sync(page, input({ now: true }));
    expect(answer.press).toBeUndefined();
    expect(answer.watching).not.toBe(true);
  });
});

test.describe('the page never presses itself', () => {
  test('no click(), no click event, no seek, speed or mute', async ({ page }) => {
    await openAd(page);
    await page.evaluate(() => {
      const w = window as unknown as { calls: string[] };
      w.calls = [];
      const original = HTMLElement.prototype.click;
      HTMLElement.prototype.click = function (this: HTMLElement) {
        w.calls.push('click');
        return original.call(this);
      };
      for (const prop of ['currentTime', 'playbackRate', 'muted'] as const) {
        const descriptor = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, prop);
        Object.defineProperty(HTMLMediaElement.prototype, prop, {
          ...descriptor,
          set(value) {
            w.calls.push(prop);
            descriptor?.set?.call(this, value);
          },
        });
      }
    });
    for (let index = 0; index < 3; index += 1) {
      await sync(page, input({ now: true }));
      await sync(page, input({ videoOnly: index === 0 }));
    }
    expect(await page.evaluate(() => (window as unknown as { calls: string[] }).calls)).toEqual([]);
    expect(await pageClicks(page)).toBe(0);
  });
});
