/** Shapes: loads the packed models, makes simple ones here, and joins many small ones into one big one, so that the graphics card has little to do.
 *  Every point carries its colour, what it is made of, and the direction in which the ink outline pushes it outwards. */
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/** What things are made of. Same order as in tools/build-kart-models.mjs: the number is stored with every point. */
export const KINDS = ['card', 'felt', 'knit', 'fur', 'wood', 'paint', 'gloss', 'metal', 'aged', 'leather', 'cloth', 'paper', 'rubber', 'amber', 'glass', 'glow', 'cotton', 'stone', 'quill', 'cork', 'rope', 'floor'] as const;
export type Kind = (typeof KINDS)[number];
export type RGB = [number, number, number];
export const kindNo = (k: Kind) => KINDS.indexOf(k) * 8 + 4;
export const rgb = (c: string): RGB => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255) as RGB;

/** ink: outwards direction, as long as it takes to move every face at that corner by one (at most 2). */
export interface Geo { pos: Float32Array; nor: Float32Array; col: Uint8Array; idx: Uint32Array; ink: Float32Array }
/** A shape and its simpler version for the whole board at once and for phones. */
export interface Shape { full: Geo; low: Geo }
/** bare: without an outline where things are drawn simply. */
export interface Piece { shape: Shape; m: THREE.Matrix4; tint?: RGB; bare?: boolean }
/** A model in flat pieces at rest. */
export type Model = Piece[];

/** Corners of a hard edge lie on top of each other with different normals; a hull pushed out along those would tear open there. So points in the same place share one direction. */
function inkOf(pos: Float32Array, nor: Float32Array, idx: Uint32Array): Float32Array {
  const n = pos.length / 3, spot = new Map<string, number>(), id = new Uint32Array(n), sum: number[] = [], seen: RGB[][] = [];
  for (let i = 0; i < n; i++) { const k = `${Math.round(pos[i * 3]! * 3000)},${Math.round(pos[i * 3 + 1]! * 3000)},${Math.round(pos[i * 3 + 2]! * 3000)}`; let j = spot.get(k); if (j === undefined) { j = seen.length; spot.set(k, j); seen.push([]); sum.push(0, 0, 0); } id[i] = j; }
  for (const i of idx) { const x = nor[i * 3]!, y = nor[i * 3 + 1]!, z = nor[i * 3 + 2]!, s = seen[id[i]!]!; if (!s.some((o) => o[0] * x + o[1] * y + o[2] * z > 0.92)) { s.push([x, y, z]); const j = id[i]! * 3; sum[j]! += x; sum[j + 1]! += y; sum[j + 2]! += z; } }
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const j = id[i]! * 3, l = Math.hypot(sum[j]!, sum[j + 1]!, sum[j + 2]!), from = l < 0.05 ? nor : sum, o = l < 0.05 ? i * 3 : j, q = l < 0.05 ? 1 : l, x = from[o]! / q, y = from[o + 1]! / q, z = from[o + 2]! / q; let low = 1;
    for (const e of seen[id[i]!]!) low = Math.min(low, e[0] * x + e[1] * y + e[2] * z); const s = 1 / Math.max(0.55, low); out[i * 3] = x * s; out[i * 3 + 1] = y * s; out[i * 3 + 2] = z * s;
  }
  return out;
}
/** Only the points that are used. */
function tidy(g: Omit<Geo, 'ink'>): Geo {
  const map = new Int32Array(g.pos.length / 3).fill(-1); let n = 0; for (const i of g.idx) if (map[i]! < 0) map[i] = n++;
  const o = { pos: new Float32Array(n * 3), nor: new Float32Array(n * 3), col: new Uint8Array(n * 4), idx: g.idx.map((i) => map[i]!) };
  for (let i = 0; i < map.length; i++) { const j = map[i]!; if (j < 0) continue; o.pos.set(g.pos.subarray(i * 3, i * 3 + 3), j * 3); o.nor.set(g.nor.subarray(i * 3, i * 3 + 3), j * 3); o.col.set(g.col.subarray(i * 4, i * 4 + 4), j * 4); }
  return { ...o, ink: inkOf(o.pos, o.nor, o.idx) };
}
export const single = (g: Omit<Geo, 'ink'>): Shape => { const t = tidy(g); return { full: t, low: t }; };

const nm = new THREE.Matrix3(), v = new THREE.Vector3(), scl = new THREE.Vector3(), junk = new THREE.Quaternion(), junk2 = new THREE.Vector3(), im = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0);
/** Joins pieces into one geometry. */
export function join(list: readonly Piece[], low: boolean): THREE.BufferGeometry {
  let nv = 0, ni = 0; for (const p of list) { const g = low ? p.shape.low : p.shape.full; nv += g.pos.length / 3; ni += g.idx.length; }
  const pos = new Float32Array(nv * 3), nor = new Int8Array(nv * 4), ink = new Int8Array(nv * 4), col = new Uint8Array(nv * 4), idx = nv < 65536 ? new Uint16Array(ni) : new Uint32Array(ni); let a = 0, b = 0;
  for (const p of list) {
    const g = low ? p.shape.low : p.shape.full, n = g.pos.length / 3, flip = p.m.determinant() < 0; nm.getNormalMatrix(p.m); p.m.decompose(junk2, junk, scl); im.copy(p.m).scale(scl.set(1 / scl.x, 1 / scl.y, 1 / scl.z)).setPosition(0, 0, 0);
    for (let i = 0; i < n; i++) {
      v.fromArray(g.pos, i * 3).applyMatrix4(p.m).toArray(pos, (a + i) * 3); const u = (a + i) * 4;
      v.fromArray(g.nor, i * 3).applyMatrix3(nm).normalize(); nor[u] = v.x * 127; nor[u + 1] = v.y * 127; nor[u + 2] = v.z * 127;
      v.fromArray(g.ink, i * 3).applyMatrix4(im); ink[u] = v.x * 63; ink[u + 1] = v.y * 63; ink[u + 2] = v.z * 63; ink[u + 3] = Math.abs(pos[(a + i) * 3 + 1]!) < 0.003 ? 127 : 0;
    }
    col.set(g.col, a * 4); if (p.tint) for (let i = a * 4; i < (a + n) * 4; i += 4) for (let c = 0; c < 3; c++) col[i + c] = Math.min(255, col[i + c]! * p.tint[c]!);
    for (let i = 0; i < g.idx.length; i += 3) { idx[b + i] = g.idx[i]! + a; idx[b + i + 1] = g.idx[i + (flip ? 2 : 1)]! + a; idx[b + i + 2] = g.idx[i + (flip ? 1 : 2)]! + a; }
    a += n; b += g.idx.length;
  }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); o.setAttribute('aInk', new THREE.BufferAttribute(ink, 4, true)); o.setAttribute('aCol', new THREE.BufferAttribute(col, 4, true)); o.setIndex(new THREE.BufferAttribute(idx, 1)); if (nv) o.computeBoundingSphere(); return o;
}

/* ---------- models from files ---------- */
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
/** Loads client/public/business/<set>.glb. A missing or broken file gives an empty set: the table then uses simple shapes of its own. */
export async function loadSet(set: string): Promise<Map<string, Model>> {
  const out = new Map<string, Model>(), url = `/business/${set}.glb`; let root: THREE.Object3D;
  try { const r = await fetch(url); if (!r.ok || /html/.test(r.headers.get('content-type') ?? '')) { console.info('models missing:', url); return out; } root = (await loader.parseAsync(await r.arrayBuffer(), '')).scene; } catch (e) { console.warn('models broken:', url, e); return out; }
  root.updateMatrixWorld(true); const nameOf = (o: THREE.Object3D) => String(o.userData.name ?? ''), id = new THREE.Matrix4();
  const take = (m: THREE.Mesh): Geo => {
    const g = m.geometry, P = g.getAttribute('position'), N = g.getAttribute('normal'), C = g.getAttribute('color'), n = P.count, o = { pos: new Float32Array(n * 3), nor: new Float32Array(n * 3), col: new Uint8Array(n * 4), idx: g.index ? Uint32Array.from(g.index.array) : Uint32Array.from({ length: n }, (_, i) => i) }; nm.getNormalMatrix(m.matrixWorld);
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld).toArray(o.pos, i * 3); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize().toArray(o.nor, i * 3); o.col[i * 4] = C.getX(i) * 255 + 0.5; o.col[i * 4 + 1] = C.getY(i) * 255 + 0.5; o.col[i * 4 + 2] = C.getZ(i) * 255 + 0.5; o.col[i * 4 + 3] = C.getW(i) * 255 + 0.5; }
    return tidy(o);
  };
  // The packer may put a mesh into a nameless node below, and the simpler version hangs there as '~'.
  const walk = (o: THREE.Object3D, list: Model, bit: { shape: Shape | null }, low: boolean) => {
    const m = o as THREE.Mesh; if (m.isMesh) { const g = take(m); m.geometry.dispose(); if (!bit.shape) { bit.shape = { full: g, low: g }; list.push({ shape: bit.shape, m: id }); } else if (low) bit.shape.low = g; else bit.shape.full = g; }
    for (const c of o.children) { const n = nameOf(c); if (n === '~') walk(c, list, bit, true); else if (!n) walk(c, list, bit, low); else walk(c, list, { shape: null }, false); }
  };
  for (const r of root.children) { const list: Model = []; walk(r, list, { shape: null }, false); if (list.length) out.set(nameOf(r) || r.name, list); }
  return out;
}
export const at = (x: number, y: number, z: number, yaw = 0, s: number | RGB = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(UP, yaw), typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s));
export const put = (m: Model, to: THREE.Matrix4, tint?: RGB): Piece[] => m.map((p) => ({ shape: p.shape, m: to.clone().multiply(p.m), tint: tint ?? p.tint }));
export const only = (s: Shape): Model => [{ shape: s, m: new THREE.Matrix4() }];

/* ---------- simple shapes made here ---------- */
/** Collects corners and faces. */
export class Maker {
  private p: number[] = []; private n: number[] = []; private c: number[] = []; private f: number[] = [];
  dot(x: number, y: number, z: number, nx: number, ny: number, nz: number, col: RGB, kind: number) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(Math.min(255, col[0] * 255), Math.min(255, col[1] * 255), Math.min(255, col[2] * 255), kind); return this.p.length / 3 - 1; }
  tri(a: number, b: number, c: number) { this.f.push(a, b, c); }
  /** A flat polygon, corners against the clock seen from outside. */
  face(pts: RGB[], col: RGB, kind: number) {
    const [a, b, c] = pts as [RGB, RGB, RGB], e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as RGB, f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]] as RGB, n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]] as RGB, l = Math.hypot(...n) || 1;
    const id = pts.map((q) => this.dot(q[0], q[1], q[2], n[0] / l, n[1] / l, n[2] / l, col, kind)); for (let i = 1; i < id.length - 1; i++) this.tri(id[0]!, id[i]!, id[i + 1]!);
  }
  get shape(): Shape { return single({ pos: Float32Array.from(this.p), nor: Float32Array.from(this.n), col: Uint8Array.from(this.c), idx: Uint32Array.from(this.f) }); }
}
const boxes = new Map<string, Shape>();
/** A box standing on y = 0. The same one is made only once: owners' bars are put together again after every deal. */
export function box(kind: Kind, color: string, w: number, h: number, d: number): Shape {
  const key = [kind, color, w, h, d].join(), old = boxes.get(key); if (old) return old;
  const m = new Maker(), c = rgb(color), k = kindNo(kind), x = w / 2, z = d / 2;
  m.face([[-x, h, z], [x, h, z], [x, h, -z], [-x, h, -z]], c, k); m.face([[-x, 0, -z], [x, 0, -z], [x, 0, z], [-x, 0, z]], c, k); m.face([[-x, 0, z], [x, 0, z], [x, h, z], [-x, h, z]], c, k);
  m.face([[x, 0, -z], [-x, 0, -z], [-x, h, -z], [x, h, -z]], c, k); m.face([[x, 0, z], [x, 0, -z], [x, h, -z], [x, h, z]], c, k); m.face([[-x, 0, -z], [-x, 0, z], [-x, h, z], [-x, h, -z]], c, k); const o = m.shape; boxes.set(key, o); return o;
}
/** The simplest house: four walls and a roof, ridge along x. For houses and hotels while the whole board is small. */
export function gable(wall: string, roof: string, w: number, eave: number, ridge: number, d: number): Geo {
  const m = new Maker(), a = rgb(wall), b = rgb(roof), k = kindNo('paint'), x = w / 2, z = d / 2;
  m.face([[-x, 0, z], [x, 0, z], [x, eave, z], [-x, eave, z]], a, k); m.face([[x, 0, -z], [-x, 0, -z], [-x, eave, -z], [x, eave, -z]], a, k);
  m.face([[x, 0, z], [x, 0, -z], [x, eave, -z], [x, ridge, 0], [x, eave, z]], a, k); m.face([[-x, 0, -z], [-x, 0, z], [-x, eave, z], [-x, ridge, 0], [-x, eave, -z]], a, k);
  m.face([[-x, eave, z], [x, eave, z], [x, ridge, 0], [-x, ridge, 0]], b, kindNo('gloss')); m.face([[x, eave, -z], [-x, eave, -z], [-x, ridge, 0], [x, ridge, 0]], b, kindNo('gloss')); return m.shape.full;
}
/** Turned on a lathe: [radius, height] from the bottom up; each step is one hard-edged ring. */
export function turned(kind: Kind, color: string, line: [number, number][], sides = 20): Shape {
  const c = rgb(color), k = kindNo(kind);
  const make = (n: number) => {
    const m = new Maker();
    for (let s = 0; s < line.length - 1; s++) {
      const [r0, y0] = line[s]!, [r1, y1] = line[s + 1]!, l = Math.hypot(r1 - r0, y1 - y0); if (l < 1e-6) continue; const ny = (r0 - r1) / l, nr = (y1 - y0) / l; let a = -1;
      for (let i = 0; i <= n; i++) { const t = (i / n) * Math.PI * 2, sx = Math.sin(t), cz = Math.cos(t), p = m.dot(sx * r0, y0, cz * r0, sx * nr, ny, cz * nr, c, k); m.dot(sx * r1, y1, cz * r1, sx * nr, ny, cz * nr, c, k); if (i) { if (r0 > 1e-6) m.tri(a, p, p + 1); if (r1 > 1e-6) m.tri(a, p + 1, a + 1); } a = p; }
    }
    return m.shape.full;
  };
  return { full: make(sides), low: make(Math.max(7, sides >> 1)) };
}
/** From a three.js geometry. */
export function fromThree(g: THREE.BufferGeometry, kind: Kind, color: string): Shape {
  const c = rgb(color), n = g.getAttribute('position').count, col = new Uint8Array(n * 4), k = kindNo(kind); for (let i = 0; i < n; i++) col.set([c[0] * 255, c[1] * 255, c[2] * 255, k], i * 4);
  return single({ pos: Float32Array.from(g.getAttribute('position').array), nor: Float32Array.from(g.getAttribute('normal').array), col, idx: g.index ? Uint32Array.from(g.index.array) : Uint32Array.from({ length: n }, (_, i) => i) });
}
