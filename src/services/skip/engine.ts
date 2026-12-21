// The choice and the press, free of any DOM: a control is pressed once while it stays found.
import { choose } from './choose';
import type { AdState, Found, Kind, Pressable, SkipRules, Switches } from './types';

type EngineRules<E extends Pressable> = Pick<SkipRules<E>, 'find' | 'adCheck'>;

export function createEngine<E extends Pressable>(rules: EngineRules<E>) {
  // One mark per element: a relabelled control (recap to intro) is a new control.
  const pressed = new Map<E, Kind>();

  function adState(): AdState {
    try {
      return rules.adCheck();
    } catch {
      return 'unknown';
    }
  }

  /** The control to press now, or none; any throw means none and leaves the page alone. */
  function check(switches: Switches, now: boolean): Found<E> | null {
    try {
      const found = rules.find();
      // A control that is gone or hidden is no longer found; shown again it counts as new.
      for (const [element, kind] of pressed) {
        if (!found.some((item) => item.element === element && item.kind === kind)) {
          pressed.delete(element);
        }
      }
      const open = found.filter((item) => !pressed.has(item.element));
      return open.length === 0 ? null : choose(open, switches, now, adState());
    } catch {
      return null;
    }
  }

  /** Marks a control as pressed without touching it: for a press someone else delivers. */
  function mark(choice: Found<E>): void {
    pressed.set(choice.element, choice.kind);
  }

  function press(choice: Found<E>): void {
    // Marked first: a control that throws on click is not retried while it stays.
    mark(choice);
    try {
      choice.element.click();
    } catch {
      // The page's own handler failed; it is its business.
    }
  }

  function run(switches: Switches, now: boolean): void {
    const choice = check(switches, now);
    if (choice) press(choice);
  }

  /** Unwatched, a control may hide and show again unseen; its mark would block it for good. */
  function forget(): void {
    pressed.clear();
  }

  return { check, mark, press, run, forget };
}
