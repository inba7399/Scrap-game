/** Kitchen Counter: a tiled counter with a sink, a cutting board down to the breakfast table, a climb over cookbooks and spice tins; morning sun in the window. */
import { LAPS } from '../../../../shared/kart/tracks/index.ts';
import type { Builder, Color, Theme } from '../view/api.ts';
import { face, group, heart, MUCH, pane, roll, room, ropes, Spots, TRIM } from './dress.ts';

const T = LAPS.kitchen!, u = T.at, TOP = 17, HOB = 15, TABLE = -3, GROUND = -190, WALL = -29;
/** The hole of the sink, and the counter around it. */
const SINK = { x0: 113, x1: 155, z0: -14, z1: 22.5 }, FRONT = 60, LEFT = -55, STEP = 222, RIGHT = 296;
const CREAM = '#efe8d8', BLUE = '#8db4c6', HONEY = '#c1935c';
let counter: Spots, table: Spots;

export const theme: Theme = {
  sets: ['kitchen'],
  look: {
    sky: ['#cfdde2', '#eee6d2', '#f3dfb6'], fog: { color: '#e3d5ba', near: 240, far: 980 }, sun: { dir: [-0.56, 0.7, 0.44], color: '#ffeecb', power: 2.5 }, above: '#c3d2e2', below: '#d9c19c', soft: 0.8, exposure: 0.94, dust: { color: '#fff3d2', n: 70 },
  },
  road: {
    kind: 'floor', color: '#cfa877', side: '#a87a48', thick: 0.9, joints: 'plank', jointEvery: 8.4, kerb: { a: '#c8402f', b: '#f4ecdc', kind: 'gloss', every: 2.2, where: 'bends' }, verge: { kind: 'cotton', color: '#f1ebdd' },
    // Tiles like a chess board on the counter, the cutting board, and linen covers on the books; the table's own boards need nothing.
    paint: [
      { from: u('home', 4), to: u('drain', 0), kind: 'stone', colors: [CREAM, BLUE], lanes: 4, wide: 5.5, every: 2.75 }, { from: u('sink3', -1), to: u('board', 11.4), kind: 'stone', colors: [CREAM, BLUE], lanes: 4, wide: 5.5, every: 2.75 },
      { from: u('board', 20.8), to: u('board', -4), kind: 'wood', colors: ['#cf9f63', '#cf9f63'] }, { from: u('books', 2), to: u('spice1', 0), kind: 'cloth', colors: ['#b7503f', '#b7503f'] }, { from: u('spice1', 0), to: u('home', 4), kind: 'cloth', colors: ['#d0a03a', '#d0a03a'] },
    ],
    barrier: { profile: [[0, -0.9], [0.44, -0.9], [0.44, 1.2], [0.3, 1.36], [0.14, 1.36], [0, 1.2]], kind: 'gloss', color: '#4f82a8', post: 'kitchen.peg', step: 7.5, arrows: true },
    fence: { profile: [[0, -0.6], [0.35, -0.6], [0.35, 0.3], [0, 0.3]], kind: 'wood', color: '#d9ae74', post: 'kitchen.peg', step: 6 },
  },
  branch: { 1: { kind: 'wood', color: '#d3a468', side: '#a9763f', joints: 'sheet', kerb: undefined, line: undefined, thick: 1.5 } },
  build(b) { counter = new Spots(b); table = new Spots(b); surfaces(b); worktop(b); sink(b); hob(b); climb(b); breakfast(b); things(b); wall(b); },
  hazard(m, node) { if (m === 'kitchen.tomato') roll(node, 1.9); },
};

/** The control point nearest to a whole 20 units: the road has its own cuts there, so a covering follows it exactly. */
function whole(b: Builder, v: number) { const r = b.track.road, s = Math.round(r.sOf(v) / 20) * 20; let a = 0, e = b.track.def.road.pts.length; for (let i = 0; i < 30; i++) { const m = (a + e) / 2; if (r.sOf(m) < s) a = m; else e = m; } return (a + e) / 2; }
function surfaces(b: Builder) {
  // The cutting board, wider than the road and with a rim.
  const c0 = u('board', 20.8), c1 = whole(b, u('board', -4));
  b.sweep({ from: c0, to: c1, side: 'both', off: 0.4, profile: [[0, -0.25], [2.6, -0.25], [2.6, -2.6], [0, -2.6]], kind: 'wood', color: '#b9844a' }); b.sweep({ from: c0, to: c1, side: 'both', off: -6.6, open: true, profile: [[0, -2.2], [7.2, -2.2]], kind: 'wood', color: '#8a5c34' });
  // Sides down to the ground, so that the road is one block with it.
  const skirt = (from: number, to: number, kind: 'stone' | 'wood', color: Color, deep: number) => b.sweep({ from, to, side: 'both', off: 0, open: true, profile: [[0.4, -0.5], [0.4, -deep]], kind, color });
  skirt(u('last', 2), u('edge', -1), 'stone', '#d8ccb2', 4.6); skirt(u('board', 0), u('board', 11), 'stone', '#d8ccb2', 5); skirt(u('home', 4), u('last', 2), 'stone', '#d8ccb2', 6); skirt(u('plates1', 0), u('flour', -1), 'wood', '#a87a48', 5.6);
  ropes(b, 0, b.track.def.road.pts.length - 0.01, '#e9ddc4', [1.7], 0.2);
}
function worktop(b: Builder) {
  const slab = (x0: number, x1: number, z0: number, z1: number) => { b.box('stone', '#d9d3c6', { x: (x0 + x1) / 2, y: TOP - 5, z: (z0 + z1) / 2 }, x1 - x0, 5, z1 - z0); };
  slab(LEFT, SINK.x0, WALL, FRONT); slab(SINK.x1, STEP, WALL, FRONT); slab(SINK.x0, SINK.x1, WALL, SINK.z0); slab(SINK.x0, SINK.x1, SINK.z1, FRONT); slab(STEP, RIGHT, WALL, 44);
  // Cupboards below the counter: doors and drawers with steel handles.
  const cup = (x0: number, x1: number, z: number, n: number) => { b.box('paint', '#8fae9c', { x: (x0 + x1) / 2, y: GROUND, z: (z - 4 + WALL) / 2 }, x1 - x0, TOP - 5 - GROUND, z - 4 - WALL); const w = (x1 - x0) / n; for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * w; b.box('paint', '#a3bfae', { x, y: -34, z: z - 3.6 }, w - 4, 42, 1.6); b.box('paint', '#a3bfae', { x, y: -150, z: z - 3.6 }, w - 4, 110, 1.6); b.box('metal', '#b9bfc2', { x, y: -13, z: z - 1.6 }, w * 0.34, 2, 2.4); b.box('metal', '#b9bfc2', { x: x + w * 0.38, y: -70, z: z - 1.6 }, 2, 20, 2.4); } };
  cup(LEFT, STEP, FRONT, 5); cup(STEP, RIGHT, 44, 1);
}
function sink(b: Builder) {
  const { x0, x1, z0, z1 } = SINK, x = (x0 + x1) / 2, z = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, D = 13, steel = '#aab2b5';
  for (const [px, pz, a, c] of [[x, z0 + 0.5, w, 1], [x, z1 - 0.5, w, 1], [x0 + 0.5, z, 1, d], [x1 - 0.5, z, 1, d]] as const) b.box('gloss', '#8d989d', { x: px, y: TOP - D, z: pz }, a, D, c);
  for (const [px, pz, a, c] of [[x, z0, w + 5, 2.6], [x, z1, w + 5, 2.6], [x0, z, 2.6, d + 2], [x1, z, 2.6, d + 2]] as const) b.box('gloss', steel, { x: px, y: TOP - 0.6, z: pz }, a, 1.2, c);
  b.box('gloss', '#8d989d', { x, y: TOP - D - 1, z }, w, 1, d); b.ground('glass', '#8fc4d4', { x, y: TOP - D + 4.4, z }, w - 2, d - 2);
  b.put('kitchen.tap', { x, y: TOP, z: -20.5 }); group(b, { x, y: TOP - D + 4.2, z }, [['kitchen.foam', -12, 11, 20, 1.5], ['kitchen.foam', 10, 13, 90, 1.2], ['kitchen.foam', 14, -9, 40, 1.3], ['kitchen.mug', -9, 3, 60, 0.9, -4], ['kitchen.plate_b', 9, 9, 0, 0.45, -1.2]]);
  counter.keep(x, z, 27);
  // The wet corner: soap, sponge, drops and a row of plates that dry.
  group(b, { x: 200, y: TOP, z: 26 }, [['kitchen.soap', 9, -7, 200, 1], ['kitchen.sponge', 0, 6, 30, 1], ['kitchen.foam', 12, 6, 10, 1.1], ['kitchen.foam', -9, -2, 70, 0.9]]); counter.keep(200, 28, 17);
  for (let i = 0; i < 3; i++) b.put(i % 2 ? 'kitchen.plate' : 'kitchen.plate_b', { x: 188 + i * 11, y: TOP + 10, z: -18, yaw: -90, pitch: 72, scale: i % 2 ? 0.42 : 0.55 }); b.box('wood', '#b98a54', { x: 199, y: TOP, z: -18 }, 38, 1.6, 14); for (let i = 0; i < 5; i++) b.box('wood', '#d2a469', { x: 184 + i * 8, y: TOP + 1.6, z: -18 }, 1, 6, 12);
  for (const [n, d1] of [[4, 5.2], [9, -4.6], [15, 4.8], [19, -5.3]] as const) { const q = b.on(u('drain', n), d1); b.put('kitchen.drops', { ...q, y: q.y + 0.09, scale: [0.8, 0.35, 0.8] }); } for (const [n, s] of [[5, 'L'], [16, 'R'], [21, 'L']] as const) { const q = b.beside(u('drain', n), s, 2.6); b.put('kitchen.foam', { ...q, y: TOP, scale: 1.3 }); }
}
/** The stove lies a little lower than the counter, the road comes up over its corner. */
function hob(b: Builder) {
  const x0 = -142, x = (x0 + LEFT) / 2, w = LEFT - x0, z1 = 40, z = (WALL + z1) / 2; b.box('gloss', '#38393b', { x, y: HOB - 2, z }, w - 1, 2, z1 - WALL); b.box('paint', '#e9e2d0', { x, y: GROUND, z: z - 2 }, w - 1, HOB - 2 - GROUND, z1 - WALL - 4); b.box('metal', '#aab2b5', { x, y: HOB - 14, z: z1 - 1 }, w - 1, 11, 3);
  for (let i = 0; i < 4; i++) b.put('kitchen.knob', { x: x0 + 14 + i * 19, y: HOB - 8.5, z: z1 + 0.5 }); b.box('glass', '#2a3036', { x, y: -110, z: z1 - 3.4 }, w - 22, 70, 2); b.box('metal', '#b9bfc2', { x, y: -34, z: z1 }, w - 20, 3, 4);
  const [hx, hz] = heart(T, 'home', 36, 22); b.put('kitchen.ringplate', { x: hx, y: HOB, z: hz + 2, scale: 0.96 }); b.put('kitchen.pan', { x: hx, y: HOB + 1.2, z: hz + 2, yaw: -40, scale: 0.9 }); b.lamp({ x: hx, y: HOB + 5, z: hz + 6, color: '#ff8a3c', power: 3.4, range: 34 }); counter.keep(hx, hz, 30);
  b.put('kitchen.ringplate', { x: -122, y: HOB, z: -12, scale: 0.85 }); b.put('kitchen.kettle', { x: -122, y: HOB + 1, z: -12, yaw: 60, scale: 1.1 }); b.put('kitchen.shaker', { x: -131, y: HOB, z: 26 }); b.put('kitchen.shaker_b', { x: -121, y: HOB, z: 31 });
}
/** Cookbooks and spice tins carry the road from the table up to the stove. */
function climb(b: Builder) {
  b.box('wood', '#a87646', { x: -91, y: TABLE - 9, z: 69 }, 100, 9, 58); b.box('paint', '#e4dac4', { x: -91, y: GROUND, z: 69 }, 88, TABLE - 9 - GROUND, 48);
  const B = ['kitchen.cookbook', 'kitchen.cookbook_b', 'kitchen.cookbook_c'], h = [6.5, 5.5, 7.5]; let k = 0;
  for (let n = 10; n < 70; n += 16.5) { const q = b.on(u('books', n)), H = q.y - 2.3 - TABLE, m = Math.max(1, Math.round(H / 5)); for (let i = 0; i < m; i++, k++) b.put(B[k % 3]!, { x: q.x, y: TABLE + (H * i) / m, z: q.z, yaw: q.yaw + 180 * (k % 2) + (b.rnd() - 0.5) * 12, scale: [0.56, H / m / h[k % 3]!, 0.52] }); }
  for (const [p, n] of [['spice1', 4], ['spice1', 19], ['spice2', 3], ['spice2', 18], ['stove', 2]] as const) for (const d of [-4, 4]) { const q = b.on(u(p, n)), e = b.on(u(p, n), d), H = e.y - 1.8 - TABLE, r = 0.72 + (++k % 3 === 2 ? 0.2 : 0); b.put(['kitchen.tin', 'kitchen.tin_b', 'kitchen.tin_c'][k % 3]!, { x: e.x, y: TABLE, z: e.z, yaw: q.yaw + (d < 0 ? 100 : -100), scale: [r, H / [23, 27, 16][k % 3]!, r] }); }
  group(b, { x: -91, y: TABLE, z: 70 }, [['kitchen.jar_c', -36, -10, 20, 1], ['kitchen.tin_b', -34, 14, 60, 1], ['kitchen.jar', 38, 6, -40, 1.05], ['kitchen.whisk', 36, -17, 70, 0.9], ['kitchen.lemon', 31, 21, 10, 0.9]]);
}
function breakfast(b: Builder) {
  const x0 = -150, x1 = 386, z0 = 98, z1 = 288, x = (x0 + x1) / 2, z = (z0 + z1) / 2; b.box('floor', HONEY, { x, y: TABLE - 7, z }, x1 - x0, 7, z1 - z0); b.box('wood', '#8a5c34', { x, y: TABLE - 26, z }, x1 - x0 - 26, 19, z1 - z0 - 26); for (const a of [x0 + 20, x1 - 20]) for (const c of [z0 + 20, z1 - 20]) b.box('wood', '#9a6a3c', { x: a, y: GROUND, z: c }, 18, TABLE - 7 - GROUND, 18);
  // Tablecloths under the big bends.
  { const [px, pz] = heart(T, 'plates2', 34, 56); b.put('kitchen.cloth', { x: px - 8, y: TABLE, z: pz + 4, yaw: 0, scale: [1.9, 1, 1.85] }); b.put('kitchen.platestack', { x: px, y: TABLE + 0.3, z: pz, yaw: 30, scale: 0.92 }); table.keep(px, pz, 26); }
  { const [px, pz] = heart(T, 'bowl2', 36, 40); b.put('kitchen.cloth_b', { x: px, y: TABLE, z: pz + 6, scale: [2.4, 1, 1.9] }); b.put('kitchen.fruitbowl', { x: px, y: TABLE + 0.3, z: pz + 3, yaw: 40 }); table.keep(px, pz, 24); }
  { const [px, pz] = heart(T, 'plates1', -34, 30); b.put('kitchen.sugarbowl', { x: px + 2, y: TABLE, z: pz - 2, yaw: 40, scale: 0.98 }); table.keep(px, pz, 20); }
  b.put('kitchen.jug', { x: 272, y: TABLE, z: 180, yaw: -60 }); table.keep(272, 180, 14); b.put('kitchen.teapot', { x: 236, y: TABLE, z: 178, yaw: 200, scale: 1.15 }); table.keep(236, 178, 17);
  // Bread and cheese by the crumbs, cutlery beside the long straight.
  group(b, { x: 262, y: TABLE, z: 240 }, [['kitchen.bread', 0, 6, 70, 1.05], ['kitchen.cheese', -34, 8, 30, 1.1], ['kitchen.knife', 2, 30, 84, 1], ['kitchen.crumbs', 24, -8, 0, 1.2], ['kitchen.crumbs', -16, -8, 50, 1.1]]); table.keep(262, 246, 27).keep(228, 248, 14).keep(262, 270, 20);
  for (const [n, s] of [[6, 'R'], [24, 'L'], [40, 'R']] as const) { const q = b.beside(u('crumbs', n), s, 2.6); b.put('kitchen.crumbs', { x: q.x, y: TABLE, z: q.z, yaw: n * 9 }); }
  for (const [m, px, pz, yaw, k] of [['fork', 214, 262, 90, 1], ['napkin', 196, 246, 20, 1.2], ['fork', 24, 186, 88, 1], ['knife', 24, 178, 92, 1], ['tspoon', -34, 184, 95, 1], ['napkin_b', 60, 178, 12, 1.2], ['plate', 28, 246, 0, 0.92], ['fork', -6, 246, 2, 1], ['knife', 62, 246, 180, 1], ['eggcup', 28, 240, 0, 1.1], ['mug', -40, 244, 30, 1.2], ['mug_b', 90, 172, 100, 1.2], ['tspoon', 330, 122, 70, 1], ['mug', 356, 128, 200, 1.1], ['plate_b', 366, 262, 0, 1], ['cookie', 366, 262, 20, 1.2]] as const) { b.put(`kitchen.${m}`, { x: px, y: TABLE + (m === 'eggcup' || m === 'cookie' ? 1.6 : 0.2), z: pz, yaw, scale: k }); table.keep(px, pz, m === 'plate' ? 23 : m === 'plate_b' ? 19 : 11); }
  // Spilled flour in its bend: heaps, a sieve, the rolling pin and the open bag.
  { const [px, pz] = heart(T, 'flour', 32, 30); b.put('kitchen.flourhill', { x: px + 4, y: TABLE - 0.2, z: pz - 2, scale: [0.92, 1.3, 0.92] }); b.put('kitchen.sieve', { x: px - 2, y: TABLE + 5.4, z: pz - 2, yaw: 35, pitch: 9, scale: 0.8 }); table.keep(px, pz, 18); b.put('kitchen.sack', { x: -46, y: TABLE, z: 176, yaw: 40, scale: 1.15 }); table.keep(-46, 176, 13); b.put('kitchen.rollingpin', { x: -100, y: TABLE, z: 240, yaw: 100, scale: 1.05 }); b.put('kitchen.flourhill', { x: -132, y: TABLE - 0.2, z: 222, yaw: 80, scale: [0.6, 0.8, 0.6] }); b.put('kitchen.flourhill', { x: -72, y: TABLE - 0.2, z: 236, yaw: 10, scale: [0.7, 0.6, 0.5] }); b.put('kitchen.woodspoon', { x: -134, y: TABLE, z: 160, yaw: 12 }); table.keep(-100, 240, 26).keep(-134, 170, 14); }
  table.fill({ x0: x0 + 6, x1: x1 - 6, z0: z0 + 4, z1: z1 - 4, step: 21, y: TABLE, chance: 0.8 }, [['kitchen.lemon', 6, 1, 11], ['kitchen.herb', 9, 1, 15], ['kitchen.cubes', 5, 1.1, 8], ['kitchen.apple', 7, 1, 12], ['kitchen.shaker', 5, 1.1, 11], ['kitchen.cookie', 8, 1, 9], ['kitchen.broccoli', 7, 1.2, 13], ['kitchen.crumbs', 5, 1.2, 6], ['kitchen.cherry', 6, 1.1, 9], ['kitchen.egg', 5, 1, 10], ['kitchen.lemoncut', 6, 1.1, 9.5], ['kitchen.apple_b', 7, 1, 12], ['kitchen.shaker_b', 5, 1.1, 11], ['kitchen.broccoli', 7, 1.4, 14], ['kitchen.tin_c', 7, 1, 12]]);
}
function things(b: Builder) {
  // Rails with hooks over the road; the ladle swings on the one before the line.
  for (const h of b.track.def.hazards ?? []) if (h.kind === 'swing') b.put('kitchen.rail', { x: h.x, y: h.y - 15.6, z: h.z, yaw: h.yaw - 90 }); { const q = b.on(u('start', 40)); b.put('kitchen.rail', { ...q, y: q.y }); }
  for (const [n, m] of [[u('start', 14), 'common.lights'], [u('last', -14), 'common.bunting']] as const) { const q = b.on(n); b.put(m, { ...q, y: q.y + 10.5, scale: 1.4 }); for (const d of [-9.8, 9.8]) { const e = b.on(n, d); b.put('kitchen.woodspoon', { x: e.x, y: TOP + 15, z: e.z, pitch: -90, yaw: d > 0 ? 0 : 180, scale: [0.6, 0.6, 0.52] }); } }
  // The crowd sits by the start, on the side of the room.
  for (const [n, m] of [[8, 'common.stand'], [22, 'common.stand_b'], [-26, 'common.stand']] as const) { const q = b.beside(n < 0 ? u('last', n) : u('start', n), 'R', 6.5); b.put(m, { x: q.x, y: TOP + 1.8, z: q.z, yaw: q.yaw + 90 }); b.box('wood', '#c99a62', { x: q.x, y: TOP, z: q.z, yaw: q.yaw }, 6, 1.8, 11); counter.keep(q.x, q.z, 8); }
  // Jars and tins along the wall, as high as a row of trees.
  const J = ['jar', 'tin', 'jar_b', 'tin_b', 'jar_c', 'tin_c', 'jar', 'tin']; let k = 0; for (let x = LEFT + 14; x < RIGHT - 8; x += 18.5, k++) { if ((x > 100 && x < 172) || (x > 172 && x < 224) || !b.free(x, WALL + 10, 9)) continue; b.put(`kitchen.${J[k % 8]}`, { x, y: TOP, z: WALL + 10, yaw: (b.rnd() - 0.5) * 50, scale: 0.92 + b.rnd() * 0.16 }); counter.keep(x, WALL + 10, 8); }
  // Preparing breakfast: a board with a knife, bread, lemons.
  group(b, { x: 40, y: TOP, z: 38 }, [['kitchen.cutboard', 0, 0, 90, 1, 2.4], ['kitchen.knife', 4, -5, 84, 0.9, 2.6], ['kitchen.lemoncut', -16, 3, 0, 1.1, 2.4], ['kitchen.lemoncut', -4, 5, 40, 1.1, 2.4], ['kitchen.lemon', 14, 4, 70, 1, 2.4]]); counter.keep(40, 38, 32); b.put('kitchen.kettle', { x: 84, y: TOP, z: 47, yaw: 200, scale: 0.95 }); counter.keep(84, 47, 14); b.put('kitchen.teapot', { x: -26, y: TOP, z: 40, yaw: 60 }); counter.keep(-26, 40, 18); b.put('kitchen.whisk', { x: 180, y: TOP, z: 48, yaw: 80 }); counter.keep(184, 48, 14);
  counter.fill({ x0: LEFT + 4, x1: STEP - 4, z0: 10, z1: FRONT - 3, step: 17, y: TOP, chance: 0.85 }, [['kitchen.lemon', 6, 0.9, 8], ['kitchen.apple', 7, 1, 10], ['kitchen.shaker', 5, 1.1, 8], ['kitchen.cherry', 6, 1, 7], ['kitchen.egg', 5, 1, 8], ['kitchen.herb', 9, 1, 12], ['kitchen.cubes', 5, 1, 7], ['kitchen.apple_b', 7, 1, 10], ['kitchen.tin_c', 7, 1, 9], ['kitchen.broccoli', 7, 1.2, 11]]);
  counter.fill({ x0: STEP, x1: RIGHT - 3, z0: WALL + 20, z1: 42, step: 17, y: TOP, chance: 0.9 }, [['kitchen.herb', 9, 1.1, 12], ['kitchen.mug', 8, 1.2, 10], ['kitchen.apple', 7, 1, 10], ['kitchen.lemon', 6, 1, 8], ['kitchen.tin', 8, 1, 10]]);
  // Small things close to the road, so that no straight is empty.
  const p = b.track.road, LOW = ['kitchen.cubes', 'kitchen.crumbs', 'kitchen.cherry', 'kitchen.crumbs', 'kitchen.lemoncut', 'kitchen.egg']; for (let i = 0; i < p.n; i += 11) for (const s of [-1, 1]) {
    if (b.rnd() > 0.5 * MUCH) continue; const y = p.y[i]! > 19.5 ? TOP : p.y[i]! < 0.6 ? TABLE : 1; if (y === 1) continue; const w = s * (p.half[i]! + (s < 0 ? p.vergeL[i]! : p.vergeR[i]!) + 4 + b.rnd() * 2.5), x = p.x[i]! + p.rx[i]! * w, z = p.z[i]! + p.rz[i]! * w, all = y === TOP ? counter : table; if (!all.ok(x, z, 3, 7) || (y === TOP && (z > FRONT - 4 || z < WALL + 4 || (x > STEP - 4 && z > 40)))) continue; b.put(LOW[Math.floor(b.rnd() * LOW.length)]!, { x, y, z, yaw: b.rnd() * 360, scale: 0.75 + b.rnd() * 0.3 }); all.keep(x, z, 3);
  }
  for (const [n, s] of [[30, 'L'], [70, 'R'], [92, 'L']] as const) face(b, 'common.stand_b', u('fruit', n), s, 6, TABLE + 1.6);
}
function wall(b: Builder) {
  room(b, { x: 110, z: WALL - 3 + 560, w: 1240, d: 1120, h: 520, floor: GROUND, wall: '#e9dcc0', low: '#c9b48e', ground: '#a9825a', ledge: '#d8c7a4' });
  // Tiles behind the counter with a coloured row, grout as thin lines.
  b.box('gloss', '#e7ebe3', { x: 76, y: TOP, z: WALL - 1 }, 440, 62, 2); b.box('gloss', '#6f9fb8', { x: 76, y: TOP + 40, z: WALL - 0.8 }, 440, 8, 2); b.box('wood', '#b98a54', { x: 76, y: TOP + 62, z: WALL }, 440, 2.4, 5);
  if (TRIM) { for (let x = -136; x < 296; x += 12) b.box('paper', '#b9bcb2', { x, y: TOP, z: WALL + 0.1 }, 0.35, 62, 0.3); for (let y = 0; y < 62; y += 10) b.box('paper', '#b9bcb2', { x: 76, y: TOP + y, z: WALL + 0.1 }, 440, 0.35, 0.3); }
  // The window over the sink with curtains, herbs on its sill; two shelves full of jars.
  pane(b, { x: 134, y: TOP + 46, z: WALL + 0.5 }, 150, 150, '#fff6df', '#f4ecdc', 2, 2); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.box('cloth', i % 2 ? '#d98a7a' : '#e6a595', { x: 134 + s * (80 + i * 7), y: TOP + 40, z: WALL + 6 + (i % 2) * 2 }, 8, 160, 4); b.box('wood', '#b98a54', { x: 134, y: TOP + 200, z: WALL + 7 }, 236, 4, 4);
  for (const [m, x] of [['kitchen.herb', 84], ['kitchen.herb', 108], ['kitchen.mug_b', 160], ['kitchen.herb', 184]] as const) b.put(m, { x, y: TOP + 45.6, z: WALL + 9, yaw: x, scale: 0.95 });
  for (const [x0, n] of [[-128, 9], [232, 4]] as const) for (const y of [TOP + 74, TOP + 118]) { b.box('wood', '#a87646', { x: x0 + (n * 18) / 2 - 9, y: y - 2.4, z: WALL + 10 }, n * 18 + 6, 2.4, 20); for (let i = 0; i < n; i++) b.put(['kitchen.jar', 'kitchen.tin_b', 'kitchen.jar_c', 'kitchen.mug', 'kitchen.tin', 'kitchen.jar_b', 'kitchen.teapot', 'kitchen.tin_c', 'kitchen.mug_b'][(i * 4 + (y > 100 ? 3 : 0)) % 9]!, { x: x0 + i * 18, y, z: WALL + 10, yaw: (b.rnd() - 0.5) * 60, scale: 0.9 }); }
  // On the other side of the room: fridge, dresser, a door, four chairs at the table.
  b.box('gloss', '#a3c6c6', { x: 420, y: GROUND, z: 40 }, 130, 330, 130); b.box('metal', '#b9bfc2', { x: 352, y: GROUND + 120, z: 80 }, 4, 90, 5); b.box('gloss', '#86a9aa', { x: 354, y: GROUND + 214, z: 40 }, 3, 2, 126);
  pane(b, { x: -506, y: -40, z: 250, yaw: 90 }, 150, 230, '#fff3d2', '#f4ecdc'); b.box('paint', '#8fae9c', { x: 360, y: GROUND, z: 1080 }, 170, 340, 8); b.box('paint', '#8fae9c', { x: -60, y: GROUND, z: 1070 }, 320, 300, 40); for (let i = 0; i < 4; i++) b.box('cloth', ['#c8553c', '#4f7fa6', '#d9a83a', '#efe8d8'][i]!, { x: -165 + i * 70, y: GROUND + 190, z: 1046 }, 40, 60, 10);
  for (const [x, z, yaw] of [[40, 330, 0], [230, 330, 0], [-196, 200, -90], [432, 200, 90]] as const) { const a = (yaw * Math.PI) / 180, at = (dx: number, dz: number) => ({ x: x + Math.cos(a) * dx + Math.sin(a) * dz, z: z - Math.sin(a) * dx + Math.cos(a) * dz, yaw }); for (const s of [-1, 1]) b.box('wood', '#9a6a3c', { ...at(s * 38, 20), y: GROUND }, 7, 262, 7); for (const y of [20, 40, 58]) b.box('wood', '#b17c48', { ...at(0, 20), y }, 72, 9, 4); b.box('wood', '#b17c48', { ...at(0, 0), y: -92 }, 82, 6, 62); }
}
