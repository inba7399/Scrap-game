/** Indian Business: the only place that decides the rules (numbered in docs/business.md).
 *  First half: questions about a GameState, for the screens and the bots. Second half: the game itself, one action at a time. */
import { CLUB, DEEDS, JAIL, RULES, SQUARES, cities } from './board.ts';
import { CHANCE, COMMUNITY, type Card } from './cards.ts';
import { GROUPS, type Action, type Deed, type DeedState, type GameEvent, type GameState, type Offer, type PlayerState, type Setup, type Step, type Todo, type Why } from './types.ts';

export interface Do { deed: number; ok: boolean; /** What it costs or brings. */ cash: number; /** '' when ok, otherwise one short sentence for the player. */ why: string }
export interface Can {
  throw: boolean; fine: boolean; buy: boolean; pass: boolean; fold: boolean; end: boolean; giveup: boolean; answer: boolean; withdraw: boolean; trade: boolean;
  /** Lowest and highest bid that counts now. */ bid: { min: number; max: number } | null;
  /** One entry for every deed of this player for which it makes sense at all. */ build: Do[]; sell: Do[]; mortgage: Do[]; lift: Do[];
  /** Why the thing the player would most like to do now does not work. */ why: string;
}

/** ₹1,25,000 (toLocaleString is far too slow for bots that ask thousands of times). */ const rs = (v: number) => '₹' + String(v).replace(/\d(?=(\d\d)+\d$)/g, '$&,');
const player = (s: GameState, id: number) => s.players.find((p) => p.id === id);
const deedOf = (s: GameState, i: number): [Deed, DeedState] | null => { if (!Number.isInteger(i)) return null; const d = DEEDS[i], q = s.deeds[i]; return d && q ? [d, q] : null; };
/** Squares of all deeds of a player, 0: of the bank. */
export function deedsOf(s: GameState, id: number): number[] { const l: number[] = []; for (let i = 0; i < 40; i++) if (s.deeds[i]?.owner === id) l.push(i); return l; }
export const ownsAll = (s: GameState, group: number, id = s.deeds[cities(group)[0]!.i]!.owner) => id > 0 && cities(group).every((d) => s.deeds[d.i]!.owner === id);
/** What the buildings on a city have cost: a hotel stands for three houses and the price of the hotel. */
export const builtCost = (d: Deed, houses: number) => (houses === 4 ? 3 * d.house + d.hotel : houses * d.house);
/** A deed as rule 19 counts it: the printed price, half of it when mortgaged, and the buildings at cost. */
export function deedWorth(s: GameState, i: number): number { const q = deedOf(s, i); return q ? (q[1].mortgaged ? q[0].mortgage : q[0].price) + builtCost(q[0], q[1].houses) : 0; }
export const worth = (s: GameState, id: number) => deedsOf(s, id).reduce((n, i) => n + deedWorth(s, i), player(s, id)?.cash ?? 0);
/** The most this player can put on the table with the help of the bank alone: cash, buildings given back, everything mortgaged. */
export const raise = (s: GameState, id: number) => deedsOf(s, id).reduce((n, i) => { const [d, q] = deedOf(s, i)!; return n + builtCost(d, q.houses) / 2 + (q.mortgaged ? 0 : d.mortgage); }, player(s, id)?.cash ?? 0);
/** Rent as it stands now, or as it would be with that many houses (4 = hotel). */
export function rentOf(s: GameState, i: number, houses?: number): number {
  const f = deedOf(s, i); if (!f) return 0;
  const [d, q] = f; if (q.mortgaged && houses === undefined) return 0;
  const h = houses ?? q.houses, all = d.group < 0 ? q.owner > 0 && s.deeds[d.partner]!.owner === q.owner : ownsAll(s, d.group, q.owner);
  const rent = d.group < 0 ? d.rent[all ? 1 : 0]! : h > 0 ? d.rent[h]! : d.rent[0]! * (all ? 2 : 1);
  return player(s, q.owner)?.jailed ? rent / 2 : rent;
}
/** 10% on a mortgaged deed that changes hands. */ export const interest = (i: number) => Math.round((DEEDS[i]?.mortgage ?? 0) * RULES.interest);
export const liftCost = (s: GameState, i: number) => { const f = deedOf(s, i); return f ? f[0].mortgage + (f[1].paid ? 0 : interest(i)) : 0; };
/** What the bank gives for one building; from a hotel three houses stay, or as many as the bank has. */
export function sellGain(s: GameState, i: number): { cash: number; houses: number } {
  const f = deedOf(s, i); if (!f || !f[1].houses) return { cash: 0, houses: 0 };
  const [d, q] = f; if (q.houses < 4) return { cash: d.house / 2, houses: q.houses - 1 };
  const stay = Math.min(3, s.houses); return { cash: (d.hotel + (3 - stay) * d.house) / 2, houses: stay };
}

// Why something does not work with this deed, whoever's turn it is; '' = it works.
const mine = (s: GameState, id: number, i: number) => { const f = deedOf(s, i); return f && f[1].owner === id ? f : null; };
const NOT_YOURS = 'This deed is not yours.', short = (p: PlayerState, cost: number) => (p.cash < cost ? `You need ${rs(cost - p.cash)} more.` : '');
function noBuild(s: GameState, p: PlayerState, i: number): string {
  const f = mine(s, p.id, i); if (!f) return NOT_YOURS;
  const [d, q] = f; if (d.group < 0) return 'Nothing is built on a company.';
  if (q.houses === 4) return 'There is a hotel already.';
  const own = cities(d.group).filter((c) => s.deeds[c.i]!.owner === p.id), color = GROUPS[d.group]!.name.toLowerCase(), pawned = own.find((c) => s.deeds[c.i]!.mortgaged);
  if (own.length < 3 && (q.houses === 3 || !((s.begun?.[d.group] ?? 0) >> p.id & 1))) return q.houses === 3 ? `A hotel needs all three ${color} cities.` : `You need all three ${color} cities.`;
  if (pawned) return `Lift the mortgage on ${pawned.name} first.`;
  const low = own.find((c) => s.deeds[c.i]!.houses < q.houses); if (low) return `Build evenly: ${low.name} is next.`;
  if (q.houses === 3 ? !s.hotels : !s.houses) return `The bank has no ${q.houses === 3 ? 'hotel' : 'house'} left. Wait until one comes back.`;
  return short(p, q.houses === 3 ? d.hotel : d.house);
}
function noSell(s: GameState, p: PlayerState, i: number): string {
  const f = mine(s, p.id, i); if (!f) return NOT_YOURS;
  if (!f[1].houses) return 'There is no building here.';
  const high = cities(f[0].group).find((c) => s.deeds[c.i]!.owner === p.id && s.deeds[c.i]!.houses > f[1].houses);
  return high ? `Give back evenly: ${high.name} is next.` : '';
}
const noMortgage = (s: GameState, p: PlayerState, i: number) => { const f = mine(s, p.id, i); return !f ? NOT_YOURS : f[1].mortgaged ? 'It is mortgaged already.' : f[1].houses ? 'Give back the buildings first.' : ''; };
const noLift = (s: GameState, p: PlayerState, i: number) => { const f = mine(s, p.id, i); return !f ? NOT_YOURS : !f[1].mortgaged ? 'It is not mortgaged.' : short(p, liftCost(s, i)); };

// Is it the moment for it? '' = yes.
const WAIT = 'Wait for your turn.', DEBT = 'Pay your debt first.', LATER = 'Not now.';
const turnOf = (s: GameState, id: number) => (s.phase === 'over' ? 'The game is over.' : s.offer?.from === id ? 'Wait for the answer, or take your offer back.' : s.asked !== id ? WAIT : s.offer ? 'Answer the offer first.' : '');
/** Building and lifting: before throwing or before ending the turn. */
const calm = (s: GameState, id: number) => turnOf(s, id) || (s.phase === 'roll' || s.phase === 'end' ? '' : s.phase === 'debt' ? DEBT : s.phase === 'buy' ? 'Decide about this deed first.' : LATER);
/** Selling, mortgaging and trading raise money, so they also work while buying and in debt. */
const raising = (s: GameState, id: number) => turnOf(s, id) || (s.phase === 'order' || s.phase === 'auction' ? LATER : '');
const MOST_OFFERS = 5;
const noTrade = (s: GameState, id: number) => raising(s, id) || ((s.offers ?? 0) >= MOST_OFFERS ? 'That is enough offers for one turn.' : '');

/** '' = the offer may be made (or, when it is on the table, still be taken). */
export function checkOffer(s: GameState, o: Offer): string {
  return (s.offer ? '' : noTrade(s, o?.from)) || inOffer(s, o);
}
function inOffer(s: GameState, o: Offer): string {
  if (!o || !Array.isArray(o.give) || !Array.isArray(o.get) || !Number.isSafeInteger(o.cash) || o.give.length + o.get.length > 30) return 'This offer makes no sense.';
  const from = player(s, o.from), to = player(s, o.to);
  if (!from || !to || from === to || from.out || to.out) return 'Choose another player.';
  if (!o.give.length && !o.get.length) return 'Choose at least one deed.';
  if (new Set([...o.give, ...o.get]).size !== o.give.length + o.get.length) return 'This offer makes no sense.';
  if (o.give.some((i) => !mine(s, from.id, i))) return 'You can only give what is yours.';
  if (o.get.some((i) => !mine(s, to.id, i))) return 'The other player does not own that.';
  const tax = (list: number[]) => list.reduce((n, i) => n + (s.deeds[i]!.mortgaged ? interest(i) : 0), 0);
  if (from.cash - o.cash - tax(o.get) < 0) return o.cash > from.cash ? 'You do not have that much money.' : 'You could not pay the bank 10% for the mortgaged deeds.';
  if (to.cash + o.cash - tax(o.give) < 0) return -o.cash > to.cash ? 'The other player does not have that much money.' : 'The other player could not pay the bank 10% for the mortgaged deeds.';
  return '';
}
/** Lowest bid that counts now. */ const lowBid = (s: GameState) => (s.auction?.by ? s.auction.bid : 0) + RULES.minBid;
/** The same swap, whatever money goes with it: so that a bot does not ask twice. */
export const offerKey = (o: Offer) => `${o.from}-${o.to}:${[...o.give].sort((a, b) => a - b)}:${[...o.get].sort((a, b) => a - b)}`;

/** Everything this player may do now. */
export function can(s: GameState, id: number): Can {
  const p = player(s, id), no: Can = { throw: false, fine: false, buy: false, pass: false, fold: false, end: false, giveup: false, answer: false, withdraw: false, trade: false, bid: null, build: [], sell: [], mortgage: [], lift: [], why: '' };
  if (!p || p.out) return { ...no, why: p ? 'You are out of this game.' : 'You do not sit at this table.' };
  const wait = turnOf(s, id), on = !wait, own = deedsOf(s, id), later = calm(s, id), money = raising(s, id), d = DEEDS[p.at], cost = d?.price ?? 0;
  const list = (when: string, fits: (d: Deed, q: DeedState) => boolean, why: (s: GameState, p: PlayerState, i: number) => string, cash: (d: Deed, q: DeedState) => number): Do[] =>
    own.flatMap((i) => { const [c, q] = deedOf(s, i)!; if (!fits(c, q)) return []; const w = why(s, p, i) || when; return [{ deed: i, ok: !w, cash: cash(c, q), why: w }]; });
  const low = lowBid(s), bids = on && s.phase === 'auction' && p.cash >= low, freed = p.jailed && s.tries === RULES.tries;
  return {
    throw: on && (s.phase === 'order' || s.phase === 'roll'), fine: on && s.phase === 'roll' && freed && p.cash >= RULES.fine, buy: on && s.phase === 'buy' && p.cash >= cost, pass: on && s.phase === 'buy',
    fold: on && s.phase === 'auction', end: on && s.phase === 'end', giveup: on && s.phase !== 'order' && s.phase !== 'auction', answer: !!s.offer && s.asked === id && s.offer.to === id, withdraw: s.offer?.from === id,
    trade: !noTrade(s, id) && s.players.some((q) => q !== p && !q.out && (own.length || deedsOf(s, q.id).length)), bid: bids ? { min: low, max: p.cash } : null,
    build: list(later, (c, q) => c.group >= 0 && q.houses < 4, noBuild, (c, q) => (q.houses === 3 ? c.hotel : c.house)), sell: list(money, (_, q) => q.houses > 0, noSell, (c) => sellGain(s, c.i).cash),
    mortgage: list(money, (_, q) => !q.mortgaged, noMortgage, (c) => c.mortgage), lift: list(later, (_, q) => q.mortgaged, noLift, (c) => liftCost(s, c.i)),
    why: wait || (s.phase === 'buy' && p.cash < cost ? `You need ${rs(cost - p.cash)} more to buy ${d!.name}.` : s.phase === 'debt' && s.debt ? `You owe ${rs(s.debt.amount)} and still need ${rs(s.debt.amount - p.cash)}.` : s.phase === 'roll' && freed && p.cash < RULES.fine ? `The way out costs ${rs(RULES.fine)}.` : ''),
  };
}
/** Why this action is not allowed, '' = it is. Trusts nothing about it. */
export function refuse(s: GameState, id: number, a: Action): string {
  const p = player(s, id); if (!p) return 'You do not sit at this table.';
  if (p.out) return 'You are out of this game.';
  if (!a || typeof a !== 'object') return 'That is not a move.';
  if (a.a === 'withdraw') return s.offer?.from === id ? '' : 'You have made no offer.';
  if (a.a === 'answer') return !s.offer || s.offer.to !== id ? 'Nobody has made you an offer.' : typeof a.yes === 'boolean' ? '' : 'That is not a move.';
  const wait = turnOf(s, id); if (wait) return wait;
  const c = () => can(s, id), now = s.phase === 'debt' ? DEBT : LATER;
  switch (a.a) {
    case 'throw': return s.phase === 'order' || s.phase === 'roll' ? '' : s.phase === 'buy' ? 'Decide about this deed first.' : now;
    case 'fine': return s.phase !== 'roll' || !p.jailed ? 'You are not in jail.' : s.tries < RULES.tries ? 'You can only pay before you throw.' : short(p, RULES.fine);
    case 'buy': return s.phase === 'buy' ? short(p, DEEDS[p.at]!.price) : 'There is nothing to buy now.';
    case 'pass': return s.phase === 'buy' ? '' : 'There is nothing to buy now.';
    case 'bid': { if (s.phase !== 'auction') return 'There is no auction now.'; const b = c().bid; return !Number.isSafeInteger(a.to) ? 'That is not a bid.' : !b ? 'You do not have enough money.' : a.to < b.min ? `Bid at least ${rs(b.min)}.` : a.to > b.max ? 'You do not have that much money.' : ''; }
    case 'fold': return s.phase === 'auction' ? '' : 'There is no auction now.';
    case 'build': return calm(s, id) || noBuild(s, p, a.deed);
    case 'lift': return calm(s, id) || noLift(s, p, a.deed);
    case 'sell': return raising(s, id) || noSell(s, p, a.deed);
    case 'mortgage': return raising(s, id) || noMortgage(s, p, a.deed);
    case 'offer': return !a.offer || a.offer.from !== id ? 'This offer makes no sense.' : checkOffer(s, a.offer);
    case 'giveup': return c().giveup ? '' : LATER;
    case 'end': return s.phase === 'end' ? '' : s.phase === 'roll' ? 'Throw the dice first.' : now;
    default: return 'That is not a move.';
  }
}

const keep = (o: Offer): Offer => ({ from: o.from, to: o.to, give: [...o.give], get: [...o.get], cash: o.cash });
export function copy(s: GameState): GameState {
  return { ...s, dice: [s.dice[0], s.dice[1]], players: s.players.map((p) => ({ ...p })), deeds: s.deeds.map((q) => q && { ...q }), order: { ...s.order }, auction: s.auction && { ...s.auction, in: [...s.auction.in] }, debt: s.debt && { ...s.debt },
    offer: s.offer && keep(s.offer), result: s.result.map((r) => ({ ...r })), todo: (s.todo ?? []).map((t) => ({ ...t })), begun: [...(s.begun ?? GROUPS.map(() => 0))], refused: [...(s.refused ?? [])], offers: s.offers ?? 0 };
}

export class Business {
  state: GameState; private steps: Step[] = [];
  /** saved: go on with a game that was stored; nothing is dealt then. */
  constructor(setup: Setup, private random: () => number, saved?: GameState) {
    if (saved) { this.state = copy(saved); return; }
    const s: GameState = {
      phase: 'order', turn: setup.players[0]!.id, asked: setup.players[0]!.id, round: 0, dice: [1, 1], doubles: 0, again: false, tries: 0,
      players: setup.players.map((p) => ({ id: p.id, token: p.token, cash: setup.cash, at: 0, jailed: false, jailTurns: 0, out: 0 })), deeds: DEEDS.map((d) => d && { owner: 0, houses: 0, mortgaged: false, paid: 0 }),
      houses: RULES.houses, hotels: RULES.hotels, order: {}, auction: null, debt: null, offer: null, left: setup.minutes > 0 ? setup.minutes * 60_000 : -1, result: [], todo: [], begun: GROUPS.map(() => 0), offers: 0, refused: [],
    };
    this.state = s;
    if (setup.minutes > 0) { // rule 19: two deeds for everybody, dealt round the table and paid at once
      const deck = DEEDS.flatMap((d) => (d ? [d] : []));
      for (let n = 0; n < 2; n++) for (const p of s.players) { const d = deck.splice(this.below(deck.length), 1)[0]!; this.hand(p.id, 0, d.price, 'deal', d.i); this.give(d.i, p.id, 'deal'); }
    }
  }
  /** null: done. Otherwise a short sentence for the player why not. */
  act(id: number, a: Action): string | null {
    const no = refuse(this.state, id, a); if (no) return no;
    this.carryOut(this.state, player(this.state, id)!, a); this.run();
    // The last step always shows the state the table comes to rest in: who is asked now, and for what.
    const last = this.steps.at(-1); if (last) last.s = copy(this.state);
    return null;
  }
  /** The clock of a shorter game. When it is over the turn that is being played is still finished. */
  time(ms: number) { const s = this.state; if (ms > 0 && s.left > 0 && s.phase !== 'over') s.left = Math.max(0, s.left - ms); }
  /** What happened since the last call. */
  take(): Step[] { const s = this.steps; this.steps = []; return s; }
  can(id: number): Can { return can(this.state, id); }

  private below(n: number) { return Math.min(n - 1, Math.floor(this.random() * n)); }
  private emit(e: GameEvent) { this.steps.push({ e, s: copy(this.state) }); }
  private who(id: number) { return player(this.state, id)!; }
  /** Everybody still playing, clockwise, beginning after this player; the player comes last. */
  private round(id: number) { const l = this.state.players, n = l.findIndex((p) => p.id === id); return [...l.slice(n + 1), ...l.slice(0, n + 1)].filter((p) => !p.out); }
  /** These come next, before everything that is already waiting. */
  private first(...t: Todo[]) { this.state.todo!.unshift(...t); }

  /** Money that is there changes hands. 0: the bank. */
  private hand(from: number, to: number, amount: number, why: Why, deed?: number) {
    if (amount <= 0) return;
    if (from) this.who(from).cash -= amount; if (to) this.who(to).cash += amount;
    this.emit({ k: 'pay', from, to, amount, why, ...(deed === undefined ? {} : { deed }) });
  }
  /** Money that is owed: without it the table waits until it is raised (rule 18). */
  private owe(from: number, to: number, amount: number, why: Why, deed?: number) {
    const s = this.state; if (amount <= 0) return;
    if (!from || this.who(from).cash >= amount) return this.hand(from, to, amount, why, deed);
    s.debt = { from, to, amount, why, ...(deed === undefined ? {} : { deed }) }; s.phase = 'debt'; s.asked = from; s.offers = 0;
    this.emit({ k: 'debt', id: from, to, amount });
  }
  private give(deed: number, to: number, why: Why) { const q = this.state.deeds[deed]!, from = q.owner; q.owner = to; q.paid = to && q.mortgaged ? this.state.round : 0; this.emit({ k: 'deed', deed, from, to, why }); }

  private carryOut(s: GameState, p: PlayerState, a: Action) {
    switch (a.a) {
      case 'throw': return s.phase === 'order' ? this.throwFirst(p) : this.throwDice(p);
      case 'fine': this.hand(p.id, 0, RULES.fine, 'fine'); return this.free(p, 'fine');
      case 'buy': { const d = DEEDS[p.at]!; s.phase = 'end'; this.hand(p.id, 0, d.price, 'price', d.i); return this.give(d.i, p.id, 'price'); }
      case 'pass': s.phase = 'end'; return this.first({ t: 'auction', deed: p.at });
      case 'bid': { const u = s.auction!; u.bid = a.to; u.by = p.id; u.in.push(u.in.shift()!); return this.emit({ k: 'bid', id: p.id, to: a.to }); }
      case 'fold': return this.fold(p);
      case 'build': {
        const [d, q] = deedOf(s, a.deed)!, hotel = q.houses === 3; this.hand(p.id, 0, hotel ? d.hotel : d.house, hotel ? 'hotel' : 'house', d.i);
        q.houses++; if (hotel) { s.hotels--; s.houses += 3; } else s.houses--;
        s.begun![d.group]! |= 1 << p.id; return this.emit({ k: 'build', id: p.id, deed: d.i, houses: q.houses });
      }
      case 'sell': {
        const q = s.deeds[a.deed]!, g = sellGain(s, a.deed); if (q.houses === 4) { s.hotels++; s.houses -= g.houses; } else s.houses++;
        q.houses = g.houses; this.emit({ k: 'unbuild', id: p.id, deed: a.deed, houses: q.houses }); return this.hand(0, p.id, g.cash, 'sell', a.deed);
      }
      case 'mortgage': s.deeds[a.deed]!.mortgaged = true; this.emit({ k: 'mortgage', id: p.id, deed: a.deed, on: true }); return this.hand(0, p.id, DEEDS[a.deed]!.mortgage, 'mortgage', a.deed);
      case 'lift': { const q = s.deeds[a.deed]!; this.hand(p.id, 0, liftCost(s, a.deed), 'lift', a.deed); q.mortgaged = false; q.paid = 0; return this.emit({ k: 'mortgage', id: p.id, deed: a.deed, on: false }); }
      case 'offer': s.offer = keep(a.offer); s.offers!++; s.asked = s.offer.to; return this.emit({ k: 'offer', offer: keep(s.offer) });
      case 'withdraw': case 'answer': return this.answer(a.a === 'answer' && a.yes, a.a === 'withdraw');
      case 'giveup': { const to = s.phase === 'debt' ? s.debt!.to : 0; if (s.phase === 'buy') this.first({ t: 'auction', deed: p.at }); return this.bankrupt(p, to); }
      case 'end': return this.next();
    }
  }
  /** Goes on by itself until somebody has to decide something. */
  private run() {
    const s = this.state;
    while (s.phase !== 'over') {
      if (s.offer) return;
      if (s.debt) {
        const d = s.debt, p = this.who(d.from);
        if (p.cash >= d.amount) { s.debt = null; this.hand(d.from, d.to, d.amount, d.why, d.deed); continue; }
        if (!deedsOf(s, p.id).length) { this.bankrupt(p, d.to); continue; } // nothing left to raise it with
        s.phase = 'debt'; s.asked = p.id; return;
      }
      if (s.auction) {
        const u = s.auction, id = u.in[0];
        if (id === undefined) { s.auction = null; this.emit({ k: 'unsold', deed: u.deed }); continue; }
        if (id === u.by) { s.auction = null; this.hand(id, 0, u.bid, 'auction', u.deed); this.give(u.deed, id, 'auction'); continue; }
        s.phase = 'auction'; s.asked = id; if (this.who(id).cash >= lowBid(s)) return;
        this.fold(this.who(id)); continue; // cannot bid any more: no need to ask
      }
      if (s.phase === 'buy' || s.phase === 'order') return;
      const t = s.todo!.shift(); if (!t) return;
      if (t.t === 'pay') this.owe(t.from, t.to, t.amount, t.why, t.deed);
      else if (t.t === 'auction') { s.auction = { deed: t.deed, bid: 0, by: 0, in: this.round(s.turn).map((p) => p.id) }; s.phase = 'auction'; s.asked = s.auction.in[0]!; this.emit({ k: 'auction', deed: t.deed }); }
      else if (t.t === 'stop') this.stop(this.who(s.turn), !!t.carried);
      else if (this.who(s.turn).out) this.next();
      else { s.phase = s.again ? 'roll' : 'end'; s.asked = s.turn; }
    }
  }

  private dice(): [number, number] { const d: [number, number] = [this.below(6) + 1, this.below(6) + 1]; this.state.dice = d; return d; }
  /** Rule 3: the highest total begins, the equal highest throw again. */
  private throwFirst(p: PlayerState) {
    const s = this.state, [a, b] = this.dice(); s.order[p.id] = a + b;
    const open = () => s.players.find((q) => s.order[q.id] === undefined), next = open(); if (next) s.asked = next.id;
    this.emit({ k: 'dice', id: p.id, a, b, why: 'order' }); if (next) return;
    const best = Math.max(...s.players.map((q) => s.order[q.id]!)), top = s.players.filter((q) => s.order[q.id] === best);
    if (top.length === 1) { this.emit({ k: 'first', id: top[0]!.id }); return this.begin(top[0]!); }
    for (const q of s.players) if (top.includes(q)) delete s.order[q.id]; else s.order[q.id] = 0;
    s.asked = open()!.id;
  }
  private throwDice(p: PlayerState) {
    const s = this.state, jail = p.jailed, [a, b] = this.dice(), same = a === b;
    if (jail) s.tries--; s.doubles = same && !jail ? s.doubles + 1 : 0; s.again = same && !jail && s.doubles < 3;
    this.emit({ k: 'dice', id: p.id, a, b, why: jail ? 'jail' : 'move' });
    if (jail && !same) { if (!s.tries) s.phase = 'end'; return; }
    s.todo!.push({ t: 'rest' });
    if (s.doubles === 3) return this.jail(p);
    if (jail) this.free(p, 'doubles');
    this.go(p, (p.at + a + b) % 40, false);
  }
  /** Forwards to that space, on foot or carried by a card, with the money for GO. */
  private go(p: PlayerState, to: number, straight: boolean) {
    const from = p.at; p.at = to; this.emit({ k: 'move', id: p.id, from, to, steps: (to - from + 40) % 40, straight });
    if (to < from) this.hand(0, p.id, RULES.go, 'go'); this.first(straight ? { t: 'stop', carried: true } : { t: 'stop' });
  }
  private jail(p: PlayerState) {
    const s = this.state, from = p.at; p.at = JAIL; s.again = false; s.doubles = 0; this.emit({ k: 'move', id: p.id, from, to: JAIL, steps: (JAIL - from + 40) % 40, straight: true });
    p.jailed = true; p.jailTurns = 0; this.emit({ k: 'jail', id: p.id });
  }
  private free(p: PlayerState, how: 'doubles' | 'fine' | 'time') { p.jailed = false; p.jailTurns = 0; this.state.tries = 0; this.emit({ k: 'free', id: p.id, how }); }
  /** The player on turn stands here now. carried: by a card. The rule book: the bank sells only to those who arrive by the throw of dice. */
  private stop(p: PlayerState, carried: boolean) {
    const s = this.state, all = this.round(p.id).slice(0, -1), kind = SQUARES[p.at]!.kind, own = deedsOf(s, p.id);
    if (kind === 'police') return this.jail(p);
    if (kind === 'chance' || kind === 'community') { const n = s.dice[0] + s.dice[1] - 2; this.emit({ k: 'card', id: p.id, deck: kind, n }); return this.card(p, (kind === 'chance' ? CHANCE : COMMUNITY)[n]!, kind); }
    if (p.at === CLUB) return this.first(...all.map((q): Todo => ({ t: 'pay', from: p.id, to: q.id, amount: RULES.club, why: 'club' })));
    if (p.at === JAIL) return this.first(...all.map((q): Todo => ({ t: 'pay', from: q.id, to: p.id, amount: RULES.rest, why: 'rest' })));
    if (kind === 'income') return this.owe(p.id, 0, Math.min(RULES.taxMost, own.length * RULES.perSite), 'income');
    if (kind === 'wealth') return this.owe(p.id, 0, Math.min(RULES.taxMost, own.reduce((n, i) => n + (s.deeds[i]!.houses % 4 || +!!s.deeds[i]!.houses), 0) * RULES.perBuilding), 'wealth');
    const q = s.deeds[p.at]; if (!q || q.owner === p.id) return;
    if (q.owner) return this.owe(p.id, q.owner, rentOf(s, p.at), 'rent', p.at);
    if (carried) return;
    if (raise(s, p.id) < DEEDS[p.at]!.price) return this.first({ t: 'auction', deed: p.at }); // could not pay it in any way with the bank
    s.phase = 'buy'; s.asked = p.id; this.emit({ k: 'offer4', id: p.id, deed: p.at });
  }
  /** What a card says, see cards.ts. */
  private card(p: PlayerState, c: Card, why: 'chance' | 'community') {
    const s = this.state, all = this.round(p.id).slice(0, -1), n = Math.abs(c.each ?? 0), h = deedsOf(s, p.id).map((i) => s.deeds[i]!.houses);
    if (c.jail) return this.jail(p);
    if (c.each) this.first(...all.map((q): Todo => ({ t: 'pay', from: c.each! > 0 ? q.id : p.id, to: c.each! > 0 ? p.id : q.id, amount: n, why })));
    if (c.go !== undefined) this.go(p, c.go, true);
    const due = (c.build ? h.reduce((n, k) => n + (k === 4 ? c.build![1] : k * c.build![0]), 0) : 0) - (c.cash ?? 0);
    if (due > 0) this.owe(p.id, 0, due, why); else this.hand(0, p.id, -due, why);
  }

  private fold(p: PlayerState) { const u = this.state.auction!; u.in = u.in.filter((id) => id !== p.id); this.emit({ k: 'fold', id: p.id }); }
  private answer(yes: boolean, back: boolean) {
    const s = this.state, o = s.offer!, ok = yes && !inOffer(s, o); s.offer = null; s.asked = s.debt ? s.debt.from : s.turn; // it may have become impossible: then it counts as a no
    if (!ok && !back) s.refused = [...s.refused!, offerKey(o)].slice(-16);
    this.emit({ k: 'answer', offer: o, yes: ok, ...(back ? { back } : {}) }); if (!ok) return;
    if (o.cash > 0) this.hand(o.from, o.to, o.cash, 'trade'); else this.hand(o.to, o.from, -o.cash, 'trade');
    for (const [list, to] of [[o.give, o.to], [o.get, o.from]] as const) for (const i of list) { this.give(i, to, 'trade'); if (s.deeds[i]!.mortgaged) this.hand(to, 0, interest(i), 'interest', i); }
  }
  /** Rule 18. Everything that player still had to pay or to get is over with it. */
  private bankrupt(p: PlayerState, to: number) {
    const s = this.state, own = deedsOf(s, p.id), late: Todo[] = []; s.debt = null; s.phase = 'end';
    for (const i of own) {
      const [d, q] = deedOf(s, i)!, cash = builtCost(d, q.houses) / 2; if (!q.houses) continue;
      if (q.houses === 4) s.hotels++; else s.houses += q.houses;
      q.houses = 0; this.emit({ k: 'unbuild', id: p.id, deed: i, houses: 0 }); this.hand(0, p.id, cash, 'sell', i);
    }
    this.hand(p.id, to, p.cash, 'bankrupt');
    for (const i of own) {
      const q = s.deeds[i]!; if (!to) { q.mortgaged = false; late.push({ t: 'auction', deed: i }); } // what the bank gets back is free again
      this.give(i, to, 'bankrupt'); if (q.mortgaged) late.push({ t: 'pay', from: to, to: 0, amount: interest(i), why: 'interest', deed: i });
    }
    p.out = s.players.filter((q) => !q.out).length; p.jailed = false; p.jailTurns = 0; this.emit({ k: 'bankrupt', id: p.id, to });
    if (this.round(p.id).length < 2) return this.finish();
    const rest = s.todo!.filter((t) => t.t !== 'rest' && !(t.t === 'pay' && (t.from === p.id || t.to === p.id)) && !(t.t === 'stop' && s.turn === p.id));
    s.todo = to ? [...late, ...rest] : [...rest, ...late]; s.todo.push({ t: 'rest' }); // 10% at once; the auctions after the open payments
  }

  private begin(p: PlayerState) {
    const s = this.state; s.round++; s.turn = s.asked = p.id; s.phase = 'roll'; s.doubles = 0; s.again = false; s.offers = 0; s.todo = []; s.tries = p.jailed ? RULES.tries : 0;
    const time = p.jailed && p.jailTurns >= RULES.jailTurns; if (p.jailed && !time) p.jailTurns++;
    this.emit({ k: 'turn', id: p.id }); if (time) this.free(p, 'time');
  }
  private next() {
    const s = this.state; for (const i of deedsOf(s, s.turn)) s.deeds[i]!.paid = 0;
    if (s.left === 0) return this.finish(); this.begin(this.round(s.turn)[0]!);
  }
  /** One is left, or the time is over: the richest wins, then those who went bankrupt, the last one first. */
  private finish() {
    const s = this.state; s.phase = 'over'; s.asked = 0; s.auction = s.debt = s.offer = null; s.todo = []; s.again = false;
    s.result = [...s.players].sort((a, b) => a.out - b.out || worth(s, b.id) - worth(s, a.id) || b.cash - a.cash).map((p) => ({ id: p.id, worth: worth(s, p.id) }));
    this.emit({ k: 'over', id: s.result[0]!.id });
  }
}
