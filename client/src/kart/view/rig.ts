/** A car as one mesh with moving parts, so that it costs a single draw call. Wheels turn and steer, the body leans and squats on its springs, the blower shakes. */
import * as THREE from 'three';
import { type KartState, PAINTS } from '../../../../shared/kart/types.ts';
import { boxShape, cylinderShape, join, type Bit, type Piece } from './geo.ts';
import { craft, FLAT, lin } from './gl.ts';
import type { Kind } from './kinds.ts';

const BONES = 12, X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), q = new THREE.Quaternion(), m = new THREE.Matrix4(), v = new THREE.Vector3(), ID = new THREE.Matrix4();
interface Node { name: string; rest: THREE.Matrix4; up: number; bone: number; turn: THREE.Quaternion; move: THREE.Vector3; world: THREE.Matrix4 }
/** Where a car is: its place, and which way is forward and up. Upside down in loops. */
export interface Stand { x: number; y: number; z: number; f: THREE.Vector3; u: THREE.Vector3 }
/** One rounded box with 80 triangles for each moving part. */
function boxes(of: THREE.BufferGeometry): THREE.BufferGeometry {
  const P = of.getAttribute('position'), N = of.getAttribute('aBone'), box = new Map<number, THREE.Box3>(), ball = new THREE.IcosahedronGeometry(1, 1).getAttribute('position'), pos: number[] = [], bone: number[] = [];
  for (let i = 0; i < P.count; i++) { const n = N ? N.getX(i) : 0; let b = box.get(n); if (!b) box.set(n, (b = new THREE.Box3())); b.expandByPoint(v.fromBufferAttribute(P, i)); }
  const c = new THREE.Vector3(), h = new THREE.Vector3(), round = (q: number) => Math.sign(q) * Math.sqrt(Math.abs(q));
  for (const [n, b] of box) { b.getCenter(c); b.getSize(h).multiplyScalar(0.44); for (let i = 0; i < ball.count; i++) { pos.push(c.x + round(ball.getX(i)) * h.x, c.y + round(ball.getY(i)) * h.y, c.z + round(ball.getZ(i)) * h.z); bone.push(n); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aBone', new THREE.BufferAttribute(new Uint8Array(bone), 1)); return g;
}
/** For a car far away on a phone: corners that lie close together become one. It uses the same data, only the list of triangles is new and shorter. */
function coarse(of: THREE.BufferGeometry, cell = 0.15): THREE.BufferGeometry {
  const P = of.getAttribute('position'), N = of.getAttribute('aBone'), C = of.getAttribute('aCol'), I = of.index, first = new Map<string, number>(), to = new Uint32Array(P.count), o: number[] = [], seen = new Set<string>(), f = (a: number) => Math.round(a / cell);
  for (let i = 0; i < P.count; i++) { const k = `${N ? N.getX(i) : 0},${f(P.getX(i))},${f(P.getY(i))},${f(P.getZ(i))},${C ? `${Math.round(C.getX(i) * 4)}${Math.round(C.getY(i) * 4)}${Math.round(C.getZ(i) * 4)}` : ''}`, had = first.get(k); if (had === undefined) first.set(k, i); to[i] = had ?? i; }
  for (let i = 0, n = I ? I.count : P.count; i < n; i += 3) { const [a, b, c] = [0, 1, 2].map((j) => to[I ? I.getX(i + j) : i + j]!) as [number, number, number]; if (a === b || b === c || a === c) continue; const k = `${Math.min(a, b, c)},${a + b + c},${Math.max(a, b, c)}`; if (!seen.has(k)) { seen.add(k); o.push(a, b, c); } }
  const g = new THREE.BufferGeometry(); for (const n in of.attributes) g.setAttribute(n, of.attributes[n]!); g.setIndex(o); g.boundingSphere = of.boundingSphere; return g;
}
const WHEELS = ['wheelFL', 'wheelFR', 'wheelBL', 'wheelBR'] as const;
/** A rough car from boxes and drums, as long as its real model is not there. */
function dummy(): Bit {
  const bit = (name: string, x: number, y: number, z: number, kids: Bit[] = [], shape: Bit['shape'] = null): Bit => ({ name, at: new THREE.Matrix4().makeTranslation(x, y, z), shape, kids }), box = (k: Kind, c: string, x: number, y: number, z: number, w: number, h: number, d: number, e = 0.06) => bit('', x, y, z, [], boxShape(k, c, w, h, d, e));
  const wheel = (name: string, x: number, z: number, r: number, w: number) => { const drum = (k: Kind, c: string, a: number, l: number): Bit => ({ name: '', at: new THREE.Matrix4().makeRotationZ(-Math.PI / 2).setPosition(-l / 2, 0, 0), shape: cylinderShape(k, c, a, l, 18), kids: [] }), spoke = (i: number): Bit => ({ name: '', at: new THREE.Matrix4().makeRotationX((i * Math.PI) / 5).multiply(new THREE.Matrix4().makeTranslation(0, -r * 0.6, 0)), shape: boxShape('chrome', '#c9ced6', w + 0.05, r * 1.2, 0.07, 0.01), kids: [] }); return bit(name, x, r, z, [drum('rubber', '#1b1b1d', r, w), drum('dark', '#101012', r * 0.68, w + 0.02), ...[0, 1, 2, 3, 4].map(spoke)]); };
  return bit('car', 0, 0, 0, [wheel('m_wheelFL', 0.6, 0.66, 0.24, 0.2), wheel('m_wheelFR', -0.6, 0.66, 0.24, 0.2), wheel('m_wheelBL', 0.6, -0.62, 0.31, 0.26), wheel('m_wheelBR', -0.6, -0.62, 0.31, 0.26), bit('m_body', 0, 0, 0, [box('lacquer', '#ffffff', 0, 0.16, 0, 1.14, 0.3, 2.05), box('lacquer', '#ffffff', 0, 0.44, -0.24, 0.92, 0.26, 0.95, 0.1), box('glass', '#15181d', 0, 0.47, -0.24, 0.94, 0.16, 0.8, 0.02), box('chrome', '#d5dae0', 0, 0.2, -1.0, 1.0, 0.12, 0.12), box('chrome', '#d5dae0', 0, 0.16, 1.0, 1.0, 0.1, 0.1), box('glow', '#ff2a1a', 0.38, 0.34, -1.02, 0.2, 0.07, 0.02, 0), box('glow', '#ff2a1a', -0.38, 0.34, -1.02, 0.2, 0.07, 0.02, 0), bit('m_blower', 0, 0.46, 0.55, [box('chrome', '#dfe4ea', 0, 0, 0, 0.34, 0.2, 0.42), box('dark', '#222327', 0, 0.2, 0.02, 0.3, 0.1, 0.34)]), bit('e_exhaustL', 0.36, 0.2, -1.08), bit('e_exhaustR', -0.36, 0.2, -1.08)])]);
}
let spare: Bit | null = null;
export class Rig {
  readonly root = new THREE.Group(); readonly mesh: THREE.Mesh; readonly mat: THREE.ShaderMaterial; private nodes: Node[] = []; private by = new Map<string, Node>(); private full: THREE.BufferGeometry; private low: THREE.BufferGeometry; private shade?: THREE.BufferGeometry; private far?: THREE.BufferGeometry; private roll = [0, 0]; /** Radius of the front and of the back wheels. */ readonly r = [0.24, 0.3]; private lean = 0; private squat = 0; private was = 0; private flip = 0; private slip = 0;
  /** Middle height of the body, for the force field. */ readonly size = new THREE.Box3();
  constructor(car: Bit | undefined, paint: number) {
    const list: Piece[] = []; let bones = 1;
    // Only the moving parts get a bone of their own. What hangs below them is part of them.
    const walk = (b: Bit, up: number, here: THREE.Matrix4) => {
      let at = here.clone().multiply(b.at); const own = b.name.startsWith('m_'), mark = b.name.startsWith('e_');
      if (own || mark) { const n: Node = { name: b.name.slice(2), rest: at, up, bone: own ? Math.min(bones++, BONES - 1) : -1, turn: new THREE.Quaternion(), move: new THREE.Vector3(), world: new THREE.Matrix4() }; up = this.nodes.push(n) - 1; if (!this.by.has(n.name)) this.by.set(n.name, n); at = new THREE.Matrix4(); }
      if (b.shape) { let j = up; while (j >= 0 && this.nodes[j]!.bone < 0) j = this.nodes[j]!.up; list.push({ shape: b.shape, m: at, bone: j < 0 ? 0 : this.nodes[j]!.bone }); }
      b.kids.forEach((k) => walk(k, up, at));
    };
    walk(car ?? (spare ??= dummy()), -1, ID); if (bones > BONES) console.warn('too many moving parts:', bones);
    this.full = join(list, false); this.low = join(list, true); this.mat = craft({ bones: BONES }); this.paint(paint); this.mesh = new THREE.Mesh(this.full, this.mat); this.mesh.userData.flat = FLAT.bones(BONES, this.mat); this.mesh.frustumCulled = false; this.root.add(this.mesh); this.pose();
    // How large the wheels are, and the whole car.
    const P = this.full.getAttribute('position'), N = this.full.getAttribute('aBone'); for (let i = 0; i < P.count; i++) { const b = N.getX(i), n = b ? this.nodes.find((e) => e.bone === b) : undefined; v.fromBufferAttribute(P, i); if (n) { const w = WHEELS.indexOf(n.name as 'wheelFL'); if (w >= 0) this.r[w >> 1] = Math.max(i ? this.r[w >> 1]! : 0, Math.hypot(v.y, v.z)); v.applyMatrix4(n.world); } this.size.expandByPoint(v); }
  }
  paint(n: number) { lin(PAINTS[n % PAINTS.length]!.color, this.mat.uniforms.uPaint!.value as THREE.Color); }
  has(name: string) { return this.by.has(name); }
  /** plain: a round box for each part is enough for the shadow (phones). far: the coarse version will do. */
  detail(high: boolean, plain = false, far = false) { this.mesh.geometry = high ? this.full : far ? (this.far ??= coarse(this.low)) : this.low; this.mesh.userData.shade = plain ? (this.shade ??= boxes(this.low)) : this.low; }
  /** 1: solid, 0: not there. */ thin(a: number) { this.mat.uniforms.uThin!.value = a; }
  turn(name: string, axis: THREE.Vector3, a: number, add = false) { const n = this.by.get(name); if (!n) return; if (add) n.turn.multiply(q.setFromAxisAngle(axis, a)); else n.turn.setFromAxisAngle(axis, a); }
  /** Place of a part, relative to the car. */
  where(name: string, to: THREE.Vector3): THREE.Vector3 | null { const n = this.by.get(name); return n ? to.setFromMatrixPosition(n.world) : null; }
  pose() { const B = this.mat.uniforms.uBones!.value as THREE.Matrix4[]; for (const n of this.nodes) { m.makeRotationFromQuaternion(n.turn).setPosition(n.move); if (n.up >= 0) n.world.multiplyMatrices(this.nodes[n.up]!.world, n.rest).multiply(m); else n.world.multiplyMatrices(n.rest, m); if (n.bone > 0) B[n.bone]!.copy(n.world); } }
  /** Drives all movements from the state of the car. t: seconds. */
  live(k: KartState, dt: number, t: number) {
    const f = Math.min(1, dt * 9), sp = Math.min(1, Math.abs(k.speed) / 25), acc = (k.speed - this.was) / Math.max(dt, 1e-3); this.was = k.speed; for (const i of [0, 1]) this.roll[i] = (this.roll[i]! + (k.speed * dt) / this.r[i]!) % (Math.PI * 200);
    // Back wheels spin faster than the car moves when it drifts or shoots off.
    this.slip += ((k.boost > 0 || k.drift ? 1 : 0) - this.slip) * f; this.roll[1] = this.roll[1]! + this.slip * dt * 30;
    this.lean += (k.steer * 0.09 * sp + k.drift * 0.07 - this.lean) * f; this.squat += (Math.max(-0.05, Math.min(0.07, acc * 0.0018)) + (k.boost > 0 ? 0.02 : 0) - this.squat) * f;
    for (const w of ['wheelFL', 'wheelFR']) { this.turn(w, Y, -(k.steer * 0.42 - k.drift * 0.5)); this.turn(w, X, this.roll[0]!, true); } for (const w of ['wheelBL', 'wheelBR']) this.turn(w, X, this.roll[1]!);
    const buzz = 0.35 + sp * 0.65; this.turn('body', X, -this.squat + Math.sin(t * 47 + k.id) * 0.002 * buzz); this.turn('body', Z, this.lean + Math.sin(t * 31 + k.id * 2) * 0.003 * buzz, true); const b = this.by.get('body'); if (b) b.move.set(0, Math.sin(t * 23 + k.id) * 0.004 * sp + (k.ground ? 0 : 0.03), 0);
    const e = this.by.get('blower'); if (e) { e.move.set(Math.sin(t * 91) * 0.005 * buzz, Math.sin(t * 77 + 1) * 0.008 * buzz, 0); e.turn.setFromAxisAngle(Z, Math.sin(t * 83 + k.id) * 0.03 * buzz); } this.pose();
  }
  /** Puts the whole car where it is: slope, loop, drift angle, spinning, tricks, being small. */
  put(k: KartState, dt: number, s: Stand) {
    const r = this.root, small = k.zap > 0 ? 0.6 : 1, flat = k.squash > 0 ? 0.4 : 1; r.position.set(s.x, s.y, s.z); v.crossVectors(s.u, s.f).normalize(); m.makeBasis(v, s.u, s.f); r.quaternion.setFromRotationMatrix(m);
    let a = k.slide; if (k.spin > 0) a += Math.min(1, k.spin / 66) ** 1.4 * Math.PI * 4; r.quaternion.multiply(q.setFromAxisAngle(Y, a));
    this.flip = k.hop === 200 ? this.flip + dt * 9.5 : 0; if (this.flip) { a = Math.min(Math.PI * 2, this.flip); r.quaternion.multiply(q.setFromAxisAngle(k.id % 2 ? Z : Y, a)); r.position.addScaledVector(s.u, Math.sin(Math.min(Math.PI, a / 2)) * 0.5); }
    const c = r.scale, e = Math.min(1, dt * 10); c.x += (small * (flat < 1 ? 1.25 : 1) - c.x) * e; c.z = c.x; c.y += (small * flat - c.y) * e;
    const T = this.mat.uniforms.uTint!.value as THREE.Vector4; if (k.gold > 0) T.set(0.5, 1.3, 2.2, k.gold < 70 && (k.gold >> 3) & 1 ? 0.1 : 0.45); else if (k.safe > 0 && !k.done && (k.safe >> 2) & 1) T.set(1, 1, 1, 0.45); else T.set(0, 0, 0, 0);
  }
  dispose() { this.full.dispose(); this.low.dispose(); this.far?.dispose(); this.shade?.dispose(); this.mat.dispose(); (this.mesh.userData.flat as THREE.Material).dispose(); this.root.removeFromParent(); }
}
