/** The screens of the Business Game. They read the store and call `act`, nothing else. */
import { effect } from '@preact/signals';
import { render } from 'preact';
import { device, game, line, loading, panel, room, settings, toasts } from '../store.ts';
import { GameScreen } from './game.tsx';
import { startInput } from './input.ts';
import { LobbyScreen } from './lobby.tsx';
import { Panels } from './panels.tsx';
import { warm } from './icons.tsx';
import './style.css';
import { t } from './text.ts';
import { LoadBar, TitleScreen } from './title.tsx';

function Screen() {
  const p = room.value?.phase; if (!p) return <TitleScreen />;
  if (p === 'lobby') return <LobbyScreen />;
  return game.value && loading.value.ready ? <GameScreen /> : <div class="center"><LoadBar /></div>;
}
/** The same message twice stands there once. */
const Toasts = () => <div class="toasts" aria-live="polite">{toasts.value.filter((q, i, l) => !l.some((x, j) => j > i && x.text === q.text)).map((q) => <p key={q.text}>{q.text}</p>)}</div>;
const Lost = () => (line.value === 'lost' && room.value ? <div class="lost" role="alert">{t('lost')}</div> : null);
const App = () => <><Screen /><Panels /><Lost /><Toasts /></>;

/** Call once, after the game has filled `act`. root: the #ui element. */
export function mount(root: HTMLElement): void {
  // The shelf may have locked the screen sideways for the other games; this one likes both ways.
  try { screen.orientation?.unlock?.(); } catch { /* was not locked */ }
  root.classList.add('bz'); startInput(root); render(<App />, root); effect(() => { root.dataset.device = device.value; }); effect(() => { root.lang = settings.value.lang; });
  setTimeout(warm, 1200);
  // A panel of a game must not stay when the game is gone.
  let had = ''; effect(() => { const p = room.value?.phase ?? ''; if (p !== had && panel.peek() !== 'none' && (had === 'play' || !p)) panel.value = 'none'; had = p; });
}
