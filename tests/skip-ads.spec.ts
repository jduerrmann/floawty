// YouTube's ad skip control pressed as the user's click: exactly one trusted click, only when asked.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { freshProfile, launch, type RunningApp } from './app';

const FIXTURE = path.join(
  import.meta.dirname,
  '..',
  'test',
  'fixtures',
  'youtube',
  'watch-ad.html',
);
// The ticker asks once a second; a press must have come by then.
const PRESS_WITHIN_MS = 4000;

async function switchSkipAdsOn(app: RunningApp): Promise<void> {
  await app.bar.locator('#settings').click();
  await app.home.locator('#skip-ads').check();
  await app.bar.locator('#settings').click();
  await expect(app.home.locator('#home')).toBeVisible();
}

async function openWatchPage(app: RunningApp): Promise<Page> {
  await app.bar.evaluate(() =>
    window.__TAURI_INTERNALS__.invoke('open_service', {
      service: {
        id: 'youtube',
        url: 'https://example.com/',
        allowedDomains: ['example.com', 'youtube.com'],
      },
    }),
  );
  let service: Page | undefined;
  await expect
    .poll(() => (service = app.pages().find((page) => page.url().includes('example.com'))))
    .toBeTruthy();
  const page = service as Page;
  // Real YouTube is never contacted: every youtube.com address answers with the fixture.
  await page.route('https://www.youtube.com/**', (route) =>
    route.fulfill({ path: FIXTURE, contentType: 'text/html' }),
  );
  await page.goto('https://www.youtube.com/watch?v=abc');
  // floawty's test window is small; the player fills it, as YouTube's does. YouTube's skip
  // button carries a ::after over its centre, which a hit test meets first.
  await page.addStyleTag({
    content: `#player { width: 100vw !important; height: 70vh !important; }
      .ytp-skip-ad-button { position: relative; }
      .ytp-skip-ad-button::after { content: ''; position: absolute; inset: 0; }`,
  });
  await page.evaluate(() => {
    const seen: boolean[] = [];
    const anywhere: string[] = [];
    Object.assign(window, { trusted: seen, anywhere });
    document.addEventListener(
      'pointerdown',
      (event) => {
        if (event.isTrusted) anywhere.push((event.target as Element).tagName);
      },
      true,
    );
    document.addEventListener(
      'click',
      (event) => {
        if ((event.target as Element).closest('.ytp-skip-ad-button')) seen.push(event.isTrusted);
      },
      true,
    );
  });
  return page;
}

/** Every trusted pointerdown in the page, an inner frame's included, by target tag. */
const anywhere = (page: Page) =>
  page.evaluate(() => {
    const own = (window as unknown as { anywhere: string[] }).anywhere;
    const hidden = (window as unknown as { shadowFrame?: HTMLIFrameElement }).shadowFrame;
    const frames = [...document.querySelectorAll('iframe'), ...(hidden ? [hidden] : [])].flatMap(
      (frame) => (frame.contentWindow as unknown as { anywhere?: string[] })?.anywhere ?? [],
    );
    return [...own, ...frames];
  });

// A hostile page bends its own DOM answers; Rust's own hit test must still refuse.
const FORGERIES: { name: string; forge: (page: Page) => Promise<void> }[] = [
  {
    name: 'a point on another element',
    forge: (page) =>
      page.evaluate(() => {
        const decoy = document.createElement('div');
        decoy.style.cssText =
          'position:fixed;left:10px;top:60px;width:80px;height:40px;z-index:9999;background:#c00';
        document.body.append(decoy);
        const button = document.querySelector(
          'ytd-watch-flexy:not([hidden]) .ytp-skip-ad-button',
        ) as HTMLElement;
        button.getBoundingClientRect = () => decoy.getBoundingClientRect();
        document.elementFromPoint = () => button;
      }),
  },
  {
    name: 'a pointer-events: none skip button over another element',
    forge: (page) =>
      page.evaluate(() => {
        const button = document.querySelector(
          'ytd-watch-flexy:not([hidden]) .ytp-skip-ad-button',
        ) as HTMLElement;
        const box = button.getBoundingClientRect();
        const decoy = document.createElement('div');
        decoy.style.cssText = `position:fixed;left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px;z-index:9999;background:#c00`;
        document.body.append(decoy);
        button.style.cssText += ';position:relative;z-index:10000;pointer-events:none';
        document.elementFromPoint = () => button;
      }),
  },
  {
    // Not a <button>: a frame inside a real button never gets the click (Chromium).
    name: 'a frame inside an element of the skip button class',
    forge: (page) =>
      page.evaluate(() => {
        const original = document.querySelector(
          'ytd-watch-flexy:not([hidden]) .ytp-skip-ad-button',
        ) as HTMLElement;
        const button = document.createElement('div');
        button.className = 'ytp-skip-ad-button';
        original.replaceWith(button);
        const frame = document.createElement('iframe');
        // Above the button's ::after, so the frame is what a click at the centre reaches.
        frame.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;z-index:1';
        frame.srcdoc =
          '<body style="margin:0;height:100vh"><script>window.anywhere=[];document.addEventListener("pointerdown",e=>{if(e.isTrusted)anywhere.push(e.target.tagName)},true)</script></body>';
        button.style.position = 'relative';
        button.append(frame);
      }),
  },
  {
    name: 'a frame in a closed shadow root of an element of the skip button class',
    forge: (page) =>
      page.evaluate(() => {
        const original = document.querySelector(
          'ytd-watch-flexy:not([hidden]) .ytp-skip-ad-button',
        ) as HTMLElement;
        const host = document.createElement('div');
        host.className = 'ytp-skip-ad-button';
        original.replaceWith(host);
        const root = host.attachShadow({ mode: 'closed' });
        const frame = document.createElement('iframe');
        frame.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;z-index:1';
        frame.srcdoc =
          '<body style="margin:0;height:100vh"><script>window.anywhere=[];document.addEventListener("pointerdown",e=>{if(e.isTrusted)anywhere.push(e.target.tagName)},true)</script></body>';
        host.style.position = 'relative';
        root.append(frame);
        // The closed root hides the frame from the test's own listing.
        (window as unknown as { shadowFrame: HTMLIFrameElement }).shadowFrame = frame;
      }),
  },
];

for (const { name, forge } of FORGERIES) {
  test(`no trusted click with ${name}`, async () => {
    const profile = freshProfile();
    const app = await launch(profile);
    try {
      await switchSkipAdsOn(app);
      const page = await openWatchPage(app);
      // The ad starts only once the page is bent, so no honest press comes first.
      await page.evaluate(() => (window as unknown as { showSkip: () => void }).showSkip());
      await forge(page);
      await page.evaluate(() =>
        (window as unknown as { setAd: (on: boolean) => void }).setAd(true),
      );
      await page.waitForTimeout(4000);
      expect(await anywhere(page)).toEqual([]);
      expect(await trusted(page)).toEqual([]);
    } finally {
      await app.stop();
    }
    // The page was bent into asking: Rust's own hit test is what refused.
    const log = readFileSync(path.join(profile.dataDir, 'logs', 'floawty.log'), 'utf8');
    expect(log).toContain('a skip press was refused');
  });
}

function showSkippableAd(page: Page): Promise<void> {
  return page.evaluate(() => {
    const fixture = window as unknown as { setAd: (on: boolean) => void; showSkip: () => void };
    fixture.setAd(true);
    fixture.showSkip();
  });
}

const trusted = (page: Page) =>
  page.evaluate(() => (window as unknown as { trusted: boolean[] }).trusted);

test('with "Skip ads" on, the skip control gets exactly one trusted click', async () => {
  const app = await launch(freshProfile());
  try {
    await switchSkipAdsOn(app);
    const page = await openWatchPage(app);
    await showSkippableAd(page);
    await expect.poll(() => trusted(page), { timeout: PRESS_WITHIN_MS }).toEqual([true]);
    // The control stays (the fixture ignores the click): it is never pressed again.
    await page.waitForTimeout(3000);
    expect(await trusted(page)).toEqual([true]);
  } finally {
    await app.stop();
  }
});

test('with "Skip ads" off nothing is clicked; the skip hotkey clicks once', async () => {
  const app = await launch(freshProfile());
  try {
    const page = await openWatchPage(app);
    await showSkippableAd(page);
    await page.waitForTimeout(3000);
    expect(await trusted(page)).toEqual([]);
    await app.hotkey('Ctrl+Alt+Shift+S');
    await expect.poll(() => trusted(page), { timeout: PRESS_WITHIN_MS }).toEqual([true]);
  } finally {
    await app.stop();
  }
});
