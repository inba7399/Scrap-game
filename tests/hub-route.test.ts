import { expect, it } from 'vitest';
import { cleanCode, GAMES, routeOf, urlOf } from '../client/src/hub/route.ts';

it('/ is the window with the games', () => {
  for (const p of ['/', '', '/index.html', '//', '/something', '/kartoffel']) expect(routeOf(p, '')).toEqual({ game: null, code: '' });
  expect(routeOf('/', '#')).toEqual({ game: null, code: '' }); expect(routeOf('/', '#about')).toEqual({ game: null, code: '' });
});
it('old invite links still open the first game', () => {
  expect(routeOf('/', '#ABCD')).toEqual({ game: 'stampede', code: 'ABCD' }); expect(routeOf('/index.html', '#abcd')).toEqual({ game: 'stampede', code: 'ABCD' });
});
it('every game has its own address, with or without a room', () => {
  for (const g of GAMES) {
    expect(routeOf(g.path)).toEqual({ game: g.id, code: '' }); expect(routeOf(`${g.path}/`, '#wxyz')).toEqual({ game: g.id, code: 'WXYZ' }); expect(routeOf(g.path.toUpperCase(), '#toolong')).toEqual({ game: g.id, code: '' });
    const url = new URL(urlOf(g.id, 'QRST', '?debug'), 'http://x'); expect(routeOf(url.pathname, url.hash)).toEqual({ game: g.id, code: 'QRST' }); expect(url.search).toBe('?debug');
  }
  expect(urlOf(null, 'ABCD')).toBe('/'); expect(urlOf('kart')).toBe('/kart');
});
it('every game says how many can play, and the Business Game seats four', () => {
  for (const g of GAMES) expect(g.players).toMatch(/^1 to [2-9] players$/);
  expect(routeOf('/business', '#kwxm')).toEqual({ game: 'business', code: 'KWXM' }); expect(urlOf('business', 'KWXM')).toBe('/business#KWXM'); expect(GAMES.find((g) => g.id === 'business')?.players).toBe('1 to 4 players');
});
it('broken links do no harm', () => { expect(routeOf('/kart', '#%E0%A4%A')).toEqual({ game: 'kart', code: '' }); expect(routeOf('/kart', '#A1B2')).toEqual({ game: 'kart', code: '' }); });
it('codes are cleaned while typing', () => { expect(cleanCode('ab-c d!e')).toBe('ABCD'); expect(cleanCode('oi1a')).toBe('A'); });
it('titles are different and short', () => { expect(new Set(GAMES.map((g) => g.name)).size).toBe(GAMES.length); });
