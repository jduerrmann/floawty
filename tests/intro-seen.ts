// App tests start with the tested version greeted, so the intro never covers the page under test.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const PACKAGE = path.join(import.meta.dirname, '..', 'package.json');

/** The settings text with the version greeted; `null` when the file needs no change. */
export function withIntroSeen(text: string | null, version: string): string | null {
  const settings = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  if ('introSeenVersion' in settings) return null;
  return JSON.stringify({ introSeenVersion: version, ...settings });
}

/** Marks the tested version greeted in a test's data folder, keeping what the test wrote. */
export function markIntroSeen(dataDir: string): void {
  const { version } = JSON.parse(readFileSync(PACKAGE, 'utf8')) as { version: string };
  const file = path.join(dataDir, 'settings.json');
  const text = withIntroSeen(existsSync(file) ? readFileSync(file, 'utf8') : null, version);
  if (text === null) return;
  mkdirSync(dataDir, { recursive: true });
  writeFileSync(file, text);
}
