/** The screens of Die-Cast Dash. The 3D scene stays visible behind most of them. */
import { effect, untracked } from '@preact/signals';
import { render } from 'preact';
import { startTilt } from '../input/tilt.ts';
import { device, line, loading, panel, room, settings, toasts } from '../store.ts';
import { closePanel } from './bits.tsx';
import { Paints, watchPads } from './icons.tsx';
import { Cut } from './letters.tsx';
import { LobbyScreen } from './lobby.tsx';
import { Panels } from './panels.tsx';
import { RaceScreen } from './race.tsx';
import { ResultsScreen, ScoreScreen } from './score.tsx';
import './style.css';
import { TitleScreen } from './title.tsx';
import { LoadScreen, VoteScreen } from './tracks.tsx';

function Screen() {
  // In the garage the car alone counts.
  if (panel.value === 'garage') return null;
  switch (room.value?.phase) {
    case undefined: return <TitleScreen />;
    case 'lobby': return <LobbyScreen />;
    case 'vote': return <VoteScreen />;
    case 'load': return <LoadScreen />;
    case 'race': return loading.value.ready ? <RaceScreen /> : <LoadScreen />; // who joins in the middle of a race loads first
    case 'score': return <ScoreScreen />;
    case 'results': return <ResultsScreen />;
  }
}
const Toasts = () => <div class="toasts" aria-live="polite">{toasts.value.map((t) => <p key={t.id}>{t.text}</p>)}</div>;
const Lost = () => (line.value === 'lost' && room.value ? <div class="lost" role="alert">Connection lost. Trying again.</div> : null);
/** Shown by CSS only: phones held upright. */
const Turn = () => <div class="rotate" data-ui><svg viewBox="0 0 160 130" aria-hidden="true"><g transform="rotate(-20 80 62)"><path d="M18 30h124l8 8v50l-8 8H18l-8-8V38z" fill="#05091a" stroke="#cfd9ea" stroke-width="4" /><path d="M26 38h108v50H26z" fill="#16264f" /><path d="M26 78C60 82 62 54 84 54S112 70 134 58" stroke="#b8430a" stroke-width="17" fill="none" /><path d="M26 77C60 81 62 53 84 53S112 69 134 57" stroke="#f26a1b" stroke-width="13" fill="none" /><path d="M26 77C60 81 62 53 84 53S112 69 134 57" stroke="#fff" stroke-width="2.500" stroke-dasharray="10 9" fill="none" /></g><path d="M20 108c24 18 66 20 96 6M104 104l14 8-9 13" stroke="#ffc21a" stroke-width="7" fill="none" /></svg><Cut text="Turn your phone" /><p>Hold it sideways, like a steering wheel.</p></div>;
const App = () => <><Paints /><Screen /><Panels /><Lost /><Toasts /><Turn /></>;

/** Call once, after the game has filled `act`. root: the #ui element. */
export function mountUI(root: HTMLElement) {
  watchPads(); render(<App />, root);
  effect(() => { root.dataset.device = device.value; });
  effect(() => { if (device.value === 'touch' && settings.value.steering === 'tilt') untracked(startTilt); });
  // What belongs to the lobby or the pause menu must not stay open when the race begins or the room is left.
  let was: string | undefined; effect(() => { const p = room.value?.phase; if (p !== was) { const o = panel.peek(); if (o === 'garage' || o === 'tracks' || o === 'rules' || (o === 'pause' && !p)) untracked(() => { panel.value = 'none'; closePanel(); }); } was = p; });
  // The focus ring helps with keys and controllers and is noise with a mouse.
  addEventListener('pointerdown', (e) => { root.toggleAttribute('data-mouse', e.pointerType === 'mouse'); }, true);
  addEventListener('keydown', (e) => {
    root.removeAttribute('data-mouse');
    // The game itself presses the focused button (see nav.ts); without this the browser would press it a second time.
    if (['Enter', 'NumpadEnter', 'Space'].includes(e.code) && (e.target as HTMLElement)?.closest?.('button, [data-nav]') && (e.target as HTMLElement).tagName !== 'INPUT') e.preventDefault();
  }, true);
  addEventListener('keyup', (e) => { if (e.code === 'Space' && (e.target as HTMLElement)?.tagName === 'BUTTON') e.preventDefault(); }, true);
  // Phones: no zoom by double tap or pinch, no menu after a long press, in the middle of a race.
  addEventListener('gesturestart', (e) => e.preventDefault()); addEventListener('dblclick', (e) => e.preventDefault()); root.addEventListener('contextmenu', (e) => e.preventDefault());
}
