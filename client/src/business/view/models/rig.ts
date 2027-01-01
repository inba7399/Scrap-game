/** A figure: one geometry, one picture command, a handful of moving parts (bones). How people walk, rejoice, are sad and sit in jail. */
import * as THREE from 'three';
import type { Avatar, Mood } from '../api.ts';
import { DEG, smooth, toy, type V3 } from './clay.ts';

/** Where a part turns, and which part it hangs on (-1: none). */
export type Joint = readonly [V3, number];
/** The moving parts of a figure, back at rest before every pose. turn: degrees. */
export class Pose {
  readonly bones: THREE.Bone[]; private readonly rest: THREE.Vector3[];
  constructor(joints: readonly Joint[]) {
    this.bones = joints.map(() => new THREE.Bone()); this.rest = joints.map(([p, up]) => new THREE.Vector3(...p).sub(up < 0 ? new THREE.Vector3() : new THREE.Vector3(...joints[up]![0])));
    joints.forEach(([, up], i) => { this.bones[i]!.rotation.order = 'YXZ'; if (up >= 0) this.bones[up]!.add(this.bones[i]!); }); this.clear();
  }
  clear() { this.bones.forEach((b, i) => { b.position.copy(this.rest[i]!); b.rotation.set(0, 0, 0); b.scale.set(1, 1, 1); }); }
  turn(i: number, x: number, y = 0, z = 0) { const r = this.bones[i]!.rotation; r.x += x * DEG; r.y += y * DEG; r.z += z * DEG; }
  move(i: number, x: number, y: number, z = 0) { const p = this.bones[i]!.position; p.x += x; p.y += y; p.z += z; }
  /** Flat and wide, or tall and thin. */ squash(i: number, k: number) { this.bones[i]!.scale.set(1 / Math.sqrt(k), k, 1 / Math.sqrt(k)); }
}
export interface Moves { walk(p: Pose, phase: number, on: number): void; mood(p: Pose, m: Mood, t: number): void }
export function figure(geo: THREE.BufferGeometry, joints: readonly Joint[], height: number, moves: Moves): Avatar {
  const node = new THREE.Group(), pose = new Pose(joints), mesh = new THREE.SkinnedMesh(geo, toy); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.add(pose.bones[0]!); mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(pose.bones)); node.add(mesh);
  const f: Avatar = { node, height, walk(phase, on) { pose.clear(); if (on > 0) moves.walk(pose, phase, on); else moves.mood(pose, 'stand', 0); }, mood(m, t) { pose.clear(); moves.mood(pose, m, t); } };
  f.mood('stand', 0); return f;
}

/** People: what hangs on what. L is the figure's left hand, at +x. */
export const ROOT = 0, BODY = 1, HEAD = 2, ARM_L = 3, ARM_R = 4, LEG_L = 5, LEG_R = 6, HAIR = 7, LAUGH = 8, FROWN = 9;
export const SHOULDER = { x: 0.125, y: 0.525 }, HIP = { x: 0.072, y: 0.275 }, NECK = 0.6;
export const PERSON: readonly Joint[] = [[[0, 0, 0], -1], [[0, 0.27, 0], ROOT], [[0, NECK, 0], BODY], [[SHOULDER.x, SHOULDER.y, 0], BODY], [[-SHOULDER.x, SHOULDER.y, 0], BODY], [[HIP.x, HIP.y, 0], ROOT], [[-HIP.x, HIP.y, 0], ROOT], [[0, NECK + 0.2, -0.05], HEAD], [[0, 0.812, 0.2], HEAD], [[0, 0.812, 0.2], HEAD]];
/** Two more mouths lie over the usual one, shrunk to nothing until they are needed. */
const mouth = (p: Pose, laugh: number, frown: number) => { p.bones[LAUGH]!.scale.setScalar(Math.max(0.001, laugh)); p.bones[FROWN]!.scale.setScalar(Math.max(0.001, frown)); };
/** loose: hair that swings along (0: it does not). */
export const people = (loose: number): Moves => ({
  walk(p, phase, on) {
    mouth(p, 0, 0); const s = Math.sin(phase * Math.PI) * on, up = Math.abs(s), c = Math.cos(phase * Math.PI) * on;
    p.move(ROOT, 0, up * 0.06); p.squash(ROOT, 1 + (up - 0.35 * on) * 0.07); p.turn(ROOT, 0, 0, -s * 3.5);
    p.turn(BODY, 5 * on, s * 9, s * 4); p.turn(HEAD, -4 * on, -s * 7, -s * 5 + c * 1.5);
    p.turn(LEG_L, -s * 44); p.turn(LEG_R, s * 44); p.turn(ARM_L, s * 52 - 6 * on, 0, 9 * on); p.turn(ARM_R, -s * 52 - 6 * on, 0, -9 * on);
    if (loose) p.turn(HAIR, up * -9 * loose, 0, s * 7 * loose);
  },
  mood(p, m, t) {
    mouth(p, m === 'happy' ? 1 : 0, m === 'sad' ? smooth(0.1, 0.4, t) : m === 'jail' ? 1 : 0);
    if (m === 'happy') {
      // Two jumps a second with the arms up; at t = 0 the figure already stands with raised arms.
      const f = (t * 1.7) % 1, air = Math.max(0, Math.sin(f * Math.PI)) ** 0.8, w = Math.sin(t * 15) * 9; p.move(ROOT, 0, air * 0.2); p.squash(ROOT, 0.93 + air * 0.12);
      p.turn(ARM_L, -12, 0, 103 + w); p.turn(ARM_R, -12, 0, -103 + w); p.turn(LEG_L, -air * 16, 0, air * 20); p.turn(LEG_R, air * 20, 0, -air * 16); p.turn(HEAD, -7, 0, Math.sin(t * 5.3) * 7); p.turn(BODY, 0, 0, Math.sin(t * 5.3) * 3); if (loose) p.turn(HAIR, 0, 0, Math.sin(t * 10) * 6 * loose);
    } else if (m === 'sad') {
      const k = smooth(0, 0.5, t); p.turn(BODY, 6 * k); p.move(BODY, 0, -0.016 * k); p.turn(HEAD, 9 * k, Math.sin(t * 2.6) * 11 * k * (t < 4 ? 1 : 0)); p.turn(ARM_L, -16 * k, 0, -7 * k); p.turn(ARM_R, -16 * k, 0, 7 * k); p.turn(LEG_L, 0, 8 * k); p.turn(LEG_R, 0, -8 * k);
    } else if (m === 'jail') {
      const w = Math.sin(t * 1.5); p.turn(ARM_L, -104, 0, 5); p.turn(ARM_R, -104, 0, -5); p.turn(HEAD, -2, w * 13, w * 4); p.turn(BODY, 3, 0, w * 1.5);
    } else { p.turn(ARM_L, 0, 0, 5); p.turn(ARM_R, 0, 0, -5); }
  },
});
