// The home page: service tiles, the first-start notice and own pages as tiles.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { resizeWindow } from './desktop';
import { freshProfile, launch } from './app';

const SERVICE_NAMES = [
  'YouTube',
  'YouTube Shorts',
  'TikTok',
  'Twitch',
  'Netflix',
  'Prime Video',
  'Disney+',
  'RTL+',
  'Crunchyroll',
  'Apple TV',
];

test('shows one tile per service and a tile to add a page', async () => {
  const app = await launch(freshProfile());
  try {
    await app.home.locator('#notice-ok').click();
    const tiles = app.home.locator('#tiles > li');
    await expect(tiles).toHaveCount(SERVICE_NAMES.length + 1);
    const columns = await app.home.evaluate(
      () =>
        getComputedStyle(document.getElementById('tiles') as HTMLElement).gridTemplateColumns.split(
          ' ',
        ).length,
    );
    expect(columns).toBe(4);
    resizeWindow(app.pid, 320, 180);
    await expect
      .poll(() =>
        app.home.evaluate(
          () =>
            getComputedStyle(
              document.getElementById('tiles') as HTMLElement,
            ).gridTemplateColumns.split(' ').length,
        ),
      )
      .toBe(3);
    for (const name of SERVICE_NAMES) {
      await expect(
        app.home.locator('#tiles').getByRole('button', { name, exact: true }),
      ).toBeVisible();
    }
  } finally {
    await app.stop();
  }
});

test('the WebView2 notice is shown once', async () => {
  const profile = freshProfile();
  const first = await launch(profile);
  try {
    await expect(first.home.locator('#notice')).toBeVisible();
    await first.home.locator('#notice-ok').click();
    await expect(first.home.locator('#notice')).toBeHidden();
  } finally {
    await first.stop();
  }
  const second = await launch(profile);
  try {
    await expect(second.home.locator('#tiles > li').first()).toBeVisible();
    await expect(second.home.locator('#notice')).toBeHidden();
  } finally {
    await second.stop();
  }
});

test('the notice lies over the tiles, which wait for OK', async () => {
  const app = await launch(freshProfile());
  try {
    await expect(app.home.locator('#notice-ok')).toBeFocused();
    const area = app.home.locator('.tiles-area');
    await expect.poll(() => area.evaluate((element) => (element as HTMLElement).inert)).toBe(true);
    const tile = app.home.locator('#tiles > li').first();
    const before = await tile.boundingBox();
    if (!before) throw new Error('the tile has no box');
    // A click where YouTube's tile is reaches the notice's ground.
    const onTile = await app.home.evaluate(
      ([x, y]) => document.elementFromPoint(x, y)?.closest('#tiles') !== null,
      [before.x + before.width / 2, before.y + before.height / 2] as const,
    );
    expect(onTile).toBe(false);

    await app.bar.locator('#settings').click();
    await expect(app.home.locator('#language')).toBeFocused();
    await app.home.locator('#settings-done').click();
    await expect(app.home.locator('#notice')).toBeVisible();
    await expect(app.home.locator('#notice-ok')).toBeFocused();

    await app.home.locator('#notice-ok').click();
    await expect.poll(() => area.evaluate((element) => (element as HTMLElement).inert)).toBe(false);
    expect(await tile.boundingBox()).toEqual(before);
  } finally {
    await app.stop();
  }
});

test('all eleven tiles fit the default 480 × 270 overlay without scrolling', async () => {
  const app = await launch(freshProfile());
  try {
    // A fresh profile opens the overlay at its default 480 × 270.
    await app.home.locator('#notice-ok').click();
    await expect(app.home.locator('#tiles > li')).toHaveCount(SERVICE_NAMES.length + 1);
    await expect
      .poll(() =>
        app.home.evaluate(() => {
          const area = document.querySelector('.tiles-area') as HTMLElement;
          const page = document.getElementById('home') as HTMLElement;
          return [
            innerWidth,
            innerHeight,
            area.scrollHeight <= area.clientHeight,
            page.scrollHeight <= page.clientHeight,
          ];
        }),
      )
      .toEqual([480, 270, true, true]);
  } finally {
    await app.stop();
  }
});

test('the light follows the pointer over a tile', async () => {
  const app = await launch(freshProfile());
  try {
    await app.home.locator('#notice-ok').click();
    const item = app.home.locator('#tiles > li').nth(1);
    const box = await item.boundingBox();
    if (!box) throw new Error('the tile has no box');
    await app.home.mouse.move(box.x + box.width * 0.75, box.y + box.height * 0.5);
    await expect
      .poll(() =>
        item.evaluate((element) => parseFloat(element.style.getPropertyValue('--light-x'))),
      )
      .toBeGreaterThan(60);
  } finally {
    await app.stop();
  }
});

test('an own page becomes a tile, survives a restart and can be removed', async () => {
  const profile = freshProfile();
  const first = await launch(profile);
  const home = first.home;
  try {
    await home.locator('#notice-ok').click();
    await home.locator('.tile-add').click();
    await home.locator('#tile-name').fill('My page');
    await home.locator('#tile-url').fill('not a url');
    await home.locator('#tile-save').click();
    await expect(home.locator('#tile-error')).not.toBeEmpty();
    await home.locator('#tile-url').fill('example.com');
    await home.locator('#tile-save').click();
    const tile = home.getByRole('button', { name: 'My page', exact: true });
    await expect(tile).toBeVisible();
    await expect(tile).toBeFocused();
    expect(await home.locator('#tiles-area').evaluate((area) => (area as HTMLElement).inert)).toBe(
      false,
    );
  } finally {
    await first.stop();
  }
  const saved = readFileSync(path.join(profile.dataDir, 'settings.json'), 'utf8');
  expect(saved).toContain('https://example.com/');

  const second = await launch(profile);
  try {
    const tile = second.home.locator('li.custom');
    await expect(tile).toHaveCount(1);
    await tile.locator('.tile-more').click();
    await tile.locator('.tile-menu button').last().click();
    await expect(second.home.locator('li.custom')).toHaveCount(0);
  } finally {
    await second.stop();
  }
});

test('the add-page form lies over the tiles and leaves them as they are', async () => {
  const app = await launch(freshProfile());
  const home = app.home;
  try {
    await home.locator('#notice-ok').click();
    const tile = home.locator('#tiles > li').first();
    const before = await tile.boundingBox();
    await home.locator('.tile-add').click();
    await expect(home.locator('#tile-form')).toBeVisible();
    expect(await tile.boundingBox()).toEqual(before);
    expect(await home.locator('#tiles-area').evaluate((area) => (area as HTMLElement).inert)).toBe(
      true,
    );
    const form = await home.locator('#tile-form').boundingBox();
    const width = await home.evaluate(() => innerWidth);
    expect(Math.abs((form?.x ?? 0) * 2 + (form?.width ?? 0) - width)).toBeLessThan(2);
    await home.locator('#tile-cancel').click();
    await expect(home.locator('#tile-form')).toBeHidden();
    expect(await home.locator('#tiles-area').evaluate((area) => (area as HTMLElement).inert)).toBe(
      false,
    );
  } finally {
    await app.stop();
  }
});

test('Escape or a click on the dimmed ground closes the add-page card like Cancel', async () => {
  const app = await launch(freshProfile());
  const home = app.home;
  try {
    await home.locator('#notice-ok').click();
    const ground = home.locator('#tile-form-ground');
    await home.locator('.tile-add').click();
    await home.locator('#tile-name').fill('Not saved');
    await home.keyboard.press('Escape');
    await expect(ground).toBeHidden();
    await expect(home.locator('.tile-add')).toBeFocused();
    await home.locator('.tile-add').click();
    // A click on the card itself keeps it open, and Escape still reaches it afterwards.
    await home.locator('#tile-form').click({ position: { x: 5, y: 5 } });
    await expect(ground).toBeVisible();
    await home.keyboard.press('Escape');
    await expect(ground).toBeHidden();
    await home.locator('.tile-add').click();
    const box = await ground.boundingBox();
    const corner = { x: (box?.x ?? 0) + 4, y: (box?.y ?? 0) + (box?.height ?? 0) - 4 };
    // A selection dragged out of a field and released on the ground is no click on it.
    const field = await home.locator('#tile-name').boundingBox();
    await home.mouse.move((field?.x ?? 0) + 10, (field?.y ?? 0) + 10);
    await home.mouse.down();
    await home.mouse.move(corner.x, corner.y, { steps: 4 });
    await home.mouse.up();
    await expect(ground).toBeVisible();
    await home.mouse.click(corner.x, corner.y);
    await expect(ground).toBeHidden();
    await expect(home.locator('li.custom')).toHaveCount(0);
  } finally {
    await app.stop();
  }
});

test('renaming an own page uses the same card and gives the focus back to its tile', async () => {
  const app = await launch(freshProfile());
  const home = app.home;
  try {
    await home.locator('#notice-ok').click();
    await home.locator('.tile-add').click();
    await home.locator('#tile-name').fill('Old name');
    await home.locator('#tile-url').fill('example.com');
    await home.locator('#tile-save').click();
    const item = home.locator('li.custom');
    await item.locator('.tile-more').click();
    await item.locator('.tile-menu button').first().click();
    await expect(home.locator('#tile-form')).toBeVisible();
    await expect(home.locator('#tile-url')).toBeDisabled();
    await home.locator('#tile-name').fill('New name');
    await home.locator('#tile-save').click();
    const tile = home.getByRole('button', { name: 'New name', exact: true });
    await expect(tile).toBeFocused();
    expect(await home.locator('#tiles-area').evaluate((area) => (area as HTMLElement).inert)).toBe(
      false,
    );
  } finally {
    await app.stop();
  }
});

test('a tile opens its page over the home page and it reopens on start', async () => {
  const profile = freshProfile();
  const first = await launch(profile);
  try {
    await first.home.locator('#notice-ok').click();
    await first.home.locator('.tile-add').click();
    await first.home.locator('#tile-name').fill('Example');
    await first.home.locator('#tile-url').fill('https://example.com/');
    await first.home.locator('#tile-save').click();
    await first.home.getByRole('button', { name: 'Example', exact: true }).click();
    await expect
      .poll(() => first.pages().some((p) => p.url().startsWith('https://example.com')))
      .toBe(true);
  } finally {
    await first.stop();
  }
  const second = await launch(profile);
  try {
    await expect
      .poll(() => second.pages().some((p) => p.url().startsWith('https://example.com')))
      .toBe(true);
  } finally {
    await second.stop();
  }
});

test('the YouTube Shorts tile opens the Shorts with the auto mode on', async () => {
  const profile = freshProfile();
  const app = await launch(profile);
  try {
    // Real YouTube is never contacted: the new service page gets an empty answer.
    const requested: string[] = [];
    const context = app.browser.contexts()[0];
    if (!context) throw new Error('no browser context to guard YouTube');
    await context.route('https://www.youtube.com/**', (route) => {
      requested.push(route.request().url());
      return route.fulfill({ body: '<title>Shorts</title>', contentType: 'text/html' });
    });
    await app.home.locator('#notice-ok').click();
    await expect(app.bar.locator('#shorts')).toHaveAttribute('aria-pressed', 'false');
    await app.home.getByRole('button', { name: 'YouTube Shorts', exact: true }).click();
    await expect.poll(() => requested).toContain('https://www.youtube.com/shorts');
    await expect(app.bar.locator('#shorts')).toHaveAttribute('aria-pressed', 'true');
    const service = app.pages().find((page) => page.url().startsWith('https://www.youtube.com'));
    expect(await service?.evaluate(() => '__floawty' in window)).toBe(true);
  } finally {
    await app.stop();
  }
  const saved = JSON.parse(readFileSync(path.join(profile.dataDir, 'settings.json'), 'utf8')) as {
    shorts: { auto: boolean };
    lastService: { id: string };
  };
  expect(saved.shorts.auto).toBe(true);
  expect(saved.lastService.id).toBe('youtube-shorts');
});

test('window commands keep working while a service is open', async () => {
  const app = await launch(freshProfile());
  try {
    await app.home.evaluate(() =>
      window.__TAURI_INTERNALS__.invoke('open_service', {
        service: { id: 'example', url: 'https://example.com/', allowedDomains: ['example.com'] },
      }),
    );
    await expect
      .poll(() => app.pages().some((p) => p.url().startsWith('https://example.com')))
      .toBe(true);
    for (let switches = 0; switches < 2; switches += 1) {
      await app.home.evaluate(() => window.__TAURI_INTERNALS__.invoke('toggle_mode'));
    }
    await expect(app.home.locator('#about')).toContainText('floawty');
  } finally {
    await app.stop();
  }
});
