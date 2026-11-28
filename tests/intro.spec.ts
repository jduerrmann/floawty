// The brand intro: first start and new versions, then the notice or the last service.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { freshProfile, launch, type Profile } from './app';

const PACKAGE = path.join(import.meta.dirname, '..', 'package.json');
const { version: VERSION } = JSON.parse(readFileSync(PACKAGE, 'utf8')) as { version: string };
// Longer than the two seconds the intro swims, shorter than a hanging page.
const INTRO_GONE_MS = 5000;

function profileWith(settings: object): Profile {
  const profile = freshProfile();
  mkdirSync(profile.dataDir, { recursive: true });
  const text = JSON.stringify({ language: 'en', ...settings });
  writeFileSync(path.join(profile.dataDir, 'settings.json'), text);
  return profile;
}

const saved = (profile: Profile) =>
  JSON.parse(readFileSync(path.join(profile.dataDir, 'settings.json'), 'utf8')) as {
    noticeAccepted: boolean;
    introSeenVersion?: string;
  };

test('the first start greets, then the notice waits with OK focused', async () => {
  const profile = profileWith({});
  const app = await launch(profile, { introDue: true });
  try {
    const intro = app.home.locator('#intro');
    await expect(intro).toBeVisible();
    await expect(app.home.locator('#intro-skip')).toHaveText('Click to skip');
    await expect(app.home.locator('#intro-version')).toHaveText('');
    expect(saved(profile).introSeenVersion).toBe(VERSION);
    await expect(intro).toHaveCount(0, { timeout: INTRO_GONE_MS });
    await expect(app.home.locator('#notice')).toBeVisible();
    await expect(app.home.locator('#notice-ok')).toBeFocused();
  } finally {
    await app.stop();
  }
});

test('Enter ends the intro without accepting the notice', async () => {
  const profile = profileWith({});
  const app = await launch(profile, { introDue: true });
  try {
    await expect(app.home.locator('#intro')).toBeFocused();
    await app.home.keyboard.press('Enter');
    await expect(app.home.locator('#intro')).toHaveCount(0);
    await expect(app.home.locator('#notice')).toBeVisible();
    expect(saved(profile).noticeAccepted).toBe(false);
  } finally {
    await app.stop();
  }
});

test('a click ends the intro at once', async () => {
  const app = await launch(profileWith({}), { introDue: true });
  try {
    await app.home.locator('#intro').click();
    // Well below the two seconds the timer would take.
    await expect(app.home.locator('#intro')).toHaveCount(0, { timeout: 1000 });
  } finally {
    await app.stop();
  }
});

test('a new version greets with its number, then the last service opens', async () => {
  const server = createServer((_, response) => response.end('<!doctype html><p>last</p>'));
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;
  const lastService = { id: 'last', url, allowedDomains: ['127.0.0.1'] };
  const customTiles = [{ id: 'last', name: 'Last', url }];
  const profile = profileWith({
    noticeAccepted: true,
    introSeenVersion: '0.0.1',
    customTiles,
    lastService,
  });
  const app = await launch(profile, { introDue: true });
  const serviceOpen = () => app.pages().some((page) => page.url() === url);
  try {
    await expect(app.home.locator('#intro-version')).toHaveText(`Version ${VERSION}`);
    expect(serviceOpen()).toBe(false);
    await expect(app.home.locator('#intro')).toHaveCount(0, { timeout: INTRO_GONE_MS });
    await expect.poll(serviceOpen, { timeout: 15_000 }).toBe(true);
    expect(saved(profile).introSeenVersion).toBe(VERSION);
  } finally {
    await app.stop();
    server.close();
  }
});

test('a held key ending the intro never accepts the notice', async () => {
  const profile = profileWith({});
  const app = await launch(profile, { introDue: true });
  try {
    await expect(app.home.locator('#intro')).toBeFocused();
    // Trusted keydowns as Windows sends them while Enter is held, then the one keyup.
    const cdp = await app.home.context().newCDPSession(app.home);
    const enter = { key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' };
    for (const autoRepeat of [false, true, true, true]) {
      await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', autoRepeat, ...enter });
    }
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', ...enter });
    await expect(app.home.locator('#intro')).toHaveCount(0);
    await expect(app.home.locator('#notice')).toBeVisible();
    expect(saved(profile).noticeAccepted).toBe(false);
  } finally {
    await app.stop();
  }
});

test('a press on the intro ends it and still moves the window', async () => {
  test.skip(
    process.env.FLOAWTY_TEST_HIDDEN !== '1',
    'needs the hidden launcher for the drag count',
  );
  const app = await launch(profileWith({}), { introDue: true });
  try {
    await expect(app.home.locator('#intro')).toBeVisible();
    await app.point(0.5, 0.8);
    const [x, y] = await app.home.evaluate(() => [innerWidth / 2, innerHeight * 0.8]);
    await app.press(app.home, x ?? 0, y ?? 0);
    await expect.poll(async () => (await app.counts())?.drag).toBe(1);
    await expect(app.home.locator('#intro')).toHaveCount(0);
  } finally {
    await app.release();
    await app.pointAway();
    await app.stop();
  }
});

test('the settings end the intro, and the last service waits until they close', async () => {
  const server = createServer((_, response) => response.end('<!doctype html><p>last</p>'));
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;
  const lastService = { id: 'last', url, allowedDomains: ['127.0.0.1'] };
  const settings = { noticeAccepted: true, introSeenVersion: '0.0.1', lastService };
  const app = await launch(profileWith(settings), { introDue: true });
  const serviceOpen = () => app.pages().some((page) => page.url() === url);
  try {
    await expect(app.home.locator('#intro')).toBeVisible();
    // What the bar's button sends, at once: a click could come after the two seconds.
    await app.bar.evaluate(() =>
      window.__TAURI_INTERNALS__.invoke('set_settings_open', { open: true }),
    );
    await expect(app.home.locator('#intro')).toHaveCount(0);
    expect(serviceOpen()).toBe(false);
    // A new language reloads the page under the open settings.
    await app.home.locator('#language').selectOption('de');
    await expect(app.home.locator('#settings-title')).toHaveText('Einstellungen');
    await expect(app.home.locator('#intro')).toBeHidden();
    // Longer than the intro would last: nothing may open under the settings meanwhile.
    await app.home.waitForTimeout(2500);
    expect(serviceOpen()).toBe(false);
    await app.home.locator('#settings-done').click();
    await expect.poll(serviceOpen, { timeout: 15_000 }).toBe(true);
  } finally {
    await app.stop();
    server.close();
  }
});

test('the greeted version starts without the intro', async () => {
  const app = await launch(profileWith({ noticeAccepted: true }));
  try {
    await expect(app.home.locator('#tiles > li').first()).toBeVisible();
    await expect(app.home.locator('#intro')).toBeHidden();
  } finally {
    await app.stop();
  }
});

test('with animations off nothing moves', async () => {
  const app = await launch(profileWith({ animations: false }), { introDue: true });
  try {
    await expect(app.home.locator('#intro')).toBeVisible();
    const moving = await app.home.evaluate(() =>
      [...document.querySelectorAll('.intro, .intro > *')].map(
        (part) => getComputedStyle(part).animationName,
      ),
    );
    expect(moving.every((name) => name === 'none')).toBe(true);
  } finally {
    await app.stop();
  }
});

test('the intro of a new version fits a 240 × 135 window', async () => {
  const floaty = { x: 40, y: 40, width: 240, height: 135 };
  const profile = profileWith({ noticeAccepted: true, introSeenVersion: '0.0.1', floaty });
  const app = await launch(profile, { introDue: true });
  try {
    await expect(app.home.locator('#intro-version')).not.toHaveText('');
    expect(await app.home.evaluate(() => [innerWidth, innerHeight])).toEqual([240, 135]);
    // Measured once the parts have swum and risen into place, before the intro fades.
    const outside = await app.home.evaluate(async () => {
      const parts = [...document.querySelectorAll('.intro > *')];
      await Promise.all(parts.flatMap((part) => part.getAnimations().map((a) => a.finished)));
      return parts
        .filter((part) => {
          const box = part.getBoundingClientRect();
          return box.top < 0 || box.left < 0 || box.bottom > innerHeight || box.right > innerWidth;
        })
        .map((part) => part.className);
    });
    expect(outside).toEqual([]);
  } finally {
    await app.stop();
  }
});
