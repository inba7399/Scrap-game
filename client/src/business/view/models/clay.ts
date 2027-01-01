/** Clay: simple shapes with colours on their corners, pressed together into one geometry. Everything in the 3D picture is made of it, and everything shares the one material `toy`. */
import * as THREE from 'three';

export type V3 = readonly [number, number, number]; export type V2 = readonly [number, number];
/** Linear red, green, blue, and how rough (0 a mirror ... 1 chalk; 2 more: metal). */
export type Ink = readonly [number, number, number, number];
/** A colour everywhere, or by place (before it is moved) and by the two numbers of the surface. */
export type Dye = Ink | ((x: number, y: number, z: number, u: number, v: number) => Ink);
const tmp = new THREE.Color();
export const ink = (hex: string, rough = 0.5, metal = false): Ink => { tmp.set(hex); return [tmp.r, tmp.g, tmp.b, rough + (metal ? 2 : 0)]; };
export const mix = (a: Ink, b: Ink, t: number): Ink => { const k = Math.min(1, Math.max(0, t)); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k]; };
/** The colour of a player as cloth: a bit softer than on paper, above all green and blue. */
export const fabric = (hex: string, rough = 0.5): Ink => { const q = { h: 0, s: 0, l: 0 }; tmp.set(hex).getHSL(q, THREE.SRGBColorSpace); const cool = smooth(0.2, 0.3, q.h); tmp.setHSL(q.h, q.s * (0.97 - 0.14 * cool), q.l * (1 + 0.02 * cool), THREE.SRGBColorSpace); return [tmp.r, tmp.g, tmp.b, rough]; };
const WHITE: Ink = [1, 1, 1, 0.5], BLACK: Ink = [0.01, 0.008, 0.012, 0.5];
export const lighter = (a: Ink, t: number): Ink => { const q = mix(a, WHITE, t); return [q[0], q[1], q[2], a[3]]; };
export const darker = (a: Ink, t: number): Ink => { const q = mix(a, BLACK, t); return [q[0], q[1], q[2], a[3]]; };
export const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const DEG = Math.PI / 180;

/** Place, turn (degrees, x then y then z) and size of something. */
export interface Put { p?: V3; r?: V3; s?: V3 | number }
/** A ring of a lofted shape: height, half width, half depth, middle, and how square it is (2 round, 6 nearly a box). */
export interface Ring { y: number; x: number; z: number; cx?: number; cz?: number; q?: number }
/** A surface to draw on: place for a turn to the side and a height, both in degrees. */
export type Skin = (yaw: number, lat: number) => V3;

const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), E = new THREE.Euler(), Q = new THREE.Quaternion(), S = new THREE.Vector3();
const matrix = (o: Put) => { const r = o.r ?? [0, 0, 0], s = o.s ?? 1; return new THREE.Matrix4().compose(A.set(...(o.p ?? [0, 0, 0] as const)), Q.setFromEuler(E.set(r[0] * DEG, r[1] * DEG, r[2] * DEG, 'YXZ')), typeof s === 'number' ? S.set(s, s, s) : S.set(...s)); };

export class Clay {
  pos: number[] = []; nor: number[] = []; col: number[] = []; idx: number[] = []; bon: number[] = [];
  /** Moving part the next shapes belong to. */ bone = 0;
  private m = new THREE.Matrix4(); private nm = new THREE.Matrix3(); private flip = false;
  /** fine: more corners, for big pictures. */ constructor(readonly fine = 1) { }
  /** Everything made inside `f` is moved like this. */
  at(o: Put, f: () => void): this { const keep = this.m; this.use(keep.clone().multiply(matrix(o))); f(); this.use(keep); return this; }
  private use(m: THREE.Matrix4) { this.m = m; this.nm.getNormalMatrix(m); this.flip = m.determinant() < 0; }
  private n(k: number) { return Math.max(3, Math.round(k * this.fine)); }
  private vert(x: number, y: number, z: number, nx: number, ny: number, nz: number, c: Ink): number {
    A.set(x, y, z).applyMatrix4(this.m); B.set(nx, ny, nz).applyMatrix3(this.nm).normalize(); this.pos.push(A.x, A.y, A.z); this.nor.push(B.x, B.y, B.z); this.col.push(...c); this.bon.push(this.bone); return this.pos.length / 3 - 1;
  }
  private tri(a: number, b: number, c: number) { if (this.flip) this.idx.push(a, c, b); else this.idx.push(a, b, c); }

  /** Any surface: u runs to the right (or around), v up. */
  skin(nu: number, nv: number, round: boolean, f: (u: number, v: number) => V3, dye: Dye, back = false): this {
    const cols = round ? nu : nu + 1, p: number[] = [], n = new Float32Array(cols * (nv + 1) * 3);
    for (let j = 0; j <= nv; j++) for (let i = 0; i < cols; i++) p.push(...f(i / nu, j / nv));
    const at = (i: number, j: number) => j * cols + (round ? i % nu : i), t: number[] = [];
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
      for (const [q, r, s] of [[a, b, c], [a, c, d]] as const) {
        A.fromArray(p, q * 3); B.fromArray(p, r * 3).sub(A); C.fromArray(p, s * 3).sub(A); B.cross(C); if (B.lengthSq() < 1e-16) continue;
        if (back) { B.negate(); t.push(q, s, r); } else t.push(q, r, s);
        for (const k of [q, r, s]) { n[k * 3]! += B.x; n[k * 3 + 1]! += B.y; n[k * 3 + 2]! += B.z; }
      }
    }
    // Where a whole row is one point (the poles) the corners share their direction.
    for (const j of [0, nv]) {
      const o = j * cols; let one = true;
      for (let i = 1; i < cols && one; i++) one = Math.abs(p[(o + i) * 3]! - p[o * 3]!) + Math.abs(p[(o + i) * 3 + 1]! - p[o * 3 + 1]!) + Math.abs(p[(o + i) * 3 + 2]! - p[o * 3 + 2]!) < 1e-6;
      if (one) for (let c = 0; c < 3; c++) { let s = 0; for (let i = 0; i < cols; i++) s += n[(o + i) * 3 + c]!; for (let i = 0; i < cols; i++) n[(o + i) * 3 + c] = s; }
    }
    const base = this.pos.length / 3;
    for (let j = 0, k = 0; j <= nv; j++) for (let i = 0; i < cols; i++, k++) { const x = p[k * 3]!, y = p[k * 3 + 1]!, z = p[k * 3 + 2]!; this.vert(x, y, z, n[k * 3]!, n[k * 3 + 1]!, n[k * 3 + 2]!, typeof dye === 'function' ? dye(x, y, z, i / nu, j / nv) : dye); }
    for (let i = 0; i < t.length; i += 3) this.tri(base + t[i]!, base + t[i + 1]!, base + t[i + 2]!);
    return this;
  }
  /** An egg. low: cut flat below this height (of its own middle). */
  ball(p: V3, r: V3 | number, dye: Dye, o: { nu?: number; nv?: number; turn?: V3; low?: number } = {}): this {
    const [a, b, c] = typeof r === 'number' ? [r, r, r] as const : r, low = o.low ?? -9;
    return this.at({ p, r: o.turn }, () => this.skin(this.n(o.nu ?? 12), this.n(o.nv ?? 8), true, (u, v) => { const h = (v - 0.5) * Math.PI, k = Math.cos(h), y = u * Math.PI * 2; return [Math.sin(y) * k * a, Math.max(low, Math.sin(h) * b), Math.cos(y) * k * c]; }, dye));
  }
  /** Rings on top of each other, rounded between them. from..to: degrees around (0 = front), for something open. */
  loft(rings: readonly Ring[], dye: Dye, o: { nu?: number; steps?: number; from?: number; to?: number; back?: boolean } = {}): this {
    const full = o.from === undefined, nv = (rings.length - 1) * Math.max(1, Math.round((o.steps ?? 2) * Math.min(this.fine, 2))), pick = (k: 'y' | 'x' | 'z' | 'cx' | 'cz' | 'q', d: number, t: number) => spline(rings.map((g) => g[k] ?? d), t);
    return this.skin(this.n(o.nu ?? 16), nv, full, (u, v) => {
      const t = v * (rings.length - 1), a = (full ? u * 360 : o.from! + (o.to! - o.from!) * u) * DEG, q = pick('q', 2, t), s = Math.sin(a), c = Math.cos(a), k = q === 2 ? 1 : (Math.abs(s) ** q + Math.abs(c) ** q) ** (-1 / q);
      return [pick('cx', 0, t) + s * k * Math.max(0, pick('x', 0, t)), pick('y', 0, t), pick('cz', 0, t) + c * k * Math.max(0, pick('z', 0, t))];
    }, dye, o.back);
  }
  /** A bent rod through points, with its thickness at each of them; flat: how thick it is across. Round ends. */
  tube(pts: readonly V3[], r: number | readonly number[], dye: Dye, o: { nu?: number; steps?: number; flat?: number; up?: V3; loop?: boolean } = {}): this {
    const curve = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q)), !!o.loop, 'centripetal'), body = (pts.length - (o.loop ? 0 : 1)) * Math.max(1, Math.round((o.steps ?? 3) * Math.min(this.fine, 2))), caps = o.loop ? 0 : 2, nv = body + caps * 2;
    const rad = (t: number) => (typeof r === 'number' ? r : spline(r, t * (r.length - 1))), spots: { c: THREE.Vector3; x: THREE.Vector3; y: THREE.Vector3; r: number }[] = [], X = new THREE.Vector3(...(o.up ?? [0, 0, 1] as const)); let prev: THREE.Vector3 | null = null;
    for (let j = 0; j <= nv; j++) {
      const f = Math.min(1, Math.max(0, (j - caps) / body)), t = curve.getTangent(f).normalize(), c = curve.getPoint(f); if (prev) X.applyQuaternion(Q.setFromUnitVectors(prev, t));
      X.addScaledVector(t, -X.dot(t)); if (X.lengthSq() < 1e-6) X.set(1, 0, 0).addScaledVector(t, -t.x); X.normalize(); prev = t;
      const e = (j < caps ? j - caps : j > nv - caps ? j - nv + caps : 0) / (caps || 1) * Math.PI / 2, R = rad(f); spots.push({ c: c.addScaledVector(t, Math.sin(e) * R * 0.9), x: X.clone(), y: new THREE.Vector3().crossVectors(t, X), r: R * Math.cos(e) });
    }
    return this.skin(this.n(o.nu ?? 6), nv, true, (u, v) => { const s = spots[Math.round(v * nv)]!, a = u * Math.PI * 2, k = Math.cos(a) * s.r * (o.flat ?? 1), l = Math.sin(a) * s.r; return [s.c.x + s.x.x * k + s.y.x * l, s.c.y + s.x.y * k + s.y.y * l, s.c.z + s.x.z * k + s.y.z * l]; }, dye);
  }
  /** A turned shape: [radius, height] from the bottom up (outer side). Sharp where it bends much. */
  turn(line: readonly V2[], dye: Dye, o: { nu?: number; sharp?: number } = {}): this {
    const nu = this.n(o.nu ?? 20), dir = line.slice(1).map((q, i) => Math.atan2(q[1] - line[i]![1], q[0] - line[i]![0]));
    for (let i = 0, a = 0; i < dir.length; i++) {
      const d = i + 1 < dir.length ? dir[i + 1]! - dir[i]! : 9; if (i + 1 < dir.length && Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) <= (o.sharp ?? 40) * DEG) continue;
      const part = line.slice(a, i + 2), n = part.length - 1; a = i + 1; this.skin(nu, n, true, (u, v) => { const q = part[Math.round(v * n)]!, w = u * Math.PI * 2; return [Math.sin(w) * q[0], q[1], Math.cos(w) * q[0]]; }, dye);
    }
    return this;
  }
  /** A block with soft edges (they only look round, which is cheap). open: leaves out sides nobody sees, any of 'XYZ' (small letter: the minus side). */
  box(p: V3, size: V3, r: number, dye: Dye, o: { turn?: V3; open?: string } = {}): this {
    const h = [size[0] / 2, size[1] / 2, size[2] / 2], e = Math.min(r, h[0]! * 0.98, h[1]! * 0.98, h[2]! * 0.98), id: number[] = [], sign = (k: number) => [k & 4 ? 1 : -1, k & 2 ? 1 : -1, k & 1 ? 1 : -1];
    const gone = (a: number, s: number) => { const l = 'xyz'[a]!; return !!o.open && o.open.includes(s < 0 ? l : l.toUpperCase()); };
    return this.at({ p, r: o.turn }, () => {
      for (let a = 0; a < 3; a++) for (let k = 0; k < 8; k++) { const s = sign(k), q = s.map((w, c) => w * (h[c]! - (c === a ? 0 : e))), n = [0, 0, 0]; n[a] = s[a]!; id[a * 8 + k] = this.vert(q[0]!, q[1]!, q[2]!, n[0]!, n[1]!, n[2]!, typeof dye === 'function' ? dye(q[0]!, q[1]!, q[2]!, 0, 0) : dye); }
      // The corner that belongs to side `a`; its signs along the three directions.
      const at = (a: number, set: readonly (readonly [number, number])[]) => { const g = [0, 0, 0]; for (const [c, s] of set) g[c] = s; return id[a * 8 + (g[0]! > 0 ? 4 : 0) + (g[1]! > 0 ? 2 : 0) + (g[2]! > 0 ? 1 : 0)]!; };
      const face = (...v: number[]) => {
        const P = (i: number, t: THREE.Vector3) => t.fromArray(this.pos, i * 3); P(v[0]!, A); P(v[1]!, B).sub(A); P(v[2]!, C).sub(A); B.cross(C); let d = 0; for (const i of v) d += B.x * this.nor[i * 3]! + B.y * this.nor[i * 3 + 1]! + B.z * this.nor[i * 3 + 2]!;
        const w = d < 0 ? [v[0]!, ...v.slice(1).reverse()] : v; for (let i = 1; i + 1 < w.length; i++) this.idx.push(w[0]!, w[i]!, w[i + 1]!);
      };
      for (let a = 0; a < 3; a++) {
        const b = (a + 1) % 3, c = (a + 2) % 3;
        for (const s of [-1, 1]) if (!gone(a, s)) face(at(a, [[a, s], [b, -1], [c, -1]]), at(a, [[a, s], [b, 1], [c, -1]]), at(a, [[a, s], [b, 1], [c, 1]]), at(a, [[a, s], [b, -1], [c, 1]]));
        for (const s of [-1, 1]) for (const t of [-1, 1]) if (!gone(b, s) && !gone(c, t)) face(at(b, [[a, -1], [b, s], [c, t]]), at(b, [[a, 1], [b, s], [c, t]]), at(c, [[a, 1], [b, s], [c, t]]), at(c, [[a, -1], [b, s], [c, t]]));
      }
      for (let k = 0; k < 8; k++) if (!sign(k).some((w, a) => gone(a, w))) face(id[k]!, id[8 + k]!, id[16 + k]!);
    });
  }
  /** A block that is really round at its edges, for what is seen big. */
  pillow(p: V3, size: V3, r: number, dye: Dye, o: { turn?: V3; steps?: number } = {}): this {
    const h = [size[0] / 2, size[1] / 2, size[2] / 2], R = Math.min(r, ...h), k = Math.max(1, Math.round((o.steps ?? 2) * this.fine)), line = [...Array.from({ length: k + 1 }, (_, i) => [-1, Math.tan((1 - i / k) * Math.PI / 4)] as const), ...Array.from({ length: k + 1 }, (_, i) => [1, Math.tan(i / k * Math.PI / 4)] as const)], n = line.length;
    return this.at({ p, r: o.turn }, () => {
      for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
        const b = (a + 1) % 3, c = (a + 2) % 3, base = this.pos.length / 3;
        for (const [t, f] of line) for (const [u, g] of line) { const d = [0, 0, 0]; d[a] = s; d[b] = t * f; d[c] = u * g; const l = Math.hypot(d[0]!, d[1]!, d[2]!), q = [0, 0, 0]; q[a] = s * (h[a]! - R); q[b] = t * (h[b]! - R); q[c] = u * (h[c]! - R); for (let i = 0; i < 3; i++) { d[i]! /= l; q[i]! += d[i]! * R; } this.vert(q[0]!, q[1]!, q[2]!, d[0]!, d[1]!, d[2]!, typeof dye === 'function' ? dye(q[0]!, q[1]!, q[2]!, 0, 0) : dye); }
        for (let i = 0; i + 1 < n; i++) for (let j = 0; j + 1 < n; j++) { const e = base + i * n + j; if (s > 0) { this.tri(e, e + n, e + n + 1); this.tri(e, e + n + 1, e + 1); } else { this.tri(e, e + n + 1, e + n); this.tri(e, e + 1, e + n + 1); } }
      }
    });
  }
  /** Only the front of a flat shape, for what is seen very small. */
  sheet(line: readonly V2[], z: number, dye: Ink): this { const base = line.map((q) => this.vert(q[0], q[1], z, 0, 0, 1, dye)), l = line.map((q) => new THREE.Vector2(...q)), up = THREE.ShapeUtils.area(l) > 0; for (const t of THREE.ShapeUtils.triangulateShape(l, [])) this.tri(base[t[0]!]!, base[t[up ? 1 : 2]!]!, base[t[up ? 2 : 1]!]!); return this; }
  /** One flat piece that faces the viewer: a window pane, a painted stripe. */
  pane(x: number, y: number, z: number, w: number, h: number, dye: Dye): this { return this.skin(1, 1, false, (u, v) => [x + (u - 0.5) * w, y + (v - 0.5) * h, z], dye); }
  /** A flat shape with thickness, standing in x and y, its front at +z. bevel: soft front and back edge. side: other colour for the edge. back false: nobody sees it from behind. */
  slab(line: readonly V2[], depth: number, bevel: number, dye: Dye, o: { side?: Dye; holes?: readonly (readonly V2[])[]; back?: boolean; sharp?: number } = {}): this {
    const h = depth / 2, side = o.side ?? dye, hue = (d: Dye, x: number, y: number, z: number) => (typeof d === 'function' ? d(x, y, z, 0, 0) : d), inner: V2[][] = [];
    const loops = [line, ...(o.holes ?? [])].map((l, i) => (THREE.ShapeUtils.area(l.map((q) => new THREE.Vector2(...q))) > 0) === (i === 0) ? l : [...l].reverse());
    for (const l of loops) {
      const n = l.length, nrm = l.map((q, i): V2 => { const w = l[(i + 1) % n]!, x = w[0] - q[0], y = w[1] - q[1], d = Math.hypot(x, y) || 1; return [y / d, -x / d]; }), pair = (i: number) => [nrm[(i + n - 1) % n]!, nrm[i]!] as const;
      const ins = l.map((q, i): V2 => { const [a, b] = pair(i), x = a[0] + b[0], y = a[1] + b[1], d = Math.max(0.35, (x * x + y * y) / 2); return [q[0] - x * bevel / d, q[1] - y * bevel / d]; }); inner.push(ins);
      const soft = (i: number, own: V2): V2 => { const [a, b] = pair(i); if (a[0] * b[0] + a[1] * b[1] < Math.cos((o.sharp ?? 40) * DEG)) return own; const d = Math.hypot(a[0] + b[0], a[1] + b[1]) || 1; return [(a[0] + b[0]) / d, (a[1] + b[1]) / d]; };
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, a = soft(i, nrm[i]!), b = soft(j, nrm[i]!), pa = l[i]!, pb = l[j]!, za = h - bevel, v = (q: V2, z: number, m: V2, nz: number) => this.vert(q[0], q[1], z, nz ? 0 : m[0], nz ? 0 : m[1], nz, hue(nz > 0 ? dye : side, q[0], q[1], z));
        const f0 = v(pa, za, a, 0), f1 = v(pb, za, b, 0), b0 = v(pa, -za, a, 0), b1 = v(pb, -za, b, 0); this.tri(b0, b1, f1); this.tri(b0, f1, f0); if (bevel <= 0) continue;
        const i0 = v(ins[i]!, h, a, 1), i1 = v(ins[j]!, h, b, 1); this.tri(f0, f1, i1); this.tri(f0, i1, i0);
        if (o.back !== false) { const k0 = v(ins[i]!, -h, a, -1), k1 = v(ins[j]!, -h, b, -1); this.tri(b1, b0, k0); this.tri(b1, k0, k1); }
      }
    }
    const flat = inner.map((l) => l.map((q) => new THREE.Vector2(...q))), tris = THREE.ShapeUtils.triangulateShape(flat[0]!, flat.slice(1)), all = inner.flat();
    for (const s of o.back === false ? [1] : [1, -1]) { const base = all.map((q) => this.vert(q[0], q[1], h * s, 0, 0, s, hue(dye, q[0], q[1], h * s))); for (const t of tris) this.tri(base[t[0]!]!, base[t[s > 0 ? 1 : 2]!]!, base[t[s > 0 ? 2 : 1]!]!); }
    return this;
  }
  /** An oval painted on a surface. dye by v: 0 at the edge, 1 in the middle. */
  spot(on: Skin, yaw: number, lat: number, ru: number, rv: number, dye: Dye, o: { lift?: number; nu?: number; rings?: number; tilt?: number } = {}): this {
    const t = (o.tilt ?? 0) * DEG, L = lifted(on, o.lift ?? 0.004);
    return this.skin(this.n(o.nu ?? 14), o.rings ?? 1, true, (u, v) => { const a = u * Math.PI * 2, x = Math.sin(a) * ru * (1 - v), y = Math.cos(a) * rv * (1 - v); return L(yaw + x * Math.cos(t) - y * Math.sin(t), lat + x * Math.sin(t) + y * Math.cos(t)); }, dye, true);
  }
  /** A line painted on a surface: [yaw, lat, half thickness]. */
  line(on: Skin, pts: readonly V3[], dye: Dye, o: { lift?: number; steps?: number } = {}): this {
    const L = lifted(on, o.lift ?? 0.004), n = pts.length - 1, at = (k: 0 | 1 | 2, t: number) => spline(pts.map((q) => q[k]), t), e = 0.02;
    return this.skin(n * Math.max(1, Math.round((o.steps ?? 3) * this.fine)), 1, false, (u, v) => {
      const t = u * n, dx = at(0, Math.min(n, t + e)) - at(0, Math.max(0, t - e)), dy = at(1, Math.min(n, t + e)) - at(1, Math.max(0, t - e)), d = Math.hypot(dx, dy) || 1, end = Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - Math.min(t, n - t) / 0.3) ** 2)), w = at(2, t) * (v * 2 - 1) * Math.max(0.15, end);
      return L(at(0, t) - dy / d * w, at(1, t) + dx / d * w);
    }, dye);
  }
  /** Soft darkness where shapes stand close together: balls that take light away [x, y, z, radius, how much], and the ground. */
  shade(balls: readonly (readonly [number, number, number, number, number])[], ground = 0.35, from = 0): this {
    for (let i = from; i < this.pos.length / 3; i++) {
      const x = this.pos[i * 3]!, y = this.pos[i * 3 + 1]!, z = this.pos[i * 3 + 2]!, nx = this.nor[i * 3]!, ny = this.nor[i * 3 + 1]!, nz = this.nor[i * 3 + 2]!; let k = 1 - ground * (0.5 - 0.5 * ny) * Math.exp(-Math.max(0, y) * 9);
      for (const [a, b, c, r, s] of balls) { const X = a - x, Y = b - y, Z = c - z, d = Math.hypot(X, Y, Z), o = (nx * X + ny * Y + nz * Z) / d * Math.min(1, (r * r) / (d * d)); if (o > 0) k *= 1 - o * s; }
      if (k < 1) { const a = 1 - k; this.col[i * 4]! *= 1 - a * 0.85; this.col[i * 4 + 1]! *= 1 - a; this.col[i * 4 + 2]! *= 1 - a * 0.97; }
    }
    return this;
  }
  build(bones = false): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(), n = this.pos.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 4)); g.setIndex(n < 65536 ? new THREE.Uint16BufferAttribute(this.idx, 1) : new THREE.Uint32BufferAttribute(this.idx, 1));
    if (bones) { const a = new Uint8Array(n * 4), w = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { a[i * 4] = this.bon[i]!; w[i * 4] = 255; } g.setAttribute('skinIndex', new THREE.BufferAttribute(a, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4, true)); }
    g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}
/** Points on a part of a circle, degrees, 0 to the right. */
export const arc = (x: number, y: number, r: number, from: number, to: number, n: number): V2[] => Array.from({ length: n + 1 }, (_, i) => { const a = (from + (to - from) * i / n) * DEG; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; });
/** The outline of a thick line through points; round: corners at each end. */
export function ribbon(pts: readonly V2[], half: number | readonly number[], round = 0): V2[] {
  const n = pts.length, dir = pts.map((q, i): V2 => { const a = pts[Math.max(0, i - 1)]!, b = pts[Math.min(n - 1, i + 1)]!, p = (u: V2, v: V2): V2 => { const d = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; return [(v[0] - u[0]) / d, (v[1] - u[1]) / d]; }, s = i ? p(a, q) : p(q, b), t = i < n - 1 ? p(q, b) : p(a, q), x = s[0] + t[0], y = s[1] + t[1], d = (x * x + y * y) / 2 || 1; return [x / d, y / d]; });
  const h = (i: number) => (typeof half === 'number' ? half : spline(half, i / (n - 1) * (half.length - 1))), right = pts.map((q, i): V2 => [q[0] + dir[i]![1] * h(i), q[1] - dir[i]![0] * h(i)]), left = pts.map((q, i): V2 => [q[0] - dir[i]![1] * h(i), q[1] + dir[i]![0] * h(i)]).reverse();
  const end = (i: number, s: number): V2[] => { const d = dir[i]!, a = Math.atan2(d[1], d[0]) / DEG + (s > 0 ? -90 : 90); return round ? arc(pts[i]![0], pts[i]![1], h(i), a, a + 180, round + 1).slice(1, -1) : []; };
  return [...right, ...end(n - 1, 1), ...left, ...end(0, -1)];
}
/** A smooth line through values; t counts them. */
export function spline(v: readonly number[], t: number): number { const n = v.length - 1; if (n < 1) return v[0] ?? 0; const i = Math.min(n - 1, Math.max(0, Math.floor(t))), f = Math.min(1, Math.max(0, t - i)), b = v[i]!, c = v[i + 1]!, m = (c - (v[i - 1] ?? b)) / 2, k = ((v[i + 2] ?? c) - b) / 2; return b + f * (m + f * (3 * (c - b) - 2 * m - k + f * (2 * (b - c) + m + k))); }
/** The same surface a little further out. */
function lifted(on: Skin, by: number): Skin { const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); return (yaw, lat) => { const p = on(yaw, lat); a.set(...p); b.set(...on(yaw + 0.5, lat)).sub(a); c.set(...on(yaw, lat + 0.5)).sub(a); b.cross(c).normalize(); return [p[0] + b.x * by, p[1] + b.y * by, p[2] + b.z * by]; }; }

/** The one material: soft plastic. Colour, roughness and metal come from the corners. */
export const toy = new THREE.MeshStandardMaterial({ vertexColors: true });
toy.onBeforeCompile = (s) => {
  s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb *= vColor.rgb; float toyMetal = step(1.5, vColor.a);')
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vColor.a - 2.0 * toyMetal;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = toyMetal * 0.9;')
    // Matt things (hair, cloth, walls) mirror hardly anything of the bright room: dark hair stays dark.
    .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nfloat toyShine = mix(1.0, 0.22, smoothstep(0.28, 0.6, roughnessFactor) * (1.0 - toyMetal)); material.specularColor *= toyShine; material.specularColorBlended *= toyShine; material.specularF90 *= toyShine;')
    // A breath of light around the edges, as on a toy in front of a bright wall.
    .replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0) * 0.1;\n#include <opaque_fragment>');
};
toy.customProgramCacheKey = () => 'toy';
