/** Every numbered rule of docs/business.md, then thousands of random moves, allowed and not. */
import { describe, expect, it } from 'vitest';
import { CLUB, DEEDS, ENOUGH, JAIL, REST, RULES, SIZE, SQUARES, cities } from '../shared/business/board.ts';
import { CHANCE, COMMUNITY, cardText } from '../shared/business/cards.ts';
import { Business, can, checkOffer, complete, copy, deedWorth, deedsOf, holds, interest, liftCost, raise, refuse, rentOf, sellGain, worth } from '../shared/business/game.ts';
import { SENTENCES, fill, say, understand, type Sentence } from '../shared/business/sentences.ts';
import { GROUPS, type Action, type GameEvent, type GameState, type Offer } from '../shared/business/types.ts';
import { Rng } from '../shared/rng.ts';

/** Money at the start, unless a test wants something else. */ const M = 35_000;
/** A table with dice that show what the test wants. roll(1, 2) = the player on turn throws 1 and 2. */
function table(n = 4, cash = M, minutes = 0) {
  const next: number[] = [], r = new Rng(7), b = new Business({ players: [1, 2, 3, 4].slice(0, n).map((id) => ({ id, token: id })), cash, minutes }, () => (next.length ? (next.shift()! - 0.5) / 6 : r.next()));
  const ev: GameEvent[] = [], s = b.state, p = (id: number) => s.players[id - 1]!;
  const no = (id: number, a: Action) => { const w = b.act(id, a); ev.push(...b.take().map((q) => q.e)); return w; }, ok = (id: number, a: Action) => { const w = no(id, a); if (w) throw new Error(`${a.a}: ${w}`); };
  const roll = (x: number, y: number) => { next.push(x, y); ok(s.asked, { a: 'throw' }); }, own = (id: number, ...l: number[]) => { for (const i of l) s.deeds[i]!.owner = id; }, put = (h: number, ...l: number[]) => { for (const i of l) { s.deeds[i]!.houses = h; if (h < 4) s.houses -= h; else s.hotels--; } };
  /** Everybody throws for the first turn: player 1 begins. */ const start = () => { roll(6, 5); for (let i = 1; i < n; i++) roll(1, 2); ev.length = 0; return t; };
  /** Ends turns, without anything happening, until this player is on turn. */ const until = (id: number) => { while (s.turn !== id) { p(s.turn).jailed = false; s.phase = 'end'; ok(s.turn, { a: 'end' }); } };
  const has = (k: GameEvent['k']) => ev.filter((e) => e.k === k), offer = (from: number, to: number, give: number[], get: number[], cash = 0): Action => ({ a: 'offer', offer: { from, to, give, get, cash } });
  const t = { b, s, p, ev, no, ok, roll, own, put, start, until, has, offer }; return t;
}
/** The three brown cities, the three blue ones, everything that can be owned. */
const BROWN = [1, 4, 6], BLUE = [8, 10, 11], ALL = DEEDS.flatMap((d) => (d ? [d.i] : []));

describe('rules, by their number in docs/business.md', () => {
  it('1: the last player who is not bankrupt wins', () => {
    const t = table(3).start(); t.ok(1, { a: 'giveup' }); expect(t.s.phase).toBe('roll'); expect(t.s.turn).toBe(2); t.ok(2, { a: 'giveup' });
    expect(t.s.phase).toBe('over'); expect(t.s.result.map((r) => r.id)).toEqual([3, 2, 1]); expect(t.s.players.map((p) => p.out)).toEqual([3, 2, 0]); expect(t.s.asked).toBe(0); expect(t.ev.at(-1)).toEqual({ k: 'over', id: 3 });
  });
  it('2: everybody starts with the same money, and the bank never runs out', () => {
    for (const cash of [30_000, 35_000, 40_000, 50_000]) expect(table(4, cash).s.players.every((p) => p.cash === cash)).toBe(true);
    const t = table(2, 50_000).start(); for (let i = 0; i < 500; i++) { t.p(t.s.turn).at = SIZE - 2; t.roll(1, 1); expect(t.s.players.every((p) => p.cash >= 50_000)).toBe(true); t.s.again = false; t.s.phase = 'end'; t.ok(t.s.turn, { a: 'end' }); }
    expect(t.p(1).cash + t.p(2).cash).toBe(100_000 + 500 * RULES.go);
  });
  it('3: the highest total begins, equal highest throw again, then clockwise', () => {
    const t = table(4); t.roll(5, 5); t.roll(1, 1); t.roll(6, 4); t.roll(6, 3); expect(t.s.phase).toBe('order'); expect(t.s.asked).toBe(1); expect(t.s.order).toEqual({ 2: 0, 4: 0 });
    t.roll(1, 1); expect(t.s.asked).toBe(3); expect(t.no(2, { a: 'throw' })).toBeTruthy(); t.roll(1, 1); expect(t.s.asked).toBe(1); t.roll(1, 2); t.roll(3, 1); // equal once more; a total below that of the others still wins
    expect(t.s.turn).toBe(3); expect(t.s.phase).toBe('roll'); expect(t.has('first')).toEqual([{ k: 'first', id: 3 }]);
    const order = [3]; for (let i = 0; i < 4; i++) { t.s.phase = 'end'; t.ok(t.s.turn, { a: 'end' }); order.push(t.s.turn); } expect(order).toEqual([3, 4, 1, 2, 3]); expect(t.s.round).toBe(5);
  });
  it('4: walks the total of the dice; Collect Salary brings 2,000 when passed or stopped on', () => {
    const t = table().start(); t.p(1).at = 31; t.roll(3, 4); expect(t.p(1).at).toBe(2); expect(t.ev.filter((e) => e.k === 'pay' && e.why === 'go')).toEqual([{ k: 'pay', from: 0, to: 1, amount: 2000, why: 'go' }]); expect(t.has('move')[0]).toEqual({ k: 'move', id: 1, from: 31, to: 2, steps: 7, straight: false });
    const u = table().start(); u.p(1).at = 31; u.roll(1, 4); expect(u.p(1).at).toBe(0); expect(u.p(1).cash).toBe(M + 2000);
  });
  it('5: a double throws again, the third one goes straight to jail without the salary', () => {
    const t = table().start(); for (const i of ALL) t.own(1, i); t.p(1).at = 20; t.roll(5, 5); expect(t.p(1).at).toBe(30); expect(t.s.phase).toBe('roll'); expect(t.s.asked).toBe(1); expect(t.no(1, { a: 'end' })).toBe(SENTENCES.throwFirst);
    t.roll(2, 2); expect(t.p(1).at).toBe(34); expect(t.s.doubles).toBe(2); const cash = t.p(1).cash; t.roll(4, 4); expect(t.p(1)).toMatchObject({ at: JAIL, jailed: true, cash }); expect(t.s.phase).toBe('end'); expect(t.s.again).toBe(false); expect(t.has('move').at(-1)).toMatchObject({ from: 34, to: JAIL, straight: true });
    t.ok(1, { a: 'end' }); expect(t.s.turn).toBe(2);
    const u = table().start(); u.p(1).at = JAIL - 6; u.roll(3, 3); expect(u.p(1).jailed).toBe(true); expect(u.s.phase).toBe('end'); // a double that leads to jail does not throw again
  });
  it('6: buying at the printed price', () => {
    const t = table().start(); t.roll(1, 3); expect(t.s.phase).toBe('buy'); expect(t.has('offer4')).toEqual([{ k: 'offer4', id: 1, deed: 4 }]); expect(t.no(1, { a: 'throw' })).toBeTruthy(); t.ok(1, { a: 'buy' });
    expect(t.s.deeds[4]!.owner).toBe(1); expect(t.p(1).cash).toBe(M - DEEDS[4]!.price); expect(t.s.phase).toBe('end');
  });
  it('6: whoever says no makes the bank auction it to everybody, that player included', () => {
    const t = table().start(); t.roll(1, 3); t.ok(1, { a: 'pass' }); expect(t.s.phase).toBe('auction'); expect(t.s.auction!.in).toEqual([2, 3, 4, 1]); expect(t.no(2, { a: 'bid', to: 50 })).toBeTruthy(); expect(can(t.s, 2).bid).toEqual({ min: 100, max: M });
    t.ok(2, { a: 'bid', to: 100 }); expect(t.no(3, { a: 'bid', to: 100 })).toBeTruthy(); expect(t.no(3, { a: 'bid', to: M + 100 })).toBeTruthy(); expect(t.no(1, { a: 'bid', to: 500 })).toBeTruthy();
    t.ok(3, { a: 'fold' }); t.ok(4, { a: 'bid', to: 900 }); t.ok(1, { a: 'bid', to: 1000 }); t.ok(2, { a: 'fold' }); t.ok(4, { a: 'fold' });
    expect(t.s.deeds[4]!.owner).toBe(1); expect(t.p(1).cash).toBe(M - 1000); expect(t.s.phase).toBe('end'); expect(t.s.asked).toBe(1); expect(t.s.auction).toBe(null);
  });
  it('6: nobody bids: it stays with the bank; the only bidder pays the bid; after a double the throw is still there', () => {
    const t = table(2).start(); t.roll(2, 2); t.ok(1, { a: 'pass' }); t.ok(2, { a: 'fold' }); expect(t.s.asked).toBe(1); t.ok(1, { a: 'fold' }); expect(t.has('unsold')).toHaveLength(1); expect(t.s.deeds[4]!.owner).toBe(0); expect(t.s.phase).toBe('roll'); expect(t.s.asked).toBe(1);
    t.p(1).at = 0; t.roll(1, 3); t.ok(1, { a: 'pass' }); t.ok(2, { a: 'fold' }); t.ok(1, { a: 'bid', to: 100 }); expect(t.s.deeds[4]!.owner).toBe(1); expect(t.p(1).cash).toBe(M - 100);
  });
  it('6: short of money: may raise it first, and without any chance the auction comes at once; whoever cannot bid is not asked', () => {
    const t = table(3).start(); t.own(1, 24); t.p(1).cash = 1000; t.roll(1, 3); expect(t.s.phase).toBe('buy'); expect(can(t.s, 1).buy).toBe(false); expect(can(t.s, 1).why).toBe('You need ₹3,000 more to buy Chandigarh.'); expect(t.no(1, { a: 'buy' })).toContain('₹3,000');
    t.ok(1, { a: 'mortgage', deed: 24 }); expect(t.s.phase).toBe('buy'); t.ok(1, { a: 'buy' }); expect(t.s.deeds[4]!.owner).toBe(1);
    const u = table(3).start(); u.p(1).cash = 2000; u.p(2).cash = 99; u.roll(1, 3); expect(u.s.phase).toBe('auction'); expect(u.s.asked).toBe(3); expect(u.has('fold')).toEqual([{ k: 'fold', id: 2 }]);
  });
  it('6: the bank sells only to those the dice brought: carried to a free deed by a card, nothing is sold or auctioned, and the turn goes on', () => {
    const t = table().start(); t.p(1).at = 34; t.roll(4, 5); expect(t.p(1)).toMatchObject({ at: 24, cash: M + 2000 }); expect(t.has('offer4')).toEqual([]); expect(t.s).toMatchObject({ phase: 'end', asked: 1, auction: null }); expect(t.s.deeds[24]!.owner).toBe(0); t.ok(1, { a: 'end' }); expect(t.s.turn).toBe(2);
    const u = table().start(); u.p(1).at = 8; u.roll(2, 6); expect(u.p(1)).toMatchObject({ at: 26, cash: M }); expect(u.has('offer4')).toEqual([]); expect(u.s.phase).toBe('end');
  });
  it('7: rent, double for whoever owns the whole colour, none for a mortgage, half from jail', () => {
    const t = table().start(), d = DEEDS[4]!; t.own(2, 4); t.roll(1, 3); expect(t.p(1).cash).toBe(M - d.rent[0]!); expect(t.p(2).cash).toBe(M + d.rent[0]!); expect(t.has('pay')).toEqual([{ k: 'pay', from: 1, to: 2, amount: d.rent[0], why: 'rent', deed: 4 }]);
    t.own(2, 1); t.own(3, 6); expect(rentOf(t.s, 4)).toBe(d.rent[0]); expect(rentOf(t.s, 6)).toBe(DEEDS[6]!.rent[0]); t.own(2, ...BROWN); expect(rentOf(t.s, 4)).toBe(2 * d.rent[0]!); // two are not enough
    t.put(1, 1); expect(rentOf(t.s, 1)).toBe(DEEDS[1]!.rent[1]); expect(rentOf(t.s, 4)).toBe(2 * d.rent[0]!); expect(rentOf(t.s, 4, 4)).toBe(d.rent[4]);
    t.p(2).jailed = true; expect(rentOf(t.s, 1)).toBe(DEEDS[1]!.rent[1]! / 2); expect(rentOf(t.s, 4)).toBe(d.rent[0]); t.p(2).jailed = false; t.s.deeds[4]!.mortgaged = true; expect(rentOf(t.s, 4)).toBe(0); expect(rentOf(t.s, 6)).toBe(2 * DEEDS[6]!.rent[0]!);
    const u = table().start(); u.own(2, 4); u.s.deeds[4]!.mortgaged = true; u.roll(1, 3); expect(u.has('pay')).toHaveLength(0); expect(u.s.phase).toBe('end');
  });
  it('7: a colour belongs to one player only when all three cities do', () => {
    for (let g = 0; g < GROUPS.length; g++) { const t = table().start(), [a, b, c] = cities(g).map((d) => d.i) as [number, number, number]; t.own(1, a, b); t.own(2, c); expect([1, 2, 3].map((id) => complete(t.s, g, id))).toEqual([false, false, false]); expect(holds(t.s, g, 1)).toBe(2); for (const i of [a, b]) { expect(rentOf(t.s, i)).toBe(DEEDS[i]!.rent[0]); expect(t.no(1, { a: 'build', deed: i })).toBe(`You need all three ${GROUPS[g]!.name.toLowerCase()} cities.`); } t.own(1, c); expect(complete(t.s, g, 1)).toBe(true); t.ok(1, { a: 'build', deed: c }); }
  });
  it('8: building needs all three cities of the colour, evenly up to three houses, then the hotel', () => {
    const t = table().start(); t.own(1, 1, 4); t.own(2, 6); expect(t.no(1, { a: 'build', deed: 1 })).toBe('You need all three brown cities.'); t.own(1, 6); t.ok(1, { a: 'build', deed: 1 }); expect(t.p(1).cash).toBe(M - DEEDS[1]!.house); expect(t.s.houses).toBe(31); t.p(1).cash = 99_000;
    expect(t.no(1, { a: 'build', deed: 1 })).toContain('evenly'); for (const i of [4, 6, 1, 6, 4, 1]) t.ok(1, { a: 'build', deed: i }); expect(t.no(1, { a: 'build', deed: 1 })).toContain('evenly'); t.ok(1, { a: 'build', deed: 4 }); t.ok(1, { a: 'build', deed: 6 });
    expect(t.s.houses).toBe(32 - 9); t.ok(1, { a: 'build', deed: 6 }); expect(t.s.deeds[6]!.houses).toBe(4); expect(t.s.houses).toBe(32 - 6); expect(t.s.hotels).toBe(11); expect(t.no(1, { a: 'build', deed: 6 })).toContain('hotel'); expect(t.no(1, { a: 'build', deed: 8 })).toBeTruthy(); expect(t.no(1, { a: 'build', deed: 5 })).toBeTruthy();
  });
  it('8: whoever gives one of the three away cannot go on building, and neither can the new owner, until somebody has all three again', () => {
    const t = table(4, 50_000).start(); t.own(1, ...BROWN); for (const i of BROWN) t.ok(1, { a: 'build', deed: i }); t.ok(1, t.offer(1, 2, [1], [], -5000)); t.ok(2, { a: 'answer', yes: true }); expect(t.s.deeds[1]).toMatchObject({ owner: 2, houses: 1 });
    expect(t.no(1, { a: 'build', deed: 4 })).toBe('You need all three brown cities.'); t.s.deeds[4]!.houses = 3; expect(t.no(1, { a: 'build', deed: 4 })).toBe('A hotel needs all three brown cities.'); t.s.deeds[4]!.houses = 1; t.until(2); expect(t.no(2, { a: 'build', deed: 1 })).toBe('You need all three brown cities.'); t.ok(2, { a: 'sell', deed: 1 });
    t.own(1, 1); t.until(1); expect(t.no(1, { a: 'build', deed: 4 })).toBe('Build evenly: Cochin is next.'); t.ok(1, { a: 'build', deed: 1 }); t.ok(1, { a: 'build', deed: 4 });
  });
  it('8: in the own turn before throwing or before ending it, and never beside a mortgage', () => {
    const t = table().start(); t.own(2, ...BROWN); t.own(1, ...BLUE); expect(t.no(2, { a: 'build', deed: 1 })).toBeTruthy(); t.ok(1, { a: 'mortgage', deed: 10 }); expect(t.no(1, { a: 'build', deed: 8 })).toContain('Delhi'); expect(t.no(1, { a: 'build', deed: 10 })).toContain('mortgage'); t.ok(1, { a: 'lift', deed: 10 });
    t.roll(6, 6); expect(t.s.phase).toBe('buy'); expect(t.no(1, { a: 'build', deed: 8 })).toBeTruthy(); t.ok(1, { a: 'buy' }); t.s.again = false; t.s.phase = 'end'; t.ok(1, { a: 'build', deed: 8 }); t.ok(1, { a: 'end' }); expect(t.no(1, { a: 'build', deed: 10 })).toBeTruthy();
  });
  it('9: 32 houses and 12 hotels; without one in the bank one must wait until somebody gives one back', () => {
    const t = table().start(); expect([t.s.houses, t.s.hotels]).toEqual([32, 12]); t.own(1, ...BROWN); t.own(2, ...BLUE); t.put(1, 8); t.s.houses = 1; t.ok(1, { a: 'build', deed: 1 }); expect(t.s.houses).toBe(0); expect(t.no(1, { a: 'build', deed: 4 })).toContain('no house left'); t.until(2); t.ok(2, { a: 'sell', deed: 8 }); t.until(1); t.ok(1, { a: 'build', deed: 4 });
    t.s.houses = 0; for (const i of BROWN) t.s.deeds[i]!.houses = 3; t.s.hotels = 0; expect(t.no(1, { a: 'build', deed: 1 })).toContain('no hotel left'); t.s.hotels = 1; t.ok(1, { a: 'build', deed: 1 }); expect(t.s.houses).toBe(3);
  });
  it('10: buildings go back for half their cost, evenly; a hotel turns into three houses', () => {
    const t = table().start(), half = DEEDS[1]!.house / 2; t.own(1, ...BROWN); t.put(3, 4, 6); t.put(4, 1); t.p(1).cash = 0; expect(t.no(1, { a: 'sell', deed: 4 })).toContain('Cochin'); t.ok(1, { a: 'sell', deed: 1 }); expect(t.s.deeds[1]!.houses).toBe(3); expect(t.p(1).cash).toBe(half); expect(t.s.houses).toBe(32 - 9); expect(t.s.hotels).toBe(12);
    t.ok(1, { a: 'sell', deed: 1 }); expect(t.no(1, { a: 'sell', deed: 1 })).toContain('evenly'); expect(t.no(1, { a: 'sell', deed: 9 })).toBeTruthy();
  });
  it('10: a hotel goes back while the bank has too few houses: what is missing is paid out too', () => {
    const t = table().start(), half = DEEDS[1]!.house / 2, half4 = DEEDS[4]!.house / 2; t.own(1, ...BROWN); t.put(4, ...BROWN); t.s.houses = 2; t.p(1).cash = 0; expect(sellGain(t.s, 1)).toEqual({ cash: 2 * half, houses: 2 }); t.ok(1, { a: 'sell', deed: 1 }); expect(t.s.houses).toBe(0); expect(t.p(1).cash).toBe(2 * half);
    t.ok(1, { a: 'sell', deed: 4 }); expect(t.s.deeds[4]!.houses).toBe(0); expect(t.p(1).cash).toBe(2 * half + 4 * half4); expect(t.s.hotels).toBe(11);
  });
  it('11: the total of the dice decides; odd is good on Fortune and bad on City Fund', () => {
    const good = (c: (typeof CHANCE)[number]) => !c.jail && (c.cash ?? 0) >= 0 && (c.each ?? 0) >= 0 && !c.build;
    expect(CHANCE).toHaveLength(11); expect(COMMUNITY).toHaveLength(11); expect(SQUARES.filter((q) => q.kind === 'chance').map((q) => q.name)).toEqual(['Fortune', 'Fortune']); expect(SQUARES.filter((q) => q.kind === 'community').map((q) => q.name)).toEqual(['City Fund']);
    for (let total = 2; total <= 12; total++) { expect(good(CHANCE[total - 2]!), `Fortune ${total}`).toBe(total % 2 === 1); expect(good(COMMUNITY[total - 2]!), `City Fund ${total}`).toBe(total % 2 === 0); }
    const all = [...CHANCE, ...COMMUNITY]; expect(all.filter((c) => c.jail)).toHaveLength(1); expect(all.flatMap((c) => c.go ?? []).sort((a, b) => a - b)).toEqual([0, 24, 26, REST]);
  });
  it('11: the texts say what happens, in both languages', () => {
    const all = [...CHANCE, ...COMMUNITY], inr = (v: number) => `₹${Math.abs(v).toLocaleString('en-IN')}`, hi: Record<number, string> = { 0: 'वेतन', 24: 'एयरवेज़', 26: 'शिमला', 27: 'विश्राम गृह' };
    for (const lang of ['en', 'hi'] as const) { expect(new Set(all.map((c) => c.text[lang])).size).toBe(22); for (const c of all) { for (const v of [c.cash, c.each, ...(c.build ?? [])]) if (v) expect(c.text[lang]).toContain(inr(v)); if (c.go !== undefined) expect(c.text[lang]).toContain(lang === 'hi' ? hi[c.go] : SQUARES[c.go]!.name); expect(c.text[lang].length).toBeLessThan(130); } }
    for (const c of all) { expect(c.text.hi).toMatch(/[\u0900-\u097f]{2}.*[।!]$/u); expect(c.text.hi).not.toMatch(/[A-Za-z]/); expect(c.text.en).not.toMatch(/\bGO\b|Chance|Community/); } expect(cardText('chance', 0, 'hi')).toBe(CHANCE[0]!.text.hi); expect(cardText('community', 10, 'en')).toBe(COMMUNITY[10]!.text.en); expect(cardText('chance', 99, 'en')).toBe('');
  });
  it('11: every card does what it says', () => {
    for (const [deck, from] of [['chance', 7], ['chance', 35], ['community', 16]] as const) for (let n = 0; n < 11; n++) {
      const total = n + 2, a = Math.min(6, total - 1), c = (deck === 'chance' ? CHANCE : COMMUNITY)[n]!, t = table().start(); t.own(1, ...BROWN); t.put(2, 1, 4); t.put(4, 6); t.p(1).at = (from - total + SIZE) % SIZE; const passed = t.p(1).at > from ? 2000 : 0; t.roll(a, total - a);
      expect(t.has('card')).toEqual([{ k: 'card', id: 1, deck, n }]); const back = c.go !== undefined && c.go < from ? 2000 : 0, rest = c.go === REST ? 300 : 0;
      expect(t.p(1).cash, c.text.en).toBe(M + passed + (c.cash ?? 0) + 3 * (c.each ?? 0) - (c.build ? 4 * c.build[0] + c.build[1] : 0) + back + rest); expect(t.p(2).cash).toBe(M - (c.each ?? 0) - rest / 3);
      expect(t.p(1)).toMatchObject({ at: c.jail ? JAIL : c.go ?? from, jailed: !!c.jail }); if (c.go && DEEDS[c.go]) { expect(t.s.phase).not.toBe('buy'); expect(t.s.auction).toBeNull(); expect(t.s.deeds[c.go]!.owner).toBe(0); } if (c.jail) expect(t.s.again).toBe(false);
    }
  });
  it('12: income tax 100 for each deed, wealth tax 100 for each house and hotel, 500 at most', () => {
    const tax = (at: number, set: (t: ReturnType<typeof table>) => void) => { const t = table().start(); set(t); t.p(1).at = at - 3; t.roll(1, 2); return M - t.p(1).cash; }, income = SQUARES.find((q) => q.kind === 'income')!.i, wealth = SQUARES.find((q) => q.kind === 'wealth')!.i;
    expect(tax(income, () => 0)).toBe(0); expect(tax(income, (t) => t.own(1, 3, 1))).toBe(200); expect(tax(income, (t) => t.own(1, ...ALL))).toBe(500);
    expect(tax(wealth, (t) => t.own(1, ...ALL))).toBe(0); expect(tax(wealth, (t) => { t.own(1, ...BROWN); t.put(1, 1, 4); t.put(4, 6); })).toBe(300); expect(tax(wealth, (t) => { t.own(1, ...BROWN); t.put(3, ...BROWN); })).toBe(500);
  });
  it('13: into jail by stopping on the corner; walking past does nothing', () => {
    const t = table().start(); t.p(1).at = 6; t.roll(1, 2); expect(t.p(1)).toMatchObject({ at: JAIL, jailed: true, cash: M }); expect(t.has('jail')).toEqual([{ k: 'jail', id: 1 }]); expect(t.has('move')).toEqual([{ k: 'move', id: 1, from: 6, to: JAIL, steps: 3, straight: false }]); expect(t.s.phase).toBe('end'); expect(t.has('pay')).toEqual([]);
    const u = table().start(); u.p(1).at = 6; u.roll(1, 4); expect(u.p(1)).toMatchObject({ at: 11, jailed: false });
  });
  it('13: into jail by a card, without the salary on the way', () => { const t = table().start(); t.p(1).at = 25; t.roll(4, 6); expect(t.has('card')).toHaveLength(1); expect(t.p(1)).toMatchObject({ at: JAIL, jailed: true, cash: M }); expect(t.has('move')[1]).toEqual({ k: 'move', id: 1, from: 35, to: JAIL, steps: 10, straight: true }); expect(t.s.phase).toBe('end'); });
  /** Player 1 sits in jail and is on turn. */
  const jailed = (n = 2) => { const t = table(n).start(); t.until(2); t.p(1).at = JAIL; t.p(1).jailed = true; t.until(1); t.ev.length = 0; return t; };
  it('13: out of jail by paying 500 before throwing', () => {
    const t = jailed(); expect(t.s.tries).toBe(3); expect(t.p(1).jailTurns).toBe(1); t.ok(1, { a: 'fine' }); expect(t.p(1)).toMatchObject({ jailed: false, cash: M - 500 }); expect(t.s.phase).toBe('roll'); t.own(1, 13); t.roll(2, 2); expect(t.p(1).at).toBe(13); expect(t.s.phase).toBe('roll'); // throws as usual, doubles too
    const u = jailed(); u.roll(1, 2); expect(u.no(1, { a: 'fine' })).toBe(SENTENCES.payBefore); const v = jailed(); v.p(1).cash = 400; expect(v.no(1, { a: 'fine' })).toContain('₹100'); expect(can(v.s, 1).fine).toBe(false); expect(can(v.s, 1).why).toBe('The way out costs ₹500.');
  });
  it('13: out of jail by a double within three throws, walked, without another throw', () => {
    const t = jailed(); t.own(1, 15); t.roll(1, 2); expect(t.s.phase).toBe('roll'); expect(t.s.tries).toBe(2); t.roll(4, 5); t.roll(3, 3); expect(t.p(1)).toMatchObject({ jailed: false, at: 15 }); expect(t.s.phase).toBe('end'); expect(t.has('free')).toEqual([{ k: 'free', id: 1, how: 'doubles' }]);
    const u = jailed(); for (let i = 0; i < 3; i++) u.roll(1, 2); expect(u.s.phase).toBe('end'); expect(u.p(1)).toMatchObject({ jailed: true, at: JAIL }); expect(u.no(1, { a: 'throw' })).toBeTruthy(); u.ok(1, { a: 'end' });
  });
  it('13: after three turns in jail free without paying', () => {
    const t = jailed(); t.own(1, 12);
    for (let turn = 1; turn <= 3; turn++) { expect(t.p(1)).toMatchObject({ jailed: true, jailTurns: turn }); expect(t.s.tries).toBe(3); for (let i = 0; i < 3; i++) t.roll(1, 2); t.ok(1, { a: 'end' }); t.s.phase = 'end'; t.ok(2, { a: 'end' }); }
    expect(t.p(1)).toMatchObject({ jailed: false, jailTurns: 0, cash: M }); expect(t.has('free')).toEqual([{ k: 'free', id: 1, how: 'time' }]); expect(t.s.phase).toBe('roll'); t.roll(1, 2); expect(t.p(1).at).toBe(12);
  });
  it('13: in jail one may still build, sell, mortgage, trade, bid and collect half the rent', () => {
    const t = jailed(); t.own(1, ...BROWN); t.ok(1, { a: 'build', deed: 1 }); t.ok(1, { a: 'sell', deed: 1 }); t.ok(1, { a: 'mortgage', deed: 1 }); t.ok(1, t.offer(1, 2, [4], [], -100)); t.ok(2, { a: 'answer', yes: false });
    t.until(2); t.p(1).jailed = true; t.p(2).at = 8; t.roll(1, 2); t.ok(2, { a: 'pass' }); expect(t.s.asked).toBe(1); t.ok(1, { a: 'bid', to: 100 }); const u = jailed(3); u.own(1, 11); u.until(3); u.p(1).jailed = true; u.p(3).at = 8; u.roll(1, 2); expect(u.p(1).cash).toBe(M + DEEDS[11]!.rent[0]! / 2);
  });
  it('14: the Rest House brings 100 from everybody, the Club costs 100 for everybody', () => {
    const t = table().start(); t.p(1).at = REST - 3; t.roll(1, 2); expect(t.s.players.map((p) => p.cash)).toEqual([M + 300, M - 100, M - 100, M - 100]); expect(t.p(1).jailed).toBe(false); expect(t.has('pay')).toHaveLength(3);
    const u = table(3).start(); u.p(1).at = CLUB - 3; u.roll(1, 2); expect(u.s.players.map((p) => p.cash)).toEqual([M - 200, M + 100, M + 100]); expect(u.has('pay').map((e) => e.k === 'pay' && e.to)).toEqual([2, 3]);
  });
  it('15: mortgage for half the price, only without buildings; lifting costs 10% more', () => {
    const t = table().start(), d = DEEDS[1]!; t.own(1, ...BROWN); t.put(1, 1); expect(t.no(1, { a: 'mortgage', deed: 1 })).toContain('buildings'); t.ok(1, { a: 'sell', deed: 1 }); const cash = t.p(1).cash; t.ok(1, { a: 'mortgage', deed: 1 }); expect(t.p(1).cash).toBe(cash + d.price / 2); expect(t.no(1, { a: 'mortgage', deed: 1 })).toBeTruthy();
    expect(liftCost(t.s, 1)).toBe(d.price / 2 + d.price / 20); t.ok(1, { a: 'lift', deed: 1 }); expect(t.p(1).cash).toBe(cash - d.price / 20); expect(t.s.deeds[1]!.mortgaged).toBe(false); for (const i of ALL) expect(Number.isInteger(interest(i)) && interest(i) * 20 === DEEDS[i]!.price, DEEDS[i]!.name).toBe(true);
  });
  it('15: a mortgaged deed that changes hands costs 10% at once, and then the bare amount until the turn is over', () => {
    const t = table().start(), d = DEEDS[3]!, tenth = interest(3); t.own(2, 3); t.own(1, 1); t.s.deeds[3]!.mortgaged = true; t.ok(1, t.offer(1, 2, [], [3], 1000)); t.ok(2, { a: 'answer', yes: true }); expect(t.p(1).cash).toBe(M - 1000 - tenth); expect(t.has('pay').at(-1)).toEqual({ k: 'pay', from: 1, to: 0, amount: tenth, why: 'interest', deed: 3 });
    expect(liftCost(t.s, 3)).toBe(d.mortgage); const later = copy(t.s); t.ok(1, { a: 'lift', deed: 3 }); expect(t.p(1).cash).toBe(M - 1000 - d.mortgage - tenth);
    const u = new Business({ players: [], cash: 0, minutes: 0 } as never, () => 0.4, later); u.state.phase = 'end'; u.act(1, { a: 'end' }); expect(liftCost(u.state, 3)).toBe(d.mortgage + tenth);
    const v = table().start(); v.own(1, 3); v.s.deeds[3]!.mortgaged = true; v.ok(1, v.offer(1, 2, [3], [])); v.ok(2, { a: 'answer', yes: true }); v.s.phase = 'end'; v.ok(1, { a: 'end' }); expect(liftCost(v.s, 3)).toBe(d.mortgage); v.ok(2, { a: 'lift', deed: 3 }); // the first time the new owner could do it
    const w = table().start(); w.own(1, 3); w.s.deeds[3]!.mortgaged = true; w.p(2).cash = tenth - 10; expect(w.no(1, w.offer(1, 2, [3], []))).toContain('10%');
  });
  it('16: companies in three pairs, the higher rent on both for whoever owns both', () => {
    for (const [a, b, x, y] of [[3, 13, 'Railways', 'Roadways'], [24, 33, 'Airways', 'Waterways'], [12, 2, 'Electricity', 'Internet']] as const) { expect([DEEDS[a]!.name, DEEDS[b]!.name]).toEqual([x, y]); expect(DEEDS[a]!.partner).toBe(b); expect(DEEDS[b]!.partner).toBe(a); const t = table().start(); t.own(2, a); expect(rentOf(t.s, a)).toBe(DEEDS[a]!.rent[0]); t.own(3, b); expect(rentOf(t.s, a)).toBe(DEEDS[a]!.rent[0]); t.own(2, b); expect(rentOf(t.s, a)).toBe(DEEDS[a]!.rent[1]); expect(rentOf(t.s, b)).toBe(DEEDS[b]!.rent[1]); }
    const t = table().start(); t.own(1, 3, 13); expect(t.no(1, { a: 'build', deed: 3 })).toContain('company');
  });
  it('17: trading deeds and money in the own turn, a city with its buildings', () => {
    const t = table().start(); t.own(1, ...BROWN); t.put(1, 1); t.own(2, 3); expect(t.no(2, t.offer(2, 1, [3], [4]))).toBeTruthy(); t.ok(1, t.offer(1, 2, [1, 4], [3], 700)); expect(t.s.asked).toBe(2); expect(t.no(1, { a: 'throw' })).toContain('answer'); expect(t.no(3, { a: 'answer', yes: true })).toBeTruthy(); t.ok(2, { a: 'answer', yes: true });
    expect(t.s.deeds[1]).toMatchObject({ owner: 2, houses: 1 }); expect(t.s.deeds[4]!.owner).toBe(2); expect(t.s.deeds[3]!.owner).toBe(1); expect(t.p(1).cash).toBe(M - 700); expect(t.p(2).cash).toBe(M + 700); expect(t.s.asked).toBe(1); expect(t.s.phase).toBe('roll');
  });
  it('17: one offer at a time; no, taking it back, and an offer that has become impossible; five in a turn', () => {
    const t = table().start(); t.own(1, 1); t.own(2, 3); t.ok(1, t.offer(1, 2, [1], [3])); expect(can(t.s, 1).withdraw).toBe(true); t.ok(1, { a: 'withdraw' }); expect(t.ev.at(-1)).toMatchObject({ k: 'answer', yes: false, back: true }); expect(t.s.refused).toEqual([]); t.ok(1, t.offer(1, 2, [1], [3])); t.ok(2, { a: 'answer', yes: false }); expect(t.s.refused).toHaveLength(1);
    t.ok(1, t.offer(1, 2, [1], [3], 100)); t.s.deeds[3]!.owner = 3; t.ok(2, { a: 'answer', yes: true }); expect(t.s.deeds[1]!.owner).toBe(1); expect(t.ev.at(-1)).toMatchObject({ k: 'answer', yes: false }); expect(t.s.offer).toBe(null);
    for (let i = 4; i <= 5; i++) { t.ok(1, t.offer(1, 2, [1], [], i)); t.ok(2, { a: 'answer', yes: false }); } expect(t.no(1, t.offer(1, 2, [1], []))).toBe(SENTENCES.enoughOffers); expect(can(t.s, 1).trade).toBe(false);
  });
  it('17: nonsense offers', () => {
    const t = table().start(); t.own(1, 1); t.own(2, 3); const o = (q: Partial<Offer>) => t.no(1, { a: 'offer', offer: { from: 1, to: 2, give: [1], get: [3], cash: 0, ...q } });
    for (const q of [{ to: 1 }, { to: 9 }, { to: NaN }, { from: 2 }, { give: [3] }, { get: [1] }, { give: [1, 1] }, { give: [], get: [] }, { cash: NaN }, { cash: 0.5 }, { cash: 1e300 }, { cash: M + 1 }, { cash: -M - 1 }, { give: ['1'] as never }, { give: null as never }, { get: [SIZE] }, { get: [-1] }, { get: [0] }]) expect(o(q), JSON.stringify(q)).toBeTruthy();
    expect(t.no(1, { a: 'offer' } as never)).toBeTruthy(); expect(checkOffer(t.s, null as never)).toBeTruthy(); expect(checkOffer(t.s, { from: 1, to: 2, give: [1], get: [3], cash: 0 })).toBe(''); expect(t.s.offer).toBe(null);
  });
  it('18: a debt waits until the money is raised, then it is paid by itself', () => {
    const t = table().start(), rent = DEEDS[4]!.rent[0]!; t.own(2, 4); t.own(1, 24, 1); t.p(1).cash = 100; t.roll(1, 3); expect(t.s.phase).toBe('debt'); expect(t.s.asked).toBe(1); expect(t.s.debt).toEqual({ from: 1, to: 2, amount: rent, why: 'rent', deed: 4 }); expect(can(t.s, 1).why).toBe(say('owe', { amount: `₹${rent}`, missing: `₹${rent - 100}` })); for (const a of ['throw', 'end', 'buy', 'pass', 'fold'] as const) expect(t.no(1, { a })).toBeTruthy();
    t.ok(1, { a: 'mortgage', deed: 1 }); expect(t.s.debt).toBe(null); expect(t.p(1).cash).toBe(100 + DEEDS[1]!.price / 2 - rent); expect(t.p(2).cash).toBe(M + rent); expect(t.s.phase).toBe('end');
    const u = table().start(); u.own(2, 4); u.own(1, 24); u.p(1).cash = 100; u.roll(1, 3); u.ok(1, u.offer(1, 4, [24], [], 100 - rent)); expect(u.s.asked).toBe(4); u.ok(4, { a: 'answer', yes: true }); expect(u.p(1).cash).toBe(0); expect(u.s.phase).toBe('end'); expect(u.s.asked).toBe(1);
  });
  it('18: bankrupt to a player: buildings for half, the rest to the creditor, 10% on mortgaged deeds at once', () => {
    const t = table(3).start(); t.own(1, ...BROWN, 12); t.put(2, 1); t.put(1, 4, 6); t.s.deeds[12]!.mortgaged = true; t.own(2, 10); t.put(4, 10); t.p(1).cash = 500; t.p(1).at = 7; t.roll(1, 2); expect(t.s.phase).toBe('debt'); expect(raise(t.s, 1)).toBeLessThan(DEEDS[10]!.rent[4]!); t.ok(1, { a: 'giveup' });
    expect(t.p(1)).toMatchObject({ out: 3, cash: 0 }); expect(deedsOf(t.s, 1)).toEqual([]); expect([...BROWN, 12].every((i) => t.s.deeds[i]!.owner === 2)).toBe(true); expect(t.s.deeds[1]!.houses).toBe(0); expect(t.s.houses).toBe(32); expect(t.p(2).cash).toBe(M + 500 + DEEDS[1]!.house + DEEDS[4]!.house / 2 + DEEDS[6]!.house / 2 - interest(12)); expect(t.s.deeds[12]!.mortgaged).toBe(true); expect(liftCost(t.s, 12)).toBe(DEEDS[12]!.mortgage); expect(t.s.turn).toBe(2);
  });
  it('18: bankrupt to the bank: it auctions the deeds one after the other, free of mortgage', () => {
    const t = table(3).start(); t.own(1, 1, 3); t.s.deeds[3]!.mortgaged = t.s.deeds[1]!.mortgaged = true; t.p(1).cash = 0; t.ok(1, { a: 'giveup' }); expect(t.s.auction!.deed).toBe(1); expect(t.s.auction!.in).toEqual([2, 3]); expect(t.s.deeds[1]!.mortgaged).toBe(false);
    t.ok(2, { a: 'bid', to: 100 }); t.ok(3, { a: 'fold' }); expect(t.s.auction!.deed).toBe(3); t.ok(2, { a: 'fold' }); t.ok(3, { a: 'fold' }); expect(t.s.deeds[1]!.owner).toBe(2); expect(t.s.deeds[3]!.owner).toBe(0); expect(t.s.turn).toBe(2); expect(t.s.phase).toBe('roll');
  });
  it('19: two deeds are dealt and paid, and when the time is over the turn is still finished', () => {
    for (const minutes of [30, 45, 60, 90]) expect(table(2, M, minutes).s.left).toBe(minutes * 60_000);
    const t = table(4, M, 30); for (const p of t.s.players) { const l = deedsOf(t.s, p.id); expect(l).toHaveLength(2); expect(p.cash).toBe(M - DEEDS[l[0]!]!.price - DEEDS[l[1]!]!.price); } expect(t.b.take().map((q) => q.e.k)).toEqual(Array(8).fill(['pay', 'deed']).flat());
    t.start(); t.b.time(NaN); t.b.time(-5); t.b.time(1_000_000); expect(t.s.left).toBe(800_000); t.b.time(1e9); expect(t.s.left).toBe(0); expect(t.s.phase).toBe('roll'); t.p(1).at = REST - 4; t.roll(2, 2); expect(t.s.phase).toBe('roll'); t.p(1).at = REST - 3; t.roll(1, 2); t.ok(1, { a: 'end' });
    expect(t.s.phase).toBe('over'); const w = t.s.result.map((r) => r.worth); expect(w).toEqual([...w].sort((a, b) => b - a)); expect(t.s.result[0]!.worth).toBe(worth(t.s, t.s.result[0]!.id)); expect(t.no(2, { a: 'throw' })).toBe(SENTENCES.over);
  });
  it('19: what counts at the end', () => {
    const t = table().start(), [a, b, c] = BROWN.map((i) => DEEDS[i]!); t.own(1, ...BROWN, 3); t.put(4, 1); t.put(2, 4); t.s.deeds[3]!.mortgaged = true; t.p(1).cash = 1234;
    expect(deedWorth(t.s, 1)).toBe(a!.price + 4 * a!.house); expect(worth(t.s, 1)).toBe(1234 + a!.price + 4 * a!.house + b!.price + 2 * b!.house + c!.price + DEEDS[3]!.price / 2);
  });
});

describe('several things at once', () => {
  it('bankrupt during the Rest House of somebody else: all goes to that player, and the others still pay', () => {
    const t = table().start(); t.p(2).cash = 50; t.own(2, 24); t.p(1).at = REST - 3; t.roll(1, 2); expect(t.s.phase).toBe('debt'); expect(t.s.asked).toBe(2); expect(t.no(1, { a: 'end' })).toBeTruthy(); expect(t.no(1, { a: 'giveup' })).toBeTruthy(); t.ok(2, { a: 'giveup' });
    expect(t.s.deeds[24]!.owner).toBe(1); expect(t.p(1).cash).toBe(M + 250); expect(t.p(3).cash).toBe(M - 100); expect(t.s.turn).toBe(1); expect(t.s.phase).toBe('end'); t.ok(1, { a: 'end' }); expect(t.s.turn).toBe(3);
  });
  it('somebody without any deed who cannot pay is bankrupt at once', () => { const t = table(3).start(); t.p(2).cash = 50; t.p(1).at = REST - 3; t.roll(1, 2); expect(t.p(2).out).toBe(3); expect(t.p(1).cash).toBe(M + 150); expect(t.s.phase).toBe('end'); });
  it('in the middle of the payments of the Club: raise, pay, go on; or give up, and the later ones get nothing', () => {
    const t = table().start(); t.own(1, 3); t.p(1).cash = 150; t.p(1).at = CLUB - 3; t.roll(1, 2); expect(t.p(2).cash).toBe(M + 100); expect(t.s.debt).toMatchObject({ from: 1, to: 3 }); const u = copy(t.s); t.ok(1, { a: 'mortgage', deed: 3 }); expect(t.p(3).cash).toBe(M + 100); expect(t.p(4).cash).toBe(M + 100); expect(t.s.phase).toBe('end');
    const b = new Business({ players: [], cash: 0, minutes: 0 }, () => 0.5, u); expect(b.act(1, { a: 'giveup' })).toBe(null); expect(b.state.deeds[3]!.owner).toBe(3); expect(b.state.players[2]!.cash).toBe(M + 50); expect(b.state.players[3]!.cash).toBe(M); expect(b.state.turn).toBe(2); // and from a stored game
  });
  it('a creditor who cannot pay the 10% goes bankrupt too, and the table goes on', () => {
    const t = table(3).start(); t.own(1, 24, 3); t.s.deeds[24]!.mortgaged = t.s.deeds[3]!.mortgaged = true; t.own(2, 4); t.p(1).cash = 0; t.p(2).cash = 0; t.roll(1, 3); t.ok(1, { a: 'giveup' }); expect(t.s.phase).toBe('debt'); expect(t.s.debt).toMatchObject({ from: 2, to: 0, why: 'interest' }); t.ok(2, { a: 'giveup' });
    expect(t.s.phase).toBe('over'); expect(t.s.result.map((r) => r.id)).toEqual([3, 2, 1]);
    const u = table(4).start(); u.own(1, 24, 3); u.s.deeds[24]!.mortgaged = u.s.deeds[3]!.mortgaged = true; u.own(2, 4); u.p(1).cash = 0; u.p(2).cash = 0; u.roll(1, 3); u.ok(1, { a: 'giveup' }); u.ok(2, { a: 'giveup' }); expect(u.s.phase).toBe('auction'); expect(u.s.auction!.in).toEqual([3, 4]);
    for (let i = 0; i < 3; i++) { u.ok(3, { a: 'fold' }); u.ok(4, { a: 'fold' }); } expect(u.s.turn).toBe(3); expect(u.s.phase).toBe('roll');
  });
  it('giving up while deciding to buy: the deed on offer is auctioned as well', () => { const t = table(3).start(); t.own(1, 3); t.roll(1, 3); t.ok(1, { a: 'giveup' }); expect(t.s.auction!.deed).toBe(4); t.ok(2, { a: 'fold' }); t.ok(3, { a: 'fold' }); expect(t.s.auction!.deed).toBe(3); });
  it('two players: the first bankruptcy ends it at once, without auctions', () => { const t = table(2).start(); t.own(1, 3); t.ok(1, { a: 'giveup' }); expect(t.s.phase).toBe('over'); expect(t.s.auction).toBe(null); expect(t.s.result[0]!.id).toBe(2); });
  it('the time runs out while somebody owes money and goes bankrupt', () => { const t = table(3, M, 30).start(); for (const q of t.s.deeds) if (q) q.owner = 0; t.own(2, 4); t.own(1, 3); t.p(1).cash = 0; t.roll(1, 3); t.b.time(1e9); t.ok(1, { a: 'giveup' }); expect(t.s.phase).toBe('over'); expect(t.s.result.at(-1)!.id).toBe(1); });
  it('a card that leads to somebody else\'s deed past Collect Salary: first the 2,000, then the rent', () => { const t = table().start(); t.own(2, 24); t.p(1).at = 26; t.roll(4, 5); expect(t.has('pay').map((e) => e.k === 'pay' && e.why)).toEqual(['go', 'rent']); expect(t.p(1).at).toBe(24); expect(t.p(2).cash).toBe(M + DEEDS[24]!.rent[0]!); });
});

/** What must be true after every single thing that happens. */
function sound(s: GameState, e: GameEvent | null, before: GameState | null) {
  const bad = (w: string): never => { throw new Error(`${w} after ${JSON.stringify(e)}: ${JSON.stringify(s)}`); }; let houses = 0, hotels = 0; if (s.deeds.length !== SIZE) bad('size');
  for (let i = 0; i < SIZE; i++) { const q = s.deeds[i], d = DEEDS[i]; if (!!q !== !!d) bad('deeds'); if (!q || !d) continue; if (q.houses === 4) hotels++; else houses += q.houses; if (q.houses && (d.group < 0 || q.mortgaged || !q.owner)) bad(`buildings on ${i}`); if (q.owner && s.players[q.owner - 1]!.out && e?.k !== 'deed' && e?.k !== 'pay') bad('deed of somebody who is out'); }
  if (e?.k !== 'build' && e?.k !== 'unbuild' && houses + s.houses !== 32) bad('houses'); if (hotels + s.hotels !== 12) bad('hotels');
  for (const p of s.players) { if (!Number.isSafeInteger(p.cash) || p.cash < 0) bad('money'); if (p.out && (p.cash || p.jailed)) bad('out'); if (p.at < 0 || p.at >= SIZE) bad('place'); if (p.jailed && p.at !== JAIL) bad('jail'); }
  if (before) for (const p of s.players) { const was = before.players.find((q) => q.id === p.id)!.cash, by = e?.k === 'pay' ? (e.to === p.id ? e.amount : 0) - (e.from === p.id ? e.amount : 0) : 0; if (p.cash - was !== by) bad(`money of ${p.id} from ${was}`); }
}
/** At rest: the right one is asked, and can do something. */
function rest(s: GameState) {
  if (s.phase === 'over') { if (s.asked) throw new Error('asked after the end'); return; }
  const should = s.offer ? s.offer.to : s.phase === 'auction' ? s.auction!.in[0] : s.phase === 'debt' ? s.debt!.from : s.phase === 'order' ? s.players.find((p) => s.order[p.id] === undefined)!.id : s.turn;
  if (s.asked !== should || s.players[s.asked - 1]!.out) throw new Error(`asked ${s.asked}, not ${should} in ${s.phase}`); if (s.debt && s.phase !== 'debt') throw new Error('debt');
  const c = can(s, s.asked); if (!(c.throw || c.buy || c.pass || c.fold || c.end || c.answer || c.giveup)) throw new Error(`dead end ${JSON.stringify(s)}`);
}
/** More for a thorough look: GAMES=1000 */ const GAMES = Number(process.env.GAMES ?? 60);
describe('random play', () => {
  const MOVES = ['throw', 'fine', 'buy', 'pass', 'bid', 'fold', 'build', 'sell', 'mortgage', 'lift', 'offer', 'answer', 'withdraw', 'giveup', 'end'] as const, ODD = [NaN, -1, 0, 1, 3, 9, SIZE, 40, 1e9, 1.5, Infinity, '3', null, undefined, {}, [], true];
  it('keeps every promise in games of random moves, allowed and not', () => {
    let acts = 0, refused = 0, over = 0, trades = 0, hotels = 0; const seen = new Set<string>(), told = new Set<string>(), known = (w: string) => { if (!w) return; const q = understand(w); if (!q) throw new Error(`a sentence nobody can translate: ${w}`); told.add(q.key); };
    for (let g = 0; g < GAMES; g++) {
      const r = new Rng(g * 31 + 5), n = 2 + (g % 3), setup = { players: [1, 2, 3, 4].slice(0, n).map((id) => ({ id, token: id })), cash: M, minutes: g % 5 === 4 ? 30 : 0 }; let b = new Business(setup, () => r.next()), last = copy(b.state); const rich = g % 4 === 0;
      for (const q of b.take()) sound(q.s, q.e, null);
      if (rich) { for (const q of b.state.deeds) if (q) q.owner = 1 + r.int(n); for (let k = 0; k < GROUPS.length; k++) if (r.next() < 0.8) for (const c of cities(k).slice(0, 3 + r.int(4))) b.state.deeds[c.i]!.owner = 1 + (k % n); last = copy(b.state); } // more buildings than a random game would ever see
      for (let i = 0; i < 700 && b.state.phase !== 'over'; i++) {
        const s = b.state, id = r.next() < 0.93 ? s.asked : 1 + r.int(n + 1), c = can(s, id); let a: Action; known(c.why);
        const pick = <T,>(l: readonly T[]) => l[r.int(l.length)]!;
        if (r.next() < 0.12) a = { a: pick(MOVES), deed: pick(ODD), to: pick(ODD), yes: pick(ODD), offer: { from: pick([id, ...ODD]), to: pick([1, 2, ...ODD]), give: [pick(ODD)], get: pick([ODD, []]), cash: pick(ODD) } } as never;
        else {
          const l: Action[] = []; if (c.throw) l.push({ a: 'throw' }, { a: 'throw' }); if (c.fine) l.push({ a: 'fine' }); if (c.buy) l.push({ a: 'buy' }, { a: 'buy' }); if (c.pass) l.push({ a: 'pass' }); if (c.end) l.push({ a: 'end' }, { a: 'end' }); if (c.fold) l.push({ a: 'fold' }); if (c.withdraw) l.push({ a: 'withdraw' }); if (c.answer) l.push({ a: 'answer', yes: r.next() < 0.6 });
          if (c.bid) l.push({ a: 'bid', to: Math.min(c.bid.max, c.bid.min + r.int(5) * 150) }); for (const k of ['build', 'sell', 'mortgage', 'lift'] as const) { const ok = c[k].filter((q) => q.ok); if (ok.length && (k !== 'sell' || s.debt || r.next() < 0.1)) l.push({ a: k, deed: pick(ok).deed }); }
          if (c.trade && r.next() < 0.3) { const to = 1 + r.int(n), some = (q: number) => deedsOf(s, q).filter(() => r.next() < 0.2); l.push({ a: 'offer', offer: { from: id, to, give: some(id), get: some(to), cash: (r.int(7) - 3) * 500 } }); } if (c.giveup && (s.debt ? r.next() < 0.1 : r.next() < 0.002)) l.push({ a: 'giveup' });
          a = l.length ? pick(l) : { a: 'giveup' };
        }
        const was = JSON.stringify(s), why = refuse(s, id, a), no = b.act(id, a), steps = b.take(); acts++; expect(no ?? '').toBe(why); known(why);
        if (no) { refused++; if (steps.length || JSON.stringify(b.state) !== was) throw new Error(`changed something: ${JSON.stringify(a)}`); continue; }
        if (!steps.length || JSON.stringify(steps.at(-1)!.s) !== JSON.stringify(b.state)) throw new Error(`last step of ${a.a}`); for (const q of steps) { seen.add(q.e.k); sound(q.s, q.e, last); last = q.s; if (q.e.k === 'answer' && q.e.yes) trades++; if (q.e.k === 'build' && q.e.houses === 4) hotels++; if (q.e.k === 'move' && q.e.from === q.e.to) throw new Error('a move to where one is'); } sound(b.state, null, null);
        if (a.a === 'build') { const d = DEEDS[a.deed]!, h = b.state.deeds[a.deed]!.houses; for (const e of cities(d.group)) if (b.state.deeds[e.i]!.owner === id && b.state.deeds[e.i]!.houses < h - 1) throw new Error('not even'); expect(holds(s, d.group, id)).toBe(ENOUGH); } rest(b.state);
        if (i % 20 === 0) for (const p of b.state.players) for (const k of ['build', 'sell', 'mortgage', 'lift'] as const) for (const q of can(b.state, p.id)[k]) { known(q.why); if (q.ok !== !refuse(b.state, p.id, { a: k, deed: q.deed })) throw new Error(`can and refuse differ on ${k} ${q.deed}`); }
        if (i % 97 === 0) b = new Business(setup, () => r.next(), JSON.parse(JSON.stringify(b.state)) as GameState); // stored and loaded again
        b.time(4000);
      }
      if (b.state.phase === 'over') { over++; expect(b.state.result).toHaveLength(n); }
    }
    console.log(`random play: ${acts} moves, ${refused} refused, ${trades} trades, ${hotels} hotels, ${over} of ${GAMES} games over, ${told.size} different sentences`); expect(refused).toBeGreaterThan(1000); expect(acts).toBeGreaterThan(10_000); expect(trades).toBeGreaterThan(50); expect(told.size).toBeGreaterThan(30);
    for (const k of ['dice', 'first', 'turn', 'move', 'pay', 'offer4', 'deed', 'auction', 'bid', 'fold', 'unsold', 'card', 'jail', 'free', 'build', 'unbuild', 'mortgage', 'offer', 'answer', 'debt', 'bankrupt', 'over']) expect(seen, k).toContain(k);
  });
});

describe('the board', () => {
  const city = ALL.map((i) => DEEDS[i]!).filter((d) => d.group >= 0), firm = ALL.map((i) => DEEDS[i]!).filter((d) => d.group < 0);
  it('has 36 spaces, four corners, 21 cities in seven colours of three neighbours, and the prices of the owner', () => {
    expect(SIZE).toBe(36); expect(SQUARES).toHaveLength(SIZE); expect([0, JAIL, CLUB, REST].map((i) => SQUARES[i]!.kind)).toEqual(['go', 'jail', 'club', 'rest']); expect([0, JAIL, CLUB, REST]).toEqual([0, 9, 18, 27]); expect(GROUPS.map((q, g) => `${q.id} ${cities(g).length}`)).toEqual(['brown 3', 'blue 3', 'pink 3', 'orange 3', 'red 3', 'yellow 3', 'green 3']); expect(ENOUGH).toBe(3); expect(city.map((d) => d.group)).toEqual([0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 6]); expect(new Set(GROUPS.map((q) => q.color)).size).toBe(7); expect(firm).toHaveLength(6);
    expect(Object.fromEntries(ALL.map((i) => [DEEDS[i]!.name, DEEDS[i]!.price]))).toEqual({ Cochin: 3000, Internet: 6000, Railways: 9500, Chandigarh: 4000, Indore: 1500, Jaipur: 3000, Delhi: 6000, Ahmedabad: 4000, Electricity: 3500, Roadways: 3500, Amritsar: 4500, Goa: 4000, Hyderabad: 3500, Agra: 6500, Lucknow: 3000, Kanpur: 4000, Patna: 2000, Darjeeling: 2500, Airways: 11000, Ladakh: 6500, Shimla: 3500, Chennai: 7000, Ooty: 2500, Bengaluru: 5000, Mumbai: 9000, Waterways: 3000, Kolkata: 4000 });
  });
  it('has rents that are easy to count and rise clearly from the bare site to the hotel', () => {
    for (const d of [...city, ...firm]) { expect(d.mortgage).toBe(d.price / 2); for (const r of d.rent) expect(r % (r < 1000 ? 50 : 100), d.name).toBe(0); expect(d.house % 500, d.name).toBe(0); }
    for (const d of city) { expect(d.rent).toHaveLength(5); expect(d.house).toBe(d.hotel); expect(d.rent[1]!, d.name).toBeGreaterThanOrEqual(3 * d.rent[0]!); for (let h = 2; h < 5; h++) expect(d.rent[h]! - d.rent[h - 1]!, d.name).toBeGreaterThan(d.price * 0.2); expect(d.rent[4]!).toBeGreaterThan(d.rent[3]! * 1.2); expect(d.house).toBeLessThan(d.price); }
    for (const d of firm) { expect(d.rent).toHaveLength(2); expect(d.rent[1]!).toBeGreaterThan(1.5 * d.rent[0]!); } for (let g = 0; g < GROUPS.length; g++) for (const [i, d] of [...cities(g)].sort((a, b) => a.price - b.price).entries()) { const e = [...cities(g)].sort((a, b) => a.price - b.price)[i + 1]; if (e) expect(e.rent[4]!, `${d.name} and ${e.name}`).toBeGreaterThanOrEqual(d.rent[4]!); } // the dearer city of a colour never brings less
  });
});

describe('sentences', () => {
  it('every one is understood again, with what stood in its holes', () => {
    const fits: Record<string, string[]> = { amount: ['₹100', '₹1,25,000'], missing: ['₹5,500'], deed: ['Goa', 'Roadways'], color: GROUPS.map((g) => g.name.toLowerCase()), token: ['Auto rickshaw', 'Arjun'], code: ['ABCD', 'Q'] };
    for (const key of Object.keys(SENTENCES) as Sentence[]) { const holes = [...SENTENCES[key].matchAll(/\{(\w+)\}/g)].map((m) => m[1]!); for (const h of holes) expect(fits, h).toHaveProperty(h); for (let n = 0; n < 2; n++) { const values = Object.fromEntries(holes.map((h) => [h, fits[h]![n % fits[h]!.length]!])); expect(understand(fill(SENTENCES[key], values))).toEqual({ key, values }); } expect(SENTENCES[key]).toMatch(/^[A-Z{].*\.$/); }
    expect(understand('Something a newer server says.')).toBe(null); expect(understand('')).toBe(null); expect(fill('{deed}: {amount} {deed}', { deed: 'गोवा', amount: '₹5' })).toBe('गोवा: ₹5 गोवा');
  });
});
