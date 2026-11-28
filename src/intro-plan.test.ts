import { describe, expect, it } from 'vitest';
import { introKind, introLength } from './intro-plan';

describe('which intro greets a start', () => {
  it('greets the first start before the notice', () => {
    expect(introKind(true, false)).toBe('first');
  });

  it('greets a new version once the notice is accepted', () => {
    expect(introKind(true, true)).toBe('update');
  });

  it('stays away when the version was greeted', () => {
    expect(introKind(false, true)).toBeNull();
    expect(introKind(false, false)).toBeNull();
  });
});

describe('how long the intro lasts', () => {
  it('swims for two seconds', () => {
    expect(introLength(false)).toBe(2000);
  });

  it('stands still for one second without motion', () => {
    expect(introLength(true)).toBe(1000);
  });
});
