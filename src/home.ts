// floawty's home page: the brand intro, the WebView2 notice, the tiles and the form for own pages.
import { invoke } from '@tauri-apps/api/core';
import { createCustomTile, type CustomTile } from './custom-tiles';
import { t, type Language } from './i18n';
import { playIntro } from './intro';
import { introKind } from './intro-plan';
import { afterClick, afterFailure, afterState, NOT_OPENING, shownTile } from './opening';
import type { OverlayState, StateView } from './state';
import { renderTiles, showOpening } from './tiles';

interface TilesState {
  noticeAccepted: boolean;
  introDue: boolean;
  customTiles: CustomTile[];
}

function element<T extends HTMLElement>(id: string): T {
  return document.getElementById(id) as T;
}

function showNotice(language: Language, accepted: boolean): void {
  const notice = element('notice');
  // Not <dialog>: showModal() would make the settings inert, which open in this page too.
  const waitForOk = (waiting: boolean) => {
    notice.hidden = !waiting;
    element('tiles-area').inert = waiting;
  };
  waitForOk(!accepted);
  element('notice-text').textContent = t(language, 'noticeText');
  const ok = element<HTMLButtonElement>('notice-ok');
  ok.textContent = t(language, 'noticeOk');
  ok.onclick = () => {
    waitForOk(false);
    void invoke('accept_notice');
  };
  if (!accepted) ok.focus();
}

// The intro held the focus; a waiting notice gets it back.
function focusWaitingNotice(): void {
  if (!element('notice').hidden) element('notice-ok').focus();
}

function labelForm(language: Language): void {
  element('tile-name-label').textContent = t(language, 'tileName');
  element('tile-url-label').textContent = t(language, 'tileUrl');
  element('tile-save').textContent = t(language, 'save');
  element('tile-cancel').textContent = t(language, 'cancel');
}

// Like the notice: a card over the tiles, which keep their size and wait meanwhile.
function showForm(open: boolean): void {
  element('tile-form-ground').hidden = !open;
  element('tiles-area').inert = open;
}

// Focus goes back to the tile the form was for, or to "+", so the keyboard keeps its place.
function closeForm(list: HTMLElement, tileId: string | null): void {
  showForm(false);
  const target = tileId ? `li[data-tile="${tileId}"] .tile` : '.tile-add';
  list.querySelector<HTMLElement>(target)?.focus();
}

// The card is a dialog: Escape and a click beside it leave it as Cancel does.
function wireCancel(cancel: () => void): void {
  const ground = element('tile-form-ground');
  // A selection dragged out of a field ends its click on the ground; only a press there counts.
  let pressedOnGround = false;
  element('tile-cancel').onclick = cancel;
  ground.onmousedown = (event) => (pressedOnGround = event.target === ground);
  ground.onclick = (event) => {
    if (pressedOnGround && event.target === ground) cancel();
  };
  // A held Escape from the bar repeats into the page; only a fresh press closes.
  ground.onkeydown = (event) => {
    if (event.key === 'Escape' && !event.repeat) cancel();
  };
}

/** Shows the home page; the returned view marks the tile whose service opens. */
export function startHome(language: Language): StateView {
  let opening = NOT_OPENING;
  const list = element('tiles');
  const mark = () => showOpening(list, language, shownTile(opening));
  const onOpen = (id: string, open: () => Promise<unknown>) => {
    const next = afterClick(opening, id);
    if (!next) return;
    opening = next;
    mark();
    open().catch(() => {
      opening = afterFailure(opening);
      mark();
    });
  };
  let latest: OverlayState | undefined;
  let showIntro: StateView = () => undefined;
  void showTiles(language, onOpen, mark).then((state) => {
    const kind = introKind(state.introDue, state.noticeAccepted);
    if (!kind) {
      element('intro').remove();
      return;
    }
    showIntro = playIntro(kind, language, focusWaitingNotice);
    // Settings may already be open, e.g. after a new language reloaded the page.
    if (latest) showIntro(latest);
  });
  return (state) => {
    latest = state;
    opening = afterState(opening, state.opening);
    mark();
    showIntro(state);
  };
}

async function showTiles(
  language: Language,
  onOpen: (id: string, open: () => Promise<unknown>) => void,
  afterRender: () => void,
): Promise<TilesState> {
  const state = await invoke<TilesState>('tiles_state');
  let tiles = state.customTiles;
  const list = element('tiles');
  const form = element<HTMLFormElement>('tile-form');
  const name = element<HTMLInputElement>('tile-name');
  const url = element<HTMLInputElement>('tile-url');
  const error = element('tile-error');
  let renaming: CustomTile | null = null;

  const save = (next: CustomTile[]) => {
    tiles = next;
    void invoke('set_custom_tiles', { tiles });
    render();
  };
  const openForm = (tile: CustomTile | null) => {
    renaming = tile;
    name.value = tile?.name ?? '';
    url.value = tile?.url ?? '';
    url.disabled = tile !== null;
    error.textContent = '';
    form.setAttribute('aria-label', t(language, tile ? 'rename' : 'addTile'));
    showForm(true);
    name.focus();
  };
  const render = () => {
    renderTiles(list, language, tiles, {
      onOpen,
      onAdd: () => openForm(null),
      onRename: (tile) => openForm(tile),
      onRemove: (tile) => save(tiles.filter((other) => other.id !== tile.id)),
    });
    afterRender();
  };

  form.onsubmit = (event) => {
    event.preventDefault();
    const others = tiles.filter((tile) => tile.id !== renaming?.id);
    const result = createCustomTile(name.value, url.value, others);
    if (!result.ok) {
      error.textContent = t(language, result.problem);
      // In a flat window the card scrolls; the error must not stay below the fold.
      error.scrollIntoView({ block: 'nearest' });
      return;
    }
    const tile = renaming ? { ...renaming, name: result.tile.name } : result.tile;
    save(renaming ? tiles.map((other) => (other.id === tile.id ? tile : other)) : [...tiles, tile]);
    closeForm(list, tile.id);
  };
  wireCancel(() => closeForm(list, renaming?.id ?? null));

  showNotice(language, state.noticeAccepted);
  labelForm(language);
  render();
  return state;
}
