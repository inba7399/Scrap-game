/** A racer in a kart as one mesh with moving parts, so that it costs a single draw call. */
import * as THREE from 'three';
import type { KartState } from '../../../../shared/kart/types.ts';
import { join, type Bit, type Piece } from './geo.ts';
import { craft, FLAT } from './gl.ts';

const BONES = 32, X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), q = new THREE.Quaternion(), m = new THREE.Matrix4(), v = new THREE.Vector3();
interface Node { name: string; rest: THREE.Matrix4; up: number; bone: number; turn: THREE.Quaternion; world: THREE.Matrix4 }
const ID = new THREE.Matrix4();
/** One rounded box with 80 triangles for each moving part. */
function boxes(of: THREE.BufferGeometry): THREE.BufferGeometry {
  const P = of.getAttribute('position'), N = of.getAttribute('aBone'), box = new Map<number, THREE.Box3>(), ball = new THREE.IcosahedronGeometry(1, 1).getAttribute('position'), pos: number[] = [], bone: number[] = [];
  for (let i = 0; i < P.count; i++) { const n = N ? N.getX(i) : 0; let b = box.get(n); if (!b) box.set(n, (b = new THREE.Box3())); b.expandByPoint(v.fromBufferAttribute(P, i)); }
  const c = new THREE.Vector3(), h = new THREE.Vector3(), round = (q: number) => Math.sign(q) * Math.sqrt(Math.abs(q));
  for (const [n, b] of box) { b.getCenter(c); b.getSize(h).multiplyScalar(0.44); for (let i = 0; i < ball.count; i++) { pos.push(c.x + round(ball.getX(i)) * h.x, c.y + round(ball.getY(i)) * h.y, c.z + round(ball.getZ(i)) * h.z); bone.push(n); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aBone', new THREE.BufferAttribute(new Uint8Array(bone), 1)); return g;
}
/** For a kart far away on a phone: corners that lie close together become one. It uses the same data, only the list of triangles is new and shorter. */
function coarse(of: THREE.BufferGeometry, cell = 0.15): THREE.BufferGeometry {
  const P = of.getAttribute('position'), N = of.getAttribute('aBone'), C = of.getAttribute('aCol'), I = of.index, first = new Map<string, number>(), to = new Uint32Array(P.count), o: number[] = [], seen = new Set<string>(), f = (a: number) => Math.round(a / cell);
  for (let i = 0; i < P.count; i++) { const k = `${N ? N.getX(i) : 0},${f(P.getX(i))},${f(P.getY(i))},${f(P.getZ(i))},${C ? `${Math.round(C.getX(i) * 4)}${Math.round(C.getY(i) * 4)}${Math.round(C.getZ(i) * 4)}` : ''}`, had = first.get(k); if (had === undefined) first.set(k, i); to[i] = had ?? i; }
  for (let i = 0, n = I ? I.count : P.count; i < n; i += 3) { const [a, b, c] = [0, 1, 2].map((j) => to[I ? I.getX(i + j) : i + j]!) as [number, number, number]; if (a === b || b === c || a === c) continue; const k = `${Math.min(a, b, c)},${a + b + c},${Math.max(a, b, c)}`; if (!seen.has(k)) { seen.add(k); o.push(a, b, c); } }
  const g = new THREE.BufferGeometry(); for (const n in of.attributes) g.setAttribute(n, of.attributes[n]!); g.setIndex(o); g.boundingSphere = of.boundingSphere; return g;
}
export class Rig {
  readonly root = new THREE.Group(); readonly mesh: THREE.Mesh; readonly mat: THREE.ShaderMaterial; private nodes: Node[] = []; private by = new Map<string, Node>(); private full: THREE.BufferGeometry; private low: THREE.BufferGeometry; private shade?: THREE.BufferGeometry; private far?: THREE.BufferGeometry; private wheels = 0; private lean = 0; private look = 0; private bob = 0; private squat = 0; private was = 0; private cheer = 0; private flip = 0;
  constructor(kart: Bit | undefined, racer: Bit | undefined, color: [number, number, number]) {
    const list: Piece[] = []; let bones = 0;
    const walk = (b: Bit, up: number, set: string) => {
      const n: Node = { name: b.name, rest: b.at, up, bone: -1, turn: new THREE.Quaternion(), world: new THREE.Matrix4() }, i = this.nodes.push(n) - 1; if (b.name && !this.by.has(b.name)) this.by.set(b.name, n);
      if (b.shape) { n.bone = Math.min(bones++, BONES - 1); list.push({ shape: b.shape, m: ID, bone: n.bone, tint: b.name === 'flag' ? color : undefined }); }
      b.kids.forEach((k) => walk(k, i, set)); if (set === 'kart' && b.name === 'seat' && racer) walk(racer, i, 'racer');
    };
    if (kart) walk(kart, -1, 'kart'); if (racer && !this.by.has('hips')) walk(racer, -1, 'racer'); if (bones > BONES) console.warn('too many moving parts:', bones);
    this.full = join(list, false); this.low = join(list, true); this.mat = craft({ bones: BONES }); this.mesh = new THREE.Mesh(this.full, this.mat); this.mesh.userData.flat = FLAT.bones(BONES, this.mat); this.mesh.frustumCulled = false; this.root.add(this.mesh); this.pose();
  }
  has(name: string) { return this.by.has(name); }
  /** plain: a round box for each part is enough for the shadow (phones). far: the coarse version will do. */
  detail(high: boolean, plain = false, far = false) { this.mesh.geometry = high ? this.full : far ? (this.far ??= coarse(this.low)) : this.low; this.mesh.userData.shade = plain ? (this.shade ??= boxes(this.low)) : undefined; }
  turn(name: string, axis: THREE.Vector3, a: number, add = false) { const n = this.by.get(name); if (!n) return; if (add) n.turn.multiply(q.setFromAxisAngle(axis, a)); else n.turn.setFromAxisAngle(axis, a); }
  /** Place of a part, relative to the kart. */
  where(name: string, to: THREE.Vector3): THREE.Vector3 | null { const n = this.by.get(name); return n ? to.setFromMatrixPosition(n.world) : null; }
  pose() { const B = this.mat.uniforms.uBones!.value as THREE.Matrix4[]; for (const n of this.nodes) { m.makeRotationFromQuaternion(n.turn); if (n.up >= 0) n.world.multiplyMatrices(this.nodes[n.up]!.world, n.rest).multiply(m); else n.world.multiplyMatrices(n.rest, m); if (n.bone >= 0) B[n.bone]!.copy(n.world); } }
  /** Drives all movements from the state of the kart. t: seconds. */
  live(k: KartState, dt: number, t: number, back: boolean, cheer: boolean) {
    const f = Math.min(1, dt * 9), sp = Math.min(1, Math.abs(k.speed) / 25), acc = (k.speed - this.was) / Math.max(dt, 1e-3); this.was = k.speed; this.wheels += (k.speed * dt) / 0.36;
    this.lean += (-k.steer * 0.16 * sp + k.drift * -0.10 - this.lean) * f; this.look += ((back ? 2.5 : -k.steer * 0.5) - this.look) * Math.min(1, dt * 12); this.squat += (Math.max(-0.06, Math.min(0.09, acc * 0.0022)) - this.squat) * f; this.cheer += ((cheer ? 1 : 0) - this.cheer) * Math.min(1, dt * 6); this.bob = Math.sin(t * 31 + k.id) * 0.006 * sp + Math.sin(t * 19 + k.id * 2) * 0.005 * sp + Math.sin(t * 11 + k.id) * 0.006 * (1 - sp);
    for (const w of ['wheelFL', 'wheelFR']) { this.turn(w, Y, -k.steer * 0.45); this.turn(w, X, this.wheels, true); } for (const w of ['wheelBL', 'wheelBR']) this.turn(w, X, this.wheels);
    this.turn('body', X, -this.squat); this.turn('body', Z, -this.lean * 0.35, true); this.turn('wheel', Z, k.steer * 1.1); this.turn('key', Z, t * (2 + sp * 9));
    this.turn('torso', Z, this.lean * 1.2); this.turn('torso', X, sp * 0.05 - this.cheer * 0.12, true); this.turn('torso', Y, back ? 0.5 : -k.steer * 0.12, true); this.turn('head', Y, this.look * (back ? 0.75 : 0.8)); this.turn('head', Z, -this.lean * 0.8, true); this.turn('head', X, Math.sin(t * 9 + k.id) * 0.02 * sp - this.cheer * 0.15, true);
    const hit = k.spin > 0 ? 1 : 0, c = this.cheer, wave = Math.sin(t * 11) * 0.25 * c, s = k.steer * 0.32 * (1 - c);
    this.turn('armL', X, -s - c * 1.9 - hit * 1.4 + wave); this.turn('armR', X, s - c * 1.9 - hit * 1.4 - wave); this.turn('armL', Z, c * 0.35 + hit * 0.3, true); this.turn('armR', Z, -c * 0.35 - hit * 0.3, true);
    const w = 0.12 + sp * 0.35, fly = sp * 0.9; this.turn('scarf1', X, fly * 0.9); this.turn('scarf1', Y, Math.sin(t * 10) * w, true); this.turn('scarf2', X, fly * 0.3 + Math.sin(t * 13 + 1) * w * 0.7); this.turn('scarf2', Y, Math.sin(t * 13) * w, true);
    this.turn('tail1', Y, Math.sin(t * 5.3) * 0.16 - this.lean); this.turn('tail1', X, Math.sin(t * 7.1) * 0.06 * sp, true); this.turn('tail2', Y, Math.sin(t * 5.3 - 0.8) * 0.2); this.turn('earL', X, -sp * 0.18 + Math.sin(t * 17) * 0.04 * sp); this.turn('earR', X, -sp * 0.18 + Math.sin(t * 17 + 1) * 0.04 * sp); this.pose();
  }
  /** Puts the whole kart where it is: slope, drift angle, spinning, tricks, being small or flat. */
  put(k: KartState, dt: number, up: THREE.Vector3) {
    const r = this.root, small = k.zap > 0 ? 0.58 : 1, flat = k.squash > 0 ? 0.35 : 1; up.lerp(v.set(k.nx, k.ny, k.nz), Math.min(1, dt * (k.ground ? 14 : 4))).normalize(); r.position.set(k.x, k.y + this.bob, k.z);
    let yaw = k.yaw + k.slide; if (k.spin > 0) yaw += Math.min(1, k.spin / 66) ** 1.4 * Math.PI * 4; q.setFromAxisAngle(Y, yaw); r.quaternion.setFromUnitVectors(Y, up).multiply(q);
    this.flip = k.hop === 200 ? this.flip + dt * 9.5 : 0; if (this.flip) { const a = Math.min(Math.PI * 2, this.flip); r.quaternion.multiply(q.setFromAxisAngle(k.id % 2 ? Z : Y, a)); r.position.y += Math.sin(Math.min(Math.PI, a / 2)) * 0.5; }
    const s = r.scale, a = Math.min(1, dt * 10); s.x += (small * (flat < 1 ? 1.25 : 1) - s.x) * a; s.z = s.x; s.y += (small * flat - s.y) * a;
    const T = this.mat.uniforms.uTint!.value as THREE.Vector4; if (k.gold > 0) T.set(1.65, 0.86, 0.12, k.gold < 70 && (k.gold >> 3) & 1 ? 0.2 : 0.85); else if (k.safe > 0 && !k.done && (k.safe >> 2) & 1) T.set(1, 1, 1, 0.5); else T.set(0, 0, 0, 0);
  }
  dispose() { this.full.dispose(); this.low.dispose(); this.far?.dispose(); this.shade?.dispose(); this.mat.dispose(); (this.mesh.userData.flat as THREE.Material).dispose(); this.root.removeFromParent(); }
}
