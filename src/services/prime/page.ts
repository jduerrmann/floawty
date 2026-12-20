// Prime Video page script: the skip buttons of its player, asked by floawty's `__floawty.sync`.
import { startBridge, type Status } from '../bridge';
import { createSkip } from '../skip/watch';
import { primeSkip } from './selectors';

startBridge(['primevideo.com'], () => {
  const skip = createSkip(primeSkip);
  return (input: unknown): Status => {
    try {
      skip(input);
    } catch {
      // The skip part must never break the sync's answer.
    }
    return { aspect: 'landscape', problems: [] };
  };
});
