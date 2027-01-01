/** Draws a lap through the corners of a room: straights, round bends and vertical loops, turned into control points. Every piece has a name, so that
 *  bubbles, ramps and hazards are placed by name and stay where they belong when something else on the lap changes. */
import type { BranchDef, Pt } from '../track.ts';

export interface PieceOpts {
  /** Height at the end of the piece. Heights between are a smooth curve. */ y?: number; /** More heights inside the piece: units from its start (negative: before its end), height. */ h?: [units: number, y: number][];
  /** Width of the road, kept until another piece says otherwise. */ w?: number; /** Degrees; left out = by itself. middle: only the middle of the bend is banked, so that a branch can leave and join on flat road. */ bank?: number | 'middle'; /** Number of control points. */ n?: number;
}
export interface Piece extends PieceOpts { name: string; len: number; /** 0: straight. */ r: number; /** Degrees, positive to the left. */ turn: number; /** A vertical loop of this radius that comes down `shift` to the right. */ loop?: number; shift?: number }
/** What a lap is drawn with. A corner is a place where two straights would meet, rounded with radius r. */
export type Mark = { k: 'straight'; name: string; len?: number; o: PieceOpts } | { k: 'corner'; name: string; x: number; z: number; r: number; o: PieceOpts } | { k: 'loop'; name: string; r: number; shift: number; o: PieceOpts };
/** A straight. One in each leg between two corners has no length: it takes what is left. */ export const W = (name: string, len?: number | null, o: PieceOpts = {}): Mark => ({ k: 'straight', name, ...(len == null ? {} : { len }), o });
export const C = (name: string, x: number, z: number, r: number, o: PieceOpts = {}): Mark => ({ k: 'corner', name, x, z, r, o });
/** A loop. shift: how far to the right it comes down again (negative: left), at least the road's width + 1. */ export const O = (name: string, r: number, shift: number, o: PieceOpts = {}): Mark => ({ k: 'loop', name, r, shift, o });

/** Places asked for that do not exist. The game goes on with the nearest place there is; the tests want this list to be empty. */
export const complaints: string[] = [];
const complain = (s: string) => { if (!complaints.includes(s)) { complaints.push(s); console.warn(`track: ${s}`); } };
const RAD = Math.PI / 180, one = (v: number) => Math.round(v * 100) / 100, norm = (a: number) => a - 360 * Math.round(a / 360);
/** A smooth curve through heights that never swings past them (monotone cubic), around the lap or from end to end. */
function heights(keys: [s: number, y: number][], total: number, closed: boolean) {
  const N = keys.length, K = closed ? [[keys[N - 1]![0] - total, keys[N - 1]![1]] as [number, number], ...keys, [keys[0]![0] + total, keys[0]![1]] as [number, number], [keys[1 % N]![0] + total * (N > 1 ? 1 : 2), keys[1 % N]![1]] as [number, number]] : keys, n = K.length;
  const h = K.slice(1).map((k, i) => k[0] - K[i]![0]), e = h.map((q, i) => (K[i + 1]![1] - K[i]![1]) / Math.max(1e-6, q));
  const m = K.map((_, i) => { if (i === 0 || i === n - 1) return 0; const a = e[i - 1]!, b = e[i]!; if (a * b <= 0) return 0; const p = 2 * h[i]! + h[i - 1]!, q = h[i]! + 2 * h[i - 1]!; return (p + q) / (p / a + q / b); });
  return (s: number) => { let i = 0; while (i < n - 2 && s > K[i + 1]![0]) i++; const d = h[i]!, f = Math.max(0, Math.min(1, (s - K[i]![0]) / d)), g = 1 - f; return K[i]![1] * (1 + 2 * f) * g * g + m[i]! * d * f * g * g + K[i + 1]![1] * f * f * (3 - 2 * f) - m[i + 1]! * d * f * f * g; };
}
/** x, z and direction at a distance inside a piece that starts at a pose. */
type Pose = [x: number, z: number, yaw: number];
function move([x, z, yaw]: Pose, p: Piece, s: number): Pose {
  if (p.loop) return s < p.len ? [x, z, yaw] : [x - Math.cos(yaw * RAD) * p.shift!, z + Math.sin(yaw * RAD) * p.shift!, yaw];
  if (!p.r) return [x + Math.sin(yaw * RAD) * s, z + Math.cos(yaw * RAD) * s, yaw];
  const g = Math.sign(p.turn), cx = x + Math.cos(yaw * RAD) * p.r * g, cz = z - Math.sin(yaw * RAD) * p.r * g, b = yaw + (g * s) / p.r / RAD; // left of the driver = (cos yaw, -sin yaw)
  return [cx - Math.cos(b * RAD) * p.r * g, cz + Math.sin(b * RAD) * p.r * g, b];
}

export interface Lap {
  pts: Pt[]; /** Direction in each of them, degrees. */ yaws: number[]; /** For PathDef.loops. */ loops: { k: number; r: number }[];
  /** u of a place in a piece: units from its start, negative = units before its end. */ at(name: string, units?: number): number;
  /** From the start of one piece to the end of another. */ span(from: string, to?: string): { from: number; to: number };
  /** [x, y, z] of a place, d to the right of the middle, dy above the road. */ place(name: string, units: number, d?: number, dy?: number): [number, number, number];
  /** The nearest control point to a place: branches start and end there. */ knot(name: string, units?: number): number;
  /** Direction there, degrees. */ yaw(name: string, units?: number): number; names: string[]; /** Length of a piece. */ len(name: string): number;
  /** A ramp of this length and height that ends at a place, and the hole behind it. */ ramp(name: string, units: number, len: number, h: number, d?: number, w?: number): { u: number; len: number; h: number; d?: number; w?: number };
  gap(name: string, units: number, len: number): { from: number; to: number };
  /** Something that hangs over a place and swings across the road; it is `up` above the road at its lowest. */ swing(name: string, units: number, o: { len: number; amp: number; up: number; d?: number }): { kind: 'swing'; x: number; y: number; z: number; len: number; amp: number; yaw: number };
}
/** Puts pieces one behind the other. closed: a lap; otherwise a way with two ends. y: height at the start (and at the end of a way: y1). */
function build(start: Pose, P: Piece[], closed: boolean, w: number, y: number, y1 = y, more: [number, number][] = []): Lap {
  const S0: number[] = [], U0: number[] = [], N: number[] = [], pose: Pose[] = []; let s = 0, u = 0, now = start; const keys: [number, number][] = [[0, y], ...more];
  for (const p of P) {
    S0.push(s); U0.push(u); pose.push(now); const n = p.loop ? 1 : p.n ?? Math.max(1, p.r ? Math.ceil(Math.max(Math.abs(p.turn) / 24, p.len / 15)) : Math.round(p.len / 15)); N.push(n); now = move(now, p, p.len);
    for (const [q, h] of p.h ?? []) keys.push([s + (q < 0 ? p.len + q : q), h]); s += p.len; u += n; if (p.y !== undefined && (!closed || p !== P[P.length - 1])) keys.push([s, p.y]);
  }
  if (!closed && keys[keys.length - 1]![0] < s - 0.01) keys.push([s, y1]); keys.sort((a, b) => a[0] - b[0]);
  // A loop is level, and so are the pieces right before and behind it.
  const rough = heights(keys, s, closed); P.forEach((p, i) => { if (!p.loop) return; const a = S0[i]!, b = a + p.len, h = rough(P[i - 1]?.loop ? S0[i - 1]! : a); for (let k = keys.length - 1; k >= 0; k--) if (keys[k]![0] > a - 13 && keys[k]![0] < b + 13) keys.splice(k, 1); keys.push([a - 12, h], [a, h], [b, h], [b + 12, h]); }); if (P.some((p) => p.loop)) keys.sort((a, b) => a[0] - b[0]);
  const Y = heights(keys, s, closed), pts: Pt[] = [], yaws: number[] = [], put = (m: Pose, h: number, b?: number) => { yaws.push(m[2]); pts.push(b === undefined ? [one(m[0]), one(h), one(m[1]), w] : [one(m[0]), one(h), one(m[1]), w, b]); };
  P.forEach((p, i) => { w = p.w ?? w; for (let k = 0; k < N[i]!; k++) { const q = (p.len * k) / N[i]!; put(move(pose[i]!, p, q), Y(S0[i]! + q), p.loop ? 0 : p.bank === 'middle' ? (Math.abs(k / N[i]! - 0.5) < 0.24 ? undefined : 0) : p.bank); } });
  if (!closed) put(now, Y(s));
  const find = (name: string) => { const i = P.findIndex((p) => p.name === name); if (i < 0) complain(`no piece of road is called ${name}`); return Math.max(0, i); };
  /** Units from the start of a piece, kept inside it. */
  const inside = (i: number, units: number) => { const l = P[i]!.len; if (Math.abs(units) > l + 0.01) complain(`${P[i]!.name} is only ${l.toFixed(1)} long, not ${units}`); return Math.max(0, Math.min(l, units < 0 ? l + units : units)); };
  const at = (name: string, units = 0) => { const i = find(name); return U0[i]! + (N[i]! * inside(i, units)) / P[i]!.len; }, end = closed ? pts.length : pts.length - 1;
  return {
    pts, yaws, loops: P.flatMap((p, i) => (p.loop ? [{ k: U0[i]!, r: p.loop }] : [])), at, names: P.map((p) => p.name), len: (name) => P[find(name)]!.len, span: (from, to = from) => { const j = find(to); return { from: U0[find(from)]!, to: (U0[j]! + N[j]!) % end || end }; },
    place: (name, units, d = 0, dy = 0) => { const i = find(name), q = inside(i, units), m = move(pose[i]!, P[i]!, q); return [one(m[0] - Math.cos(m[2] * RAD) * d), one(Y(S0[i]! + q) + dy), one(m[1] + Math.sin(m[2] * RAD) * d)]; },
    knot: (name, units = 0) => Math.round(at(name, units)) % pts.length, yaw: (name, units = 0) => { const i = find(name); return move(pose[i]!, P[i]!, inside(i, units))[2]; },
    ramp: (name, units, len, h, d, w) => ({ u: at(name, units), len, h, ...(w ? { d: d ?? 0, w } : {}) }), gap: (name, units, len) => ({ from: at(name, units + 0.3), to: at(name, units + len) }),
    swing(name, units, o) { const [x, y, z] = this.place(name, units, o.d ?? 0, o.up + o.len); return { kind: 'swing', x, y, z, len: o.len, amp: o.amp, yaw: one(this.yaw(name, units) + 90) }; },
  };
}

type Corner = Extract<Mark, { k: 'corner' }>;
/** The straights and loops between two corners, as pieces. space: what the corners leave of the way between them. */
function leg(a: Corner, b: Corner, marks: Mark[], space: number): Piece[] {
  const name = a.name, fixed = marks.reduce((a, m) => a + (m.k === 'straight' ? m.len ?? 0 : 0), 0), rest = space - fixed; if (marks.filter((m) => m.k === 'straight' && m.len === undefined).length > 1) throw new Error(`two straights without a length behind corner ${a.name}`); if (rest < -0.05) throw new Error(`no room behind corner ${a.name} for ${marks.map((m) => m.name).join(", ")}: ${(-rest).toFixed(1)} too long (from ${a.x.toFixed(0)}, ${a.z.toFixed(0)} to ${b.x.toFixed(0)}, ${b.z.toFixed(0)})`);
  const out: Piece[] = marks.map((m) => (m.k === 'loop' ? { name: m.name, len: 2 * Math.PI * m.r, r: 0, turn: 0, loop: m.r, shift: m.shift, ...m.o } : { name: m.name, len: (m as { len?: number }).len ?? rest, r: 0, turn: 0, ...(m as { o: PieceOpts }).o }));
  if (rest > 0.4 && !marks.some((m) => m.k === 'straight' && m.len === undefined)) { out.push({ name: `${name}>`, len: rest, r: 0, turn: 0 }); const y = marks[marks.length - 1]?.o.y; if (y !== undefined) out[out.length - 1]!.y = y; }
  return out.filter((p) => p.len > 0.4 || p.h || p.y !== undefined).map((p) => ({ ...p, len: Math.max(0.01, p.len) }));
}
const line = (a: Corner, b: Corner, marks: Mark[]) => { const v = [b.x - a.x, b.z - a.z] as const, D = Math.hypot(...v), s = marks.reduce((q, m) => q + (m.k === 'loop' ? m.shift : 0), 0), off = Math.asin(s / D); return { yaw: Math.atan2(v[0], v[1]) / RAD + off / RAD, len: D * Math.cos(off) }; };
const arc = (c: Corner, turn: number): Piece => ({ name: c.name, r: c.r, turn, len: (c.r * Math.abs(turn) * Math.PI) / 180, ...c.o }), reach = (c: Corner, turn: number) => c.r * Math.tan((Math.abs(turn) / 2) * RAD);

/** A whole lap. The first mark is the straight behind the start line, the last one the straight that leads to it. */
export function route(o: { y?: number; w?: number }, marks: Mark[]): Lap {
  const at = marks.flatMap((m, i) => (m.k === 'corner' ? [i] : [])), K = at.map((i) => marks[i] as Corner), n = K.length, between = at.map((i, j) => (j < n - 1 ? marks.slice(i + 1, at[j + 1]) : marks.slice(i + 1)));
  const head = marks.slice(0, at[0]), tail = between[n - 1]!, all = between.map((b, j) => (j < n - 1 ? b : [...b, ...head])), lines = K.map((c, j) => line(c, K[(j + 1) % n]!, all[j]!)), turn = K.map((_, j) => norm(lines[j]!.yaw - lines[(j + n - 1) % n]!.yaw));
  const legs = K.map((c, j) => leg(c, K[(j + 1) % n]!, all[j]!, lines[j]!.len - reach(c, turn[j]!) - reach(K[(j + 1) % n]!, turn[(j + 1) % n]!))), last = legs[n - 1]!, cut = last.findIndex((p) => p.name === (head[0] as { name: string }).name);
  if (!tail.length || cut < 0) throw new Error('a lap begins and ends with a straight');
  const z = K[n - 1]!, yaw = lines[n - 1]!.yaw, t = reach(z, turn[n - 1]!); let pose: Pose = [z.x + Math.sin(yaw * RAD) * t, z.z + Math.cos(yaw * RAD) * t, yaw]; for (const p of last.slice(0, cut)) pose = move(pose, p, p.len);
  return build(pose, [...last.slice(cut), ...K.flatMap((c, j) => [arc(c, turn[j]!), ...(j < n - 1 ? legs[j]! : last.slice(0, cut))])], true, o.w ?? 12, o.y ?? 0);
}

export interface Way extends Lap { def: BranchDef; /** u of a place, in units from the way in (negative: before the way out). */ u(units: number): number; /** [x, y, z] of it. */ spot(units: number, d?: number, dy?: number): [number, number, number] }
/** A second way from one control point of the lap to another, through corners of its own. It leaves along the road and bends over to its first corner with radius r, and joins in the same manner with r1.
 *  When its first (or last) corner lies on the road's own line, that corner is where it turns off (or joins), with its own radius. */
export function way(l: Lap, from: [name: string, units: number], to: [name: string, units: number], o: { w: number; r?: number; r1?: number } & Omit<BranchDef, 'from' | 'to' | 'pts'>, marks: Mark[]): Way {
  const { w, r = 30, r1 = r, ...rest } = o, a = l.knot(...from), b = l.knot(...to), N = l.pts.length, A = l.pts[a]!, B = l.pts[b]!;
  const ya = l.yaws[a]!, yb = l.yaws[b]!, K = marks.filter((m) => m.k === 'corner') as Corner[], first = K[0], final = K[K.length - 1];
  const on = (c: Corner | undefined, p: Pt, yaw: number) => { if (!c) return false; const x = c.x - p[0], z = c.z - p[2], f = x * Math.sin(yaw * RAD) + z * Math.cos(yaw * RAD); return f > 0 && Math.abs(x * Math.cos(yaw * RAD) - z * Math.sin(yaw * RAD)) < 0.02 * f + 0.15; };
  const bend = (p: Pt, yaw: number, goal: { x: number; z: number }, r: number, name: string): Corner => { const c: Corner = { k: 'corner', name, x: p[0], z: p[2], r, o: {} }; for (let i = 0; i < 12; i++) { const t = reach(c, norm(Math.atan2(goal.x - c.x, goal.z - c.z) / RAD - yaw)); if (t > Math.hypot(goal.x - p[0], goal.z - p[2])) throw new Error(`no room to bend from ${p[0].toFixed(0)}, ${p[2].toFixed(0)} to ${goal.x.toFixed(0)}, ${goal.z.toFixed(0)} with radius ${r}`); c.x = p[0] + Math.sin(yaw * RAD) * t; c.z = p[2] + Math.cos(yaw * RAD) * t; } return c; };
  const ready = [on(first, A, ya), on(final, B, yb + 180)], foot = (p: Pt, name: string): Corner => ({ k: 'corner', name, x: p[0], z: p[2], r: 0, o: {} });
  let c0 = ready[0] ? foot(A, 'in') : bend(A, ya, first ?? { x: B[0], z: B[2] }, r, 'in'), c1 = ready[1] ? foot(B, 'out') : bend(B, yb + 180, final ?? c0, r1, 'out'); if (!first) for (let i = 0; i < 6; i++) { c0 = bend(A, ya, c1, r, 'in'); c1 = bend(B, yb + 180, c0, r1, 'out'); }
  const Q = [c0, ...K, c1], parts: Mark[][] = [[]]; for (const m of marks) if (m.k === 'corner') parts.push([]); else parts[parts.length - 1]!.push(m);
  const lines = parts.map((p, j) => line(Q[j]!, Q[j + 1]!, p)), turn = Q.map((_, j) => norm((lines[j]?.yaw ?? yb) - (lines[j - 1]?.yaw ?? ya)));
  const P = Q.flatMap((c, j) => [...(c.r ? [arc(c, turn[j]!)] : []), ...(j < parts.length ? leg(c, Q[j + 1]!, parts[j]!, lines[j]!.len - reach(c, turn[j]!) - reach(Q[j + 1]!, turn[j + 1]!)) : [])]).filter((p) => p.len > 0.05);
  // As long as the way still lies on the road, it has the road's height: that is where the two part, and where they meet again.
  const total = P.reduce((q, p) => q + p.len, 0), flat = build([A[0], A[2], ya], P, false, w, 0), touch: [number, number][] = [];
  const where = (units: number): [string, number] => { let s = units < 0 ? total + units : units, i = 0; while (i < P.length - 1 && s > P[i]!.len) s -= P[i++]!.len; return [P[i]!.name, Math.min(s, P[i]!.len)]; };
  for (const end of [0, 1]) for (let q = 4, k = end ? b : a; q < total / 2; q += 2) {
    const [x, , z] = flat.place(...where(end ? total - q : q)); let best = 1e9, y = 0, half = 6;
    for (let j = -2; j <= 8; j++) { const e = (k + (end ? -j : j) + 2 * N) % N, f = l.pts[e]!, g = l.pts[(e + 1) % N]!, dx = g[0] - f[0], dz = g[2] - f[2], t = Math.max(0, Math.min(1, ((x - f[0]) * dx + (z - f[2]) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(f[0] + dx * t - x, f[2] + dz * t - z); if (d < best && Math.hypot(dx, dz) > 0.5) { best = d; y = f[1] + (g[1] - f[1]) * t; half = (f[3] ?? 12) / 2; } }
    if (best > half + w / 2 + 1) break; touch[end] = [end ? total - q : q, y];
  }
  const L = build([A[0], A[2], ya], P, false, w, A[1], B[1], touch.filter((q) => q)); for (const p of L.pts) p[1] = one(p[1] - 0.04); // a hair lower: where the roads lie on each other, the main road is seen
  return { ...L, def: { from: a, to: b, pts: L.pts, ...(L.loops.length ? { loops: L.loops } : {}), ...rest }, u: (q) => L.at(...where(q)), spot: (q, d, dy) => L.place(...where(q), d, dy) };
}
/** Puts n points at even distances on a closed line, so that something running around it keeps its speed. */
export function evenly(line: [number, number, number][], n: number): [number, number, number][] {
  const P = [...line, line[0]!], D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1]! + Math.hypot(P[i]![0] - P[i - 1]![0], P[i]![1] - P[i - 1]![1], P[i]![2] - P[i - 1]![2]));
  return Array.from({ length: n }, (_, k) => { const s = (D[D.length - 1]! * k) / n; let i = 0; while (i < P.length - 2 && D[i + 1]! <= s) i++; const f = (s - D[i]!) / (D[i + 1]! - D[i]!), a = P[i]!, b = P[i + 1]!; return [one(a[0] + (b[0] - a[0]) * f), one(a[1] + (b[1] - a[1]) * f), one(a[2] + (b[2] - a[2]) * f)]; });
}
