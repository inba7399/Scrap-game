/** Where everything is on the table, in board units (docs/business.md, "The board"). No Three.js here. */
export const TILE = 1, DEEP = 1.7, HALF = (9 * TILE + 2 * DEEP) / 2, FRAME = 0.25, THICK = 0.22;
/** Distances from the outer edge of a space to its inner one. near: sides 1 and 4, in front for the camera. */
export const LANES = {
  near: { name: [0.05, 0.27], price: [0.27, 0.44], token: [0.44, 0.74], figure: [0.74, 1.32], strip: [1.38, 1.7] },
  far: { figure: [0.03, 0.62], token: [0.64, 0.94], price: [0.96, 1.12], name: [1.12, 1.34], strip: [1.38, 1.7] },
} as const;
export type Lane = keyof (typeof LANES)['near'];
/** 0: near left (1-9), 1: far left (11-19), 2: far right (21-29), 3: near right (31-39). A corner belongs to the side that begins there. */
export const sideOf = (i: number) => Math.floor(i / 10);
export const isCorner = (i: number) => i % 10 === 0;
export const isNear = (i: number) => { const s = sideOf(i); return s === 0 || s === 3; };
/** Middle of a space along its side, seen from the corner where the side begins: 0 = that corner's outer edge. */
const along = (i: number) => { const n = i % 10; return n === 0 ? DEEP / 2 : DEEP + (n - 0.5) * TILE; };
export interface Spot { x: number; z: number; /** Turn round y so that +z of a figure looks at the camera's side of the board edge. */ yaw: number }
/** A point on space i. a: units from the middle of the space in the direction of walking, v: units from the outer edge inwards. */
export function spot(i: number, a = 0, v = DEEP / 2): Spot {
  const s = sideOf(i), t = along(i) + a, H = HALF;
  if (s === 0) return { x: H - t, z: H - v, yaw: 0 };
  if (s === 1) return { x: -H + v, z: H - t, yaw: Math.PI / 2 };
  if (s === 2) return { x: -H + t, z: -H + v, yaw: 0 };
  return { x: H - v, z: -H + t, yaw: Math.PI / 2 };
}
/** Middle of a lane of a normal space. */
export const lane = (i: number, l: Lane, a = 0): Spot => { const [p, q] = LANES[isNear(i) ? 'near' : 'far'][l]; return spot(i, a, (p + q) / 2); };
/** A point of a corner space as the camera sees it: u to the right, w down, from its middle. */
export function corner(i: number, u: number, w: number): Spot { const c = spot(i), k = Math.SQRT1_2; return { x: c.x + (u + w) * k, z: c.z + (w - u) * k, yaw: Math.PI / 4 }; }
/** Middle of the orange jail square in its corner, as u of corner(10, u, 0). */ export const JAIL = 0.41;
const FREE = [[-0.62, -0.02], [0.62, -0.02], [-0.4, 0.42], [0.4, 0.42]] as const;
/** Prisoners in front of the gate, for one to four of them: to the right and down from the middle of the orange square, and how large the tokens are. The iron ball (0.22, -0.01) and the word JAIL stay free. */
const CELLS: readonly { size: number; at: readonly (readonly [number, number])[] }[] = [
  { size: 1.1, at: [[0.2, 0.28]] }, { size: 0.95, at: [[-0.04, 0.05], [0.46, 0.05]] }, { size: 0.85, at: [[-0.06, 0.02], [0.47, 0.04], [0.2, 0.33]] }, { size: 0.68, at: [[-0.1, 0.02], [0.5, 0.03], [0.04, 0.3], [0.345, 0.29]] }];
/** Guests of the Rest House on the lane round the jail, as distances from its two outer edges: first the corner, then the ends. */
const GUESTS = [[0.35, 0.35], [0.35, 1.36], [1.36, 0.35], [0.35, 0.86]] as const, GUEST = [1.45, 1.35, 1.2, 1.05];
/** Largest size of a token on this corner. */ export const cornerSize = (i: number, n: number, jailed: boolean) => (i !== 10 ? 1.55 : jailed ? CELLS[Math.min(4, n) - 1]!.size : GUEST[Math.min(4, n) - 1]!);
/** Where the k-th (from 0) of n tokens on space i stands; r: half its width. */
export function tokenSpot(i: number, k: number, n: number, jailed = false, r = 0.17): Spot {
  if (i === 10) { if (!jailed) { const [v, t] = GUESTS[k % 4]!; return spot(10, t - DEEP / 2, v); } const l = CELLS[Math.min(4, Math.max(1, n)) - 1]!.at, [u, w] = l[k % l.length]!; return corner(10, JAIL + u, w); }
  if (isCorner(i)) return corner(i, FREE[k % 4]![0], FREE[k % 4]![1]);
  // A large token stands nearer to the figure, or its disc (R) would hide price and name.
  const R = r * 1.32; return spot(i, (k - (n - 1) / 2) * (0.96 / n), isNear(i) ? Math.max(0.59, 0.41 + R) : Math.min(0.79, 0.97 - R));
}
/** The space under a point of the table, -1: none. slack: how far outside still counts. */
export function squareAt(x: number, z: number, slack = 0): number {
  const H = HALF, I = HALF - DEEP, m = Math.max(Math.abs(x), Math.abs(z)); if (m > H + slack || m < I - slack) return -1;
  const n = (t: number) => (t < DEEP ? 0 : t > 2 * H - DEEP ? 10 : 1 + Math.min(8, Math.floor((t - DEEP) / TILE)));
  const near = [H - z, x + H, z + H, H - x], s = near.indexOf(Math.min(...near)); return (s * 10 + n(s === 0 ? H - x : s === 1 ? H - z : s === 2 ? x + H : z + H)) % 40;
}
/** Player mats: seats 1 and 2 along the far left side, 3 and 4 along the far right one. Size 4.6 x 2.3. */
export const MAT = { w: 4.6, d: 2.3 };
export function matSpot(seat: number): Spot { const out = HALF + FRAME + 0.45 + MAT.d / 2, off = 2.75; return seat === 1 ? { x: -out, z: off, yaw: Math.PI / 2 } : seat === 2 ? { x: -out, z: -off, yaw: Math.PI / 2 } : seat === 3 ? { x: -off, z: -out, yaw: 0 } : { x: off, z: -out, yaw: 0 }; }
/** Tray of the bank. */ export const TRAY = { w: 5.2, d: 2.6 };
/** The bank with its notes, and the row of the bank's deeds. */
export const BANK: Spot = { x: HALF + FRAME + 1.5, z: 0.6, yaw: Math.PI / 2 }, SHOWN: Spot = { x: 0.4, z: HALF + FRAME + 1.4, yaw: 0 };
/** Card decks in the middle (screen: left, top, right) and where the dice come to rest. */
export const DECKS = { chance: { x: -2.85, z: 2.85, yaw: Math.PI / 4 }, community: { x: 2.85, z: -2.85, yaw: Math.PI / 4 }, deeds: { x: -2.85, z: -2.85, yaw: Math.PI / 4 } } as const;
/** Size of a card on the table. */ export const CARD = { w: 1.5, d: 1.07 };
export const DICE: [Spot, Spot] = [{ x: 1.75, z: 2.85, yaw: 0.3 }, { x: 2.85, z: 1.75, yaw: -0.4 }];
