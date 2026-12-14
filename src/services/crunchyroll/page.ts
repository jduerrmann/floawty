// Crunchyroll page script: "video only" and the player's skip button, asked by floawty's `__floawty.sync`.
import { startBridge, type Status } from '../bridge';
import { createSkip } from '../skip/watch';
import { createVideoOnly, readVideoOnly } from '../video-only';
import { VIDEO_ONLY, crunchyrollSkip } from './selectors';

startBridge(['crunchyroll.com'], () => {
  const applyVideoOnly = createVideoOnly(VIDEO_ONLY);
  const skip = createSkip(crunchyrollSkip);
  let videoOnly = false;
  return (input: unknown): Status => {
    try {
      skip(input);
    } catch {
      // The skip part must never change the status.
    }
    try {
      videoOnly = readVideoOnly(input) ?? videoOnly;
      return { aspect: 'landscape', problems: applyVideoOnly(videoOnly) ? ['player-missing'] : [] };
    } catch {
      return { aspect: 'landscape', problems: [] };
    }
  };
});
