import { Game } from './game.ts';
import { pictures } from './store.ts';
import { mountUI } from './ui/ui.tsx';
import { createView } from './view/scene.ts';

const view = await createView(document.getElementById('view') as HTMLCanvasElement);
const game = new Game(view);
mountUI(game, document.getElementById('ui')!);
if (import.meta.env.DEV || location.search.includes('debug')) Object.assign(window, { game, pictures });
game.frame();
