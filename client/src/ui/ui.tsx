/** The screens. The 3D scene stays visible behind all of them. */
import { effect } from '@preact/signals';
import { render } from 'preact';
import { music } from '../audio.ts';
import type { Game } from '../game.ts';
import { device, fps, line, offline, ping, room, toasts } from '../store.ts';
import { setGame } from './bits.tsx';
import { watchPads } from './icons.tsx';
import { LobbyScreen } from './lobby.tsx';
import { Panels } from './panels.tsx';
import { DraftScreen, VoteScreen } from './pick.tsx';
import { installPlates } from './plates.ts';
import { BuildScreen, RaceScreen } from './race.tsx';
import { ResultsScreen, ScoreScreen } from './score.tsx';
import { Stencil } from './stencil.tsx';
import './style.css';
import { TitleScreen } from './title.tsx';

function Screen() {
  switch (room.value?.phase) {
    case undefined: return <TitleScreen />;
    case 'lobby': return <LobbyScreen />;
    case 'vote': return <VoteScreen />;
    case 'draft': return <DraftScreen />;
    case 'build': return <BuildScreen />;
    case 'ready': case 'run': return <RaceScreen />;
    case 'score': return <ScoreScreen />;
    case 'results': return <ResultsScreen />;
  }
}
const Toasts = () => <div class="toasts" aria-live="polite">{toasts.value.map((t) => <p key={t.id}>{t.text}</p>)}</div>;
const Lost = () => (line.value === 'lost' && room.value ? <div class="lost" role="alert"><i />Connection lost. Trying again.</div> : null);
const Net = () => (room.value && ['build', 'ready', 'run'].includes(room.value.phase) ? <p class="net" aria-hidden="true">{offline.value ? '' : `${ping.value} ms  `}{fps.value} fps</p> : null);
/** Shown by CSS only: phones held upright. */
const Turn = () => <div class="rotate" data-ui><svg viewBox="0 0 120 120" aria-hidden="true"><g class="spin"><path d="M38 14h44v92H38z" /><path class="glass" d="M44 24h32v68H44z" /><path class="dot" d="M57 99h6" /></g></svg><Stencil text="Turn your phone" /><p>The yard is wide. Hold your phone sideways to play.</p></div>;

function App() { return <><Screen /><Net /><Panels /><Lost /><Toasts /><Turn /></>; }

export function mountUI(game: Game, root: HTMLElement) {
  setGame(game); installPlates(); watchPads();
  effect(() => { root.dataset.device = device.value; });
  effect(() => { if (!room.value) music('menu'); });
  // The focus ring helps with keys and controllers and is noise with a mouse.
  addEventListener('pointerdown', (e) => { root.toggleAttribute('data-mouse', e.pointerType === 'mouse'); }, true);
  addEventListener('keydown', (e) => {
    root.removeAttribute('data-mouse');
    // The game itself presses the focused button (see nav.ts); without this the browser would press it a second time.
    if (['Enter', 'NumpadEnter', 'Space'].includes(e.code) && (e.target as HTMLElement)?.closest?.('button, [data-nav]') && (e.target as HTMLElement).tagName !== 'INPUT') e.preventDefault();
  }, true);
  addEventListener('keyup', (e) => { if (e.code === 'Space' && (e.target as HTMLElement)?.tagName === 'BUTTON') e.preventDefault(); }, true);
  // Phones: no zoom by double tap or pinch in the middle of a race.
  addEventListener('gesturestart', (e) => e.preventDefault());
  addEventListener('dblclick', (e) => e.preventDefault());
  render(<App />, root);
}
