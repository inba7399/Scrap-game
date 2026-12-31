/** Item boxes, buttons, rockets, puddles, bombs, shields and the crane. Many of a kind are drawn at once. */
import * as THREE from 'three';
import { handheld } from '../../device.ts';
import type { Place, Track } from '../../../../shared/kart/track.ts';
import { THING, type KartState, type Thing } from '../../../../shared/kart/types.ts';
import { boxShape, cylinderShape, fromThree, join, pieces, type Bit, type Shape } from './geo.ts';
import { craft, FLAT, U } from './gl.ts';
import type { Effects } from './fx.ts';
import { TIER, WHITE } from './fx.ts';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), N = new THREE.Vector3(), E = new THREE.Euler(), ID = new THREE.Matrix4();
class Many {
  readonly mesh: THREE.InstancedMesh; n = 0;
  constructor(shape: { bit?: Bit; plain: Shape }, max: number, low: boolean) { this.mesh = new THREE.InstancedMesh(join(shape.bit ? pieces(shape.bit, ID) : [{ shape: shape.plain, m: ID }], low), craft(), max); this.mesh.frustumCulled = false; this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.userData.flat = FLAT.plain; this.mesh.count = 0; }
  begin() { this.n = 0; }
  put(m: THREE.Matrix4) { if (this.n < this.mesh.instanceMatrix.count) this.mesh.setMatrixAt(this.n++, m); }
  end() { this.mesh.count = this.n; this.mesh.visible = this.n > 0; if (this.n) { this.mesh.instanceMatrix.clearUpdateRanges(); this.mesh.instanceMatrix.addUpdateRange(0, this.n * 16); this.mesh.instanceMatrix.needsUpdate = true; } }
}
/** A dome of glass: only its rim is bright. */
const dome = () => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, defines: handheld ? { PHONE: 1 } : {}, uniforms: { uTime: U.uTime, uC: { value: new THREE.Color(0.55, 0.85, 1) }, uK: { value: 1 } }, vertexShader: `out vec3 vN, vE; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vN = mat3(modelMatrix) * normal; vE = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `layout(location = 0) out vec4 o; uniform vec3 uC; uniform float uTime, uK; in vec3 vN, vE; void main() { vec3 n = normalize(vN), e = normalize(vE); float r = pow(1.0 - abs(dot(n, e)), 2.2), b = smoothstep(0.93, 0.97, dot(reflect(-e, n), normalize(vec3(0.4, 0.8, 0.3)))); float a = clamp(r * 0.75 + 0.07 + b * 0.8, 0.0, 0.95) * uK; o = vec4(uC * (0.6 + r * 1.4) + b, a);
  #ifndef PHONE
  o.rgb *= 1.5;
  #endif
  }` });

export class Props {
  readonly group = new THREE.Group(); private box: Many; private inner: Many | null = null; private button: Many; private kinds = new Map<number, Many>(); private domes: THREE.Mesh[] = []; private hooks: THREE.Mesh[] = []; private pop: Float32Array; private popB: Float32Array; private far = handheld ? 95 : 260; private seen = new Map<number, THREE.Vector3>();
  constructor(readonly track: Track, things: Map<string, Bit>, private fx: Effects) {
    const low = handheld, get = (id: string, plain: Shape) => ({ bit: things.get(id), plain }), card = boxShape('card', '#c49a6c', 1.6, 1.6, 1.6);
    const all = things.get('box'), strip = (b: Bit, keep: boolean): Bit => ({ ...b, kids: b.kids.filter((k) => (k.name === 'inner') === keep || (!keep && k.name !== 'inner')).map((k) => strip(k, keep)) }); void strip;
    this.box = new Many({ bit: all, plain: card }, track.boxes.length + 1, low); this.button = new Many(get('button', cylinderShape('gloss', '#e8b32c', 0.45, 0.14, 14)), track.buttons.length + 1, low);
    const add = (k: number, id: string, plain: Shape, max: number) => this.kinds.set(k, new Many(get(id, plain), max, low)); add(THING.ROCKET, 'rocket', cylinderShape('cork', '#c08f58', 0.3, 1), 12); add(THING.SEEKER, 'seeker', cylinderShape('paint', '#b3352b', 0.3, 1), 8); add(THING.COMET, 'comet', cylinderShape('paint', '#2d3050', 0.4, 1.4), 3); add(THING.JAM, 'jam', cylinderShape('gloss', '#8c1f33', 1.1, 0.08), 24); add(THING.BOMB, 'bomb', cylinderShape('metal', '#c89b3c', 0.6, 1), 12);
    this.group.add(this.box.mesh, this.button.mesh, ...[...this.kinds.values()].map((m) => m.mesh)); this.pop = new Float32Array(track.boxes.length).fill(1); this.popB = new Float32Array(track.buttons.length).fill(1);
    const g = things.get('shield'), geo = g ? join(pieces(g, ID), true) : join([{ shape: { full: fromThree(new THREE.SphereGeometry(1.5, 18, 10, 0, 6.3, 0, 1.7), 'glass', '#cfe8f0'), low: fromThree(new THREE.SphereGeometry(1.5, 12, 7, 0, 6.3, 0, 1.7), 'glass', '#cfe8f0') }, m: ID }], true), hook = things.get('crane'), hg = join(hook ? pieces(hook, ID) : [{ shape: cylinderShape('metal', '#c89b3c', 0.08, 8, 8), m: ID }], low);
    for (let i = 0; i < 6; i++) { const d = new THREE.Mesh(geo, dome()); d.visible = false; d.renderOrder = 20; d.userData.skip = true; this.domes.push(d); const h = new THREE.Mesh(hg, this.box.mesh.material as THREE.Material); h.visible = false; const single = craft(); h.material = single; this.hooks.push(h); this.group.add(d, h); }
  }
  private stand(p: Place, up: number, turn: number, s: number) { N.set(p.nx, p.ny, p.nz); Q.setFromUnitVectors(UP, N).multiply(new THREE.Quaternion().setFromAxisAngle(UP, turn)); return M.compose(P.set(p.x + p.nx * up, p.y + p.ny * up, p.z + p.nz * up), Q, S.set(s, s, s)); }
  frame(t: number, tick: number, dt: number, eye: THREE.Vector3, ahead: THREE.Vector3, boxes: Uint32Array, buttons: Uint32Array) {
    const near = (p: Place) => { const x = p.x - eye.x, y = p.y - eye.y, z = p.z - eye.z, d = x * x + y * y + z * z; return d < this.far * this.far && x * ahead.x + y * ahead.y + z * ahead.z > -6; };
    this.box.begin(); this.track.boxes.forEach((p, i) => { const there = (boxes[i] ?? 0) <= tick; this.pop[i] = there ? Math.min(1, this.pop[i]! + dt * 3) : 0; const s = this.pop[i]!; if (s > 0.02 && near(p)) this.box.put(this.stand(p, 0.35 + Math.sin(t * 2.2 + i) * 0.12, t * 1.1 + i * 0.7, s * (1 + Math.sin(s * Math.PI) * 0.3))); }); this.box.end();
    this.button.begin(); this.track.buttons.forEach((p, i) => { const there = (buttons[i] ?? 0) <= tick; this.popB[i] = there ? Math.min(1, this.popB[i]! + dt * 4) : 0; const s = this.popB[i]!; if (s > 0.02 && near(p)) this.button.put(this.stand(p, 0.25 + Math.sin(t * 3 + i * 0.6) * 0.08, t * 2.6 + i * 0.5, s)); }); this.button.end();
  }
  things(list: readonly Thing[], t: number, dt: number, eye: THREE.Vector3) {
    for (const m of this.kinds.values()) m.begin();
    for (const q of list) {
      const m = this.kinds.get(q.kind); if (!m) continue; const last = this.seen.get(q.id) ?? new THREE.Vector3(q.x, q.y, q.z), far = Math.hypot(q.x - eye.x, q.y - eye.y, q.z - eye.z) > 170;
      let pitch = 0, roll = 0, s = 1, up = 0; const sp = Math.hypot(q.vx, q.vz); if (q.kind <= 3) { pitch = -Math.atan2(q.vy, Math.max(4, sp)); roll = t * 7 + q.id; up = 0.55; } else if (q.kind === THING.BOMB) { roll = 0; pitch = sp > 1 ? t * sp : Math.sin(t * 40) * 0.08; s = 1 + Math.max(0, q.t - 90) / 60 * 0.12 * (1 + Math.sin(t * 34)); } else s = Math.min(1, 0.3 + q.t / 14);
      E.set(pitch, q.yaw, roll, 'YXZ'); m.put(M.compose(P.set(q.x, q.y + up, q.z), Q.setFromEuler(E), S.set(s, s, s)));
      if (q.kind <= 3 && !far) { const c = q.kind === THING.SEEKER ? TIER[2]! : q.kind === THING.COMET ? TIER[3]! : TIER[0]!, k = Math.min(3, last.distanceTo(P) / 0.7); for (let i = 0; i < k * (handheld ? 0.5 : 1); i++) { const f = i / Math.max(1, k); this.fx.puff(last.x + (q.x - last.x) * f, q.y + up, last.z + (q.z - last.z) * f, -q.vx * 0.06, 0.3, -q.vz * 0.06, q.kind === THING.COMET ? 0.7 : 0.42, 0.55, WHITE); } if (Math.random() < dt * (handheld ? 25 : 70)) this.fx.spark(q.x - q.vx * 0.02, q.y + up, q.z - q.vz * 0.02, -q.vx * 0.25, 1, -q.vz * 0.25, 0.16, c); }
      last.set(q.x, q.y + up, q.z); this.seen.set(q.id, last);
    }
    if (this.seen.size > list.length + 20) for (const id of this.seen.keys()) if (!list.some((q) => q.id === id)) this.seen.delete(id); for (const m of this.kinds.values()) m.end();
  }
  karts(list: readonly KartState[], t: number) {
    for (let i = 0; i < 6; i++) { const k = list[i], d = this.domes[i]!, h = this.hooks[i]!; d.visible = !!k && k.shield > 0 && !k.rescue; if (k && d.visible) { d.position.set(k.x, k.y - 0.1, k.z); d.rotation.y = t; d.scale.setScalar(1 + Math.sin(t * 5) * 0.015); (d.material as THREE.ShaderMaterial).uniforms.uK!.value = k.shield < 120 && (k.shield >> 3) & 1 ? 0.35 : 1; } h.visible = !!k && k.rescue > 0 && k.rescue < 72; if (k && h.visible) { h.position.set(k.x, k.y + 1.35, k.z); h.rotation.y = k.yaw; } }
  }
  dispose() { this.group.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); (m.material as THREE.Material | undefined)?.dispose?.(); }); this.group.removeFromParent(); }
}
