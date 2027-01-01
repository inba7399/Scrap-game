/** One table of the Business Game, from the lobby to the winner. It does not know about sockets: the server, the browser (playing on one device,
 *  without internet) and the tests all drive it the same way. The rules are in game.ts; here is who sits where, whose clock runs, and when a bot moves.
 *  `now` is any clock in milliseconds that only goes forward. */
import { type Level, think } from './bot.ts';
import { SIZE } from './board.ts';
import { Business } from './game.ts';
import { lasts } from './pace.ts';
import { BUSINESS_PROTOCOL, CHAT, type BusinessClientMsg, type BusinessRoom, type BusinessSeat, type BusinessServerMsg, type RoomSettings } from './protocol.ts';
import { say } from './sentences.ts';
import { type Action, type GameState, MAX_PLAYERS, type Step, TOKENS } from './types.ts';

/** Seconds. grace: a line may be gone this long before a bot moves for somebody. keep, lobby: how long the seat of a lost line is kept as it is. answer: to an offer, when there is no other limit.
 *  bot, bid, done: how long a bot thinks after the pictures; when it only bids; when it only ends its turn. */
export const TIME = { grace: 5, keep: 60, lobby: 20, answer: 60, bot: [0.7, 1.4], bid: [0.45, 0.9], done: [0.35, 0.7] } as const;
/** Moves of bots in one turn before they are told to come to an end. */
const ENOUGH = 150;
/** ms: a page that is further behind than this jumps to what is now, so nobody has to wait for more pictures than these. */
export const BEHIND = 6000;
export const CLOCKS = { least: 10, most: 300 } as const, CASH = [30_000, 35_000, 40_000, 50_000] as const, MINUTES = [0, 30, 45, 60, 90] as const;
const BOTS = ['Asha', 'Ravi', 'Meena', 'Kabir', 'Priya', 'Arjun', 'Leela', 'Dev'];
export type Send = (conn: number, data: string) => void;
export type Refused = { code: 'full' | 'kicked'; msg: string };
/** Nothing that turns text around, no broken letters, no more than four accents on one letter (Hindi needs up to three). */
const tidy = (s: string) => s.replace(/[\p{Cs}\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu, '').replace(/(\p{M}{4})\p{M}+/gu, '$1').trim();
const cut = (s: string, most: number) => [...s].slice(0, most).join('').trim(); // never through the middle of an emoji
export const cleanName = (s: unknown) => cut(tidy((typeof s === 'string' ? s.slice(0, 200) : '').replace(/[\p{Cc}\u2028\u2029<>]/gu, '')), 14) || 'Player';
/** One line for the chat, '' when there is nothing to see in it. */
export const cleanLine = (s: unknown) => { const t = cut(tidy((typeof s === 'string' ? s.slice(0, 2000) : '').replace(/[\p{Cc}\u2028\u2029]+/gu, ' ')), CHAT); return /[\p{L}\p{N}\p{P}\p{S}]/u.test(t) ? t : ''; };
/** Dice nobody can foresee: from the random source of the machine, not from Math.random. */
export const fair = () => crypto.getRandomValues(new Uint32Array(1))[0]! / 2 ** 32;

/** A game that can go on later, as it is kept on a device. people: who had which seat. */
export interface Kept { v: number; at: number; s: BusinessRoom; game: GameState; n: number; people: [token: string, seat: number][]; guests: number[] }
interface Conn { id: number; token: string; seat: number; online: boolean; goneAt: number; saidAt: number }

const whole = (v: unknown, least: number, most: number): v is number => Number.isInteger(v) && (v as number) >= least && (v as number) <= most;
const deeds = (v: unknown): number[] | null => (Array.isArray(v) && v.length <= 28 && v.every((n) => whole(n, 0, SIZE - 1)) && new Set(v).size === v.length ? [...(v as number[])] : null);
/** What a browser says it wants to do, or null when it is not a move at all. Whether the move is allowed is decided by the rules. */
export function cleanAction(raw: unknown, me: number): Action | null {
  if (!raw || typeof raw !== 'object') return null; const q = raw as Record<string, unknown>;
  switch (q.a) {
    case 'throw': case 'fine': case 'buy': case 'pass': case 'fold': case 'withdraw': case 'giveup': case 'end': return { a: q.a };
    case 'bid': return whole(q.to, 1, 1e7) ? { a: 'bid', to: q.to } : null;
    case 'build': case 'sell': case 'mortgage': case 'lift': return whole(q.deed, 0, SIZE - 1) ? { a: q.a, deed: q.deed } : null;
    case 'answer': return typeof q.yes === 'boolean' ? { a: 'answer', yes: q.yes } : null;
    case 'offer': {
      const o = q.offer as Record<string, unknown> | null; if (!o || typeof o !== 'object') return null; const give = deeds(o.give), get = deeds(o.get);
      return give && get && whole(o.to, 1, MAX_PLAYERS) && o.to !== me && whole(o.cash, -1e7, 1e7) ? { a: 'offer', offer: { from: me, to: o.to, give, get, cash: o.cash } } : null;
    }
    default: return null;
  }
}
/** Moves that are always possible in this situation, the least harmful first: for when a bot has no idea. */
function* safe(g: GameState): Generator<Action> {
  if (g.offer && g.asked === g.offer.to) yield { a: 'answer', yes: false };
  switch (g.phase) {
    case 'order': case 'roll': yield { a: 'throw' }; yield { a: 'fine' }; break; case 'buy': yield { a: 'pass' }; break; case 'auction': yield { a: 'fold' }; break;
    case 'debt': for (const [deed, d] of g.deeds.entries()) if (d?.owner === g.asked) { if (d.houses) yield { a: 'sell', deed }; else if (!d.mortgaged) yield { a: 'mortgage', deed }; } yield { a: 'giveup' }; break;
    default: yield { a: 'end' }; yield { a: 'throw' };
  }
}

export interface Options { random?: () => number; kept?: Kept | null;
  /** Playing on one device: bots wait until the table there has really shown everything, not for a time that was worked out. speed as in the settings. */ watch?: { busy(): boolean; speed(): number } | null }

export class TableRoom {
  readonly s: BusinessRoom; readonly conns = new Map<number, Conn>(); game: Business | null = null; /** Number of the last thing that happened, never starts again. */ n = 0;
  private readonly random: () => number; private readonly watch: Options['watch']; private now = 0; private last = -1; private dirty = false;
  /** Bots that came by themselves to fill the table. They go when the game is over. */ private guests = new Set<number>();
  /** Seats of people who left in the middle of a game: a bot goes on under their name. */ private standsIn = new Set<number>();
  /** Which seat somebody had who left (also by loading the page again). */ private left = new Map<string, number>(); private out = new Set<string>();
  /** The pictures of what happened are over at this moment. */ private quietAt = 0; /** Number of the event that brought the present decision. Whoever has not seen it cannot decide it. */ private since = 0; private key = '';
  private due = 0; private spent = 0; private moves = 0; private round = -1; private held = false;

  constructor(code: string, private readonly send: Send, o: Options = {}) {
    this.random = o.random ?? fair; this.watch = o.watch;
    this.s = { game: 'business', code, phase: 'lobby', host: 0, settings: { cash: 35_000, minutes: 0, clock: 60, fill: true, bots: 1 }, seats: [], ends: 0 };
    if (o.kept) this.load(o.kept);
  }

  /* ---------- people ---------- */
  get humans() { let n = 0; for (const c of this.conns.values()) if (c.online) n++; return n; }
  seat(id: number) { return this.s.seats.find((q) => q.id === id); }
  private tell(conn: number, m: BusinessServerMsg) { this.send(conn, JSON.stringify(m)); }
  private all(m: BusinessServerMsg) { const d = JSON.stringify(m); for (const c of this.conns.values()) if (c.online) this.send(c.id, d); }

  /** null: welcome. */
  join(conn: number, token: string, name: unknown, piece: unknown, now: number): Refused | null {
    this.now = now; let c = [...this.conns.values()].find((q) => q.token === token);
    if (c) {
      // The same person again. If the old line still lives (a second tab), it is told to stop, or both would fight for the seat.
      this.conns.delete(c.id); if (c.online && c.id !== conn) this.tell(c.id, { t: 'error', code: 'moved', msg: say('otherWindow') });
      c.id = conn; c.online = true; const q = this.seat(c.seat); if (q) q.online = true;
    } else {
      const lobby = this.s.phase === 'lobby'; if (!lobby && this.out.has(token)) return { code: 'kicked', msg: say('kickedGame') };
      const id = this.takeBack(token) || (lobby ? (this.s.seats.length < MAX_PLAYERS || this.dropBot() ? this.addSeat(false, name, piece) : 0) : this.takeOver(name));
      if (!id) return { code: 'full', msg: lobby ? say('tableFull') : say('begun') };
      c = { id: conn, token, seat: id, online: true, goneAt: 0, saidAt: -1e9 };
    }
    this.conns.set(conn, c); this.pickHost(); this.clock(); this.tell(conn, { t: 'welcome', code: this.s.code, me: c.seat }); this.tell(conn, { t: 'state', s: this.s, now });
    if (this.game) this.tell(conn, { t: 'game', n: this.n, s: this.game.state }); this.dirty = true; return null;
  }
  private addSeat(bot: boolean, name: unknown, piece: unknown): number {
    let id = 1; while (this.seat(id)) id++; const q: BusinessSeat = { id, name: '', token: -1, bot, online: true, ready: bot, wins: 0 }; this.s.seats.push(q); this.wantToken(q, piece);
    const free = BOTS.filter((n) => !this.s.seats.some((k) => k.name === n)); q.name = bot ? free[Math.floor(this.random() * free.length)] ?? 'Bot' : cleanName(name); this.s.seats.sort((a, b) => a.id - b.id); return id;
  }
  /** Gives the token, or the next one that nobody has. A bot that has it takes another; strict: false if another person has it. */
  private wantToken(q: BusinessSeat, piece: unknown, strict = false): boolean {
    const n = TOKENS.length, by = (t: number) => this.s.seats.find((k) => k !== q && k.token === t && (q.bot || !k.bot)); let t = whole(piece, 0, n - 1) ? piece : 0; if (strict && by(t)) return false;
    while (by(t)) t = (t + 1) % n; const was = q.token; q.token = t; for (const b of this.s.seats) if (b !== q && b.token === t) { b.token = -1; this.wantToken(b, was >= 0 ? was : t + 1); } return true;
  }
  /** Back from a page that was loaded again, or after a long time without a line. */
  private takeBack(token: string): number {
    const id = this.left.get(token), q = id === undefined ? undefined : this.seat(id); this.left.delete(token); if (!q || !this.standsIn.delete(q.id)) return 0; q.bot = false; q.online = true; q.ready = false; return q.id;
  }
  /** Somebody new in the middle of a game takes the place of a bot that only filled the table. */
  private takeOver(name: unknown): number {
    const g = this.game?.state, id = this.s.phase === 'play' ? [...this.guests].find((k) => g?.players.find((p) => p.id === k)?.out === 0) : undefined, q = id === undefined ? undefined : this.seat(id); if (!q) return 0;
    this.guests.delete(q.id); q.bot = false; q.online = true; q.name = cleanName(name); return q.id;
  }
  private dropSeat(id: number) { this.s.seats = this.s.seats.filter((q) => q.id !== id); this.guests.delete(id); this.standsIn.delete(id); for (const [t, n] of this.left) if (n === id) this.left.delete(t); this.pickHost(); this.dirty = true; }
  private dropBot() { const b = this.s.seats.findLast((q) => q.bot); if (b) this.dropSeat(b.id); return !!b; }
  private pickHost() { const h = this.seat(this.s.host); if (h && h.online && !h.bot) return; this.s.host = this.s.seats.find((q) => !q.bot && q.online)?.id ?? 0; }
  /** The line broke. The seat is kept, and a bot decides meanwhile. */
  drop(conn: number, now: number) { const c = this.conns.get(conn); if (!c) return; this.now = now; c.online = false; c.goneAt = now; const q = this.seat(c.seat); if (q) q.online = false; this.pickHost(); this.clock(); this.dirty = true; }
  leave(conn: number) {
    const c = this.conns.get(conn); if (!c) return; this.conns.delete(conn); const q = this.seat(c.seat); if (!q) return;
    if (this.s.phase === 'lobby') this.dropSeat(q.id); else { q.bot = true; q.online = true; q.ready = true; this.standsIn.add(q.id); this.left.set(c.token, q.id); this.pickHost(); this.clock(); } this.dirty = true;
  }

  /* ---------- messages ---------- */
  message(conn: number, m: BusinessClientMsg, now: number) {
    this.now = now; const c = this.conns.get(conn), s = this.s, me = c && this.seat(c.seat); if (!c || !me || !m || typeof m !== 'object') return; const host = s.host === me.id, no = (why: string) => this.tell(conn, { t: 'no', why });
    switch (m.t) {
      case 'ping': this.tell(conn, { t: 'pong', c: Number(m.c) || 0, s: now }); return;
      case 'leave': this.leave(conn); return;
      case 'play': this.move(conn, me, m.n, m.a); return;
      case 'emote': if (!whole(m.n, 0, 7) || now - c.saidAt < 400) return; c.saidAt = now; this.all({ t: 'emote', id: me.id, n: m.n }); return;
      case 'chat': { const text = cleanLine(m.text); if (!text || now - c.saidAt < 400) return; c.saidAt = now; this.all({ t: 'chat', id: me.id, text }); return; }
      case 'seat': if (m.name !== undefined) me.name = cleanName(m.name); if (s.phase === 'lobby' && m.piece !== undefined && m.piece !== me.token && whole(m.piece, 0, TOKENS.length - 1) && !this.wantToken(me, m.piece, true)) no(say('taken', { token: TOKENS[m.piece]!.name })); break;
      case 'ready': if (s.phase !== 'lobby') return; me.ready = !!m.on; break;
      case 'set': if (!host || s.phase !== 'lobby' || !m.s || typeof m.s !== 'object') return; this.set(m.s); break;
      case 'bot': if (!host || s.phase !== 'lobby') return; if (!m.add) this.dropBot(); else if (s.seats.length < MAX_PLAYERS) this.addSeat(true, '', Math.floor(this.random() * TOKENS.length)); break;
      case 'kick': {
        const q = whole(m.id, 1, MAX_PLAYERS) ? this.seat(m.id) : undefined; if (!host || !q || q === me) return; if (q.bot) { if (s.phase === 'lobby') this.dropSeat(q.id); break; }
        const o = [...this.conns.values()].find((k) => k.seat === q.id); if (!o) return; if (o.online) this.tell(o.id, { t: 'error', code: 'kicked', msg: say('kicked') }); this.out.add(o.token); this.leave(o.id); this.left.delete(o.token); break;
      }
      case 'start':
        if (!host || s.phase !== 'lobby') return; if (s.seats.some((q) => q !== me && !q.bot && q.online && !q.ready)) return no(say('notReady'));
        if (s.seats.length < 2 && !s.settings.fill) return no(say('twoPlayers')); this.begin(); break;
      case 'again': if (!host || s.phase !== 'over') return; this.toLobby(); break;
      default: return;
    }
    this.dirty = true;
  }
  private set(q: Partial<RoomSettings>) {
    const o = this.s.settings; if ((CASH as readonly unknown[]).includes(q.cash)) o.cash = q.cash!; if ((MINUTES as readonly unknown[]).includes(q.minutes)) o.minutes = q.minutes!;
    if (q.clock === 0 || whole(q.clock, CLOCKS.least, CLOCKS.most)) o.clock = q.clock; if (whole(q.bots, 0, 2)) o.bots = q.bots; if (typeof q.fill === 'boolean') o.fill = q.fill;
  }
  private move(conn: number, me: BusinessSeat, n: unknown, raw: unknown) {
    const no = (why: string) => this.tell(conn, { t: 'no', why }), a = cleanAction(raw, me.id); if (!this.game || this.s.phase !== 'play') return no(say('notRunning')); if (!a) return no(say('noMove'));
    // Building twice in a row is fine; throwing again because the button was still there is not.
    if (!whole(n, this.since, this.n)) return no(say('tooLate'));
    const why = this.act(me.id, a); if (why !== null) no(why);
  }

  /* ---------- the game ---------- */
  private setup() { return { players: this.s.seats.map((q) => ({ id: q.id, token: q.token })), cash: this.s.settings.cash, minutes: this.s.settings.minutes }; }
  private begin() {
    const s = this.s; if (s.settings.fill) while (s.seats.length < MAX_PLAYERS) this.guests.add(this.addSeat(true, '', Math.floor(this.random() * TOKENS.length)));
    this.out.clear(); this.game = new Business(this.setup(), this.random); const steps = this.game.take(); s.phase = 'play'; s.ends = 0; this.key = ''; this.round = -1; this.spent = this.due = 0; this.quietAt = this.now; this.since = this.n;
    // In a shorter game deeds have been dealt already. The table begins empty, everybody sees them come, and nobody is asked before that.
    const g = steps[0]?.s ?? this.game.state, bare = { ...g, asked: steps.length ? 0 : g.asked, players: g.players.map((p) => ({ ...p, cash: s.settings.cash })), deeds: g.deeds.map((d) => d && { ...d, owner: 0 }) };
    this.dirty = true; this.flush(); this.all({ t: 'game', n: this.n, s: bare }); this.told(steps);
  }
  /** null: done. */
  private act(id: number, a: Action): string | null {
    let why: string | null; try { why = this.game!.act(id, a); } catch (e) { console.error('business', JSON.stringify(a), e); why = say('failed'); } this.told(this.game!.take()); return why;
  }
  /** Tells everybody what happened, and works out until when they look at it. */
  private told(steps: Step[]) {
    const g = this.game!.state, start = Math.min(Math.max(this.quietAt, this.now), this.now + BEHIND); if (steps.length) { this.n += steps.length; this.all({ t: 'steps', n: this.n, steps }); this.quietAt = start + (this.watch ? 0 : steps.reduce((t, q) => t + lasts(q.e), 0)); }
    if (g.round !== this.round) { this.round = g.round; this.moves = 0; }
    const key = [g.phase, g.asked, g.turn, g.round, g.doubles, g.tries, g.again, g.auction?.deed, g.auction?.bid, g.debt?.amount, !!g.offer].join(); if (key !== this.key) { this.key = key; this.since = this.n; this.due = 0; this.clock(true); } else if (steps.length) this.clock();
    if (g.phase === 'over' && this.s.phase === 'play') { this.s.phase = 'over'; this.s.ends = 0; const w = this.seat(g.result[0]?.id ?? 0); if (w) w.wins++; this.dirty = true; }
  }
  /** Who decides for this seat: -1 the person, otherwise a bot of this level. */
  private robot(id: number): Level | -1 {
    const q = this.seat(id); if (!q) return 1; if (q.bot) return this.standsIn.has(id) ? 1 : (this.s.settings.bots as Level); if (q.online) return -1;
    for (const c of this.conns.values()) if (c.seat === id) return this.now - c.goneAt > TIME.grace * 1000 ? 1 : -1; return 1;
  }
  /** The time to decide: all of it for something new, a little more for whoever goes on building. An offer always has a limit, or one person could stop the game of the others. */
  private clock(fresh = false) {
    const s = this.s, g = this.game?.state, all = s.settings.clock * 1000 || (g?.offer && !this.watch ? TIME.answer * 1000 : 0), q = g && this.seat(g.asked), was = s.ends, from = Math.max(this.quietAt, this.now);
    s.ends = !g || !all || s.phase !== 'play' || !q || q.bot || !q.online ? 0 : fresh || !was ? from + all : Math.max(was, from + Math.min(all, 15_000)); if (s.ends !== was) this.dirty = true;
  }
  private decide(id: number, level: Level) {
    const g = this.game!; let a: Action | null = null; if (++this.moves <= ENOUGH) try { a = think(g.state, id, level, this.random); } catch (e) { console.error('bot', e); }
    if (a && this.act(id, a) === null) return; for (const b of [...safe(g.state)]) if (this.act(id, b) === null) return; this.due = this.now + 1000;
  }
  private play(dt: number) {
    const g = this.game!, s = this.s; this.spent += dt; if (this.spent >= 250) { g.time(this.spent); this.spent = 0; const steps = g.take(); if (steps.length) this.told(steps); if (s.phase !== 'play') return; }
    // Everything waits for the pictures, the clock too.
    const busy = !!this.watch?.busy(); if (busy && s.ends) s.ends += dt; if (this.held && !busy && s.ends) this.dirty = true; this.held = busy; if (busy || this.now < this.quietAt) return;
    const id = g.state.asked, level = this.robot(id); if (level === -1) { this.due = 0; if (s.ends && this.now >= s.ends) this.decide(id, 1); return; }
    if (!this.due) { const [a, b] = g.state.phase === 'auction' ? TIME.bid : g.state.phase === 'end' ? TIME.done : TIME.bot, v = this.watch?.speed() ?? 1; this.due = this.now + (a + this.random() * (b - a)) * (v > 2 ? 150 : v > 1 ? 500 : 1000); } else if (this.now >= this.due) { this.due = 0; this.decide(id, level); }
  }
  private toLobby() {
    const s = this.s; this.game = null; s.phase = 'lobby'; s.ends = 0; for (const id of [...this.guests, ...this.standsIn]) this.dropSeat(id); this.left.clear(); this.out.clear(); for (const q of s.seats) q.ready = q.bot;
  }

  /** Call often, a few times a second at least. */
  tick(now: number) {
    const dt = this.last < 0 ? 0 : Math.max(0, now - this.last); this.last = now; this.now = now;
    for (const c of [...this.conns.values()]) if (!c.online && now - c.goneAt > (this.s.phase === 'lobby' ? TIME.lobby : TIME.keep) * 1000) this.leave(c.id);
    // Nobody is looking: the table waits, for as long as the room is kept.
    if (this.game && this.s.phase === 'play') { if (this.humans) this.play(Math.min(dt, 1000)); else { this.quietAt += dt; if (this.due) this.due += dt; } }
    this.flush();
  }
  private flush() { if (!this.dirty) return; this.dirty = false; this.all({ t: 'state', s: this.s, now: this.now }); }

  /* ---------- a game that goes on later ---------- */
  save(at: number): Kept | null {
    if (!this.game || this.s.phase !== 'play') return null; const people = [...this.left]; for (const c of this.conns.values()) people.push([c.token, c.seat]);
    return { v: BUSINESS_PROTOCOL, at, s: { ...this.s, ends: 0 }, game: this.game.state, n: this.n, people, guests: [...this.guests] };
  }
  private load(q: Kept) {
    const { s, game, n, people, guests } = JSON.parse(JSON.stringify(q)) as Kept; Object.assign(this.s, s); this.game = new Business(this.setup(), this.random, game); this.game.take(); this.n = this.since = n; this.guests = new Set(guests);
    for (const [token, id] of people) { const k = this.seat(id); if (k) { k.bot = true; k.ready = true; this.standsIn.add(id); this.left.set(token, id); } } this.told([]);
  }
}
