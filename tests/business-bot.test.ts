/** The computer players of the Business Game: always allowed, quick, never stuck, fair, and better the higher the level. */
import { describe, expect, it } from 'vitest';
import { think, type Level } from '../shared/business/bot.ts';
import { DEEDS, JAIL, cities } from '../shared/business/board.ts';
import { Business, can, deedsOf, offerKey, refuse } from '../shared/business/game.ts';
import type { Action, GameState, Offer, Step } from '../shared/business/types.ts';
import { Rng } from '../shared/rng.ts';

/** Money at the start. */ const M = 35_000;
interface Game { b: Business; order: Level[]; r: Rng }
const game = (seed: number, order: Level[], minutes = 0): Game => { const r = new Rng(seed); return { r, order, b: new Business({ players: order.map((_, i) => ({ id: i + 1, token: i })), cash: M, minutes }, () => r.next()) }; };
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
  const q = [6, 5, 1, 2, 1, 2, 1, 2], r = new Rng(3), b = new Business({ players: [1, 2, 3, 4].map((id) => ({ id, token: id })), cash: M, minutes: 0 }, () => (q.length ? (q.shift()! - 0.5) / 6 : r.next())); for (let i = 1; i <= 4; i++) b.act(i, { a: 'throw' });
  const s = b.state; return { b, s, own: (id, ...l) => { for (const i of l) s.deeds[i]!.owner = id; }, ask: (level, seed = 1) => { const n = new Rng(seed), a = think(s, s.asked, level, () => n.next()); expect(refuse(s, s.asked, a)).toBe(''); return a; } };
}
const LEVELS = [0, 1, 2] as const, BROWN = [1, 4, 6], BLUE = [8, 10, 11], ALL = DEEDS.flatMap((d) => (d ? [d.i] : []));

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
  it('buys the third city of a colour, even when it has to mortgage something for it', () => {
    for (const level of [1, 2] as const) { const t = scene(); t.own(1, 4, 6, 24); t.s.players[0]!.at = 1; t.s.phase = 'buy'; expect(t.ask(level)).toEqual({ a: 'buy' }); t.s.players[0]!.cash = 1000; expect(t.ask(level)).toEqual({ a: 'mortgage', deed: 24 }); }
  });
  /** The most player 2 bids for a deed when somebody always bids against it. set: who owns what. */
  const highest = (level: Level, deed: number, set: (t: ReturnType<typeof scene>) => void, cash = M) => {
    const t = scene(); set(t); t.s.players[1]!.cash = cash; let top = 0;
    for (let b = 0; b < M; b += 200) { t.s.phase = 'auction'; t.s.auction = { deed, bid: b, by: b ? 3 : 0, in: [2, 3] }; t.s.asked = 2; const a = t.ask(level); if (a.a === 'fold') break; if (a.a === 'bid') { top = a.to; expect(a.to).toBeLessThanOrEqual(cash); } } return top;
  };
  it('bids more for the third city of a colour, its own or that of somebody else, and never more than it has', () => {
    for (const level of [1, 2] as const) {
      const price = DEEDS[1]!.price, plain = highest(level, 1, () => 0), third = highest(level, 1, (t) => t.own(2, 4, 6)), block = highest(level, 1, (t) => t.own(3, 4, 6)); expect(plain).toBeGreaterThan(price * 0.7); expect(plain).toBeLessThan(price * 2);
      expect(third).toBeGreaterThan(plain * 1.3); expect(block).toBeGreaterThan(plain); expect(highest(level, 1, (t) => t.own(2, 4, 6), 1000)).toBeLessThanOrEqual(1000);
    }
  });
  it('the second city of a colour counts for something, the third for much more, and less when somebody else already has one', () => {
    for (const level of [1, 2] as const) {
      const plain = highest(level, 1, () => 0), second = highest(level, 1, (t) => t.own(2, 4)), third = highest(level, 1, (t) => t.own(2, 4, 6)), shared = highest(level, 1, (t) => { t.own(2, 4); t.own(3, 6); });
      expect(second).toBeGreaterThan(plain); expect(third).toBeGreaterThan(second); expect(shared).toBeLessThan(second);
    }
  });
  it('trades for the third city, and is not stingy about it', () => {
    for (const level of [1, 2] as const) {
      let asked = 0; for (let seed = 1; seed <= 12; seed++) { const t = scene(); t.own(1, 1, 4, 3); t.own(2, 6, 8, 13); t.s.players[0]!.at = 18; t.s.phase = 'end'; const a = t.ask(level, seed); if (a.a !== 'offer') continue; asked++; const o = a.offer; expect(o.to).toBe(2); expect(o.get).toEqual([6]); const face = o.give.reduce((n, i) => n + DEEDS[i]!.price, 0) + o.cash; expect(face).toBeGreaterThanOrEqual(DEEDS[6]!.price); } expect(asked).toBeGreaterThan(1);
    }
  });
  it('builds evenly when it can afford it, and keeps something back when a dear space is near', () => {
    for (const level of [1, 2] as const) {
      const t = scene(); t.own(1, ...BROWN); t.s.players[0]!.cash = 50_000; t.s.phase = 'end'; t.s.offers = 1; let n = 0; for (;;) { const a = t.ask(level, n + 1); if (a.a !== 'build') break; expect(t.b.act(1, a)).toBe(null); n++; } expect(n).toBeGreaterThan(5);
      const u = scene(); u.own(1, ...BROWN); u.own(2, ...BLUE); for (const i of BLUE) u.s.deeds[i]!.houses = 3; u.s.phase = 'end'; u.s.offers = 1; u.s.players[0]!.cash = 5000; expect(u.ask(level).a).not.toBe('build');
    }
  });
  it('raises money for a debt as long as that is possible, and gives up only when it is not', () => {
    for (const level of LEVELS) {
      const t = scene(); t.own(1, ...BROWN, 3); for (const i of BROWN) t.s.deeds[i]!.houses = 2; t.s.houses -= 6; t.s.players[0]!.cash = 100; t.own(2, 8, 10); t.own(3, 19); t.s.deeds[8]!.houses = 2; t.s.houses -= 2; t.s.players[0]!.at = 8; t.s.offers = 9;
      t.s.phase = 'debt'; t.s.debt = { from: 1, to: 2, amount: 4600, why: 'rent' }; t.s.todo = [{ t: 'rest' }]; for (let i = 0; i < 20 && t.s.debt; i++) { const a = t.ask(level, i); expect(['mortgage', 'sell']).toContain(a.a); expect(t.b.act(1, a)).toBe(null); } expect(t.s.debt).toBe(null);
      const u = scene(); u.own(1, 1); u.s.deeds[1]!.mortgaged = true; u.s.players[0]!.cash = 100; u.s.offers = 9; u.s.phase = 'debt'; u.s.debt = { from: 1, to: 2, amount: 4600, why: 'rent' }; expect(u.ask(level)).toEqual({ a: 'giveup' });
    }
  });
  it('answers offers fairly: takes a gift, turns down what is clearly bad, wants more for the third city of a colour', () => {
    for (const level of LEVELS) {
      const answer = (give: number[], get: number[], cash: number) => { const t = scene(); t.own(1, 3, 1, 4); t.own(2, 6, 24, 12); t.s.offer = { from: 1, to: 2, give, get, cash }; t.s.asked = 2; const a = t.ask(level); return a.a === 'answer' && a.yes; };
      expect(answer([3], [], 0)).toBe(true); expect(answer([], [24], 1000)).toBe(false); expect(answer([], [24], 0)).toBe(false); expect(answer([], [12], 9000)).toBe(true); if (level) expect(answer([], [6], DEEDS[6]!.price)).toBe(false); expect(answer([], [6], 20_000)).toBe(true);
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
