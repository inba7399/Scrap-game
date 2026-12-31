/** Small tracks and helpers for the tests of contact and power-ups. */
import { Track, type PathDef, type TrackDef } from '../shared/kart/track.ts';
import { BODY, type Drive, GO_TICK, KEY, type KartEvent, type KartState } from '../shared/kart/types.ts';
import { SECTORS, World } from '../shared/kart/world.ts';
import { near, sticks } from '../shared/kart/collide.ts';

/** Dead straight from 0 to 200, control points every 50; then a wide bend to the left and back. Barriers on both sides. */
export const LANE = (w: number): PathDef['pts'] => [[0, 0, 0, w], [0, 0, 50], [0, 0, 100], [0, 0, 150], [0, 0, 200], [0, 0, 250], [40, 0, 300], [80, 0, 250], [80, 0, 200], [80, 0, 100], [80, 0, 0], [80, 0, -50], [40, 0, -100], [0, 0, -50]];
export const oval = (road: Partial<PathDef> = {}, top: Partial<TrackDef> = {}) => new Track({ id: 'oval', name: '', place: '', about: '', laps: 3, floor: -12, boxes: [], road: { edge: 'wall', pts: LANE(12), ...road }, ...top });
/** Everything that is hard for barriers: verges that begin and end, changing width, banks, hills, a ramp, two branches. No open edge anywhere. */
export const mixed = () => oval({
  vergeWidth: 6, pts: [[0, 0, 0, 13], [0, 0, 70], [0, 3, 140, 10], [30, 6, 190], [90, 6, 200, 12, -10], [140, 2, 170, 14], [150, 0, 100], [150, 0, 20, 14, 0], [130, 3, -50, 11], [70, 3, -75, 11, 0], [15, 0, -60]],
  edges: [{ from: 1.2, to: 1.8, side: 'R', kind: 'verge' }, { from: 4.3, to: 5.4, side: 'both', kind: 'verge', width: 5 }], ramps: [{ u: 5.6, len: 5, h: 0.9 }],
}, { branches: [
  { from: 2, to: 4, edge: 'wall', pts: [[0, 3, 140, 8], [-6, 3, 170, 8], [20, 9, 225, 8], [60, 9, 225, 8], [90, 6, 200, 8]] },
  { from: 7, to: 9, edge: 'wall', pts: [[150, 0, 20, 8, 0], [140, 0, -15, 8], [95, 0, -40, 8], [70, 3, -75, 8, 0]] }] });

/** A race that is long under way, with karts that stand where the grid put them. kart: the same kart for all. */
export const race = (track: Track, n = 6, o: { items?: boolean; seed?: number; speed?: number; kart?: number; tick?: number } = {}) => {
  const w = new World(track, { entries: Array.from({ length: n }, (_, i) => ({ id: i + 1, racer: i, kart: o.kart ?? i })), speed: o.speed ?? 1, items: o.items ?? true, laps: 3, seed: o.seed ?? 1 }); w.tick = o.tick ?? GO_TICK + 1200; return w;
};
/** Puts a kart on the road: s along, d to the right, turn: nose turned to the right of the road (degrees), v: speed along the nose. */
export function set(w: World, n: number, s: number, d = 0, turn = 0, v = 0, path = 0): KartState {
  const k = w.karts[n]!, p = w.track.paths[path]!, q = p.point(s, d), sp = w.spots[n]!; k.x = q.x; k.y = q.y; k.z = q.z; k.yaw = q.yaw - (turn * Math.PI) / 180; k.nx = q.nx; k.ny = q.ny; k.nz = q.nz; k.ground = 1; k.air = 0;
  k.vx = Math.sin(k.yaw) * v; k.vz = Math.cos(k.yaw) * v; k.vy = -(q.nx * k.vx + q.nz * k.vz) / q.ny; k.speed = v; w.track.probe(k.x, k.y, k.z, path, Math.floor(s / p.step), sp); k.d = sp.d; k.path = sp.path; k.i = sp.i; k.m = sp.m; k.back = Math.floor(sp.m); k.lap = 0; k.gate = Math.min(SECTORS - 1, Math.floor((sp.m / w.track.length) * SECTORS)); return k;
}
export const GAS: Drive = { steer: 0, btn: KEY.GAS };
/** Runs and collects what happened. */
export function run(w: World, ticks: number, input: (n: number, i: number) => Drive | null = () => GAS, each?: (i: number) => void) { const all: KartEvent[] = []; for (let i = 0; i < ticks; i++) { w.step(w.karts.map((_, n) => input(n, i))); all.push(...w.events); each?.(i); } return all; }
export const of = <K extends KartEvent['k']>(list: KartEvent[], k: K) => list.filter((e): e is Extract<KartEvent, { k: K }> => e.k === k);
/** Steers along the road, d to the right of the middle. */
export function along(w: World, n: number, d = 0, btn: number = KEY.GAS): Drive { const k = w.karts[n]!, s = w.spots[n]!, p = w.track.paths[s.path]!.point(s.s + 10, d); let e = Math.atan2(p.x - k.x, p.z - k.z) - k.yaw; e -= Math.round(e / (2 * Math.PI)) * 2 * Math.PI; return { steer: Math.round(Math.max(-1, Math.min(1, -e * 3)) * 127), btn }; }
/** How far a kart sticks through the barrier, in units. */
export const through = (w: World, n: number) => { const k = w.karts[n]!, s = w.spots[n]!, e = BODY.r + BODY.half * Math.abs(Math.sin(k.yaw - s.yaw)); return Math.max(s.d + e - s.right, s.left + e - s.d); };
/** Deepest overlap of two karts. */
export function overlap(w: World) { let m = 0; w.karts.forEach((p, a) => w.karts.forEach((q, b) => { if (b <= a || Math.abs(p.y - q.y) > 1.4 || p.rescue || q.rescue) return; const h = (k: KartState) => BODY.half * (k.zap ? 0.6 : 1); sticks(p.x, p.z, Math.sin(p.yaw), Math.cos(p.yaw), h(p), q.x, q.z, Math.sin(q.yaw), Math.cos(q.yaw), h(q)); m = Math.max(m, BODY.r * ((p.zap ? 0.6 : 1) + (q.zap ? 0.6 : 1)) - near.dist); })); return m; }
/** Random numbers for tests, the same every time. */
export const dice = (seed: number) => () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
