/** The screens of Patchwork Prix. The 3D scene stays visible behind all of them. */
import { effect, untracked } from '@preact/signals';
import { render } from 'preact';
import { startTilt } from '../input/tilt.ts';
import { device, line, loading, panel, room, settings, toasts } from '../store.ts';
import { watchPads } from './icons.tsx';
import { Cut } from './letters.tsx';
import { LobbyScreen } from './lobby.tsx';
import { Panels } from './panels.tsx';
import { RaceScreen } from './race.tsx';
import { ResultsScreen, ScoreScreen } from './score.tsx';
import { installSkins } from './skins.ts';
import './style.css';
import { TitleScreen } from './title.tsx';
import { LoadScreen, VoteScreen } from './vote.tsx';

function Screen() {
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
const Toasts = () => <div class="toasts" aria-live="polite">{toasts.value.map((t) => <p key={t.id} class="k-paper">{t.text}</p>)}</div>;
const Lost = () => (line.value === 'lost' && room.value ? <div class="lost k-red" role="alert">Connection lost. Trying again.</div> : null);
/** Shown by CSS only: phones held upright. */
const Turn = () => <div class="rotate" data-ui><svg viewBox="0 0 120 120" aria-hidden="true"><g transform="rotate(-24 60 60)"><rect x="10" y="34" width="100" height="54" rx="9" fill="#4a2c1b" /><rect x="20" y="40" width="76" height="42" rx="3" fill="#c49a6c" /><path d="M26 74q20-30 34-12t34-14" stroke="#7d5630" stroke-width="9" fill="none" /></g><path d="M14 96c16 14 44 18 66 10M72 98l10 8-11 7" stroke="#ffae2e" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round" /></svg><Cut text="Turn your phone" /><p>Hold it sideways, like a steering wheel.</p></div>;
const App = () => <><Screen /><Panels /><Lost /><Toasts /><Turn /></>;

/** Call once, after the game has filled `act`. root: the #ui element. The screens appear as soon as their paper and cardboard are painted, a tenth of a second later. */
export function mountUI(root: HTMLElement) {
  watchPads(); let shown = false; const show = () => { if (!shown) { shown = true; render(<App />, root); } };
  void installSkins(document.documentElement).then(show, show); setTimeout(show, 1500);
  effect(() => { root.dataset.device = device.value; });
  effect(() => { if (device.value === 'touch' && settings.value.steering === 'tilt') untracked(startTilt); });
  // Leaving a room while its menu is open must not leave the menu there.
  let had = false; effect(() => { const r = !!room.value; if (had && !r && panel.peek() === 'pause') panel.value = 'none'; had = r; });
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
