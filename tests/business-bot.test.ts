/** The computer players of Indian Business: always allowed, quick, never stuck, fair, and better the higher the level. */
import { describe, expect, it } from 'vitest';
import { think, type Level } from '../shared/business/bot.ts';
import { DEEDS, JAIL, cities } from '../shared/business/board.ts';
import { Business, can, deedsOf, offerKey, refuse } from '../shared/business/game.ts';
import type { Action, GameState, Offer, Step } from '../shared/business/types.ts';
import { Rng } from '../shared/rng.ts';

interface Game { b: Business; order: Level[]; r: Rng }
const game = (seed: number, order: Level[], minutes = 0): Game => { const r = new Rng(seed); return { r, order, b: new Business({ players: order.map((_, i) => ({ id: i + 1, token: i })), cash: 30_000, minutes }, () => r.next()) }; };
/** Plays to the end; `see` gets every decision before it is carried out. */
function play(g: Game, see?: (s: GameState, id: number, a: Action, ms: number) => void, most = 6000): Step[] {
  const all: Step[] = g.b.take(); let n = 0;
  while (g.b.state.phase !== 'over' && n++ < most) {
    const s = g.b.state, id = s.asked, t = performance.now(), a = think(s, id, g.order[id - 1]!, () => g.r.next()); see?.(s, id, a, performance.now() - t);
    const no = g.b.act(id, a); if (no) throw new Error(`${JSON.stringify(a)}: ${no} ${JSON.stringify(s)}`); all.push(...g.b.take()); g.b.time(6000);
  }
  return all;
}
/** A game that has begun, player 1 on turn, to be arranged by hand. */
function scene(): { b: Business; s: GameState; own(id: number, ...l: number[]): void; ask(level: Level, seed?: number): Action } {
  const q = [6, 5, 1, 2, 1, 2, 1, 2], r = new Rng(3), b = new Business({ players: [1, 2, 3, 4].map((id) => ({ id, token: id })), cash: 30_000, minutes: 0 }, () => (q.length ? (q.shift()! - 0.5) / 6 : r.next())); for (let i = 1; i <= 4; i++) b.act(i, { a: 'throw' });
  const s = b.state; return { b, s, own: (id, ...l) => { for (const i of l) s.deeds[i]!.owner = id; }, ask: (level, seed = 1) => { const n = new Rng(seed), a = think(s, s.asked, level, () => n.next()); expect(refuse(s, s.asked, a)).toBe(''); return a; } };
}
const LEVELS = [0, 1, 2] as const, BROWN = [1, 3, 4], ALL = DEEDS.flatMap((d) => (d ? [d.i] : []));

describe('bots', () => {
  it('play whole games with 2 to 4 at the table, quickly, politely and to the end', () => {
    const times: number[] = []; let offers = 0, open = 0, yes = 0;
    for (const [i, order] of ([[0, 0, 0, 0], [1, 1, 1, 1], [2, 2, 2, 2], [0, 1, 2, 1], [2, 0, 1], [1, 1, 1], [0, 0, 0], [2, 1], [0, 0], [2, 2], [1, 0]] as Level[][]).entries()) for (const minutes of [0, 30]) {
      const g = game(100 + i, order, minutes); let round = -1, made = 0, lastNo = ''; const said = new Map<string, number>(), ends = play(g, (s, _id, a, ms) => {
        times.push(ms); if (s.round !== round) { round = s.round; made = 0; }
        if (a.a === 'offer') { offers++; if (!s.debt) expect(++made, 'one offer a turn').toBe(1); expect(s.refused).not.toContain(offerKey(a.offer)); lastNo = offerKey(a.offer); }
        if (a.a === 'answer') { if (a.yes) yes++; else said.set(lastNo, (said.get(lastNo) ?? 0) + 1); }
        if (a.a === 'giveup') expect(s.phase, 'only gives up a debt').toBe('debt');
      }); expect(ends.length).toBeGreaterThan(50); if (g.b.state.phase !== 'over') open++; for (const n of said.values()) expect(n).toBeLessThan(4);
    }
    times.sort((a, b) => a - b); const avg = times.reduce((n, t) => n + t, 0) / times.length, most = times[Math.floor(times.length * 0.995)]!;
    console.log(`bots: ${times.length} decisions, ${avg.toFixed(3)} ms each, 99.5% under ${most.toFixed(2)} ms; ${offers} offers, ${yes} accepted; ${open} games without an end`); expect(avg).toBeLessThan(1); expect(most).toBeLessThan(5); expect(open).toBe(0);
  });
  it('the higher the level the more it wins', () => {
    const wins = (a: Level, b: Level, n: number) => { let w = 0; for (let i = 0; i < n; i++) { const order = [0, 1, 2, 3].map((k) => ((k + i) % 2 ? a : b)) as Level[], g = game(5000 + i * 7, order); play(g); if (order[g.b.state.result[0]!.id - 1] === a) w++; } return w / n; };
    const normal = wins(1, 0, 24), strong = wins(2, 0, 24), best = wins(2, 1, 40); console.log(`wins: normal against careless ${normal.toFixed(2)}, strong against careless ${strong.toFixed(2)}, strong against normal ${best.toFixed(2)}`);
    expect(normal).toBeGreaterThan(0.5); expect(strong).toBeGreaterThan(0.6); expect(best).toBeGreaterThan(0.5);
  });
  it('buys what completes a colour, even when it has to mortgage something for it', () => {
    for (const level of [1, 2] as const) { const t = scene(); t.own(1, 3, 4, 17); t.s.players[0]!.at = 1; t.s.phase = 'buy'; expect(t.ask(level)).toEqual({ a: 'buy' }); t.s.players[0]!.cash = 1000; expect(t.ask(level)).toEqual({ a: 'mortgage', deed: 17 }); }
  });
  it('bids more for what completes a colour, its own or that of somebody else, and never more than it has', () => {
    for (const level of [1, 2] as const) {
      const bid = (own: number, others: number, cash = 30_000) => { const t = scene(); if (own) t.own(2, ...BROWN.slice(1)); if (others) t.own(3, ...BROWN.slice(1)); t.s.players[1]!.cash = cash; let top = 0; for (let b = 0; b < 30_000; b += 200) { t.s.phase = 'auction'; t.s.auction = { deed: 1, bid: b, by: b ? 3 : 0, in: [2, 3] }; t.s.asked = 2; const a = t.ask(level); if (a.a === 'fold') break; if (a.a === 'bid') { top = a.to; expect(a.to).toBeLessThanOrEqual(cash); } } return top; };
      const plain = bid(0, 0); expect(plain).toBeGreaterThan(DEEDS[1]!.price * 0.7); expect(plain).toBeLessThan(DEEDS[1]!.price * 2); expect(bid(1, 0)).toBeGreaterThan(plain * 1.3); expect(bid(0, 1)).toBeGreaterThan(plain); expect(bid(1, 0, 1000)).toBeLessThanOrEqual(1000);
    }
  });
  it('builds evenly when it can afford it, and keeps something back when a dear space is near', () => {
    for (const level of [1, 2] as const) {
      const t = scene(); t.own(1, ...BROWN); t.s.phase = 'end'; t.s.offers = 1; let n = 0; for (;;) { const a = t.ask(level, n + 1); if (a.a !== 'build') break; expect(t.b.act(1, a)).toBe(null); n++; } expect(n).toBeGreaterThan(5);
      const u = scene(); u.own(1, ...BROWN); u.own(2, 6, 8, 9); for (const i of [6, 8, 9]) u.s.deeds[i]!.houses = 3; u.s.phase = 'end'; u.s.offers = 1; u.s.players[0]!.cash = 5000; expect(u.ask(level).a).not.toBe('build');
    }
  });
  it('raises money for a debt as long as that is possible, and gives up only when it is not', () => {
    for (const level of LEVELS) {
      const t = scene(); t.own(1, ...BROWN, 5); for (const i of BROWN) t.s.deeds[i]!.houses = 2; t.s.houses -= 6; t.s.players[0]!.cash = 100; t.own(2, 6, 8, 9); t.s.deeds[6]!.houses = 2; t.s.houses -= 2; t.s.deeds[8]!.owner = 3; t.s.players[0]!.at = 6; t.s.offers = 9;
      t.s.phase = 'debt'; t.s.debt = { from: 1, to: 2, amount: 4600, why: 'rent' }; t.s.todo = [{ t: 'rest' }]; for (let i = 0; i < 20 && t.s.debt; i++) { const a = t.ask(level, i); expect(['mortgage', 'sell']).toContain(a.a); expect(t.b.act(1, a)).toBe(null); } expect(t.s.debt).toBe(null);
      const u = scene(); u.own(1, 1); u.s.deeds[1]!.mortgaged = true; u.s.players[0]!.cash = 100; u.s.offers = 9; u.s.phase = 'debt'; u.s.debt = { from: 1, to: 2, amount: 4600, why: 'rent' }; expect(u.ask(level)).toEqual({ a: 'giveup' });
    }
  });
  it('answers offers fairly: takes a gift, turns down what is clearly bad, wants more for the last city of a colour', () => {
    for (const level of LEVELS) {
      const answer = (give: number[], get: number[], cash: number, set?: (t: ReturnType<typeof scene>) => void) => { const t = scene(); t.own(1, 5, 1, 3); t.own(2, 4, 17, 25); set?.(t); t.s.offer = { from: 1, to: 2, give, get, cash }; t.s.asked = 2; const a = t.ask(level); return a.a === 'answer' && a.yes; };
      expect(answer([5], [], 0)).toBe(true); expect(answer([], [17], 1000)).toBe(false); expect(answer([], [17], 0)).toBe(false); expect(answer([], [25], 9000)).toBe(true); if (level) expect(answer([], [4], DEEDS[4]!.price)).toBe(false); expect(answer([], [4], 20_000)).toBe(true);
    }
  });
  it('offers what a person would find reasonable: at least the printed price for a single deed, and enough money left', () => {
    let n = 0, dear = 0; for (let i = 0; i < 12; i++) play(game(900 + i, i % 2 ? [2, 1, 2, 1] : [1, 1, 1, 1]), (s, id, a) => {
      if (a.a !== 'offer' || s.debt) return; const o: Offer = a.offer, face = (l: number[]) => l.reduce((v, d) => v + (s.deeds[d]!.mortgaged ? 0.5 : 1) * DEEDS[d]!.price, 0); n++; expect(o.from).toBe(id); expect(o.give.length + o.get.length).toBeLessThan(5);
      if (!o.give.length) expect(o.cash).toBeGreaterThanOrEqual(face(o.get) * 0.85); const his = face(o.give) + o.cash - face(o.get); if (his < -0.5 * face(o.get)) dear++; expect(s.players[id - 1]!.cash - o.cash).toBeGreaterThanOrEqual(0);
    }); expect(n).toBeGreaterThan(30); expect(dear / n).toBeLessThan(0.15);
  });
  it('leaves the jail early in the game and stays when it is the safer place', () => {
    for (const level of [1, 2] as const) { const t = scene(); const p = t.s.players[0]!; p.at = JAIL; p.jailed = true; p.jailTurns = 1; t.s.tries = 3; expect(t.ask(level)).toEqual({ a: 'fine' }); for (const i of ALL) t.s.deeds[i]!.owner = 2; for (const c of cities(3)) t.s.deeds[c.i]!.houses = 3; expect(t.ask(level)).toEqual({ a: 'throw' }); }
  });
  it('never builds itself into a circle: a turn has an end', () => {
    for (let i = 0; i < 6; i++) { const g = game(40 + i, [2, 2, 1, 0]); let round = 0, moves = 0; play(g, (s) => { if (s.round !== round) { round = s.round; moves = 0; } if (++moves > 140) throw new Error(`turn ${round}: ${JSON.stringify(can(s, s.asked))}`); }); expect(deedsOf(g.b.state, g.b.state.result[0]!.id).length).toBeGreaterThan(0); }
  });
});
