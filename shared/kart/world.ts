/** One race: state, order of things in a tick, laps and places, packing. The driving is in drive.ts, contact in collide.ts, power-ups in items.ts.
 *  The same code runs on the server and in every browser, which runs a little ahead of the server and is put right by its snapshots. */
import { hazards, karts, walls } from './collide.ts';
import { drive } from './drive.ts';
import { pickups, things, useItem } from './items.ts';
import { newSpot, type Spot, type Track } from './track.ts';
import { GO_TICK, HZ, type Drive, type KartEvent, type KartState, NO_DRIVE, type Thing } from './types.ts';

export interface Entry { /** Seat, 1.. */ id: number; paint: number; car: number }
export interface RaceSetup { entries: Entry[]; /** Index in CLASSES. */ speed: number; items: boolean; laps: number; seed: number }
export const SECTORS = 8;

type Num = 'f32' | 'u8' | 'i8' | 'u16' | 'i16' | 'u32';
const SIZE: Record<Num, number> = { f32: 4, u8: 1, i8: 1, u16: 2, i16: 2, u32: 4 };
/** How a kart travels over the wire. Everything that the next tick depends on must be here. */
const KART: [keyof KartState, Num][] = [
  ['id', 'u8'], ['paint', 'u8'], ['car', 'u8'], ['x', 'f32'], ['y', 'f32'], ['z', 'f32'], ['vx', 'f32'], ['vy', 'f32'], ['vz', 'f32'], ['yaw', 'f32'], ['speed', 'f32'],
  ['nx', 'f32'], ['ny', 'f32'], ['nz', 'f32'], ['ground', 'u8'], ['air', 'u16'], ['path', 'u8'], ['i', 'u16'], ['d', 'f32'], ['m', 'f32'], ['loop', 'u8'], ['s', 'f32'], ['lap', 'i8'], ['gate', 'u8'], ['place', 'u8'], ['done', 'u32'], ['wrong', 'u8'], ['astray', 'u8'], ['stuck', 'u8'], ['back', 'u16'],
  ['steer', 'f32'], ['drift', 'i8'], ['charge', 'u16'], ['tier', 'u8'], ['slide', 'f32'], ['boost', 'u16'], ['push', 'f32'], ['hop', 'u8'], ['spin', 'u8'], ['squash', 'u8'], ['rescue', 'u8'], ['safe', 'u16'],
  ['shield', 'u16'], ['gold', 'u16'], ['zap', 'u16'], ['draft', 'u8'], ['item', 'u8'], ['uses', 'u8'], ['roll', 'u8'], ['buttons', 'u8'], ['in', 'i8'], ['btn', 'u8'],
];
const THINGS: [keyof Thing, Num][] = [['id', 'u16'], ['kind', 'u8'], ['owner', 'u8'], ['x', 'f32'], ['y', 'f32'], ['z', 'f32'], ['vx', 'f32'], ['vy', 'f32'], ['vz', 'f32'], ['yaw', 'f32'], ['path', 'u8'], ['i', 'u16'], ['target', 'u8'], ['t', 'u16'], ['n', 'u8']];
/** Fields that travel as 32-bit numbers. */
export const KF = KART.filter((q) => q[1] === 'f32').map((q) => q[0]), TF = THINGS.filter((q) => q[1] === 'f32').map((q) => q[0]);
const bytes = (f: [string, Num][]) => f.reduce((a, q) => a + SIZE[q[1]], 0), KB = bytes(KART), TB = bytes(THINGS);
const put = (v: DataView, o: number, t: Num, n: number) => { if (t === 'f32') v.setFloat32(o, n, true); else if (t === 'u8') v.setUint8(o, n); else if (t === 'i8') v.setInt8(o, n); else if (t === 'u16') v.setUint16(o, n, true); else if (t === 'i16') v.setInt16(o, n, true); else v.setUint32(o, n, true); };
const get = (v: DataView, o: number, t: Num) => (t === 'f32' ? v.getFloat32(o, true) : t === 'u8' ? v.getUint8(o) : t === 'i8' ? v.getInt8(o) : t === 'u16' ? v.getUint16(o, true) : t === 'i16' ? v.getInt16(o, true) : v.getUint32(o, true));

export class World {
  tick = 0; readonly karts: KartState[]; things: Thing[] = []; nextThing = 1;
  /** Tick from which each item box / button is there again. 0: it is there. */ readonly boxes: Uint32Array; readonly buttons: Uint32Array;
  /** What happened in the last step. Emptied at the start of each step. */ events: KartEvent[] = [];
  /** Tick at which each kart began its lap, for lap times. */ readonly lapAt: Uint32Array;
  rng: number;
  /** Fresh answer of track.probe for each kart, by its place in `karts`. drive() keeps it up to date. */ readonly spots: Spot[];
  constructor(readonly track: Track, readonly setup: RaceSetup) {
    this.rng = setup.seed >>> 0; this.boxes = new Uint32Array(track.boxes.length); this.buttons = new Uint32Array(track.buttons.length); this.lapAt = new Uint32Array(setup.entries.length); this.spots = setup.entries.map(() => newSpot());
    this.karts = setup.entries.map((e, k) => {
      const g = track.grid(k), i = Math.floor(g.m / track.road.step);
      const s: KartState = { id: e.id, paint: e.paint, car: e.car, x: g.x, y: g.y, z: g.z, vx: 0, vy: 0, vz: 0, yaw: g.yaw, speed: 0, nx: g.nx, ny: g.ny, nz: g.nz, ground: 1, air: 0, path: 0, i, d: 0, m: g.m, loop: 0, s: 0, lap: -1, gate: SECTORS - 1, place: k + 1, done: 0, wrong: 0, astray: 0, stuck: 0, back: Math.floor(g.m), steer: 0, drift: 0, charge: 0, tier: 0, slide: 0, boost: 0, push: 0, hop: 0, spin: 0, squash: 0, rescue: 0, safe: 0, shield: 0, gold: 0, zap: 0, draft: 0, item: 0, uses: 0, roll: 0, buttons: 0, in: 0, btn: 0 };
      s.d = track.probe(s.x, s.y, s.z, 0, i, this.spots[k]).d; return s;
    });
  }
  /** 0..1, the same on every machine. */
  random() { let t = (this.rng = (this.rng + 0x6d2b79f5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  emit(e: KartEvent) { this.events.push(e); }
  byId(id: number) { return this.karts.find((k) => k.id === id); }
  /** Whole distance driven, for places. Negative before the start line. */
  distance(k: KartState) { return k.lap * this.track.length + k.m; }

  /** One tick. inputs: one per kart in the order of `karts`; a missing one keeps the last input. */
  step(inputs: readonly (Drive | null | undefined)[]) {
    if (this.events.length) this.events = []; this.tick++; // no new arrays, closures or objects in a quiet tick: phones replay many of them at once
    if (this.tick < GO_TICK && this.tick % HZ === 0) this.emit({ k: 'light', n: this.tick / HZ }); if (this.tick === GO_TICK) this.emit({ k: 'go' });
    for (let n = 0; n < this.karts.length; n++) {
      const k = this.karts[n]!, was = k.btn; let q = inputs[n]; if (!q) { q = this.same; q.steer = k.in; q.btn = k.btn; }
      drive(this, k, n, q, was); walls(this, k, n); k.in = q.steer; k.btn = q.btn;
      if (this.tick >= GO_TICK && !k.done) { pickups(this, k, n); if (this.setup.items) useItem(this, k, n, q.btn, was); }
    }
    karts(this); hazards(this); things(this); this.race(); this.round();
  }
  /** The wire carries 32-bit numbers. Rounding here too means that a browser that loads a snapshot goes on exactly like the server. */
  private round() {
    // By name and not in a loop over KF and TF: that is much quicker. tests/kart-base.test.ts notices a forgotten one.
    const f = Math.fround;
    for (const k of this.karts) { k.x = f(k.x); k.y = f(k.y); k.z = f(k.z); k.vx = f(k.vx); k.vy = f(k.vy); k.vz = f(k.vz); k.yaw = f(k.yaw); k.speed = f(k.speed); k.nx = f(k.nx); k.ny = f(k.ny); k.nz = f(k.nz); k.d = f(k.d); k.m = f(k.m); k.s = f(k.s); k.steer = f(k.steer); k.slide = f(k.slide); k.push = f(k.push); }
    for (const q of this.things) { q.x = f(q.x); q.y = f(q.y); q.z = f(q.z); q.vx = f(q.vx); q.vy = f(q.vy); q.vz = f(q.vz); q.yaw = f(q.yaw); }
  }
  private readonly same: Drive = { steer: 0, btn: 0 }; private readonly order: KartState[] = [];
  private before(a: KartState, b: KartState) { return (a.done && b.done ? a.done - b.done || a.place - b.place : a.done ? -1 : b.done ? 1 : this.distance(b) - this.distance(a) || a.id - b.id) < 0; }
  private race() {
    const L = this.track.length, K = this.karts, O = this.order;
    for (let n = 0; n < K.length; n++) {
      const k = K[n]!; if (k.rescue) continue;
      const s = this.spots[n]!, q = Math.min(SECTORS - 1, Math.floor((s.m / L) * SECTORS)); k.m = s.m; k.d = s.d; k.path = s.path; k.i = s.i;
      if (q === (k.gate + 1) % SECTORS) { k.gate = q; if (q === 0) this.lap(k, n); } else if (q === (k.gate + SECTORS - 1) % SECTORS) { k.gate = q; if (q === SECTORS - 1) k.lap--; }
    }
    // Six at most: each one is put in its place among those before it.
    for (let i = 0; i < K.length; i++) { const k = K[i]!; let j = i; for (; j > 0 && this.before(k, O[j - 1]!); j--) O[j] = O[j - 1]!; O[j] = k; }
    for (let i = 0; i < O.length; i++) O[i]!.place = i + 1;
    for (const e of this.events) if (e.k === 'finish') e.place = this.byId(e.pid)!.place;
  }
  private lap(k: KartState, n: number) {
    k.lap++; if (k.done || k.lap <= 0) { this.lapAt[n] = this.tick; return; }
    this.emit({ k: 'lap', pid: k.id, lap: k.lap, time: this.tick - this.lapAt[n]! }); this.lapAt[n] = this.tick;
    if (k.lap >= this.setup.laps) { k.done = this.tick; this.emit({ k: 'finish', pid: k.id, place: k.place, time: this.tick - GO_TICK }); }
  }
  get over() { return this.karts.every((k) => k.done); }

  /** The whole state in a few hundred bytes. */
  save(): Uint8Array<ArrayBuffer> {
    const gone = (a: Uint32Array) => [...a].flatMap((t, i) => (t > this.tick ? [[i, t - this.tick]] : [])) as [number, number][], B = gone(this.boxes), C = gone(this.buttons), n = this.karts.length;
    const b = new Uint8Array(14 + n * (KB + 4) + this.things.length * TB + (B.length + C.length) * 3), v = new DataView(b.buffer); let o = 0;
    v.setUint32(0, this.tick, true); v.setUint32(4, this.rng, true); v.setUint16(8, this.nextThing, true); b[10] = n; b[11] = this.things.length; b[12] = B.length; b[13] = C.length; o = 14;
    this.karts.forEach((k, i) => { for (const [f, t] of KART) { put(v, o, t, k[f]); o += SIZE[t]; } v.setUint32(o, this.lapAt[i]!, true); o += 4; });
    for (const q of this.things) for (const [f, t] of THINGS) { put(v, o, t, q[f]); o += SIZE[t]; }
    for (const [i, t] of [...B, ...C]) { b[o] = i; v.setUint16(o + 1, t, true); o += 3; }
    return b;
  }
  load(b: Uint8Array) {
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength); this.tick = v.getUint32(0, true); this.rng = v.getUint32(4, true); this.nextThing = v.getUint16(8, true); let o = 14;
    if (b[10] !== this.karts.length) throw new Error('snapshot of another race');
    this.karts.forEach((k, i) => { for (const [f, t] of KART) { k[f] = get(v, o, t); o += SIZE[t]; } this.lapAt[i] = v.getUint32(o, true); o += 4; if (k.loop) this.track.ride(k.path, k.s, k.d, this.spots[i]!); else this.track.probe(k.x, k.y, k.z, k.path, k.i, this.spots[i]); });
    this.things = Array.from({ length: b[11]! }, () => { const q = {} as Thing; for (const [f, t] of THINGS) { q[f] = get(v, o, t); o += SIZE[t]; } return q; });
    this.boxes.fill(0); this.buttons.fill(0); for (let i = 0; i < b[12]! + b[13]!; i++, o += 3) (i < b[12]! ? this.boxes : this.buttons)[b[o]!] = this.tick + v.getUint16(o + 1, true);
    this.events = [];
  }
}
export { NO_DRIVE };
