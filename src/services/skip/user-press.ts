// The skip control YouTube ignores a script click on: the page only names its centre, floawty clicks.
import { createEngine } from './engine';
import { readSkipInput } from './input';
import type { SkipRules } from './types';

export interface PressAnswer {
  press?: { kind: 'ad'; x: number; y: number };
  /** True on a player page while the ad switch is on: floawty then asks once a second. */
  watching?: boolean;
}

type PressRules = Pick<SkipRules<HTMLElement>, 'watching' | 'find' | 'adCheck'>;

const round = (value: number): number => Math.round(value * 100) / 100;

/** The control's centre in viewport pixels, or none while a click there could miss it. */
function clickPoint(element: HTMLElement): { x: number; y: number } | null {
  // A pinch zoom moves the visual viewport away from the layout one the click is placed in.
  if ((window.visualViewport?.scale ?? 1) !== 1) return null;
  const box = element.getBoundingClientRect();
  const x = round(box.left + box.width / 2);
  const y = round(box.top + box.height / 2);
  return element.contains(document.elementFromPoint(x, y)) ? { x, y } : null;
}

function onPlayerPage(rules: PressRules): boolean {
  try {
    return rules.watching(location);
  } catch {
    return false;
  }
}

/** Returns the part's step for every sync: the request for a press, if one is due. It never clicks. */
export function createUserPress(rules: PressRules) {
  const engine = createEngine(rules);

  function step(raw: unknown, videoOnlyToggled: boolean): PressAnswer {
    const input = readSkipInput(raw);
    const watching = onPlayerPage(rules);
    const answer: PressAnswer = watching && input?.switches.ad ? { watching } : {};
    // Unwatched, a control may hide and show again unseen; its mark would block it for good.
    if (!input || !input.active || !watching || !(input.switches.ad || input.now)) {
      engine.forget();
      return answer;
    }
    const choice = engine.check(input.switches, input.now);
    // A gate that fails leaves the mark alone: the control is asked for again once it passes.
    const point = choice && !videoOnlyToggled ? clickPoint(choice.element) : null;
    if (!choice || !point) return answer;
    engine.mark(choice);
    return { ...answer, press: { kind: 'ad', ...point } };
  }

  return (raw: unknown, videoOnlyToggled: boolean): PressAnswer => {
    try {
      return step(raw, videoOnlyToggled);
    } catch {
      return {};
    }
  };
}
