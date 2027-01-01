/** Two dice that roll into the middle and lie still on exactly the numbers the rules have drawn. The way is worked out backwards from the end, so nothing has to be corrected. */
import { Matrix4, Quaternion, Vector3 } from 'three';

const UP = new Vector3(0, 1, 0), X = new Vector3(1, 0, 0), FACE = [new Vector3(0, 1, 0), new Vector3(0, 0, 1), new Vector3(1, 0, 0), new Vector3(-1, 0, 0), new Vector3(0, 0, -1), new Vector3(0, -1, 0)];
/** At rest a die leans a little towards us: the number on top is easier to read, and nobody sees the lie. */ const LEAN = new Quaternion().setFromAxisAngle(X, 0.2);
const roll = new Quaternion(), turn = new Quaternion(), axis = new Vector3(), m = new Matrix4();
/** The rounded edge of a die is cut off by so much. */ const SOFT = 0.13;
export interface Die { x: number; y: number; z: number; readonly q: Quaternion }
/** Die number k (0 or 1) with n on top, turned a little to the side: it shows a corner, like the ones in the picture. */
export function rest(k: number, n: number, out: Die) { out.q.setFromUnitVectors(FACE[n - 1]!, UP); turn.setFromAxisAngle(UP, k ? 0.62 : 0.95); out.q.premultiply(turn).premultiply(LEAN); out.y = half(out.q); }
/** Height of the middle when the lowest corner touches the ground. */
function half(q: Quaternion) { const e = m.makeRotationFromQuaternion(q).elements; return (Math.abs(e[1]!) + Math.abs(e[5]!) + Math.abs(e[9]!)) * (0.5 - SOFT) + SOFT; }
/** u: 0..1 of the throw. (x0, z0): where it comes from, (x1, z1): where it ends, in units. */
export function rolling(k: number, n: number, u: number, x0: number, z0: number, x1: number, z1: number, out: Die) {
  rest(k, n, out); const t = Math.min(1, u / (k ? 1 : 0.94)), go = 1 - (1 - t) ** 2.1, dx = x1 - x0, dz = z1 - z0, far = Math.hypot(dx, dz) || 1; out.x = x0 + dx * go; out.z = z0 + dz * go; if (t >= 1) return;
  // It tips over its edges: quick in the middle of every quarter turn, slow on its faces.
  let a = (1 - t) ** 1.7 * (k ? 6.2 : 5.3); const i = Math.floor(a), f = a - i, s = f * f * (3 - 2 * f); a = (i + f + (s - f) * 0.85) * (Math.PI / 2);
  axis.set(dz / far, 0, -dx / far); roll.setFromAxisAngle(axis, -a); turn.setFromAxisAngle(UP, (1 - t) ** 2 * (k ? -2.6 : 2.2)); out.q.premultiply(turn).premultiply(roll);
  const hop = t < 0.3 ? 1.5 * (1 - (t / 0.3) ** 2) : t < 0.58 ? 0.75 * bow((t - 0.3) / 0.28) : t < 0.78 ? 0.26 * bow((t - 0.58) / 0.2) : 0; out.y = half(out.q) + hop;
}
const bow = (t: number) => 4 * t * (1 - t);
