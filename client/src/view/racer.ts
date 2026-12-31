/** A character: a small puppet of stiff pieces, moved by code. When it crashes, it falls to pieces. */
import * as THREE from 'three';
import { ST } from '../../../shared/sim.ts';
import type { RacerView } from '../net/session.ts';
import { ink } from './gl.ts';
import type { Rig } from './models.ts';

interface Joint { rx: number; ry: number; rz: number; oy: number; s: number }
const JOINTS = ['hips', 'torso', 'head', 'armL', 'foreL', 'armR', 'foreR', 'legL', 'shinL', 'footL', 'legR', 'shinR', 'footR', 'tail1', 'tail2', 'jaw', 'ears', 'wattle'] as const;
type JointName = (typeof JOINTS)[number];
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

export type Mood = 'race' | 'idle' | 'cheer';
export class Racer {
  readonly mesh: THREE.Mesh; private mat: THREE.ShaderMaterial; private world: THREE.Matrix4[]; private cur: Record<JointName, Joint>; private want: Record<JointName, Joint>;
  private step = 0; private yaw = -0.4; private squash = 1; private squashV = 0; private wasGround = true; private vyOld = 0; private t = Math.random() * 9; private bits: { p: THREE.Vector3; v: THREE.Vector3; q: THREE.Quaternion; w: THREE.Vector3 }[] | null = null; private bitAge = 0; private emote = -1; private emoteT = 0; private rollZ = 0;
  constructor(readonly rig: Rig) {
    this.mat = ink({ bones: rig.bones.length, rim: 0.55 }); this.world = this.mat.uniforms.uBones!.value as THREE.Matrix4[]; this.mesh = new THREE.Mesh(rig.geo, this.mat); this.mesh.frustumCulled = false; this.mesh.layers.enable(1);
    const blank = () => Object.fromEntries(JOINTS.map((j) => [j, { rx: 0, ry: 0, rz: 0, oy: 0, s: 1 }])) as Record<JointName, Joint>; this.cur = blank(); this.want = blank(); this.pose(1, 0);
  }
  play(n: number) { this.emote = n; this.emoteT = 0; }
  crash(vx: number, vy: number) {
    this.bits = this.rig.bones.map(() => ({ p: new THREE.Vector3(), v: new THREE.Vector3((Math.random() - 0.5) * 9 - vx * 0.15, 5 + Math.random() * 7 + vy * 0.1, (Math.random() - 0.2) * 5), q: new THREE.Quaternion(), w: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(18) })); this.bitAge = 0;
    this.bits.forEach((b, i) => { M.multiplyMatrices(this.mesh.matrixWorld, this.world[i]!); M.decompose(b.p, b.q, S); }); S.set(1, 1, 1); this.mesh.position.set(0, 0, 0); this.mesh.rotation.set(0, 0, 0); this.mesh.scale.set(1, 1, 1);
  }
  whole() { this.bits = null; }
  get broken() { return !!this.bits; }
  /** Stand somewhere, not racing. */
  stand(x: number, y: number, z: number, yaw: number, mood: Mood, dt: number) { this.t += dt; this.aim({ ground: true, vx: 0, vy: 0 } as RacerView, mood, dt); this.yaw = mix(this.yaw, yaw, 1 - Math.exp(-dt * 8)); this.set(x, y, z, dt); }
  update(v: RacerView, dt: number) {
    this.t += dt;
    if (v.st === ST.DEAD) { if (!this.bits) this.crash(v.vx, v.vy); this.fly(dt); return; }
    if (this.bits) this.whole();
    const done = v.st === ST.DONE, front = done ? -Math.PI / 2 : v.climb ? Math.PI / 2 : v.face > 0 ? -0.42 : -Math.PI + 0.42; let d = front - this.yaw; if (d > Math.PI) d -= Math.PI * 2; this.yaw += d * (1 - Math.exp(-dt * 16));
    if (v.ground && !this.wasGround) this.squashV -= Math.min(9, -this.vyOld * 0.5); if (!v.ground && this.wasGround && v.vy > 5) this.squashV += 5; this.wasGround = v.ground; this.vyOld = v.vy;
    this.aim(v, done ? 'cheer' : 'race', dt);
    this.mat.uniforms.uTint!.value.set(1, 1, 1, v.safe && Math.sin(this.t * 40) > 0 ? 0.5 : 0);
    const hop = done ? Math.abs(Math.sin(this.t * 6)) * 0.35 : 0; this.set(v.x, v.y - 0.6 + hop, v.snag ? Math.sin(this.t * 50) * 0.04 : 0, dt);
  }
  private aim(v: RacerView, mood: Mood, dt: number) {
    const w = this.want, t = this.t, sp = Math.abs(v.vx); for (const j of JOINTS) { const q = w[j]; q.rx = q.ry = q.rz = q.oy = 0; q.s = 1; }
    let k = 16; this.rollZ = 0;
    const arms = (l: number, r: number, el = 0.4, er = 0.4, out = 0) => { w.armL.rz = l; w.armR.rz = r; w.foreL.rz = el; w.foreR.rz = er; w.armL.rx = -out; w.armR.rx = out; };
    const legs = (l: number, r: number, kl = 0, kr = 0) => { w.legL.rz = l; w.legR.rz = r; w.shinL.rz = -kl; w.shinR.rz = -kr; w.footL.rz = (kl - l) * 0.5; w.footR.rz = (kr - r) * 0.5; };
    const wag = Math.sin(t * 3); w.tail1.rz = wag * 0.1; w.tail2.rz = Math.sin(t * 3 - 0.8) * 0.16; w.ears.rz = Math.sin(t * 2.2) * 0.05;
    if (this.emote >= 0) {
      this.emoteT += dt; const e = this.emoteT; if (e > 1.6) this.emote = -1;
      if (this.emote === 0) { arms(0.2, 2.6, 0.3, 0.4 + Math.sin(e * 16) * 0.5, 0.25); w.head.rx = 0.15; } else if (this.emote === 2) { arms(2.5, 2.5, 0.4, 0.4, 0.5); w.hips.oy = Math.abs(Math.sin(e * 9)) * 0.2; w.hips.ry = e * 8; } else if (this.emote === 1) { arms(0.9, 0.9, 1.5, 1.5, 0.2); w.torso.rz = 0.2 + Math.sin(e * 22) * 0.08; w.head.rz = 0.3; w.jaw.rz = -0.3; } else { arms(-0.4, 1.9, 0.2, 0.1, 0.2); w.head.rz = -0.2 + Math.sin(e * 12) * 0.12; w.torso.rz = -0.15; }
    } else if (mood === 'cheer') { arms(2.7 + Math.sin(t * 12) * 0.25, 2.7 - Math.sin(t * 12) * 0.25, 0.3, 0.3, 0.45); w.head.rz = 0.15; legs(0.15, -0.15, 0.2, 0.2); }
    else if (mood === 'idle' || (v.ground && sp < 0.6)) { const b = Math.sin(t * 2.4); w.torso.oy = b * 0.012; w.head.oy = b * 0.012; w.head.rz = Math.sin(t * 0.9) * 0.06; w.head.ry = Math.sin(t * 0.55) * 0.22; arms(0.08 + b * 0.05, 0.08 - b * 0.05, 0.25, 0.25, 0.08); legs(0.03, -0.03); k = 9; }
    else if (v.held) { arms(3.0, 3.0, 0.1, 0.1, 0.12); const s = Math.sin(t * 5) * 0.4; legs(s, s * 0.7, 0.3, 0.4); w.torso.rz = -v.vx * 0.02; w.head.rz = 0.3; }
    else if (v.climb) { const c = Math.sin(t * (Math.abs(v.vy) > 1 ? 13 : 0)); arms(2.5 + c * 0.5, 2.5 - c * 0.5, 0.3, 0.3, 0.1); legs(0.5 + c * 0.5, 0.5 - c * 0.5, 0.9 + c * 0.4, 0.9 - c * 0.4); }
    else if (v.snag) { const c = Math.sin(t * 24); arms(1.6 + c, 1.6 - c, 0.8, 0.8, 0.4); legs(0.4 + c * 0.4, -0.4 - c * 0.4, 0.5, 0.5); w.head.rx = c * 0.2; }
    else if (v.gt > 0) { w.hips.rz = -0.5; arms(-1.4, 1.5, 0, 0); legs(-0.7, -1.0, 0.2, 0.2); w.head.rz = 0.4; k = 30; }
    else if (!v.ground && v.wall && v.vy < 1) { arms(2.0, 1.2, 0.5, 0.5, 0.1); legs(0.7, 0.2, 1.2, 0.5); w.torso.rz = 0.12; w.head.rz = 0.2; }
    else if (!v.ground) {
      if (v.vy > 0) { arms(2.2, 1.7, 0.5, 0.7, 0.3); legs(1.0, -0.25, 1.4, 0.5); w.torso.rz = -0.12; } else { const f = Math.sin(t * 22) * 0.3; arms(1.9 + f, 1.9 - f, 0.4, 0.4, 0.6); legs(0.5, -0.5, 0.5, 0.7); w.torso.rz = -0.05; w.head.rz = -0.1; w.tail1.rz = 0.4; }
    } else {
      // Running: two steps per turn, body leans into it and bounces
      this.step += sp * dt * 1.75; const a = Math.sin(this.step), b = Math.cos(this.step), g = Math.min(1, sp / 7), f = Math.max(0, Math.min(1, (sp - 6.8) / 2.2)), u = g * (0.82 + f * 0.33); // f: how much of a sprint it is
      arms(-a * 1.1 * u, a * 1.1 * u, 1.0 * g + 0.3 + f * 0.3, 1.0 * g + 0.3 + f * 0.3, 0.12); legs(a * 0.95 * u + 0.1, -a * 0.95 * u + 0.1, Math.max(0, -b) * 1.5 * u, Math.max(0, b) * 1.5 * u); w.hips.oy = Math.abs(a) * (0.05 + f * 0.04) * g; w.torso.rz = -(0.14 + f * 0.26) * g; w.torso.ry = a * 0.22 * g; w.head.rz = (0.1 + f * 0.14) * g; w.head.ry = -a * 0.15 * g; w.tail1.rz = 0.3 * g + a * 0.12; k = 26;
    }
    const f = 1 - Math.exp(-dt * k); for (const j of JOINTS) { const c = this.cur[j], q = w[j]; c.rx = mix(c.rx, q.rx, f); c.ry = mix(c.ry, q.ry, f); c.rz = mix(c.rz, q.rz, f); c.oy = mix(c.oy, q.oy, f); }
    this.squashV += (1 - this.squash) * 420 * dt; this.squashV *= Math.exp(-dt * 13); this.squash = Math.max(0.6, Math.min(1.4, this.squash + this.squashV * dt));
  }
  private set(x: number, y: number, z: number, dt: number) { this.mesh.position.set(x, y, z); this.mesh.rotation.set(0, this.yaw, this.rollZ); const s = this.squash; this.mesh.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s)); this.pose(1, dt); }
  private pose(_k: number, _dt: number) {
    this.rig.bones.forEach((b, i) => { const j = this.cur[b.name as JointName]; Q.copy(b.quat); P.copy(b.pos); if (j) { P.y += j.oy; Q.multiply(Q2.setFromEuler(E.set(j.rx, j.ry, j.rz, 'YXZ'))); } M.compose(P, Q, S.set(1, 1, 1)); if (b.parent < 0) this.world[i]!.copy(M); else this.world[i]!.multiplyMatrices(this.world[b.parent]!, M); });
  }
  private fly(dt: number) {
    this.bitAge += dt; const small = Math.max(0.001, 1 - Math.max(0, this.bitAge - 0.9) * 2.2);
    this.bits!.forEach((b, i) => { b.v.y -= 26 * dt; b.p.addScaledVector(b.v, dt); const l = b.w.length() * dt; if (l > 0) b.q.premultiply(Q2.setFromAxisAngle(P.copy(b.w).normalize(), l)); this.world[i]!.compose(b.p, b.q, S.set(small, small, small)); });
    this.mesh.visible = small > 0.01;
  }
  show(on: boolean) { this.mesh.visible = on; }
  dispose() { this.mat.dispose(); this.mesh.removeFromParent(); }
}
/** A plain stand-in puppet for when the character file is missing. */
export function plainRig(color: string, box: (w: number, h: number, d: number, x: number, y: number, z: number, c: string) => { pos: Float32Array; nor: Float32Array; col: Uint8Array; idx: Uint32Array }, buffer: (g: { pos: Float32Array; nor: Float32Array; col: Uint8Array; idx: Uint32Array }) => THREE.BufferGeometry, merge: (l: { geo: { pos: Float32Array; nor: Float32Array; col: Uint8Array; idx: Uint32Array }; m: THREE.Matrix4 }[]) => { pos: Float32Array; nor: Float32Array; col: Uint8Array; idx: Uint32Array }): Rig {
  const def: [string, string, number, number, number, ReturnType<typeof box>][] = [
    ['hips', '', 0, 0.42, 0, box(0.36, 0.2, 0.4, 0, 0, 0, color)], ['torso', 'hips', 0, 0.08, 0, box(0.4, 0.42, 0.46, 0, 0.2, 0, color)], ['head', 'torso', 0, 0.42, 0, box(0.46, 0.4, 0.46, 0.04, 0.2, 0, color)],
    ['armL', 'torso', 0, 0.36, -0.28, box(0.13, 0.26, 0.13, 0, -0.1, 0, color)], ['foreL', 'armL', 0, -0.22, 0, box(0.12, 0.24, 0.12, 0, -0.1, 0, '#d9c9a4')], ['armR', 'torso', 0, 0.36, 0.28, box(0.13, 0.26, 0.13, 0, -0.1, 0, color)], ['foreR', 'armR', 0, -0.22, 0, box(0.12, 0.24, 0.12, 0, -0.1, 0, '#d9c9a4')],
    ['legL', 'hips', 0, -0.04, -0.12, box(0.15, 0.22, 0.15, 0, -0.09, 0, color)], ['shinL', 'legL', 0, -0.18, 0, box(0.14, 0.22, 0.14, 0.02, -0.09, 0, '#5a4636')], ['legR', 'hips', 0, -0.04, 0.12, box(0.15, 0.22, 0.15, 0, -0.09, 0, color)], ['shinR', 'legR', 0, -0.18, 0, box(0.14, 0.22, 0.14, 0.02, -0.09, 0, '#5a4636')],
  ];
  const index = new Map(def.map((d, i) => [d[0], i])), g = buffer(merge(def.map((d) => ({ geo: d[5], m: new THREE.Matrix4() })))), b = new Uint8Array(g.getAttribute('position').count); let k = 0; def.forEach((d, i) => b.fill(i, k, (k += d[5].pos.length / 3))); g.setAttribute('aBone', new THREE.BufferAttribute(b, 1));
  return { geo: g, index, bones: def.map((d) => ({ name: d[0], parent: d[1] ? index.get(d[1])! : -1, rest: new THREE.Matrix4(), pos: new THREE.Vector3(d[2], d[3], d[4]), quat: new THREE.Quaternion() })) };
}
