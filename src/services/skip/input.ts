// floawty's skip input, read as untrusted data: malformed switches mean off, never on.
import type { Kind, Switches } from './types';

export interface SkipInput {
  active: boolean;
  switches: Switches;
  /** The hotkey wish of this one call; never kept. */
  now: boolean;
}

const KINDS: readonly Kind[] = ['intro', 'recap', 'credits', 'stillWatching', 'ad'];

export const NO_SWITCHES: Readonly<Switches> = {
  intro: false,
  recap: false,
  credits: false,
  stillWatching: false,
  ad: false,
};

function readSwitches(value: unknown): Switches {
  if (typeof value !== 'object' || value === null) return { ...NO_SWITCHES };
  const raw = value as Record<string, unknown>;
  if (!KINDS.every((kind) => typeof raw[kind] === 'boolean')) return { ...NO_SWITCHES };
  return {
    intro: raw['intro'] === true,
    recap: raw['recap'] === true,
    credits: raw['credits'] === true,
    stillWatching: raw['stillWatching'] === true,
    ad: raw['ad'] === true,
  };
}

/** Null when the input is not an object; a malformed field turns that part off. */
export function readSkipInput(value: unknown): SkipInput | null {
  if (typeof value !== 'object' || value === null) return null;
  const { active, skip, skipNow } = value as Record<string, unknown>;
  return { active: active === true, switches: readSwitches(skip), now: skipNow === true };
}
