import type { AdState, Found, Kind, Pressable, Switches } from './types';

// A prompt that blocks playback comes first; the ad's own control comes last.
const PRIORITY: readonly Kind[] = ['stillWatching', 'recap', 'intro', 'credits', 'ad'];

export function anySwitch(switches: Switches): boolean {
  return PRIORITY.some((kind) => switches[kind]);
}

/** The one control to press, or none: series kinds need no ad marker, the ad kind needs one. */
export function choose<E extends Pressable>(
  found: readonly Found<E>[],
  switches: Switches,
  now: boolean,
  ad: AdState,
): Found<E> | null {
  for (const kind of PRIORITY) {
    const wanted = switches[kind] || now;
    const allowed = ad === (kind === 'ad' ? 'ad' : 'none');
    const hit = wanted && allowed ? found.find((item) => item.kind === kind) : undefined;
    if (hit) return hit;
  }
  return null;
}
