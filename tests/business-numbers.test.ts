/** Plays many games of bots and prints what the numbers in board.ts lead to: how long a game takes, whether the seat matters, what the cities are worth. */
import { describe, expect, it } from 'vitest';
import { think, type Level } from '../shared/business/bot.ts';
import { DEEDS } from '../shared/business/board.ts';
import { Business, builtCost } from '../shared/business/game.ts';
import { lasts } from '../shared/business/pace.ts';
import { Rng } from '../shared/rng.ts';

/** More for a thorough look: GAMES=2000 */ const GAMES = Number(process.env.GAMES ?? 150);
/** Every decision takes a person 5 seconds, a bot 1. */
const PERSON = 5000, BOT = 1000, MIN = 60_000;
interface City { games: number; good: number; put: number; rent: number }
function many(n: number, players: number, levels: Level[], minutes = 0, seed = 1) {
  const people: number[] = [], withBots: number[] = [], turns: number[] = [], place = Array(players).fill(0) as number[], city = new Map<number, City>(); let open = 0;
  for (let g = 0; g < n; g++) {
    const r = new Rng(seed + g * 7919), b = new Business({ players: Array.from({ length: players }, (_, i) => ({ id: i + 1, token: i })), cash: 35_000, minutes }, () => r.next()); let ms = 0, fast = 0, first = 0; const put = new Map<number, [number, number]>();
    const watch = () => { for (const { e, s } of b.take()) {
      const t = lasts(e); ms += t; fast += t; b.time(t); if (e.k === 'first') first = e.id;
      if (e.k === 'pay' && e.deed !== undefined) { const c = put.get(e.deed) ?? [0, 0]; if (e.why === 'rent') c[1] += e.amount; else if (!e.to && ['price', 'auction', 'house', 'hotel', 'deal'].includes(e.why)) c[0] += e.amount; else if (e.why === 'sell') c[0] -= e.amount; put.set(e.deed, c); } if (e.k === 'turn') void s;
    } }; watch();
    for (let k = 0; k < 6000 && b.state.phase !== 'over'; k++) { const id = b.state.asked, no = b.act(id, think(b.state, id, levels[(id + g) % levels.length]!, () => r.next())); if (no) throw new Error(no); ms += PERSON; fast += id === 1 ? PERSON : BOT; b.time(PERSON); watch(); }
    if (b.state.phase !== 'over') { open++; continue; }
    people.push(ms / MIN); withBots.push(fast / MIN); turns.push(b.state.round); place[(b.state.result[0]!.id - first + players) % players]!++;
    for (const [i, [p, rent]] of put) { const c = city.get(i) ?? { games: 0, good: 0, put: 0, rent: 0 }; c.games++; c.put += p; c.rent += rent; if (rent >= p) c.good++; city.set(i, c); }
  }
  return { people, withBots, turns, place, city, open, n };
}
const at = (l: number[], f: number) => [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(f * l.length))]!, line = (l: number[]) => [0.05, 0.25, 0.5, 0.75, 0.95].map((f) => at(l, f).toFixed(0).padStart(4)).join(' ');
const tell = (name: string, q: ReturnType<typeof many>) => `${name}: ${q.n} games, ${q.open} without an end\n                          5%  25%  half 75% 95%\n  minutes, only people   ${line(q.people)}\n  minutes, one and bots  ${line(q.withBots)}\n  turns                  ${line(q.turns)}\n  wins by turn order      ${q.place.map((v) => `${((100 * v) / q.people.length).toFixed(0)}%`).join(' ')}`;

describe('numbers of the board', () => {
  it('four players: 40 to 80 minutes until one is left, whoever begins', () => {
    const q = many(GAMES, 4, [1, 2, 1, 1]), good = q.people.filter((v) => v >= 40 && v <= 80).length / q.people.length; console.log(tell('four players', q) + `\n  40 to 80 minutes in ${(100 * good).toFixed(0)}%`);
    console.log(['what a city or company brings back (rent for every 100 rupees put in; share of games in which it paid)', ...DEEDS.flatMap((d) => { const c = d && q.city.get(d.i); return d && c ? [`  ${d.name.padEnd(17)}${String(d.price).padStart(6)}  with hotel ${String(d.price + builtCost(d, 4)).padStart(6)}  brings ${String(Math.round((100 * c.rent) / c.put)).padStart(4)}  paid in ${String(Math.round((100 * c.good) / c.games)).padStart(3)}%`] : []; })].join('\n'));
    expect(q.open).toBe(0); expect(at(q.people, 0.5)).toBeGreaterThan(50); expect(at(q.people, 0.5)).toBeLessThan(72); expect(good).toBeGreaterThan(0.65); expect(at(q.people, 0.1)).toBeGreaterThan(34); expect(at(q.people, 0.9)).toBeLessThan(100);
    for (const v of q.place) expect(v / q.people.length).toBeLessThan(0.25 + 0.045 + 2.5 * Math.sqrt(0.19 / q.people.length)); // 150 games say it only roughly: with room for two and a half standard deviations
    for (const c of q.city.values()) expect(c.rent / c.put).toBeGreaterThan(0.2); // no deed is useless
  });
  it('two and three players, careless bots and shorter games end as well', () => {
    const two = many(40, 2, [1, 2]), three = many(40, 3, [1]), easy = many(25, 4, [0]), short = many(25, 4, [1, 2], 45); console.log([tell('two players', two), tell('three players', three), tell('careless ones', easy), tell('four players, 45 minutes', short)].join('\n'));
    for (const q of [two, three, easy, short]) expect(q.open).toBe(0); expect(Math.max(...short.people)).toBeLessThan(50); expect(at(short.people, 0.5)).toBeGreaterThan(35);
  });
});
