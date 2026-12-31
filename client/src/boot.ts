/** The first file of every page: opens the window with the games, or straight away the game the address asks for.
 *  A game is loaded only when it is chosen, without a new page, so that full screen stays on. */
import { closeHub, openHub } from './hub/hub.tsx';
import { GAMES, HOME, routeOf, urlOf, type GameId } from './hub/route.ts';

// Found only if the files are there, so a game that is still being built does not break the others.
const MAIN = import.meta.glob(['./main.tsx', './kart/main.tsx', './business/main.tsx']);
// Development only: /kart?demo=race and /business?demo=buy show the screens with made-up data (kart/ui/demo.ts, business/ui/demo.ts).
const demo = import.meta.env.DEV && new URLSearchParams(location.search).has('demo') ? () => import('./kart/ui/demo.ts') : undefined;
const demo3 = import.meta.env.DEV && new URLSearchParams(location.search).has('demo') ? () => import('./business/ui/demo.ts') : undefined;
const LOAD: Record<GameId, (() => Promise<unknown>) | undefined> = { stampede: MAIN['./main.tsx'], kart: demo ?? MAIN['./kart/main.tsx'], business: demo3 ?? MAIN['./business/main.tsx'] };

let now: GameId | null = null;
function dress(game: GameId | null) {
  const g = GAMES.find((q) => q.id === game); document.title = g?.name ?? HOME.title;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', g?.color ?? HOME.color); document.documentElement.style.background = document.body.style.background = g?.color ?? HOME.color; document.documentElement.dataset.game = game ?? 'hub';
}
/** Rejects if the game could not be loaded; then everything is as before. */
async function open(game: GameId, code: string) {
  const load = LOAD[game]; if (!load) throw new Error('This game is not ready yet.');
  const old = location.href, url = urlOf(game, code, location.search); if (location.pathname + location.search + location.hash !== url) history.pushState(null, '', url);
  now = game;
  try { await load(); } catch (e) { now = null; history.replaceState(null, '', old); console.error(e); throw new Error('The game could not be loaded. Check your connection and try again.'); }
  dress(game); closeHub();
}
// The browser's own back and forward buttons: another game means a new page. (Room codes behind the # belong to the game.)
addEventListener('popstate', () => { if (routeOf(location.pathname, location.hash).game !== now) location.reload(); });

const r = routeOf(location.pathname, location.hash);
dress(r.game);
if (r.game) { if (location.pathname === '/') history.replaceState(null, '', urlOf(r.game, r.code, location.search)); open(r.game, r.code).catch((e: Error) => { dress(null); openHub(open, e.message); }); } else openHub(open);
