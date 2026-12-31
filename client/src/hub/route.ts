/** Which address opens what. Plain functions, no browser needed (tests/hub-route.test.ts). */
export const GAMES = [
  // pic: the picture in public/hub/ (16 : 9.6); the logo is <id>-logo.svg there and stands top left on it.
  { id: 'stampede', pic: 'stampede.svg', path: '/stampede', name: 'Scrapyard Stampede', line: 'Build the course together, then race it against each other.', kind: '3D party platformer', players: '1 to 6 players', color: '#171b2b' },
  { id: 'kart', pic: 'kart.svg', path: '/kart', name: 'Patchwork Prix', line: 'Tiny karts and cork rockets, all around a big old house.', kind: '3D kart racer', players: '1 to 6 players', color: '#3a2618' },
  { id: 'business', pic: 'business.svg', path: '/business', name: 'Indian Business', line: 'Buy cities, build hotels, make deals. The richest one wins.', kind: '3D board game', players: '1 to 4 players', color: '#6b3b20' },
] as const;
export type GameId = (typeof GAMES)[number]['id'];
export interface Route { game: GameId | null; /** Room to join, four letters, or empty. */ code: string }
export const HOME = { title: 'Game Shelf', color: '#232540' };

/** Room codes have no I and O. */ export const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
export const cleanCode = (s: string) => [...s.toUpperCase()].filter((c) => LETTERS.includes(c)).slice(0, 4).join('');
const codeIn = (hash: string) => { let h = hash.replace(/^#/, ''); try { h = decodeURIComponent(h); } catch { /* a broken link is no code */ } h = h.toUpperCase(); return /^[A-Z]{4}$/.test(h) ? h : ''; };
/** The first game used to live at /, and its old invite links look like /#ABCD. */
export function routeOf(path: string, hash = ''): Route {
  const p = path.toLowerCase().replace(/\/index\.html$/, '/').replace(/\/+$/, '') || '/', code = codeIn(hash), g = GAMES.find((q) => q.path === p);
  if (g) return { game: g.id, code };
  return p === '/' && code ? { game: 'stampede', code } : { game: null, code: '' };
}
/** search: is kept, so that ?debug survives. */
export const urlOf = (game: GameId | null, code = '', search = '') => `${GAMES.find((q) => q.id === game)?.path ?? '/'}${search}${game && code ? `#${code}` : ''}`;
