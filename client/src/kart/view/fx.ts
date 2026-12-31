/** Smoke of cotton wool, sparks, paper confetti, skid marks, blasts. Small solid shapes, no see-through layers: cheap on phones and right for the style. */
import * as THREE from 'three';
import { handheld } from '../../device.ts';
import { fromThree, join, kindNo, Maker, rgb, type Geo, type Piece } from './geo.ts';
import { craft, FLAT } from './gl.ts';

const ID = new THREE.Matrix4(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(), one = (g: Geo): Piece => ({ shape: { full: g, low: g }, m: ID });
const F = 14; // numbers per particle: x y z, vx vy vz, age, life, size, grow, r g b, spin
class Swarm {
  readonly mesh: THREE.InstancedMesh; private d: Float32Array; private n = 0; private tint: THREE.InstancedBufferAttribute;
  /** Puffs right in front of the camera shrink away, they would hide the road. */ eye = new THREE.Vector3();
  constructor(geo: THREE.BufferGeometry, readonly max: number, private pull: number, private drag: number, private glow: number, private mode: 'puff' | 'spark' | 'chip') {
    this.d = new Float32Array(max * F); this.tint = new THREE.InstancedBufferAttribute(new Uint8Array(max * 4), 4, true); this.tint.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aTint', this.tint);
    this.mesh = new THREE.InstancedMesh(geo, craft({ tints: true, smooth: mode === 'spark' }), max); this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.frustumCulled = false; this.mesh.count = 0; this.mesh.userData.flat = FLAT.plain;
  }
  add(x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, size: number, grow: number, c: [number, number, number]) { const i = this.n < this.max ? this.n++ : Math.floor(Math.random() * this.max); this.d.set([x, y, z, vx, vy, vz, 0, life, size, grow, c[0], c[1], c[2], Math.random() * 6.28], i * F); }
  frame(dt: number) {
    const d = this.d, A = this.tint.array as Uint8Array; let n = this.n;
    for (let i = 0; i < n; i++) {
      const o = i * F; d[o + 6]! += dt; if (d[o + 6]! >= d[o + 7]!) { n--; d.copyWithin(o, n * F, n * F + F); i--; continue; }
      const k = Math.max(0, 1 - this.drag * dt); d[o + 3]! *= k; d[o + 4] = d[o + 4]! * k - this.pull * dt; d[o + 5]! *= k; d[o]! += d[o + 3]! * dt; d[o + 1]! += d[o + 4]! * dt; d[o + 2]! += d[o + 5]! * dt;
      const f = d[o + 6]! / d[o + 7]!, z = d[o + 8]!; let s: number;
      if (this.mode === 'puff') { s = (z + d[o + 9]! * d[o + 6]!) * (f < 0.12 ? f / 0.12 : f > 0.55 ? (1 - f) / 0.45 : 1); const near = Math.hypot(d[o]! - this.eye.x, d[o + 1]! - this.eye.y, d[o + 2]! - this.eye.z); s *= Math.max(0, Math.min(1, (near - 1.6) / 4.2)); E.set(d[o + 13]! + f, d[o + 13]! * 2, f * 0.8); Q.setFromEuler(E); S.set(s, s, s); }
      else if (this.mode === 'spark') { s = z * (1 - f) * Math.max(0.15, Math.min(1, (Math.hypot(d[o]! - this.eye.x, d[o + 1]! - this.eye.y, d[o + 2]! - this.eye.z) - 1) / 5)); P.set(d[o + 3]!, d[o + 4]!, d[o + 5]!); const l = P.length() || 1; Q.setFromUnitVectors(S.set(0, 0, 1), P.multiplyScalar(1 / l)); S.set(s, s, s * (1 + l * 0.22)); }
      else { s = z * (f > 0.8 ? (1 - f) * 5 : 1); const a = d[o + 13]! + d[o + 6]! * d[o + 9]!; E.set(a, a * 0.7, a * 1.3); Q.setFromEuler(E); S.set(s, s, s); }
      this.mesh.setMatrixAt(i, M.compose(P.set(d[o]!, d[o + 1]!, d[o + 2]!), Q, S)); A[i * 4] = Math.min(255, d[o + 10]! * 255); A[i * 4 + 1] = Math.min(255, d[o + 11]! * 255); A[i * 4 + 2] = Math.min(255, d[o + 12]! * 255); A[i * 4 + 3] = this.glow;
    }
    this.n = n; this.mesh.count = n; this.mesh.visible = n > 0; if (n) { this.mesh.instanceMatrix.clearUpdateRanges(); this.mesh.instanceMatrix.addUpdateRange(0, n * 16); this.mesh.instanceMatrix.needsUpdate = true; this.tint.clearUpdateRanges(); this.tint.addUpdateRange(0, n * 4); this.tint.needsUpdate = true; }
  }
  clear() { this.n = 0; this.mesh.count = 0; }
}
/** Dark lines that tyres leave while drifting. */
class Skids {
  readonly mesh: THREE.Mesh; private at = 0; private last = new Map<number, [THREE.Vector3, THREE.Vector3]>(); private g = new THREE.BufferGeometry(); private pos: Float32Array;
  constructor(private max: number) {
    this.pos = new Float32Array(max * 12); const nor = new Int8Array(max * 16), col = new Uint8Array(max * 16), uv = new Float32Array(max * 8), idx = new Uint16Array(max * 6), c = rgb('#4a382a'), k = kindNo('rubber');
    for (let i = 0; i < max * 4; i++) { nor[i * 4 + 1] = 127; col.set([c[0] * 255, c[1] * 255, c[2] * 255, k], i * 4); uv[i * 2] = i * 0.13; } for (let i = 0; i < max; i++) idx.set([i * 4, i * 4 + 1, i * 4 + 3, i * 4, i * 4 + 3, i * 4 + 2], i * 6);
    const p = new THREE.BufferAttribute(this.pos, 3); p.setUsage(THREE.DynamicDrawUsage); this.g.setAttribute('position', p); this.g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); this.g.setAttribute('aCol', new THREE.BufferAttribute(col, 4, true)); this.g.setAttribute('aUv', new THREE.BufferAttribute(uv, 2)); this.g.setIndex(new THREE.BufferAttribute(idx, 1)); this.mesh = new THREE.Mesh(this.g, craft({ double: true, smooth: true })); this.mesh.frustumCulled = false; this.mesh.userData.skip = true;
  }
  mark(id: number, x: number, y: number, z: number, rx: number, rz: number, on: boolean) {
    const o = this.last.get(id); if (!on) { if (o) this.last.delete(id); return; } const a = P.set(x - rx, y, z - rz), b = S.set(x + rx, y, z + rz); if (!o) { this.last.set(id, [a.clone(), b.clone()]); return; }
    const d = o[0].distanceTo(a); if (d < 0.45) return; if (d < 4) { const i = this.at++ % this.max; this.pos.set([o[0].x, o[0].y, o[0].z, o[1].x, o[1].y, o[1].z, a.x, a.y, a.z, b.x, b.y, b.z], i * 12); const p = this.g.getAttribute('position') as THREE.BufferAttribute; p.addUpdateRange(i * 12, 12); p.needsUpdate = true; } o[0].copy(a); o[1].copy(b);
  }
  frame() { (this.g.getAttribute('position') as THREE.BufferAttribute).onUpload(() => (this.g.getAttribute('position') as THREE.BufferAttribute).clearUpdateRanges()); }
  clear() { this.pos.fill(0); this.last.clear(); const p = this.g.getAttribute('position') as THREE.BufferAttribute; p.clearUpdateRanges(); p.needsUpdate = true; }
}
/** The dark, soft patch under each kart: without it they seem to float. One draw call for all. */
class Patches {
  readonly mesh: THREE.InstancedMesh; private dark: THREE.InstancedBufferAttribute; private m = new THREE.Matrix4();
  constructor() {
    const g = new THREE.PlaneGeometry(2.7, 3.5).rotateX(-Math.PI / 2); this.dark = new THREE.InstancedBufferAttribute(new Float32Array(8), 1); g.setAttribute('aDark', this.dark);
    const mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -8,
      vertexShader: 'in float aDark; out vec2 vP; out float vD; void main() { vP = position.xz; vD = aDark; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }',
      fragmentShader: 'layout(location = 0) out vec4 o; in vec2 vP; in float vD; void main() { float d = length(max(abs(vP) - vec2(0.45, 0.8), 0.0)), k = clamp(1.0 - d / 0.75, 0.0, 1.0); o = vec4(vec3(1.0 - vD * k * k * (3.0 - 2.0 * k)), 1.0); }' });
    this.mesh = new THREE.InstancedMesh(g, mat, 8); this.mesh.frustumCulled = false; this.mesh.count = 0; this.mesh.userData.skip = true;
  }
  start() { this.mesh.count = 0; }
  put(of: THREE.Matrix4, up: number, dark: number) { const n = this.mesh.count; if (n > 7 || dark <= 0) return; this.mesh.count++; this.m.makeTranslation(0, up, 0).premultiply(of); this.mesh.setMatrixAt(n, this.m); this.dark.setX(n, dark); this.mesh.instanceMatrix.needsUpdate = this.dark.needsUpdate = true; }
}
/** A tuft of cotton wool: a few soft balls grown together. */
const lump = () => {
  const P: [number, number, number, number][] = handheld ? [[0, 0, 0, 0.4], [0.3, 0.1, 0.1, 0.28], [-0.26, 0.14, -0.1, 0.3]] : [[0, 0, 0, 0.36], [0.3, 0.06, 0.1, 0.26], [-0.28, 0.1, -0.08, 0.27], [0.05, 0.28, -0.12, 0.25], [-0.04, -0.16, 0.26, 0.24], [0.1, 0.1, -0.3, 0.22]], pos: number[] = [], nor: number[] = [], uv: number[] = [], v = new THREE.Vector3();
  for (const [x, y, z, r] of P) { const g = new THREE.IcosahedronGeometry(r, handheld ? 1 : 2), p = g.getAttribute('position'), t = g.getAttribute('uv'); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + 0.1 * Math.sin(v.x * 31 + x * 9) * Math.sin(v.y * 27 + 2) * Math.sin(v.z * 33); pos.push(x + v.x * k, y + v.y * k, z + v.z * k); v.normalize().multiplyScalar(0.7).add(S.set(x, y, z)).normalize(); nor.push(v.x, v.y, v.z); uv.push(t.getX(i), t.getY(i)); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g;
};
export const WHITE: [number, number, number] = [0.93, 0.91, 0.87], TIER: [number, number, number][] = [[1, 0.85, 0.5], [0.35, 0.75, 1], [1, 0.55, 0.12], [0.85, 0.35, 1]];
const PAPER = ['#e2543f', '#2f9fc4', '#e8b32c', '#6fae3d', '#ede0c8', '#ee7f3a'].map(rgb), R = () => Math.random() - 0.5;
export class Effects {
  readonly group = new THREE.Group(); private puffs: Swarm; private sparks: Swarm; private chips: Swarm; readonly skids: Skids; readonly patches = new Patches(); private balls: { mesh: THREE.Mesh; t: number; r: number }[] = []; private ball: THREE.BufferGeometry; private few = handheld ? 0.45 : 1;
  constructor() {
    this.puffs = new Swarm(join([one(fromThree(lump(), 'cotton', '#ffffff', 1.4))], false), handheld ? 60 : 150, -0.5, 1.6, 0, 'puff');
    this.sparks = new Swarm(join([one(fromThree(new THREE.OctahedronGeometry(0.5), 'glow', '#ffffff'))], false), handheld ? 70 : 260, 16, 0.6, 0, 'spark');
    const c = new Maker(); c.face([[-0.5, 0, 0.35], [0.5, 0, 0.35], [0.5, 0, -0.35], [-0.5, 0, -0.35]], [1, 1, 1], kindNo('paper')); c.face([[-0.5, -0.06, -0.35], [0.5, -0.06, -0.35], [0.5, -0.06, 0.35], [-0.5, -0.06, 0.35]], [1, 1, 1], kindNo('paper')); this.chips = new Swarm(join([{ shape: c.shape, m: ID }], false), handheld ? 60 : 200, 9, 1.4, 0, 'chip');
    this.skids = new Skids(handheld ? 220 : 700); this.ball = join([one(fromThree(new THREE.IcosahedronGeometry(1, 3), 'glow', '#ffb648'))], false); this.group.add(this.puffs.mesh, this.sparks.mesh, this.chips.mesh, this.skids.mesh, this.patches.mesh);
  }
  puff(x: number, y: number, z: number, vx: number, vy: number, vz: number, size: number, life: number, c = WHITE, grow = 0.45) { this.puffs.add(x, y, z, vx + R() * 0.8, vy + Math.random() * 0.7, vz + R() * 0.8, life * (0.7 + Math.random() * 0.6), size * (0.7 + Math.random() * 0.6), grow, c); }
  /** A tongue of fire from the exhaust pipes. */ flame(x: number, y: number, z: number, vx: number, vy: number, vz: number, size: number, c: [number, number, number]) { this.sparks.add(x, y, z, vx + R() * 1.2, vy + R() * 0.8, vz + R() * 1.2, 0.10 + Math.random() * 0.10, size, 0, c); }
  spark(x: number, y: number, z: number, vx: number, vy: number, vz: number, size: number, c: [number, number, number]) { this.sparks.add(x, y, z, vx + R() * 5, vy + Math.random() * 4, vz + R() * 5, 0.25 + Math.random() * 0.35, size, 0, c); }
  confetti(x: number, y: number, z: number, n: number, power: number, colors = PAPER) { for (let i = 0; i < n * this.few; i++) this.chips.add(x + R(), y + R(), z + R(), R() * power * 2, Math.random() * power + 2, R() * power * 2, 0.8 + Math.random() * 1.2, 0.16 + Math.random() * 0.16, 6 + Math.random() * 9, colors[Math.floor(Math.random() * colors.length)]!); }
  ring(x: number, y: number, z: number, n: number, speed: number, size: number) { for (let i = 0; i < n * this.few; i++) { const a = (i / (n * this.few)) * Math.PI * 2; this.puff(x + Math.sin(a) * 0.6, y + 0.15, z + Math.cos(a) * 0.6, Math.sin(a) * speed, 0.4, Math.cos(a) * speed, size, 0.6); } }
  blast(x: number, y: number, z: number, r: number) {
    for (let i = 0; i < 34 * this.few; i++) { const a = Math.random() * 6.28, e = Math.random() * 1.4, s = r * (1.2 + Math.random() * 1.6); this.puffs.add(x, y + 0.5, z, Math.sin(a) * Math.cos(e) * s, Math.sin(e) * s, Math.cos(a) * Math.cos(e) * s, 0.7 + Math.random() * 0.8, r * 0.22 * (0.7 + Math.random()), r * 0.16, i % 4 ? WHITE : [0.85, 0.72, 0.55]); }
    for (let i = 0; i < 40 * this.few; i++) this.spark(x, y + 0.6, z, R() * r * 7, Math.random() * r * 4, R() * r * 7, 0.22, i % 2 ? [1, 0.7, 0.2] : [1, 0.4, 0.12]); this.confetti(x, y + 0.5, z, 22, r * 1.6);
    const m = new THREE.Mesh(this.ball, craft({ smooth: true })); m.position.set(x, y + 0.6, z); m.scale.setScalar(0.01); m.userData.skip = true; this.group.add(m); this.balls.push({ mesh: m, t: 0, r });
  }
  frame(dt: number, eye?: THREE.Vector3) { if (eye) { this.puffs.eye.copy(eye); this.sparks.eye.copy(eye); } this.puffs.frame(dt); this.sparks.frame(dt); this.chips.frame(dt); this.skids.frame(); this.balls = this.balls.filter((b) => { b.t += dt / 0.24; if (b.t >= 1) { b.mesh.removeFromParent(); (b.mesh.material as THREE.Material).dispose(); return false; } b.mesh.scale.setScalar(b.r * 0.62 * Math.sin(b.t * Math.PI) ** 0.6); return true; }); }
  clear() { this.puffs.clear(); this.sparks.clear(); this.chips.clear(); this.skids.clear(); for (const b of this.balls) b.mesh.removeFromParent(); this.balls = []; }
}
