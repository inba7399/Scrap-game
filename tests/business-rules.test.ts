/** Every numbered rule of docs/business.md, then thousands of random moves, allowed and not. */
import { describe, expect, it } from 'vitest';
import { DEEDS, JAIL, RULES, SQUARES, cities } from '../shared/business/board.ts';
import { CHANCE, COMMUNITY } from '../shared/business/cards.ts';
import { Business, can, checkOffer, copy, deedWorth, deedsOf, interest, liftCost, raise, refuse, rentOf, sellGain, worth } from '../shared/business/game.ts';
import { GROUPS, type Action, type GameEvent, type GameState, type Offer } from '../shared/business/types.ts';
import { Rng } from '../shared/rng.ts';

/** A table with dice that show what the test wants. throw(1, 2) = the player on turn throws 1 and 2. */
function table(n = 4, cash = 30_000, minutes = 0) {
  const next: number[] = [], r = new Rng(7), b = new Business({ players: [1, 2, 3, 4].slice(0, n).map((id) => ({ id, token: id })), cash, minutes }, () => (next.length ? (next.shift()! - 0.5) / 6 : r.next()));
  const ev: GameEvent[] = [], s = b.state, p = (id: number) => s.players[id - 1]!;
  const no = (id: number, a: Action) => { const w = b.act(id, a); ev.push(...b.take().map((q) => q.e)); return w; }, ok = (id: number, a: Action) => { const w = no(id, a); if (w) throw new Error(`${a.a}: ${w}`); };
  const roll = (x: number, y: number) => { next.push(x, y); ok(s.asked, { a: 'throw' }); }, own = (id: number, ...l: number[]) => { for (const i of l) s.deeds[i]!.owner = id; }, put = (h: number, ...l: number[]) => { for (const i of l) { s.deeds[i]!.houses = h; if (h < 4) s.houses -= h; else s.hotels--; } };
  /** Everybody throws for the first turn: player 1 begins. */ const start = () => { roll(6, 5); for (let i = 1; i < n; i++) roll(1, 2); ev.length = 0; return t; };
  /** Ends turns, without anything happening, until this player is on turn. */ const until = (id: number) => { while (s.turn !== id) { p(s.turn).at = JAIL; p(s.turn).jailed = false; s.phase = 'end'; ok(s.turn, { a: 'end' }); } };
  const has = (k: GameEvent['k']) => ev.filter((e) => e.k === k), offer = (from: number, to: number, give: number[], get: number[], c = 0): Action => ({ a: 'offer', offer: { from, to, give, get, cash: c } });
  const t = { b, s, p, ev, no, ok, roll, own, put, start, until, has, offer }; return t;
}
const BROWN = [1, 3, 4], SKY = [6, 8, 9], ALL = DEEDS.flatMap((d) => (d ? [d.i] : []));

describe('rules, by their number in docs/business.md', () => {
  it('1: the last player who is not bankrupt wins', () => {
    const t = table(3).start(); t.ok(1, { a: 'giveup' }); expect(t.s.phase).toBe('roll'); expect(t.s.turn).toBe(2); t.ok(2, { a: 'giveup' });
    expect(t.s.phase).toBe('over'); expect(t.s.result.map((r) => r.id)).toEqual([3, 2, 1]); expect(t.s.players.map((p) => p.out)).toEqual([3, 2, 0]); expect(t.s.asked).toBe(0); expect(t.ev.at(-1)).toEqual({ k: 'over', id: 3 });
  });
  it('2: everybody starts with the same money, and the bank never runs out', () => {
    for (const cash of [30_000, 40_000, 50_000]) expect(table(4, cash).s.players.every((p) => p.cash === cash)).toBe(true);
    const t = table(2, 50_000).start(); for (let i = 0; i < 500; i++) { t.p(t.s.turn).at = 38; t.roll(1, 1); expect(t.s.players.every((p) => p.cash >= 50_000)).toBe(true); t.s.again = false; t.s.phase = 'end'; t.ok(t.s.turn, { a: 'end' }); }
    expect(t.p(1).cash + t.p(2).cash).toBe(100_000 + 500 * RULES.go);
  });
  it('3: the highest total begins, equal highest throw again, then clockwise', () => {
    const t = table(4); t.roll(5, 5); t.roll(1, 1); t.roll(6, 4); t.roll(6, 3); expect(t.s.phase).toBe('order'); expect(t.s.asked).toBe(1); expect(t.s.order).toEqual({ 2: 0, 4: 0 });
    t.roll(1, 1); expect(t.s.asked).toBe(3); expect(t.no(2, { a: 'throw' })).toBeTruthy(); t.roll(1, 1); expect(t.s.asked).toBe(1); t.roll(1, 2); t.roll(3, 1); // equal once more; a total below that of the others still wins
    expect(t.s.turn).toBe(3); expect(t.s.phase).toBe('roll'); expect(t.has('first')).toEqual([{ k: 'first', id: 3 }]);
    const order = [3]; for (let i = 0; i < 4; i++) { t.s.phase = 'end'; t.ok(t.s.turn, { a: 'end' }); order.push(t.s.turn); } expect(order).toEqual([3, 4, 1, 2, 3]); expect(t.s.round).toBe(5);
  });
  it('4: walks the total of the dice; GO brings 2,000 when passed or stopped on', () => {
    const t = table().start(); t.p(1).at = 35; t.roll(3, 4); expect(t.p(1).at).toBe(2); expect(t.ev.filter((e) => e.k === 'pay' && e.why === 'go')).toEqual([{ k: 'pay', from: 0, to: 1, amount: 2000, why: 'go' }]); expect(t.has('move')[0]).toEqual({ k: 'move', id: 1, from: 35, to: 2, steps: 7, straight: false });
    const u = table().start(); u.p(1).at = 35; u.roll(1, 4); expect(u.p(1).at).toBe(0); expect(u.p(1).cash).toBe(32_000);
  });
  it('5: a double throws again, the third one goes straight to jail without the money for GO', () => {
    const t = table().start(); for (const i of ALL) t.own(1, i); t.p(1).at = 25; t.roll(5, 5); expect(t.p(1).at).toBe(35); expect(t.s.phase).toBe('roll'); expect(t.s.asked).toBe(1); expect(t.no(1, { a: 'end' })).toBeTruthy();
    t.p(1).at = 29; t.roll(3, 3); expect(t.s.doubles).toBe(2); t.p(1).at = 35; const cash = t.p(1).cash; t.roll(4, 4); expect(t.p(1)).toMatchObject({ at: JAIL, jailed: true, cash }); expect(t.s.phase).toBe('end'); expect(t.s.again).toBe(false);
    t.ok(1, { a: 'end' }); expect(t.s.turn).toBe(2);
    const u = table().start(); u.p(1).at = 24; u.roll(3, 3); expect(u.p(1).jailed).toBe(true); expect(u.s.phase).toBe('end'); // a double that leads to jail does not throw again
  });
  it('6: buying at the printed price', () => {
    const t = table().start(); t.roll(1, 2); expect(t.s.phase).toBe('buy'); expect(t.has('offer4')).toEqual([{ k: 'offer4', id: 1, deed: 3 }]); expect(t.no(1, { a: 'throw' })).toBeTruthy(); t.ok(1, { a: 'buy' });
    expect(t.s.deeds[3]!.owner).toBe(1); expect(t.p(1).cash).toBe(30_000 - DEEDS[3]!.price); expect(t.s.phase).toBe('end');
  });
  it('6: whoever says no makes the bank auction it to everybody, that player included', () => {
    const t = table().start(); t.roll(1, 2); t.ok(1, { a: 'pass' }); expect(t.s.phase).toBe('auction'); expect(t.s.auction!.in).toEqual([2, 3, 4, 1]); expect(t.no(2, { a: 'bid', to: 50 })).toBeTruthy(); expect(can(t.s, 2).bid).toEqual({ min: 100, max: 30_000 });
    t.ok(2, { a: 'bid', to: 100 }); expect(t.no(3, { a: 'bid', to: 100 })).toBeTruthy(); expect(t.no(3, { a: 'bid', to: 30_100 })).toBeTruthy(); expect(t.no(1, { a: 'bid', to: 500 })).toBeTruthy();
    t.ok(3, { a: 'fold' }); t.ok(4, { a: 'bid', to: 900 }); t.ok(1, { a: 'bid', to: 1000 }); t.ok(2, { a: 'fold' }); t.ok(4, { a: 'fold' });
    expect(t.s.deeds[3]!.owner).toBe(1); expect(t.p(1).cash).toBe(29_000); expect(t.s.phase).toBe('end'); expect(t.s.asked).toBe(1); expect(t.s.auction).toBe(null);
  });
  it('6: nobody bids: it stays with the bank; the only bidder pays the bid; after a double the throw is still there', () => {
    const t = table(2).start(); t.roll(2, 2); t.ok(1, { a: 'pass' }); t.ok(2, { a: 'fold' }); expect(t.s.asked).toBe(1); t.ok(1, { a: 'fold' }); expect(t.has('unsold')).toHaveLength(1); expect(t.s.deeds[4]!.owner).toBe(0); expect(t.s.phase).toBe('roll'); expect(t.s.asked).toBe(1);
    t.p(1).at = 0; t.roll(1, 2); t.ok(1, { a: 'pass' }); t.ok(2, { a: 'fold' }); t.ok(1, { a: 'bid', to: 100 }); expect(t.s.deeds[3]!.owner).toBe(1); expect(t.p(1).cash).toBe(29_900);
  });
  it('6: short of money: may raise it first, and without any chance the auction comes at once; whoever cannot bid is not asked', () => {
    const t = table(3).start(); t.own(1, 17); t.p(1).cash = 1000; t.roll(1, 2); expect(t.s.phase).toBe('buy'); expect(can(t.s, 1).buy).toBe(false); expect(can(t.s, 1).why).toContain('Ahmedabad'); expect(t.no(1, { a: 'buy' })).toContain('₹1,800');
    t.ok(1, { a: 'mortgage', deed: 17 }); expect(t.s.phase).toBe('buy'); t.ok(1, { a: 'buy' }); expect(t.s.deeds[3]!.owner).toBe(1);
    const u = table(3).start(); u.p(1).cash = 2000; u.p(2).cash = 99; u.roll(1, 2); expect(u.s.phase).toBe('auction'); expect(u.s.asked).toBe(3); expect(u.has('fold')).toEqual([{ k: 'fold', id: 2 }]);
  });
  it('7: rent, double for a complete colour without buildings, none for a mortgage, half from jail', () => {
    const t = table().start(), d = DEEDS[3]!; t.own(2, 3); t.roll(1, 2); expect(t.p(1).cash).toBe(30_000 - d.rent[0]!); expect(t.p(2).cash).toBe(30_000 + d.rent[0]!); expect(t.has('pay')).toEqual([{ k: 'pay', from: 1, to: 2, amount: d.rent[0], why: 'rent', deed: 3 }]);
    t.own(2, ...BROWN); expect(rentOf(t.s, 3)).toBe(2 * d.rent[0]!); t.put(1, 1); expect(rentOf(t.s, 1)).toBe(DEEDS[1]!.rent[1]); expect(rentOf(t.s, 3)).toBe(2 * d.rent[0]!); expect(rentOf(t.s, 3, 4)).toBe(d.rent[4]);
    t.p(2).jailed = true; expect(rentOf(t.s, 1)).toBe(DEEDS[1]!.rent[1]! / 2); expect(rentOf(t.s, 3)).toBe(d.rent[0]); t.p(2).jailed = false; t.s.deeds[3]!.mortgaged = true; expect(rentOf(t.s, 3)).toBe(0); expect(rentOf(t.s, 4)).toBe(2 * DEEDS[4]!.rent[0]!);
    const u = table().start(); u.own(2, 3); u.s.deeds[3]!.mortgaged = true; u.roll(1, 2); expect(u.has('pay')).toHaveLength(0); expect(u.s.phase).toBe('end');
  });
  it('8: the first building needs the whole colour, then evenly up to three, then the hotel', () => {
    const t = table().start(); t.own(1, 1, 3); expect(t.no(1, { a: 'build', deed: 1 })).toContain('all three brown'); t.own(1, 4); t.ok(1, { a: 'build', deed: 1 }); expect(t.p(1).cash).toBe(30_000 - DEEDS[1]!.house); expect(t.s.houses).toBe(31);
    expect(t.no(1, { a: 'build', deed: 1 })).toContain('evenly'); for (const i of [3, 4, 1, 4, 3, 1]) t.ok(1, { a: 'build', deed: i }); expect(t.no(1, { a: 'build', deed: 1 })).toContain('evenly'); t.ok(1, { a: 'build', deed: 3 }); t.ok(1, { a: 'build', deed: 4 });
    expect(t.s.houses).toBe(32 - 9); t.ok(1, { a: 'build', deed: 4 }); expect(t.s.deeds[4]!.houses).toBe(4); expect(t.s.houses).toBe(32 - 6); expect(t.s.hotels).toBe(11); expect(t.no(1, { a: 'build', deed: 4 })).toContain('hotel'); expect(t.no(1, { a: 'build', deed: 5 })).toBeTruthy();
  });
  it('8: after the first building the same owner may go on with two cities, but gets no hotel; a new owner may not', () => {
    const t = table().start(); t.own(1, ...BROWN); for (const i of BROWN) t.ok(1, { a: 'build', deed: i }); t.ok(1, t.offer(1, 2, [1], [], -5000)); t.ok(2, { a: 'answer', yes: true }); expect(t.s.deeds[1]).toMatchObject({ owner: 2, houses: 1 });
    for (const i of [3, 4, 3, 4]) t.ok(1, { a: 'build', deed: i }); expect(t.no(1, { a: 'build', deed: 3 })).toContain('hotel needs all three'); t.until(2); expect(t.no(2, { a: 'build', deed: 1 })).toContain('all three brown'); t.ok(2, { a: 'sell', deed: 1 });
  });
  it('8: in the own turn before throwing or before ending it, and never beside a mortgage', () => {
    const t = table().start(); t.own(2, ...BROWN); t.own(1, ...SKY); expect(t.no(2, { a: 'build', deed: 1 })).toBeTruthy(); t.ok(1, { a: 'mortgage', deed: 6 }); expect(t.no(1, { a: 'build', deed: 8 })).toContain('Pune'); expect(t.no(1, { a: 'build', deed: 6 })).toContain('mortgage'); t.ok(1, { a: 'lift', deed: 6 });
    t.roll(5, 6); expect(t.s.phase).toBe('buy'); expect(t.no(1, { a: 'build', deed: 8 })).toBeTruthy(); t.ok(1, { a: 'buy' }); t.ok(1, { a: 'build', deed: 8 }); t.ok(1, { a: 'end' }); expect(t.no(1, { a: 'build', deed: 6 })).toBeTruthy();
  });
  it('9: without a house or hotel in the bank one must wait until somebody gives one back', () => {
    const t = table().start(); t.own(1, ...BROWN); t.own(2, ...SKY); t.put(1, 6); t.s.houses = 1; t.s.begun![1] = 1 << 2; t.ok(1, { a: 'build', deed: 1 }); expect(t.s.houses).toBe(0); expect(t.no(1, { a: 'build', deed: 3 })).toContain('no house left'); t.until(2); t.ok(2, { a: 'sell', deed: 6 }); t.until(1); t.ok(1, { a: 'build', deed: 3 });
    t.s.houses = 0; for (const i of BROWN) t.s.deeds[i]!.houses = 3; t.s.hotels = 0; expect(t.no(1, { a: 'build', deed: 1 })).toContain('no hotel left'); t.s.hotels = 1; t.ok(1, { a: 'build', deed: 1 }); expect(t.s.houses).toBe(3);
  });
  it('10: buildings go back for half their cost, evenly; a hotel turns into three houses', () => {
    const t = table().start(), half = DEEDS[1]!.house / 2; t.own(1, ...BROWN); t.put(3, 3, 4); t.put(4, 1); t.p(1).cash = 0; expect(t.no(1, { a: 'sell', deed: 3 })).toContain('Goa'); t.ok(1, { a: 'sell', deed: 1 }); expect(t.s.deeds[1]!.houses).toBe(3); expect(t.p(1).cash).toBe(half); expect(t.s.houses).toBe(32 - 9); expect(t.s.hotels).toBe(12);
    t.ok(1, { a: 'sell', deed: 1 }); expect(t.no(1, { a: 'sell', deed: 1 })).toContain('evenly'); expect(t.no(1, { a: 'sell', deed: 9 })).toBeTruthy();
  });
  it('10: a hotel goes back while the bank has too few houses: what is missing is paid out too', () => {
    const t = table().start(), half = DEEDS[1]!.house / 2; t.own(1, ...BROWN); t.put(4, ...BROWN); t.s.houses = 2; t.p(1).cash = 0; expect(sellGain(t.s, 1)).toEqual({ cash: 2 * half, houses: 2 }); t.ok(1, { a: 'sell', deed: 1 }); expect(t.s.houses).toBe(0); expect(t.p(1).cash).toBe(2 * half);
    t.ok(1, { a: 'sell', deed: 3 }); expect(t.s.deeds[3]!.houses).toBe(0); expect(t.p(1).cash).toBe(6 * half); expect(t.s.hotels).toBe(11);
  });
  it('11: the total of the dice decides; odd is good on Chance and bad on Community', () => {
    const good = (c: (typeof CHANCE)[number]) => !c.jail && (c.cash ?? 0) >= 0 && (c.each ?? 0) >= 0 && !c.build;
    expect(CHANCE).toHaveLength(11); expect(COMMUNITY).toHaveLength(11);
    for (let total = 2; total <= 12; total++) { expect(good(CHANCE[total - 2]!), `Chance ${total}`).toBe(total % 2 === 1); expect(good(COMMUNITY[total - 2]!), `Community ${total}`).toBe(total % 2 === 0); }
    const all = [...CHANCE, ...COMMUNITY]; expect(all.some((c) => c.jail)).toBe(true); expect(all.some((c) => c.go === JAIL)).toBe(true); expect(all.some((c) => c.go === 0)).toBe(true); expect(all.some((c) => c.go && DEEDS[c.go])).toBe(true); expect(new Set(all.map((c) => c.text)).size).toBe(22);
    const inr = (v: number) => `₹${Math.abs(v).toLocaleString('en-IN')}`; for (const c of all) for (const v of [c.cash, c.each, ...(c.build ?? [])]) if (v) expect(c.text).toContain(inr(v)); // the text says what happens
    for (const c of all) if (c.go !== undefined && c.go !== 0) expect(c.text).toContain(c.go === JAIL ? 'Rest House' : SQUARES[c.go]!.name);
  });
  it('11: every card does what it says', () => {
    for (const [deck, from] of [['chance', 7], ['chance', 22], ['community', 2], ['community', 33]] as const) for (let n = 0; n < 11; n++) {
      const total = n + 2, a = Math.min(6, total - 1), c = (deck === 'chance' ? CHANCE : COMMUNITY)[n]!, t = table().start(); t.own(1, ...BROWN); t.put(2, 1, 3); t.put(4, 4); t.p(1).at = (from - total + 40) % 40; const passed = t.p(1).at > from ? 2000 : 0; t.roll(a, total - a);
      expect(t.has('card')).toEqual([{ k: 'card', id: 1, deck, n }]); const back = c.go !== undefined && c.go < from ? 2000 : 0, rest = c.go === JAIL ? 300 : 0;
      expect(t.p(1).cash, c.text).toBe(30_000 + passed + (c.cash ?? 0) + 3 * (c.each ?? 0) - (c.build ? 4 * c.build[0] + c.build[1] : 0) + back + rest); expect(t.p(2).cash).toBe(30_000 - (c.each ?? 0) - rest / 3);
      expect(t.p(1)).toMatchObject({ at: c.jail ? JAIL : c.go ?? from, jailed: !!c.jail }); if (c.go && DEEDS[c.go]) { expect(t.s.phase).not.toBe('buy'); expect(t.s.auction).toBeNull(); expect(t.s.deeds[c.go]!.owner).toBe(0); } if (c.jail) expect(t.s.again).toBe(false);
    }
  });
  it('12: income tax 100 for each deed, wealth tax 100 for each house and hotel, 500 at most', () => {
    const tax = (at: number, set: (t: ReturnType<typeof table>) => void) => { const t = table().start(); set(t); t.p(1).at = at - 3; t.roll(1, 2); return 30_000 - t.p(1).cash; }, income = SQUARES.find((q) => q.kind === 'income')!.i, wealth = SQUARES.find((q) => q.kind === 'wealth')!.i;
    expect(tax(income, () => 0)).toBe(0); expect(tax(income, (t) => t.own(1, 5, 1))).toBe(200); expect(tax(income, (t) => t.own(1, ...ALL))).toBe(500);
    expect(tax(wealth, (t) => t.own(1, ...ALL))).toBe(0); expect(tax(wealth, (t) => { t.own(1, ...BROWN); t.put(1, 1, 3); t.put(4, 4); })).toBe(300); expect(tax(wealth, (t) => { t.own(1, ...BROWN); t.put(3, 1, 3, 4); })).toBe(500);
  });
  it('13: into jail by the police space, without the money for GO', () => { const t = table().start(); t.p(1).at = 27; t.roll(1, 2); expect(t.p(1)).toMatchObject({ at: JAIL, jailed: true, cash: 30_000 }); expect(t.has('jail')).toHaveLength(1); expect(t.has('move')[1]).toMatchObject({ to: JAIL, straight: true }); expect(t.s.phase).toBe('end'); });
  /** Player 1 sits in jail and is on turn. */
  const jailed = (n = 2) => { const t = table(n).start(); t.until(2); t.p(1).at = JAIL; t.p(1).jailed = true; t.until(1); t.ev.length = 0; return t; };
  it('13: out of jail by paying 500 before throwing', () => {
    const t = jailed(); expect(t.s.tries).toBe(3); expect(t.p(1).jailTurns).toBe(1); t.ok(1, { a: 'fine' }); expect(t.p(1)).toMatchObject({ jailed: false, cash: 29_500 }); expect(t.s.phase).toBe('roll'); t.own(1, 14, 16); t.roll(2, 2); expect(t.p(1).at).toBe(14); expect(t.s.phase).toBe('roll'); // throws as usual, doubles too
    const u = jailed(); u.roll(1, 2); expect(u.no(1, { a: 'fine' })).toBeTruthy(); const v = jailed(); v.p(1).cash = 400; expect(v.no(1, { a: 'fine' })).toContain('₹100'); expect(can(v.s, 1).fine).toBe(false);
  });
  it('13: out of jail by a double within three throws, walked, without another throw', () => {
    const t = jailed(); t.own(1, 16); t.roll(1, 2); expect(t.s.phase).toBe('roll'); expect(t.s.tries).toBe(2); t.roll(4, 5); t.roll(3, 3); expect(t.p(1)).toMatchObject({ jailed: false, at: 16 }); expect(t.s.phase).toBe('end'); expect(t.has('free')).toEqual([{ k: 'free', id: 1, how: 'doubles' }]);
    const u = jailed(); for (let i = 0; i < 3; i++) u.roll(1, 2); expect(u.s.phase).toBe('end'); expect(u.p(1)).toMatchObject({ jailed: true, at: JAIL }); expect(u.no(1, { a: 'throw' })).toBeTruthy(); u.ok(1, { a: 'end' });
  });
  it('13: after three turns in jail free without paying', () => {
    const t = jailed(); t.own(1, 13);
    for (let turn = 1; turn <= 3; turn++) { expect(t.p(1)).toMatchObject({ jailed: true, jailTurns: turn }); expect(t.s.tries).toBe(3); for (let i = 0; i < 3; i++) t.roll(1, 2); t.ok(1, { a: 'end' }); t.p(2).at = JAIL; t.s.phase = 'end'; t.ok(2, { a: 'end' }); }
    expect(t.p(1)).toMatchObject({ jailed: false, jailTurns: 0, cash: 30_000 }); expect(t.has('free')).toEqual([{ k: 'free', id: 1, how: 'time' }]); expect(t.s.phase).toBe('roll'); t.roll(1, 2); expect(t.p(1).at).toBe(13);
  });
  it('13: in jail one may still build, sell, mortgage, trade and bid', () => {
    const t = jailed(); t.own(1, ...BROWN); t.ok(1, { a: 'build', deed: 1 }); t.ok(1, { a: 'sell', deed: 1 }); t.ok(1, { a: 'mortgage', deed: 1 }); t.ok(1, t.offer(1, 2, [3], [], -100)); t.ok(2, { a: 'answer', yes: false });
    t.until(2); t.p(1).jailed = true; t.p(2).at = 6; t.roll(1, 2); t.ok(2, { a: 'pass' }); expect(t.s.asked).toBe(1); t.ok(1, { a: 'bid', to: 100 });
  });
  it('14: the Rest House brings 100 from everybody, the Club costs 100 for everybody', () => {
    const t = table().start(); t.p(1).at = JAIL - 3; t.roll(1, 2); expect(t.s.players.map((p) => p.cash)).toEqual([30_300, 29_900, 29_900, 29_900]); expect(t.p(1).jailed).toBe(false); expect(t.has('pay')).toHaveLength(3);
    const u = table(3).start(); u.p(1).at = 17; u.roll(1, 2); expect(u.s.players.map((p) => p.cash)).toEqual([29_800, 30_100, 30_100]); expect(u.has('pay').map((e) => e.k === 'pay' && e.to)).toEqual([2, 3]);
  });
  it('15: mortgage for half the price, only without buildings; lifting costs 10% more', () => {
    const t = table().start(), d = DEEDS[1]!; t.own(1, ...BROWN); t.put(1, 1); expect(t.no(1, { a: 'mortgage', deed: 1 })).toContain('buildings'); t.ok(1, { a: 'sell', deed: 1 }); const cash = t.p(1).cash; t.ok(1, { a: 'mortgage', deed: 1 }); expect(t.p(1).cash).toBe(cash + d.price / 2); expect(t.no(1, { a: 'mortgage', deed: 1 })).toBeTruthy();
    expect(liftCost(t.s, 1)).toBe(d.price * 0.55); t.ok(1, { a: 'lift', deed: 1 }); expect(t.p(1).cash).toBe(cash - d.price * 0.05); expect(t.s.deeds[1]!.mortgaged).toBe(false);
  });
  it('15: a mortgaged deed that changes hands costs 10% at once, and then the bare amount until the turn is over', () => {
    const t = table().start(), d = DEEDS[5]!; t.own(2, 5); t.own(1, 1); t.s.deeds[5]!.mortgaged = true; t.ok(1, t.offer(1, 2, [], [5], 1000)); t.ok(2, { a: 'answer', yes: true }); expect(t.p(1).cash).toBe(29_000 - d.mortgage / 10); expect(t.has('pay').at(-1)).toEqual({ k: 'pay', from: 1, to: 0, amount: interest(5), why: 'interest', deed: 5 });
    expect(liftCost(t.s, 5)).toBe(d.mortgage); const later = copy(t.s); t.ok(1, { a: 'lift', deed: 5 }); expect(t.p(1).cash).toBe(29_000 - d.mortgage * 1.1);
    const u = new Business({ players: [], cash: 0, minutes: 0 } as never, () => 0.4, later); u.state.phase = 'end'; u.act(1, { a: 'end' }); expect(liftCost(u.state, 5)).toBe(d.mortgage * 1.1);
    const v = table().start(); v.own(1, 5); v.s.deeds[5]!.mortgaged = true; v.ok(1, v.offer(1, 2, [5], [])); v.ok(2, { a: 'answer', yes: true }); v.s.phase = 'end'; v.ok(1, { a: 'end' }); expect(liftCost(v.s, 5)).toBe(d.mortgage); v.ok(2, { a: 'lift', deed: 5 }); // the first time the new owner could do it
    const w = table().start(); w.own(1, 5); w.s.deeds[5]!.mortgaged = true; w.p(2).cash = interest(5) - 10; expect(w.no(1, w.offer(1, 2, [5], []))).toContain('10%');
  });
  it('16: companies in three pairs, the higher rent on both for whoever owns both', () => {
    for (const [a, b] of [[5, 15], [17, 35], [12, 25]] as const) { expect(DEEDS[a]!.partner).toBe(b); expect(DEEDS[b]!.partner).toBe(a); const t = table().start(); t.own(2, a); expect(rentOf(t.s, a)).toBe(DEEDS[a]!.rent[0]); t.own(3, b); expect(rentOf(t.s, a)).toBe(DEEDS[a]!.rent[0]); t.own(2, b); expect(rentOf(t.s, a)).toBe(DEEDS[a]!.rent[1]); expect(rentOf(t.s, b)).toBe(DEEDS[b]!.rent[1]); }
    const t = table().start(); t.own(1, 5, 15); expect(t.no(1, { a: 'build', deed: 5 })).toContain('company');
  });
  it('17: trading deeds and money in the own turn, a city with its buildings', () => {
    const t = table().start(); t.own(1, ...BROWN); t.put(1, 1); t.own(2, 5); expect(t.no(2, t.offer(2, 1, [5], [3]))).toBeTruthy(); t.ok(1, t.offer(1, 2, [1, 3], [5], 700)); expect(t.s.asked).toBe(2); expect(t.no(1, { a: 'throw' })).toContain('answer'); expect(t.no(3, { a: 'answer', yes: true })).toBeTruthy(); t.ok(2, { a: 'answer', yes: true });
    expect(t.s.deeds[1]).toMatchObject({ owner: 2, houses: 1 }); expect(t.s.deeds[3]!.owner).toBe(2); expect(t.s.deeds[5]!.owner).toBe(1); expect(t.p(1).cash).toBe(29_300); expect(t.p(2).cash).toBe(30_700); expect(t.s.asked).toBe(1); expect(t.s.phase).toBe('roll');
  });
  it('17: one offer at a time; no, taking it back, and an offer that has become impossible', () => {
    const t = table().start(); t.own(1, 1); t.own(2, 5); t.ok(1, t.offer(1, 2, [1], [5])); expect(can(t.s, 1).withdraw).toBe(true); t.ok(1, { a: 'withdraw' }); expect(t.ev.at(-1)).toMatchObject({ k: 'answer', yes: false, back: true }); expect(t.s.refused).toEqual([]); t.ok(1, t.offer(1, 2, [1], [5])); t.ok(2, { a: 'answer', yes: false }); expect(t.s.refused).toHaveLength(1);
    t.ok(1, t.offer(1, 2, [1], [5], 100)); t.s.deeds[5]!.owner = 3; t.ok(2, { a: 'answer', yes: true }); expect(t.s.deeds[1]!.owner).toBe(1); expect(t.ev.at(-1)).toMatchObject({ k: 'answer', yes: false }); expect(t.s.offer).toBe(null);
    t.s.offers = 5; expect(t.no(1, t.offer(1, 2, [1], []))).toContain('enough');
  });
  it('17: nonsense offers', () => {
    const t = table().start(); t.own(1, 1); t.own(2, 5); const o = (q: Partial<Offer>) => t.no(1, { a: 'offer', offer: { from: 1, to: 2, give: [1], get: [5], cash: 0, ...q } });
    for (const q of [{ to: 1 }, { to: 9 }, { to: NaN }, { from: 2 }, { give: [5] }, { get: [1] }, { give: [1, 1] }, { give: [], get: [] }, { cash: NaN }, { cash: 0.5 }, { cash: 1e300 }, { cash: 30_001 }, { cash: -30_001 }, { give: ['1'] as never }, { give: null as never }, { get: [40] }, { get: [-1] }, { get: [0] }]) expect(o(q), JSON.stringify(q)).toBeTruthy();
    expect(t.no(1, { a: 'offer' } as never)).toBeTruthy(); expect(checkOffer(t.s, null as never)).toBeTruthy(); expect(checkOffer(t.s, { from: 1, to: 2, give: [1], get: [5], cash: 0 })).toBe(''); expect(t.s.offer).toBe(null);
  });
  it('18: a debt waits until the money is raised, then it is paid by itself', () => {
    const t = table().start(); t.own(2, 3); t.own(1, 17, 1); t.p(1).cash = 100; t.roll(1, 2); expect(t.s.phase).toBe('debt'); expect(t.s.asked).toBe(1); expect(t.s.debt).toEqual({ from: 1, to: 2, amount: 300, why: 'rent', deed: 3 }); expect(can(t.s, 1).why).toContain('₹200'); for (const a of ['throw', 'end', 'buy', 'pass', 'fold'] as const) expect(t.no(1, { a })).toBeTruthy();
    t.ok(1, { a: 'mortgage', deed: 1 }); expect(t.s.debt).toBe(null); expect(t.p(1).cash).toBe(100 + DEEDS[1]!.price / 2 - 300); expect(t.p(2).cash).toBe(30_300); expect(t.s.phase).toBe('end');
    const u = table().start(); u.own(2, 3); u.own(1, 17); u.p(1).cash = 100; u.roll(1, 2); u.ok(1, u.offer(1, 4, [17], [], -200)); expect(u.s.asked).toBe(4); u.ok(4, { a: 'answer', yes: true }); expect(u.p(1).cash).toBe(0); expect(u.s.phase).toBe('end'); expect(u.s.asked).toBe(1);
  });
  it('18: bankrupt to a player: buildings for half, the rest to the creditor, 10% on mortgaged deeds at once', () => {
    const t = table(3).start(); t.own(1, ...BROWN, 12); t.put(2, 1); t.put(1, 3, 4); t.s.deeds[12]!.mortgaged = true; t.own(2, 9); t.put(3, 9); t.p(1).cash = 500; t.p(1).at = 6; t.roll(1, 2); expect(t.s.phase).toBe('debt'); expect(raise(t.s, 1)).toBeLessThan(18_000); t.ok(1, { a: 'giveup' });
    expect(t.p(1)).toMatchObject({ out: 3, cash: 0 }); expect(deedsOf(t.s, 1)).toEqual([]); expect([...BROWN, 12].every((i) => t.s.deeds[i]!.owner === 2)).toBe(true); expect(t.s.deeds[1]!.houses).toBe(0); expect(t.s.houses).toBe(29); expect(t.p(2).cash).toBe(30_500 + 2 * DEEDS[1]!.house - interest(12)); expect(t.s.deeds[12]!.mortgaged).toBe(true); expect(liftCost(t.s, 12)).toBe(DEEDS[12]!.mortgage); expect(t.s.turn).toBe(2);
  });
  it('18: bankrupt to the bank: it auctions the deeds one after the other, free of mortgage', () => {
    const t = table(3).start(); t.own(1, 1, 5); t.s.deeds[5]!.mortgaged = t.s.deeds[1]!.mortgaged = true; t.p(1).cash = 0; t.ok(1, { a: 'giveup' }); expect(t.s.auction!.deed).toBe(1); expect(t.s.auction!.in).toEqual([2, 3]); expect(t.s.deeds[1]!.mortgaged).toBe(false);
    t.ok(2, { a: 'bid', to: 100 }); t.ok(3, { a: 'fold' }); expect(t.s.auction!.deed).toBe(5); t.ok(2, { a: 'fold' }); t.ok(3, { a: 'fold' }); expect(t.s.deeds[1]!.owner).toBe(2); expect(t.s.deeds[5]!.owner).toBe(0); expect(t.s.turn).toBe(2); expect(t.s.phase).toBe('roll');
  });
  it('19: two deeds are dealt and paid, and when the time is over the turn is still finished', () => {
    const t = table(4, 30_000, 30); for (const p of t.s.players) { const l = deedsOf(t.s, p.id); expect(l).toHaveLength(2); expect(p.cash).toBe(30_000 - DEEDS[l[0]!]!.price - DEEDS[l[1]!]!.price); } expect(t.b.take().map((q) => q.e.k)).toEqual(Array(8).fill(['pay', 'deed']).flat()); expect(t.s.left).toBe(1_800_000);
    t.start(); t.b.time(NaN); t.b.time(-5); t.b.time(1_000_000); expect(t.s.left).toBe(800_000); t.b.time(1e9); expect(t.s.left).toBe(0); expect(t.s.phase).toBe('roll'); t.p(1).at = JAIL - 4; t.roll(2, 2); expect(t.s.phase).toBe('roll'); t.p(1).at = JAIL - 3; t.roll(1, 2); t.ok(1, { a: 'end' });
    expect(t.s.phase).toBe('over'); const w = t.s.result.map((r) => r.worth); expect(w).toEqual([...w].sort((a, b) => b - a)); expect(t.s.result[0]!.worth).toBe(worth(t.s, t.s.result[0]!.id)); expect(t.no(2, { a: 'throw' })).toBeTruthy();
  });
  it('19: what counts at the end', () => {
    const t = table().start(); t.own(1, ...BROWN, 5); t.put(4, 1); t.put(2, 3); t.s.deeds[5]!.mortgaged = true; t.p(1).cash = 1234; const [a, b, c] = BROWN.map((i) => DEEDS[i]!) as [never, never, never] as unknown as { price: number; house: number }[];
    expect(deedWorth(t.s, 1)).toBe(a!.price + 4 * a!.house); expect(worth(t.s, 1)).toBe(1234 + a!.price + 4 * a!.house + b!.price + 2 * b!.house + c!.price + DEEDS[5]!.price / 2);
  });
});

describe('several things at once', () => {
  it('bankrupt during the Rest House of somebody else: all goes to that player, and the others still pay', () => {
    const t = table().start(); t.p(2).cash = 50; t.own(2, 17); t.p(1).at = JAIL - 3; t.roll(1, 2); expect(t.s.phase).toBe('debt'); expect(t.s.asked).toBe(2); expect(t.no(1, { a: 'end' })).toBeTruthy(); expect(t.no(1, { a: 'giveup' })).toBeTruthy(); t.ok(2, { a: 'giveup' });
    expect(t.s.deeds[17]!.owner).toBe(1); expect(t.p(1).cash).toBe(30_250); expect(t.p(3).cash).toBe(29_900); expect(t.s.turn).toBe(1); expect(t.s.phase).toBe('end'); t.ok(1, { a: 'end' }); expect(t.s.turn).toBe(3);
  });
  it('somebody without any deed who cannot pay is bankrupt at once', () => { const t = table(3).start(); t.p(2).cash = 50; t.p(1).at = JAIL - 3; t.roll(1, 2); expect(t.p(2).out).toBe(3); expect(t.p(1).cash).toBe(30_150); expect(t.s.phase).toBe('end'); });
  it('in the middle of the payments of the Club: raise, pay, go on; or give up, and the later ones get nothing', () => {
    const t = table().start(); t.own(1, 5); t.p(1).cash = 150; t.p(1).at = 17; t.roll(1, 2); expect(t.p(2).cash).toBe(30_100); expect(t.s.debt).toMatchObject({ from: 1, to: 3 }); const u = copy(t.s); t.ok(1, { a: 'mortgage', deed: 5 }); expect(t.p(3).cash).toBe(30_100); expect(t.p(4).cash).toBe(30_100); expect(t.s.phase).toBe('end');
    const b = new Business({ players: [], cash: 0, minutes: 0 }, () => 0.5, u); expect(b.act(1, { a: 'giveup' })).toBe(null); expect(b.state.deeds[5]!.owner).toBe(3); expect(b.state.players[2]!.cash).toBe(30_050); expect(b.state.players[3]!.cash).toBe(30_000); expect(b.state.turn).toBe(2); // and from a stored game
  });
  it('a creditor who cannot pay the 10% goes bankrupt too, and the table goes on', () => {
    const t = table(3).start(); t.own(1, 17, 5); t.s.deeds[17]!.mortgaged = t.s.deeds[5]!.mortgaged = true; t.own(2, 3); t.p(1).cash = 0; t.p(2).cash = 0; t.roll(1, 2); t.ok(1, { a: 'giveup' }); expect(t.s.phase).toBe('debt'); expect(t.s.debt).toMatchObject({ from: 2, to: 0, why: 'interest' }); t.ok(2, { a: 'giveup' });
    expect(t.s.phase).toBe('over'); expect(t.s.result.map((r) => r.id)).toEqual([3, 2, 1]);
    const u = table(4).start(); u.own(1, 17, 5); u.s.deeds[17]!.mortgaged = u.s.deeds[5]!.mortgaged = true; u.own(2, 3); u.p(1).cash = 0; u.p(2).cash = 0; u.roll(1, 2); u.ok(1, { a: 'giveup' }); u.ok(2, { a: 'giveup' }); expect(u.s.phase).toBe('auction'); expect(u.s.auction!.in).toEqual([3, 4]);
    for (let i = 0; i < 3; i++) { u.ok(3, { a: 'fold' }); u.ok(4, { a: 'fold' }); } expect(u.s.turn).toBe(3); expect(u.s.phase).toBe('roll');
  });
  it('giving up while deciding to buy: the deed on offer is auctioned as well', () => { const t = table(3).start(); t.own(1, 5); t.roll(1, 2); t.ok(1, { a: 'giveup' }); expect(t.s.auction!.deed).toBe(3); t.ok(2, { a: 'fold' }); t.ok(3, { a: 'fold' }); expect(t.s.auction!.deed).toBe(5); });
  it('two players: the first bankruptcy ends it at once, without auctions', () => { const t = table(2).start(); t.own(1, 5); t.ok(1, { a: 'giveup' }); expect(t.s.phase).toBe('over'); expect(t.s.auction).toBe(null); expect(t.s.result[0]!.id).toBe(2); });
  it('the time runs out while somebody owes money and goes bankrupt', () => { const t = table(3, 30_000, 30).start(); for (const q of t.s.deeds) if (q) q.owner = 0; t.own(2, 3); t.own(1, 5); t.p(1).cash = 0; t.roll(1, 2); t.b.time(1e9); t.ok(1, { a: 'giveup' }); expect(t.s.phase).toBe('over'); expect(t.s.result.at(-1)!.id).toBe(1); });
  it('6: the bank sells only to those the dice brought: carried to a free deed by a card, nothing is sold or auctioned, and the turn goes on', () => { const t = table().start(); t.p(1).at = 22 - 9; t.roll(4, 5); expect(t.p(1)).toMatchObject({ at: 17, cash: 32_000 }); expect(t.has('offer4')).toEqual([]); expect(t.s).toMatchObject({ phase: 'end', asked: 1, auction: null }); expect(t.s.deeds[17]!.owner).toBe(0); t.ok(1, { a: 'end' }); expect(t.s.turn).toBe(2); });
  it('a card that leads to somebody else\'s city past GO: first the 2,000, then the rent', () => { const t = table().start(); t.own(2, 17); t.p(1).at = 22 - 9; t.roll(4, 5); expect(t.has('pay').map((e) => e.k === 'pay' && e.why)).toEqual(['go', 'rent']); expect(t.p(1).at).toBe(17); });
});

/** What must be true after every single thing that happens. */
function sound(s: GameState, e: GameEvent | null, before: GameState | null) {
  const bad = (w: string): never => { throw new Error(`${w} after ${JSON.stringify(e)}: ${JSON.stringify(s)}`); }; let houses = 0, hotels = 0;
  for (let i = 0; i < 40; i++) { const q = s.deeds[i], d = DEEDS[i]; if (!!q !== !!d) bad('deeds'); if (!q || !d) continue; if (q.houses === 4) hotels++; else houses += q.houses; if (q.houses && (d.group < 0 || q.mortgaged || !q.owner)) bad(`buildings on ${i}`); if (q.owner && s.players[q.owner - 1]!.out && e?.k !== 'deed' && e?.k !== 'pay') bad('deed of somebody who is out'); }
  if (e?.k !== 'build' && e?.k !== 'unbuild' && houses + s.houses !== 32) bad('houses'); if (hotels + s.hotels !== 12) bad('hotels');
  for (const p of s.players) { if (!Number.isSafeInteger(p.cash) || p.cash < 0) bad('money'); if (p.out && (p.cash || p.jailed)) bad('out'); if (p.at < 0 || p.at > 39) bad('place'); if (p.jailed && p.at !== JAIL) bad('jail'); }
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
  const MOVES = ['throw', 'fine', 'buy', 'pass', 'bid', 'fold', 'build', 'sell', 'mortgage', 'lift', 'offer', 'answer', 'withdraw', 'giveup', 'end'] as const, ODD = [NaN, -1, 0, 1, 3, 9, 40, 1e9, 1.5, Infinity, '3', null, undefined, {}, [], true];
  it('keeps every promise in games of random moves, allowed and not', () => {
    let acts = 0, refused = 0, over = 0, trades = 0, hotels = 0; const seen = new Set<string>();
    for (let g = 0; g < GAMES; g++) {
      const r = new Rng(g * 31 + 5), n = 2 + (g % 3), setup = { players: [1, 2, 3, 4].slice(0, n).map((id) => ({ id, token: id })), cash: 30_000, minutes: g % 5 === 4 ? 30 : 0 }; let b = new Business(setup, () => r.next()), last = copy(b.state); const rich = g % 4 === 0;
      for (const q of b.take()) sound(q.s, q.e, null);
      if (rich) { for (const q of b.state.deeds) if (q) q.owner = 1 + r.int(n); for (let k = 0; k < 8; k++) if (r.next() < 0.7) for (const c of cities(k)) b.state.deeds[c.i]!.owner = 1 + (k % n); last = copy(b.state); } // more buildings than a random game would ever see
      for (let i = 0; i < 700 && b.state.phase !== 'over'; i++) {
        const s = b.state, id = r.next() < 0.93 ? s.asked : 1 + r.int(n + 1), c = can(s, id); let a: Action;
        const pick = <T,>(l: readonly T[]) => l[r.int(l.length)]!;
        if (r.next() < 0.12) a = { a: pick(MOVES), deed: pick(ODD), to: pick(ODD), yes: pick(ODD), offer: { from: pick([id, ...ODD]), to: pick([1, 2, ...ODD]), give: [pick(ODD)], get: pick([ODD, []]), cash: pick(ODD) } } as never;
        else {
          const l: Action[] = []; if (c.throw) l.push({ a: 'throw' }, { a: 'throw' }); if (c.fine) l.push({ a: 'fine' }); if (c.buy) l.push({ a: 'buy' }, { a: 'buy' }); if (c.pass) l.push({ a: 'pass' }); if (c.end) l.push({ a: 'end' }, { a: 'end' }); if (c.fold) l.push({ a: 'fold' }); if (c.withdraw) l.push({ a: 'withdraw' }); if (c.answer) l.push({ a: 'answer', yes: r.next() < 0.6 });
          if (c.bid) l.push({ a: 'bid', to: Math.min(c.bid.max, c.bid.min + r.int(5) * 150) }); for (const k of ['build', 'sell', 'mortgage', 'lift'] as const) { const ok = c[k].filter((q) => q.ok); if (ok.length && (k !== 'sell' || s.debt || r.next() < 0.1)) l.push({ a: k, deed: pick(ok).deed }); }
          if (c.trade && r.next() < 0.3) { const to = 1 + r.int(n), some = (q: number) => deedsOf(s, q).filter(() => r.next() < 0.2); l.push({ a: 'offer', offer: { from: id, to, give: some(id), get: some(to), cash: (r.int(7) - 3) * 500 } }); } if (c.giveup && (s.debt ? r.next() < 0.1 : r.next() < 0.002)) l.push({ a: 'giveup' });
          a = l.length ? pick(l) : { a: 'giveup' };
        }
        const was = JSON.stringify(s), why = refuse(s, id, a), no = b.act(id, a), steps = b.take(); acts++; expect(no ?? '').toBe(why);
        if (no) { refused++; if (steps.length || JSON.stringify(b.state) !== was) throw new Error(`changed something: ${JSON.stringify(a)}`); continue; }
        if (!steps.length || JSON.stringify(steps.at(-1)!.s) !== JSON.stringify(b.state)) throw new Error(`last step of ${a.a}`); for (const q of steps) { seen.add(q.e.k); sound(q.s, q.e, last); last = q.s; if (q.e.k === 'answer' && q.e.yes) trades++; if (q.e.k === 'build' && q.e.houses === 4) hotels++; } sound(b.state, null, null);
        if (a.a === 'build') { const d = DEEDS[a.deed]!, h = b.state.deeds[a.deed]!.houses; for (const e of cities(d.group)) if (b.state.deeds[e.i]!.owner === id && b.state.deeds[e.i]!.houses < h - 1) throw new Error('not even'); } rest(b.state);
        for (const k of ['build', 'sell', 'mortgage', 'lift'] as const) if (i % 20 === 0) for (const p of b.state.players) for (const q of can(b.state, p.id)[k]) if (q.ok !== !refuse(b.state, p.id, { a: k, deed: q.deed })) throw new Error(`can and refuse differ on ${k} ${q.deed}`);
        if (i % 97 === 0) b = new Business(setup, () => r.next(), JSON.parse(JSON.stringify(b.state)) as GameState); // stored and loaded again
        b.time(4000);
      }
      if (b.state.phase === 'over') { over++; expect(b.state.result).toHaveLength(n); }
    }
    console.log(`random play: ${acts} moves, ${refused} refused, ${trades} trades, ${hotels} hotels, ${over} of ${GAMES} games over`); expect(refused).toBeGreaterThan(1000); expect(acts).toBeGreaterThan(10_000); expect(trades).toBeGreaterThan(50);
    for (const k of ['dice', 'first', 'turn', 'move', 'pay', 'offer4', 'deed', 'auction', 'bid', 'fold', 'unsold', 'card', 'jail', 'free', 'build', 'unbuild', 'mortgage', 'offer', 'answer', 'debt', 'bankrupt', 'over']) expect(seen, k).toContain(k);
  });
  it('the board: 40 spaces, eight colours of three, prices and rents that make sense', () => {
    expect(SQUARES).toHaveLength(40); expect(GROUPS.every((_, g) => cities(g).length === 3)).toBe(true); expect(ALL).toHaveLength(30); const city = ALL.map((i) => DEEDS[i]!).filter((d) => d.group >= 0), firm = ALL.map((i) => DEEDS[i]!).filter((d) => d.group < 0);
    for (const d of [...city, ...firm]) { expect(d.price % 200, d.name).toBe(0); for (const r of d.rent) expect(r % 100).toBe(0); expect(d.house % 200).toBe(0); }
    for (const d of city) { expect(d.rent).toHaveLength(5); expect(d.rent[1]!).toBeGreaterThan(2 * d.rent[0]!); for (let h = 2; h < 5; h++) expect(d.rent[h]!, d.name).toBeGreaterThan(d.rent[h - 1]! * 1.2); if (d.name !== 'Mumbai') expect(d.price).toBeLessThan(DEEDS[9]!.price); }
    const by = (n: string) => firm.find((d) => d.name === n)!.price; expect(Math.min(by('Railways'), by('Airways'), by('City Bus'), by('Motor Boat'))).toBeGreaterThan(Math.max(by('Electric Company'), by('Water Works')));
  });
});
