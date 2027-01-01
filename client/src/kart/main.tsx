/** Die-Cast Dash, opened by boot.ts. */
import { Game } from './game.ts';
import * as store from './store.ts';
import { mountUI } from './ui/ui.tsx';
import { createView } from './view/view.ts';
import { WORLDS } from './worlds/index.ts';

const view = await createView(document.getElementById('view') as HTMLCanvasElement, WORLDS), game = new Game(view);
mountUI(document.getElementById('ui')!);
if (import.meta.env.DEV || location.search.includes('debug')) { Object.assign(window, { game, store, view }); if (location.search.includes('auto')) game.auto = true; }
game.frame();
