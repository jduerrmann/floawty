// Netflix page script: no page scrollbar beside the player, and the skip buttons of its player.
import { startBridge, type Status } from '../bridge';
import { createSkip } from '../skip/watch';
import { WATCH_PATH, netflixSkip } from './selectors';

const CLASS = 'floawty-watching';

function hideScrollbar(): void {
  const style = document.createElement('style');
  style.textContent = `html.${CLASS}, html.${CLASS} body { overflow: hidden !important; }`;
  const update = () => {
    if (!document.documentElement) return;
    if (!style.isConnected) document.documentElement.append(style);
    document.documentElement.classList.toggle(CLASS, WATCH_PATH.test(location.pathname));
  };
  update();
  document.addEventListener('DOMContentLoaded', update);
  // Netflix changes pages without loading; the Navigation API reports every change.
  navigation.addEventListener('currententrychange', update);
}

startBridge(['netflix.com'], () => {
  hideScrollbar();
  const skip = createSkip(netflixSkip);
  return (input: unknown): Status => {
    try {
      skip(input);
    } catch {
      // The skip part must never break the sync's answer.
    }
    return { aspect: 'landscape', problems: [] };
  };
});
