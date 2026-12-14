// Disney+ page script: the skip buttons of its player, asked by floawty's `__floawty.sync`.
import { startBridge, type Status } from '../bridge';
import { createSkip } from '../skip/watch';
import { disneySkip } from './selectors';

startBridge(['disneyplus.com'], () => {
  const skip = createSkip(disneySkip);
  return (input: unknown): Status => {
    try {
      skip(input);
    } catch {
      // The skip part must never break the sync's answer.
    }
    return { aspect: 'landscape', problems: [] };
  };
});
