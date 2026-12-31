/** Small helpers that the themes share. */
import type { At, Builder, Color } from '../view/api.ts';
import type { Object3D } from 'three';
import type { Kind } from '../view/kinds.ts';
import { handheld } from '../../device.ts';

/** How much of the repeated things a device gets: a phone about half, and no small trim. */
export const MUCH = handheld ? 0.5 : 1, TRIM = !handheld;

export interface Slope { from: number; to: number; side?: 'L' | 'R' | 'both'; path?: number; /** Number of steps, width and height of one. */ steps: number; wide: number; drop: number; /** Units below the road where the first step lies. */ start?: number; off?: number; tops: Color[]; kind?: Kind; edge?: Color; core?: Color }
/** Steps of felt on cardboard that go down beside a road that lies high. Where the road is low they vanish in the ground. */
export function slope(b: Builder, o: Slope) {
  const s = o.start ?? 1.5, off = o.off ?? 0.2, e = { from: o.from, to: o.to, side: o.side ?? 'both', path: o.path } as const;
  for (let i = 0; i < o.steps; i++) {
    const a = off + i * o.wide, w = o.wide + 0.6, y = -s - i * o.drop;
    b.sweep({ ...e, off: a, open: true, profile: [[-0.7, y], [w, y], [w + 0.12, y - 0.32]], kind: o.kind ?? 'felt', color: o.tops[i % o.tops.length]! });
    b.sweep({ ...e, off: a, open: true, profile: [[w - 0.1, y - 0.3], [w - 0.1, y - o.drop - 0.4], [w - 0.6, y - o.drop - 0.5]], kind: 'card', color: i % 2 ? o.edge ?? '#a87c4f' : o.core ?? '#8a6239' });
  }
}
/** Ropes through the fence posts, where the edge of the road is soft ground. */
export function ropes(b: Builder, from: number, to: number, color: Color = '#c9a877', heights = [1.15, 2.05], off = 0.15) {
  for (const h of heights) b.sweep({ from, to, side: 'both', off, only: 'verge', profile: [[-0.07, h - 0.05], [0.08, h - 0.05], [0, h + 0.09]], kind: 'rope', color });
}
export type Piece = [model: string, x: number, z: number, yaw?: number, scale?: number, dy?: number];
/** Several things around a place, x to the left and z ahead when a yaw is given. */
export function group(b: Builder, at: At, list: Piece[]) {
  const a = ((at.yaw ?? 0) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), k = typeof at.scale === 'number' ? at.scale : 1;
  for (const [m, x, z, yaw = 0, scale = 1, dy = 0] of list) b.put(m, { x: at.x + (c * x + s * z) * k, y: at.y + dy * k, z: at.z + (c * z - s * x) * k, yaw: (at.yaw ?? 0) + yaw, scale: scale * k });
}
/** Puts a model beside the road on the floor below, its front towards the drivers. */
export function face(b: Builder, model: string, u: number, side: 'L' | 'R', off: number, y: number, turn = 0, scale = 1) { const q = b.beside(u, side, off); b.put(model, { x: q.x, y, z: q.z, yaw: q.yaw + (side === 'L' ? -90 : 90) + turn, scale }); }
/** Lets a round hazard roll in the direction it travels. r: its radius. */
export function roll(node: Object3D, r: number) { const a = node.rotation.y; node.rotateX((node.position.x * Math.sin(a) + node.position.z * Math.cos(a)) / r); }
/** The smallest rectangle around all roads. */
export function bounds(b: Builder) {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of b.track.paths) for (let i = 0; i < p.n; i += 3) { x0 = Math.min(x0, p.x[i]!); x1 = Math.max(x1, p.x[i]!); z0 = Math.min(z0, p.z[i]!); z1 = Math.max(z1, p.z[i]!); }
  return { x0, x1, z0, z1, x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0 };
}
/** Things in a frame around the lap. along: 0..1 on that side, out: units outside the rectangle. Sides: 0 = low z, 1 = high x, 2 = high z, 3 = low x. */
export function around(b: Builder, y: number, list: [model: string, side: 0 | 1 | 2 | 3, along: number, out: number, yaw: number, scale?: number][]) {
  const r = bounds(b); for (const [m, s, a, o, yaw, scale = 1] of list) b.put(m, { x: s === 1 ? r.x1 + o : s === 3 ? r.x0 - o : r.x0 + r.w * a, z: s === 0 ? r.z0 - o : s === 2 ? r.z1 + o : r.z0 + r.d * a, y, yaw, scale });
}
/** A room far around the table: floor, four walls with a dark lower part, a ceiling line. Few big faces, they are blurred anyway. */
export function room(b: Builder, o: { x: number; z: number; w: number; d: number; h: number; floor: number; wall: Color; low: Color; ground: Color; kind?: Kind; ledge?: Color }) {
  const T = 6, { x, z, w, d, h, floor: y } = o; b.ground(o.kind ?? 'floor', o.ground, { x, y, z }, w, d);
  for (const [px, pz, L, yaw] of [[x, z - d / 2, w, 0], [x, z + d / 2, w, 180], [x - w / 2, z, d, 90], [x + w / 2, z, d, -90]] as const) {
    const a = (yaw * Math.PI) / 180, at = (up: number, out: number) => ({ x: px + Math.sin(a) * out, y: y + up, z: pz + Math.cos(a) * out, yaw });
    b.box('paper', o.wall, at(h * 0.32, -T / 2), L, h * 0.68, T); b.box('wood', o.low, at(0, 0), L, h * 0.32, T); b.box('wood', o.ledge ?? o.low, at(h * 0.32, 1), L, h * 0.016, T + 4);
  }
}
/** A window on a wall: bright panes with a frame. at: middle of its lower edge, the front looks along yaw. */
export function pane(b: Builder, at: At, w: number, h: number, light: Color, frame: Color = '#d9cdb8', nx = 2, ny = 3) {
  const a = ((at.yaw ?? 0) * Math.PI) / 180, put = (x: number, y: number, z: number, W: number, H: number, D: number, kind: Kind, c: Color) => b.box(kind, c, { x: at.x + Math.cos(a) * x + Math.sin(a) * z, y: at.y + y, z: at.z - Math.sin(a) * x + Math.cos(a) * z, yaw: at.yaw }, W, H, D), t = Math.min(w, h) * 0.045;
  put(0, 0, 0, w, h, 1, 'glow', light); for (let i = 0; i <= nx; i++) put(-w / 2 + (w * i) / nx, 0, 1.5, i % nx ? t * 0.6 : t * 1.4, h, 3, 'paint', frame); for (let i = 0; i <= ny; i++) put(0, (h * i) / ny - t / 2, 1.5, w + t * 1.4, i % ny ? t * 0.6 : t * 1.4, 3, 'paint', frame); put(0, -t * 1.8, 4, w * 1.12, t * 1.2, 12, 'paint', frame);
}
/** A shelf on a wall with boxes and jars as plain blocks of colour. */
export function shelf(b: Builder, at: At, w: number, h: number, rows: number, wood: Color, tones: Color[], deep = 22) {
  const a = ((at.yaw ?? 0) * Math.PI) / 180, put = (x: number, y: number, z: number, W: number, H: number, D: number, kind: Kind, c: Color) => b.box(kind, c, { x: at.x + Math.cos(a) * x + Math.sin(a) * z, y: at.y + y, z: at.z - Math.sin(a) * x + Math.cos(a) * z, yaw: at.yaw }, W, H, D);
  for (const s of [-1, 1]) put((s * w) / 2, 0, deep / 2, 3, h, deep, 'wood', wood); for (let r = 0; r <= rows; r++) { put(0, (h * r) / rows, deep / 2, w, 2.4, deep, 'wood', wood); if (r === rows) break; const H = h / rows; for (let x = -w / 2 + 5; x < w / 2 - 8; ) { const W = 5 + b.rnd() * 15; if (b.rnd() < 0.82 && x + W < w / 2 - 3) put(x + W / 2, (h * r) / rows + 2.4, deep / 2, W * 0.92, H * (0.35 + b.rnd() * 0.45), deep * 0.75, b.rnd() < 0.5 ? 'paint' : 'cloth', tones[Math.floor(b.rnd() * tones.length)]!); x += W; } }
}
interface Named { place(name: string, units: number, d: number, dy?: number): [number, number, number]; at(name: string, units?: number): number }
/** Middle of a bend, found from its radius: positive for a right bend, negative for a left one. n: how far into the piece. */
export function heart(t: Named, name: string, radius: number, n: number): [number, number] { const q = t.place(name, n, radius); return [q[0], q[2]]; }
/** Remembers what already stands somewhere, so that filling the ground leaves it free. */
export class Spots {
  private list: [number, number, number][] = []; constructor(private readonly b: Builder) {}
  keep(x: number, z: number, r: number) { this.list.push([x, z, r]); return this; }
  ok(x: number, z: number, r: number, road = r) { return this.b.free(x, z, road) && this.list.every(([a, c, q]) => Math.hypot(a - x, c - z) > q + r); }
  /** Puts things on a loose grid where there is room. Each: model, radius, scale, room to the road (more for tall things). */
  fill(o: { x0: number; x1: number; z0: number; z1: number; step: number; y: number; chance?: number; sway?: number }, list: [model: string, r: number, scale: number, road?: number][]) {
    const { b } = this; let k = Math.floor(b.rnd() * list.length);
    for (let x = o.x0 + o.step / 2; x < o.x1; x += o.step) for (let z = o.z0 + o.step / 2; z < o.z1; z += o.step) {
      if (b.rnd() > (o.chance ?? 0.85) * (MUCH < 1 ? 0.6 : 1)) continue; const s = o.sway ?? 0.5, X = x + (b.rnd() - 0.5) * o.step * s, Z = z + (b.rnd() - 0.5) * o.step * s;
      for (let i = 0; i < 4; i++) { const [m, r, scale, road] = list[(k + i) % list.length]!; if (!this.ok(X, Z, r, road ?? r + 4)) continue; k += i + 1; const q = scale * (0.88 + b.rnd() * 0.24); b.put(m, { x: X, y: o.y, z: Z, yaw: b.rnd() * 360, scale: q }); this.keep(X, Z, r * 0.8); break; }
    }
  }
}
