/** The screens of Indian Business. The table stays visible behind all of them. They read the store and call `act`, nothing else. */
import { effect } from '@preact/signals';
import { render } from 'preact';
import { device, game, line, loading, panel, room, toasts } from '../store.ts';
import { GameScreen } from './game.tsx';
import { startInput } from './input.ts';
import { LobbyScreen } from './lobby.tsx';
import { Panels } from './panels.tsx';
import './style.css';
import { LoadBar, TitleScreen } from './title.tsx';

function Screen() {
  const p = room.value?.phase; if (!p) return <TitleScreen />;
  if (p === 'lobby') return <LobbyScreen />;
  return game.value && loading.value.ready ? <GameScreen /> : <div class="center"><LoadBar /></div>;
}
const Toasts = () => <div class="toasts" aria-live="polite">{toasts.value.map((t) => <p key={t.id}>{t.text}</p>)}</div>;
const Lost = () => (line.value === 'lost' && room.value ? <div class="lost" role="alert">Connection lost. Trying again.</div> : null);
const App = () => <><Screen /><Panels /><Lost /><Toasts /></>;

/** Call once, after the game has filled `act`. root: the #ui element. */
export function mount(root: HTMLElement): void {
  // The shelf may have locked the screen sideways for the other games; this one likes both ways.
  try { screen.orientation?.unlock?.(); } catch { /* was not locked */ }
  startInput(root); render(<App />, root); effect(() => { root.dataset.device = device.value; });
  // A panel of a game must not stay when the game is gone.
  let had = ''; effect(() => { const p = room.value?.phase ?? ''; if (p !== had && panel.peek() !== 'none' && (had === 'play' || !p)) panel.value = 'none'; had = p; });
}
