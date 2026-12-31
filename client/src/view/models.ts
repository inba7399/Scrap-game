/** Loads the packed models and turns them into plain arrays that can be merged. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

export interface Geo { pos: Float32Array; nor: Float32Array; col: Uint8Array; idx: Uint32Array }
export interface Model { base: Geo | null; moving: Map<string, Geo> }
export interface Piece { geo: Geo; m: THREE.Matrix4 }

export const KIND = { paint: 8, metal: 24, rust: 40, wood: 56, rubber: 72, cloth: 88, fur: 104, skin: 120, glow: 136, glass: 152, stone: 168 } as const;
export type Kind = keyof typeof KIND;

function take(mesh: THREE.Mesh, m: THREE.Matrix4): Geo {
  const g = mesh.geometry, P = g.getAttribute('position'), N = g.getAttribute('normal'), C = g.getAttribute('color'), n = P.count, v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(P, i).applyMatrix4(m).toArray(pos, i * 3);
    if (N) v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize().toArray(nor, i * 3);
    if (C) { col[i * 4] = C.getX(i) * 255 + 0.5; col[i * 4 + 1] = C.getY(i) * 255 + 0.5; col[i * 4 + 2] = C.getZ(i) * 255 + 0.5; col[i * 4 + 3] = C.itemSize > 3 ? C.getW(i) * 255 + 0.5 : 8; } else col.set([180, 180, 180, 8], i * 4);
  }
  return { pos, nor, col, idx: g.index ? Uint32Array.from(g.index.array) : Uint32Array.from({ length: n }, (_, i) => i) };
}
export function merge(list: readonly Piece[]): Geo {
  let nv = 0, ni = 0; for (const p of list) { nv += p.geo.pos.length / 3; ni += p.geo.idx.length; }
  const o: Geo = { pos: new Float32Array(nv * 3), nor: new Float32Array(nv * 3), col: new Uint8Array(nv * 4), idx: new Uint32Array(ni) }, v = new THREE.Vector3(), nm = new THREE.Matrix3(); let a = 0, b = 0;
  for (const { geo, m } of list) {
    nm.getNormalMatrix(m); const n = geo.pos.length / 3, flip = m.determinant() < 0;
    for (let i = 0; i < n; i++) { v.fromArray(geo.pos, i * 3).applyMatrix4(m).toArray(o.pos, (a + i) * 3); v.fromArray(geo.nor, i * 3).applyMatrix3(nm).normalize().toArray(o.nor, (a + i) * 3); }
    o.col.set(geo.col, a * 4);
    for (let i = 0; i < geo.idx.length; i += 3) { o.idx[b + i] = geo.idx[i]! + a; o.idx[b + i + 1] = geo.idx[i + (flip ? 2 : 1)]! + a; o.idx[b + i + 2] = geo.idx[i + (flip ? 1 : 2)]! + a; }
    a += n; b += geo.idx.length;
  }
  return o;
}
export function buffer(g: Geo): THREE.BufferGeometry {
  const b = new THREE.BufferGeometry(), n8 = new Int8Array((g.nor.length / 3) * 4); for (let i = 0, n = g.nor.length / 3; i < n; i++) for (let k = 0; k < 3; k++) n8[i * 4 + k] = Math.round(g.nor[i * 3 + k]! * 127);
  b.setAttribute('position', new THREE.BufferAttribute(g.pos, 3)); b.setAttribute('normal', new THREE.BufferAttribute(n8, 4, true)); b.setAttribute('aCol', new THREE.BufferAttribute(g.col, 4, true)); b.setIndex(new THREE.BufferAttribute(g.pos.length / 3 < 65536 ? Uint16Array.from(g.idx) : g.idx, 1));
  b.computeBoundingSphere(); return b;
}
/** Simple shapes in the game's own format, for effects and for models that are missing. */
export function shape(g: THREE.BufferGeometry, color: string, kind: Kind): Geo {
  const c = new THREE.Color().setStyle(color, THREE.LinearSRGBColorSpace), n = g.getAttribute('position').count, col = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) col.set([c.r * 255, c.g * 255, c.b * 255, KIND[kind]], i * 4);
  return { pos: Float32Array.from(g.getAttribute('position').array), nor: Float32Array.from(g.getAttribute('normal').array), col, idx: g.index ? Uint32Array.from(g.index.array) : Uint32Array.from({ length: n }, (_, i) => i) };
}
export const at = (x: number, y: number, z = 0, ry = 0, s: number | [number, number, number] = 1, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, rz)), typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s));

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
async function file(url: string): Promise<THREE.Object3D | null> { try { const r = await fetch(url, { method: 'GET' }); if (!r.ok || /html/.test(r.headers.get('content-type') ?? '')) return null; const g = await loader.parseAsync(await r.arrayBuffer(), ''); g.scene.updateMatrixWorld(true); return g.scene; } catch (e) { console.warn('model', url, e); return null; } }

/** A set where every model is a base plus loose moving pieces. */
export async function loadSet(url: string): Promise<Map<string, Model>> {
  const out = new Map<string, Model>(), root = await file(url); if (!root) return out;
  for (const r of root.children) {
    const m: Model = { base: null, moving: new Map() }, groups = new Map<string, Piece[]>();
    const walk = (o: THREE.Object3D, g: string) => { const name = o.name.startsWith('m_') ? o.name.replace(/_\d+$/, '') : g; const mesh = o as THREE.Mesh; if (mesh.isMesh) (groups.get(name) ?? groups.set(name, []).get(name)!).push({ geo: take(mesh, mesh.matrixWorld), m: new THREE.Matrix4() }); o.children.forEach((c) => walk(c, name)); };
    walk(r, 'base');
    for (const [k, v] of groups) { const g = v.length === 1 ? v[0]!.geo : merge(v); if (k === 'base') m.base = g; else m.moving.set(k, g); }
    out.set(r.name, m);
  }
  return out;
}
export interface Rig { geo: THREE.BufferGeometry; bones: { name: string; parent: number; rest: THREE.Matrix4; pos: THREE.Vector3; quat: THREE.Quaternion }[]; index: Map<string, number> }
/** Characters: stiff pieces on a small skeleton, drawn in one go. */
export async function loadRigs(url: string): Promise<Map<string, Rig>> {
  const out = new Map<string, Rig>(), root = await file(url); if (!root) return out;
  for (const r of root.children) {
    const bones: Rig['bones'] = [], index = new Map<string, number>(), pieces: Piece[] = [], of: number[] = [], inv = new THREE.Matrix4(), rootInv = r.matrixWorld.clone().invert();
    const walk = (o: THREE.Object3D, parent: number, up: THREE.Object3D) => {
      // The loader renames repeated names ("hips_1" for the second character), the real name is in userData.
      const mesh = o as THREE.Mesh, name = String((o.userData as { name?: string }).name ?? o.name).replace(/_\d+$/, ''), isBone = !mesh.isMesh && /^[a-zA-Z]+[LR12]?$/.test(name) && !index.has(name); let me = parent, base = up;
      if (isBone) { me = bones.length; index.set(name, me); base = o; const local = up.matrixWorld.clone().invert().multiply(o.matrixWorld), pos = new THREE.Vector3(), quat = new THREE.Quaternion(), sc = new THREE.Vector3(); local.decompose(pos, quat, sc); bones.push({ name, parent, rest: rootInv.clone().multiply(o.matrixWorld), pos, quat }); }
      if (mesh.isMesh) { inv.copy(base.matrixWorld).invert(); pieces.push({ geo: take(mesh, inv.clone().multiply(mesh.matrixWorld)), m: new THREE.Matrix4() }); of.push(Math.max(0, me)); }
      o.children.forEach((c) => walk(c, me, base));
    };
    r.children.forEach((c) => walk(c, -1, r));
    if (!bones.length) { console.error('no joints in', r.name); continue; }
    const g = buffer(merge(pieces)), b = new Uint8Array(g.getAttribute('position').count); let k = 0; pieces.forEach((p, i) => { b.fill(of[i]!, k, (k += p.geo.pos.length / 3)); });
    g.setAttribute('aBone', new THREE.BufferAttribute(b, 1)); out.set(r.name, { geo: g, bones, index });
  }
  return out;
}
