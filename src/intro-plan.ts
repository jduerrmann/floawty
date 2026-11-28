// When the brand intro greets a start and how long it stays.
export type IntroKind = 'first' | 'update';

const SWIM_MS = 2000;
const STILL_MS = 1000;

/** The first start greets before the notice; a later one greets a new version. */
export function introKind(due: boolean, noticeAccepted: boolean): IntroKind | null {
  if (!due) return null;
  return noticeAccepted ? 'update' : 'first';
}

export function introLength(still: boolean): number {
  return still ? STILL_MS : SWIM_MS;
}
