/** Draws a lap piece by piece (straights and round bends) and turns it into control points. The straights marked `flex` are made a little
 *  longer or shorter so that the lap closes. Every piece has a name, so that boxes, ramps and hazards are placed by name and stay where they
 *  belong when something else on the lap changes. */
import type { BranchDef, Pt } from '../track.ts';

export interface PieceOpts { /** Height at the end of the piece. Heights between are a smooth curve. */ y?: number; /** Width of the road, kept until another piece says otherwise. */ w?: number; /** Degrees; left out = by itself. middle: only the middle of the bend is banked, so that a branch can leave and join on flat road. */ bank?: number | 'middle'; /** The lap is closed with this straight. */ flex?: boolean; /** Number of control points. */ n?: number }
export interface Piece extends PieceOpts { name: string; len: number; /** 0: straight. */ r: number; /** Degrees, positive to the left. */ turn: number }
export const S = (name: string, len: number, o: PieceOpts = {}): Piece => ({ name, len, r: 0, turn: 0, ...o });
export const L = (name: string, r: number, deg: number, o: PieceOpts = {}): Piece => ({ name, len: (r * deg * Math.PI) / 180, r, turn: deg, ...o });
export const R = (name: string, r: number, deg: number, o: PieceOpts = {}): Piece => ({ name, len: (r * deg * Math.PI) / 180, r, turn: -deg, ...o });

/** Places asked for that do not exist. The game goes on with the nearest place there is; the tests want this list to be empty. */
export const complaints: string[] = [];
const complain = (s: string) => { if (!complaints.includes(s)) { complaints.push(s); console.warn(`track: ${s}`); } };
const RAD = Math.PI / 180, one = (v: number) => Math.round(v * 100) / 100;
/** A smooth curve through heights that never swings past them (monotone cubic), around the lap or from end to end. */
function heights(keys: [s: number, y: number][], total: number, closed: boolean) {
  const K = closed ? [[keys[keys.length - 1]![0] - total, keys[keys.length - 1]![1]] as [number, number], ...keys, [keys[0]![0] + total, keys[0]![1]] as [number, number], [keys[1 % keys.length]![0] + total, keys[1 % keys.length]![1]] as [number, number]] : keys, n = K.length;
  const h = K.slice(1).map((k, i) => k[0] - K[i]![0]), e = h.map((q, i) => (K[i + 1]![1] - K[i]![1]) / Math.max(1e-6, q));
  const m = K.map((_, i) => { if (i === 0 || i === n - 1) return 0; const a = e[i - 1]!, b = e[i]!; if (a * b <= 0) return 0; const p = 2 * h[i]! + h[i - 1]!, q = h[i]! + 2 * h[i - 1]!; return (p + q) / (p / a + q / b); });
  return (s: number) => { let i = 0; while (i < n - 2 && s > K[i + 1]![0]) i++; const d = h[i]!, f = Math.max(0, Math.min(1, (s - K[i]![0]) / d)), g = 1 - f; return K[i]![1] * (1 + 2 * f) * g * g + m[i]! * d * f * g * g + K[i + 1]![1] * f * f * (3 - 2 * f) - m[i + 1]! * d * f * f * g; };
}

export interface Lap {
  pts: Pt[];
  /** u of a place in a piece: units from its start, negative = units before its end. */ at(name: string, units?: number): number;
  /** From the start of one piece to the end of another. */ span(from: string, to?: string): { from: number; to: number };
  /** [x, y, z] of a place, d to the right of the middle, dy above the road. */ place(name: string, units: number, d?: number, dy?: number): [number, number, number];
  /** The nearest control point at or after a place: branches start and end there. */ knot(name: string, units?: number): number;
  /** Direction there, degrees. */ yaw(name: string, units?: number): number; names: string[];
  /** A ramp of this length and height that ends at a place, and the hole behind it. */ ramp(name: string, units: number, len: number, h: number, d?: number, w?: number): { u: number; len: number; h: number; d?: number; w?: number };
  gap(name: string, units: number, len: number): { from: number; to: number };
  /** Something that hangs over a place and swings across the road; it is `up` above the road at its lowest. */ swing(name: string, units: number, o: { len: number; amp: number; up: number; d?: number }): { kind: 'swing'; x: number; y: number; z: number; len: number; amp: number; yaw: number };
}
export function lap(start: { x?: number; z?: number; yaw?: number; y?: number; w?: number }, list: Piece[]): Lap {
  const P = list.map((p) => ({ ...p })), yaw0 = start.yaw ?? 0;
  const turn = P.reduce((a, p) => a + p.turn, 0); if (Math.abs(turn / 360 - Math.round(turn / 360)) > 1e-6) throw new Error(`the bends add up to ${turn} degrees`);
  // A pose at a distance inside a piece.
  const move = (x: number, z: number, yaw: number, p: Piece, s: number): [number, number, number] => {
    if (!p.r) return [x + Math.sin(yaw * RAD) * s, z + Math.cos(yaw * RAD) * s, yaw];
    const g = Math.sign(p.turn), cx = x + Math.cos(yaw * RAD) * p.r * g, cz = z - Math.sin(yaw * RAD) * p.r * g, b = yaw + (g * s) / p.r / RAD; // left of the driver = (cos yaw, -sin yaw)
    return [cx - Math.cos(b * RAD) * p.r * g, cz + Math.sin(b * RAD) * p.r * g, b];
  };
  let x = 0, z = 0, yaw = yaw0; const dir = P.map((p) => { const d: [number, number] = [Math.sin(yaw * RAD), Math.cos(yaw * RAD)]; [x, z, yaw] = move(x, z, yaw, p, p.len); return d; });
  // Close the lap: the smallest changes of the flexible straights that bring the end back to the start.
  let a = 0, b = 0, c = 0; P.forEach((p, i) => { if (p.flex) { const [u, v] = dir[i]!; a += u * u; b += u * v; c += v * v; } });
  const det = a * c - b * b; if (Math.abs(det) < 1e-3) throw new Error('two flexible straights in different directions are needed');
  const p0 = (-x * c + z * b) / det, p1 = (x * b - z * a) / det; P.forEach((p, i) => { if (p.flex) p.len += dir[i]![0] * p0 + dir[i]![1] * p1; });
  if (P.some((p) => p.len < 6)) throw new Error(`the lap does not close: ${P.filter((p) => p.flex).map((p) => `${p.name} ${p.len.toFixed(1)}`).join(', ')}`);
  const S0: number[] = [], U0: number[] = [], N: number[] = [], pose: [number, number, number][] = []; let s = 0, u = 0; x = start.x ?? 0; z = start.z ?? 0; yaw = yaw0;
  for (const p of P) { S0.push(s); U0.push(u); pose.push([x, z, yaw]); const n = p.n ?? Math.max(1, p.r ? Math.ceil(Math.max(Math.abs(p.turn) / 24, p.len / 15)) : Math.round(p.len / 15)); N.push(n); [x, z, yaw] = move(x, z, yaw, p, p.len); s += p.len; u += n; }
  const keys: [number, number][] = [[0, start.y ?? 0]]; P.forEach((p, i) => { if (p.y !== undefined && i < P.length - 1) keys.push([S0[i]! + p.len, p.y]); }); const Y = keys.length > 1 ? heights(keys, s, true) : () => start.y ?? 0;
  const pts: Pt[] = []; let w = start.w ?? 12;
  P.forEach((p, i) => { w = p.w ?? w; for (let k = 0; k < N[i]!; k++) { const q = (p.len * k) / N[i]!, m = move(...pose[i]!, p, q); const b = p.bank === 'middle' ? (Math.abs(k / N[i]! - 0.5) < 0.24 ? undefined : 0) : p.bank; pts.push(b === undefined ? [one(m[0]), one(Y(S0[i]! + q)), one(m[1]), w] : [one(m[0]), one(Y(S0[i]! + q)), one(m[1]), w, b]); } });
  const find = (name: string) => { const i = P.findIndex((p) => p.name === name); if (i < 0) complain(`no piece of road is called ${name}`); return Math.max(0, i); };
  /** Units from the start of a piece, kept inside it. */
  const inside = (i: number, units: number) => { const l = P[i]!.len; if (Math.abs(units) > l + 0.01) complain(`${P[i]!.name} is only ${l.toFixed(1)} long, not ${units}`); return Math.max(0, Math.min(l, units < 0 ? l + units : units)); };
  const at = (name: string, units = 0) => { const i = find(name); return U0[i]! + (N[i]! * inside(i, units)) / P[i]!.len; };
  return {
    pts, at, names: P.map((p) => p.name), span: (from, to = from) => { const j = find(to); return { from: U0[find(from)]!, to: (U0[j]! + N[j]!) % pts.length || pts.length }; },
    place: (name, units, d = 0, dy = 0) => { const i = find(name), q = inside(i, units), m = move(...pose[i]!, P[i]!, q); return [one(m[0] - Math.cos(m[2] * RAD) * d), one(Y(S0[i]! + q) + dy), one(m[1] + Math.sin(m[2] * RAD) * d)]; },
    knot: (name, units = 0) => Math.round(at(name, units)) % pts.length, yaw: (name, units = 0) => { const i = find(name); return move(...pose[i]!, P[i]!, inside(i, units))[2]; },
    ramp: (name, units, len, h, d, w) => ({ u: at(name, units), len, h, ...(w ? { d: d ?? 0, w } : {}) }), gap: (name, units, len) => ({ from: at(name, units + 0.3), to: at(name, units + len) }),
    swing(name, units, o) { const [x, y, z] = this.place(name, units, o.d ?? 0, o.up + o.len); return { kind: 'swing', x, y, z, len: o.len, amp: o.amp, yaw: one(this.yaw(name, units) + 90) }; },
  };
}
/** A second way between two control points of the lap. mid: the points between, widths and heights like everywhere. */
export const branch = (l: Lap, from: number, to: number, w: number, mid: Pt[], o: Omit<BranchDef, 'from' | 'to' | 'pts'>): BranchDef => {
  const a = l.pts[from]!, b = l.pts[to]!; const low = (p: Pt): Pt => { const q: Pt = [...p]; q[1] = one(q[1] - 0.04); return q; }; // a hair lower: where the roads lie on each other, the main road is seen
  return { from, to, pts: [[a[0], a[1], a[2], w], ...mid, [b[0], b[1], b[2], w]].map((p) => low(p as Pt)), ...o };
};
/** n points on the straight line from a to b, both included. dy: how much each lies above the line, so that a branch has the height of the main road where it leaves it. */
export const straight = (a: [number, number, number], b: [number, number, number], n: number, dy: number[] = []): Pt[] => Array.from({ length: n }, (_, i) => { const f = i / (n - 1); return [one(a[0] + (b[0] - a[0]) * f), one(a[1] + (b[1] - a[1]) * f + (dy[i] ?? 0)), one(a[2] + (b[2] - a[2]) * f)]; });
/** Puts n points at even distances on a closed line, so that something running around it keeps its speed. */
export function evenly(line: [number, number, number][], n: number): [number, number, number][] {
  const P = [...line, line[0]!], D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1]! + Math.hypot(P[i]![0] - P[i - 1]![0], P[i]![1] - P[i - 1]![1], P[i]![2] - P[i - 1]![2]));
  return Array.from({ length: n }, (_, k) => { const s = (D[D.length - 1]! * k) / n; let i = 0; while (i < P.length - 2 && D[i + 1]! <= s) i++; const f = (s - D[i]!) / (D[i + 1]! - D[i]!), a = P[i]!, b = P[i + 1]!; return [one(a[0] + (b[0] - a[0]) * f), one(a[1] + (b[1] - a[1]) * f), one(a[2] + (b[2] - a[2]) * f)]; });
}
