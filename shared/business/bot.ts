/** Plays the Business Game for the computer. It sees only what everybody sees, and it asks game.ts what is allowed. Level 0 is careless, 1 plays sensibly, 2 well.
 *  Nearly everything is decided by one question: what is it worth to this player to own these deeds (`assets`)? */
import { DEEDS, ENOUGH, RULES, SIZE, SQUARES, cities } from './board.ts';
import { builtCost, can, checkOffer, complete, deedsOf, holds, interest, offerKey, raise, refuse, rentOf, type Can, type Do } from './game.ts';
import { GROUPS, type Action, type Deed, type GameState, type Offer, type PlayerState } from './types.ts';

export type Level = 0 | 1 | 2;
/** ahead: rounds of rent that are counted. fear: what a complete colour of somebody else costs me, as a part of its worth. care: part of the highest rent within reach that I keep in hand, least: what I always keep. swap: how often I look for a trade at the end of my turn, share: how much of what it brings both of us I leave to the other. */
interface Style { ahead: number; fear: number; care: number; least: number; swap: number; share: number }
export const STYLE: Record<Level, Style> = {
  0: { ahead: 8, fear: 0, care: 0, least: 200, swap: 0.5, share: 0 },
  1: { ahead: 8, fear: 0.2, care: 0.7, least: 1000, swap: 0.35, share: 0.45 },
  2: { ahead: 5, fear: 0.2, care: 0.6, least: 600, swap: 0.6, share: 0.38 },
};
/** For `assets`, which a swap asks thousands of times. */
const LIST = DEEDS.filter((d): d is Deed => !!d), PAIRS = LIST.filter((d) => d.group < 0 && d.partner > d.i).map((d) => { const p = DEEDS[d.partner]!; return [d.i, p.i, d.rent[1]! - d.rent[0]! + p.rent[1]! - p.rent[0]!] as const; });
const COLORS = GROUPS.map((_, g) => { const c = cities(g), mean = (f: (d: Deed) => number) => c.reduce((n, d) => n + f(d), 0) / c.length; return { at: c.map((d) => d.i), meanRent: mean((d) => d.rent[3]!), meanHouse: mean((d) => d.house) }; });
/** Part of what a whole colour is worth that somebody with one or two of its three cities already has: by how many of it the bank still has (none: then somebody must sell). key: mine is what another player needs for the third. */
export const ODDS = { two: [0.12, 0.25], one: [0.04, 0.07, 0.1], key: 0.06 };
/** The longer a game lasts, the bolder everybody gets, so that it comes to an end: 0 until turn 240, 1 from turn 440 on. */
const late = (s: GameState) => Math.max(0, Math.min(1, (s.round - 240) / 200));
const styleOf = (s: GameState, level: Level): Style => { const q = STYLE[level], f = late(s); return f ? { ...q, fear: q.fear * (1 - f), care: q.care * (1 - 0.7 * f), swap: q.swap + (1 - q.swap) * f } : q; };
const hundreds = (v: number) => Math.round(v / 100) * 100;
const others = (s: GameState, id: number) => s.players.filter((p) => !p.out && p.id !== id);

/** By seat, 0 = the bank: cities of the colour that is being looked at. Used again and again, `assets` runs thousands of times. */ const has = [0, 0, 0, 0, 0];
/** What owning `own` (owner by square) is worth to a player: the printed prices, the rents to come, what a colour can still become, and what the colours of the others threaten. */
function assets(s: GameState, own: readonly number[], me: number, st: Style): number {
  // How often somebody stops on a certain space until then; near the end of a shorter game hardly ever again. Against a single rival a colour is still what decides the game.
  let n = 0, v = 0; for (const p of s.players) if (!p.out && p.id !== me) n++; const visits = (Math.max(2, n) * Math.min(st.ahead, s.left < 0 ? 99 : s.left / 90_000)) / SIZE;
  for (const d of LIST) if (own[d.i] === me) { const q = s.deeds[d.i]!; v += (q.mortgaged ? d.price - d.mortgage - interest(d.i) : d.price) + d.rent[0]! * visits * 0.5 + (q.houses ? builtCost(d, q.houses) * 0.75 : 0); }
  for (const c of COLORS) {
    has.fill(0); for (const i of c.at) has[own[i]!]!++; const three = ENOUGH * (c.meanRent * visits - c.meanHouse) + 1000; if (three <= 0) continue;
    const have = has[me]!, free = has[0]!; let needs = false; for (let o = 1; o <= 4; o++) if (o !== me) { if (has[o] === ENOUGH - 1) needs = true; if (has[o] === ENOUGH) v -= three * st.fear; }
    if (have) v += three * (have === ENOUGH ? 1 : (have === 2 ? ODDS.two : ODDS.one)[free]! + (needs ? ODDS.key : 0));
  }
  for (const [i, j, more] of PAIRS) { const a = own[i]!; if (a && a === own[j]) v += more * visits * (a === me ? 1 : -st.fear); }
  return v;
}
const ownersOf = (s: GameState) => s.deeds.map((q) => q?.owner ?? 0);
/** Money is worth more to somebody who has hardly any. */
const handy = (cash: number, need: number) => cash - Math.max(0, need - cash) * 0.4;

/** Money to keep in hand: for the dearest space the next throw may lead to. */
function reserve(s: GameState, p: PlayerState, st: Style): number {
  let most = 0; for (let n = 2; n <= 12; n++) { const q = s.deeds[(p.at + n) % SIZE]; if (q && q.owner && q.owner !== p.id) most = Math.max(most, rentOf(s, (p.at + n) % SIZE) * (n < 4 || n > 10 ? 0.5 : 1)); }
  return st.least + most * st.care;
}
/** What this deed is worth to me when somebody else gets it otherwise. */
function wish(s: GameState, id: number, deed: number, st: Style): number {
  const own = ownersOf(s), now = assets(s, own, id, st), price = DEEDS[deed]!.price; own[deed] = id; const gain = assets(s, own, id, st) - now; let loss = 0;
  if (st.fear) for (const p of others(s, id)) if (p.cash > price * 0.4) { own[deed] = p.id; loss = Math.max(loss, now - assets(s, own, id, st)); }
  return gain + loss * 0.7;
}

/** The way to more money from the bank that hurts least. */
function raising(s: GameState, id: number, c: Can, level: Level, random: () => number, only?: (d: Deed) => boolean): Action | null {
  const list = [...c.mortgage.map((q) => ({ a: 'mortgage' as const, q })), ...(only ? [] : c.sell.map((q) => ({ a: 'sell' as const, q })))].filter(({ q }) => q.ok && (!only || only(DEEDS[q.deed]!)));
  if (!list.length) return null; if (!level) { const { a, q } = list[Math.floor(random() * list.length) % list.length]!; return { a, deed: q.deed }; }
  const own = ownersOf(s), mates = (d: Deed) => (d.group < 0 ? (own[d.partner] === id ? ENOUGH : 1) : Math.min(ENOUGH, holds(s, d.group, id))); // 3: complete
  const hurt = ({ a, q }: { a: 'mortgage' | 'sell'; q: Do }) => { const d = DEEDS[q.deed]!, h = s.deeds[d.i]!.houses; return a === 'mortgage' ? (0.2 * mates(d) * q.cash + d.rent[0]! * [0, 1.5, 2.5, 6][mates(d)]!) / q.cash : (q.cash + (d.rent[h]! - d.rent[h - 1]!) * 0.8) / q.cash; };
  const { a, q } = list.reduce((x, y) => (hurt(y) < hurt(x) ? y : x)); return { a, deed: q.deed };
}

/** A swap from which both have something. In debt (`short`: that much is missing) I also just sell a deed. */
function swap(s: GameState, p: PlayerState, st: Style, keepBack: number, short = 0): Offer | null {
  const own = ownersOf(s), now = assets(s, own, p.id, st), bare = (i: number) => { const d = DEEDS[i]!; return d.group < 0 || cities(d.group).every((c) => own[c.i] !== own[i] || !s.deeds[c.i]!.houses); }; // no buildings of its owner in that colour
  const friend = (i: number, id: number) => { const d = DEEDS[i]!; return d.group < 0 ? own[d.partner] === id : cities(d.group).some((c) => c.i !== i && own[c.i] === id); };
  const mine = deedsOf(s, p.id).filter(bare), tax = (l: number[]) => l.reduce((n, i) => n + (s.deeds[i]!.mortgaged ? interest(i) : 0), 0); let best: Offer | null = null, most = 300;
  for (const x of others(s, p.id)) {
    const before = assets(s, own, x.id, st), theirs = short ? [] : deedsOf(s, x.id).filter((i) => bare(i) && friend(i, p.id)), useful = mine.filter((i) => friend(i, x.id));
    const gives = short ? mine.map((i) => [i]) : [[], ...mine.map((i) => [i]), ...useful.flatMap((i) => mine.filter((k) => k !== i && !friend(k, p.id)).slice(0, 4).map((k) => [i, k]))];
    for (const get of short ? [[]] : theirs.map((i) => [i])) for (const give of gives) {
      if (get.length && give.some((i) => DEEDS[i]!.group === DEEDS[get[0]!]!.group && DEEDS[i]!.group >= 0)) continue;
      for (const i of give) own[i] = x.id; for (const i of get) own[i] = p.id;
      const me = assets(s, own, p.id, st) - now - tax(get), you = assets(s, own, x.id, st) - before - tax(give); for (const i of give) own[i] = p.id; for (const i of get) own[i] = x.id;
      const both = me + you + (short ? short * 0.6 : 0); if (both < 400) continue; // not worth talking about
      const face = [...give].reduce((n, i) => n + DEEDS[i]!.price, 0) - get.reduce((n, i) => n + DEEDS[i]!.price, 0); // what a person sees at a glance: the printed prices
      let cash = hundreds(both * st.share - you); cash = Math.max(cash, hundreds(-face * 0.9 - Math.max(0, you))); cash = Math.min(cash, Math.floor((p.cash - keepBack) / 100) * 100); cash = Math.max(cash, -Math.floor(Math.max(0, x.cash - 500 - tax(give)) / 100) * 100);
      const gain = me + handy(p.cash - cash, keepBack) - handy(p.cash, keepBack), his = you + cash; if (his < both * 0.3 || gain < (short ? -short : both * 0.15) || p.cash - cash - tax(get) < 0) continue;
      const score = short ? Math.min(-cash, short) + gain * 0.1 : gain; if (score <= most) continue;
      const o: Offer = { from: p.id, to: x.id, give, get, cash }; if (s.refused?.includes(offerKey(o)) || checkOffer(s, o)) continue;
      best = o; most = score;
    }
  }
  return best;
}
/** The careless one simply asks for something that goes with its own deeds, for a bit more than the printed price, or for another deed it can do without. */
function whim(s: GameState, p: PlayerState, random: () => number): Offer | null {
  const any = <T,>(l: T[]) => l[Math.floor(random() * l.length)], near = (i: number, id: number) => { const d = DEEDS[i]!; return d.group < 0 ? s.deeds[d.partner]!.owner === id : cities(d.group).some((c) => c.i !== i && s.deeds[c.i]!.owner === id); };
  const x = any(others(s, p.id)); if (!x) return null; const i = any(deedsOf(s, x.id).filter((k) => near(k, p.id) && !s.deeds[k]!.houses)); if (i === undefined) return null;
  const k = random() < 0.5 ? any(deedsOf(s, p.id).filter((q) => !near(q, p.id) && !s.deeds[q]!.houses)) : undefined, worth = DEEDS[i]!.price * (1.1 + random() * 0.6) - (k === undefined ? 0 : DEEDS[k]!.price);
  const o: Offer = { from: p.id, to: x.id, give: k === undefined ? [] : [k], get: [i], cash: Math.max(-x.cash, hundreds(worth)) }; return s.refused?.includes(offerKey(o)) || checkOffer(s, o) ? null : o;
}
function accept(s: GameState, p: PlayerState, o: Offer, level: Level, st: Style, random: () => number): boolean {
  const sum = (l: number[]) => l.reduce((n, i) => n + (s.deeds[i]!.mortgaged ? DEEDS[i]!.mortgage : DEEDS[i]!.price) + builtCost(DEEDS[i]!, s.deeds[i]!.houses), 0), size = sum(o.give) + sum(o.get) + Math.abs(o.cash);
  if (!level) return sum(o.give) + o.cash >= sum(o.get) * (0.9 + random() * 0.4);
  const own = ownersOf(s), now = assets(s, own, p.id, st), need = reserve(s, p, st), tax = o.give.reduce((n, i) => n + (s.deeds[i]!.mortgaged ? interest(i) : 0), 0);
  for (const i of o.give) own[i] = o.to; for (const i of o.get) own[i] = o.from;
  return assets(s, own, p.id, st) - now + handy(p.cash + o.cash - tax, need) - handy(p.cash, need) > size * ((level === 2 ? 0.04 : 0.02) - 0.12 * late(s));
}

/** The end of my turn: trade, build, lift mortgages, and only then end it. */
function manage(s: GameState, p: PlayerState, c: Can, level: Level, st: Style, random: () => number): Action {
  const end: Action = { a: 'end' }, keepBack = reserve(s, p, st);
  if (!level) {
    if (c.trade && !s.offers && random() < st.swap) { const o = whim(s, p, random); if (o) return { a: 'offer', offer: o }; }
    const b = c.build.filter((q) => q.ok && p.cash - q.cash >= st.least); return b.length && random() < 0.6 ? { a: 'build', deed: b[Math.floor(random() * b.length) % b.length]!.deed } : c.lift.length && c.lift[0]!.ok && p.cash > 3 * c.lift[0]!.cash ? { a: 'lift', deed: c.lift[0]!.deed } : end;
  }
  if (c.trade && !s.offers && random() < st.swap) { const o = swap(s, p, st, keepBack * 0.6); if (o) return { a: 'offer', offer: o }; }
  // Everything the rules allow to build, also what I cannot pay yet. Most rent for the money first.
  const ending = s.left >= 0 && s.left < 120_000, per = (q: Do) => { const d = DEEDS[q.deed]!, h = s.deeds[q.deed]!.houses; return (d.rent[h + 1]! - d.rent[h]! * (h ? 1 : 2)) / q.cash; };
  const site = ending ? null : can({ ...s, players: s.players.map((q) => (q.id === p.id ? { ...q, cash: 1e9 } : q)) }, p.id).build.filter((q) => q.ok).reduce<Do | null>((x, y) => (x && per(x) >= per(y) ? x : y), null);
  if (site) {
    if (p.cash - site.cash >= keepBack) return { a: 'build', deed: site.deed };
    // Deeds that stand alone earn little: with their mortgage a house can stand where it earns much.
    const alone = (d: Deed) => (d.group < 0 ? s.deeds[d.partner]!.owner !== p.id : !complete(s, d.group, p.id)), spare = c.mortgage.filter((q) => q.ok && alone(DEEDS[q.deed]!)).reduce((n, q) => n + q.cash, 0);
    if (level === 2 && p.cash + spare - site.cash >= keepBack) return raising(s, p.id, c, level, random, alone) ?? end;
  }
  const home = (q: Do) => { const d = DEEDS[q.deed]!; return d.group >= 0 && complete(s, d.group, p.id) ? 1 : 0; }; // a mortgage in a complete colour stops all building there
  const lift = ending ? undefined : c.lift.filter((q) => q.ok).sort((a, b) => home(b) - home(a) || DEEDS[b.deed]!.rent[0]! / b.cash - DEEDS[a.deed]!.rent[0]! / a.cash)[0];
  return lift && p.cash - lift.cash >= keepBack * (home(lift) ? 1 : 1.5) + (home(lift) ? 0 : 1500) ? { a: 'lift', deed: lift.deed } : end;
}

/** Pay to leave the jail? Yes while there is something to buy or my rents matter more than those of the others. */
function leave(s: GameState, p: PlayerState, st: Style): boolean {
  let free = 0, mine = 0, theirs = 0; for (const q of SQUARES) { const d = s.deeds[q.i]; if (!d) continue; if (!d.owner) free++; else if (d.owner === p.id) mine += rentOf(s, q.i) * 2; else theirs += rentOf(s, q.i); }
  return p.cash - RULES.fine >= st.least && (free > 5 || (mine * others(s, p.id).length) / 2 > theirs);
}

function choose(s: GameState, p: PlayerState, c: Can, level: Level, st: Style, random: () => number): Action {
  if (c.answer) return { a: 'answer', yes: accept(s, p, s.offer!, level, st, random) };
  switch (s.phase) {
    case 'roll': return c.fine && (level ? leave(s, p, st) : random() < 0.3) ? { a: 'fine' } : { a: 'throw' };
    case 'buy': {
      const d = DEEDS[p.at]!, want = level ? wish(s, p.id, d.i, st) : d.price * 2, dear = want > d.price * 1.6; // something I really want
      if (c.buy && (!level ? random() < 0.85 : want >= d.price && (dear || p.cash - d.price >= Math.min(st.least, reserve(s, p, st) * 0.5)))) return { a: 'buy' };
      return !c.buy && dear && level ? raising(s, p.id, c, level, random) ?? { a: 'pass' } : { a: 'pass' };
    }
    case 'auction': {
      const u = s.auction!, d = DEEDS[u.deed]!; if (!c.bid) return { a: 'fold' };
      const limit = Math.min(level ? wish(s, p.id, d.i, st) * (0.86 + random() * 0.08) : d.price * (0.3 + random() * 0.8), p.cash - st.least / 2); if (limit < c.bid.min) return { a: 'fold' };
      return { a: 'bid', to: Math.max(c.bid.min, Math.min(hundreds(u.by ? u.bid + d.price * 0.12 : d.price * 0.4), Math.floor(limit / 100) * 100)) }; // in steps that bring it to an end
    }
    case 'debt': {
      const gap = s.debt!.amount - p.cash; if (level && c.trade && !s.offers) { const o = swap(s, p, st, 0, gap); if (o && (raise(s, p.id) < s.debt!.amount || -o.cash >= gap)) return { a: 'offer', offer: o }; }
      return (raise(s, p.id) >= s.debt!.amount && raising(s, p.id, c, level, random)) || { a: 'giveup' };
    }
    case 'end': return manage(s, p, c, level, st, random);
    default: return { a: 'throw' };
  }
}
/** What this player does next. Always something the rules allow, as long as it is this player who is asked. */
export function think(s: GameState, id: number, skill: number, random: () => number): Action {
  const p = s.players.find((q) => q.id === id), c = can(s, id), level: Level = skill >= 2 ? 2 : skill >= 1 ? 1 : 0; if (!p || s.asked !== id) return { a: 'end' };
  const a = choose(s, p, c, level, styleOf(s, level), random); if (!refuse(s, id, a)) return a;
  const down = [...c.sell.map((q) => ({ a: 'sell' as const, ...q })), ...c.mortgage.map((q) => ({ a: 'mortgage' as const, ...q }))].find((q) => q.ok);
  return c.answer ? { a: 'answer', yes: false } : c.throw ? { a: 'throw' } : c.end ? { a: 'end' } : c.pass ? { a: 'pass' } : c.fold ? { a: 'fold' } : down && s.debt && raise(s, id) >= s.debt.amount ? { a: down.a, deed: down.deed } : { a: 'giveup' };
}
