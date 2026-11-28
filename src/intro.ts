// The brand intro over the home page: a timer, a click, a key or the settings end it.
import { getVersion } from '@tauri-apps/api/app';
import { invoke } from '@tauri-apps/api/core';
import { t, type Language } from './i18n';
import { introLength, type IntroKind } from './intro-plan';
import type { StateView } from './state';

function element(id: string): HTMLElement {
  return document.getElementById(id) as HTMLElement;
}

function still(): boolean {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  return reduced || document.documentElement.hasAttribute('data-still');
}

function label(kind: IntroKind, language: Language): void {
  element('intro-skip').textContent = t(language, 'introSkip');
  if (kind !== 'update') return;
  void getVersion().then((version) => {
    element('intro-version').textContent = t(language, 'introVersion', { version });
  });
}

// Swallows the key that ended the intro until it is up, so its autorepeat never reaches OK.
function swallowRest(): void {
  const swallow = (event: KeyboardEvent) => {
    if (!event.repeat) return;
    event.preventDefault();
    event.stopPropagation();
  };
  document.addEventListener('keydown', swallow, true);
  document.addEventListener('keyup', () => document.removeEventListener('keydown', swallow, true), {
    capture: true,
    once: true,
  });
}

/** Plays the intro; its end is reported only with the settings closed, or the last service would cover them. */
export function playIntro(kind: IntroKind, language: Language, onEnd: () => void): StateView {
  const intro = element('intro');
  let ended = false;
  let reported = false;
  let settingsOpen = false;
  const report = () => {
    if (!ended || reported || settingsOpen) return;
    reported = true;
    void invoke('intro_finished');
  };
  // Swallowed, so Enter or Tab never reach the notice or a tile under the intro.
  const onKey = (event: KeyboardEvent) => {
    event.preventDefault();
    event.stopPropagation();
    swallowRest();
    end();
  };
  const end = () => {
    if (ended) return;
    ended = true;
    clearTimeout(timer);
    document.removeEventListener('keydown', onKey, true);
    intro.remove();
    onEnd();
    report();
  };
  const timer = setTimeout(end, introLength(still()));
  label(kind, language);
  intro.hidden = false;
  intro.focus();
  intro.addEventListener('mousedown', end);
  document.addEventListener('keydown', onKey, true);
  return (state) => {
    settingsOpen = state.settingsOpen;
    if (settingsOpen) end();
    report();
  };
}
