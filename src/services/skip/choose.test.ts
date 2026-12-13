import { describe, expect, it } from 'vitest';
import { choose } from './choose';
import type { Found, Kind, Switches } from './types';

const KINDS: Kind[] = ['intro', 'recap', 'credits', 'stillWatching', 'ad'];
const off: Switches = {
  intro: false,
  recap: false,
  credits: false,
  stillWatching: false,
  ad: false,
};
const only = (kind: Kind): Switches => ({ ...off, [kind]: true });
const all: Switches = { intro: true, recap: true, credits: true, stillWatching: true, ad: true };
const found = (...kinds: Kind[]): Found<{ click(): void }>[] =>
  kinds.map((kind) => ({ kind, element: { click() {} } }));

describe('choose', () => {
  it('chooses a series kind only with its switch on and no ad marker', () => {
    for (const kind of KINDS.filter((k) => k !== 'ad')) {
      const list = found(kind);
      expect(choose(list, only(kind), false, 'none')).toBe(list[0]);
      expect(choose(list, off, false, 'none')).toBeNull();
      expect(choose(list, only(kind), false, 'ad')).toBeNull();
      expect(choose(list, only(kind), false, 'unknown')).toBeNull();
    }
  });

  it('does not choose a series kind whose switch is another one', () => {
    expect(choose(found('intro'), only('recap'), false, 'none')).toBeNull();
  });

  it('chooses the ad kind only with its switch on and an ad marker', () => {
    const list = found('ad');
    expect(choose(list, only('ad'), false, 'ad')).toBe(list[0]);
    expect(choose(list, off, false, 'ad')).toBeNull();
    expect(choose(list, only('ad'), false, 'none')).toBeNull();
    expect(choose(list, only('ad'), false, 'unknown')).toBeNull();
  });

  it('lets now stand in for the switch, with the same ad gate', () => {
    for (const kind of KINDS) {
      const list = found(kind);
      const gate = kind === 'ad' ? 'ad' : 'none';
      expect(choose(list, off, true, gate)).toBe(list[0]);
      expect(choose(list, off, true, 'unknown')).toBeNull();
      expect(choose(list, off, true, gate === 'ad' ? 'none' : 'ad')).toBeNull();
    }
  });

  it('chooses nothing from nothing', () => {
    expect(choose([], all, true, 'none')).toBeNull();
  });

  it('follows the priority stillWatching, recap, intro, credits', () => {
    const list = found('credits', 'intro', 'recap', 'stillWatching');
    const kindOf = (rest: Kind[]) => choose(found(...rest), all, false, 'none')?.kind;
    expect(choose(list, all, false, 'none')?.kind).toBe('stillWatching');
    expect(kindOf(['credits', 'intro', 'recap'])).toBe('recap');
    expect(kindOf(['credits', 'intro'])).toBe('intro');
    expect(kindOf(['credits'])).toBe('credits');
  });

  it('puts ad last and never mixes it with a series kind', () => {
    expect(choose(found('ad', 'credits'), all, false, 'none')?.kind).toBe('credits');
    expect(choose(found('ad', 'credits'), all, false, 'ad')?.kind).toBe('ad');
  });

  it('skips a kind whose switch is off and takes the next one', () => {
    const switches = { ...all, stillWatching: false, recap: false };
    expect(choose(found('stillWatching', 'recap', 'intro'), switches, false, 'none')?.kind).toBe(
      'intro',
    );
  });

  it('never returns two at once', () => {
    expect(Array.isArray(choose(found(...KINDS), all, true, 'none'))).toBe(false);
  });
});
