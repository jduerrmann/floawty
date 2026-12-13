import { describe, expect, it } from 'vitest';
import { readInput } from './input';

const feed = {
  shorts: { auto: true, pauseSeconds: 2, holdOnHover: false },
  hover: true,
  active: true,
  videoOnly: false,
};
const skip = { intro: true, recap: false, credits: false, stillWatching: true, ad: false };

describe('readInput', () => {
  it('accepts the full input with the skip fields present', () => {
    expect(readInput({ ...feed, skip, skipNow: true })).toEqual(feed);
  });

  it('accepts the input without the skip fields', () => {
    expect(readInput(feed)).toEqual(feed);
  });

  it('still rejects a malformed feed part', () => {
    expect(readInput({ ...feed, active: 'yes', skip, skipNow: false })).toBeNull();
    expect(readInput(null)).toBeNull();
  });
});
