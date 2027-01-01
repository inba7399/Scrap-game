/** Our side of a race. Runs the World a little ahead of the server, so that our kart answers at once and our inputs arrive just in time.
 *  Each snapshot is compared with what we had at that tick. If it fits, nothing happens. If not, a second World starts from the snapshot,
 *  catches up over the next pictures and then takes over; the difference fades out where nobody looks for it.
 *  Playing alone there is no guessing: the room's own World is drawn. */
import { Bot } from '../../../../shared/kart/bot.ts';
import { type KartClientMsg, type KartRoom as State, type KartServerMsg, MS, packInput, readSnap, setupOf, type Snap, type Told } from '../../../../shared/kart/protocol.ts';
import { trackOf } from '../../../../shared/kart/tracks/index.ts';
import { type Drive, HZ, KEY, type KartEvent, type KartState, type Thing } from '../../../../shared/kart/types.ts';
import { World } from '../../../../shared/kart/world.ts';
import type { Shot } from '../view/api.ts';
import type { Link } from './link.ts';

export interface Handlers {
  /** The room changed (also once per phase change). */ state?(s: State, old: State | null): void;
  /** Something happened in the race, told once. mine: our kart is in it. */ event?(e: KartEvent, mine: boolean): void;
  status?(s: 'open' | 'lost' | 'closed'): void; /** The room refused something small. */ no?(why: string): void; /** The line is over for good. */ error?(code: string, msg: string): void;
  emote?(id: number, n: number): void; /** Our seat number. */ me?(id: number): void;
}
/** light: a phone. clock, cost (ms for one tick, else measured): for tests, which must not depend on how busy the computer is. */
export interface Options { light?: boolean; clock?: () => number; cost?: number }

const RING = 256, MASK = RING - 1, HIST = 128, SAMPLES = 64;
/** What is blended between two ticks. */ const POSE = ['x', 'y', 'z', 'yaw', 'nx', 'ny', 'nz', 'slide', 'steer', 'speed'] as const, P = POSE.length;
const TURN = 2 * Math.PI, turn = (a: number) => a - Math.round(a / TURN) * TURN, clamp = (n: number, a: number, b: number) => (n < a ? a : n > b ? b : n);
/** Farther than this a kart is simply put where it belongs: ours, others. */ const CUT = 7, CUT_OTHERS = 10;
/** Differences too small to do anything about: our own kart, and the others while ours is right. */
const SAME = { at: 0.03, yaw: 0.015, speed: 0.2 }, NEAR = { at: 0.3, yaw: 0.1, speed: 1.5 };

/** A World with the poses of the tick before. */
class Sim {
  readonly prev: Float64Array; constructor(readonly w: World) { this.prev = new Float64Array(w.karts.length * P); this.keep(); }
  keep() { const { karts } = this.w, a = this.prev; for (let n = 0; n < karts.length; n++) { const k = karts[n]!; for (let f = 0; f < P; f++) a[n * P + f] = k[POSE[f]!]; } }
  /** One value between the last two ticks. */
  at(n: number, f: number, a: number) { const v = this.w.karts[n]![POSE[f]!], u = this.prev[n * P + f]!, d = f === 3 ? turn(v - u) : v - u; return f < 3 && Math.abs(d) > 3 ? v : v - d * (1 - a); }
}

export class Session {
  s: State | null = null; me = 0; code = ''; rtt = 0; /** Seat a watcher follows, 0: the leader. */ follow = 0;
  /** For tests and for looking under the bonnet. own: distance our kart was put right, the worst and all together. */
  readonly stats = { ticks: 0, steps: 0, snaps: 0, fits: 0, replays: 0, jumps: 0, own: 0, ownSum: 0, others: 0, othersSum: 0, down: 0, up: 0, late: 0 };
  private sim: Sim | null = null; private spare: Sim | null = null; private key = ''; private mine = -1; private loadedKey = '';
  private readonly time: () => number; private readonly light: boolean; private last = 0;
  private offset = 0; private synced = false; private best = Infinity; private pingAt = 0; private quick = 0;
  /** The moment of our World in ticks with a fraction; how far it runs ahead of the server. */ private clock = 0; private running = false; lead = 5; private goal = 5; private ahead = 0; private news = true;
  private readonly slack = new Float32Array(SAMPLES); private readonly sorted = new Float32Array(SAMPLES); private slacks = 0;
  private readonly steer = new Int8Array(RING); private readonly btn = new Uint8Array(RING); private from = 0; private sent = 0; private held = 0; private back = false; private readonly own: Drive = { steer: 0, btn: 0 }; private inputs: (Drive | null)[] = [];
  private queue: Snap[] = []; private told: Told[] = []; private busy = false; private away = false; private minor = 0; private cost = 0.05; private fixed = false; private snapAt = 0;
  private hTick = new Uint32Array(HIST); private hKart = new Float32Array(0); private hWhat = new Int32Array(0); private hWorld = new Float64Array(HIST * 2);
  private off = new Float64Array(0); private readonly thingOff = new Map<number, [number, number, number]>(); private a = 1; private fading = false;
  private shown: { key: string; tick: number; met: boolean; x: number; z: number }[] = []; private bots: Bot[] = [];
  private readonly shot: Shot = { tick: 0, dt: 0, karts: [], things: [], boxes: new Uint32Array(0), buttons: new Uint32Array(0), me: 0, back: false, mode: 'intro' }; private readonly pool: Thing[] = [];

  constructor(readonly link: Link, private readonly on: Handlers = {}, o: Options = {}) {
    this.time = o.clock ?? (() => performance.now()); this.light = !!o.light; if (o.cost) { this.cost = o.cost; this.fixed = true; }
    link.start({ msg: (m) => this.message(m), bin: (b) => this.bin(b), status: (s) => { if (s === 'open') { this.best = Infinity; this.synced = false; this.pingAt = 0; this.quick = 6; } this.on.status?.(s); } });
  }
  /** The clock of the server, in ms. */
  now() { return this.link.now?.() ?? this.time() + this.offset; }
  /** Seconds left in this phase, 0 without a limit. */
  get left() { return this.s?.ends ? Math.max(0, (this.s.ends - this.now()) / 1000) : 0; }
  /** The world as we believe it is now, and our kart in it. Read only. */
  get world() { return this.sim?.w ?? null; } get car(): KartState | null { return this.sim && this.mine >= 0 ? this.sim.w.karts[this.mine]! : null; }
  send(m: KartClientMsg) { this.link.send(m); }
  /** Call it when the track of the current race can be drawn. */
  loaded() { this.loadedKey = this.key; this.sayLoaded(); }
  private sayLoaded() { const s = this.s; if (s?.phase === 'load' && this.key && this.loadedKey === this.key) this.send({ t: 'loaded', race: s.race }); }
  close() { this.link.close(); this.end(); this.s = null; }

  /* ---------- messages ---------- */
  private message(m: KartServerMsg) {
    switch (m.t) {
      case 'welcome': this.code = m.code; this.me = m.me; this.on.me?.(m.me); this.find(); this.sayLoaded(); break;
      case 'pong': {
        const now = this.time(), rtt = now - m.c, off = m.s + rtt / 2 - now; this.rtt = this.rtt ? this.rtt * 0.8 + rtt * 0.2 : rtt;
        // The quickest answers have waited least and are trusted most.
        if (!this.synced || rtt < this.best) { this.best = rtt; this.offset = this.synced && Math.abs(off - this.offset) < 80 ? this.offset + (off - this.offset) * 0.5 : off; this.synced = true; } else this.best += 0.8;
        break;
      }
      case 'state': { const old = this.s; if (!this.synced && !this.link.now) this.offset = m.now - this.time(); this.s = m.s; this.change(old); this.on.state?.(m.s, old); break; }
      case 'no': this.on.no?.(m.why); break;
      case 'emote': this.on.emote?.(m.id, m.n); break;
      case 'error': this.end(); this.on.error?.(m.code, m.msg);
    }
  }
  private change(old: State | null) {
    const s = this.s!, racing = s.phase === 'load' || s.phase === 'race', key = `${s.race}:${s.seed}`;
    if (racing && key !== this.key) this.begin(key); else if (!racing && s.phase !== 'score') this.end();
    if (old && old.startAt !== s.startAt && old.startAt) this.running = false; // the server moved its clock
    if (s.phase === 'load' && this.loadedKey === this.key && !s.seats.find((q) => q.id === this.me)?.ready && old?.phase !== 'load') this.sayLoaded();
  }
  private find() { this.mine = this.sim ? this.sim.w.karts.findIndex((k) => k.id === this.me) : -1; }
  private begin(key: string) {
    const s = this.s!, room = this.link.room, track = trackOf(s.track), n = s.grid.length; this.key = key;
    this.sim = new Sim(room?.world ?? new World(track, setupOf(s))); this.spare = room ? null : new Sim(new World(track, setupOf(s))); this.find();
    this.clock = 0; this.running = false; this.away = false; this.busy = false; this.minor = 0; this.from = this.sent = 0; this.held = 0; this.queue = []; this.told = []; this.shown = []; this.bots = []; this.a = 1; this.snapAt = 0; this.follow = 0;
    this.hTick.fill(0); this.hKart = new Float32Array(HIST * n * 5); this.hWhat = new Int32Array(HIST * n); this.off = new Float64Array(n * 4); this.thingOff.clear(); this.inputs = s.grid.map(() => null); this.shot.karts = this.sim.w.karts.map((k) => ({ ...k })); this.shot.things = [];
    if (room) room.direct = { conn: 1, drive: () => this.own, before: () => { this.sim!.keep(); }, after: (w) => { this.stats.ticks++; this.held = 0; for (const e of w.events) this.tell(e); } };
  }
  private end() { this.sim = this.spare = null; this.key = ''; this.mine = -1; this.queue = []; this.told = []; if (this.link.room) this.link.room.direct = null; }

  private bin(b: Uint8Array) {
    this.stats.down += b.length; if (!this.sim || !this.spare || this.s?.phase !== 'race') return; const q = readSnap(b); if (!q) return;
    this.stats.snaps++; this.snapAt = this.time(); const server = (this.now() - this.s.startAt) / MS;
    // How long the way takes, apart from how far ahead we run. Drivers learn it from the server, watchers from the snapshots themselves.
    if (this.mine < 0) this.sample(q.tick - server); else if (q.early !== null && this.running) { if (q.early < 0) this.stats.late++; this.sample(q.early - this.ahead); }
    for (const e of q.events) this.told.push(e); this.queue.push(q); if (this.queue.length > 6) this.queue.shift();
  }
  private sample(n: number) { this.slack[this.slacks++ % SAMPLES] = n; this.news = true; }
  /** Ahead by so much that nearly every input is there a tick before it is needed. Hiccups of the line are not worth it:
   *  the farther ahead we are, the more we have to guess about the others. */
  private aim(dt: number) {
    if (this.news) {
      const n = Math.min(this.slacks, SAMPLES), way = this.rtt / 2 / MS, drives = this.mine >= 0; let want = drives ? way + 3.5 : -way - 2; this.news = n < 6;
      if (n >= 6) { const s = this.sorted.fill(1e9); for (let i = 0; i < n; i++) s[i] = this.slack[i]!; s.sort(); const low = Math.max(s[Math.floor(n * 0.07)]!, s[n >> 1]! - 8); want = drives ? 1.2 - low : low - 0.5; }
      this.goal = clamp(want, drives ? 0.5 : -40, 26);
    }
    this.lead = this.running ? this.lead + (this.goal - this.lead) * Math.min(1, dt * (this.goal > this.lead ? 3 : 0.35)) : this.goal;
  }

  /* ---------- once per picture ---------- */
  /** now: performance.now() or the time requestAnimationFrame gives. Call it in the menus too: it keeps the clocks together. */
  update(now: number, drive: () => Drive): Shot | null {
    const gap = Math.max(0, now - this.last), dt = Math.min(0.25, gap / 1000), s = this.s; this.last = now;
    if (!this.link.local && now > this.pingAt) { this.pingAt = now + (this.quick-- > 0 ? 200 : s?.phase === 'race' ? 1500 : 2500); this.send({ t: 'ping', c: this.time() }); }
    const live = this.sim && this.mine >= 0 && s?.phase === 'race';
    // A quick tap between two ticks must not get lost, so buttons add up until a tick takes them.
    if (live) { const q = drive(); this.held |= q.btn; this.own.steer = clamp(Math.round(q.steer), -127, 127); this.own.btn = this.held; this.back = !!(q.btn & KEY.BACK); }
    if (this.link.pump) { this.link.pump(now); if (this.sim && this.s?.phase === 'race') this.clock = (this.link.now!() - this.s.startAt) / MS; }
    const sim = this.sim, w = sim?.w; if (!sim || !w || !this.s) return null; const phase = this.s.phase;
    if (phase === 'score') this.roll(sim, dt); else if (phase === 'race' && !this.link.local) this.race(dt, gap);
    return this.draw(this.sim!, dt, phase);
  }
  private race(dt: number, gap: number) {
    const server = (this.last + this.offset - this.s!.startAt) / MS; this.aim(dt); const goal = server + this.lead;
    this.clock += dt * HZ; const d = goal - this.clock;
    if (!this.running || Math.abs(d) > 15 || gap > 250) { this.clock = goal; this.running = true; } else this.clock += clamp(d, -1, 1) * Math.min(Math.abs(d), dt * HZ * 0.07);
    this.ahead = this.clock - server;
    let sim = this.sim!; const due = Math.floor(this.clock), most = clamp(Math.floor((this.light ? 1.2 : 4) / this.cost), 4, 30);
    // Far behind (the page was in the background): wait for the next snapshot and go on from there. Without a line, stop after two seconds.
    if (due - sim.w.tick > 45) this.away = true;
    const dead = this.snapAt && this.time() - this.snapAt > 2000 && sim.w.tick > 0;
    if (!this.away && !dead) for (let n = 0; n < most && sim.w.tick < due; n++) this.step(sim);
    this.correct(due, most); sim = this.sim!;
    if (this.mine >= 0 && sim.w.tick - this.sent >= 2) {
      const t = sim.w.tick, n = Math.min(t - this.from, t - this.sent + 4, 40);
      if (n > 0) { const b = packInput(t, n, this.steer, this.btn); this.stats.up += b.length; this.link.bin(b); } this.sent = t;
    }
    // What the others did is told when our picture has reached that moment.
    if (this.told.length) this.told = this.told.filter((q) => { if (q.tick > this.clock + 1) return true; if (q.tick > this.clock - 90) this.confirm(q); return false; });
  }
  private driven(w: World) { return this.mine >= 0 && !w.karts[this.mine]!.done; }
  private step(sim: Sim) {
    const w = sim.w, t = w.tick + 1, i = t & MASK; this.steer[i] = this.own.steer; this.btn[i] = this.own.btn; this.held = 0; this.stats.ticks++;
    this.one(sim, t); this.predicted(w, true);
  }
  /** One tick of either World, with our input of that tick and what the others did last. */
  private one(sim: Sim, t: number) {
    const w = sim.w, m = this.mine; let q: Drive | null = null; if (this.driven(w)) { q = this.tape; q.steer = this.steer[t & MASK]!; q.btn = this.btn[t & MASK]!; } if (m >= 0) this.inputs[m] = q;
    sim.keep(); w.step(this.inputs); this.stats.steps++; this.remember(w);
  }
  private readonly tape: Drive = { steer: 0, btn: 0 };

  /* ---------- comparing and correcting ---------- */
  private what(k: KartState) { return (k.item | (k.uses << 4) | (k.tier << 6) | ((k.lap & 7) << 8) | ((k.drift + 1) << 11) | ((k.buttons & 15) << 13)) ^ ((k.spin ? 1 : 0) << 18) ^ ((k.squash ? 1 : 0) << 19) ^ ((k.rescue ? 1 : 0) << 20) ^ ((k.shield ? 1 : 0) << 21) ^ ((k.gold ? 1 : 0) << 22) ^ ((k.zap ? 1 : 0) << 23) ^ ((k.boost ? 1 : 0) << 24) ^ ((k.done ? 1 : 0) << 25) ^ ((k.roll ? 1 : 0) << 26); }
  private things(w: World) { let h = w.things.length; for (const q of w.things) h = (h * 31 + q.id * 7 + q.kind + q.target * 3) % 1e9; for (let i = 0; i < w.boxes.length; i++) if (w.boxes[i]! > w.tick) h += (i + 1) * 1e3; for (let i = 0; i < w.buttons.length; i++) if (w.buttons[i]! > w.tick) h += (i + 1) * 7e5; return h; }
  private remember(w: World) {
    const h = w.tick % HIST, N = w.karts.length; this.hTick[h] = w.tick; this.hWorld[h * 2] = w.rng; this.hWorld[h * 2 + 1] = this.things(w);
    for (let n = 0; n < N; n++) { const k = w.karts[n]!, o = (h * N + n) * 5, a = this.hKart; a[o] = k.x; a[o + 1] = k.y; a[o + 2] = k.z; a[o + 3] = k.yaw; a[o + 4] = k.speed; this.hWhat[h * N + n] = this.what(k); }
  }
  /** 0: just as we thought. 1: only others are a little off. 2: go back and do it again. */
  private compare(w: World): number {
    const h = w.tick % HIST, N = w.karts.length; if (this.hTick[h] !== w.tick) return w.tick === 0 ? 0 : 2; let r = 0;
    for (let n = 0; n < N; n++) {
      const k = w.karts[n]!, o = (h * N + n) * 5, a = this.hKart, d = Math.max(Math.abs(a[o]! - k.x), Math.abs(a[o + 1]! - k.y), Math.abs(a[o + 2]! - k.z)), y = Math.abs(turn(a[o + 3]! - k.yaw)), v = Math.abs(a[o + 4]! - k.speed), same = this.hWhat[h * N + n] === this.what(k);
      if (same && d < SAME.at && y < SAME.yaw && v < SAME.speed) { if (n !== this.mine && Math.abs(k.in - this.sim!.w.karts[n]!.in) > 40) r = Math.max(r, 1); continue; }
      if (n === this.mine || !same || d > NEAR.at || y > NEAR.yaw || v > NEAR.speed) return 2; r = 1;
    }
    return this.hWorld[h * 2] !== w.rng || this.hWorld[h * 2 + 1] !== this.things(w) ? 2 : r;
  }
  /** No replay, but from now on the others steer as they really did. */
  private learn(from: World, to: World) { for (let n = 0; n < to.karts.length; n++) if (n !== this.mine || !this.driven(to)) { to.karts[n]!.in = from.karts[n]!.in; to.karts[n]!.btn = from.karts[n]!.btn; } }
  private correct(due: number, most: number) {
    const sim = this.sim!, spare = this.spare!;
    if (!this.busy && this.queue.length) {
      // The newest one that our clock has reached. Watchers run behind the server, so theirs wait here for their moment.
      let p: Snap | null = null; while (this.queue.length && (this.away || this.queue[0]!.tick <= sim.w.tick || this.queue[0]!.tick > due + 15)) p = this.queue.shift()!;
      if (p) try {
        if (p.tick > sim.w.tick) { this.jump(p, due, most); return; }
        spare.w.load(p.world); const r = this.compare(spare.w);
        if (r === 0 || (r === 1 && this.minor++ < (this.light ? 2 : 1))) { this.stats.fits++; this.learn(spare.w, sim.w); } else { this.minor = 0; this.busy = true; this.stats.replays++; }
      } catch { return; /* of another race */ }
    }
    if (!this.busy) return;
    const w = spare.w, target = sim.w.tick, t0 = performance.now(); let n = 0;
    if (w.tick === target) this.shift(sim, spare);
    while (w.tick < target && n < most) { this.one(spare, w.tick + 1); this.predicted(w, false); n++; }
    if (n > 2 && !this.fixed) this.cost += (Math.max(0.005, (performance.now() - t0) / n) - this.cost) * 0.1;
    if (w.tick >= target) this.swap(sim, spare);
  }
  /** The snapshot is as new as we are: nothing to replay, so the tick before is ours, moved along. */
  private shift(sim: Sim, spare: Sim) { const N = sim.w.karts.length; for (let n = 0; n < N; n++) for (let f = 0; f < P; f++) spare.prev[n * P + f] = spare.w.karts[n]![POSE[f]!] - (sim.w.karts[n]![POSE[f]!] - sim.prev[n * P + f]!); this.remember(spare.w); }
  private swap(old: Sim, sim: Sim) {
    const N = sim.w.karts.length, a = clamp(this.clock - sim.w.tick, 0, 1);
    for (let n = 0; n < N; n++) { const o = n * 4; let far = 0; for (let f = 0; f < 4; f++) { let d = old.at(n, f, a) - sim.at(n, f, a); if (f === 3) d = turn(d); else far += d * d; this.off[o + f]! += d; } far = Math.sqrt(far); this.count(n, far); if (far > (n === this.mine ? CUT : CUT_OTHERS)) this.off.fill(0, o, o + 4); else if (this.off[o + 3]! > 1.2 || this.off[o + 3]! < -1.2) this.off[o + 3] = 0; }
    for (const q of sim.w.things) { const p = old.w.things.find((k) => k.id === q.id && k.kind === q.kind); if (!p) continue; const x = p.x - q.x, y = p.y - q.y, z = p.z - q.z, l = Math.abs(x) + Math.abs(y) + Math.abs(z); if (l < 0.02 || l > CUT) continue; const v = this.thingOff.get(q.id); if (v) { v[0] += x; v[1] += y; v[2] += z; } else this.thingOff.set(q.id, [x, y, z]); }
    this.sim = sim; this.spare = old; this.busy = false; this.fading = true;
  }
  private count(n: number, far: number) { const s = this.stats; if (n === this.mine) { s.own = Math.max(s.own, far); s.ownSum += far; } else { s.others = Math.max(s.others, far); s.othersSum += far; } }
  /** We were away, or are far behind: go straight to the snapshot. */
  private jump(p: Snap, due: number, most: number) {
    const sim = this.sim!; sim.w.load(p.world); sim.keep(); this.remember(sim.w); this.off.fill(0); this.thingOff.clear(); this.away = false; this.busy = false; this.stats.jumps++;
    this.from = Math.max(this.from, sim.w.tick); this.sent = Math.max(this.sent, sim.w.tick); for (let n = 0; n < most && sim.w.tick < due; n++) this.step(sim);
  }

  /* ---------- events, each one told once ---------- */
  private tell(e: KartEvent) { this.on.event?.(e, ('pid' in e && e.pid === this.me) || (e.k === 'bump' && e.other === this.me)); }
  private keyOf(e: KartEvent): string { return e.k + ('pid' in e ? e.pid : '') + (e.k === 'light' || e.k === 'tier' || e.k === 'button' ? 'n' + e.n : e.k === 'box' ? 'b' + e.box : e.k === 'bump' ? 'o' + e.other : ''); }
  /** Our World says so. Told at once if it is about us or right beside us; about others we wait for the server, because we only guess what they do. */
  private predicted(w: World, fresh: boolean) {
    for (const e of w.events) {
      const k = this.mine >= 0 ? w.karts[this.mine]! : null, ours = !!k && !k.done, spot = e.k === 'blast' || e.k === 'bounce';
      if (e.k !== 'light' && e.k !== 'go' && !(ours && ('pid' in e ? e.pid === this.me || (e.k === 'bump' && e.other === this.me) : spot && Math.hypot(e.x - k!.x, e.z - k!.z) < 14)) && !(e.k === 'finish' && e.pid === this.me)) continue;
      const key = this.keyOf(e), x = spot ? e.x : 0, z = spot ? e.z : 0, room = e.k === 'wall' || e.k === 'bump' ? 7 : fresh ? 3 : 24;
      if (this.shown.some((q) => q.key === key && Math.abs(q.tick - w.tick) <= room && Math.hypot(q.x - x, q.z - z) < 12)) continue;
      this.shown.push({ key, tick: w.tick, met: false, x, z }); if (this.shown.length > 80) this.shown.shift(); this.tell(e);
    }
  }
  /** The server says so. */
  private confirm(q: Told) {
    const e = q.e, key = this.keyOf(e), x = 'x' in e ? e.x : 0, z = 'z' in e ? e.z : 0, spot = e.k === 'blast' || e.k === 'bounce';
    let hit: (typeof this.shown)[number] | null = null; for (const p of this.shown) if (!p.met && p.key === key && Math.abs(p.tick - q.tick) <= 40 && (!spot || Math.hypot(p.x - x, p.z - z) < 12) && (!hit || Math.abs(p.tick - q.tick) < Math.abs(hit.tick - q.tick))) hit = p;
    if (hit) { hit.met = true; return; } if (e.k === 'light' || e.k === 'go' || (e.k === 'wall' && e.pid === this.me)) return;
    this.shown.push({ key, tick: q.tick, met: true, x: spot ? x : 0, z: spot ? z : 0 }); if (this.shown.length > 80) this.shown.shift(); this.tell(e);
  }

  /* ---------- the picture ---------- */
  /** After the race, behind the table: everybody drives on by themselves, only here. */
  private roll(sim: Sim, dt: number) {
    const w = sim.w; if (this.bots.length !== w.karts.length) { this.bots = w.karts.map((k) => new Bot(0.5, k.id * 77)); this.clock = w.tick + 1; } this.clock += dt * HZ;
    for (let i = 0; i < 4 && w.tick < Math.floor(this.clock); i++) { for (let n = 0; n < w.karts.length; n++) this.inputs[n] = this.bots[n]!.think(w, w.karts[n]!, n); sim.keep(); w.step(this.inputs); this.stats.steps++; }
    if (this.clock - w.tick > 8) this.clock = w.tick + 1;
  }
  private draw(sim: Sim, dt: number, phase: State['phase']): Shot {
    const w = sim.w, s = this.shot, N = w.karts.length, a = phase === 'load' || w.tick === 0 ? 1 : clamp(this.clock - w.tick, 0, 1); this.a = a;
    if (this.fading) {
      let big = 0; for (let n = 0; n < N; n++) { const o = n * 4, far = Math.abs(this.off[o]!) + Math.abs(this.off[o + 2]!), k = Math.exp(-dt / (n === this.mine ? 0.05 : 0.07 + Math.min(0.1, far * 0.025))); for (let f = 0; f < 4; f++) { this.off[n * 4 + f]! *= k; big = Math.max(big, Math.abs(this.off[n * 4 + f]!)); } }
      const k = Math.exp(-dt / 0.05); for (const [id, v] of this.thingOff) { v[0] *= k; v[1] *= k; v[2] *= k; if (Math.abs(v[0]) + Math.abs(v[1]) + Math.abs(v[2]) < 0.01) this.thingOff.delete(id); } if (big < 1e-4 && !this.thingOff.size) { this.fading = false; this.off.fill(0); }
    }
    for (let n = 0; n < N; n++) { const v = s.karts[n]!; Object.assign(v, w.karts[n]!); for (let f = 0; f < P; f++) v[POSE[f]!] = sim.at(n, f, a) + (f < 4 ? this.off[n * 4 + f]! : 0); }
    // Rockets carry their speed, so the way back to the tick before is known.
    const T = w.things; while (s.things.length > T.length) this.pool.push(s.things.pop()!); while (s.things.length < T.length) s.things.push(this.pool.pop() ?? ({} as Thing));
    for (let i = 0; i < T.length; i++) { const q = T[i]!, v = Object.assign(s.things[i]!, q), o = this.thingOff.size ? this.thingOff.get(q.id) : undefined, b = q.t > 1 && w.tick ? (1 - a) / HZ : 0; v.x = q.x - q.vx * b + (o ? o[0] : 0); v.y = q.y - q.vy * b + (o ? o[1] : 0); v.z = q.z - q.vz * b + (o ? o[2] : 0); }
    s.tick = Math.max(0, w.tick - 1 + a); s.dt = dt; s.boxes = w.boxes; s.seed = w.setup.seed; s.buttons = w.buttons; s.back = this.back && this.mine >= 0; const k = this.mine >= 0 ? w.karts[this.mine]! : null;
    s.mode = phase === 'load' || (w.tick < 45 && k) ? 'intro' : !k ? 'watch' : phase === 'score' || k.done ? 'after' : 'race'; if (s.mode !== 'race') s.back = false; s.me = k ? k.id : this.watched(w); return s;
  }
  private watched(w: World) {
    const now = this.follow && w.byId(this.follow); if (now) return now.id;
    // Stay with one kart until it is home, instead of jumping with every change of the lead.
    const old = w.byId(this.shot.me); if (old && !old.done) return old.id; let best: KartState | null = null; for (const k of w.karts) if (!k.done && (!best || k.place < best.place)) best = k; return (best ?? w.karts[0]!).id;
  }
}
