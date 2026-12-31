/** A real throw, worked out before it is shown: two cubes fly, hit the board, tumble and come to rest. Then the pips are turned so that the wanted numbers lie on top,
 *  and the whole path is moved so that it ends at its place. Nobody can see the difference, because a cube falls the same way whatever is painted on it. */
import * as THREE from 'three';
import { DICE, type Spot } from './place.ts';

export const DIE = 0.42;
const H = DIE / 2, G = 62, DT = 1 / 240, KEEP = 2, INERTIA = (DIE * DIE) / 6;
/** Which way each number looks in the model: 1 up, 2 to +z, 3 to +x; opposite sides make seven. */
export const FACES: Record<number, THREE.Vector3> = { 1: new THREE.Vector3(0, 1, 0), 6: new THREE.Vector3(0, -1, 0), 2: new THREE.Vector3(0, 0, 1), 5: new THREE.Vector3(0, 0, -1), 3: new THREE.Vector3(1, 0, 0), 4: new THREE.Vector3(-1, 0, 0) };
/** x, y, z and a turn (x, y, z, w) for every 1/120 s of the made-up time. */
export interface Path { n: number; data: Float32Array }
const C = Array.from({ length: 8 }, (_, i) => new THREE.Vector3(i & 1 ? H : -H, i & 2 ? H : -H, i & 4 ? H : -H)), r = C.map(() => new THREE.Vector3()), jn = new Float32Array(8), jx = new Float32Array(8), jz = new Float32Array(8), bounce = new Float32Array(8), dq = new THREE.Quaternion(), a = new THREE.Vector3(), b = new THREE.Vector3();
/** One cube until it lies still; null if it does not in time. */
function tumble(p: THREE.Vector3, v: THREE.Vector3, w: THREE.Vector3, q: THREE.Quaternion, most: number): Path | null {
  const out: number[] = []; let rest = 0;
  const push = (i: number, x: number, y: number, z: number) => { v.x += x; v.y += y; v.z += z; const o = r[i]!; w.x += (o.y * z - o.z * y) / INERTIA; w.y += (o.z * x - o.x * z) / INERTIA; w.z += (o.x * y - o.y * x) / INERTIA; };
  for (let s = 0; s < most * 240; s++) {
    v.y -= G * DT; for (let i = 0; i < 8; i++) { const o = r[i]!.copy(C[i]!).applyQuaternion(q); jn[i] = jx[i] = jz[i] = 0; const vy = v.y + w.z * o.x - w.x * o.z; bounce[i] = p.y + o.y < 0 && vy < -2.2 ? -vy * 0.38 : 0; }
    for (let it = 0; it < 8; it++) for (let i = 0; i < 8; i++) {
      const o = r[i]!, deep = p.y + o.y; if (deep > 0) continue;
      const vx = v.x + w.y * o.z - w.z * o.y, vy = v.y + w.z * o.x - w.x * o.z, vz = v.z + w.x * o.y - w.y * o.x, kn = 1 + (o.x * o.x + o.z * o.z) / INERTIA, kx = 1 + (o.y * o.y + o.z * o.z) / INERTIA, kz = 1 + (o.x * o.x + o.y * o.y) / INERTIA;
      const n0 = jn[i]!, n1 = Math.max(0, n0 + (Math.max(bounce[i]!, Math.min(1.5, (-deep - 0.002) * 40)) - vy) / kn); jn[i] = n1; push(i, 0, n1 - n0, 0); const f = 0.34 * n1, x0 = jx[i]!, x1 = Math.min(f, Math.max(-f, x0 - vx / kx)), z0 = jz[i]!, z1 = Math.min(f, Math.max(-f, z0 - vz / kz)); jx[i] = x1; jz[i] = z1; push(i, x1 - x0, 0, z1 - z0);
    }
    p.addScaledVector(v, DT); const an = w.length(); if (an > 1e-6) { dq.setFromAxisAngle(a.copy(w).divideScalar(an), an * DT); q.premultiply(dq).normalize(); }
    if (s % KEEP === 0) out.push(p.x, p.y, p.z, q.x, q.y, q.z, q.w);
    if (v.lengthSq() < 0.05 && w.lengthSq() < 0.5 && p.y < H + 0.012) { if (++rest > 10) return { n: out.length / 7, data: Float32Array.from(out) }; } else rest = 0;
  }
  return null;
}
/** The 24 ways to put a cube back into its own place. */
const TURNS: THREE.Quaternion[] = []; for (const f of [1, 2, 3, 4, 5, 6]) for (let k = 0; k < 4; k++) TURNS.push(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (k * Math.PI) / 2).multiply(new THREE.Quaternion().setFromUnitVectors(FACES[f]!, new THREE.Vector3(0, 1, 0))));
/** Number n on top, turned by yaw. */
export const lying = (n: number, yaw: number, to = new THREE.Quaternion()) => to.setFromAxisAngle(b.set(0, 1, 0), yaw).multiply(TURNS[([1, 2, 3, 4, 5, 6].indexOf(n)) * 4]!);
export interface Throw { paths: [Path, Path]; rest: [Spot, Spot] }
/** Two dice thrown from the direction (fx, fz) that end with a and b on top. */
export function throwDice(n: readonly [number, number], fx: number, fz: number, random = Math.random): Throw {
  const l = Math.hypot(fx, fz) || 1, dx = -fx / l, dz = -fz / l, R = (s: number) => (random() - 0.5) * 2 * s; let best: [Path, Path] | null = null;
  for (let tries = 0; tries < 40 && !best; tries++) {
    const two = [0, 1].map(() => tumble(new THREE.Vector3(0, 1.5 + random() * 0.5, 0), new THREE.Vector3(dx * 8.5 + R(1.2), 1.5 + R(1), dz * 8.5 + R(1.2)), new THREE.Vector3(dz * 22 + R(9), R(9), -dx * 22 + R(9)), new THREE.Quaternion(R(1), R(1), R(1), R(1)).normalize(), 1.9)); if (!two[0] || !two[1]) continue;
    // Each path is moved so that it ends at its place; then the two must not run through each other.
    for (const [i, t] of two.entries()) { const d = t!.data, e = (t!.n - 1) * 7, ox = DICE[i]!.x - d[e]!, oz = DICE[i]!.z - d[e + 2]!; for (let k = 0; k < d.length; k += 7) { d[k]! += ox; d[k + 2]! += oz; } }
    const [p, q] = two as [Path, Path], m = Math.max(p.n, q.n); let near = 9; for (let k = 0; k < m; k++) { const i = Math.min(k, p.n - 1) * 7, j = Math.min(k, q.n - 1) * 7; near = Math.min(near, Math.hypot(p.data[i]! - q.data[j]!, p.data[i + 1]! - q.data[j + 1]!, p.data[i + 2]! - q.data[j + 2]!)); } if (near < 0.62 && tries < 34) continue; best = [p, q];
  }
  const rest = DICE.map((s) => ({ ...s })) as [Spot, Spot];
  if (!best) { best = [0, 1].map((i) => { const q = lying(1, DICE[i]!.yaw); return { n: 1, data: Float32Array.of(DICE[i]!.x, H, DICE[i]!.z, q.x, q.y, q.z, q.w) }; }) as [Path, Path]; }
  for (const i of [0, 1]) {
    const d = best[i]!.data, e = (best[i]!.n - 1) * 7, end = new THREE.Quaternion(d[e + 3], d[e + 4], d[e + 5], d[e + 6]), up = new THREE.Vector3(0, 1, 0).applyQuaternion(end.clone().invert()); let turn = TURNS[0]!, top = -2;
    for (let k = 0; k < 24; k++) { const f = a.copy(FACES[n[i]!] ?? FACES[1]!).applyQuaternion(TURNS[k]!).dot(up) + ((k * 7 + n[i]! * 3) % 24) * 1e-4; if (f > top) { top = f; turn = TURNS[k]!; } }
    for (let k = 0; k < d.length; k += 7) { dq.set(d[k + 3]!, d[k + 4]!, d[k + 5]!, d[k + 6]!).multiply(turn); d[k + 3] = dq.x; d[k + 4] = dq.y; d[k + 5] = dq.z; d[k + 6] = dq.w; }
  }
  return { paths: best, rest };
}
const q2 = new THREE.Quaternion();
/** Place and turn at f (0..1) of the path. The time of the longer path counts for both, so they fall equally fast. */
export function along(t: Throw, i: 0 | 1, f: number, p: THREE.Vector3, q: THREE.Quaternion) {
  const d = t.paths[i].data, n = t.paths[i].n, k = Math.min(n - 1, f * (Math.max(t.paths[0].n, t.paths[1].n) - 1)), g = Math.floor(k) * 7, h = Math.min(n - 1, Math.floor(k) + 1) * 7, e = k - Math.floor(k);
  p.set(d[g]! + (d[h]! - d[g]!) * e, d[g + 1]! + (d[h + 1]! - d[g + 1]!) * e, d[g + 2]! + (d[h + 2]! - d[g + 2]!) * e); q.set(d[g + 3]!, d[g + 4]!, d[g + 5]!, d[g + 6]!).slerp(q2.set(d[h + 3]!, d[h + 4]!, d[h + 5]!, d[h + 6]!), e);
}
