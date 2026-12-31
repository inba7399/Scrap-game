/** Many equal things in one go: cards and notes, flat marks on the board, confetti. And things made of joined pieces with their outline. */
import * as THREE from 'three';
import { bits, marks, outline, paper, receives, SHADE, solid, STILL } from './gl.ts';
import { join, type Piece, type RGB } from './geo.ts';
import type { Cell } from './sheet.ts';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
/** Rows of equal things: first those that lie still (from add), behind them those that are on their way (from loan). */
class Rows {
  readonly mesh: THREE.InstancedMesh; private more: THREE.InstancedMesh | null = null; private extra: THREE.InstancedBufferAttribute[] = []; private n = 0;
  constructor(geo: THREE.BufferGeometry, mat: THREE.Material, private most: number, names: string[], ink?: THREE.Material) {
    for (const a of names) { const b = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4); geo.setAttribute(a, b); this.extra.push(b); }
    this.mesh = new THREE.InstancedMesh(geo, mat, most); this.mesh.frustumCulled = false; this.mesh.count = 0; this.mesh.visible = false;
    if (ink) { const k = new THREE.InstancedMesh(geo, ink, 1); k.instanceMatrix = this.mesh.instanceMatrix; k.frustumCulled = false; k.count = 0; this.more = k; this.mesh.add(k); }
  }
  protected set(i: number, a: number, x: number, y: number, z: number, w: number) { const b = this.extra[a]!; b.setXYZW(i, x, y, z, w); b.needsUpdate = true; }
  begin() { this.n = 0; }
  /** What was added since begin lies still from now on; everything that was on its way is gone. bare: so many at the end have no outline. */
  done(bare = 0) { this.mesh.count = this.n; this.mesh.visible = this.n > 0; if (this.more) this.more.count = this.n - bare; }
  protected next() { return this.n < this.most ? this.n++ : this.most - 1; }
  move(i: number, m: THREE.Matrix4) { m.toArray(this.mesh.instanceMatrix.array as Float32Array, i * 16); this.mesh.instanceMatrix.needsUpdate = true; }
  hide(i: number) { this.move(i, M.makeScale(0, 0, 0)); }
}
/** A flat piece of 1 x 1 x `d` with round corners, standing on y = 0. aFace: 0 top, 1 below, 2 side. */
function slab(d: number, r: number, steps: number) {
  const w = 1, line: [number, number, number, number][] = [];
  if (r <= 0) line.push([w / 2, d / 2, 1, 1], [w / 2, -d / 2, 1, -1], [-w / 2, -d / 2, -1, -1], [-w / 2, d / 2, -1, 1]);
  else for (const [cx, cz, q] of [[1, 1, 0], [1, -1, 1], [-1, -1, 2], [-1, 1, 3]] as const) for (let i = 0; i <= steps; i++) { const a = ((q + i / steps) * Math.PI) / 2, x = Math.sin(a), z = Math.cos(a); line.push([cx * (w / 2 - r) + x * r, cz * (d / 2 - r) + z * r, x, z]); }
  const pos: number[] = [], nor: number[] = [], ink: number[] = [], uv: number[] = [], face: number[] = [], idx: number[] = [], n = line.length;
  for (const y of [1, 0]) { const o = pos.length / 3; for (const [x, z, nx, nz] of line) { pos.push(x, y, z); nor.push(0, y ? 1 : -1, 0); ink.push(nx, y ? 1 : -1, nz, y ? 0 : 2.016); uv.push(y ? x + 0.5 : 0.5 - x, 0.5 - z / d); face.push(y ? 0 : 1); } for (let i = 1; i < n - 1; i++) idx.push(o, ...(y ? [o + i, o + i + 1] : [o + i + 1, o + i])); }
  for (let i = 0; i < n; i++) {
    const o = pos.length / 3, a = line[i]!, b = line[(i + 1) % n]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l;
    for (const [q, y] of [[a, 0], [b, 0], [b, 1], [a, 1]] as const) { pos.push(q[0], y, q[1]); nor.push(nx, 0, nz); ink.push(q[2], y ? 1 : -1, q[3], y ? 0 : 2.016); uv.push(0, 0); face.push(2); } idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  const g = new THREE.BufferGeometry(), f = (a: number[], k: number) => new THREE.Float32BufferAttribute(a, k); g.setAttribute('position', f(pos, 3)); g.setAttribute('normal', f(nor, 3)); g.setAttribute('uv', f(uv, 2)); g.setAttribute('aFace', f(face, 1)); g.setAttribute('aInk', f(ink.map((v) => v / 2.016), 4)); g.setIndex(idx); return g;
}
/** Cards, deeds, notes, mats: all with a picture from one sheet. */
export class Slabs extends Rows {
  constructor(map: { value: THREE.Texture | null }, d: number, r: number, most: number, steps = 3, shade = true) { super(slab(d, r, steps), receives(paper(map)), most, ['aCell', 'aBack', 'aSide'], outline); if (shade) this.mesh.layers.enable(SHADE); }
  look(i: number, cell: Cell, back: Cell, side: RGB, grey = 0) { this.set(i, 0, ...cell); this.set(i, 1, ...back); this.set(i, 2, side[0], side[1], side[2], grey); }
  /** size: width; high: thickness of the whole stack. */
  add(x: number, y: number, z: number, yaw: number, size: number, high: number, cell: Cell, back: Cell, side: RGB, grey = 0) { const i = this.next(); this.move(i, M.compose(P.set(x, y, z), Q.setFromAxisAngle(UP, yaw), S.set(size, high, size))); this.look(i, cell, back, side, grey); return i; }
  loan(cell: Cell, back: Cell, side: RGB) { const i = this.next(); this.hide(i); this.look(i, cell, back, side); this.done(); return i; }
}
/** Soft shades under things, rings, frames of spaces. Kinds as in gl.ts. */
export class Marks extends Rows {
  constructor(most: number) { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); super(g, marks, most, ['aTone', 'aKind']); this.mesh.renderOrder = 2; }
  add(x: number, z: number, yaw: number, w: number, d: number, c: RGB, a: number, kind: number, p = 0, q = 0, y = 0.003, r = 0) { const i = this.next(); this.at(i, x, z, yaw, w, d, y); this.tone(i, c, a); this.set(i, 1, kind, p, q, r); return i; }
  loan(c: RGB, a: number, kind: number, p = 0, q = 0) { const i = this.add(0, 0, 0, 0, 0, c, a, kind, p, q); this.done(); return i; }
  at(i: number, x: number, z: number, yaw: number, w: number, d: number, y = 0.003) { this.move(i, M.compose(P.set(x, y, z), Q.setFromAxisAngle(UP, yaw), S.set(w, 1, d))); }
  tone(i: number, c: RGB, a: number) { this.set(i, 0, c[0], c[1], c[2], a); }
}
/** Bits of paper and dust that fly by themselves. Per bit: place, speed, size, time left, whole time, turn, speed of turning, soft, axis. */
export class Bits {
  readonly mesh: THREE.InstancedMesh; private tint: THREE.InstancedBufferAttribute; private p: Float32Array; private n = 0; private seed = 1; private busy = false;
  constructor(private most: number) { const g = new THREE.PlaneGeometry(1, 1); this.tint = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4); g.setAttribute('aTone', this.tint); this.mesh = new THREE.InstancedMesh(g, bits, most); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; this.mesh.visible = false; this.p = new Float32Array(most * 13); }
  private r() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  /** soft: round dust, otherwise a piece of paper. */
  add(x: number, y: number, z: number, vx: number, vy: number, vz: number, size: number, life: number, c: RGB, soft = false) {
    const i = this.n < this.most ? this.n++ : Math.floor(this.r() * this.most); this.p.set([x, y, z, vx, vy, vz, size, life, life, this.r() * 6, (this.r() - 0.5) * 14, soft ? 1 : 0, this.r() * 6], i * 13); this.tint.setXYZW(i, c[0], c[1], c[2], soft ? -0.5 : 1); this.tint.needsUpdate = true; this.busy = true;
  }
  confetti(x: number, y: number, z: number, n: number, wide: number, high: number, colors: RGB[]) { for (let i = 0; i < n; i++) { const a = this.r() * 6.283, s = Math.sqrt(this.r()) * wide; this.add(x + Math.cos(a) * 0.1, y, z + Math.sin(a) * 0.1, Math.cos(a) * s, high * (0.6 + this.r() * 0.6), Math.sin(a) * s, 0.11 + this.r() * 0.07, 1.6 + this.r() * 1.4, colors[i % colors.length]!); } }
  dust(x: number, z: number, n: number, wide: number, c: RGB = [0.95, 0.88, 0.76]) { for (let i = 0; i < n; i++) { const a = ((i + this.r()) / n) * 6.283; this.add(x + Math.cos(a) * wide * 0.35, 0.05, z + Math.sin(a) * wide * 0.35, Math.cos(a) * wide * 1.6, 0.35, Math.sin(a) * wide * 1.6, 0.16 + this.r() * 0.08, 0.4 + this.r() * 0.15, c, true); } }
  clear() { this.n = 0; this.busy = false; this.mesh.visible = false; }
  step(dt: number, eye: THREE.Quaternion): boolean {
    if (!this.busy) return false; const p = this.p, to = this.mesh.instanceMatrix.array as Float32Array; let any = 0;
    for (let i = 0; i < this.n; i++) {
      const o = i * 13, soft = p[o + 11]! > 0; if (p[o + 7]! <= 0) { M.makeScale(0, 0, 0).toArray(to, i * 16); continue; }
      any++; p[o + 7]! -= dt; const drag = Math.exp(-dt * (soft ? 5 : 1.7)), f = Math.max(0, p[o + 7]! / p[o + 8]!), s = p[o + 6]! * (soft ? 1.6 - f * 0.8 : Math.min(1, f * 6));
      p[o + 3]! *= drag; p[o + 5]! *= drag; p[o + 4] = p[o + 4]! * drag - (soft ? 0 : 5.5 * dt); p[o]! += p[o + 3]! * dt; p[o + 1] = Math.max(0.02, p[o + 1]! + p[o + 4]! * dt); p[o + 2]! += p[o + 5]! * dt; if (p[o + 1]! > 0.03) p[o + 9]! += p[o + 10]! * dt;
      if (soft) { Q.copy(eye); this.tint.setW(i, -0.55 * f); } else Q.setFromAxisAngle(S.set(Math.sin(p[o + 12]!), 0.35, Math.cos(p[o + 12]!)).normalize(), p[o + 9]!);
      M.compose(P.set(p[o]!, p[o + 1]!, p[o + 2]!), Q, S.set(s, soft ? s : s * 0.6, s)).toArray(to, i * 16);
    }
    this.mesh.count = this.n; this.mesh.instanceMatrix.needsUpdate = true; this.tint.needsUpdate = true; this.busy = any > 0; this.mesh.visible = this.busy; if (!any) this.n = 0; return true;
  }
}
/** Pieces joined to one thing, with its outline, a simple version, and its shadow (always from the simple version). */
export class Thing {
  readonly node = new THREE.Group(); private body: THREE.Mesh; private ink: THREE.Mesh; private shade: THREE.Mesh | null = null; private full = new THREE.BufferGeometry(); private low = new THREE.BufferGeometry(); private hull = this.low; private isFull = false; empty = true; /** The outline always follows the simple version. */ plain = false;
  constructor(shade = true, copies = 0, still = false) {
    const make = (m: THREE.Material) => (copies ? new THREE.InstancedMesh(this.low, m, copies) : new THREE.Mesh(this.low, m)); this.body = make(solid); this.ink = make(outline); this.node.add(this.body, this.ink); this.node.visible = false; if (shade) { this.shade = make(solid); this.shade.layers.set(still ? STILL : SHADE); this.node.add(this.shade); }
    if (copies) for (const o of [this.body, this.ink, this.shade]) if (o) { (o as THREE.InstancedMesh).instanceMatrix = (this.body as THREE.InstancedMesh).instanceMatrix; o.frustumCulled = false; }
  }
  set(list: Piece[]) {
    this.free(); this.empty = !list.length; this.low = join(list, true); this.hull = list.some((p) => p.bare) ? join(list.filter((p) => !p.bare), true) : this.low; this.full = list.some((p) => p.shape.low !== p.shape.full) ? join(list, false) : this.low; this.node.visible = !this.empty;
    if (this.shade) this.shade.geometry = this.low; this.dress(); return this;
  }
  private dress() { this.body.geometry = this.isFull ? this.full : this.low; this.ink.geometry = this.isFull && !this.plain ? this.full : this.hull; }
  private free() { for (const g of new Set([this.full, this.low, this.hull])) g.dispose(); }
  detail(full: boolean) { if (full === this.isFull) return; this.isFull = full; this.dress(); }
  /** Only for things that are joined in the places of the board: drawn when their box is in the picture (its shadow always). */
  seen(f: THREE.Frustum) { if (!this.low.boundingBox) this.low.computeBoundingBox(); return (this.body.visible = this.ink.visible = !this.empty && f.intersectsBox(this.low.boundingBox!)); }
  far(p: THREE.Vector3) { return this.low.boundingBox!.distanceToPoint(p); }
  /** For things that exist more than once (the dice). */
  copy(i: number, p: THREE.Vector3, q: THREE.Quaternion, s = 1) { const m = this.body as THREE.InstancedMesh; m.setMatrixAt(i, M.compose(p, q, S.set(s, s, s))); m.instanceMatrix.needsUpdate = true; }
  get sphere() { return this.low.boundingSphere; }
  dispose() { this.free(); this.node.removeFromParent(); }
}
