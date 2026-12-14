// Watches the page for the service's controls and presses the chosen one; see tech-skip.
import { anySwitch } from './choose';
import { createEngine } from './engine';
import { NO_SWITCHES, readSkipInput } from './input';
import type { Pressable, SkipRules, Switches } from './types';

// Players mutate constantly; one check per window is plenty for controls that last seconds.
const COALESCE_MS = 150;

function turnedOn(before: Switches, after: Switches): boolean {
  return (Object.keys(after) as (keyof Switches)[]).some((kind) => after[kind] && !before[kind]);
}

/** Observes the rules' roots now (observing twice is harmless); false when roots() failed. */
function observeRoots(
  observer: MutationObserver,
  rules: Pick<SkipRules<Pressable>, 'roots' | 'attributes'>,
): boolean {
  const options: MutationObserverInit = { childList: true, subtree: true };
  if (rules.attributes) {
    options.attributes = true;
    options.attributeFilter = [...rules.attributes];
  }
  try {
    for (const root of rules.roots()) observer.observe(root, options);
    return true;
  } catch {
    return false;
  }
}

function isWatching(rules: Pick<SkipRules<Pressable>, 'watching'>): boolean {
  try {
    return rules.watching(location);
  } catch {
    return false;
  }
}

/** Returns `sync`, which takes floawty's input; it runs the immediate checks and keeps the watcher. */
export function createSkip<E extends Pressable>(rules: SkipRules<E>): (input: unknown) => void {
  const engine = createEngine(rules);
  let switches: Switches = { ...NO_SWITCHES };
  let active = false;
  let observer: MutationObserver | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const watching = (): boolean => isWatching(rules);
  const shouldWatch = (): boolean => active && anySwitch(switches) && watching();

  function disconnect(): void {
    engine.forget();
    observer?.disconnect();
    observer = null;
    clearTimeout(timer);
    timer = undefined;
  }

  function onMutation(): void {
    timer ??= setTimeout(() => {
      timer = undefined;
      // Shadow roots may have been drawn since the last check; a failing roots() skips this check.
      if (!shouldWatch() || !observer) disconnect();
      else if (observeRoots(observer, rules)) engine.run(switches, false);
    }, COALESCE_MS);
  }

  /** Brings the observer in line with the state; true when it was started just now. */
  function refresh(): boolean {
    if (!shouldWatch()) {
      disconnect();
      return false;
    }
    if (observer) {
      // A shadow root drawn after the last check may have brought no mutation since.
      observeRoots(observer, rules);
      return false;
    }
    const next = new MutationObserver(onMutation);
    if (!observeRoots(next, rules)) {
      next.disconnect();
      return false;
    }
    observer = next;
    return true;
  }

  // A title opens without a page load; the watcher must notice it without a sync.
  if (typeof navigation !== 'undefined') {
    navigation.addEventListener('currententrychange', () => {
      try {
        if (refresh()) engine.run(switches, false);
      } catch {
        // A page quirk must never reach the page.
      }
    });
  }

  return (raw: unknown): void => {
    // Anything that is not floawty's input switches everything off.
    const input = readSkipInput(raw) ?? { active: false, switches: { ...NO_SWITCHES }, now: false };
    const before = switches;
    switches = input.switches;
    active = input.active;
    const started = refresh();
    if (input.now) {
      if (active && watching()) engine.run(switches, true);
      return;
    }
    if (observer && (started || turnedOn(before, switches))) engine.run(switches, false);
  };
}
