import { describe, expect, it } from 'vitest';
import { readSkipInput } from './input';

const off = { intro: false, recap: false, credits: false, stillWatching: false, ad: false };
const some = { intro: true, recap: false, credits: true, stillWatching: false, ad: true };

describe('readSkipInput', () => {
  it('reads the stored switches, now and active apart', () => {
    expect(readSkipInput({ active: true, skip: some, skipNow: true })).toEqual({
      active: true,
      switches: some,
      now: true,
    });
  });

  it('turns every switch off for a malformed skip', () => {
    for (const skip of [undefined, null, 'on', [], {}, { ...some, ad: 'yes' }, { intro: true }]) {
      expect(readSkipInput({ active: true, skip, skipNow: false })?.switches).toEqual(off);
    }
  });

  it('reads a missing or malformed skipNow as false', () => {
    for (const skipNow of [undefined, null, 1, 'true', {}]) {
      expect(readSkipInput({ active: true, skip: some, skipNow })?.now).toBe(false);
    }
  });

  it('keeps the switches when only skipNow is malformed', () => {
    expect(readSkipInput({ active: true, skip: some, skipNow: 'x' })?.switches).toEqual(some);
  });

  it('carries nothing over from an earlier input', () => {
    expect(readSkipInput({ active: true, skip: some, skipNow: true })?.now).toBe(true);
    expect(readSkipInput({ active: true, skip: some })?.now).toBe(false);
  });

  it('treats a malformed active as inactive', () => {
    for (const active of [undefined, null, 'true', 1]) {
      expect(readSkipInput({ active, skip: some, skipNow: true })?.active).toBe(false);
    }
  });

  it('ignores an input that is not an object', () => {
    for (const value of [null, undefined, 'x', 3]) expect(readSkipInput(value)).toBeNull();
  });
});
