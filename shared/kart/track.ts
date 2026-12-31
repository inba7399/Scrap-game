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
}
/** A second way that leaves the main road at `from` and comes back at `to` (u of the main road). Its first and last points lie on the main road. */
export interface BranchDef extends PathDef { from: number; to: number }
export interface Pad { u: number; d: number; w?: number; len?: number; path?: number }
export interface Row { u: number; n: number; /** Middle of the row. */ d?: number; /** Distance between two. */ gap?: number; path?: number }
export interface Trail { u: number; d?: number; n: number; /** Units between two, along the road. */ step?: number; /** Lateral change over the whole trail. */ drift?: number; path?: number }
/** Things that move by the clock and get in the way. The place depends only on the tick, so everybody sees the same.
 *  swing: hangs from (x, y, z) on an arm of length len and swings `amp` degrees to both sides, along the direction `yaw` (degrees, 0 = +z).
 *  move: goes along pts, to and fro, or around when loop is set. */
export type HazardDef = { model: string; r: number; hit: 'spin' | 'bump' | 'squash'; period: number; phase?: number } & (
  | { kind: 'swing'; x: number; y: number; z: number; len: number; amp: number; yaw: number }
  | { kind: 'move'; pts: [number, number, number][]; loop?: boolean; /** Part of the period it waits at each end (to and fro only). */ rest?: number }
);
export interface TrackDef {
  id: string; name: string; place: string; about: string; laps: number;
  road: PathDef; branches?: BranchDef[];
  pads?: Pad[]; boxes: Row[]; buttons?: Trail[]; hazards?: HazardDef[];
  /** Below this height a kart is lifted back onto the road. */ floor: number;
  /** Direction of the shadows' sun etc. belongs to the client's theme, not here. */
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
  /** Position on the lap (main road distance) of the first and the last sample. */ from = 0; to = 0;

  constructor(readonly def: PathDef, readonly closed: boolean, readonly index: number) {
    const P = def.pts, N = P.length, segs = closed ? N : N - 1, FINE = 24;
    const at = (i: number) => (closed ? P[((i % N) + N) % N]! : P[Math.max(0, Math.min(N - 1, i))]!);
    let w = P.find((p) => p[3] !== undefined)?.[3] ?? 11; const W = P.map((p) => (w = p[3] ?? w));
    const wide = (i: number) => (closed ? W[((i % N) + N) % N]! : W[Math.max(0, Math.min(N - 1, i))]!);
    // Centripetal Catmull-Rom: no loops or cusps between uneven points.
    const fine: number[][] = [];
    for (let s = 0; s < segs; s++) {
      const p = [at(s - 1), at(s), at(s + 1), at(s + 2)];
      if (!closed) { if (s === 0) p[0] = [2 * p[1]![0] - p[2]![0], 2 * p[1]![1] - p[2]![1], 2 * p[1]![2] - p[2]![2]]; if (s === segs - 1) p[3] = [2 * p[2]![0] - p[1]![0], 2 * p[2]![1] - p[1]![1], 2 * p[2]![2] - p[1]![2]]; }
      const k = [0, 0, 0, 0]; for (let i = 1; i < 4; i++) k[i] = k[i - 1]! + Math.max(1e-3, Math.sqrt(Math.hypot(p[i]![0] - p[i - 1]![0], p[i]![1] - p[i - 1]![1], p[i]![2] - p[i - 1]![2])));
      const [t0, t1, t2, t3] = k as [number, number, number, number];
      for (let f = 0; f < FINE; f++) {
        const t = t1 + ((t2 - t1) * f) / FINE, q: number[] = [];
        for (let c = 0; c < 3; c++) {
          const [a, b, d, e] = p.map((v) => v[c]!) as [number, number, number, number];
          const A1 = ((t1 - t) * a + (t - t0) * b) / (t1 - t0), A2 = ((t2 - t) * b + (t - t1) * d) / (t2 - t1), A3 = ((t3 - t) * d + (t - t2) * e) / (t3 - t2);
          const B1 = ((t2 - t) * A1 + (t - t0) * A2) / (t2 - t0), B2 = ((t3 - t) * A2 + (t - t1) * A3) / (t3 - t1);
          q.push(((t2 - t) * B1 + (t - t1) * B2) / (t2 - t1));
        }
        const e = f / FINE, m = e * e * (3 - 2 * e); q.push(s + e, wide(s) + (wide(s + 1) - wide(s)) * m); fine.push(q);
      }
    }
    fine.push(closed ? [...fine[0]!.slice(0, 3), N, fine[0]![4]!] : [at(N - 1)[0], at(N - 1)[1], at(N - 1)[2], N - 1, wide(N - 1)]);
    const D = [0]; for (let i = 1; i < fine.length; i++) D.push(D[i - 1]! + Math.hypot(fine[i]![0]! - fine[i - 1]![0]!, fine[i]![1]! - fine[i - 1]![1]!, fine[i]![2]! - fine[i - 1]![2]!));
    this.length = D[D.length - 1]!; const parts = Math.max(4, Math.round(this.length / STEP)), n = (this.n = closed ? parts : parts + 1); this.step = this.length / parts;
    const F = () => new Float64Array(n);
    this.x = F(); this.y = F(); this.z = F(); this.tx = F(); this.ty = F(); this.tz = F(); this.rx = F(); this.ry = F(); this.rz = F(); this.ux = F(); this.uy = F(); this.uz = F(); this.half = F(); this.bend = F(); this.bank = F(); this.u = F(); this.vergeL = F(); this.vergeR = F();
    this.edgeL = new Uint8Array(n); this.edgeR = new Uint8Array(n); this.surf = new Uint8Array(n); this.gap = new Uint8Array(n);
    for (let i = 0, j = 0; i < n; i++) {
      const s = i * this.step; while (j < D.length - 2 && D[j + 1]! < s) j++;
      const f = Math.min(1, (s - D[j]!) / Math.max(1e-9, D[j + 1]! - D[j]!)), a = fine[j]!, b = fine[j + 1]!, mix = (c: number) => a[c]! + (b[c]! - a[c]!) * f;
      this.x[i] = mix(0); this.y[i] = mix(1); this.z[i] = mix(2); this.u[i] = mix(3); this.half[i] = mix(4) / 2;
    }
    const I = (i: number) => this.wrap(i);
    for (let i = 0; i < n; i++) { const a = I(i - 1), b = I(i + 1), dx = this.x[b]! - this.x[a]!, dy = this.y[b]! - this.y[a]!, dz = this.z[b]! - this.z[a]!, l = Math.hypot(dx, dy, dz) || 1; this.tx[i] = dx / l; this.ty[i] = dy / l; this.tz[i] = dz / l; }
    for (let i = 0; i < n; i++) { const a = I(i - 2), b = I(i + 2), ya = Math.atan2(this.tx[a]!, this.tz[a]!), yb = Math.atan2(this.tx[b]!, this.tz[b]!); let d = yb - ya; d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI; this.bend[i] = -d / (4 * this.step); }
    this.smooth(this.bend, 4);
    // Banking: given in degrees at a point, or found from the bend.
    const lean = def.lean ?? 1, deg = Math.PI / 180;
    for (let i = 0; i < n; i++) {
      const u = this.u[i]!, k = Math.floor(u), f = u - k, m = f * f * (3 - 2 * f), auto = Math.max(-16, Math.min(16, this.bend[i]! * 420 * lean)), g = (q: number) => at(q)[4] ?? auto;
      this.bank[i] = (g(k) + (g(k + 1) - g(k)) * m) * deg;
    }
    this.smooth(this.bank, 6);
    for (let i = 0; i < n; i++) {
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
  wrap(i: number) { const n = this.n; return this.closed ? ((i % n) + n) % n : i < 0 ? 0 : i >= n ? n - 1 : i; }
  private smooth(a: Float64Array, times: number) { const n = this.n; for (let k = 0; k < times; k++) { const b = a.slice(); for (let i = 0; i < n; i++) a[i] = (b[this.wrap(i - 1)]! + 2 * b[i]! + b[this.wrap(i + 1)]!) / 4; } }
  /** Distance along this path of a place given as u. */
  sOf(u: number) { let a = 0, b = this.n - 1; if (this.closed && u >= this.def.pts.length) u -= this.def.pts.length; while (b - a > 1) { const m = (a + b) >> 1; if (this.u[m]! <= u) a = m; else b = m; } const f = (u - this.u[a]!) / Math.max(1e-9, this.u[b]! - this.u[a]!); return (a + Math.max(0, Math.min(1, f)) * (b - a)) * this.step; }
  /** Extra height of the ramps at distance s, d to the right. */
  lift(s: number, d: number) { let h = 0; for (const r of this.ramps) { let q = s - r.a; if (this.closed) q = ((q % this.length) + this.length) % this.length; if (q >= 0 && q <= r.b - r.a && d >= r.d0 && d <= r.d1) { const f = q / (r.b - r.a); h = Math.max(h, r.h * f * f * (1.6 - 0.6 * f)); } } return h; }
  /** The point d to the right of the middle line at distance s, on the surface. yaw: direction of driving. */
  point(s: number, d: number, o: Place = { x: 0, y: 0, z: 0, yaw: 0, nx: 0, ny: 1, nz: 0 }): Place {
    const q = this.closed ? (((s / this.step) % this.n) + this.n) % this.n : Math.max(0, Math.min(this.n - 1.0001, s / this.step)), i = Math.floor(q), f = q - i, j = this.wrap(i + 1), m = (a: Float64Array) => a[i]! + (a[j]! - a[i]!) * f, h = this.lift(s, d);
    o.x = m(this.x) + m(this.rx) * d; o.y = m(this.y) + m(this.ry) * d + h; o.z = m(this.z) + m(this.rz) * d; o.nx = m(this.ux); o.ny = m(this.uy); o.nz = m(this.uz); o.yaw = Math.atan2(m(this.tx), m(this.tz)); return o;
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
}
export const newSpot = (): Spot => ({ path: 0, i: 0, f: 0, s: 0, m: 0, d: 0, half: 0, y: 0, nx: 0, ny: 1, nz: 0, yaw: 0, bend: 0, on: 0, surf: 0, left: 0, right: 0 });

export class Track {
  readonly road: Path; readonly paths: Path[]; /** Length of a lap. */ readonly length: number;
  readonly boxes: Place[] = []; readonly buttons: Place[] = [];
  readonly pads: { path: number; s0: number; s1: number; d0: number; d1: number; at: Place }[] = [];
  constructor(readonly def: TrackDef) {
    this.road = new Path(def.road, true, 0); this.length = this.road.length; this.road.from = 0; this.road.to = this.length;
    this.paths = [this.road, ...(def.branches ?? []).map((b, i) => { const p = new Path(b, false, i + 1); p.from = this.road.sOf(b.from); p.to = this.road.sOf(b.to); if (p.to < p.from) p.to += this.length; return p; })];
    for (const b of this.paths.slice(1)) this.settle(b);
    this.mouths();
    for (const r of def.boxes) { const p = this.paths[r.path ?? 0]!, s = p.sOf(r.u), g = r.gap ?? 2.2; for (let i = 0; i < r.n; i++) this.boxes.push(p.point(s, (r.d ?? 0) + (i - (r.n - 1) / 2) * g)); }
    for (const t of def.buttons ?? []) { const p = this.paths[t.path ?? 0]!, s = p.sOf(t.u); for (let i = 0; i < t.n; i++) this.buttons.push(p.point(s + i * (t.step ?? 3), (t.d ?? 0) + ((t.drift ?? 0) * i) / Math.max(1, t.n - 1))); }
    for (const q of def.pads ?? []) { const p = this.paths[q.path ?? 0]!, s = p.sOf(q.u), l = q.len ?? 5, w = q.w ?? 3.4; this.pads.push({ path: q.path ?? 0, s0: s - l / 2, s1: s + l / 2, d0: q.d - w / 2, d1: q.d + w / 2, at: p.point(s, q.d) }); }
  }
  /** Where a branch still overlaps the main road it lies exactly in its surface, with the same banking; after that it goes over to its own shape. Otherwise wheels would feel a step. */
  private settle(b: Path) {
    const t = newSpot(), OUT = 14, w = new Float64Array(b.n), y = new Float64Array(b.n), g = new Float64Array(b.n);
    for (const end of [0, 1]) {
      let free = -1, near = Math.floor((((end ? b.to : b.from) % this.length) / this.road.step));
      for (let k = 0; k < b.n / 2; k++) {
        const i = end ? b.n - 1 - k : k; this.at(this.road, b.x[i]!, b.y[i]!, b.z[i]!, near, t); near = t.i; if (free < 0 && Math.abs(t.d) > t.half + b.half[i]!) free = k;
        const e = free < 0 ? 0 : ((k - free) * b.step) / OUT; if (e >= 1) break; w[i] = 1 - e * e * (3 - 2 * e);
        // Height of the main road's plane here, and its slope towards the branch's right side.
        y[i] = t.y; const h = Math.hypot(b.tx[i]!, b.tz[i]!) || 1; g[i] = -(t.nx * -b.tz[i]! + t.nz * b.tx[i]!) / h / t.ny;
      }
    }
    for (let i = 0; i < b.n; i++) if (w[i]) b.y[i] = b.y[i]! + (y[i]! - b.y[i]!) * w[i]!;
    for (let i = 0; i < b.n; i++) {
      const a = b.wrap(i - 1), c = b.wrap(i + 1), dx = b.x[c]! - b.x[a]!, dy = b.y[c]! - b.y[a]!, dz = b.z[c]! - b.z[a]!, l = Math.hypot(dx, dy, dz) || 1, tx = (b.tx[i] = dx / l), ty = (b.ty[i] = dy / l), tz = (b.tz[i] = dz / l); if (!w[i]) continue;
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
        const i = a.wrap(q);
        for (const side of [-1, 1]) {
          const d = side * (a.half[i]! + 0.6), x = a.x[i]! + a.rx[i]! * d, y = a.y[i]! + a.ry[i]! * d, z = a.z[i]! + a.rz[i]! * d;
          this.at(b, x, y, z, hint(i), t); if (Math.abs(t.d) > t.half + 0.6 || Math.abs(t.y - y) > 2.5 || (!b.closed && (t.s < 0.4 || t.s > b.length - 0.4))) continue;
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
  /** Lap distance of a place on a path. */
  lap(path: number, s: number) { const p = this.paths[path]!; if (!path) return ((s % this.length) + this.length) % this.length; return (p.from + ((p.to - p.from) * s) / p.length) % this.length; }

  private at(p: Path, x: number, y: number, z: number, i: number, o: Spot): Spot {
    // Walk along the samples until the point lies beside the piece between i and i + 1.
    let f = 0; i = p.wrap(Math.floor(i));
    for (let k = 0; k < 40; k++) {
      const j = p.wrap(i + 1), ax = p.x[i]!, az = p.z[i]!; if (j === i) { i = p.wrap(i - 1); f = 1; break; }
      // The two cross lines through the samples are not parallel in a bend: compare the distances to both.
      const a = (x - ax) * p.tx[i]! + (z - az) * p.tz[i]!, b = (p.x[j]! - x) * p.tx[j]! + (p.z[j]! - z) * p.tz[j]!;
      if (a < 0 && b >= 0) { if (!p.closed && i === 0) { f = 0; break; } i = p.wrap(i - 1); f = 1; if (k > 38) break; continue; }
      if (b < 0 && a >= 0) { if (!p.closed && i >= p.n - 2) { f = 1; break; } i = j; f = 0; continue; }
      f = Math.max(0, Math.min(1, a / Math.max(1e-6, a + b))); break;
    }
    const j = p.wrap(i + 1), m = (q: Float64Array) => q[i]! + (q[j]! - q[i]!) * f;
    const cx = m(p.x), cy = m(p.y), cz = m(p.z), rx = m(p.rx), ry = m(p.ry), rz = m(p.rz), l = rx * rx + rz * rz || 1, d = ((x - cx) * rx + (z - cz) * rz) / l, s = (i + f) * p.step, half = m(p.half), near = f < 0.5 ? i : j;
    o.path = p.index; o.i = i; o.f = f; o.s = s; o.m = this.lap(p.index, s); o.d = d; o.half = half; o.bend = m(p.bend); o.yaw = Math.atan2(m(p.tx), m(p.tz)); o.surf = p.surf[near]!;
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
    if (this.paths.length < 2) return o;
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

/** Where a hazard is at a tick (fractions allowed, for smooth pictures). a: swing angle in radians, or the direction of travel. */
export function hazardAt(h: HazardDef, tick: number, o = { x: 0, y: 0, z: 0, a: 0 }) {
  const t = tick / 60 / h.period + (h.phase ?? 0), c = t - Math.floor(t);
  if (h.kind === 'swing') { const a = (h.amp * Math.PI) / 180 * Math.sin(c * 2 * Math.PI), y = (h.yaw * Math.PI) / 180; o.x = h.x + Math.sin(y) * Math.sin(a) * h.len; o.z = h.z + Math.cos(y) * Math.sin(a) * h.len; o.y = h.y - Math.cos(a) * h.len; o.a = a; return o; }
  const P = h.pts, n = h.loop ? P.length : P.length - 1; let q: number;
  if (h.loop) q = c * n; else { const r = Math.min(0.45, h.rest ?? 0), e = c < 0.5 ? c * 2 : 2 - c * 2, g = Math.max(0, Math.min(1, (e - r) / (1 - 2 * r))); q = g * g * (3 - 2 * g) * n; }
  const i = Math.min(n - 1, Math.floor(q)), f = q - i, a = P[i]!, b = P[(i + 1) % P.length]!, s = h.loop || c < 0.5 ? 1 : -1;
  o.x = a[0] + (b[0] - a[0]) * f; o.y = a[1] + (b[1] - a[1]) * f; o.z = a[2] + (b[2] - a[2]) * f; o.a = Math.atan2((b[0] - a[0]) * s, (b[2] - a[2]) * s); return o;
}
