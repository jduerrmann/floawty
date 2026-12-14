// The shared vocabulary of the skip module: what an adapter offers and what gets chosen.

export type Kind = 'intro' | 'recap' | 'credits' | 'stillWatching' | 'ad';

/** The stored switches, one per kind (the `skip` object of floawty's input). */
export type Switches = Record<Kind, boolean>;

/** What the page says about an ad break; "unknown" is a check that failed. */
export type AdState = 'ad' | 'none' | 'unknown';

/** What the module needs from an element: a press. */
export interface Pressable {
  click(): void;
}

/** A visible control of the service's own player. */
export interface Found<E extends Pressable = HTMLElement> {
  kind: Kind;
  element: E;
}

/** What a service adapter tells the skip module about its page. */
export interface SkipRules<E extends Pressable = HTMLElement> {
  /** Whether a player page is open. */
  watching(location: Location): boolean;
  /** The nodes to observe for inserted controls; asked again on every check, in a catch. */
  roots(): readonly Node[];
  /** Attributes whose change can show a control (one that hides in place); none by default. */
  attributes?: readonly string[];
  /** The visible controls right now. */
  find(): Found<E>[];
  /** Whether an ad marker of the service is in the page; a throw means unknown. */
  adCheck(): 'ad' | 'none';
}
