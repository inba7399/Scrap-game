/** Turns a track definition into sampled paths and answers "what is under this wheel?".
 *  Every place along a track is given as u: the number of the control point, with fractions (3.5 = half way between points 3 and 4).
 *  Lateral distance d: 0 on the middle line, positive to the right of the driving direction. */

/** x, y (height), z, width (whole road; repeats the last one if left out), bank in degrees (positive lifts the left edge; left out = automatic). */
export type Pt = [x: number, y: number, z: number, w?: number, bank?: number];
/** wall: a barrier at the edge of the road. verge: slow soft ground beside the road, then a barrier. open: nothing, you fall. */
export type EdgeKind = 'wall' | 'verge' | 'open';
export interface EdgeRange { from: number; to: number; side: 'L' | 'R' | 'both'; kind: EdgeKind; /** Width of a verge. */ width?: number }
export type Surface = 'road' | 'slick' | 'rough';
export interface PathDef {
  pts: Pt[]; /** What the edges are where no range says otherwise. */ edge: EdgeKind; edges?: EdgeRange[]; vergeWidth?: number;
  surfaces?: { from: number; to: number; kind: Surface }[];
  /** A piece of road that rises over len units to height h and then ends: a jump. d and w limit it to a part of the road. */ ramps?: { u: number; len: number; h: number; d?: number; w?: number }[];
  /** No road here. Put a ramp in front of it. */ gaps?: { from: number; to: number }[];
  /** How strongly bends are banked by themselves. 1 is normal, 0 flat. */ lean?: number;
  /** Vertical loops: between the control points k and k + 1 the road does not follow the curve but runs straight into a full circle of radius r, upside down at its top, and comes down at k + 1.
   *  The two points are level, look the same way and lie side by side: k + 1 is at least the road's width + 1 to the right or left of k. */ loops?: { k: number; r: number }[];
}
/** A second way that leaves the main road at `from` and comes back at `to` (u of the main road). Its first and last points lie on the main road. A ramp on it should begin only where it has left the main road, otherwise it also lifts those who drive straight on; and its gap must be short enough for the slowest class (20 units a second). */
export interface BranchDef extends PathDef { from: number; to: number; /** What a good driver gets out of it against the main road. short: saves time. long: a detour, one pays for curiosity. even: a matter of taste. */ kind: 'short' | 'long' | 'even'; /** The way in is not shown: no sign, hidden behind something or easy to miss. */ hidden?: boolean; /** Its jump carries only who arrives with a boost. The others fall and are lifted back onto the main road. */ boost?: boolean }
/** arrows: glowing arrows, a boost. wheels: two turning wheels left and right of the lane that grip the car and shoot it forward: stronger, and it comes out straight. w is then the room between them (3.4). */
export interface Pad { u: number; d: number; w?: number; len?: number; path?: number; kind?: 'arrows' | 'wheels' }
export interface Row { u: number; n: number; /** Middle of the row. */ d?: number; /** Distance between two. */ gap?: number; path?: number }
export interface Trail { u: number; d?: number; n: number; /** Units between two, along the road. */ step?: number; /** Lateral change over the whole trail. */ drift?: number; path?: number }
/** Things that move by the clock and get in the way. The place depends only on the tick, so everybody sees the same: see hazardAt.
 *  swing: hangs from (x, y, z) on an arm of length len and swings `amp` degrees to both sides, along the direction `yaw` (degrees, 0 = +z).
 *  move: goes along pts (middle of the thing), to and fro, or around when loop is set.
 *  roll: a ball that rolls along pts (on the ground) once, is gone, and comes again.
 *  head: waits at `from` (middle of the head), draws back, strikes down at (x, y, z) on the road, lies there a moment and goes up again. A dinosaur, a hammer, a fist.
 *  bite: a mouth over the road; (x, y, z) is the middle of the road in it, yaw the way of the road, w and len the ground it covers (across, along). It trembles, snaps shut and opens again. It only hurts while it snaps.
 *  gate: a door across the road, w wide, h high, that shuts for a part of the period. yaw: the way of the road. Shut it is a wall, r its half thickness.
 *  pins: things that fall over when a car drives into them (circle r around the place). Only for the eye: an event tells when.
 *  hit: what it does to a car. For a gate that is for whoever runs into it, for pins it means nothing. */
export type HazardDef = { model: string; r: number; hit: 'spin' | 'bump' | 'squash'; period: number; phase?: number } & (
  | { kind: 'swing'; x: number; y: number; z: number; len: number; amp: number; yaw: number }
  | { kind: 'move'; pts: [number, number, number][]; loop?: boolean; /** Part of the period it waits at each end (to and fro only). */ rest?: number }
  | { kind: 'roll'; pts: [number, number, number][]; /** Part of the period in which it rolls (1). */ part?: number }
  | { kind: 'head'; x: number; y: number; z: number; from: [number, number, number] }
  | { kind: 'bite'; x: number; y: number; z: number; yaw: number; w: number; len: number }
  | { kind: 'gate'; x: number; y: number; z: number; yaw: number; w: number; h: number; /** Part of the period it is shut (0.35). */ shut?: number }
  | { kind: 'pins'; x: number; y: number; z: number; yaw?: number }
);
export interface TrackDef {
  id: string; name: string; /** The room it is built in: models, light and scenery. */ world: 'bedroom' | 'garage' | 'arcade'; place: string; about: string; laps: number;
  road: PathDef; branches?: BranchDef[];
  pads?: Pad[]; boxes: Row[]; buttons?: Trail[]; hazards?: HazardDef[];
  /** Below this height a kart is lifted back onto the road. */ floor: number;
  /** Direction of the shadows' sun etc. belongs to the client's theme, not here. */
}

/** A loop as it was built. a, b: where it begins and ends on its path. x, y, z: its lowest point at the way in. tx, tz: level direction of the way in and of the way out. side: how far to the right the way out lies, on and up: how far ahead and above (normally 0).
 *  yaw: of the way in. A car in the loop keeps its yaw as if the loop were rolled out flat behind this point: straight along the track is always `yaw`, and it leaves with the right one by itself. */
export interface Loop { k: number; r: number; a: number; b: number; x: number; y: number; z: number; tx: number; tz: number; side: number; on: number; up: number; yaw: number }
/** A place with three directions of length 1: f forward, r right, u up. loop: number of the loop on that path, 0 outside. */
export interface Frame { x: number; y: number; z: number; fx: number; fy: number; fz: number; rx: number; ry: number; rz: number; ux: number; uy: number; uz: number; loop: number }
export const newFrame = (): Frame => ({ x: 0, y: 0, z: 0, fx: 0, fy: 0, fz: 1, rx: -1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, loop: 0 });
/** Does a point lie on the track of a loop, or in the air inside the circle? back: it comes from behind the loop (so at the bottom the way out is meant, otherwise the way in). */
function onLoop(p: Path, n: number, x: number, y: number, z: number, back: boolean): boolean {
  const l = p.loops[n - 1]!, dx = x - l.x, dz = z - l.z, t = dx * l.tx + dz * l.tz, h = l.y + l.r - y, e = l.r - Math.sqrt(t * t + h * h); if (e < -1 || e > l.r * 0.9) return false;
  let q = Math.atan2(t, h) / (2 * Math.PI); if (q < 0) q++; if (back && q < 0.1) q = 1; else if (!back && q > 0.9) q = 0; return Math.abs(-dx * l.tz + dz * l.tx - l.side * q * q * q * (10 - 15 * q + 6 * q * q)) < p.half[p.wrap(Math.ceil(l.a / p.step))]! + 1.5;
}
const C = newFrame();
/** The answer of walk(). */ const W = { i: 0, f: 0 };
/** Walks along the samples of one path, from sample i, until the point lies beside the piece between W.i and W.i + 1.
 *  In a loop all three directions count, and a loop is only entered by a point that really lies on its track: for everybody else (y NaN: not asked) the road goes on behind it. */
function walk(p: Path, x: number, y: number, z: number, i: number, most: number) {
  let f = 0; i = p.wrap(Math.floor(i)); const R = p.loop, any = p.loops.length > 0;
  for (let k = 0; k < most; k++) {
    const j = p.wrap(i + 1); if (j === i) { i = p.wrap(i - 1); f = 1; break; }
    // The two cross lines through the samples are not parallel in a bend: compare the distances to both.
    let a = (x - p.x[i]!) * p.tx[i]! + (z - p.z[i]!) * p.tz[i]!, b = (p.x[j]! - x) * p.tx[j]! + (p.z[j]! - z) * p.tz[j]!; if (any && (R[i] || R[j]) && y === y) { a += (y - p.y[i]!) * p.ty[i]!; b += (p.y[j]! - y) * p.ty[j]!; }
    if (a < 0 && b >= 0) {
      if (!p.closed && i === 0) { f = 0; break; } const h = p.wrap(i - 1); if (any && R[h] && !R[i] && !onLoop(p, R[h]!, x, y, z, true)) { i = p.wrap(Math.floor(p.loops[R[h]! - 1]!.a / p.step)); f = 1; if (R[i]) i = p.wrap(i - 1); continue; }
      i = h; f = 1; if (k > most - 2) break; continue;
    }
    if (b < 0 && a >= 0) { if (!p.closed && i >= p.n - 2) { f = 1; break; } if (any && R[j] && !R[i] && !onLoop(p, R[j]!, x, y, z, false)) { i = p.wrap(Math.floor(p.loops[R[j]! - 1]!.b / p.step) + 1); f = 0; continue; } i = j; f = 0; continue; }
    f = Math.max(0, Math.min(1, a / Math.max(1e-6, a + b))); break;
  }
  W.i = i; W.f = f;
}
/** Foot of a point on one given path: sample, way to the next one, distance along the path, units to the right of the middle. */
export const foot = { i: 0, f: 0, s: 0, d: 0 };
/** Fills `foot`. (Track.probe changes the path on its own, which things that follow the road do not want.) With y it also finds things on the track of a loop, without y loops are left out. */
export function onto(p: Path, x: number, z: number, i: number, y = NaN) {
  walk(p, x, y, z, i, 60); i = foot.i = W.i; const f = (foot.f = W.f), j = p.wrap(i + 1); foot.s = (i + f) * p.step;
  if (p.loop[i] && y === y) { foot.d = (x - p.x[i]!) * p.rx[i]! + (y - p.y[i]!) * p.ry[i]! + (z - p.z[i]!) * p.rz[i]!; return; }
  const rx = p.rx[i]! + (p.rx[j]! - p.rx[i]!) * f, rz = p.rz[i]! + (p.rz[j]! - p.rz[i]!) * f; foot.d = ((x - p.x[i]! - (p.x[j]! - p.x[i]!) * f) * rx + (z - p.z[i]! - (p.z[j]! - p.z[i]!) * f) * rz) / (rx * rx + rz * rz || 1);
}
/** The middle line of a loop: once round for q from 0 to 1. The step to the side grows softly, almost nothing of it near the ground, so that the way in and the way out stay clear of each other. The answer is only good until the next call. */
export function circle(l: Loop, q: number): Frame {
  q = Math.max(0, Math.min(1, q)); const a = q * 2 * Math.PI, w = 2 * Math.PI * l.r, g = q * q * q * (10 - 15 * q + 6 * q * q), e = 30 * q * q * (1 - q) * (1 - q), s = Math.sin(a), c = Math.cos(a), t = l.r * s + l.on * g, h = l.side * g;
  C.x = l.x + l.tx * t - l.tz * h; C.y = l.y + l.r * (1 - c) + l.up * g; C.z = l.z + l.tz * t + l.tx * h;
  const on = w * c + l.on * e, up = w * s + l.up * e, side = l.side * e, n = Math.hypot(on, up, side), x = (C.fx = (l.tx * on - l.tz * side) / n), y = (C.fy = up / n), z = (C.fz = (l.tz * on + l.tx * side) / n), k = side / n;
  let rx = -l.tz - x * k, ry = -y * k, rz = l.tx - z * k; const m = Math.hypot(rx, ry, rz); rx /= m; ry /= m; rz /= m; C.rx = rx; C.ry = ry; C.rz = rz; C.ux = ry * z - rz * y; C.uy = rz * x - rx * z; C.uz = rx * y - ry * x; return C;
}

export const STEP = 1;
const EDGE = { wall: 0, verge: 1, open: 2 } as const, // 3: a mouth, where a branch joins
  SURF = { road: 0, slick: 1, rough: 2 } as const;
export const EDGE_WALL = 0, EDGE_VERGE = 1, EDGE_OPEN = 2, /** No barrier: another road joins here. */ EDGE_MOUTH = 3;
export const SURF_ROAD = 0, SURF_SLICK = 1, SURF_ROUGH = 2;

/** One path as arrays with an entry about every unit. */
export class Path {
  readonly n: number; readonly step: number; readonly length: number;
  /** Middle line, and the frame there: t along, r to the right, u up. */
  readonly x: Float64Array; readonly y: Float64Array; readonly z: Float64Array;
  readonly tx: Float64Array; readonly ty: Float64Array; readonly tz: Float64Array;
  readonly rx: Float64Array; readonly ry: Float64Array; readonly rz: Float64Array;
  readonly ux: Float64Array; readonly uy: Float64Array; readonly uz: Float64Array;
  /** Half the road's width; bend: 1 / radius, positive to the right. */ readonly half: Float64Array; readonly bend: Float64Array; readonly bank: Float64Array;
  readonly edgeL: Uint8Array; readonly edgeR: Uint8Array; readonly vergeL: Float64Array; readonly vergeR: Float64Array;
  readonly surf: Uint8Array; readonly gap: Uint8Array;
  /** u of every sample. */ readonly u: Float64Array;
  readonly ramps: { a: number; b: number; h: number; d0: number; d1: number }[] = [];
  /** For every sample: the number of the loop it belongs to (place in `loops` + 1), 0 outside. In a loop bend and bank are 0, and t, r, u turn with the circle. */ readonly loop: Uint8Array; readonly loops: Loop[] = [];
  /** Position on the lap (main road distance) of the first and the last sample. */ from = 0; to = 0;
  /** Branches: lap distance of every sample, counted from `from`. See Track.lap. */ along = new Float64Array(0);

  constructor(readonly def: PathDef, readonly closed: boolean, readonly index: number) {
    const P = def.pts, N = P.length, segs = closed ? N : N - 1, FINE = 24;
    const at = (i: number) => (closed ? P[((i % N) + N) % N]! : P[Math.max(0, Math.min(N - 1, i))]!);
    let w = P.find((p) => p[3] !== undefined)?.[3] ?? 11; const W = P.map((p) => (w = p[3] ?? w));
    const wide = (i: number) => (closed ? W[((i % N) + N) % N]! : W[Math.max(0, Math.min(N - 1, i))]!);
    // Centripetal Catmull-Rom: no knots or cusps between uneven points. A loop counts as no way at all: its two ends are one point for the curve before and behind it, which therefore does not bend towards the other lane.
    const ring = (i: number) => (i < 0 || i >= segs) && !closed ? undefined : def.loops?.find((q) => q.k === ((i % N) + N) % N), end = (i: number) => ring(i) !== undefined || ring(i - 1) !== undefined;
    const next = (i: number, way: 1 | -1, other = true): number[] => { let j = i, q = [0, 0, 0]; while (ring(way > 0 ? j : j - 1)) { const a = at(j), b = at(j + way); q = q.map((v, c) => v + b[c as 0]! - a[c as 0]!); j += way; } if (!closed && (way > 0 ? j >= N - 1 : j <= 0)) return other ? next(i, way > 0 ? -1 : 1, false).map((v, c) => 2 * at(i)[c as 0]! - v) : [at(i)[0], at(i)[1], at(i)[2]]; return q.map((v, c) => at(j + way)[c as 0]! - v); };
    const gapOf = (a: readonly unknown[], b: readonly unknown[]) => Math.max(1e-3, Math.sqrt(Math.hypot((b[0] as number) - (a[0] as number), (b[1] as number) - (a[1] as number), (b[2] as number) - (a[2] as number))));
    /** Direction (and pace) of the curve in point i. The ends of a loop are level. */
    const way = (i: number) => { const a = next(i, -1), p = at(i), b = next(i, 1), d = gapOf(a, p), e = gapOf(p, b), m = [0, 1, 2].map((c) => (p[c as 0]! - a[c]!) / d - (b[c]! - a[c]!) / (d + e) + (b[c]! - p[c as 0]!) / e); if (end(i)) m[1] = 0; return m; };
    const fine: number[][] = [], ends: { q: Loop; a: number; b: number }[] = [];
    for (let s = 0; s < segs; s++) {
      const p = at(s), q = at(s + 1), L = ring(s), from = fine.length;
      if (L) {
        const m = way(s), h = Math.hypot(m[0]!, m[2]!) || 1, tx = m[0]! / h, tz = m[2]! / h, x = q[0] - p[0], z = q[2] - p[2], o: Loop = { k: s, r: L.r, a: 0, b: 0, x: p[0], y: p[1], z: p[2], tx, tz, on: x * tx + z * tz, side: -x * tz + z * tx, up: q[1] - p[1], yaw: Math.atan2(tx, tz) }, n = Math.max(48, Math.ceil(L.r * 8));
        for (let f = 0; f < n; f++) { const e = f / n, w = e * e * (3 - 2 * e); circle(o, e); fine.push([C.x, C.y, C.z, s + e, wide(s) + (wide(s + 1) - wide(s)) * w]); } ends.push({ q: o, a: from, b: fine.length }); this.loops.push(o); continue;
      }
      const t = gapOf(p, q), m = way(s), n = way(s + 1);
      for (let f = 0; f < FINE; f++) { const e = f / FINE, g = 1 - e, w = e * e * (3 - 2 * e); fine.push([...[0, 1, 2].map((c) => (1 + 2 * e) * g * g * p[c as 0]! + e * g * g * t * m[c]! + w * q[c as 0]! - e * e * g * t * n[c]!), s + e, wide(s) + (wide(s + 1) - wide(s)) * w]); }
    }
    fine.push(closed ? [...fine[0]!.slice(0, 3), N, fine[0]![4]!] : [at(N - 1)[0], at(N - 1)[1], at(N - 1)[2], N - 1, wide(N - 1)]);
    const D = [0]; for (let i = 1; i < fine.length; i++) D.push(D[i - 1]! + Math.hypot(fine[i]![0]! - fine[i - 1]![0]!, fine[i]![1]! - fine[i - 1]![1]!, fine[i]![2]! - fine[i - 1]![2]!));
    this.length = D[D.length - 1]!; for (const e of ends) { e.q.a = D[e.a]!; e.q.b = D[e.b]!; } const parts = Math.max(4, Math.round(this.length / STEP)), n = (this.n = closed ? parts : parts + 1); this.step = this.length / parts;
    const F = () => new Float64Array(n);
    this.x = F(); this.y = F(); this.z = F(); this.tx = F(); this.ty = F(); this.tz = F(); this.rx = F(); this.ry = F(); this.rz = F(); this.ux = F(); this.uy = F(); this.uz = F(); this.half = F(); this.bend = F(); this.bank = F(); this.u = F(); this.vergeL = F(); this.vergeR = F();
    this.edgeL = new Uint8Array(n); this.edgeR = new Uint8Array(n); this.surf = new Uint8Array(n); this.gap = new Uint8Array(n); this.loop = new Uint8Array(n);
    for (let i = 0, j = 0; i < n; i++) {
      const s = i * this.step; while (j < D.length - 2 && D[j + 1]! < s) j++;
      const f = Math.min(1, (s - D[j]!) / Math.max(1e-9, D[j + 1]! - D[j]!)), a = fine[j]!, b = fine[j + 1]!, mix = (c: number) => a[c]! + (b[c]! - a[c]!) * f;
      this.x[i] = mix(0); this.y[i] = mix(1); this.z[i] = mix(2); this.u[i] = mix(3); this.half[i] = mix(4) / 2;
      this.loops.forEach((q, k) => { if (s >= q.a && s <= q.b) { this.loop[i] = k + 1; circle(q, this.u[i]! - q.k); this.x[i] = C.x; this.y[i] = C.y; this.z[i] = C.z; } });
    }
    const I = (i: number) => this.wrap(i);
    for (let i = 0; i < n; i++) { const a = I(i - 1), b = I(i + 1), dx = this.x[b]! - this.x[a]!, dy = this.y[b]! - this.y[a]!, dz = this.z[b]! - this.z[a]!, l = Math.hypot(dx, dy, dz) || 1; this.tx[i] = dx / l; this.ty[i] = dy / l; this.tz[i] = dz / l; }
    for (let i = 0; i < n; i++) { const a = I(i - 2), b = I(i + 2), ya = Math.atan2(this.tx[a]!, this.tz[a]!), yb = Math.atan2(this.tx[b]!, this.tz[b]!); let d = yb - ya; d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI; this.bend[i] = -d / (4 * this.step); }
    for (let i = 0; i < n; i++) if (this.loop[i]) this.bend[i] = 0; this.smooth(this.bend, 4);
    // Banking: given in degrees at a point, or found from the bend.
    const lean = def.lean ?? 1, deg = Math.PI / 180;
    for (let i = 0; i < n; i++) {
      const u = this.u[i]!, k = Math.floor(u), f = u - k, m = f * f * (3 - 2 * f), auto = Math.max(-16, Math.min(16, this.bend[i]! * 420 * lean)), g = (q: number) => (end(q) ? 0 : at(q)[4] ?? auto);
      this.bank[i] = (g(k) + (g(k + 1) - g(k)) * m) * deg;
    }
    this.smooth(this.bank, 6);
    for (let i = 0; i < n; i++) {
      if (this.loop[i]) { const q = this.loops[this.loop[i]! - 1]!; this.bend[i] = this.bank[i] = 0; circle(q, this.u[i]! - q.k); this.tx[i] = C.fx; this.ty[i] = C.fy; this.tz[i] = C.fz; this.rx[i] = C.rx; this.ry[i] = C.ry; this.rz[i] = C.rz; this.ux[i] = C.ux; this.uy[i] = C.uy; this.uz[i] = C.uz; continue; }
      const tx = this.tx[i]!, ty = this.ty[i]!, tz = this.tz[i]!, h = Math.hypot(tx, tz) || 1, c = Math.cos(this.bank[i]!), s = Math.sin(this.bank[i]!);
      const rx = -tz / h, rz = tx / h, ux = -ty * rz, uy = tx * -rz * -1 + tz * -rx, uz = ty * rx; // level right, and up = r x t
      const U = Math.hypot(ux, uy, uz) || 1, sg = uy < 0 ? -1 : 1, a = (ux / U) * sg, b = (uy / U) * sg, d = (uz / U) * sg;
      this.rx[i] = rx * c - a * s; this.ry[i] = -b * s; this.rz[i] = rz * c - d * s; this.ux[i] = a * c + rx * s; this.uy[i] = b * c; this.uz[i] = d * c + rz * s;
    }
    const inside = (u: number, a: number, b: number) => (a <= b ? u >= a && u <= b : closed && (u >= a || u <= b)), VW = def.vergeWidth ?? 6;
    for (let i = 0; i < n; i++) {
      const u = this.u[i]!; let L: EdgeRange | undefined, R: EdgeRange | undefined;
      for (const e of def.edges ?? []) if (inside(u, e.from, e.to)) { if (e.side !== 'R') L = e; if (e.side !== 'L') R = e; }
      this.edgeL[i] = EDGE[L?.kind ?? def.edge]; this.edgeR[i] = EDGE[R?.kind ?? def.edge];
      this.vergeL[i] = this.edgeL[i] === EDGE_VERGE ? L?.width ?? VW : 0; this.vergeR[i] = this.edgeR[i] === EDGE_VERGE ? R?.width ?? VW : 0;
      for (const q of def.surfaces ?? []) if (inside(u, q.from, q.to)) this.surf[i] = SURF[q.kind];
      for (const q of def.gaps ?? []) if (inside(u, q.from, q.to)) this.gap[i] = 1;
    }
    this.smooth(this.vergeL, 24); this.smooth(this.vergeR, 24);
    for (const q of def.ramps ?? []) { const b = this.sOf(q.u), w = q.w ?? 99, d = q.d ?? 0; this.ramps.push({ a: b - q.len, b, h: q.h, d0: d - w / 2, d1: d + w / 2 }); }
  }
  /** Number of the loop that lies at distance s, 0: none. */
  round(s: number) { for (let k = 0; k < this.loops.length; k++) if (s >= this.loops[k]!.a && s <= this.loops[k]!.b) return k + 1; return 0; }
  wrap(i: number) { const n = this.n; return this.closed ? ((i % n) + n) % n : i < 0 ? 0 : i >= n ? n - 1 : i; }
  private smooth(a: Float64Array, times: number) { const n = this.n; for (let k = 0; k < times; k++) { const b = a.slice(); for (let i = 0; i < n; i++) a[i] = (b[this.wrap(i - 1)]! + 2 * b[i]! + b[this.wrap(i + 1)]!) / 4; } }
  /** Distance along this path of a place given as u. */
  sOf(u: number) { let a = 0, b = this.n - 1; if (this.closed && u >= this.def.pts.length) u -= this.def.pts.length; while (b - a > 1) { const m = (a + b) >> 1; if (this.u[m]! <= u) a = m; else b = m; } const f = (u - this.u[a]!) / Math.max(1e-9, this.u[b]! - this.u[a]!); return (a + Math.max(0, Math.min(1, f)) * (b - a)) * this.step; }
  /** Extra height of the ramps at distance s, d to the right. */
  lift(s: number, d: number) { let h = 0; for (const r of this.ramps) { let q = s - r.a; if (this.closed) q = ((q % this.length) + this.length) % this.length; if (q >= 0 && q <= r.b - r.a && d >= r.d0 && d <= r.d1) { const f = q / (r.b - r.a); h = Math.max(h, r.h * f * f * (1.6 - 0.6 * f)); } } return h; }
  /** The point d to the right of the middle line at distance s, on the surface. yaw: direction of driving; inside a loop that of its entry (see Loop.yaw), and the normal tells the rest. */
  point(s: number, d: number, o: Place = { x: 0, y: 0, z: 0, yaw: 0, nx: 0, ny: 1, nz: 0 }): Place {
    const q = this.closed ? (((s / this.step) % this.n) + this.n) % this.n : Math.max(0, Math.min(this.n - 1.0001, s / this.step)), i = Math.floor(q), f = q - i, j = this.wrap(i + 1), m = (a: Float64Array) => a[i]! + (a[j]! - a[i]!) * f, h = this.lift(s, d), L = this.loop[i]!;
    o.x = m(this.x) + m(this.rx) * d; o.y = m(this.y) + m(this.ry) * d + h; o.z = m(this.z) + m(this.rz) * d; o.nx = m(this.ux); o.ny = m(this.uy); o.nz = m(this.uz); o.yaw = L ? this.loops[L - 1]!.yaw : Math.atan2(m(this.tx), m(this.tz)); return o;
  }
  /** The same with the whole frame: forward along the track, right, up (all of length 1), upside down in a loop included. h: units above the surface. */
  frame(s: number, d: number, h: number, o: Frame): Frame {
    const q = this.closed ? (((s / this.step) % this.n) + this.n) % this.n : Math.max(0, Math.min(this.n - 1.0001, s / this.step)), i = Math.floor(q), j = this.wrap(i + 1), f = q - i, g = 1 - f;
    let ux = this.ux[i]! * g + this.ux[j]! * f, uy = this.uy[i]! * g + this.uy[j]! * f, uz = this.uz[i]! * g + this.uz[j]! * f, l = Math.sqrt(ux * ux + uy * uy + uz * uz); ux /= l; uy /= l; uz /= l;
    let x = this.tx[i]! * g + this.tx[j]! * f, y = this.ty[i]! * g + this.ty[j]! * f, z = this.tz[i]! * g + this.tz[j]! * f; l = x * ux + y * uy + z * uz; x -= ux * l; y -= uy * l; z -= uz * l; l = Math.sqrt(x * x + y * y + z * z); x /= l; y /= l; z /= l;
    o.fx = x; o.fy = y; o.fz = z; o.ux = ux; o.uy = uy; o.uz = uz; o.rx = y * uz - z * uy; o.ry = z * ux - x * uz; o.rz = x * uy - y * ux; o.loop = this.loop[f < 0.5 ? i : j]!; h += this.ramps.length ? this.lift(s, d) : 0;
    o.x = this.x[i]! * g + this.x[j]! * f + (this.rx[i]! * g + this.rx[j]! * f) * d + ux * h; o.y = this.y[i]! * g + this.y[j]! * f + (this.ry[i]! * g + this.ry[j]! * f) * d + uy * h; o.z = this.z[i]! * g + this.z[j]! * f + (this.rz[i]! * g + this.rz[j]! * f) * d + uz * h; return o;
  }
}
export interface Place { x: number; y: number; z: number; yaw: number; nx: number; ny: number; nz: number }

/** The answer of Track.probe. */
export interface Spot {
  path: number; /** Sample index, and the way to the next one 0..1 */ i: number; f: number; /** Distance along the path. */ s: number; /** Distance along the lap. */ m: number;
  /** To the right of the middle line. */ d: number; half: number;
  /** Height of the surface below the point (ramps included), and its normal. */ y: number; nx: number; ny: number; nz: number;
  /** Direction of the road, level: yaw. */ yaw: number; bend: number;
  /** on: 0 road, 1 verge, 2 nothing below (gap, or past an open edge), 3 behind the barrier. */ on: number; surf: number;
  /** Where the barriers are, as d. Infinity: open edge. */ left: number; right: number;
  /** Number of the loop it lies in, 0 outside. There y is only the height of that place, not "the ground below": use Path.frame. */ loop: number;
}
export const newSpot = (): Spot => ({ path: 0, i: 0, f: 0, s: 0, m: 0, d: 0, half: 0, y: 0, nx: 0, ny: 1, nz: 0, yaw: 0, bend: 0, on: 0, surf: 0, left: 0, right: 0, loop: 0 });

export class Track {
  readonly road: Path; readonly paths: Path[]; /** Length of a lap. */ readonly length: number;
  readonly boxes: Place[] = []; readonly buttons: Place[] = [];
  readonly pads: { path: number; s0: number; s1: number; d0: number; d1: number; at: Place; wheels: boolean }[] = [];
  constructor(readonly def: TrackDef) {
    this.road = new Path(def.road, true, 0); this.length = this.road.length; this.road.from = 0; this.road.to = this.length;
    this.paths = [this.road, ...(def.branches ?? []).map((b, i) => { const p = new Path(b, false, i + 1); p.from = this.road.sOf(b.from); p.to = this.road.sOf(b.to); if (p.to < p.from) p.to += this.length; return p; })];
    for (const b of this.paths.slice(1)) this.settle(b);
    this.mouths();
    for (const r of def.boxes) { const p = this.paths[r.path ?? 0]!, s = p.sOf(r.u), g = r.gap ?? 2.2; for (let i = 0; i < r.n; i++) this.boxes.push(p.point(s, (r.d ?? 0) + (i - (r.n - 1) / 2) * g)); }
    for (const t of def.buttons ?? []) { const p = this.paths[t.path ?? 0]!, s = p.sOf(t.u); for (let i = 0; i < t.n; i++) this.buttons.push(p.point(s + i * (t.step ?? 3), (t.d ?? 0) + ((t.drift ?? 0) * i) / Math.max(1, t.n - 1))); }
    for (const q of def.pads ?? []) { const p = this.paths[q.path ?? 0]!, s = p.sOf(q.u), l = q.len ?? 5, w = q.w ?? 3.4; this.pads.push({ path: q.path ?? 0, s0: s - l / 2, s1: s + l / 2, d0: q.d - w / 2, d1: q.d + w / 2, at: p.point(s, q.d), wheels: q.kind === 'wheels' }); }
  }
  /** Where a branch still overlaps the main road it lies exactly in its surface, with the same banking; after that it goes over to its own shape. Otherwise wheels would feel a step. */
  private settle(b: Path) {
    const t = newSpot(), OUT = 14, w = new Float64Array(b.n), y = new Float64Array(b.n), g = new Float64Array(b.n), span = b.to - b.from, m = (b.along = new Float64Array(b.n)), apart = [0, 0];
    for (const end of [0, 1]) {
      let free = -1, near = Math.floor((((end ? b.to : b.from) % this.length) / this.road.step));
      for (let k = 0; k < b.n / 2; k++) {
        const i = end ? b.n - 1 - k : k; this.at(this.road, b.x[i]!, b.y[i]!, b.z[i]!, near, t); near = t.i; if (free < 0 && Math.abs(t.d) > t.half + b.half[i]!) free = k;
        // Beside the main road the branch counts like that.
        if (free < 0) { let q = t.m - b.from; q -= Math.round((q - span / 2) / this.length) * this.length; const c = m[b.wrap(end ? i + 1 : i - 1)]!; m[i] = !k ? (end ? span : 0) : end ? Math.max(span / 2, Math.min(q, c)) : Math.min(span / 2, Math.max(q, c)); apart[end] = k; }
        const e = free < 0 ? 0 : ((k - free) * b.step) / OUT; if (e >= 1) break; w[i] = 1 - e * e * (3 - 2 * e);
        // Height of the main road's plane here, and its slope towards the branch's right side.
        y[i] = t.y; const h = Math.hypot(b.tx[i]!, b.tz[i]!) || 1; g[i] = -(t.nx * -b.tz[i]! + t.nz * b.tx[i]!) / h / t.ny;
      }
    }
    const a = apart[0]!, z = b.n - 1 - apart[1]!; for (let i = a + 1; i < z; i++) m[i] = m[a]! + ((m[z]! - m[a]!) * (i - a)) / (z - a);
    for (let i = 0; i < b.n; i++) if (b.loop[i]) w[i] = 0; else if (w[i]) b.y[i] = b.y[i]! + (y[i]! - b.y[i]!) * w[i]!;
    for (let i = 0; i < b.n; i++) {
      if (b.loop[i]) continue; const a = b.wrap(i - 1), c = b.wrap(i + 1), dx = b.x[c]! - b.x[a]!, dy = b.y[c]! - b.y[a]!, dz = b.z[c]! - b.z[a]!, l = Math.hypot(dx, dy, dz) || 1, tx = (b.tx[i] = dx / l), ty = (b.ty[i] = dy / l), tz = (b.tz[i] = dz / l); if (!w[i]) continue;
      const h = Math.hypot(tx, tz) || 1, own = b.ry[i]! / (Math.hypot(b.rx[i]!, b.rz[i]!) || 1), e = own + (g[i]! - own) * w[i]!, q = Math.hypot(1, e), rx = -tz / h / q, ry = e / q, rz = tx / h / q;
      let ux = ry * tz - rz * ty, uy = rz * tx - rx * tz, uz = rx * ty - ry * tx; const n = Math.hypot(ux, uy, uz) || 1; ux /= n; uy /= n; uz /= n;
      b.rx[i] = rx; b.ry[i] = ry; b.rz[i] = rz; b.ux[i] = ux; b.uy[i] = uy; b.uz[i] = uz; b.bank[i] = -Math.asin(ry);
    }
  }
  /** Takes the barriers away where a branch and the main road touch. */
  private mouths() {
    const t = newSpot(), WIDE = 3;
    const cut = (a: Path, b: Path, hint: (i: number) => number, i0: number, i1: number) => {
      for (let q = i0; q <= i1; q++) {
        const i = a.wrap(q); if (a.loop[i]) continue;
        for (const side of [-1, 1]) {
          const d = side * (a.half[i]! + 0.6), x = a.x[i]! + a.rx[i]! * d, y = a.y[i]! + a.ry[i]! * d, z = a.z[i]! + a.rz[i]! * d;
          this.at(b, x, y, z, hint(i), t); if (t.loop || Math.abs(t.d) > t.half + 0.6 || Math.abs(t.y - y) > 2.5 || (!b.closed && (t.s < 0.4 || t.s > b.length - 0.4))) continue;
          for (let k = -WIDE; k <= WIDE; k++) (side < 0 ? a.edgeL : a.edgeR)[a.wrap(i + k)] = EDGE_MOUTH;
        }
      }
    };
    for (const b of this.paths.slice(1)) for (const end of [0, 1]) {
      const m = Math.round(((end ? b.to : b.from) % this.length) / this.road.step), near = end ? b.n - 2 : 0;
      cut(this.road, b, () => near, m - 40, m + 40);
      cut(b, this.road, () => m, end ? Math.max(0, b.n - 40) : 0, end ? b.n - 1 : Math.min(b.n - 1, 40));
    }
  }
  /** Starting place 0..5: two columns behind the line, which lies at distance 0. */
  grid(k: number): Place & { m: number } { const s = this.length - 5 - k * 3.6, d = (k % 2 ? 1 : -1) * Math.min(2.6, this.road.half[0]! * 0.45); return { ...this.road.point(s, d), m: s }; }
  /** Lap distance of a place on a path: what places, laps and the crane count with.
   *  A branch is stretched or squeezed onto the piece of main road beside it (Path.along, made once in `settle`). Where the two roads still overlap a place on the branch counts exactly like the place on the main road beside it, so nobody jumps forward or back when the roads part and join.
   *  The difference in length is spread evenly over the rest: on a long way round a car falls back little by little, on a short cut it gains little by little, and when the roads meet again everybody is compared fairly. It never goes back, so no lap can be won or lost. */
  lap(path: number, s: number) {
    const p = this.paths[path]!, L = this.length; if (!path) return ((s % L) + L) % L;
    const q = Math.max(0, Math.min(p.n - 1.0001, s / p.step)), i = Math.floor(q), a = p.along[i]!; return (((p.from + a + (p.along[i + 1]! - a) * (q - i)) % L) + L) % L;
  }
  /** Fills a Spot for something that is held by the track: known distance along the path and d, nothing to look for. Right in loops too. */
  ride(path: number, s: number, d: number, o: Spot): Spot {
    const p = this.paths[path]!, q = p.closed ? (((s / p.step) % p.n) + p.n) % p.n : Math.max(0, Math.min(p.n - 1.0001, s / p.step)), i = Math.floor(q), f = q - i, j = p.wrap(i + 1), L = p.loops.length ? p.round(q * p.step) : 0, half = p.half[i]! + (p.half[j]! - p.half[i]!) * f;
    o.path = path; o.i = i; o.f = f; o.s = q * p.step; o.m = this.lap(path, o.s); o.d = d; o.half = half; o.bend = L ? 0 : p.bend[i]! + (p.bend[j]! - p.bend[i]!) * f; o.surf = L ? 0 : p.surf[i]!; o.loop = L; o.left = -half; o.right = half; o.on = d < -half || d > half ? 3 : 0;
    o.y = p.y[i]! + (p.y[j]! - p.y[i]!) * f + (p.ry[i]! + (p.ry[j]! - p.ry[i]!) * f) * d; let x = p.ux[i]! + (p.ux[j]! - p.ux[i]!) * f, y = p.uy[i]! + (p.uy[j]! - p.uy[i]!) * f, z = p.uz[i]! + (p.uz[j]! - p.uz[i]!) * f; const n = Math.sqrt(x * x + y * y + z * z);
    o.nx = x / n; o.ny = y / n; o.nz = z / n; o.yaw = L ? p.loops[L - 1]!.yaw : Math.atan2(p.tx[i]! + (p.tx[j]! - p.tx[i]!) * f, p.tz[i]! + (p.tz[j]! - p.tz[i]!) * f); return o;
  }

  private at(p: Path, x: number, y: number, z: number, i: number, o: Spot): Spot {
    walk(p, x, y, z, i, 40); i = W.i; const f = W.f, R = p.loop;
    if (R[i] && (f < 0.5 || R[p.wrap(i + 1)])) { const r = p.rx[i]!, v = p.ry[i]!, w = p.rz[i]!; return this.ride(p.index, (i + f) * p.step, (x - p.x[i]!) * r + (y - p.y[i]!) * v + (z - p.z[i]!) * w, o); }
    const j = p.wrap(i + 1), m = (q: Float64Array) => q[i]! + (q[j]! - q[i]!) * f;
    const cx = m(p.x), cy = m(p.y), cz = m(p.z), rx = m(p.rx), ry = m(p.ry), rz = m(p.rz), l = rx * rx + rz * rz || 1, d = ((x - cx) * rx + (z - cz) * rz) / l, s = (i + f) * p.step, half = m(p.half), near = f < 0.5 ? i : j;
    o.path = p.index; o.i = i; o.f = f; o.s = s; o.m = this.lap(p.index, s); o.d = d; o.half = half; o.bend = m(p.bend); o.yaw = Math.atan2(m(p.tx), m(p.tz)); o.surf = p.surf[near]!; o.loop = 0;
    const eL = p.edgeL[near]!, eR = p.edgeR[near]!, vL = m(p.vergeL), vR = m(p.vergeR);
    o.left = eL >= EDGE_OPEN ? -Infinity : -(half + vL); o.right = eR >= EDGE_OPEN ? Infinity : half + vR;
    o.on = d < -half ? (eL === EDGE_MOUTH ? (d < -half - 5 ? 2 : 1) : eL === EDGE_OPEN ? 2 : d < o.left ? 3 : 1) : d > half ? (eR === EDGE_MOUTH ? (d > half + 5 ? 2 : 1) : eR === EDGE_OPEN ? 2 : d > o.right ? 3 : 1) : p.gap[near] ? 2 : 0;
    const h = p.ramps.length ? p.lift(s, d) : 0; o.y = cy + ry * d + h;
    let nx = m(p.ux), ny = m(p.uy), nz = m(p.uz);
    if (h > 0) { const e = (p.lift(s + 0.3, d) - p.lift(s - 0.3, d)) / 0.6, tx = m(p.tx), tz = m(p.tz); if (e > 0) { nx -= tx * e; nz -= tz * e; } }
    const n = Math.hypot(nx, ny, nz) || 1; o.nx = nx / n; o.ny = ny / n; o.nz = nz / n; return o;
  }
  private readonly tmp = newSpot();
  /** What is at this point? path and i: where it was last time (a kart keeps both). Changes over to a branch, and back, where the roads touch. */
  probe(x: number, y: number, z: number, path: number, i: number, o: Spot = newSpot()): Spot {
    const p = this.paths[path] ?? this.road; this.at(p, x, y, z, i, o);
    if (this.paths.length < 2 || o.loop) return o;
    const out = (s: Spot) => Math.max(0, Math.abs(s.d) - s.half);
    if (path === 0) {
      // Onto a branch: only when we are off the main road's own surface, or clearly closer to the branch's middle.
      for (let k = 1; k < this.paths.length; k++) {
        const b = this.paths[k]!, near = (q: number) => { let e = Math.abs(o.m - (q % this.length)); e = Math.min(e, this.length - e); return e < 45; };
        const a = near(b.from), e = near(b.to); if (!a && !e) continue;
        const t = this.at(b, x, y, z, a ? Math.min(b.n - 2, 6) : Math.max(0, b.n - 8), this.tmp);
        const live = t.s > 0.5 && t.s < b.length - 0.5 && Math.abs(t.y - y) < 3.5 && Math.abs(t.d) <= t.half;
        if (live && out(o) > 0.2) return Object.assign(o, t);
      }
    } else if (o.s < 0.6 || o.s > p.length - 0.6 || out(o) > 0 || o.s < 30 || o.s > p.length - 30) {
      // Back to the main road as soon as its surface carries us.
      const s = o.s < p.length / 2 ? p.from : p.to, t = this.at(this.road, x, y, z, Math.floor(((s % this.length) + (o.s < p.length / 2 ? 0 : -4) + this.length) / this.road.step), this.tmp);
      const ends = o.s < 0.6 || o.s > p.length - 0.6;
      if (ends || (Math.abs(t.d) <= t.half && Math.abs(t.y - y) < 3.5)) return Object.assign(o, t);
    }
    return o;
  }
}

/** Times of a strike and of a bite in seconds. They end with the period, so the thing hits the road at (1 - phase) * period - what comes after it. */
export const STRIKE = { back: 0.5, down: 0.22, lie: 0.4, up: 0.9 } as const, BITE = { warn: 0.6, snap: 0.15, shut: 0.12, open: 0.55 } as const, /** A gate needs this long to shut and to open. */ GATE = 0.5;
/** a: the way it looks, radians like yaw (swing: angle of the arm). b: how far. roll: radians rolled. head: 0 up, 1 down on the road, a little below 0 while it draws back. bite and gate: 1 open, 0 shut. */
export interface Moment { x: number; y: number; z: number; a: number; b: number }
export const newMoment = (): Moment => ({ x: 0, y: 0, z: 0, a: 0, b: 0 });
const RAD = Math.PI / 180;
/** Where a hazard is at a tick (fractions allowed, for smooth pictures). (x, y, z) is the middle of the ball that hits, or the place on the road for bite, gate and pins. A ball that is not there just now lies far below everything. */
export function hazardAt(h: HazardDef, tick: number, out: Omit<Moment, 'b'> & { b?: number } = newMoment()): Moment {
  const o = out as Moment;
  const t = tick / 60 / h.period + (h.phase ?? 0), c = t - Math.floor(t); o.b = 0;
  if (h.kind === 'swing') { const a = h.amp * RAD * Math.sin(c * 2 * Math.PI), y = h.yaw * RAD; o.x = h.x + Math.sin(y) * Math.sin(a) * h.len; o.z = h.z + Math.cos(y) * Math.sin(a) * h.len; o.y = h.y - Math.cos(a) * h.len; o.a = a; return o; }
  if (h.kind === 'roll') {
    const P = h.pts, n = P.length - 1, e = c / Math.max(0.01, h.part ?? 1); let L = 0; for (let i = 0; i < n; i++) L += far3(P[i]!, P[i + 1]!); let q = e * L, i = 0; for (; i < n - 1 && q > far3(P[i]!, P[i + 1]!); i++) q -= far3(P[i]!, P[i + 1]!);
    const a = P[i]!, b = P[i + 1]!, f = q / (far3(a, b) || 1); o.x = a[0] + (b[0] - a[0]) * f; o.y = e > 1 ? -9999 : a[1] + (b[1] - a[1]) * f + h.r; o.z = a[2] + (b[2] - a[2]) * f; o.a = Math.atan2(b[0] - a[0], b[2] - a[2]); o.b = (e * L) / h.r; return o;
  }
  if (h.kind === 'move') {
    const P = h.pts, n = h.loop ? P.length : P.length - 1; let q: number;
    if (h.loop) q = c * n; else { const r = Math.min(0.45, h.rest ?? 0), e = c < 0.5 ? c * 2 : 2 - c * 2, g = Math.max(0, Math.min(1, (e - r) / (1 - 2 * r))); q = g * g * (3 - 2 * g) * n; }
    const i = Math.min(n - 1, Math.floor(q)), f = q - i, a = P[i]!, b = P[(i + 1) % P.length]!, s = h.loop || c < 0.5 ? 1 : -1;
    o.x = a[0] + (b[0] - a[0]) * f; o.y = a[1] + (b[1] - a[1]) * f; o.z = a[2] + (b[2] - a[2]) * f; o.a = Math.atan2((b[0] - a[0]) * s, (b[2] - a[2]) * s); return o;
  }
  o.x = h.x; o.y = h.y; o.z = h.z; if (h.kind === 'pins') { o.a = (h.yaw ?? 0) * RAD; return o; }
  // Seconds until the end of the period, where all of these do their work.
  let s = (1 - c) * h.period;
  if (h.kind === 'head') {
    const q = STRIKE; let b = 0; if (s < q.up) { const e = s / q.up; b = e * e * (3 - 2 * e); } else if ((s -= q.up) < q.lie) b = 1; else if ((s -= q.lie) < q.down) { const e = 1 - s / q.down; b = -0.15 + 1.15 * e * e; } else if ((s -= q.down) < q.back) { const e = 1 - s / q.back; b = -0.15 * e * e * (3 - 2 * e); }
    o.b = b; o.a = Math.atan2(h.x - h.from[0], h.z - h.from[2]); o.x = h.from[0] + (h.x - h.from[0]) * b; o.y = h.from[1] + (h.y + h.r * 0.8 - h.from[1]) * b; o.z = h.from[2] + (h.z - h.from[2]) * b; return o;
  }
  o.a = h.yaw * RAD;
  if (h.kind === 'bite') { const q = BITE; o.b = 1; if (s < q.open) { const e = 1 - s / q.open; o.b = e * e * (3 - 2 * e); } else if ((s -= q.open) < q.shut) o.b = 0; else if ((s -= q.shut) < q.snap) { const e = 1 - s / q.snap; o.b = 1 - e * e; } else if ((s -= q.snap) < q.warn) o.b = 1 - 0.06 * (1 - Math.cos((1 - s / q.warn) * 6 * Math.PI)); return o; }
  const shut = (h.shut ?? 0.35) * h.period, g = s < GATE ? 1 - s / GATE : (s -= GATE) < shut ? 0 : (s -= shut) < GATE ? s / GATE : 1; o.b = g * g * (3 - 2 * g); return o;
}
const far3 = (a: readonly number[], b: readonly number[]) => Math.hypot(b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!);
/** Is a mouth snapping shut at this tick? Only then it hurts. */
export const biting = (h: HazardDef, tick: number) => { const t = tick / 60 / h.period + (h.phase ?? 0), s = (1 - t + Math.floor(t)) * h.period - BITE.open - BITE.shut; return s >= 0 && s < BITE.snap; };
