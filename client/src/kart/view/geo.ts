/** Loads the packed models and joins many small shapes into few big ones, so that the graphics card has little to do. */
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { Color } from './api.ts';
import { KINDS, type Kind } from './kinds.ts';

export interface Geo { pos: Float32Array; nor: Float32Array; /** sRGB colour, and kind * 8 + 4. */ col: Uint8Array; /** Texture place in units. */ uv: Float32Array; idx: Uint32Array }
/** A shape and its simpler version for far away and for phones. */
/** far: even simpler, for phones. */
export interface Shape { full: Geo; low: Geo; far?: Geo }
export interface Bit { name: string; /** Place in its parent. */ at: THREE.Matrix4; shape: Shape | null; kids: Bit[] }
export type Model = Bit;
export const kindNo = (k: Kind) => KINDS.indexOf(k) * 8 + 4;
/** Screens carry one whole picture, whatever their size. */ const SCREEN = kindNo('screen');
export const rgb = (c: Color): [number, number, number] => (typeof c === 'string' ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255) as [number, number, number] : c);

const v = new THREE.Vector3(), nm = new THREE.Matrix3();
function take(mesh: THREE.Mesh, m: THREE.Matrix4, uvs: number): Geo {
  const g = mesh.geometry, P = g.getAttribute('position'), N = g.getAttribute('normal'), C = g.getAttribute('color'), T = g.getAttribute('uv'), n = P.count, o: Geo = { pos: new Float32Array(n * 3), nor: new Float32Array(n * 3), col: new Uint8Array(n * 4), uv: new Float32Array(n * 2), idx: g.index ? Uint32Array.from(g.index.array) : Uint32Array.from({ length: n }, (_, i) => i) };
  nm.getNormalMatrix(m);
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(P, i).applyMatrix4(m).toArray(o.pos, i * 3); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize().toArray(o.nor, i * 3);
    o.col[i * 4] = C.getX(i) * 255 + 0.5; o.col[i * 4 + 1] = C.getY(i) * 255 + 0.5; o.col[i * 4 + 2] = C.getZ(i) * 255 + 0.5; o.col[i * 4 + 3] = C.getW(i) * 255 + 0.5; o.uv[i * 2] = T.getX(i) * uvs; o.uv[i * 2 + 1] = T.getY(i) * uvs;
  }
  return o;
}
export interface Piece { shape: Shape; m: THREE.Matrix4; tint?: [number, number, number]; /** Number of the moving part, for figures. */ bone?: number; /** Throws no shadow. */ bare?: boolean }
/** Joins pieces into one geometry. */
export function join(list: readonly Piece[], low: boolean | 'far'): THREE.BufferGeometry {
  const take = (s: Shape) => (low === 'far' ? s.far ?? s.low : low ? s.low : s.full);
  let nv = 0, ni = 0, bones = false; for (const p of list) { const g = take(p.shape); nv += g.pos.length / 3; ni += g.idx.length; bones ||= p.bone !== undefined; }
  const pos = new Float32Array(nv * 3), nor = new Int8Array(nv * 4), col = new Uint8Array(nv * 4), uv = new Float32Array(nv * 2), idx = nv < 65536 ? new Uint16Array(ni) : new Uint32Array(ni), bone = bones ? new Uint8Array(nv) : null; let a = 0, b = 0;
  for (const p of list) {
    const g = take(p.shape), n = g.pos.length / 3, e = p.m.elements, k = Math.cbrt(Math.abs(p.m.determinant())), flip = p.m.determinant() < 0; nm.getNormalMatrix(p.m); const q = nm.elements;
    for (let i = 0; i < n; i++) {
      const us = g.col[i * 4 + 3] === SCREEN ? 1 : k, x = g.pos[i * 3]!, y = g.pos[i * 3 + 1]!, z = g.pos[i * 3 + 2]!, X = g.nor[i * 3]!, Y = g.nor[i * 3 + 1]!, Z = g.nor[i * 3 + 2]!, o = (a + i) * 3, u = (a + i) * 4;
      pos[o] = e[0]! * x + e[4]! * y + e[8]! * z + e[12]!; pos[o + 1] = e[1]! * x + e[5]! * y + e[9]! * z + e[13]!; pos[o + 2] = e[2]! * x + e[6]! * y + e[10]! * z + e[14]!;
      const nx = q[0]! * X + q[3]! * Y + q[6]! * Z, ny = q[1]! * X + q[4]! * Y + q[7]! * Z, nz = q[2]! * X + q[5]! * Y + q[8]! * Z, l = 127 / (Math.hypot(nx, ny, nz) || 1); nor[u] = nx * l; nor[u + 1] = ny * l; nor[u + 2] = nz * l;
      uv[(a + i) * 2] = g.uv[i * 2]! * us; uv[(a + i) * 2 + 1] = g.uv[i * 2 + 1]! * us;
    }
    col.set(g.col, a * 4); if (p.tint) for (let i = a * 4; i < (a + n) * 4; i += 4) for (let c = 0; c < 3; c++) col[i + c] = Math.min(255, col[i + c]! * p.tint[c]!);
    if (bone) bone.fill(p.bone ?? 0, a, a + n);
    for (let i = 0; i < g.idx.length; i += 3) { idx[b + i] = g.idx[i]! + a; idx[b + i + 1] = g.idx[i + (flip ? 2 : 1)]! + a; idx[b + i + 2] = g.idx[i + (flip ? 1 : 2)]! + a; }
    a += n; b += g.idx.length;
  }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); o.setAttribute('aCol', new THREE.BufferAttribute(col, 4, true)); o.setAttribute('aUv', new THREE.BufferAttribute(uv, 2)); if (bone) o.setAttribute('aBone', new THREE.BufferAttribute(bone, 1)); o.setIndex(new THREE.BufferAttribute(idx, 1)); o.computeBoundingSphere(); return o;
}

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), sets = new Map<string, Promise<Map<string, Model>>>();
const one = (g: Geo): Shape => ({ full: g, low: g });
async function read(url: string): Promise<Map<string, Model>> {
  const out = new Map<string, Model>(); let root: THREE.Object3D;
  try { const r = await fetch(url); if (!r.ok || /html/.test(r.headers.get('content-type') ?? '')) { console.warn('models missing:', url); return out; } root = (await loader.parseAsync(await r.arrayBuffer(), '')).scene; } catch (e) { console.warn('models broken:', url, e); return out; }
  root.updateMatrixWorld(true); const uvs = Number(root.userData.uv ?? 1), nameOf = (o: THREE.Object3D) => String(o.userData.name ?? '');
  const walk = (o: THREE.Object3D, up: THREE.Matrix4): Bit => {
    const inv = o.matrixWorld.clone().invert(), bit: Bit = { name: nameOf(o), at: up.clone().multiply(o.matrixWorld), shape: null, kids: [] };
    // The packer may put a mesh into a nameless node below, and the simpler version hangs there as '~'.
    const look = (q: THREE.Object3D, low: boolean) => { const m = q as THREE.Mesh; if (m.isMesh) { const g = take(m, inv.clone().multiply(q.matrixWorld), uvs); m.geometry.dispose(); if (!bit.shape) bit.shape = one(g); else if (low) bit.shape.low = g; else bit.shape.full = g; } for (const c of q.children) { const n = nameOf(c); if (n === '~') look(c, true); else if (!n) look(c, low); else bit.kids.push(walk(c, inv)); } };
    look(o, false); return bit;
  };
  const id = new THREE.Matrix4(); for (const r of root.children) out.set(nameOf(r) || r.name, walk(r, id)); return out;
}
/** Loads client/public/kart/<set>.glb once. */
export const loadSet = (set: string) => { let p = sets.get(set); if (!p) sets.set(set, (p = read(`/kart/${set}.glb`))); return p; };
export const forget = (set: string) => sets.delete(set);
/** Everything in a model as flat pieces at rest; moving parts (m_...) are left out unless all is set. */
export function pieces(m: Bit, at: THREE.Matrix4, all = true, tint?: [number, number, number], out: Piece[] = []): Piece[] { const w = at.clone().multiply(m.at); if (m.shape) out.push({ shape: m.shape, m: w, tint }); for (const k of m.kids) if (all || !k.name.startsWith('m_')) pieces(k, w, all, tint, out); return out; }

/* ---------- simple shapes made here ---------- */
/** Collects corners and faces; everything the road and the plain shapes need. */
export class Maker {
  private p: number[] = []; private n: number[] = []; private c: number[] = []; private t: number[] = []; private f: number[] = [];
  get size() { return this.p.length / 3; }
  dot(x: number, y: number, z: number, nx: number, ny: number, nz: number, col: [number, number, number], kind: number, u: number, w: number) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(Math.min(255, col[0] * 255), Math.min(255, col[1] * 255), Math.min(255, col[2] * 255), kind); this.t.push(u, w); return this.p.length / 3 - 1; }
  tri(a: number, b: number, c: number) { this.f.push(a, b, c); }
  quad(a: number, b: number, c: number, d: number) { this.f.push(a, b, c, a, c, d); }
  /** A flat polygon, corners against the clock seen from outside. */
  face(pts: [number, number, number][], col: [number, number, number], kind: number, us = 1) {
    const [a, b, c] = pts as unknown as [number[], number[], number[]], e = [b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!], f = [c[0]! - a[0]!, c[1]! - a[1]!, c[2]! - a[2]!], n = [e[1]! * f[2]! - e[2]! * f[1]!, e[2]! * f[0]! - e[0]! * f[2]!, e[0]! * f[1]! - e[1]! * f[0]!], l = Math.hypot(...n) || 1, el = Math.hypot(...e) || 1, u = e.map((q) => q / el), w = [n[1]! * u[2]! - n[2]! * u[1]!, n[2]! * u[0]! - n[0]! * u[2]!, n[0]! * u[1]! - n[1]! * u[0]!].map((q) => q / l), g = f[0]! * w[0]! + f[1]! * w[1]! + f[2]! * w[2]!, long = Math.abs(g) > el;
    const id = pts.map((q) => { const d = [q[0] - a[0]!, q[1] - a[1]!, q[2] - a[2]!], s = d[0]! * u[0]! + d[1]! * u[1]! + d[2]! * u[2]!, t = d[0]! * w[0]! + d[1]! * w[1]! + d[2]! * w[2]!; return this.dot(q[0], q[1], q[2], n[0]! / l, n[1]! / l, n[2]! / l, col, kind, (long ? t : s) * us, (long ? s : t) * us); });
    for (let i = 1; i < id.length - 1; i++) this.tri(id[0]!, id[i]!, id[i + 1]!);
  }
  /** Takes over everything from another one. */ take(o: Maker) { const n = this.size; for (const v of o.p) this.p.push(v); for (const v of o.n) this.n.push(v); for (const v of o.c) this.c.push(v); for (const v of o.t) this.t.push(v); for (const v of o.f) this.f.push(v + n); }
  get geo(): Geo { return { pos: Float32Array.from(this.p), nor: Float32Array.from(this.n), col: Uint8Array.from(this.c), uv: Float32Array.from(this.t), idx: Uint32Array.from(this.f) }; }
  get shape(): Shape { return one(this.geo); }
}
/** A box with slightly broken edges, standing on y = 0. */
export function boxShape(kind: Kind, color: Color, w: number, h: number, d: number, edge = Math.min(w, h, d) * 0.06): Shape {
  const c = rgb(color), k = kindNo(kind), light = c.map((q) => Math.min(1, q * 1.12 + 0.02)) as [number, number, number], x = w / 2, z = d / 2;
  const make = (e: number) => {
    const m = new Maker(), X = x - e, Z = z - e, y0 = e, y1 = h - e;
    m.face([[-X, h, Z], [X, h, Z], [X, h, -Z], [-X, h, -Z]], c, k); m.face([[-X, 0, -Z], [X, 0, -Z], [X, 0, Z], [-X, 0, Z]], c, k); m.face([[-X, y0, z], [X, y0, z], [X, y1, z], [-X, y1, z]], c, k); m.face([[X, y0, -z], [-X, y0, -z], [-X, y1, -z], [X, y1, -z]], c, k); m.face([[x, y0, Z], [x, y0, -Z], [x, y1, -Z], [x, y1, Z]], c, k); m.face([[-x, y0, -Z], [-x, y0, Z], [-x, y1, Z], [-x, y1, -Z]], c, k);
    if (e > 0) { m.face([[-X, y1, z], [X, y1, z], [X, h, Z], [-X, h, Z]], light, k); m.face([[X, y1, -z], [-X, y1, -z], [-X, h, -Z], [X, h, -Z]], light, k); m.face([[x, y1, Z], [x, y1, -Z], [X, h, -Z], [X, h, Z]], light, k); m.face([[-x, y1, -Z], [-x, y1, Z], [-X, h, Z], [-X, h, -Z]], light, k);
      m.face([[X, y0, z], [x, y0, Z], [x, y1, Z], [X, y1, z]], light, k); m.face([[-x, y0, Z], [-X, y0, z], [-X, y1, z], [-x, y1, Z]], light, k); m.face([[x, y0, -Z], [X, y0, -z], [X, y1, -z], [x, y1, -Z]], light, k); m.face([[-X, y0, -z], [-x, y0, -Z], [-x, y1, -Z], [-X, y1, -z]], light, k); }
    return m.geo;
  };
  return { full: make(edge), low: make(0) };
}
export function cylinderShape(kind: Kind, color: Color, r: number, h: number, sides = 20, r2 = r): Shape {
  const c = rgb(color), k = kindNo(kind), make = (n: number) => { const m = new Maker(), sl = (r - r2) / h; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, s = Math.sin(a), q = Math.cos(a), l = Math.hypot(1, sl); m.dot(s * r, 0, q * r, s / l, sl / l, q / l, c, k, 0, a * r); m.dot(s * r2, h, q * r2, s / l, sl / l, q / l, c, k, h, a * r); if (i) m.quad((i - 1) * 2, i * 2, i * 2 + 1, (i - 1) * 2 + 1); } if (r2 > 0.01) m.face(Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [Math.sin(a) * r2, h, Math.cos(a) * r2] as [number, number, number]; }), c, k); return m.geo; };
  return { full: make(sides), low: make(Math.max(6, sides >> 1)) };
}
/** A round tube along points. The corners between straight parts are rounded by sharing the direction. */
export function tubeShape(kind: Kind, color: Color, pts: [number, number, number][], r: number, closed = false): Shape {
  const c = rgb(color), k = kindNo(kind), P = pts.map((p) => new THREE.Vector3(...p)), n = P.length, make = (sides: number) => {
    const m = new Maker(), t = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), N = closed ? n + 1 : n; let s = 0, last = -1;
    for (let i = 0; i < N; i++) {
      const p = P[i % n]!, q = P[closed ? (i + 1) % n : Math.min(n - 1, i + 1)]!, o = P[closed ? (i + n - 1) % n : Math.max(0, i - 1)]!; if (i) s += p.distanceTo(P[(i - 1) % n]!); t.copy(q).sub(p).normalize().add(v.copy(p).sub(o).normalize()).normalize(); if (i === 0) { a.crossVectors(Math.abs(t.y) < 0.9 ? up : v.set(1, 0, 0), t).normalize(); } else a.addScaledVector(t, -a.dot(t)).normalize(); b.crossVectors(t, a);
      let first = -1; for (let j = 0; j <= sides; j++) { const g = (j / sides) * Math.PI * 2, x = Math.cos(g), y = Math.sin(g), d = m.dot(p.x + (a.x * x + b.x * y) * r, p.y + (a.y * x + b.y * y) * r, p.z + (a.z * x + b.z * y) * r, a.x * x + b.x * y, a.y * x + b.y * y, a.z * x + b.z * y, c, k, s, g * r); if (!j) first = d; }
      if (last >= 0) for (let j = 0; j < sides; j++) m.quad(last + j, last + j + 1, first + j + 1, first + j); last = first;
    } return m.geo;
  }; return { full: make(r < 0.4 ? 6 : 10), low: make(4) };
}
/** From any three.js shape. */
export function fromThree(g: THREE.BufferGeometry, kind: Kind, color: Color, uvs = 1): Geo { const c = rgb(color), n = g.getAttribute('position').count, col = new Uint8Array(n * 4), T = g.getAttribute('uv'), uv = new Float32Array(n * 2); for (let i = 0; i < n; i++) { col.set([c[0] * 255, c[1] * 255, c[2] * 255, kindNo(kind)], i * 4); if (T) { uv[i * 2] = T.getX(i) * uvs; uv[i * 2 + 1] = T.getY(i) * uvs; } } return { pos: Float32Array.from(g.getAttribute('position').array), nor: Float32Array.from(g.getAttribute('normal').array), col, uv, idx: g.index ? Uint32Array.from(g.index.array) : Uint32Array.from({ length: n }, (_, i) => i) }; }
export const single = one;
