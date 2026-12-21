import { describe, expect, it, vi } from 'vitest';
import { createEngine } from './engine';
import type { Found, Kind, Switches } from './types';

const off: Switches = {
  intro: false,
  recap: false,
  credits: false,
  stillWatching: false,
  ad: false,
};
const intro: Switches = { ...off, intro: true };

class Button {
  clicks = 0;
  click(): void {
    this.clicks += 1;
  }
}

/** Rules over a mutable list of "visible" buttons and a mutable ad answer. */
function world() {
  const shown: Found<Button>[] = [];
  const state = { ad: 'none' as 'ad' | 'none' | 'throw', findThrows: false };
  const engine = createEngine<Button>({
    find: () => {
      if (state.findThrows) throw new Error('selector');
      return [...shown];
    },
    adCheck: () => {
      if (state.ad === 'throw') throw new Error('unknown');
      return state.ad;
    },
  });
  const show = (button: Button, kind: Kind = 'intro') => shown.push({ kind, element: button });
  const relabel = (button: Button, kind: Kind) => {
    const item = shown.find((f) => f.element === button);
    if (item) item.kind = kind;
  };
  const hide = (button: Button) => {
    const at = shown.findIndex((f) => f.element === button);
    if (at >= 0) shown.splice(at, 1);
  };
  return { engine, state, show, hide, relabel };
}

describe('engine', () => {
  it('forgets every pressed mark on request', () => {
    const { engine, show } = world();
    const button = new Button();
    show(button);
    engine.run(intro, false);
    engine.forget();
    engine.run(intro, false);
    expect(button.clicks).toBe(2);
  });

  it('presses a found button once while it stays', () => {
    const { engine, show } = world();
    const button = new Button();
    show(button);
    engine.run(intro, false);
    engine.run(intro, false);
    engine.run(intro, false);
    expect(button.clicks).toBe(1);
  });

  it('presses again after it was gone and came back', () => {
    const { engine, show, hide } = world();
    const button = new Button();
    show(button);
    engine.run(intro, false);
    hide(button);
    engine.run(intro, false);
    show(button);
    engine.run(intro, false);
    expect(button.clicks).toBe(2);
  });

  it('presses again after the same element was hidden and shown', () => {
    const { engine, show, hide } = world();
    const button = new Button();
    show(button);
    engine.run(intro, false);
    hide(button);
    engine.run(off, false);
    show(button);
    engine.run(intro, false);
    expect(button.clicks).toBe(2);
  });

  it('honours the mark for the hotkey too', () => {
    const { engine, show } = world();
    const button = new Button();
    show(button);
    engine.run(intro, false);
    engine.run(off, true);
    expect(button.clicks).toBe(1);
  });

  it('presses a visible button on now alone, once', () => {
    const { engine, show } = world();
    const button = new Button();
    show(button);
    engine.run(off, true);
    engine.run(off, false);
    expect(button.clicks).toBe(1);
  });

  it('presses nothing with an ad marker or an unknown ad state', () => {
    const { engine, show, state } = world();
    const button = new Button();
    show(button);
    state.ad = 'ad';
    engine.run(intro, true);
    state.ad = 'throw';
    engine.run(intro, true);
    expect(button.clicks).toBe(0);
    state.ad = 'none';
    engine.run(intro, false);
    expect(button.clicks).toBe(1);
  });

  it('presses nothing and does not throw when find throws', () => {
    const { engine, show, state } = world();
    const button = new Button();
    show(button);
    state.findThrows = true;
    expect(() => engine.run(intro, true)).not.toThrow();
    expect(engine.check(intro, true)).toBeNull();
    expect(button.clicks).toBe(0);
  });

  it('survives a click that throws and does not retry it while shown', () => {
    const { engine, show } = world();
    const button = new Button();
    button.click = vi.fn(() => {
      throw new Error('page');
    });
    show(button);
    expect(() => engine.run(intro, false)).not.toThrow();
    engine.run(intro, false);
    expect(button.click).toHaveBeenCalledTimes(1);
  });

  it('check returns the choice without pressing', () => {
    const { engine, show } = world();
    const button = new Button();
    show(button);
    expect(engine.check(intro, false)?.element).toBe(button);
    expect(button.clicks).toBe(0);
  });

  it('moves on to another button while a pressed one stays', () => {
    const { engine, show } = world();
    const first = new Button();
    const second = new Button();
    show(first, 'recap');
    engine.run({ ...intro, recap: true }, false);
    show(second, 'intro');
    engine.run({ ...intro, recap: true }, false);
    expect([first.clicks, second.clicks]).toEqual([1, 1]);
  });

  it('presses one element again when it is found as another kind without going away', () => {
    const { engine, show, relabel } = world();
    const button = new Button();
    const all = { ...intro, recap: true };
    show(button, 'recap');
    engine.run(all, false);
    relabel(button, 'intro');
    engine.run(all, false);
    engine.run(all, false);
    expect(button.clicks).toBe(2);
  });

  it('presses one element once per kind while it stays', () => {
    const { engine, show } = world();
    const button = new Button();
    show(button, 'recap');
    for (let i = 0; i < 3; i += 1) engine.run({ ...intro, recap: true }, false);
    expect(button.clicks).toBe(1);
  });
});

describe('engine.mark', () => {
  it('marks a choice without clicking it, so it is not chosen again while it stays', () => {
    const { engine, show } = world();
    const button = new Button();
    show(button);
    const choice = engine.check(intro, false);
    expect(choice?.element).toBe(button);
    if (choice) engine.mark(choice);
    expect(button.clicks).toBe(0);
    expect(engine.check(intro, false)).toBeNull();
  });

  it('chooses a marked control again once it was gone', () => {
    const { engine, show, hide } = world();
    const button = new Button();
    show(button);
    const choice = engine.check(intro, false);
    if (choice) engine.mark(choice);
    hide(button);
    engine.check(intro, false);
    show(button);
    expect(engine.check(intro, false)?.element).toBe(button);
  });

  it('chooses nothing and marks nothing when check is not followed by mark', () => {
    const { engine, show } = world();
    show(new Button());
    expect(engine.check(intro, false)).not.toBeNull();
    expect(engine.check(intro, false)).not.toBeNull();
  });
});
