/** Small tracks and helpers for the tests of contact and power-ups. */
import { ahead, hold, steerTo } from '../shared/kart/drive.ts';
import { type Place, Track, type PathDef, type TrackDef } from '../shared/kart/track.ts';
import { BODY, CLASSES, type Drive, GO_TICK, KEY, type KartEvent, type KartState } from '../shared/kart/types.ts';
import { SECTORS, World } from '../shared/kart/world.ts';
import { near, sticks } from '../shared/kart/collide.ts';

/** Dead straight from 0 to 200, control points every 50; then a wide bend to the left and back. Barriers on both sides. */
export const LANE = (w: number): PathDef['pts'] => [[0, 0, 0, w], [0, 0, 50], [0, 0, 100], [0, 0, 150], [0, 0, 200], [0, 0, 250], [40, 0, 300], [80, 0, 250], [80, 0, 200], [80, 0, 100], [80, 0, 0], [80, 0, -50], [40, 0, -100], [0, 0, -50]];
export const oval = (road: Partial<PathDef> = {}, top: Partial<TrackDef> = {}) => new Track({ id: 'oval', name: '', world: 'garage', place: '', about: '', laps: 3, floor: -12, boxes: [], road: { edge: 'wall', pts: LANE(12), ...road }, ...top });
/** Everything that is hard for barriers: verges that begin and end, changing width, banks, hills, a ramp, two branches. No open edge anywhere. */
export const mixed = () => oval({
  vergeWidth: 6, pts: [[0, 0, 0, 13], [0, 0, 70], [0, 3, 140, 10], [30, 6, 190], [90, 6, 200, 12, -10], [140, 2, 170, 14], [150, 0, 100], [150, 0, 20, 14, 0], [130, 3, -50, 11], [70, 3, -75, 11, 0], [15, 0, -60]],
  edges: [{ from: 1.2, to: 1.8, side: 'R', kind: 'verge' }, { from: 4.3, to: 5.4, side: 'both', kind: 'verge', width: 5 }], ramps: [{ u: 5.6, len: 5, h: 0.9 }],
}, { branches: [
  { kind: 'even', from: 2, to: 4, edge: 'wall', pts: [[0, 3, 140, 8], [-6, 3, 170, 8], [20, 9, 225, 8], [60, 9, 225, 8], [90, 6, 200, 8]] },
  { kind: 'even', from: 7, to: 9, edge: 'wall', pts: [[150, 0, 20, 8, 0], [140, 0, -15, 8], [95, 0, -40, 8], [70, 3, -75, 8, 0]] }] });

/** A straight road of 200, a loop of radius r, and back in a wide bend. w: width. The loop begins at s = 120. */
export const LOOP: PathDef['pts'] = [[0, 0, 0, 9], [0, 0, 40], [0, 0, 80], [0, 0, 120], [10, 0, 120], [10, 0, 170], [10, 0, 220], [60, 0, 270], [110, 0, 220], [110, 0, 100], [110, 0, -20], [60, 0, -80], [0, 0, -40]];
export const looping = (r = 12, road: Partial<PathDef> = {}, top: Partial<TrackDef> = {}) => oval({ pts: LOOP, loops: [{ k: 3, r }], ...road }, top);

/** Down a screw: three turns of radius 20, each 8 units below the last, then a long way back up. bank: how steep. */
export const spiral = (bank = 30) => oval({ pts: [...Array.from({ length: 25 }, (_, i): PathDef['pts'][number] => [20 * Math.cos((i * Math.PI) / 4), 25 - i, 20 * Math.sin((i * Math.PI) / 4), 9, bank]), [20, 0, 40, 9, 0], [10, 0, 90], [-30, 0, 110], [-70, 3, 90], [-90, 9, 40], [-90, 15, -20], [-70, 21, -60], [-30, 25, -70], [10, 25, -50]] });
/** Two straights and two bends of radius 30 that stand as steep as the wall of a bowl. */
export const bowl = (bank = 45) => oval({ pts: [[0, 0, 0, 12, 0], [0, 0, 60], [0, 0, 120, 12, 0], [9, 0, 150, 12, bank], [30, 0, 161, 12, bank], [51, 0, 150, 12, bank], [60, 0, 120, 12, 0], [60, 0, 60], [60, 0, 0, 12, 0], [51, 0, -30, 12, bank], [30, 0, -41, 12, bank], [9, 0, -30, 12, bank]] });
/** A ring with a way of every sort. 1: cuts a corner, level (behind a flap, say). 2: begins with a jump. 3: drops to a lower floor and climbs back. 4: crosses over the main road and runs above it. 5: a long way round with a loop in it. */
export const ways = (top: Partial<TrackDef> = {}) => oval({ pts: [[0, 0, 0, 11], [0, 0, 60], [0, 0, 120], [0, 0, 180], [0, 0, 240], [0, 0, 300], [12, 0, 335], [45, 0, 350], [100, 0, 350], [160, 0, 350], [195, 0, 335], [210, 0, 300], [210, 0, 240], [210, 0, 180], [210, 0, 120], [210, 0, 60], [210, 0, 0], [195, 0, -35], [160, 0, -50], [100, 0, -50], [45, 0, -50], [12, 0, -35]] }, { branches: [
  { kind: 'short', hidden: true, from: 4.5, to: 7.6, edge: 'wall', pts: [[0, 0, 270, 8], [3, 0, 290], [18, 0, 315], [45, 0, 335], [78, 0, 350]] },
  { kind: 'short', from: 8, to: 12.5, edge: 'wall', pts: [[100, 0, 350, 8], [122, 0, 343], [145, 0, 320], [163, 0, 295], [181, 0, 270], [198, 0, 245], [210, 0, 210]], ramps: [{ u: 2.5, len: 8, h: 1.8 }], gaps: [{ from: 2.52, to: 2.9 }] },
  { kind: 'even', from: 12, to: 16, edge: 'wall', pts: [[210, 0, 240, 8], [215, 0, 220], [232, 0, 195], [240, 0, 170], [240, 0, 155], [240, -7, 140], [240, -7, 110], [238, -5, 75], [230, -1, 45], [215, 0, 20], [210, 0, 0]], gaps: [{ from: 4, to: 4.85 }] },
  { kind: 'even', from: 18, to: 21.6, edge: 'wall', pts: [[160, 0, -50, 8], [143, 0, -56], [122, 4, -70], [100, 8, -68], [80, 8, -52], [55, 8, -49], [32, 5, -36], [17, 1, -18], [4.5, 0, -12]] },
  { kind: 'long', from: 1, to: 4.2, edge: 'wall', loops: [{ k: 4, r: 10 }], pts: [[0, 0, 60, 8], [-5, 0, 80], [-25, 0, 105], [-60, 0, 112], [-95, 0, 112], [-95, 0, 102], [-135, 0, 105], [-165, 0, 130], [-165, 0, 165], [-135, 0, 190], [-80, 0, 192], [-25, 0, 198], [-5, 0, 225], [0, 0, 252]] },
] , ...top });

/** Every shape of road there is. */
export const ROADS: [string, Track][] = [['mixed', mixed()], ['ways', ways()], ['spiral', spiral()], ['bowl', bowl()], ['loop', looping()]];

/** A race that is long under way, with karts that stand where the grid put them. car: the same kart for all. */
export const race = (track: Track, n = 6, o: { items?: boolean; seed?: number; speed?: number; car?: number; tick?: number } = {}) => {
  const w = new World(track, { entries: Array.from({ length: n }, (_, i) => ({ id: i + 1, paint: i, car: o.car ?? i })), speed: o.speed ?? 1, items: o.items ?? true, laps: 3, seed: o.seed ?? 1 }); w.tick = o.tick ?? GO_TICK + 1200; return w;
};
/** Puts a kart on the road: s along, d to the right, turn: nose turned to the right of the road (degrees), v: speed along the nose. */
export function set(w: World, n: number, s: number, d = 0, turn = 0, v = 0, path = 0): KartState {
  const k = w.karts[n]!, p = w.track.paths[path]!, q = p.point(s, d), sp = w.spots[n]!; k.x = q.x; k.y = q.y; k.z = q.z; k.yaw = q.yaw - (turn * Math.PI) / 180; k.nx = q.nx; k.ny = q.ny; k.nz = q.nz; k.ground = 1; k.air = k.loop = k.s = 0;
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
const aim: Place = { x: 0, y: 0, z: 0, yaw: 0, nx: 0, ny: 1, nz: 0 };
/** A driver without mistakes: along the middle (d to the right of it), full gas, and onto branch number `take` where it leaves the main road. */
export function pilot(w: World, n: number, take = 0, d = 0, btn: number = KEY.GAS): Drive {
  const k = w.karts[n]!, s = w.spots[n]!, t = w.track, L = 6 + Math.max(0, k.speed) * 0.28; if (k.loop) return { steer: Math.round(hold(k, d) * 127), btn };
  const b = s.path === 0 && take ? t.paths[take]! : null; let e = b ? s.m + L - b.from : -1; e -= Math.round(e / t.length) * t.length; if (b && e > 0 && e < 50) b.point(e, d, aim); else ahead(t, s.path, s.s, L, d, aim);
  return { steer: Math.round(steerTo(k, aim.x, aim.z, CLASSES[w.setup.speed]!.top) * 127), btn };
}
