/** Builds the track: orange plastic pieces of about 24 units with rounded rims, grooves and lights; blue connectors and lattice supports; loops with their stands; jumps, pads, discs, signs, the start.
 *  Everything is cut into the pieces of the real toy, which the builder sorts into its squares. */
import * as THREE from 'three';
import { EDGE_MOUTH, EDGE_OPEN, EDGE_VERGE, EDGE_WALL, foot as FOOT, newSpot, onto, type Path, type Track } from '../../../../shared/kart/track.ts';
import { handheld } from '../../device.ts';
import type { RoadStyle, Sweep } from './api.ts';
import { kindNo, Maker, rgb, type Piece } from './geo.ts';

type RGB = [number, number, number]; type V = [number, number, number];
const ID = new THREE.Matrix4(), mul = (c: RGB, k: number): RGB => [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)];
const rnd = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const K = { track: kindNo('track'), plastic: kindNo('plastic'), dark: kindNo('dark'), glow: kindNo('glow'), run: kindNo('run'), gloss: kindNo('gloss'), metal: kindNo('metal'), rubber: kindNo('rubber') };
/** Height of the rims, how far they stand outside the edge of the road, and how thick the floor is. */
export const RIM = 1.04, OUT = 0.55, THICK = 0.36; const DEEP = 0.66;
/** Width of the black and yellow strip at the end of a jump. */ const STRIP = 0.72;
/** Does this ramp take the whole width? Then the track itself rises, otherwise a wedge lies on it. */
const whole = (p: Path, r: Path['ramps'][number]) => { const h = p.half[p.wrap(Math.round(r.b / p.step))]!; return r.d0 <= -h + 0.6 && r.d1 >= h - 0.6; };
/** The track's frame at distance s. lift: a ramp raises it. */
export class Station {
  x = 0; y = 0; z = 0; rx = 0; ry = 0; rz = 0; ux = 0; uy = 1; uz = 0; half = 6; vl = 0; vr = 0; bend = 0; el = 0; er = 0; gap = 0; loop = 0; /** At a fork the floor of a branch begins on the edge of the main road: how far to the right that is, and how high. */ cut = 0; ch = 0;
  constructor(p: Path, readonly s: number) {
    const n = p.n, q = p.closed ? (((s / p.step) % n) + n) % n : Math.max(0, Math.min(n - 1.0001, s / p.step)), i = Math.floor(q), f = q - i, j = p.wrap(i + 1), m = (a: Float64Array) => a[i]! + (a[j]! - a[i]!) * f, k = f < 0.5 ? i : j;
    this.x = m(p.x); this.y = m(p.y); this.z = m(p.z); this.rx = m(p.rx); this.ry = m(p.ry); this.rz = m(p.rz); this.ux = m(p.ux); this.uy = m(p.uy); this.uz = m(p.uz); this.half = m(p.half); this.vl = m(p.vergeL); this.vr = m(p.vergeR); this.bend = m(p.bend); this.el = p.edgeL[k]!; this.er = p.edgeR[k]!; this.gap = p.gap[k]!; this.loop = p.loop[k]!;
    for (const r of p.ramps) { const a = p.closed ? (((s - r.a) % p.length) + p.length) % p.length : s - r.a; if (a >= 0 && a <= r.b - r.a && whole(p, r)) { const h = p.lift(s, 0); this.x += this.ux * h; this.y += this.uy * h; this.z += this.uz * h; } }
  }
  at(d: number, h: number): V { return [this.x + this.rx * d + this.ux * h, this.y + this.ry * d + this.uy * h, this.z + this.rz * d + this.uz * h]; }
  /** Yaw of the direction across the track, in degrees, turned so that +z of a model looks along the track. */ get yaw() { return Math.atan2(this.rz, -this.rx) * 180 / Math.PI; }
}
type Where = (t: Station) => [d: number, h: number];
/** A band along the track between two lines. a is on the left, b on the right when seen from outside, so the face looks outwards. */
function band(m: Maker, st: Station[], a: Where, b: Where, color: (t: Station, k: number) => RGB, kind: number, u0 = 0) {
  let last = -1, lc: RGB | null = null;
  const row = (t: Station, c: RGB) => { const [d0, h0] = a(t), [d1, h1] = b(t), l = Math.hypot(d1 - d0, h1 - h0) || 1, nr = -(h1 - h0) / l, nu = (d1 - d0) / l, nx = t.rx * nr + t.ux * nu, ny = t.ry * nr + t.uy * nu, nz = t.rz * nr + t.uz * nu, flat = Math.abs(nu) > 0.7; const A = m.dot(...t.at(d0, h0), nx, ny, nz, c, kind, t.s + u0, flat ? d0 : h0); m.dot(...t.at(d1, h1), nx, ny, nz, c, kind, t.s + u0, flat ? d1 : h1); return A; };
  for (let k = 0; k < st.length - 1; k++) { const c = color(st[k]!, k); if (last < 0 || c !== lc) { last = row(st[k]!, c); lc = c; } const n = row(st[k + 1]!, c); m.quad(last, last + 1, n + 1, n); last = n; }
}
/** A point of the cross section. e: -1 / 1 = measured outwards from the left / right edge, 0 = a part `a` of the half width, moved by o, -2 / 2 = where the main road ends, on the left / right. k: brightness. */
interface Point { e: number; a: number; o: number; h: number; k: number }
/** Draws a cross section along the track, rounded where its corners are blunt. */
function skin(m: Maker, st: Station[], P: Point[], c: RGB, kind: number, u0: number) {
  const X = P.map((p) => [p.e ? Math.sign(p.e) * (6 + p.o) : p.a * 6 + p.o, p.h] as const), seg = X.slice(1).map((q, i) => { const dx = q[0] - X[i]![0], dh = q[1] - X[i]![1], l = Math.hypot(dx, dh) || 1; return [-dh / l, dx / l, l] as const; });
  // Corners: one vertex where the surface bends softly, two where it has an edge.
  const V: { p: Point; n: [number, number]; v: number }[] = [], first: number[] = []; let v = 0;
  P.forEach((p, i) => { const a = seg[i - 1], b = seg[i]; if (a && b && a[0] * b[0] + a[1] * b[1] > 0.55) { const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y); V.push({ p, n: [x / l, y / l], v }); first[i] = V.length - 1; } else { if (a) V.push({ p, n: [a[0], a[1]], v }); if (b) { V.push({ p, n: [b[0], b[1]], v }); first[i] = V.length - 1; } } if (b) v += b[2]; });
  let last = -1; const n = V.length;
  for (const t of st) {
    let A = 0; V.forEach((q, i) => { const e = q.p.e, C = e === 2 || e === -2, d = C ? t.cut : e ? e * (t.half + (e < 0 ? t.vl : t.vr) + q.p.o) : q.p.a * t.half + q.p.o, id = m.dot(...t.at(d, q.p.h + (C ? t.ch : 0)), t.rx * q.n[0] + t.ux * q.n[1], t.ry * q.n[0] + t.uy * q.n[1], t.rz * q.n[0] + t.uz * q.n[1], q.p.k === 1 ? c : mul(c, q.p.k), kind, t.s + u0, C ? d : q.v - v / 2); if (!i) A = id; });
    if (last >= 0) for (let i = 0; i < P.length - 1; i++) { const a = first[i]!, b = a + 1 < n ? a + 1 : a; m.quad(last + a, last + b, A + b, A + a); } last = A;
  }
}
const pt = (e: number, a: number, o: number, h: number, k = 1): Point => ({ e, a, o, h, k });
const GROOVES = [-0.58, 0.58];
/** The rim from the floor outwards, over the top and down to the underside. */
const RIMS = { full: handheld ? [[-0.24, 0, 1], [-0.03, 0.1, 0.84], [0.04, 0.78, 1], [0.14, 0.98, 1], [0.34, RIM, 1], [OUT, 0.8, 1], [OUT, -DEEP, 0.75], [0.28, -THICK, 0.5]] : [[-0.32, 0, 1], [-0.10, 0.04, 0.84], [0, 0.2, 0.9], [0.04, 0.78, 1], [0.12, 0.96, 1], [0.3, RIM, 1], [0.47, 0.96, 1], [OUT, 0.78, 1], [OUT, 0.12, 0.9], [0.47, 0.05, 0.6], [0.47, -0.3, 0.6], [OUT, -0.37, 0.85], [OUT, -DEEP, 0.7], [0.28, -DEEP, 0.55], [0.28, -THICK, 0.5]], low: [[-0.14, 0, 0.86], [0.04, 0.82, 1], [0.3, RIM, 1], [OUT, 0.82, 1], [OUT, -DEEP, 0.72], [0.28, -THICK, 0.5]], far: [[0, 0, 0.9], [0.05, 0.85, 1], [0.34, RIM, 1], [OUT, 0.8, 0.95], [OUT, -DEEP, 0.7]] } as const;
/** fork: side on which the main road lies, or 0; seen: how many of the two grooves are beside it. */
function section(t: Station, low: boolean, far = false, fork = 0, seen = 2): Point[] {
  const side = (sd: number): Point[] => { const e = sd < 0 ? t.el : t.er; if (sd === fork) return [pt(sd * 2, 0, 0, 0), pt(sd * 2, 0, 0, -THICK, 0.5)]; if (e === EDGE_MOUTH) return [pt(sd, 0, 0, 0), pt(sd, 0, 0, -THICK, 0.5)]; if (e === EDGE_OPEN) return [pt(sd, 0, 0, 0), pt(sd, 0, 0, -THICK, 0.6)]; return (far ? RIMS.far : low ? RIMS.low : RIMS.full).map(([o, h, k]) => pt(sd, 0, o, h, k)); }, L = side(-1).reverse(), R = side(1), mid: Point[] = [];
  // Two fine grooves run along every piece.
  if (!far) for (const g of GROOVES) { if (fork && seen < (g * fork > 0 ? 2 : 1)) continue; if (low) mid.push(pt(0, g, -0.07, 0), pt(0, g, 0, -0.02, 0.72), pt(0, g, 0.07, 0)); else mid.push(pt(0, g, -0.08, 0, 1.04), pt(0, g, -0.025, -0.05, 0.5), pt(0, g, 0.025, -0.05, 0.5), pt(0, g, 0.08, 0, 1.06)); if (g < 0 && !low) mid.push(pt(0, 0, 0, 0)); }
  const all = [...L, ...mid, ...R]; return [...all, { ...L[0]!, k: 0.5 }];
}
/** Distances at which the frame is taken: close together in bends and loops, and exactly at every joint. */
function stops(p: Path, a: number, b: number, extra: number[], coarse: number): Station[] {
  const s = [a, ...extra.filter((e) => e > a + 0.005 && e < b - 0.005), b]; for (let q = Math.ceil(a / p.step) * p.step; q < b; ) { s.push(q); const i = p.wrap(Math.floor(q / p.step)), t = Math.abs(p.bend[i]!), hill = Math.abs(p.ty[p.wrap(i + 2)]! - p.ty[p.wrap(i - 2)]!), twist = Math.abs(p.bank[p.wrap(i + 2)]! - p.bank[p.wrap(i - 2)]!); q += p.step * Math.max(1, Math.round(p.loop[i] || p.loop[p.wrap(i + 2)] ? (coarse > 4 ? 3 : coarse > 2 ? 2 : 1) : coarse * (t > 0.03 || hill > 0.05 || twist > 0.05 ? 1 : t > 0.012 ? 1.5 : 3))); }
  s.sort((x, y) => x - y); const o: number[] = []; for (const q of s) if (!o.length || q - o[o.length - 1]! > 0.008) o.push(q); return o.map((q) => new Station(p, q));
}
/** How fine the near version is: phones have a simpler rim and a few stations less. */ const NEAR = handheld ? 1.7 : 1;
const two = (make: (coarse: number) => Maker | null): Piece | null => { const a = make(NEAR), b = make(2.6); const c = handheld ? make(4.4) : null; return a && b && a.size ? { shape: { full: a.geo, low: b.size ? b.geo : a.geo, far: c?.size ? c.geo : undefined }, m: ID } : null; };
/** A box in the frame of a station: along s0..s1, across d0..d1, up h0..h1. */
function block(m: Maker, p: Path, s0: number, s1: number, d0: number, d1: number, h0: number, h1: number, c: RGB, kind: number, ends = true) {
  const a = new Station(p, s0), b = new Station(p, s1), q = (t: Station, d: number, h: number) => t.at(d, h), F = (w: V[], k = 1) => m.face(w, mul(c, k), kind);
  F([q(a, d0, h1), q(a, d1, h1), q(b, d1, h1), q(b, d0, h1)]); F([q(a, d1, h0), q(a, d0, h0), q(b, d0, h0), q(b, d1, h0)], 0.6); F([q(a, d1, h1), q(a, d1, h0), q(b, d1, h0), q(b, d1, h1)], 0.9); F([q(a, d0, h0), q(a, d0, h1), q(b, d0, h1), q(b, d0, h0)], 0.9);
  if (ends) { F([q(a, d0, h0), q(a, d1, h0), q(a, d1, h1), q(a, d0, h1)], 0.85); F([q(b, d1, h0), q(b, d0, h0), q(b, d0, h1), q(b, d1, h1)], 0.85); }
}
/** A box standing anywhere: middle of its bottom, size, yaw in radians. */
function solid(m: Maker, x: number, y: number, z: number, w: number, h: number, d: number, yaw: number, c: RGB, kind: number, top = 1, lid = true) {
  const S = Math.sin(yaw), C = Math.cos(yaw), q = (a: number, b: number, u: number, k: number): V => [x + (a * C + b * S) * k, y + u, z + (b * C - a * S) * k], W = w / 2, D = d / 2, F = (v: V[], k = 1) => m.face(v, mul(c, k), kind);
  F([q(-W, D, 0, 1), q(W, D, 0, 1), q(W, D, h, top), q(-W, D, h, top)], 0.92); F([q(W, -D, 0, 1), q(-W, -D, 0, 1), q(-W, -D, h, top), q(W, -D, h, top)], 0.85); F([q(W, D, 0, 1), q(W, -D, 0, 1), q(W, -D, h, top), q(W, D, h, top)], 0.88); F([q(-W, -D, 0, 1), q(-W, D, 0, 1), q(-W, D, h, top), q(-W, -D, h, top)], 0.88); if (lid) F([q(-W, D, h, top), q(W, D, h, top), q(W, -D, h, top), q(-W, -D, h, top)]);
}
/** A flat bar from a to b, w wide in the plane with `side`, d deep. */
function bar(m: Maker, a: V, b: V, side: V, w: number, deep: V, d: number, c: RGB, kind: number) {
  const g = (p: V, s: number, t: number): V => [p[0] + side[0] * w * s / 2 + deep[0] * d * t / 2, p[1] + side[1] * w * s / 2 + deep[1] * d * t / 2, p[2] + side[2] * w * s / 2 + deep[2] * d * t / 2], F = (v: V[], k: number) => m.face(v, mul(c, k), kind);
  F([g(a, -1, 1), g(a, 1, 1), g(b, 1, 1), g(b, -1, 1)], 1); F([g(a, 1, -1), g(a, -1, -1), g(b, -1, -1), g(b, 1, -1)], 0.9); F([g(a, 1, 1), g(a, 1, -1), g(b, 1, -1), g(b, 1, 1)], 0.95); F([g(a, -1, -1), g(a, -1, 1), g(b, -1, 1), g(b, -1, -1)], 0.8);
}
/** A lattice leg from the ground (x0, y0, z0) up to (x1, y1, z1). side: direction of its broad face. */
function lattice(low: boolean, far: boolean, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, side: V, w0: number, w1: number, deep: number, c: RGB, foot: RGB): Maker {
  const m = new Maker(), H = Math.hypot(x1 - x0, y1 - y0, z1 - z0) || 1, up: V = [(x1 - x0) / H, (y1 - y0) / H, (z1 - z0) / H], back: V = [side[1] * up[2] - side[2] * up[1], side[2] * up[0] - side[0] * up[2], side[0] * up[1] - side[1] * up[0]], P = (f: number, s: number): V => { const w = (w0 + (w1 - w0) * f) * s; return [x0 + up[0] * H * f + side[0] * w, y0 + up[1] * H * f + side[1] * w, z0 + up[2] * H * f + side[2] * w]; }, yaw = Math.atan2(-side[2], side[0]), k = K.plastic;
  if (far) { bar(m, P(0, 0), P(1, 0), side, (w0 + w1) * 0.42, back, deep, mul(c, 0.8), k); solid(m, x0, y0, z0, w0 + 1.7, 0.4, deep + 1.5, yaw, foot, k); return m; }
  for (const s of [-1, 1]) bar(m, P(0, s * 0.5 - s * 0.06), P(1, s * 0.5 - s * 0.06), side, 0.42, back, deep, c, k);
  if (low) { const q = [P(0.03, -0.42), P(0.03, 0.42), P(0.99, 0.42), P(0.99, -0.42)]; m.face(q, mul(c, 0.5), k); m.face([...q].reverse(), mul(c, 0.5), k); }
  else { const n = Math.max(1, Math.round(H / ((w0 + w1) * 0.5))); for (let i = 0; i < n; i++) { const a = (i + 0.06) / n, b = (i + 0.98) / n; for (const s of [-1, 1]) { const A = P(a, s * 0.4), B = P(b, -s * 0.4), l = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]) || 1, t: V = [(B[0] - A[0]) / l, (B[1] - A[1]) / l, (B[2] - A[2]) / l], across: V = [t[1] * back[2] - t[2] * back[1], t[2] * back[0] - t[0] * back[2], t[0] * back[1] - t[1] * back[0]]; bar(m, A, B, across, 0.3, back, deep * (s > 0 ? 0.5 : 0.44), c, k); } if (i) bar(m, P(i / n, -0.45), P(i / n, 0.45), [-up[0], -up[1], -up[2]], 0.3, back, deep * 0.6, c, k); } }
  // The foot: a plate with a step and two studs.
  solid(m, x0, y0, z0, w0 + 1.7, 0.34, deep + 1.5, yaw, foot, k, 0.96); solid(m, x0, y0 + 0.34, z0, w0 + 0.5, 0.4, deep + 0.5, yaw, c, k, 0.9); if (!low) for (const s of [-1, 1]) solid(m, x0 + side[0] * s * (w0 / 2 + 0.5), y0 + 0.34, z0 + side[2] * s * (w0 / 2 + 0.5), 0.4, 0.16, 0.4, yaw, mul(c, 0.8), k);
  return m;
}
const pair = (make: (low: boolean, far: boolean) => Maker): Piece => ({ shape: { full: make(false, false).geo, low: make(true, false).geo, far: handheld ? make(true, true).geo : undefined }, m: ID });

/** A place where a branch leaves the main road (end 0) or comes back (end 1). sd: on which side. All are distances, on the branch (a, b, g) and on the main road (ma, mb).
 *  a: its outer edge crosses the edge of the main road: one rim goes over into the other. b: the two roads are just so far apart that both rims fit between them: there stands the nose. */
interface Fork { p: Path; main: Path; end: number; sd: number; a: number; b: number; ma: number; mb: number; /** The branch's grooves begin. */ g: number[] }
interface Run { st: Station[]; f: Fork | undefined; seen: number }
const between01 = (q: number, a: number, b: number, L: number) => { const m = (v: number) => ((v % L) + L) % L; return m(q - a) < m(b - a); };
/** Where a point lies on the main road: to the right in units past its edge, seen towards side sd. */
function past(main: Path, t: Station, d: number, sd: number, hint: number) { const [x, y, z] = t.at(d, 0); void y; onto(main, x, z, hint); const j = main.wrap(FOOT.i + 1); return FOOT.d * sd - (main.half[FOOT.i]! + (main.half[j]! - main.half[FOOT.i]!) * FOOT.f); }
function forkOf(main: Path, p: Path, end: number): Fork | null {
  const at = (k: number) => new Station(p, end ? p.length - k : k), max = Math.min(90, p.length / 2), m0 = Math.floor((((end ? p.to : p.from) % main.length) + main.length) % main.length / main.step); let sd = 0, hint = m0;
  for (let k = 0; k < max && !sd; k += 0.5) { const t = at(k); past(main, t, 0, 1, hint); hint = FOOT.i; if (Math.abs(FOOT.d) > main.half[FOOT.i]! + t.half) sd = Math.sign(FOOT.d); } if (!sd) return null;
  const find = (from: number, ok: (t: Station) => boolean) => { let k = from; while (k < max && !ok(at(k))) k += 0.25; let a = Math.max(0, k - 0.25), b = k; for (let i = 0; i < 12; i++) { const c = (a + b) / 2; if (ok(at(c))) b = c; else a = c; } return b; };
  const ka = find(0, (t) => past(main, t, sd * t.half, sd, hint) > 0), ta = at(ka); past(main, ta, sd * ta.half, sd, hint); const ma = FOOT.s, kb = find(ka, (t) => past(main, t, -sd * t.half, sd, hint) > 2 * OUT), tb = at(kb); past(main, tb, -sd * tb.half, sd, hint); const mb = FOOT.s, D = (k: number) => (end ? p.length - k : k), f: Fork = { p, main, end, sd, a: D(ka), b: D(kb), ma, mb, g: [] };
  for (const g of GROOVES) f.g.push(D(find(ka, (t) => (g * t.half - shore(f, t).cut) * sd > 0.13))); return f;
}
/** Fills in where the edge of the main road crosses this station of a branch. */
function shore(f: Fork, t: Station): Station {
  const want = -0.12, h = Math.floor(f.mb / f.main.step); let a = -f.sd * t.half, b = f.sd * t.half, A = past(f.main, t, a, f.sd, h) - want, B = past(f.main, t, b, f.sd, h) - want;
  for (let i = 0; i < 4 && Math.abs(B - A) > 1e-5; i++) { const c = a - (A * (b - a)) / (B - A); a = b; A = B; b = c; B = past(f.main, t, b, f.sd, h) - want; }
  const q = new Station(f.main, FOOT.s), [x, y, z] = q.at(FOOT.d, -0.012), o = t.at(b, 0); t.cut = b; t.ch = (x - o[0]) * t.ux + (y - o[1]) * t.uy + (z - o[2]) * t.uz; return t;
}
/** The round nose between two roads that part, striped as a warning. */
function nose(main: Path, f: Fork, yellow: RGB, black: RGB): Piece {
  const t = new Station(f.p, f.b), q = new Station(main, f.mb), A = q.at(f.sd * q.half, 0), B = t.at(-f.sd * t.half, 0), c: V = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2], R = Math.hypot(A[0] - B[0], A[2] - B[2]) / 2 + 0.02, yaw = Math.atan2(B[0] - A[0], B[2] - A[2]), back = new Station(main, f.mb + (f.end ? 1 : -1)).at(0, 0), mid = q.at(0, 0), dir: V = [back[0] - mid[0], 0, back[2] - mid[2]], s = Math.cos(yaw) * dir[0] - Math.sin(yaw) * dir[2] > 0 ? 1 : -1;
  return pair((low) => { const m = new Maker(), n = low ? 6 : 14, P = [[R, -DEEP], [R, 0.1], [R, 0.42], [R, 0.74], [R * 0.9, 0.93], [R * 0.62, 1.02], [0, RIM + 0.02]] as const, at = (i: number, [r, h]: readonly [number, number]): V => { const g = yaw + s * (i / n) * Math.PI; return [c[0] - Math.sin(g) * r, c[1] + h, c[2] - Math.cos(g) * r]; };
    for (let i = 0; i < n; i++) for (let k = 0; k < P.length - 1; k++) { const v = k === P.length - 2 ? [at(i, P[k]!), at(i + 1, P[k]!), at(i, P[k + 1]!)] : [at(i, P[k]!), at(i + 1, P[k]!), at(i + 1, P[k + 1]!), at(i, P[k + 1]!)]; m.face(s > 0 ? v.reverse() : v, k === 2 || k === 0 ? black : yellow, K.gloss); } return m; });
}

export interface RoadOut { /** One part of the track. */ add(p: Piece): void; /** Top of what stands at (x, z) below y. */ under(x: number, z: number, y: number): number }
export const ORANGE = '#e65e2a', BLUE = '#1f5fd0';
/** A straight piece of track on its own, for the turntable and the winners: along z, its middle at 0, 0, 0. */
export function slab(L: number, half: number, style: RoadStyle, ground: number): Piece[] {
  const n = Math.ceil(L) + 1, step = L / (n - 1), f = (k: (i: number) => number) => Float64Array.from({ length: n }, (_, i) => k(i)), O = f(() => 0), I = f(() => 1), none = new Uint8Array(n).fill(EDGE_WALL);
  const p = { index: 0, n, step, closed: false, length: L, x: O, y: O, z: f((i) => i * step - L / 2), tx: O, ty: O, tz: I, rx: f(() => -1), ry: O, rz: O, ux: O, uy: I, uz: O, half: f(() => half), vergeL: O, vergeR: O, bend: O, bank: O, edgeL: none, edgeR: none, gap: new Uint8Array(n), loop: new Uint8Array(n), loops: [], ramps: [], from: 0, to: 0, def: {}, wrap: (i: number) => Math.max(0, Math.min(n - 1, i)), lift: () => 0 } as unknown as Path;
  const list: Piece[] = []; buildRoad({ paths: [p], road: p, pads: [], length: L } as unknown as Track, style, { add: (q) => { list.push(q); }, under: () => ground }, false); return list;
}
export function buildRoad(track: Track, style: RoadStyle, out: RoadOut, start = true) {
  const main = track.road, spot = newSpot(), base = rgb(style.color ?? ORANGE), blue = rgb(style.blue ?? BLUE), foot = style.foot ? rgb(style.foot) : blue, dash = rgb(style.dash ?? '#eef8ff'), black = rgb('#17181c'), yellow = rgb('#f5bd14'), deepBlue = mul(blue, 0.55), add = out.add;
  const forks = track.paths.slice(1).flatMap((p) => [forkOf(main, p, 0), forkOf(main, p, 1)]).filter((f) => !!f);
  for (const f of forks) add(nose(main, f, yellow, black));
  for (const p of track.paths) {
    const N = Math.max(1, Math.round(p.length / 24)), SEG = p.length / N, joints = Array.from({ length: p.closed ? N : N + 1 }, (_, i) => i * SEG);
    const mine = forks.filter((f) => f.p === p), plain = p.def.edge === 'open' ? EDGE_OPEN : EDGE_WALL;
    /** Where a branch lies on the main road, the main road is enough. */
    const covered = (t: Station) => mine.some((f) => (f.end ? t.s >= f.a : t.s <= f.a));
    /** The fork whose mouth this is: here the branch is only what sticks out beside the main road. */
    const fork = (q: number) => mine.find((f) => (f.end ? q > f.b && q < f.a : q > f.a && q < f.b));
    /** The rim of the main road reaches a little into that of the branch, so that no gap is left at the joint. */ const LAP = 0.45;
    /** Is the rim away here, for the other road? Exact, other than the barrier of the game itself, which opens a little wider. */
    const open = (q: number, sd: number) => (p.index ? mine.some((f) => f.sd !== sd && (f.end ? q > f.b : q < f.b)) : forks.some((f) => f.sd === sd && between01(q, f.end ? f.mb : f.ma + LAP, f.end ? f.ma - LAP : f.mb, p.length)));
    const edges = (t: Station) => { for (const sd of [-1, 1]) { let e = sd < 0 ? t.el : t.er; if (open(t.s, sd)) e = EDGE_MOUTH; else if (e === EDGE_MOUTH) e = plain; if (sd < 0) t.el = e; else t.er = e; } return t; };
    const bare = (s: number, sd: number) => { const t = edges(new Station(p, s)), e = sd < 0 ? t.el : t.er; return e === EDGE_MOUTH || e === EDGE_OPEN || !!t.gap || covered(t); };
    const nearFork = (q: number, room: number) => mine.some((f) => (f.end ? q > f.b - room : q < f.b + room));
    /** How many grooves are free beside the main road. */
    const grooves = (f: Fork, t: Station) => GROOVES.filter((g) => (g * t.half - t.cut) * f.sd > 0.13).length;
    /** Stretches of a piece where the cross section stays the same. */
    const runs = (a: number, b: number, coarse: number, more: number[] = []) => {
      const cut: number[] = [...more], L = p.length; for (const r of p.ramps) for (const e of [r.a, r.b]) for (const q of e === r.b ? [e - STRIP, e - 0.006, e + 0.006] : [e - 0.006, e + 0.006]) for (const w of p.closed ? [q, q + L] : [q]) cut.push(w); for (const f of forks) if (!p.index) for (const q of [f.ma + (f.end ? -LAP : LAP), f.mb]) cut.push(q, q - L, q + L); else if (f.p === p) cut.push(f.a, f.b, ...f.g);
      const key = (t: Station) => { edges(t); if (t.gap || covered(t)) return -1; const f = fork(t.s); return t.el * 4 + t.er + (f ? 16 * (1 + grooves(f, shore(f, t))) : 0); }; let k0 = key(new Station(p, a + 0.25)); for (let s = a + 0.5; s < b; s += 0.5) { const t = new Station(p, s + 0.25), k = key(t); if (k !== k0 && !fork(s) && !(k0 >= 16 || k >= 16)) cut.push(s); k0 = k; }
      const st = stops(p, a, b, cut, fork((a + b) / 2) || fork(a + 1) || fork(b - 1) ? Math.min(coarse, NEAR + 0.6) : coarse), list: Run[] = []; let r: Run | null = null, was = -2;
      for (let i = 0; i < st.length - 1; i++) { const mid = new Station(p, (st[i]!.s + st[i + 1]!.s) / 2), k = key(mid); if (k !== was) r = null; was = k; if (k < 0) continue; const f = fork(mid.s), copy = (q: number) => { const t = Object.assign(new Station(p, q), { el: mid.el, er: mid.er }); return f ? shore(f, t) : t; }; if (!r) list.push((r = { st: [copy(st[i]!.s)], f, seen: f ? grooves(f, mid) : 2 })); r.st.push(copy(st[i + 1]!.s)); }
      return list;
    };
    for (let k = 0; k < N; k++) {
      const a = k * SEG, b = a + SEG, tone = mul(base, 0.965 + rnd(k + p.index * 31) * 0.07), u0 = rnd(k * 3 + p.index) * 37;
      const body = two((coarse) => {
        const m = new Maker(), low = coarse > 2;
        for (const { st, f: F, seen } of runs(a, b, coarse)) {
          const sec = section(st[0]!, low, coarse > 4, F ? -F.sd : 0, seen); skin(m, st, sec, tone, K.track, u0);
          // Open ends: at a jump the whole section is seen, where a rim begins only the rim.
          for (const [t, f] of [[st[0]!, 1], [st[st.length - 1]!, -1]] as const) {
            const gone = new Station(p, t.s - f * 0.3).gap && !F || (!p.closed && (t.s < 0.01 || t.s > p.length - 0.01)); if (gone) { const c: V[] = [t.at(-t.half - 0.3, 0), t.at(t.half + 0.3, 0), t.at(t.half + 0.3, -THICK), t.at(-t.half - 0.3, -THICK)]; m.face(f > 0 ? c.reverse() : c, mul(tone, 0.8), K.track); }
            for (const sd of [-1, 1]) { const e = sd < 0 ? t.el : t.er; if (e === EDGE_MOUTH || e === EDGE_OPEN || !bare(t.s - f * 0.3, sd)) continue; const R = coarse > 4 ? RIMS.far : low ? RIMS.low : RIMS.full, q = R.map(([o, h]) => t.at(sd * (t.half + (sd < 0 ? t.vl : t.vr) + o), h)), g = (f > 0) === (sd > 0); m.face(g ? q : [...q].reverse(), mul(tone, 0.95), K.track); if (!low) { const i = ([[0.1, 0.0], [0.13, 0.74], [0.3, 0.9], [0.46, 0.74], [0.46, 0.0]] as const).map(([o, h]) => { const w = t.at(sd * (t.half + o), h), n = f * -0.012; return [w[0] + (t.ry * t.uz - t.rz * t.uy) * -n, w[1] + (t.rz * t.ux - t.rx * t.uz) * -n, w[2] + (t.rx * t.uy - t.ry * t.ux) * -n] as V; }); m.face(g ? i : [...i].reverse(), mul(tone, 0.35), K.track); } }
          }
          // Lights in the rims: dashes, and one long line through a loop.
          for (const sd of [-1, 1]) { const e = sd < 0 ? st[0]!.el : st[0]!.er; if (e === EDGE_MOUTH || e === EDGE_OPEN) continue; const s0 = st[0]!.s, s1 = st[st.length - 1]!.s, line = !!new Station(p, (s0 + s1) / 2).loop, step = 6, P: Where = (t) => [sd * (t.half + (sd < 0 ? t.vl : t.vr) + 0.018), 0.44], Q: Where = (t) => [sd * (t.half + (sd < 0 ? t.vl : t.vr) + 0.036), 0.7];
            for (let i = Math.floor(s0 / step); i * step < s1; i++) { const x = Math.max(s0, line ? i * step : i * step + 1.7), y = Math.min(s1, line ? (i + 1) * step : i * step + 4.3); if (y - x < 0.6) continue; const r = stops(p, x, y, [], low ? coarse : 1), off = (w: Where): Where => (t) => { const [d, h] = w(t); return [d - sd * (low ? 0.06 : handheld ? 0.05 : 0.02), h]; }; if (sd > 0) band(m, r, off(P), off(Q), () => dash, K.glow); else band(m, r, off(Q), off(P), () => dash, K.glow); } }
          for (const sd of [-1, 1]) { const wide = (t: Station) => (sd < 0 ? t.vl : t.vr); if (!((sd < 0 ? st[0]!.el : st[0]!.er) === EDGE_VERGE)) continue; const i: Where = (t) => [sd * t.half, 0.02], o: Where = (t) => [sd * (t.half + Math.max(0, wide(t) - 0.2)), 0.02]; band(m, st, sd < 0 ? o : i, sd < 0 ? i : o, () => blue, K.rubber); }
        }
        // The seam to the piece before, over floor and rims.
        const t = new Station(p, a), v = new Station(p, a + 0.07); if (!t.gap && !covered(t) && !fork(a)) { const dark = mul(tone, 0.34), L = low ? 0.03 : 0.012, h = t.half - 0.1; m.face([t.at(-h, L), t.at(h, L), v.at(h, L), v.at(-h, L)], dark, K.track); if (coarse < 4) for (const sd of [-1, 1]) if (!bare(a, sd)) { const e = (w: Station, o: number, g: number) => w.at(sd * (w.half + (sd < 0 ? w.vl : w.vr) + o), g), q = [[-0.1, 0.06], [-0.012, 0.25], [0.3, RIM + L], [OUT + L, 0.78], [OUT + L, -DEEP]] as const; for (let i = 0; i < q.length - 1; i++) { const x = q[i]!, y = q[i + 1]!, f = [e(t, x[0], x[1]), e(t, y[0], y[1]), e(v, y[0], y[1]), e(v, x[0], x[1])]; m.face(sd > 0 ? f : f.reverse(), dark, K.track); } } }
        return m;
      }); if (body) add(body);
      // Black and yellow stripes on the rims where the track goes up to a jump.
      const J = p.ramps.find((r) => a < r.b + 1 && b > r.a - 5) ?? null; if (J) add(pair((low) => { const m = new Maker(), UP = handheld ? 0.1 : 0.03; for (const sd of [-1, 1]) for (let s = Math.max(a, J.a - 5), i = Math.round(s / 0.9); s < Math.min(b, J.b); s += 0.9, i++) { const e = Math.min(s + 0.9, J.b - 0.01), t = new Station(p, s), v = new Station(p, e), sl = Math.min(0.7, J.b - 0.02 - e), t1 = new Station(p, s + sl), v1 = new Station(p, e + sl); if (t.gap || bare(s + 0.4, sd) || v.gap) continue; const c = i % 2 ? black : yellow, q = (w: Station, o: number, h: number) => w.at(sd * (w.half + o), h), put = (f: V[]) => m.face(sd > 0 ? f : f.reverse(), c, K.gloss); put([q(t, -UP, 0.14), q(t1, 0.03 - UP, 0.86), q(v1, 0.03 - UP, 0.86), q(v, -UP, 0.14)]); if (!low) put([q(t1, 0.03 - UP, 0.86), q(t1, 0.3, RIM + UP), q(v1, 0.3, RIM + UP), q(v1, 0.03 - UP, 0.86)]); put([q(t1, 0.3, RIM + UP), q(t1, OUT + UP, 0.8), q(v1, OUT + UP, 0.8), q(v1, 0.3, RIM + UP)]); put([q(t1, OUT + UP, 0.8), q(t, OUT + UP, 0.0), q(v, OUT + UP, 0.0), q(v1, OUT + UP, 0.8)]); } return m; }));
    }
    // Blue connectors under the seams. They also hold on in a loop.
    for (const s of joints) { const t = new Station(p, s); if (t.gap || covered(t) || (!p.closed && (s < 3 || s > p.length - 3)) || nearFork(s, 2)) continue; add(pair((low, far) => {
      const m = new Maker(), L = 1.0, s0 = s - L, s1 = s + L; for (const sd of [-1, 1]) { if (bare(s - L, sd) || bare(s + L, sd)) continue; const x = t.half + (sd < 0 ? t.vl : t.vr) + OUT - 0.1, y = x + 0.3; block(m, p, s0, s1, sd < 0 ? -y : x, sd < 0 ? -x : y, -DEEP - 0.25, 0.42, blue, K.plastic); if (!low) { block(m, p, s0 + 0.25, s1 - 0.25, sd < 0 ? -y - 0.14 : y, sd < 0 ? -y : y + 0.14, -DEEP - 0.05, 0.2, mul(blue, 0.92), K.plastic); block(m, p, s0 + 0.1, s0 + 0.5, sd < 0 ? -y : x - 0.2, sd < 0 ? -x + 0.2 : y, 0.42, 0.56, blue, K.plastic); } }
      if (far) return m; const w = t.half + 0.2; block(m, p, s0, s1, -w, w, -DEEP - 0.25, -THICK, mul(blue, 0.9), K.plastic, !low); return m; })); }
    // Supports: under the seams, down to whatever stands there; a little further on when another track is in the way.
    for (const s of joints) for (const e of [0, 4, -4, 8, -8]) {
      const t = new Station(p, s + e); if (t.loop || t.gap || nearFork(t.s, 1)) { if (e === 0 && (t.loop || covered(t))) break; continue; } const top = t.y - DEEP - 0.2; let bad = false;
      for (const q of track.paths) for (let i = 0; i < q.n && !bad; i += 2) if (!(q === p && Math.abs(i * q.step - t.s) < 12) && (q.y[i]! < t.y - 1.2 || q.loop[i]) && Math.hypot(q.x[i]! - t.x, q.z[i]! - t.z) < q.half[i]! + 2.6) bad = true; if (bad) continue;
      const g = out.under(t.x, t.z, top), h = top - g, l = Math.hypot(t.rx, t.rz) || 1, side: V = [t.rx / l, 0, t.rz / l], yaw = Math.atan2(-side[2], side[0]); if (h < 0.12) break;
      if (h < 2.2) add(pair((low) => { const m = new Maker(); solid(m, t.x, g, t.z, t.half * 0.9 + 1.6, Math.min(0.34, h), 3.2, yaw, foot, K.plastic, 0.97); if (h > 0.34) solid(m, t.x, g + 0.34, t.z, t.half * 0.8, h - 0.3, 1.9, yaw, blue, K.plastic, 0.95, !low); return m; }));
      else { const w = Math.min(3.4, 1.9 + h * 0.03); add(pair((low, far) => { const m = lattice(low, far, t.x, g, t.z, t.x, top - 0.5, t.z, side, w, w, 1.15, blue, foot); solid(m, t.x, top - 0.75, t.z, w + 0.5, 0.8, 1.7, yaw, blue, K.plastic, 1.25); return m; })); }
      break;
    }
    // A loop hangs in blue stands on its free sides, with a clamp around the rims.
    for (const l of p.loops) {
      const clamp = (s: number, sides: number[]) => add(pair((low) => { const m = new Maker(), t = new Station(p, s); for (const sd of sides) { const x = t.half + OUT - 0.1, y = x + 0.42; block(m, p, s - 1.3, s + 1.3, sd < 0 ? -y : x, sd < 0 ? -x : y, -DEEP - 0.3, 0.7, blue, K.plastic); if (!low) block(m, p, s - 0.8, s + 0.8, sd < 0 ? -y - 0.2 : y, sd < 0 ? -y : y + 0.2, -DEEP, 0.4, mul(blue, 0.9), K.plastic); } const w = t.half + 0.4; block(m, p, s - 1.3, s + 1.3, -w, w, -DEEP - 0.3, -THICK, mul(blue, 0.9), K.plastic); return m; }));
      const free = Math.sign(l.side) || 1, sAt = (a: number) => l.a + (l.b - l.a) * a; clamp(sAt(0.5), [-1, 1]);
      for (const [q, sd, dir] of [[0.19, -free, 1], [0.81, free, -1]] as const) { const t = new Station(p, sAt(q)); clamp(sAt(q), [-1, 1]); const [x, y, z] = t.at(sd * (t.half + OUT + 0.35), -0.3), ox = -l.tz * sd * 1.6 + l.tx * dir * 2.4, oz = l.tx * sd * 1.6 + l.tz * dir * 2.4, g = out.under(x + ox, z + oz, y - 1); if (y - g < 2) continue; add(pair((low, far) => lattice(low, far, x + ox, g, z + oz, x, y, z, [l.tx, 0, l.tz], 4.6, 2.2, 1.1, blue, foot))); }
    }
    // Ramps on a part of the width: a blue wedge with an arrow.
    // The end of every jump is marked across the track, also where there is no rim to mark.
    // It lies between two rows of corners that the road has in every version (see cut), so it never sinks in.
    for (const r of p.ramps) if (whole(p, r)) { const m = new Maker(), a = new Station(p, r.b - STRIP), b = new Station(p, r.b - 0.006), n = Math.round(b.half * 2 / 0.95), w = (b.half * 2 - 0.1) / n, x = (t: Station, k: number) => 0.05 - t.half + Math.max(0, Math.min(n, k)) * w; for (let i = 0; i <= n; i++) m.face(i < n ? [a.at(x(a, i), 0.075), a.at(x(a, i + 1), 0.075), b.at(x(b, i + 0.5), 0.075), b.at(x(b, i - 0.5), 0.075)] : [a.at(x(a, n), 0.075), b.at(x(b, n), 0.075), b.at(x(b, n - 0.5), 0.075)], i % 2 ? black : yellow, K.gloss); add({ shape: m.shape, m: ID }); }
    for (const r of p.ramps) { if (whole(p, r)) continue; add(pair((low) => { const m = new Maker(), t0 = new Station(p, r.b), d0 = Math.max(-t0.half + 0.1, r.d0), d1 = Math.min(t0.half - 0.1, r.d1), n = low ? 4 : 9, st = Array.from({ length: n + 1 }, (_, i) => new Station(p, r.a + ((r.b - r.a) * i) / n - (i === n ? 0.001 : 0))), h = (t: Station) => 0.03 + p.lift(t.s, (d0 + d1) / 2), e = st[n]!, H = h(e), c = (d0 + d1) / 2, w = d1 - d0;
      band(m, st, (t) => [d0, h(t)], (t) => [d1, h(t)], () => base, K.track); band(m, st, () => [d0, -0.1], (t) => [d0, h(t)], () => blue, K.plastic); band(m, st, (t) => [d1, h(t)], () => [d1, -0.1], () => blue, K.plastic); m.face([e.at(d1, -0.1), e.at(d0, -0.1), e.at(d0, H), e.at(d1, H)], blue, K.plastic); const edge = (x: number, y: number) => { for (let i = 0; i < n; i++) m.face([st[i]!.at(x, h(st[i]!) + 0.03), st[i]!.at(y, h(st[i]!) + 0.03), st[i + 1]!.at(y, h(st[i + 1]!) + 0.03), st[i + 1]!.at(x, h(st[i + 1]!) + 0.03)], i % 2 ? black : yellow, K.gloss); }; edge(d0, d0 + 0.35); edge(d1 - 0.35, d1); void c; void w; return m; })); }
    // Signs with arrows outside the bends, clipped onto the rim.
    for (let s = 4; s < p.length - 2; s += 8.5) { const t = new Station(p, s); if (Math.abs(t.bend) < 0.018 || t.gap || t.loop || covered(t)) continue; const sd = t.bend > 0 ? -1 : 1; if (bare(s - 2, sd) || bare(s + 2, sd) || bare(s, sd)) continue; sign(p, s, sd); }
  }
  /** Seen from the track the arrows point forward. It follows the rim, so it is built from three flat parts. */
  function sign(p: Path, s: number, sd: number) {
    add(pair((low) => {
      const m = new Maker(), L = 2.1, n = low ? 2 : 3, lean = 0.16, e = (u: number, o: number, h: number): V => { const t = new Station(p, s + u); return t.at(sd * (t.half + (sd < 0 ? t.vl : t.vr) + 0.34 + o + (h - RIM) * lean), h); }, q = (u0: number, u1: number, h0: number, h1: number, o: number, c: RGB, kind: number, sl = 0) => { const f = [e(u0, o, h0), e(u0 + sl, o, h1), e(u1 + sl, o, h1), e(u1, o, h0)]; m.face(sd > 0 ? f : f.reverse(), c, kind); };
      const Y0 = 1.3, Y1 = 2.85; for (let i = 0; i < n; i++) { const a = -L + (2 * L * i) / n, b = -L + (2 * L * (i + 1)) / n; q(a, b, Y0, Y1, 0, blue, K.plastic); q(Math.max(a, -L + 0.14), Math.min(b, L - 0.14), Y0 + 0.14, Y1 - 0.14, -0.03, black, K.dark); const back = [e(a, 0.22, Y0), e(b, 0.22, Y0), e(b, 0.22, Y1), e(a, 0.22, Y1)], top = [e(a, 0, Y1), e(a, 0.22, Y1), e(b, 0.22, Y1), e(b, 0, Y1)], bot = [e(a, 0.22, Y0), e(a, 0, Y0), e(b, 0, Y0), e(b, 0.22, Y0)]; for (const f of [back, top, bot]) m.face(sd > 0 ? f : f.reverse(), f === back ? deepBlue : blue, K.plastic); }
      for (const [u, g] of [[-L, 1], [L, -1]] as const) { const f = [e(u, 0, Y0), e(u, 0.22, Y0), e(u, 0.22, Y1), e(u, 0, Y1)]; m.face((g > 0) === (sd > 0) ? f : f.reverse(), blue, K.plastic); }
      const mid = (Y0 + Y1) / 2, amber = rgb('#a86a08'); for (let i = 0; i < 4; i++) { const u = -L + 0.36 + i * 0.9; q(u, u + 0.42, Y0 + 0.26, mid, low ? -0.16 : -0.08, amber, K.glow, 0.42); q(u + 0.42, u + 0.84, mid, Y1 - 0.26, low ? -0.16 : -0.08, amber, K.glow, -0.42); }
      if (!low) for (const u of [-1.2, 1.2]) { const t = new Station(p, s + u), x = t.half + (sd < 0 ? t.vl : t.vr) + 0.36; block(m, p, s + u - 0.2, s + u + 0.2, sd < 0 ? -x - 0.28 : x, sd < 0 ? -x : x + 0.28, 0.2, Y0 + 0.1, deepBlue, K.plastic); }
      return m;
    }));
  }
  /** Something flat on the track: corners as distance and place to the right. */
  const flat = (m: Maker, p: Path, pts: [number, number][], h: number, c: RGB, kind: number, u?: number[]) => { const f = pts.map(([s, d]) => { const t = new Station(p, s); return t.at(d, h + (p.ramps.length && Math.abs(t.half) > 0 ? 0 : 0)); }); m.face(f, c, kind); void u; };
  // Blue discs pressed into the floor, a large one and two small ones, over some seams.
  if (style.discs !== false) for (const p of track.paths) { const N = Math.max(1, Math.round(p.length / 24)), SEG = p.length / N; for (let k = 2; k < N - 1; k += 3) {
    const s = k * SEG + 0.5, half = new Station(p, s).half, sd = rnd(k + p.index * 7) < 0.5 ? -1 : 1; if ([-7, -3, 0, 3, 7].some((e) => { const t = new Station(p, s + e); return t.gap || t.loop || Math.abs(t.bend) > 0.05 || (p.index > 0 && (s < 30 || s > p.length - 30)); }) || p.ramps.some((r) => s > r.a - 9 && s < r.b + 7) || track.pads.some((q) => q.path === p.index && q.s0 < s + 6 && q.s1 > s - 6)) continue;
    add(pair((low) => { const m = new Maker(), disc = (s0: number, d0: number, r: number) => { const n = low ? 12 : 26, h = low ? 0.06 : handheld ? 0.05 : 0.022, at = (k: number, g: number, e: number) => { const t = new Station(p, s0 + Math.cos(g) * r * k); return { t, w: t.at(d0 + Math.sin(g) * r * k, h + e) }; }, rings: [number, number, RGB, number][] = low ? [[1, 0, deepBlue, 0], [0.9, 0, blue, 0]] : [[1, -0.008, deepBlue, 0], [0.94, 0, deepBlue, 0], [0.935, 0, mul(blue, 1.25), -0.5], [0.86, 0, blue, -0.12]], O = new Station(p, s0), c = m.dot(...O.at(d0, h), O.ux, O.uy, O.uz, blue, K.plastic, 0, 0), id = rings.map(([k, e, col, tip]) => Array.from({ length: n }, (_, i) => { const g = (i / n) * Math.PI * 2, { t, w } = at(k, g, e), a = tip * Math.sin(g); return m.dot(...w, t.ux + t.rx * a, t.uy + t.ry * a, t.uz + t.rz * a, col, K.plastic, Math.cos(g) * r * k, Math.sin(g) * r * k); })); for (let i = 0; i < n; i++) { const j = (i + 1) % n; for (let q = 0; q < id.length - 1; q++) m.quad(id[q]![i]!, id[q + 1]![i]!, id[q + 1]![j]!, id[q]![j]!); m.tri(id[id.length - 1]![i]!, c, id[id.length - 1]![j]!); } }; const R = Math.min(2.1, half * 0.36); disc(s, sd * half * 0.28, R); disc(s + R + 1.3, sd * half * 0.28 + sd * 0.9, 0.62); disc(s - R - 1.2, sd * half * 0.28 - sd * 1.2, 0.8); return m; }));
  } }
  // Pads: a dark plate with glowing arrows that run forward; or the ground plates of two wheels.
  const HUES = [['#e89a10', '#e89a10', '#2fb8e6'], ['#25a8e0', '#25a8e0', '#25a8e0'], ['#d52fa0', '#d52fa0', '#25a8e0']] as const;
  track.pads.forEach((q, i) => {
    const p = track.paths[q.path]!, w = q.d1 - q.d0, c = (q.d0 + q.d1) / 2, L = q.s1 - q.s0, set = HUES[i % 3]!;
    if (q.wheels) { add(pair(() => { const m = new Maker(), grey = rgb('#4c5058'); for (const sd of [-1, 1]) { const x = c + sd * (w / 2), y = x + sd * 1.7, mid = (q.s0 + q.s1) / 2, a = Math.min(x, y), b = Math.max(x, y); block(m, p, mid - 2.1, mid + 2.1, a, b, 0, 0.5, grey, K.plastic); block(m, p, mid - 1.1, mid + 1.1, sd < 0 ? a - 0.1 : b - 0.35, sd < 0 ? a + 0.35 : b + 0.1, 0.5, 2.1, mul(grey, 0.8), K.plastic); } return m; })); return; }
    add(pair((low) => {
      const m = new Maker(), Z = low ? 0.06 : handheld ? 0.05 : 0.025, plate = Array.from({ length: 4 }, (_, k) => new Station(p, q.s0 - 0.3 + ((L + 0.6) * k) / 3)); band(m, plate, () => [q.d0 - 0.2, Z], () => [q.d1 + 0.2, Z], () => black, K.dark); for (const sd of [-1, 1]) { const x = c + sd * (w / 2 + 0.06); band(m, plate, () => [x - 0.07, Z + 0.015], () => [x + 0.07, Z + 0.015], () => rgb('#1f9fc9'), K.glow); }
      const n = Math.max(2, Math.round(L / 1.45)), g = L / n; for (let k = 0; k < n; k++) { const s = q.s0 + 0.12 + k * g, tip = g * 0.72, len = g * 0.5, col = rgb(set[Math.min(2, Math.floor((k / n) * 3))]!), W = w / 2 - 0.3; for (const sd of [-1, 1]) { const at = (u: number, d: number) => { const t = new Station(p, u); return [t, t.at(c + d, Z + 0.02)] as const; }, v = [at(s, sd * W), at(s + len, sd * W), at(s + tip + len, 0), at(s + tip, 0)], id = v.map(([t, x], j) => m.dot(...x, t.ux, t.uy, t.uz, col, K.run, (k + (j > 1 ? 0.3 : 0)) / n, 0)); if (sd < 0) m.quad(id[0]!, id[3]!, id[2]!, id[1]!); else m.quad(id[0]!, id[1]!, id[2]!, id[3]!); } }
      return m;
    }));
  });
  // Start: checks across the track, brackets for the six places, and the gate.
  if (start) { const m = new Maker(), h = main.half[0]!, n = Math.round(h * 2 / 0.95), white = rgb('#f2f2ee'); for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) { const a = r * 0.95 - 0.5, d0 = -h + (2 * h * i) / n, d1 = -h + (2 * h * (i + 1)) / n; flat(m, main, [[a, d0], [a, d1], [a + 0.95, d1], [a + 0.95, d0]], 0.03, (i + r) % 2 ? black : white, K.gloss); }
    for (let g = 0; g < 6; g++) { const q = track.grid(g), s = q.m, d = track.probe(q.x, q.y, q.z, 0, Math.floor(s / main.step), spot).d, L = (u0: number, u1: number, d0: number, d1: number) => flat(m, main, [[s + u0, d + d0], [s + u0, d + d1], [s + u1, d + d1], [s + u1, d + d0]], 0.03, white, K.gloss); L(1.45, 1.6, -1, 1); L(0.5, 1.5, -1, -0.86); L(0.5, 1.5, 0.86, 1); } add({ shape: m.shape, m: ID });
    add(pair((low) => gate(main, low, base, blue, foot, out.under)));
  }
}
/** Where the six lamps of the start gate hang: across, up; distance along the track. */
export const LAMPS_AT = { s: 1.2, z: -0.62, h: 8.15, d: (half: number) => [-2.5, -1.5, -0.5].map((q) => q * Math.min(2.1, half * 0.3)) };
function gate(p: Path, low: boolean, orange: RGB, blue: RGB, foot: RGB, under: RoadOut['under']): Maker {
  const m = new Maker(), t = new Station(p, LAMPS_AT.s), black = rgb('#17181c'), white = rgb('#f2f2ee'), x = t.half + 1.9, H = 7.1, s = LAMPS_AT.s, l = Math.hypot(t.rx, t.rz) || 1, side: V = [t.rx / l, 0, t.rz / l];
  for (const sd of [-1, 1]) { const [X, Y, Z] = t.at(sd * x, H), g = under(X, Z, t.y + 1), q = lattice(low, false, X, g, Z, X, Y, Z, side, 1.7, 1.5, 1.3, blue, foot); m.take(q); block(m, p, s - 0.8, s + 0.8, sd * x - 1.05, sd * x + 1.05, H - 0.1, H + 2.5, orange, K.track); }
  block(m, p, s - 0.55, s + 0.55, -x + 1, x - 1, H + 0.1, H + 2.3, black, K.dark); const w = x - 1.1, n = Math.round((w * 2) / 0.62);
  // Checks above and below on both faces.
  for (const [f, o] of [[-1, -0.57], [1, 0.57]] as const) { const v = new Station(p, s + o); for (let i = 0; i < n; i++) for (let r = 0; r < 2; r++) { const a = -w + (2 * w * i) / n, b = -w + (2 * w * (i + 1)) / n; for (const y of [H + 0.14, H + 1.78]) { const c: V[] = [v.at(a, y + r * 0.24), v.at(b, y + r * 0.24), v.at(b, y + r * 0.24 + 0.24), v.at(a, y + r * 0.24 + 0.24)]; if ((i + r) % 2) m.face(f < 0 ? c : c.reverse(), white, K.gloss); } } }
  return m;
}

/** A place on the straight line between two stations, which is where the drawn road lies. */
function between(p: Path, a: Station, b: Station, s: number): Station { const t = new Station(p, s), f = (s - a.s) / (b.s - a.s || 1); for (const k of ['x', 'y', 'z', 'rx', 'ry', 'rz', 'ux', 'uy', 'uz', 'half', 'vl', 'vr'] as const) t[k] = a[k] + (b[k] - a[k]) * f; return t; }
/** The road's own stations from x to e, which lie in one piece of 20 units, and more at `extra`. What is drawn with them fits the road exactly and never sinks into it. */
function along(p: Path, x: number, e: number, extra: number[], coarse: number): Station[] {
  const a = Math.floor(x / 20 + 1e-6) * 20, grid = stops(p, a, Math.min(p.length, a + 20), [], coarse), o: Station[] = [], want = [x, ...extra.filter((q) => q > x + 0.03 && q < e - 0.03), e];
  for (let i = 0; i < grid.length - 1; i++) { const g = grid[i]!, h = grid[i + 1]!; for (const q of want) if (q >= g.s - 1e-6 && (q < h.s - 1e-6 || i === grid.length - 2)) o.push(between(p, g, h, q)); if (h.s > x + 0.03 && h.s < e - 0.03) o.push(h); }
  return o.sort((q, w) => q.s - w.s).filter((q, i, l) => !i || q.s - l[i - 1]!.s > 0.02);
}
/** A profile drawn along the road, for rails, ropes, ditches ... */
export function sweep(track: Track, o: Sweep, out: (p: Piece) => void) {
  const p = track.paths[o.path ?? 0]!, a = p.sOf(o.from), b0 = p.sOf(o.to), b = p.closed && b0 <= a ? b0 + p.length : b0, k = kindNo(o.kind), c1 = rgb(o.color), c2 = o.color2 ? rgb(o.color2) : c1, area = o.profile.reduce((s, q, i) => { const n = o.profile[(i + 1) % o.profile.length]!; return s + q[0] * n[1] - n[0] * q[1]; }, 0), prof = area > 0 ? o.profile : [...o.profile].reverse(), sides = o.d !== undefined ? [1] : o.side === 'L' ? [-1] : o.side === 'R' ? [1] : [-1, 1];
  const parts: [number, number][] = []; for (let x = a; x < b - 0.01; ) { const L = p.length, base = p.closed && x >= L - 0.01 ? L : 0, y = x - base, e = Math.min(b - base, L, (Math.floor(y / 20 + 1e-6) + 1) * 20); parts.push([y, e]); x = e + base; }
  for (const sd of sides) for (const [x, e] of parts) { const ok = (t: Station) => !o.only || (sd < 0 ? t.el : t.er) === (o.only === 'wall' ? 0 : o.only === 'verge' ? EDGE_VERGE : EDGE_OPEN); const piece = two((coarse) => { const m = new Maker(), all = along(p, x, e, o.every ? Array.from({ length: Math.ceil((e - x) / o.every) + 1 }, (_, i) => (Math.floor(x / o.every!) + i) * o.every!) : [], coarse); let r: Station[] = []; const flush = () => { if (r.length > 1) for (let i = 0; i < prof.length - (o.open ? 1 : 0); i++) { const q = prof[i]!, w = prof[(i + 1) % prof.length]!, D = (t: Station) => (o.d !== undefined ? o.d : t.half + (sd < 0 ? t.vl : t.vr) + (o.off ?? 0)), A: Where = (t) => [sd * (D(t) + q[0]), q[1]], C: Where = (t) => [sd * (D(t) + w[0]), w[1]], c = (t: Station) => (o.every && Math.floor(t.s / o.every + 0.01) % 2 ? c2 : c1); if (sd > 0) band(m, r, C, A, c, k); else band(m, r, A, C, c, k); } r = []; }; for (const t of all) { if (ok(t) && !(t.gap && !o.off)) r.push(t); else flush(); } flush(); return m; }); if (piece) out(piece); }
}
