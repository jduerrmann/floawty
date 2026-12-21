// The page side of floawty's bridge: one frozen `__floawty.sync`, only in the top frame.
import { hostAllowed } from './manifest';

export type Problem = 'controls-missing' | 'player-missing';

export interface Status {
  aspect: 'portrait' | 'landscape';
  problems: Problem[];
  /** Only YouTube: a press of the ad's skip control for floawty to click, at its centre. */
  press?: { kind: 'ad'; x: number; y: number };
  /** Only YouTube: on a watch page while the ad switch is on; floawty then syncs once a second. */
  watching?: boolean;
}

/** Starts the adapter on its own hosts; other hosts get a no-op so a page cannot catch the input. */
export function startBridge(
  hosts: readonly string[],
  start: () => (input: unknown) => Status,
): void {
  if (window.top !== window) return;
  const sync = hostAllowed(location.hostname, hosts) ? start() : () => null;
  Object.defineProperty(window, '__floawty', { value: Object.freeze({ sync }) });
}
