// Geometry per service: with its switches on, each service brings back its own size and opacity.
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { freshProfile, launch, type Profile, type RunningApp } from './app';

const IDS = ['a', 'b'];
const PAGE = '<!doctype html><title>page</title><p>here</p>';

async function servePages(): Promise<{ url: (id: string) => string; close: () => void }> {
  const server = createServer((_request, response) => response.end(PAGE));
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  return { url: (id) => `http://127.0.0.1:${port}/${id}`, close: () => server.close() };
}

const rect = (width: number, height: number) => ({ x: 100, y: 100, width, height });

function profileWith(url: (id: string) => string, settings: object): Profile {
  const profile = freshProfile();
  mkdirSync(profile.dataDir, { recursive: true });
  const customTiles = IDS.map((id) => ({ id, name: `Page ${id}`, url: url(id) }));
  const file = { noticeAccepted: true, customTiles, keepAwake: 'three', ...settings };
  writeFileSync(path.join(profile.dataDir, 'settings.json'), JSON.stringify(file));
  return profile;
}

interface State {
  serviceId: string | null;
  opacity: number;
}

const state = (app: RunningApp) =>
  app.home.evaluate(() => window.__TAURI_INTERNALS__.invoke('overlay_state')) as Promise<State>;

// Physical pixels, as the settings file stores them.
const width = (app: RunningApp) =>
  app.home.evaluate(() => Math.round(innerWidth * devicePixelRatio));
const bounds = (app: RunningApp) =>
  app.home.evaluate(() => [screenX, screenY, innerWidth, innerHeight].map(Math.round));

async function open(app: RunningApp, id: string): Promise<void> {
  const name = `Page ${id}`;
  await app.home.locator('.tile', { hasText: name }).waitFor();
  await app.home.evaluate((name) => {
    const tiles = [...document.querySelectorAll<HTMLButtonElement>('.tile')];
    tiles.find((tile) => tile.querySelector('.tile-name')?.textContent === name)?.click();
  }, name);
  await expect.poll(async () => (await state(app)).serviceId, { timeout: 10_000 }).toBe(id);
}

const leave = async (app: RunningApp) => {
  await app.home.evaluate(() => window.__TAURI_INTERNALS__.invoke('close_service'));
  await expect.poll(async () => (await state(app)).serviceId).toBe(null);
};

test('with size remembered, each service comes back in its own size, also when woken', async () => {
  const pages = await servePages();
  const settings = { rememberSize: true, floaty: rect(640, 360) };
  const app = await launch(
    profileWith(pages.url, { ...settings, serviceGeometry: { b: { floaty: rect(960, 540) } } }),
  );
  try {
    await open(app, 'a');
    // A first visit keeps the overlay as it is.
    await expect.poll(() => width(app)).toBe(640);
    await leave(app);
    await open(app, 'b');
    await expect.poll(() => width(app)).toBe(960);
    await leave(app);
    // Back on the tiles nothing moves.
    await app.home.waitForTimeout(500);
    expect(await width(app)).toBe(960);
    // 'a' is still awake: waking it brings its size back too.
    await open(app, 'a');
    await expect.poll(() => width(app)).toBe(640);
  } finally {
    await app.stop();
    pages.close();
  }
});

test('with every switch off, a service never changes the overlay', async () => {
  const pages = await servePages();
  const app = await launch(
    profileWith(pages.url, {
      floaty: rect(640, 360),
      serviceGeometry: { b: { floaty: rect(960, 540) } },
      serviceOpacity: { b: 0.5 },
    }),
  );
  try {
    await app.home.locator('.tile', { hasText: 'Page b' }).waitFor();
    const before = await bounds(app);
    await open(app, 'b');
    // Long enough for a recall to land, had there been one.
    await app.home.waitForTimeout(500);
    expect(await bounds(app)).toEqual(before);
    expect((await state(app)).opacity).toBe(1);
  } finally {
    await app.stop();
    pages.close();
  }
});

test('with opacity remembered, a change applies only to the open service', async () => {
  const pages = await servePages();
  const app = await launch(
    profileWith(pages.url, { rememberOpacity: true, serviceOpacity: { a: 1, b: 0.5 } }),
  );
  try {
    await open(app, 'b');
    await expect.poll(async () => (await state(app)).opacity).toBe(0.5);
    await leave(app);
    await open(app, 'a');
    await expect.poll(async () => (await state(app)).opacity).toBe(1);
    await app.home.evaluate(() => window.__TAURI_INTERNALS__.invoke('set_opacity', { value: 0.8 }));
    await leave(app);
    await open(app, 'b');
    await expect.poll(async () => (await state(app)).opacity).toBe(0.5);
    await leave(app);
    await open(app, 'a');
    await expect.poll(async () => (await state(app)).opacity).toBe(0.8);
  } finally {
    await app.stop();
    pages.close();
  }
});
