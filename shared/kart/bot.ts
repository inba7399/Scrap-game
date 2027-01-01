/** Drivers without a person, and a little steering help for people. Owner: physics.
 *  A bot only presses the same buttons as everybody else. It knows the road (one racing line per track, made once), looks at what lies ahead a few times a second, and makes mistakes according to its skill. */
import { DRIFT_IN, DRIFT_MID, DRIFT_OUT, hold, TIERS, TRICK, turnRadius } from './drive.ts';
import { EDGE_MOUTH, EDGE_OPEN, EDGE_VERGE, hazardAt, type Path, type Place, SURF_ROUGH, type Track } from './track.ts';
import { jumpTo } from './items.ts';
import { CLASSES, type Drive, GO_TICK, HZ, itemOf, KEY, type KartState, THING } from './types.ts';
import type { World } from './world.ts';

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v), PHASES = 96;
/** Half the width of a path at its narrowest place. */ const slim = new WeakMap<Path, number>(), narrow = (p: Path) => { let v = slim.get(p); if (v === undefined) slim.set(p, (v = Math.min(...p.half))); return v; };
/** Length over which the line evens out its bends; what is longer is cut short on the inside. */ const SHORT = 16;
/** a: first sample, n: number of samples, dir: 1 right, -1 left, r: usual radius of the road. */ interface Bend { a: number; n: number; dir: number; turn: number; r: number }
interface Goodie { s: number; d: number; n: number }
/** Everything that is worked out beforehand for one path. All arrays have an entry per sample of the path. */
export interface Line {
  /** Where to drive, to the right of the middle. */ d: Float32Array; /** Limits for that. */ lo: Float32Array; hi: Float32Array;
  /** 1 / radius of the line, positive to the right. */ bend: Float32Array; /** The long bends, which are worth a drift, and for every sample the one that it lies in or that begins within 45 units (-1: none). */ bends: Bend[]; next: Int16Array; /** Rough or slippery. */ soft: Uint8Array;
  boxes: Goodie[]; buttons: Goodie[];
  /** Moving things that cross this path: place at 96 moments of their period. NaN: not on this road then. */ hazards: { period: number; phase: number; r: number; s: Float32Array; d: Float32Array }[];
}
/** How far a point lies to the right of the middle line at a sample. (On a banked road the vector to the right is shorter than 1 seen from above.) */
const aside = (p: Path, i: number, x: number, z: number) => ((x - p.x[i]!) * p.rx[i]! + (z - p.z[i]!) * p.rz[i]!) / (p.rx[i]! * p.rx[i]! + p.rz[i]! * p.rz[i]!);
const known = new WeakMap<Track, Line[]>();
/** The racing lines of a track, one per path. Made at the first call (a few ms) and kept. */
export function linesOf(t: Track): Line[] {
  let L = known.get(t); if (L) return L; L = t.paths.map((p) => lineOf(t, p)); known.set(t, L); return L;
}
function lineOf(t: Track, p: Path): Line {
  const n = p.n, lo = new Float32Array(n), hi = new Float32Array(n), F = () => new Float32Array(n);
  const room = (e: number, h: number) => Math.max(0.5, h - (e === EDGE_OPEN ? 2.5 : e === EDGE_VERGE ? 1.4 : 1.9));
  for (let i = 0; i < n; i++) { lo[i] = -room(p.edgeL[i]!, p.half[i]!); hi[i] = room(p.edgeR[i]!, p.half[i]!); }
  // Some places have to be met: a ramp that is narrower than the road, and the pads.
  const meet = (s0: number, s1: number, a: number, b: number) => { for (let q = Math.floor(s0 / p.step); q <= s1 / p.step; q++) { const i = p.wrap(q), l = Math.max(lo[i]!, Math.min(a, hi[i]!)), h = Math.min(hi[i]!, Math.max(b, lo[i]!)); if (l <= h) { lo[i] = l; hi[i] = h; } } };
  for (const r of p.ramps) if (r.d1 - r.d0 < 40) { let e = r.b; while (e < r.b + 60 && p.gap[p.wrap(Math.floor(e / p.step) + 2)]) e += p.step; meet(r.a - 3, e, r.d0 + 0.9, r.d1 - 0.9); }

  // The line that bends least, with some liking for the short way: outside, inside, outside. First coarse, then finer.
  const solve = (gaps: number[], had: Float64Array | null) => {
    for (const gap of gaps) {
      const m = p.closed ? Math.max(8, Math.round(p.length / gap)) : Math.max(4, Math.floor(p.length / gap)) + 1, at = (j: number) => (p.closed ? ((Math.round((j * n) / m) % n) + n) % n : Math.min(n - 1, Math.round((j * (n - 1)) / (m - 1)))), D = new Float64Array(m), I = Array.from({ length: m }, (_, j) => at(j));
      if (had) for (let j = 0; j < m; j++) { const q = (j * had.length) / m, a = Math.floor(q), b = p.closed ? (a + 1) % had.length : Math.min(had.length - 1, a + 1); D[j] = had[a]! + (had[b]! - had[a]!) * (q - a); }
      const X = new Float64Array(m), Z = new Float64Array(m), LO = I.map((i) => lo[i]!), HI = I.map((i) => hi[i]!), set = (j: number, d: number) => { const i = I[j]!; D[j] = clamp(d, LO[j]!, HI[j]!); X[j] = p.x[i]! + p.rx[i]! * D[j]!; Z[j] = p.z[i]! + p.rz[i]! * D[j]!; };
      for (let j = 0; j < m; j++) set(j, D[j]!);
      const S = (gap / SHORT) ** 2;
      for (let k = 0; k < 16 + gap * 1.5; k++) for (let j = p.closed ? 0 : 2; j < (p.closed ? m : m - 2); j++) {
        const a = (j + m - 1) % m, b = (j + 1) % m, c = (j + m - 2) % m, e = (j + 2) % m, i = I[j]!, w = 6 + 2 * S;
        const x = ((4 + S) * (X[a]! + X[b]!) - X[c]! - X[e]!) / w, z = ((4 + S) * (Z[a]! + Z[b]!) - Z[c]! - Z[e]!) / w, d = aside(p, i, x, z); set(j, D[j]! + (d - D[j]!) * 1.6);
      }
      had = D;
    }
    rough = had!; const D = rough, m = D.length, out = F(); for (let i = 0; i < n; i++) { const q = p.closed ? (i * m) / n : (i * (m - 1)) / (n - 1), a = Math.floor(q), b = p.closed ? (a + 1) % m : Math.min(m - 1, a + 1), f = q - a; out[i] = clamp(D[a % m]! + (D[b]! - D[a % m]!) * f, lo[i]!, hi[i]!); }
    return out;
  };
  let rough: Float64Array = new Float64Array(1), d = solve([32, 16, 8, 4], null); const pads = t.pads.filter((q) => q.path === p.index);
  if (pads.length) {
    // Of pads side by side take the one that lies best for the line.
    for (const q of pads) { const i = p.wrap(Math.round((q.s0 + q.s1) / 2 / p.step)), off = Math.abs((q.d0 + q.d1) / 2 - d[i]!); if (!pads.some((o) => o !== q && Math.abs(o.s0 - q.s0) < 12 && Math.abs((o.d0 + o.d1) / 2 - d[i]!) < off)) meet(q.s0 - 1, q.s1, q.d0 + 0.5, q.d1 - 0.5); }
    d = solve([8, 4], rough);
  }
  for (let k = 0; k < 3; k++) { const b = d.slice(); for (let i = 0; i < n; i++) d[i] = (b[p.wrap(i - 1)]! + 2 * b[i]! + b[p.wrap(i + 1)]!) / 4; }
  const bend = F(), W = 5, x = (i: number) => p.x[i]! + p.rx[i]! * d[i]!, z = (i: number) => p.z[i]! + p.rz[i]! * d[i]!;
  for (let i = 0; i < n; i++) {
    const a = p.wrap(i - W), b = p.wrap(i + W); if (a === i || b === i) continue;
    const ux = x(i) - x(a), uz = z(i) - z(a), vx = x(b) - x(i), vz = z(b) - z(i), l = (Math.hypot(ux, uz) + Math.hypot(vx, vz)) / 2; bend[i] = -Math.asin(clamp((vx * uz - vz * ux) / (Math.hypot(ux, uz) * Math.hypot(vx, vz) || 1), -1, 1)) / (l || 1);
  }
  // Bends of the road that go on for a while.
  const bends: Bend[] = [], next = new Int16Array(n).fill(-1), sign = (i: number) => (Math.abs(p.bend[i]!) > 1 / 65 ? Math.sign(p.bend[i]!) : 0); let first = 0; if (p.closed) while (first < n - 1 && sign(first)) first++;
  for (let q = 0; q < n; q++) {
    const a = p.wrap(first + q), dir = sign(a); if (!dir) continue; let m = 1, sum = p.bend[a]!, calm = 0, last = 1;
    for (; q + m < n; m++) { const e = p.wrap(first + q + m), g = sign(e); if (g === -dir) break; if (!g && ++calm > 9) break; if (g) { calm = 0; last = m + 1; } sum += p.bend[e]!; }
    const turn = Math.abs(sum) * p.step; if (turn > 0.8) bends.push({ a, n: last, dir, turn, r: (last * p.step) / turn }); q += last;
  }
  bends.forEach((b, k) => { for (let q = -Math.round(45 / p.step); q < b.n; q++) { const i = b.a + q; if (p.closed || i >= 0) if (q >= 0 || next[p.wrap(i)]! < 0) next[p.wrap(i)] = k; } });


  const boxes: Goodie[] = [], buttons: Goodie[] = []; let k = 0;
  for (const r of t.def.boxes) for (let i = 0; i < r.n; i++, k++) if ((r.path ?? 0) === p.index) boxes.push({ s: p.sOf(r.u), d: (r.d ?? 0) + (i - (r.n - 1) / 2) * (r.gap ?? 2.2), n: k });
  k = 0; for (const r of t.def.buttons ?? []) for (let i = 0; i < r.n; i++, k++) if ((r.path ?? 0) === p.index) buttons.push({ s: p.sOf(r.u) + i * (r.step ?? 3), d: (r.d ?? 0) + ((r.drift ?? 0) * i) / Math.max(1, r.n - 1), n: k });
  const hazards: Line['hazards'] = [], o = { x: 0, y: 0, z: 0, a: 0 };
  for (const h of t.def.hazards ?? []) {
    const S = new Float32Array(PHASES).fill(NaN), D = new Float32Array(PHASES); let any = false;
    for (let q = 0; q < PHASES; q++) {
      hazardAt(h, ((q / PHASES) - (h.phase ?? 0)) * h.period * HZ, o); let best = 1e9, bi = -1; const see = (i: number) => { const x = o.x - p.x[i]!, z = o.z - p.z[i]!, e = x * x + z * z; if (e < best && Math.abs(o.y - p.y[i]!) < h.r + 3) { best = e; bi = i; } };
      for (let i = 0; i < n; i += 9) see(i); if (bi >= 0) for (let i = bi - 8, e = bi + 8; i <= e; i++) see(p.wrap(i));
      if (bi < 0) continue; const e = aside(p, bi, o.x, o.z); if (Math.abs(e) > p.half[bi]! + h.r || Math.sqrt(best) > Math.abs(e) + 3) continue;
      S[q] = bi * p.step; D[q] = e; any = true;
    }
    if (any) hazards.push({ period: h.period, phase: h.phase ?? 0, r: h.r, s: S, d: D });
  }
  return { d, lo, hi, bend, bends, next, soft: p.surf, boxes, buttons, hazards };
}

/** Things in the way: distance along the road, d, radius, weight. Kept from call to call, so nothing is created. */
const inWay = { n: 0, s: new Float64Array(32), d: new Float64Array(32), r: new Float64Array(32), w: new Float64Array(32) };
const block = (s: number, d: number, r: number, w: number) => { if (inWay.n < 32) { const i = inWay.n++; inWay.s[i] = s; inWay.d[i] = d; inWay.r[i] = r; inWay.w[i] = w; } };
const spot: Place = { x: 0, y: 0, z: 0, yaw: 0, nx: 0, ny: 1, nz: 0 };
/** A button of the keyboard is a step in the row from -4.8 to 4.8. */ const WAYS = [0, -1.6, 1.6, -3.2, 3.2, -4.8, 4.8];

/** skill 0..1. One per bot; keeps its thoughts between ticks. Only the server runs these. */
export class Bot {
  private rng: number; /** Offset to the line, wanted and now. */ private want = 0; private off = 0; private wheel = 0; /** Skill of the moment. */ private now: number;
  /** Line error, a slow wander. */ private err = 0; private errTo = 0;
  private slow = 0; private back = 0; private still = 0; /** Direction of the drift that it means to do, and how long it has not been needed. */ private slide = 0; private hopping = 0; private rest = 0;
  /** The bend it thinks about, whether it will drift there, and how much it swings out before. */ private bend = -1; private keen = false; private lane = 0; private from = 0;
  private readonly press: number; private hold = 0; private held = 0; private trick = false; private branch = 0; private fork = -1;
  constructor(readonly skill: number, readonly seed: number) {
    this.rng = Math.imul(seed + 77, 0x9e3779b1) >>> 0; this.now = skill; const q = this.rnd(), a = this.rnd();
    // How long GAS is held at GO: 36..70 ticks is a perfect start.
    this.press = q < 0.15 + 0.6 * skill ? 40 + a * 26 : q < 0.96 ? 2 + a * 30 : 108;
  }
  private rnd() { let t = (this.rng = (this.rng + 0x6d2b79f5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }

  think(w: World, k: KartState, n: number): Drive {
    if (w.tick < GO_TICK) return { steer: 0, btn: GO_TICK - w.tick <= this.press ? KEY.GAS : 0 };
    if (k.rescue || k.spin) { this.slide = this.back = this.still = 0; this.off = this.want = 0; return { steer: 0, btn: KEY.GAS }; }
    const T = w.track, L = linesOf(T), s = w.spots[n]!, p = T.paths[s.path]!, l = L[s.path]!, i = s.i, top = CLASSES[w.setup.speed]!.top, v = Math.max(0, k.speed), fast = v / top, plan = (w.tick + n * 2) % 7 === 0;
    if (plan) this.look(w, k, s.path, s.s, l, p, v, top);

    // In a loop: full throttle, and the wheel only keeps it in its lane. Before it: straight, and no drift.
    if (k.loop) { this.slide = this.back = this.still = 0; this.rest = 30; const use = this.use(w, k, l, p, i) ? this.held & (KEY.ITEM | KEY.BACK) : 0; return { steer: Math.round(hold(k, clamp(this.off + this.err, -1.5, 1.5)) * 127), btn: KEY.GAS | use }; }
    let loop = 999; for (const q of p.loops) { let e = q.a - s.s; if (p.closed && e < 0) e += p.length; if (e < loop) loop = e; }
    // Where to: a point ahead on the line, on the branch if it means to take it.
    const reach = (k.drift ? 5 : 6) + v * (k.drift ? 0.26 : 0.32); this.off += clamp(this.want - this.off, -0.1, 0.1); this.err += (this.errTo - this.err) * 0.02;
    const b = this.point(T, L, s.path, s.s, reach);
    // Seen from the way it moves, not from the nose, which points into the bend in a drift.
    const h = v > 5 ? Math.atan2(k.vx, k.vz) : k.yaw, sx = Math.sin(h), sz = Math.cos(h), dx = b.x - k.x, dz = b.z - k.z, along = dx * sx + dz * sz, right = dz * sx - dx * sz;
    const bend = along < 0 ? Math.sign(right || 1) : (2 * right) / Math.max(4, dx * dx + dz * dz); let btn: number = KEY.GAS, steer = clamp(bend * turnRadius(v, top) * 1.08, -1, 1);

    // Too fast for what comes? Look along the line; braking takes 34 units a second off every second.
    const cap = this.slow ? 0.55 : 0.8 + 0.45 * this.now; let limit = 9; if (this.slow) this.slow--;
    let jump = false; for (let q = 0; q < 40; q += 4) if (p.gap[p.wrap(i + q)]) jump = true;
    if (!jump) for (let q = 0; q < Math.min(34, loop); q += 4) { const R = 1 / Math.max(1e-4, Math.abs(l.bend[p.wrap(i + q)]!)); if (R > 27) continue; const sharp = this.slide || k.drift ? 0.62 : 0.93, x = Math.sqrt(clamp((R / sharp - 5) / 19, 0.09, 2.2)), m = Math.sqrt(x * x + (2 * 26 * q) / (top * top)); if (m < limit) limit = m; }
    if (fast > limit) btn = fast > limit + 0.12 && k.ground ? KEY.BRAKE : 0; else if ((fast > cap || (s.half < 4 && fast > 0.8 + 0.2 * this.now)) && !jump) btn = 0;

    // Drift: swing out, hop where the bend begins, slide to the inside, let go when it opens or when there is no room left.
    let rd = 999; for (const q of p.ramps) { let e = q.b - s.s; if (p.closed && e < 0) e += p.length; if (e > 0 && e < rd) rd = e; } const ramp = rd < 9 + v * 0.3, z = l.next[i]!, B = z >= 0 ? l.bends[z]! : null; let to = B ? B.a - i : 0; if (p.closed) to -= Math.round(to / p.n) * p.n; to *= p.step;
    if (z !== this.bend && !k.drift) { this.bend = z; this.keen = this.rnd() < 0.05 + this.now; }
    const left = B ? B.n * p.step + to : 0;
    if (k.drift) {
      const c = bend * k.drift; steer = k.drift * clamp(c > DRIFT_MID ? (c - DRIFT_MID) / (DRIFT_IN - DRIFT_MID) : (c - DRIFT_MID) / (DRIFT_MID - DRIFT_OUT), -1, 1);
      // Room left on the inside, a third of a second from now.
      const inner = (k.drift > 0 ? l.hi[i]! - s.d : s.d - l.lo[i]!) - Math.max(0, k.drift * Math.sin(s.yaw - h) * v) * 0.36, soon = k.tier < 3 && k.charge > TIERS[k.tier]! - 16, over = !B || B.dir !== k.drift || left < (soon ? 4 : 13);
      if (over || (inner < (soon ? -1.1 : -0.5) && c < DRIFT_OUT) || ramp || l.soft[i] === SURF_ROUGH || (k.tier === 3 && left > 45)) { this.slide = 0; this.rest = 10 + Math.round((1 - this.now) * 30); if (left < 60) this.keen = false; } else btn |= KEY.DRIFT;
      this.lane = Math.max(0, this.lane - (this.from * v) / HZ / Math.max(20, B ? B.n * p.step - 22 : 20)); // over to the inside by the end of the bend
    } else if (this.slide) {
      // In the hop.
      if (++this.hopping > 26 || ramp) { this.slide = 0; this.rest = 20; } else { btn |= KEY.DRIFT; steer = this.slide * clamp(steer * this.slide, 0.32, 0.6); this.from = this.lane; }
    } else {
      const go = B && this.keen && !this.branch && !jump && loop > 70; this.lane = clamp(this.lane + (go && to > 0 ? 0.025 : -0.02), 0, clamp(((B?.r ?? 0) - 22) / 20, 0.3, 1));
      if (this.rest) this.rest--; else if (go && k.ground && fast > 0.7 && s.on === 0 && (rd > 60 || rd < 0) && !k.squash && to < 1 + v * 0.13 && left > 36 && !l.soft[i] && !l.soft[p.wrap(i + 15)]) { this.slide = B.dir; this.hopping = 0; btn |= KEY.DRIFT; }
    }
    // A trick on a ramp.
    if (!k.drift && !this.slide && this.trick && k.speed > 11 && p.ramps.length && k.ground && p.lift(s.s, s.d) > 0 && !(p.lift(s.s + v * 0.16, s.d) > 0)) btn |= k.btn & KEY.DRIFT ? 0 : KEY.DRIFT;
    if (k.hop === TRICK) this.trick = false;

    // Not getting anywhere: back off, the other way round.
    if (this.back) { this.back--; btn = KEY.BRAKE; let e = s.yaw - k.yaw; e -= Math.round(e / (2 * Math.PI)) * 2 * Math.PI; steer = clamp(e * 2, -1, 1); this.slide = 0; }
    else if (v < 2 && Math.abs(k.speed) < 2 && k.ground && !k.squash) { if (++this.still > 40) { this.back = 45; this.still = 0; } } else this.still = 0;
    if (this.use(w, k, l, p, i)) btn |= this.held & (KEY.ITEM | KEY.BACK);
    this.wheel += (steer - this.wheel) * (0.3 + 0.5 * this.now); return { steer: Math.round(clamp(this.wheel, -1, 1) * 127), btn };
  }

  /** The point `reach` ahead on the way this bot takes. */
  private point(T: Track, L: Line[], path: number, s: number, reach: number): Place {
    let p = T.paths[path]!, q = s + reach, near = 1;
    if (path && q > p.length) { q = p.to + q - p.length; path = 0; p = T.road; }
    else if (!path && this.branch) { const b = T.paths[this.branch]!; let e = q - b.from; e -= Math.round(e / T.length) * T.length; if (e > 0 && e < 60) { path = this.branch; p = b; q = e; } else if (e > -40 && e <= 0) near = Math.max(0, -e / 40 - 0.25); } // to the middle of the road before the fork
    const l = L[path]!, i = p.wrap(Math.floor(q / p.step)); const e = l.d[i]!, b = this.lane > 0 && this.bend >= 0 ? l.bends[this.bend] : undefined, wide = (b ? e + ((b.dir > 0 ? l.lo[i]! : l.hi[i]!) - e) * this.lane : e) * near;
    return p.point(q, clamp(wide + (this.off + this.err) * near, l.lo[i]! - 0.4, l.hi[i]! + 0.4), spot);
  }

  /** A look ahead, about eight times a second: karts, puddles, moving things, boxes, buttons, the next fork. */
  private look(w: World, k: KartState, path: number, s: number, l: Line, p: Path, v: number, top: number) {
    const T = w.track, len = p.closed ? p.length : Infinity, gone = (q: number) => { let e = q - s; if (e < -len / 2) e += len; else if (e > len / 2) e -= len; return e; }, sk = this.now;
    // Ahead of the others it gets a little careless, behind them it tries harder. The kart itself is never faster.
    let sum = 0; for (const o of w.karts) sum += w.distance(o); this.now = clamp(this.skill + clamp((sum / w.karts.length - w.distance(k)) / 700, -0.14, 0.14), 0, 1);
    if (this.rnd() < 0.05) { this.errTo = (this.rnd() * 2 - 1) * (1.9 * (1 - sk) + 0.15); this.trick = this.rnd() < 0.25 + 0.75 * sk; }
    if (!this.slow && this.rnd() < 0.006 * (1 - sk)) this.slow = 25 + Math.round(this.rnd() * 30); // looks at the scenery for a moment

    // The next fork. Decided once per lap and fork: good drivers know the short and the hidden ways, the others sometimes end up on a long one.
    if (path) this.branch = 0;
    else { let near = 0; for (let b = 1; b < T.paths.length; b++) { const q = T.paths[b]!, e = gone(q.from); if (e > -55 && e < 45) { near = b; if (this.fork !== b && e > 0) { this.fork = b; const def = T.def.branches![b - 1]!, thin = narrow(q) < 4 ? 0.4 * (1 - sk) : 0; this.branch = this.rnd() < clamp((def.kind === 'short' ? 0.35 + 0.4 * sk : def.kind === 'even' ? 0.5 : 0.22 - 0.17 * sk) * (def.hidden ? 0.15 + 0.55 * sk : 1) - thin, 0.03, 0.85) ? b : 0; } } } if (!near) { this.fork = -1; this.branch = 0; } }

    inWay.n = 0;
    for (const o of w.karts) { if (o === k || o.path !== path || o.rescue) continue; const e = gone(w.spots[w.karts.indexOf(o)]!.s), dv = v - o.speed; if (e > 1.5 && e < 6 + dv * 1.4 && dv > 0.8) block(e, o.d, 1.75, 2); }
    for (const q of w.things) { if (q.path !== path || (q.kind !== THING.SLIME && (q.kind !== THING.FIRE || !q.n))) continue; const e = gone(q.i * p.step); if (e > 1 && e < 18 + 26 * sk) block(e, aside(p, q.i, q.x, q.z), q.kind === THING.FIRE ? 2.6 : 1.9, 5); }
    for (const h of l.hazards) for (let e = 3; e < 20 + v * 1.1; e += 2.5) {
      const t = (w.tick / HZ + e / Math.max(8, v)) / h.period + h.phase, f = Math.floor((t - Math.floor(t)) * PHASES), q = h.s[f]!; if (q !== q || Math.abs(gone(q) - e) > h.r + 1.6) continue;
      block(e, h.d[f]!, h.r + 1.3, 6);
    }
    let best = 1e9, pick = 0;
    const cost = (o: number) => {
      const j = p.wrap(Math.floor((s + 12) / p.step)); let c = o * o * 0.05 + Math.abs(o - this.want) * 0.12, d = l.d[j]! + o; if (d < l.lo[j]!) c += (l.lo[j]! - d) * 2; else if (d > l.hi[j]!) c += (d - l.hi[j]!) * 2;
      for (let q = 0; q < inWay.n; q++) { d = l.d[p.wrap(Math.floor((s + inWay.s[q]!) / p.step))]! + o; const m = Math.abs(d - inWay.d[q]!), r = inWay.r[q]!; if (m < r) c += inWay.w[q]! * (1.4 - m / r); }
      if (!k.item && !k.roll && w.setup.items) for (const q of l.boxes) { const e = gone(q.s); if (e > 2 && e < 48 && w.boxes[q.n]! <= w.tick + 10 && Math.abs(l.d[p.wrap(Math.floor(q.s / p.step))]! + o - q.d) < 0.9) { c -= 1.8; break; } }
      if (k.buttons < 10) for (const q of l.buttons) { const e = gone(q.s); if (e > 1 && e < 30 && w.buttons[q.n]! <= w.tick && Math.abs(l.d[p.wrap(Math.floor(q.s / p.step))]! + o - q.d) < 1) c -= 0.3; }
      return c;
    }, say = (o: number) => { const c = cost(o); if (c < best) { best = c; pick = o; } };
    for (const o of WAYS) say(o); say(this.want);
    if (!k.item && !k.roll && w.setup.items) for (const q of l.boxes) { const e = gone(q.s); if (e > 2 && e < 48) say(clamp(q.d - l.d[p.wrap(Math.floor(q.s / p.step))]!, -7, 7)); }
    this.want = pick;
    // Nowhere past it: wait a moment.
    if (best > 5.5 && v > top * 0.45 && inWay.n) this.slow = Math.max(this.slow, 9);
  }

  /** The thing in the hand. True while the button should be down. */
  private use(w: World, k: KartState, l: Line, p: Path, i: number): boolean {
    if (this.held && this.hold > 0) { if (--this.hold === 0) { this.held = 0; this.hold = -30; } return this.held > 0; }
    const id = itemOf(k.item); if (!id || k.roll || k.squash) { this.hold = Math.min(0, this.hold); return false; }
    // First a moment to see what it is, then wait for a good chance; after a while take any.
    if (this.hold > -20 - 60 * (1 - this.now)) { this.hold--; return false; }
    if (w.tick % 5) return false; const late = this.rnd() < 0.006, go = (back = false) => { this.held = KEY.ITEM | (back ? KEY.BACK : 0); this.hold = 4; return true; };
    let straight = true; for (let q = 0; q < 30; q += 5) if (Math.abs(l.bend[p.wrap(i + q)]!) > 0.026) straight = false;
    const sx = Math.sin(k.yaw), sz = Math.cos(k.yaw); let front = 1e9, behind = 1e9;
    for (const o of w.karts) { if (o === k || o.rescue || o.done || o.safe) continue; const x = o.x - k.x, z = o.z - k.z, a = x * sx + z * sz, b = Math.abs(z * sx - x * sz); if (Math.abs(o.y - k.y) > 3) continue; if (a > 0 && b < 1 + a * 0.07) front = Math.min(front, a); if (a < 0 && b < 1.5 - a * 0.1) behind = Math.min(behind, -a); }
    switch (id) {
      case 'turbo': case 'turbos': return (straight && !k.boost && !k.drift && k.ground) || late ? go() : false;
      case 'rocket': case 'rockets': return front < 34 && front > 3 ? go() : behind < 16 && behind > 3 && this.now > 0.35 ? go(true) : late ? go() : false;
      case 'seeker': return k.place > 1 ? go() : late ? go() : false;
      case 'zap': return jumpTo(w, k, false) ? go() : false;
      case 'slime': case 'slimes': return behind < 22 && behind > 2.5 ? go() : late ? go() : false;
      case 'fire': return front < 45 && front > 4 ? go() : behind < 16 && behind > 5 ? go(true) : late ? go(true) : false;
      case 'shield': { let hunted = false; for (const t of w.things) if (t.target === k.id && (t.kind === THING.SEEKER || t.kind === THING.COMET)) hunted = true; return hunted || (k.place === 1 ? this.rnd() < 0.015 : this.rnd() < 0.04) ? go() : false; }
      default: return go();
    }
  }
}

/** Keeps a kart on the road with gentle corrections: for people who want help, used in the browser before the input is sent.
 *  steer: -1..1, right is positive. Looks half a second ahead; as long as the kart stays on the road it changes nothing. */
export function steerHelp(w: World, k: KartState, n: number, steer: number): number {
  const s = w.spots[n]!, p = w.track.paths[s.path]!; if (!k.ground || k.rescue || k.spin || k.speed < 6 || s.on > 1) return steer;
  const top = CLASSES[w.setup.speed]!.top, v = k.speed, h = Math.atan2(k.vx, k.vz); let e = s.yaw - h; e -= Math.round(e / (2 * Math.PI)) * 2 * Math.PI; if (e > 1.2 || e < -1.2) return steer;
  const t = 0.55, R = turnRadius(v, top), mine = k.drift ? k.drift * (DRIFT_MID + (DRIFT_IN - DRIFT_MID) * steer * k.drift) : steer / R;
  // Where it will be, to the right of the middle, if nothing changes.
  const then = s.d + Math.sin(e) * v * t + 0.5 * (mine - s.bend) * v * v * t * t, side = then < 0 ? -1 : 1, edge = (side < 0 ? p.edgeL : p.edgeR)[s.i]!; if (edge === EDGE_MOUTH) return steer;
  const out = Math.abs(then) - (s.half - (edge === EDGE_OPEN ? 2 : 1.3)); if (out <= 0) return steer;
  return clamp(steer - side * Math.min(0.7, out * 0.2), -1, 1);
}
