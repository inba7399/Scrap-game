/** One match, from the lobby to the winner. It does not know about sockets: the Node server, the
 *  browser (solo and couch play without internet) and the tests all drive it the same way. */
import { MAX_PLAYERS, MS_PER_TICK, PHASE_TIME, TPS } from './const.ts';
import { isBomb, PART_IDS, PARTS, type PartId } from './catalog.ts';
import { CHARACTERS } from './characters.ts';
import { blasted, canPlace, cellsOf, center, type Placed } from './geom.ts';
import { LEVELS, levelById } from './levels.ts';
import { TARGET, packSnap, readInput, type Award, type ClientMsg, type InputFrame, type Phase, type RoomState, type Seat, type ServerMsg } from './protocol.ts';
import { Rng } from './rng.ts';
import { ST, World, type Runner, type SimEvent } from './sim.ts';
import { Planner, botPlace, goalField } from './bot.ts';

export interface Conn { id: number; token: string; mine: number[]; online: boolean; goneAt: number }
interface Racer { r: Runner; queue: Map<number, InputFrame>; last: InputFrame; near: number }
interface Brain { world: World; field: (x: number, y: number) => number; plan: Planner | null; path: InputFrame[]; from: number; fails: number; slipAt: number; wait: number }
type Send = (conn: number, data: string | Uint8Array<ArrayBuffer>) => void;

const IDLE: InputFrame = { mx: 0, my: 0, btn: 0 };
const BOT_NAMES = ['Bolt', 'Sprocket', 'Gasket', 'Rivet', 'Cog', 'Clank', 'Fuse', 'Washer'];
const MAX_LAG = TPS * 2, SNAP_EVERY = 3, MAX_PARTS = 90;
export const cleanName = (s: unknown) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 14) || 'Player';

export class Room {
  readonly s: RoomState;
  readonly conns = new Map<number, Conn>();
  world: World | null = null;
  private racers = new Map<number, Racer>();
  private brains = new Map<number, Brain>();
  private rng: Rng; private nextSeat = 1; private nextPart = 1; private now = 0;
  private lastSnap = -99; private overAt = 0; private traps = new Map<number, number>(); private botAt = new Map<number, number>();
  /** Nobody reached the goal in the last race. */ private stuck = false;
  private dirty = false; private out: SimEvent[] = []; private catchUp = new Set<number>();
  /** Milliseconds of thinking for all bots together in one server step. */
  botBudget = 5;

  constructor(code: string, private send: Send, seed = (Math.random() * 2 ** 32) >>> 0) {
    this.rng = new Rng(seed);
    this.s = {
      code, phase: 'lobby', round: 0, host: 0, settings: { length: 'normal', gadgets: true, level: 'vote' }, seats: [], ends: 0, level: LEVELS[0]!.id, votes: {},
      draft: [], opens: {}, hands: {}, placed: [], runAt: 0, endTick: 0, awards: [], removed: [], winner: 0,
    };
  }

  /* ---------- people ---------- */
  get humans() { return [...this.conns.values()].filter((c) => c.online).length; }
  private seat(id: number) { return this.s.seats.find((q) => q.id === id); }
  private get active() { return this.s.seats.filter((q) => !q.waiting); }
  private tell(conn: number, m: ServerMsg) { this.send(conn, JSON.stringify(m)); }
  private all(m: ServerMsg, except = 0) { const d = JSON.stringify(m); for (const c of this.conns.values()) if (c.online && c.id !== except) this.send(c.id, d); }

  join(conn: number, token: string, name: string, ch: number, now: number): boolean {
    this.now = now;
    const old = [...this.conns.values()].find((c) => c.token === token);
    if (old) {
      this.conns.delete(old.id);
      this.conns.set(conn, { ...old, id: conn, online: true });
      for (const id of old.mine) { const q = this.seat(id); if (q) q.online = true; }
    } else {
      if (this.s.seats.length >= MAX_PLAYERS && !this.dropBot()) return false;
      const c: Conn = { id: conn, token, mine: [], online: true, goneAt: 0 };
      this.conns.set(conn, c);
      this.addSeat(c, name, ch);
    }
    this.pickHost();
    this.tell(conn, { t: 'welcome', code: this.s.code, mine: this.conns.get(conn)!.mine });
    this.catchUp.add(conn);
    this.dirty = true;
    return true;
  }
  private addSeat(c: Conn | null, name: string, ch: number) {
    const taken = new Set(this.s.seats.map((q) => q.ch));
    let pick = Number.isInteger(ch) && ch >= 0 && ch < CHARACTERS.length ? ch : 0;
    for (let i = 0; taken.has(pick) && i < CHARACTERS.length; i++) pick = (pick + 1) % CHARACTERS.length;
    let id = 1; while (this.seat(id)) id++;
    this.nextSeat = Math.max(this.nextSeat, id + 1);
    this.s.seats.push({ id, name: cleanName(name), ch: pick, bot: !c, online: true, ready: !c, waiting: this.s.phase !== 'lobby', score: 0, wins: 0 });
    this.s.seats.sort((a, b) => a.id - b.id);
    c?.mine.push(id);
  }
  private dropSeat(id: number) {
    const r = this.racers.get(id);
    if (r && this.world && r.r.st !== ST.DONE) this.world.stop(r.r, 'quit', this.out);
    this.s.seats = this.s.seats.filter((q) => q.id !== id);
    this.racers.delete(id); this.brains.delete(id); delete this.s.hands[id]; delete this.s.votes[id];
    for (const c of this.conns.values()) c.mine = c.mine.filter((m) => m !== id);
    this.pickHost(); this.dirty = true;
  }
  private dropBot() { if (this.s.phase !== 'lobby') return false; const b = [...this.s.seats].reverse().find((q) => q.bot); if (b) this.dropSeat(b.id); return !!b; }
  private pickHost() {
    const h = this.seat(this.s.host);
    if (h && h.online && !h.bot) return;
    this.s.host = this.s.seats.find((q) => !q.bot && q.online)?.id ?? 0;
  }
  /** The connection broke. The seat is kept for a while so a phone can come back. */
  drop(conn: number, now: number) {
    const c = this.conns.get(conn);
    if (!c) return;
    c.online = false; c.goneAt = now;
    for (const id of c.mine) { const q = this.seat(id); if (q) q.online = false; }
    this.pickHost(); this.dirty = true;
  }
  leave(conn: number) {
    const c = this.conns.get(conn);
    if (!c) return;
    for (const id of [...c.mine]) this.dropSeat(id);
    this.conns.delete(conn);
  }

  /* ---------- messages ---------- */
  binary(conn: number, b: Uint8Array) {
    const m = readInput(b), c = this.conns.get(conn);
    if (!m || !c?.mine.includes(m.pid) || this.s.phase !== 'run') return;
    const q = this.racers.get(m.pid);
    if (!q) return;
    m.frames.forEach((f, i) => { const t = m.tick + i; if (t >= q.r.tick && t < q.r.tick + MAX_LAG * 2) q.queue.set(t, f); });
  }
  message(conn: number, m: ClientMsg, now: number) {
    this.now = now;
    const c = this.conns.get(conn), s = this.s;
    if (!c) return;
    const own = 'id' in m ? (c.mine.includes(m.id) ? this.seat(m.id) : undefined) : undefined;
    if ('id' in m && !own) return;
    const host = c.mine.includes(s.host);
    switch (m.t) {
      case 'ping': this.tell(conn, { t: 'pong', c: m.c, s: now }); return;
      case 'leave': this.leave(conn); return;
      case 'seat':
        if (s.phase !== 'lobby') return;
        if (s.seats.length >= MAX_PLAYERS && !this.dropBot()) return;
        this.addSeat(c, m.name, m.ch); this.tell(conn, { t: 'mine', mine: c.mine }); break;
      case 'unseat': if (c.mine.length > 1) { this.dropSeat(m.id); this.tell(conn, { t: 'mine', mine: c.mine }); } break;
      case 'who':
        if (m.name !== undefined) own!.name = cleanName(m.name);
        if (m.ch !== undefined && s.phase === 'lobby' && CHARACTERS[m.ch] && !s.seats.some((q) => q !== own && q.ch === m.ch)) own!.ch = m.ch;
        break;
      case 'ready': if (s.phase === 'lobby') own!.ready = !!m.on; break;
      case 'set':
        if (!host || s.phase !== 'lobby' || !m.s) return;
        if (m.s.length && Object.hasOwn(TARGET, m.s.length)) s.settings.length = m.s.length;
        if (typeof m.s.gadgets === 'boolean') s.settings.gadgets = m.s.gadgets;
        if (m.s.level && (m.s.level === 'vote' || LEVELS.some((l) => l.id === m.s.level))) s.settings.level = m.s.level;
        break;
      case 'bot':
        if (!host || s.phase !== 'lobby') return;
        if (m.add) { if (s.seats.length < MAX_PLAYERS) { const used = new Set(s.seats.map((q) => q.name)); this.addSeat(null, this.rng.pick(BOT_NAMES.filter((n) => !used.has(n))), this.rng.int(CHARACTERS.length)); } } else this.dropBot();
        break;
      case 'start':
        if (!host || s.phase !== 'lobby') return;
        if (s.seats.some((q) => !q.ready && q.online && q.id !== s.host && !c.mine.includes(q.id))) { this.tell(conn, { t: 'no', id: s.host, why: 'Someone is not ready yet.' }); return; }
        this.begin(); break;
      case 'next':
        if (!host) return;
        if (s.phase === 'results') this.toLobby(); else if (s.phase === 'score') s.ends = Math.min(s.ends, now + 200); else return;
        break;
      case 'vote': if (s.phase !== 'vote' || !LEVELS.some((l) => l.id === m.level)) return; s.votes[m.id] = m.level; this.hurry(this.active.every((q) => s.votes[q.id] || (!q.online && !q.bot)), 1200); break;
      case 'draft': this.pick(m.id, m.slot, conn); break;
      case 'cursor': if (s.phase === 'build' && [m.gx, m.gy, m.o].every(Number.isInteger)) this.all({ t: 'cursor', id: m.id, gx: m.gx, gy: m.gy, o: m.o & 3 }, conn); return;
      case 'place': if (!this.place(m.id, m.gx, m.gy, m.o)) this.tell(conn, { t: 'no', id: m.id, why: 'It does not fit there.' }); break;
      case 'emote': if (Number.isInteger(m.n)) this.all({ t: 'emote', id: m.id, n: m.n & 7 }); return;
      case 'giveup': { const q = this.racers.get(m.id); if (q && this.world && s.phase === 'run') this.world.stop(q.r, 'quit', this.out); return; }
      default: return;
    }
    this.dirty = true;
  }
  private hurry(yes: boolean, ms: number) { if (yes) this.s.ends = Math.min(this.s.ends || Infinity, this.now + ms); }

  /* ---------- the match ---------- */
  private enter(p: Phase, seconds: number) { this.s.phase = p; this.s.ends = seconds ? this.now + seconds * 1000 : 0; this.dirty = true; this.botAt.clear(); }
  private begin() {
    const s = this.s;
    s.round = 0; s.placed = []; s.winner = 0; s.votes = {}; s.awards = []; this.nextPart = 1; this.stuck = false;
    for (const q of s.seats) { q.score = 0; q.waiting = false; }
    if (s.settings.level === 'vote') this.enter('vote', PHASE_TIME.vote); else { s.level = s.settings.level; this.toDraft(); }
  }
  private toLobby() { for (const q of this.s.seats) { q.ready = q.bot; q.waiting = false; } this.s.placed = []; this.world = null; this.racers.clear(); this.enter('lobby', 0); }
  private toDraft() {
    const s = this.s;
    s.round++; s.awards = []; s.removed = []; s.hands = {};
    for (const q of s.seats) q.waiting = false;
    // Bombs only turn up when there is something to blow up, and surely after a race that nobody finished.
    const n = s.seats.length, size = Math.max(4, n + 2), pool: PartId[] = [], bombs = s.round > 1 && s.placed.length > 2;
    const draw = (ok: (id: PartId) => boolean) => {
      const ids = PART_IDS.filter((id) => ok(id) && (bombs || !isBomb(id)) && pool.filter((q) => q === id).length < (n > 3 ? 2 : 1) && !(id === 'coin' && s.placed.filter((q) => q.type === 'coin').length > 2));
      let k = this.rng.next() * ids.reduce((a, id) => a + PARTS[id].weight, 0);
      for (const id of ids) if ((k -= PARTS[id].weight) <= 0) return id;
      return ids[0] ?? 'plank';
    };
    // Early rounds need places to stand on; later rounds are about trouble.
    const share = s.round === 1 ? 0.7 : s.round === 2 ? 0.5 : 0.3;
    for (let i = 0; i < size; i++) pool.push(i < Math.round(size * share) ? draw((id) => PARTS[id].group === 'platform') : draw((id) => PARTS[id].group !== 'platform' || s.round > 2));
    if (bombs && this.stuck && !pool.some(isBomb)) pool[size - 1] = this.rng.next() < 0.4 ? 'bigbomb' : 'bomb';
    s.draft = this.rng.shuffle(pool).map((type) => ({ type, by: 0 }));
    // Whoever is behind picks first.
    const ranks = [...new Set(s.seats.map((q) => q.score))].sort((a, b) => a - b);
    s.opens = Object.fromEntries(s.seats.map((q) => [q.id, this.now + 900 + ranks.indexOf(q.score) * 900]));
    this.enter('draft', PHASE_TIME.draft);
  }
  private pick(id: number, slot: number, conn = 0) {
    const s = this.s, d = s.draft[slot];
    if (s.phase !== 'draft' || !d || s.hands[id] || !this.seat(id)) return;
    if (d.by || this.now < s.opens[id]! - 60) { if (conn) this.tell(conn, { t: 'no', id, why: d.by ? 'Someone was faster.' : 'Wait for your turn.' }); return; }
    d.by = id; s.hands[id] = { type: d.type, left: PARTS[d.type].count ?? 1 };
    this.dirty = true;
    this.hurry(this.active.every((q) => s.hands[q.id] || (!q.online && !q.bot)), 900);
  }
  private place(id: number, gx: number, gy: number, o: number): boolean {
    const s = this.s, h = s.hands[id];
    if (s.phase !== 'build' || !h || h.left < 1 || ![gx, gy, o].every(Number.isInteger)) return false;
    const p: Placed = { id: this.nextPart, type: h.type, gx, gy, o: ((o % 4) + 4) % PARTS[h.type].orients.length, owner: id };
    if (!canPlace(levelById(s.level), s.placed, p)) return false;
    h.left--;
    if (isBomb(p.type)) {
      const gone = new Set(blasted(s.placed, p).map((q) => q.id)), c = center(p);
      s.placed = s.placed.filter((q) => !gone.has(q.id));
      this.all({ t: 'boom', id, type: p.type, x: c.x, y: c.y, gone: [...gone] });
    } else {
      this.nextPart++;
      if (p.type === 'dish') { const mate = s.placed.find((q) => q.type === 'dish' && q.owner === id && !q.link); if (mate) { mate.link = p.id; p.link = mate.id; } }
      s.placed.push(p);
    }
    this.dirty = true;
    this.hurry(this.active.every((q) => !s.hands[q.id]?.left || (!q.online && !q.bot)), 700);
    return true;
  }
  private toReady() {
    const s = this.s, level = levelById(s.level);
    s.placed = s.placed.filter((p) => p.type !== 'dish' || p.link);
    // Open the crates
    for (const p of s.placed.filter((q) => q.type === 'mystery')) {
      const rest = s.placed.filter((q) => q !== p), opts: Placed[] = [];
      for (const type of PART_IDS) {
        if (type === 'mystery' || type === 'dish' || isBomb(type)) continue;
        PARTS[type].orients.forEach((_, o) => { for (let dx = 0; dx > -2; dx--) { const q = { ...p, type, o, gx: p.gx + dx }, c = cellsOf(q); if (c.x1 > p.gx && canPlace(level, rest, q)) opts.push(q); } });
      }
      const type = this.rng.pick(opts)?.type;
      if (type) Object.assign(p, this.rng.pick(opts.filter((q) => q.type === type)));
    }
    s.hands = {};
    this.world = new World(level, s.placed, s.settings.gadgets);
    this.racers.clear(); this.brains.clear(); this.traps.clear(); this.lastSnap = -99; this.overAt = 0;
    s.seats.forEach((q, i) => {
      if (q.waiting) return;
      const r = this.world!.spawn(q.id, q.ch, i, s.seats.length);
      this.racers.set(q.id, { r, queue: new Map(), last: IDLE, near: 1e9 });
      if (q.bot) {
        const world = new World(level, s.placed, s.settings.gadgets), field = goalField(level, s.placed);
        this.brains.set(q.id, { world, field, plan: new Planner(world, field, r), path: [], from: 0, fails: 0, slipAt: this.rng.next() < 0.35 ? 60 + this.rng.int(300) : -1, wait: this.rng.int(50) });
      }
    });
    s.runAt = this.now + PHASE_TIME.ready * 1000; s.endTick = PHASE_TIME.run * TPS;
    this.enter('ready', PHASE_TIME.ready);
  }

  private stepRun() {
    const s = this.s, w = this.world!, tick = Math.floor((this.now - s.runAt) / MS_PER_TICK);
    for (const [id, q] of this.racers) {
      const seat = this.seat(id), brain = this.brains.get(id), end = Math.min(tick, s.endTick);
      while (q.r.tick < end) {
        let f = brain ? this.botInput(brain, q.r) : q.queue.get(q.r.tick);
        if (!f) { if (brain || q.r.tick < tick - MAX_LAG || (!seat?.online && q.r.tick < tick - 6)) f = brain || !seat?.online ? IDLE : q.last; else break; }
        q.queue.delete(q.r.tick); q.last = f;
        w.step(q.r, f.mx / 127, f.my / 127, f.btn, this.out);
        if (q.r.st === ST.RUN) q.near = Math.min(q.near, Math.hypot(q.r.x - levelById(s.level).goal.x, q.r.y - levelById(s.level).goal.y));
      }
      if (q.r.tick >= s.endTick || (tick > s.endTick + MAX_LAG)) w.stop(q.r, 'time', this.out);
    }
    if (this.out.length) this.report();
    if (tick - this.lastSnap >= SNAP_EVERY) { this.lastSnap = tick; this.snap(tick); }
    const open = [...this.racers.values()].some((q) => q.r.st === ST.RUN || (q.r.st === ST.DEAD && q.r.back));
    if (!open && !this.overAt) { this.overAt = this.now + 1300; this.snap(tick); }
    if (this.overAt && this.now >= this.overAt) this.toScore();
  }
  private snap(tick: number) {
    const all = [...this.racers.values()].map((q) => q.r), coins = new Set(this.world!.coins.values());
    for (const c of this.conns.values()) if (c.online) this.send(c.id, packSnap(tick, all, coins, c.mine.map((id) => this.racers.get(id)?.r).filter((r) => !!r)));
  }
  private report() {
    for (const e of this.out) {
      if (e.k === 'die' && e.by > 0 && e.by !== e.pid) this.traps.set(e.by, (this.traps.get(e.by) ?? 0) + 1);
      if (e.k === 'done') { const t = e.tick + 30 * TPS; if (t < this.s.endTick) { this.s.endTick = t; this.dirty = true; } }
    }
    this.all({ t: 'ev', e: this.out }); this.out = [];
  }
  private toScore() {
    const s = this.s, w = this.world!, q = [...this.racers.values()], home = q.filter((r) => r.r.st === ST.DONE), a: Award[] = [];
    this.stuck = !home.length;
    if (!home.length) {
      // Nobody made it: the one who came closest gets a pat on the back.
      const best = q.reduce<Racer | null>((b, r) => (!b || r.near < b.near ? r : b), null);
      if (best && q.length > 1) a.push({ pid: best.r.id, kind: 'brave', bolts: 1 });
    } else {
      const easy = home.length === q.length && q.length > 1, first = Math.min(...home.map((r) => r.r.endT));
      for (const r of home) {
        a.push({ pid: r.r.id, kind: easy ? 'easy' : 'goal', bolts: easy ? 1 : 3 });
        if (!easy && q.length > 1 && r.r.endT === first) a.push({ pid: r.r.id, kind: 'first', bolts: 1 });
        const n = [...w.coins.values()].filter((id) => id === r.r.id).length;
        if (n) a.push({ pid: r.r.id, kind: 'coin', bolts: n * 2 });
      }
      for (const [pid, n] of this.traps) if (this.seat(pid)) a.push({ pid, kind: 'trap', bolts: Math.min(3, n) });
    }
    for (const x of a) this.seat(x.pid)!.score += x.bolts;
    s.awards = a;
    const banked = new Set([...w.coins].filter(([, id]) => this.racers.get(id)?.r.st === ST.DONE).map(([c]) => c));
    s.removed = s.placed.filter((p) => banked.has(p.id) || !w.byId.has(p.id) || w.broken(p.id)).map((p) => p.id);
    this.enter('score', PHASE_TIME.score + (a.length ? 1 : 0));
  }
  private afterScore() {
    const s = this.s, gone = new Set(s.removed);
    s.placed = s.placed.filter((p) => !gone.has(p.id));
    if (s.placed.length > MAX_PARTS) s.placed.splice(0, s.placed.length - MAX_PARTS);
    for (const p of s.placed) if (p.link && !s.placed.some((q) => q.id === p.link)) p.link = undefined;
    s.placed = s.placed.filter((p) => p.type !== 'dish' || p.link);
    this.world = null; this.racers.clear(); this.brains.clear();
    const top = Math.max(0, ...s.seats.map((q) => q.score)), best = s.seats.filter((q) => q.score === top);
    if ((top >= TARGET[s.settings.length] || s.round >= 24) && best.length === 1) { s.winner = best[0]!.id; best[0]!.wins++; this.enter('results', PHASE_TIME.results); } else this.toDraft();
  }

  /* ---------- bots ---------- */
  private botInput(b: Brain, r: Runner): InputFrame {
    if (r.st !== ST.RUN) return IDLE;
    if (b.plan) return IDLE;
    if (r.tick < b.from) return IDLE;
    let i = r.tick - b.from;
    if (b.slipAt >= 0 && i > b.slipAt) i = Math.max(0, i - 5); // a clumsy moment
    const f = b.path[i];
    if (f) return f;
    if (++b.fails > 3) { this.world!.stop(r, 'quit', this.out); return IDLE; }
    b.slipAt = -1; b.world.reset(); b.plan = new Planner(b.world, b.field, { ...r }, 14000); b.from = r.tick;
    return IDLE;
  }
  private think() {
    const busy = [...this.brains].filter(([, b]) => b.plan);
    for (const [id, b] of busy) {
      b.plan!.think(this.botBudget / busy.length);
      if (!b.plan!.done) continue;
      const r = this.racers.get(id)!.r;
      // The plan began at an earlier tick. If the clock has moved on, plan again from now, a little ahead.
      if (this.s.phase === 'run' && r.tick > b.from + 1 && r.st === ST.RUN) {
        const lead = { ...r }; b.world.reset(); const again = new Planner(b.world, b.field, lead, 7000); again.think(12); b.path = again.path(); b.from = r.tick;
      } else { b.path = b.plan!.path(); b.from = 0; }
      b.plan = null;
    }
  }
  private botMoves() {
    const s = this.s;
    for (const q of s.seats) {
      if (!q.bot || q.waiting) continue;
      let at = this.botAt.get(q.id);
      if (!at) { at = this.now + (s.phase === 'draft' ? Math.max(0, s.opens[q.id]! - this.now) + 700 + this.rng.int(3500) : 1200 + this.rng.int(s.phase === 'build' ? 6000 : 3000)); this.botAt.set(q.id, at); }
      if (this.now < at) continue;
      this.botAt.set(q.id, this.now + 900);
      if (s.phase === 'vote' && !s.votes[q.id]) { s.votes[q.id] = this.rng.pick(LEVELS).id; this.dirty = true; this.hurry(this.active.every((k) => s.votes[k.id] || (!k.online && !k.bot)), 1200); }
      if (s.phase === 'draft' && !s.hands[q.id]) this.pick(q.id, this.rng.pick(s.draft.map((d, i) => (d.by ? -1 : i)).filter((i) => i >= 0)));
      if (s.phase === 'build' && s.hands[q.id]?.left) { const p = botPlace(levelById(s.level), s.placed, s.hands[q.id]!.type, this.rng); if (p) this.place(q.id, p.gx, p.gy, p.o); }
    }
  }

  /** Call often, about 60 times a second. */
  tick(now: number) {
    this.now = now;
    const s = this.s;
    for (const c of [...this.conns.values()]) if (!c.online && now - c.goneAt > (s.phase === 'lobby' ? 30_000 : 90_000)) this.leave(c.id);
    if (s.phase === 'vote' || s.phase === 'draft' || s.phase === 'build') this.botMoves();
    if (this.brains.size) this.think();
    if (s.phase === 'run') this.stepRun();
    else if (s.ends && now >= s.ends) {
      if (s.phase === 'vote') {
        const v = Object.values(s.votes);
        s.level = v.length ? this.rng.pick(v) : this.rng.pick(LEVELS).id; this.toDraft();
      } else if (s.phase === 'draft') {
        for (const q of this.active) if (!s.hands[q.id]) { const free = s.draft.map((d, i) => (d.by ? -1 : i)).filter((i) => i >= 0); s.opens[q.id] = 0; this.pick(q.id, this.rng.pick(free)); }
        this.enter('build', PHASE_TIME.build);
      } else if (s.phase === 'build') this.toReady();
      else if (s.phase === 'ready') { this.enter('run', 0); } else if (s.phase === 'score') this.afterScore();
      else if (s.phase === 'results') this.toLobby();
    }
    if (this.out.length && s.phase === 'run') this.report();
    if (this.dirty) { this.dirty = false; this.all({ t: 'state', s, now }); }
    // Someone who came back in the middle of a race needs to know which traps have gone off.
    for (const id of this.catchUp) if (this.world && this.conns.get(id)?.online) this.tell(id, { t: 'ev', e: [...this.world.live.filter((l) => l.trig >= 0).map((l) => ({ k: 'trig' as const, part: l.id, tick: l.trig, pid: 0 })), ...[...this.world.coins].map(([part, pid]) => ({ k: 'coin' as const, part, pid }))] });
    this.catchUp.clear();
  }
}
