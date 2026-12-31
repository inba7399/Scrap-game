/** One Patchwork Prix room, from the lobby to the winner of the cup. It does not know about sockets: the server, the browser
 *  (playing alone, without internet) and the tests all drive it the same way. `now` is any clock in milliseconds that only goes forward. */
import { Rng } from '../rng.ts';
import { Bot } from './bot.ts';
import { address, type Finish, type KartClientMsg, type KartPhase, type KartRoom as State, type KartSeat, type KartServerMsg, MS, packSnap, readInput, setupOf, type Told } from './protocol.ts';
import { TRACKS, trackDef, trackOf } from './tracks/index.ts';
import { CLASSES, type Drive, GO_TICK, HZ, KARTS, KEY, type KartState, MAX_KARTS, POINTS, RACERS } from './types.ts';
import { World } from './world.ts';

/** Seconds. go: from "everybody is ready" to tick 0. after: when the first person is home, the others have this long. seen: time to enjoy the finish. */
export const TIME = { vote: 15, voted: 1.2, load: 20, go: 1.2, after: 30, alone: 90, seen: 4, score: 9, results: 40, most: 480, keep: 60, silent: 2.5 } as const;
/** Ticks between two snapshots for a driver and for somebody who only watches. */
const SNAP = 3, SNAP_WATCH = 6, CATCH_UP = 6, RING = 128;
/** False: the line is full, try again later. */
export type Send = (conn: number, data: string | Uint8Array<ArrayBuffer>) => boolean | void;
export const cleanName = (s: unknown) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 14) || 'Player';

interface Conn { id: number; token: string; seat: number; online: boolean; goneAt: number; /** Tick up to which it knows all events. */ told: number }
/** The inputs of one person: a ring with an entry per tick, filled ahead of time. */
class Driver {
  readonly at = new Uint32Array(RING); readonly steer = new Int8Array(RING); readonly btn = new Uint8Array(RING);
  /** What is used when nothing came for a tick. */ readonly last: Drive = { steer: 0, btn: 0 }; newest = 0; heard: number; early: number | null = null; private missed = 0;
  constructor(now: number) { this.heard = now; }
  /** due: the next tick the world will make. */
  put(tick: number, steer: number, btn: number, due: number) {
    if (tick <= this.newest && this.at[tick % RING] === tick) return; // a repeat
    if (tick >= due + RING - 8) return;
    // Too late for its own tick. A short press must not get lost, so it counts in the next one.
    if (tick < due) { if (tick > this.newest) { this.missed |= btn & ~this.last.btn & (KEY.ITEM | KEY.DRIFT); this.last.steer = steer; this.last.btn = btn; this.newest = tick; } return; }
    const i = tick % RING; this.at[i] = tick; this.steer[i] = steer; this.btn[i] = btn; if (tick > this.newest) this.newest = tick;
  }
  private readonly out: Drive = { steer: 0, btn: 0 };
  take(tick: number): Drive {
    const i = tick % RING; if (this.at[i] === tick) { this.last.steer = this.steer[i]!; this.last.btn = this.btn[i]!; }
    this.out.steer = this.last.steer; this.out.btn = this.last.btn | this.missed; this.missed = 0; return this.out;
  }
}
/** Playing alone: the session drives the world itself, so that a phone does not calculate everything twice. */
export interface Direct { conn: number; drive(): Drive; before(w: World): void; after(w: World): void }

export class KartRoom {
  readonly s: State; readonly conns = new Map<number, Conn>();
  world: World | null = null; direct: Direct | null = null;
  private readonly rng: Rng; private now = 0; private dirty = false;
  private drivers = new Map<number, Driver>(); private bots = new Map<number, Bot>(); private inputs: (Drive | null)[] = [];
  private log: Told[] = []; private best = new Map<number, number>(); private cupBest = new Map<number, number>(); private lastPlace = new Map<number, number>(); private noisy = new Uint32Array(64);
  /** Bots that came by themselves: to fill the grid, or for somebody who left. They go when the cup is over. */ private guests = new Set<number>();
  private played: string[] = [];
  /** Steps made, for measuring. */ steps = 0;

  constructor(code: string, private send: Send, seed = (Math.random() * 2 ** 32) >>> 0) {
    this.rng = new Rng(seed);
    this.s = { game: 'kart', code, phase: 'lobby', race: 0, host: 0, settings: { races: 3, speed: 1, items: true, fill: true, bots: 1, track: 'vote' }, seats: [], ends: 0, track: TRACKS[0]!.id, votes: {}, grid: [], seed: 0, startAt: 0, laps: 3, results: [] };
  }

  /* ---------- people ---------- */
  get humans() { let n = 0; for (const c of this.conns.values()) if (c.online) n++; return n; }
  seat(id: number) { return this.s.seats.find((q) => q.id === id); }
  private get people() { return this.s.seats.filter((q) => !q.bot); }
  /** Between two races, when seats and racers may change. */ private get open() { const p = this.s.phase; return p === 'lobby' || p === 'vote' || p === 'results'; }
  private tell(conn: number, m: KartServerMsg) { this.send(conn, JSON.stringify(m)); }
  private all(m: KartServerMsg) { const d = JSON.stringify(m); for (const c of this.conns.values()) if (c.online) this.send(c.id, d); }

  join(conn: number, token: string, name: string, racer: number, kart: number, now: number): boolean {
    this.now = now; let c = [...this.conns.values()].find((q) => q.token === token);
    if (c) {
      // The same person again. If the old line still lives (a second tab), it is told to stop, or both would fight for the seat.
      this.conns.delete(c.id); if (c.online && c.id !== conn) this.tell(c.id, { t: 'error', code: 'moved', msg: 'You opened this game in another window.' });
      c.id = conn; c.online = true; c.told = this.world?.tick ?? 0; const q = this.seat(c.seat); if (q) q.online = true;
    } else {
      if (this.people.length >= MAX_KARTS) return false;
      const mine = this.takeBack(token); if (!mine && this.s.seats.length >= MAX_KARTS && this.open) this.dropBot();
      c = { id: conn, token, seat: mine || this.addSeat(false, name, racer, kart), online: true, goneAt: 0, told: this.world?.tick ?? 0 };
    }
    this.conns.set(conn, c); this.pickHost(); this.tell(conn, { t: 'welcome', code: this.s.code, me: c.seat }); this.dirty = true; return true;
  }
  /** People take the first free number from below, bots from above, so that numbers (and colours) stay different. */
  private addSeat(bot: boolean, name: string, racer: number, kart: number): number {
    const s = this.s, used = (id: number) => !!this.seat(id); let id = bot ? MAX_KARTS : 1; while (used(id) && id > 0) id += bot ? -1 : 1;
    const late = s.phase === 'load' || s.phase === 'race' || s.phase === 'score';
    s.seats.push({ id, name: '', racer: 0, kart: KARTS[kart] ? kart : 0, bot, online: true, ready: bot, waiting: late, points: 0, wins: 0 }); const q = this.seat(id)!;
    q.racer = -1; this.wantRacer(q, racer); q.name = bot ? RACERS[q.racer]!.name : cleanName(name); s.seats.sort((a, b) => a.id - b.id); return id;
  }
  /** Gives the racer, or the next one that no other person has. A bot that has it takes another. */
  private wantRacer(q: KartSeat, racer: number, strict = false): boolean {
    const by = (n: number) => this.s.seats.find((k) => k !== q && k.racer === n && (!k.bot || q.bot)), n = RACERS.length; let r = Number.isInteger(racer) && RACERS[racer] ? racer : 0;
    if (strict && by(r)) return false; for (let i = 0; by(r) && i < n; i++) r = (r + 1) % n;
    const was = q.racer; q.racer = r; if (q.bot || !this.open) return true;
    for (const b of this.s.seats) if (b.bot && b.racer === r) { b.racer = -1; this.wantRacer(b, was >= 0 ? was : r + 1); if (!this.standsIn.has(b.id)) b.name = RACERS[b.racer]!.name; }
    return true;
  }
  /** Seats of people who left in the middle of a cup: they keep their name. */ private standsIn = new Set<number>();
  /** Who left in the middle of a cup (also by loading the page again) and which seat it was: whoever comes back takes the wheel from the bot. */ private left = new Map<string, number>();
  private takeBack(token: string): number {
    const id = this.left.get(token), q = id === undefined ? undefined : this.seat(id); this.left.delete(token); if (!q || !this.standsIn.has(q.id)) return 0;
    this.standsIn.delete(q.id); this.guests.delete(q.id); q.bot = false; q.online = true; q.ready = false; if (this.s.phase === 'race') { const d = new Driver(this.now); d.heard = -1e9; this.drivers.set(q.id, d); } return q.id;
  }
  private dropSeat(id: number) {
    this.s.seats = this.s.seats.filter((q) => q.id !== id); delete this.s.votes[id]; this.guests.delete(id); this.standsIn.delete(id); for (const [t, n] of this.left) if (n === id) this.left.delete(t); this.bots.delete(id); this.drivers.delete(id); this.lastPlace.delete(id); this.cupBest.delete(id); this.pickHost(); this.dirty = true;
  }
  private dropBot() { const b = [...this.s.seats].reverse().find((q) => q.bot && !this.standsIn.has(q.id)) ?? this.s.seats.findLast((q) => q.bot); if (b) this.dropSeat(b.id); return !!b; }
  private pickHost() { const h = this.seat(this.s.host); if (h && h.online && !h.bot) return; this.s.host = this.s.seats.find((q) => !q.bot && q.online)?.id ?? 0; }
  /** The line broke. The seat is kept for a minute, and a bot drives meanwhile. */
  drop(conn: number, now: number) { const c = this.conns.get(conn); if (!c) return; c.online = false; c.goneAt = now; const q = this.seat(c.seat); if (q) q.online = false; this.pickHost(); this.voted(); this.dirty = true; }
  leave(conn: number) {
    const c = this.conns.get(conn); if (!c) return; this.conns.delete(conn); const q = this.seat(c.seat); if (!q) return;
    // In the middle of a cup the kart drives on with a bot in it.
    if (this.s.phase === 'lobby' || this.s.phase === 'results' || q.waiting) this.dropSeat(q.id); else { q.bot = true; q.online = true; q.ready = true; this.guests.add(q.id); this.standsIn.add(q.id); this.left.set(c.token, q.id); this.drivers.delete(q.id); delete this.s.votes[q.id]; this.pickHost(); }
    this.voted(); this.dirty = true;
  }

  /* ---------- messages ---------- */
  binary(conn: number, b: Uint8Array, now: number) {
    const c = this.conns.get(conn), d = c && this.drivers.get(c.seat), w = this.world; if (!d || !w || this.s.phase !== 'race') return;
    const due = w.tick + 1, had = d.newest; if (!readInput(b, (t, steer, btn) => d.put(t, steer, btn, due))) return;
    d.heard = now; if (d.newest === had) return; const e = d.newest - (now - this.s.startAt) / MS; d.early = d.early === null ? e : Math.min(d.early, e);
  }
  message(conn: number, m: KartClientMsg, now: number) {
    this.now = now; const c = this.conns.get(conn), s = this.s, me = c && this.seat(c.seat); if (!c || !me) return; const host = s.host === me.id;
    switch (m.t) {
      case 'ping': this.tell(conn, { t: 'pong', c: Number(m.c) || 0, s: now }); return;
      case 'leave': this.leave(conn); return;
      case 'seat':
        if (m.name !== undefined) me.name = cleanName(m.name);
        if (this.open || me.waiting) { if (KARTS[m.kart!]) me.kart = m.kart!; if (m.racer !== undefined && m.racer !== me.racer && RACERS[m.racer] && !this.wantRacer(me, m.racer, true)) this.tell(conn, { t: 'no', why: `${RACERS[m.racer]!.name} is taken.` }); }
        break;
      case 'ready': if (s.phase !== 'lobby') return; me.ready = !!m.on; break;
      case 'set': if (!host || s.phase !== 'lobby' || !m.s || typeof m.s !== 'object') return; this.set(m.s); break;
      case 'bot': if (!host || s.phase !== 'lobby') return; if (!m.add) this.dropBot(); else if (s.seats.length < MAX_KARTS) this.addBot(); break;
      case 'kick': {
        const q = this.seat(m.id); if (!host || !q || q === me) return; if (q.bot) { if (this.open && s.phase !== 'results') this.dropSeat(q.id); break; }
        const o = [...this.conns.values()].find((k) => k.seat === q.id); if (!o) return; this.tell(o.id, { t: 'error', code: 'kicked', msg: 'The host took you out of the room.' }); this.leave(o.id); this.left.delete(o.token); break;
      }
      case 'start': if (!host || s.phase !== 'lobby') return; if (this.people.some((q) => q !== me && q.online && !q.ready)) { this.tell(conn, { t: 'no', why: 'Someone is not ready yet.' }); return; } this.begin(); break;
      case 'next': if (!host) return; if (s.phase === 'results') this.toLobby(); else if (s.phase === 'score') this.hurry(0.2); else if (s.phase === 'race' && this.home()) this.hurry(0.2); else return; break;
      case 'vote': if (s.phase !== 'vote' || !TRACKS.some((t) => t.id === m.track)) return; s.votes[me.id] = m.track; this.voted(); break;
      case 'loaded': if (s.phase !== 'load' || m.race !== s.race) return; me.ready = true; break;
      case 'emote': if (Number.isInteger(m.n)) this.all({ t: 'emote', id: me.id, n: m.n & 7 }); return;
      default: return;
    }
    this.dirty = true;
  }
  private set(q: Partial<State['settings']>) {
    const o = this.s.settings, whole = (n: unknown, top: number): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) < top;
    if (q.races === 1 || q.races === 3 || q.races === 5) o.races = q.races; if (whole(q.speed, CLASSES.length)) o.speed = q.speed; if (whole(q.bots, 3)) o.bots = q.bots;
    if (typeof q.items === 'boolean') o.items = q.items; if (typeof q.fill === 'boolean') o.fill = q.fill; if (q.track === 'vote' || TRACKS.some((t) => t.id === q.track)) o.track = q.track!;
  }
  private hurry(seconds: number) { const t = this.now + seconds * 1000; if (!this.s.ends || t < this.s.ends) { this.s.ends = t; this.dirty = true; } }
  private voted() { const p = this.people.filter((q) => q.online); if (this.s.phase === 'vote' && p.length && p.every((q) => this.s.votes[q.id])) this.hurry(TIME.voted); }
  private addBot(guest = false) { const id = this.addSeat(true, '', this.rng.int(RACERS.length), this.rng.int(KARTS.length)); if (guest) this.guests.add(id); }

  /* ---------- the cup ---------- */
  private enter(p: KartPhase, seconds: number) { this.s.phase = p; this.s.ends = seconds ? this.now + seconds * 1000 : 0; this.dirty = true; }
  private begin() { const s = this.s; s.race = 0; s.results = []; this.played = []; this.cupBest.clear(); this.lastPlace.clear(); for (const q of s.seats) q.points = 0; this.next(); }
  private next() {
    const s = this.s; s.race++; s.votes = {}; s.results = []; this.world = null; this.settle();
    if (s.settings.track === 'vote') this.enter('vote', TIME.vote); else { s.track = s.settings.track; this.toLoad(); }
  }
  /** Before a race: whoever watched gets a place, bots make room or fill up. */
  private settle() {
    const s = this.s; for (const q of s.seats) q.waiting = false;
    if (!s.settings.fill) for (const id of [...this.guests]) this.dropSeat(id);
    while (s.seats.length > MAX_KARTS && this.dropBot()); if (s.settings.fill) while (s.seats.length < MAX_KARTS) this.addBot(true);
    this.renumber();
    const seen = new Set<number>(this.people.map((q) => q.racer));
    for (const q of s.seats) if (q.bot) { if (seen.has(q.racer)) { for (let r = 0; r < RACERS.length; r++) if (!seen.has(r)) { q.racer = r; break; } if (!this.standsIn.has(q.id)) q.name = RACERS[q.racer]!.name; } seen.add(q.racer); }
    this.pickHost();
  }
  /** Whoever came while six others were driving got number 7 or more. As soon as there is room, numbers are 1 to 6 again. */
  private renumber() {
    const s = this.s;
    for (const q of [...s.seats]) {
      if (q.id <= MAX_KARTS) continue; let id = 1; while (this.seat(id)) id++; const was = q.id; q.id = id; if (s.host === was) s.host = id;
      for (const m of [this.lastPlace, this.cupBest]) { const v = m.get(was); if (v !== undefined) { m.delete(was); m.set(id, v); } }
      for (const c of this.conns.values()) if (c.seat === was) { c.seat = id; if (c.online) this.tell(c.id, { t: 'welcome', code: s.code, me: id }); }
    }
    s.seats.sort((a, b) => a.id - b.id);
  }
  private toLoad() {
    const s = this.s; this.settle(); this.played.push(s.track); s.laps = trackDef(s.track).laps; s.seed = this.rng.int(2 ** 32); s.startAt = 0;
    // The first grid is a draw; later whoever leads starts at the back, so that races stay close.
    s.grid = this.rng.shuffle(s.seats.map((q) => q.id)); if (s.race > 1) s.grid.sort((a, b) => this.seat(a)!.points - this.seat(b)!.points);
    for (const q of s.seats) q.ready = q.bot;
    this.world = new World(trackOf(s.track), setupOf(s)); this.drivers.clear(); this.bots.clear(); this.best.clear(); this.log = []; this.inputs = s.grid.map(() => null); this.noisy.fill(0); for (const c of this.conns.values()) c.told = 0;
    this.enter('load', TIME.load);
  }
  private toRace() {
    const s = this.s; s.startAt = this.now + TIME.go * 1000; for (const q of this.people) if (!q.waiting) { const d = new Driver(this.now); d.heard = s.startAt; this.drivers.set(q.id, d); } this.enter('race', 0);
  }
  private driveOf(w: World, k: KartState, n: number): Drive {
    const q = this.seat(k.id);
    if (q && !q.bot && !k.done) {
      const own = this.direct && this.conns.get(this.direct.conn)?.seat === k.id; if (own) return this.direct!.drive();
      // Somebody whose line is gone, who still loads or who put the phone away is driven by a bot until inputs come again.
      const d = this.drivers.get(k.id); if (d && q.online && this.now - d.heard < TIME.silent * 1000) return d.take(w.tick + 1);
    }
    let b = this.bots.get(k.id); if (!b) { const skill = [0.3, 0.62, 0.92][this.s.settings.bots]!; this.bots.set(k.id, (b = new Bot(Math.min(1, skill + (this.rng.next() - 0.5) * 0.16), this.rng.int(2 ** 31)))); }
    return b.think(w, k, n);
  }
  private race() {
    const s = this.s, w = this.world!, due = Math.floor((this.now - s.startAt) / MS); let judge = false;
    // After a long stall (a machine that slept) the clock is moved instead of racing after it.
    if (due - w.tick > HZ) { s.startAt += (due - w.tick - 2) * MS; this.dirty = true; }
    for (let i = 0; i < CATCH_UP && w.tick < due; i++) {
      for (let n = 0; n < w.karts.length; n++) this.inputs[n] = this.driveOf(w, w.karts[n]!, n);
      this.direct?.before(w); w.step(this.inputs); this.steps++; this.direct?.after(w);
      for (const e of w.events) {
        // A kart that scrapes along a wall would send this in every tick.
        if (e.k === 'wall' || e.k === 'bump') { const i = (e.pid & 31) + (e.k === 'bump' ? 32 : 0); if (w.tick - this.noisy[i]! < 6) continue; this.noisy[i] = w.tick; }
        if (e.k === 'lap') { this.best.set(e.pid, Math.min(this.best.get(e.pid) ?? Infinity, e.time)); this.cupBest.set(e.pid, Math.min(this.cupBest.get(e.pid) ?? Infinity, e.time)); } else if (e.k === 'finish') judge = true;
        this.log.push({ tick: w.tick, e });
      }
      if (w.tick % 30 === 0) judge = true;
    }
    if (judge) this.judge(w);
    this.snaps(w);
    if (s.ends && this.now >= s.ends) this.toScore();
  }
  /** Everybody who drives themselves has finished. */
  private home() { const w = this.world; return !!w && w.karts.every((k) => { const q = this.seat(k.id); return k.done || !q || q.bot || !q.online; }); }
  private judge(w: World) {
    let first = false, open = false, bots = true;
    for (const k of w.karts) { const q = this.seat(k.id), person = !!q && !q.bot && q.online; if (person && k.done) first = true; if (person && !k.done) open = true; if (!person && !k.done) bots = false; }
    if (w.over || (first && !open)) this.hurry(TIME.seen); else if (first) this.hurry(TIME.after); else if (bots && w.karts.some((k) => k.done)) this.hurry(TIME.alone);
    if (w.tick > TIME.most * HZ) this.hurry(0.1);
  }
  private snaps(w: World) {
    let world: Uint8Array | null = null, last: Uint8Array<ArrayBuffer> | null = null, from = -1;
    for (const c of this.conns.values()) {
      if (!c.online || c.id === this.direct?.conn) continue; const d = this.drivers.get(c.seat), k = d && w.byId(c.seat), gap = w.tick - c.told;
      if (gap < (k && !k.done ? SNAP : SNAP_WATCH)) continue;
      world ??= w.save(); if (!last || from !== c.told) { from = c.told; last = packSnap(w.tick, this.log.filter((q) => q.tick > from), world); }
      let b = last; if (d) { b = last.slice(); address(b, d.newest, d.early); d.early = null; }
      if (this.send(c.id, b) !== false) c.told = w.tick;
    }
    if (world && this.log.length && this.log[0]!.tick < w.tick - 300) this.log = this.log.filter((q) => q.tick > w.tick - 240);
  }
  private toScore() {
    const s = this.s, w = this.world!, L = w.track.length; let last = 0;
    s.results = [...w.karts].sort((a, b) => a.place - b.place).map((k, i): Finish => {
      const q = this.seat(k.id), person = !!q && !q.bot && q.online, points = POINTS[i] ?? 0;
      // A bot that is still on its way gets the time it would have needed.
      const way = Math.max(1, w.distance(k) + 5), pace = Math.max(6, way / Math.max(1, w.tick - GO_TICK) * HZ), time = k.done ? k.done - GO_TICK : person ? 0 : Math.max(last + 7, Math.round(w.tick - GO_TICK + ((s.laps * L - way) / pace) * HZ));
      if (time) last = time; if (q) { q.points += points; this.lastPlace.set(q.id, i + 1); } return { id: k.id, place: i + 1, time, best: this.best.get(k.id) ?? 0, points };
    });
    this.enter('score', TIME.score);
  }
  private toResults() {
    const s = this.s, order = [...s.seats].filter((q) => !q.waiting).sort((a, b) => b.points - a.points || (this.lastPlace.get(a.id) ?? 9) - (this.lastPlace.get(b.id) ?? 9));
    s.results = order.map((q, i) => ({ id: q.id, place: i + 1, time: 0, best: this.cupBest.get(q.id) ?? 0, points: q.points })); if (order[0]) order[0].wins++;
    this.world = null; this.enter('results', TIME.results);
  }
  private toLobby() {
    const s = this.s; this.world = null; for (const id of [...this.guests]) this.dropSeat(id); this.renumber(); for (const q of s.seats) { q.ready = q.bot; q.waiting = false; q.points = 0; } s.results = []; s.votes = {}; s.race = 0; s.grid = []; this.enter('lobby', 0);
  }

  /** Call often, about 60 times a second. */
  tick(now: number) {
    this.now = now; const s = this.s;
    for (const c of this.conns.values()) if (!c.online && now - c.goneAt > TIME.keep * 1000) this.leave(c.id);
    if (s.phase === 'race') this.race();
    else if (s.phase === 'load') { if (now >= s.ends || this.people.every((q) => q.ready || q.waiting || !q.online)) this.toRace(); }
    else if (s.ends && now >= s.ends) {
      if (s.phase === 'vote') { s.track = this.choice(); this.toLoad(); } else if (s.phase === 'score') { if (s.race >= s.settings.races) this.toResults(); else this.next(); } else if (s.phase === 'results') this.toLobby();
    }
    if (this.dirty) { this.dirty = false; this.all({ t: 'state', s, now }); }
  }
  /** Most votes win; a tie, or no vote at all, is a draw. */
  private choice() {
    const n = new Map<string, number>(); for (const t of Object.values(this.s.votes)) n.set(t, (n.get(t) ?? 0) + 1); const top = Math.max(0, ...n.values());
    if (top) return this.rng.pick([...n].filter(([, c]) => c === top).map(([t]) => t)); const fresh = TRACKS.filter((t) => !this.played.includes(t.id)); return this.rng.pick(fresh.length ? fresh : TRACKS).id;
  }
}
