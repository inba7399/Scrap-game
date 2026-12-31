/** Cardboard Meadow: a quilt of felt on a big cardboard sheet, a sunny craft table around it and a painted evening sky behind. */
import { LAPS } from '../../../../shared/kart/tracks/index.ts';
import type { Builder, Theme } from '../view/api.ts';
import { around, bounds, face, group, MUCH, roll, ropes, slope, TRIM } from './dress.ts';

const T = LAPS.meadow!, u = T.at, FLOOR = -3, TABLE = -8, STEP = { start: 1.3, wide: 4.4, drop: 2.2 }, GREENS = ['#56703a', '#708644', '#3d5a33', '#83964f'];
const at = (name: string, units: number, d: number): [number, number] => { const q = T.place(name, units, d); return [q[0], q[2]]; };

export const theme: Theme = {
  sets: ['meadow'],
  look: {
    sky: ['#363b56', '#54526c', '#857a84'], fog: { color: '#77707f', near: 170, far: 760 }, sun: { dir: [-0.5, 0.78, -0.35], color: '#ffe6c4', power: 2.5 }, above: '#a3aac4', below: '#8f7c5c', soft: 0.95, dust: { color: '#ffe9c0', n: 60 },
  },
  road: {
    kind: 'card', color: '#bd9870', side: '#a87c4f', thick: 0.9, joints: 'card', jointEvery: 17, line: '#efe5d2', kerb: { a: '#b8352c', b: '#ede0c8', kind: 'paint', every: 2.2, where: 'bends' }, verge: { kind: 'felt', color: '#5f7a3c' },
    barrier: { profile: [[0, -0.9], [0.34, -0.9], [0.34, 1.75], [0, 1.75]], kind: 'card', color: '#b48c62', post: 'common.stake', step: 8.5, arrows: true },
    fence: { profile: [[0, -0.6], [0.3, -0.6], [0.3, 0.22], [0, 0.22]], kind: 'wood', color: '#7b4f2d', post: 'common.post', step: 8 },
  },
  build(b) { ground(b); hills(b); places(b); roadside(b); table(b); },
  hazard(_, node) { roll(node, 1.9); },
};

function ground(b: Builder) {
  const r = bounds(b); b.put('meadow.base', { x: r.x, y: FLOOR, z: r.z, scale: [(r.w + 84) / 100, 1, (r.d + 84) / 100] });
  // The quilt: pieces of felt, sewn on beside and over each other.
  const rugs = ['meadow.rug_a', 'meadow.rug_b', 'meadow.rug_c', 'meadow.rug_a', 'meadow.rug_c', 'meadow.rug_d']; let k = 0;
  for (let x = r.x0 - 14; x <= r.x1 + 16; x += 42) for (let z = r.z0 - 12; z <= r.z1 + 16; z += 40, k++) if (TRIM || k % 2) b.put(rugs[(k * 5) % rugs.length]!, { x: x + (b.rnd() - 0.5) * 14, y: FLOOR + 0.02 + (k % 3) * 0.05, z: z + (b.rnd() - 0.5) * 12, yaw: (b.rnd() - 0.5) * 30 + (k % 2) * 90, scale: 0.95 + b.rnd() * 0.25, tint: (['#ffffff', '#e8f0d8', '#fff2cc', '#dfe9d8'] as const)[k % 4] });
}
/** Height of the ground d units outside the road at sample i: the steps of the slopes, then the board. */
function level(b: Builder, i: number, side: number, d: number) {
  const p = b.track.road, w = side * (p.half[i]! + (side < 0 ? p.vergeL[i]! : p.vergeR[i]!) + d), n = Math.floor((d - 0.2) / STEP.wide), high = p.u[i]! > u('ess1', 8) && p.u[i]! < u('hedge', 40);
  return n < (high ? 4 : 1) ? Math.max(FLOOR, p.y[i]! + p.ry[i]! * w - STEP.start - n * STEP.drop) : FLOOR;
}
function hills(b: Builder) {
  // The road climbs to 9: steps of felt and cardboard carry it.
  const n = b.track.def.road.pts.length; slope(b, { ...STEP, from: 0, to: n - 0.01, steps: 1, tops: ['#56703a'] });
  slope(b, { ...STEP, off: STEP.wide + 0.2, start: STEP.start + STEP.drop, from: u('ess1', 8), to: u('hedge', 40), side: 'R', steps: 3, tops: GREENS.slice(1) }); slope(b, { ...STEP, off: STEP.wide + 0.2, start: STEP.start + STEP.drop, from: u('ess1', 8), to: u('hill', 40), side: 'L', steps: 3, tops: GREENS.slice(1) });
  slope(b, { ...STEP, from: 1.9, to: 4.1, path: 1, side: 'L', steps: 4, wide: 3.4, tops: GREENS });
  b.put('meadow.hill_a', { x: 47, y: FLOOR, z: -8, yaw: 20 }); b.put('meadow.hill_c', { x: 38, y: FLOOR, z: 46, yaw: 140 }); b.put('meadow.hill_b', { x: 46, y: FLOOR, z: -78, yaw: 80 }); { const [x, z] = at('patch2', 14, -58); b.put('meadow.hill_b', { x: x + 8, y: FLOOR, z, yaw: 200 }); }
  b.put('meadow.hill_d', { x: 196, y: FLOOR, z: -92, yaw: 30 }); b.put('meadow.hill_a', { x: 262, y: FLOOR, z: -84, yaw: 70, scale: 0.8 }); b.put('meadow.hill_b', { x: 236, y: FLOOR, z: 130, yaw: 30 });
  // The horizon: high hills all around, just outside the lap.
  const c = ['c', 'b', 'a', 'c', 'a', 'b'], r = bounds(b), W = r.w + 92, D = r.d + 92; let k = 0;
  for (let q = 0; q < 2 * (W + D); q += 47 + b.rnd() * 22) { const [x, z, yaw] = q < W ? [r.x - W / 2 + q, r.z - D / 2, 0] : q < W + D ? [r.x + W / 2, r.z - D / 2 + q - W, 90] : q < 2 * W + D ? [r.x + W / 2 - (q - W - D), r.z + D / 2, 0] : [r.x - W / 2, r.z + D / 2 - (q - 2 * W - D), 90]; b.put(`meadow.mound_${c[k++ % 6]}`, { x, y: FLOOR - 1, z, yaw: yaw + (b.rnd() - 0.5) * 40, scale: 0.85 + b.rnd() * 0.3 }); }
}
function places(b: Builder) {
  // Pond in the first bend.
  { const [x, z] = at('pond', 52, -46); b.put('meadow.pond', { x: x + 2, y: FLOOR + 0.1, z: z - 2, yaw: 25, scale: 1.05 }); group(b, { x, y: FLOOR, z }, [['meadow.boat', 4, 3, 40, 1.4, 0.9], ['meadow.boat', -8, -6, 200, 1, 0.9], ['meadow.reeds', 21, 4, 0, 1.3], ['meadow.reeds', -20, 7, 90, 1.2], ['meadow.reeds', 14, 15, 30, 1.4], ['meadow.reeds', -13, -16, 10, 1.1], ['meadow.toadstool', -24, -3, 0, 1.2], ['meadow.tree_a', 23, -12, 40, 1.05]]); }
  // Windmill on the middle hill, seen from half the lap.
  b.live('meadow.windmill', { x: 47, y: FLOOR + 6.4, z: -8, yaw: -70, scale: 1.25 }, (_, t, p) => { p.sails!.rotation.z = -t * 0.55; });
  b.live('meadow.pinwheel', { x: 100, y: FLOOR, z: 52, yaw: -120, scale: 1.4 }, (_, t, p) => { p.wheel!.rotation.z = t * 1.7; });
  // Open scissors stuck in the ridge: the road goes through under the crossing blades.
  { const q = b.on(u('hill', 40)); b.put('meadow.blades', q); }
  // The inside of the long drift: a tomato full of pins; the short cut runs through hedges.
  { const [x, z] = at('drift', 19.5, -30.5); b.put('meadow.pincushion', { x: x - 2, y: FLOOR, z: z - 1, yaw: 30, scale: 0.86 }); }
  for (const n of [2.4, 3.6]) { const q = b.on(n, -0.3, 1); b.put('meadow.gate', { ...q, y: q.y - 0.6 }); }
  // Only on the left: on the other side of the short cut the main road begins at once.
  b.along(['meadow.bush_a', 'meadow.bush_b', 'meadow.bush_c'], { from: 1.7, to: 4.2, path: 1, side: 'L', off: 2.1, step: 5.4, yaw: 90, jitter: 24, scale: [0.9, 1.15], dy: -0.8 });
  // Folded paper on the outside of the lap.
  { const [x, z] = at('fold', 40, 36); group(b, { x, y: FLOOR, z, yaw: 20 }, [['meadow.crane', 0, 0, 100, 2.6, 0.1], ['meadow.crane_b', 14, 9, 40, 1.8, 0.1], ['meadow.crane', -13, 10, 160, 1.4, 0.1], ['meadow.boat', 10, -9, 60, 1.6, 0]]); }
  // The road goes through a roll of tape.
  { const q = b.on(u('tape', 28)); b.put('meadow.tape', q); group(b, { ...q, y: FLOOR }, [['meadow.hill_c', 24, -2, 40, 0.85], ['meadow.hill_c', -23, 1, 190, 0.8], ['meadow.bush_d', 13.5, -7, 0, 1.2], ['meadow.bush_a', -14.8, -8, 5, 1.2], ['meadow.bush_a', 15, 9, 170, 1.1], ['meadow.bush_e', -13.5, 9, 30, 1.4]]); }
  // Wool in the bend that has its name, needles in it.
  { const [x, z] = at('wool', 34, -30); b.put('meadow.yarn', { x, y: FLOOR, z, yaw: 200, scale: 1.12 }); b.put('meadow.yarn_b', { x: x - 15, y: FLOOR, z: z + 3, yaw: 60, scale: 0.55 }); }
  // Camp: tents, a fire, lanterns.
  { const [x, z] = at('camp', 32, -21); group(b, { x, y: FLOOR, z, yaw: T.yaw('camp', 30) }, [['meadow.tent_a', 0, 9, 120, 1.25], ['meadow.tent_b', 8, -8, 60, 1.3], ['meadow.campfire', -1, -1, 0, 1.15], ['meadow.tent_b', 18, 4, 200, 1.2], ['common.fan_a', -4.4, 1, 100, 1.2], ['common.fan_e', -2.6, -5, 40, 1.2], ['common.fan_f', 2.6, 3.6, 200, 1.2], ['meadow.lantern', -7.4, 6, 0, 1.2], ['meadow.lantern', -7, -8, 0, 1.2]]); b.lamp({ x, y: 3, z, color: '#ff9a3c', power: 5, range: 34 }); }
  // Blankets and a picnic in the last bend.
  { const [x, z] = at('home', 34, -26); group(b, { x, y: FLOOR + 0.1, z, yaw: 40 }, [['meadow.blanket', 0, 0], ['common.fan_b', 4, 3, 200, 1.3, 0.3], ['common.fan_c', -5, 2, 150, 1.3, 0.3], ['common.fan_d', -2, -5, 20, 1.3, 0.3], ['common.button', 3, -3, 0, 1.2, 0.3], ['common.thread', 9, 6, 0, 1]]); }
  b.put('meadow.blanket', { x: -26, y: FLOOR + 0.1, z: -62, yaw: 80, scale: 1.05 });
}
function roadside(b: Builder) {
  ropes(b, u('start', 60), u('last', 1));
  // Yarn along the cardboard walls, and the dark flutes of their upper edge.
  if (TRIM) b.sweep({ from: 0, to: b.track.def.road.pts.length - 0.01, side: 'both', only: 'wall', off: 0, open: true, profile: [[0.01, 1.02], [-0.036, 1.09], [0.01, 1.16]], kind: 'rope', color: '#cdb389' }); if (TRIM) b.sweep({ from: 0, to: b.track.def.road.pts.length - 0.01, side: 'both', only: 'wall', off: 0, open: true, profile: [[0.26, 1.77], [0.08, 1.77], [0.08, 1.6]], kind: 'card', color: '#6e4d2f' });
  // Crowd and flags along the start.
  for (const [n, s, m] of [[u('last', -22), 'R', 'common.stand'], [u('last', -8), 'R', 'common.stand_b'], [u('start', 16), 'L', 'common.stand'], [u('start', 30), 'L', 'common.stand_b'], [u('start', 26), 'R', 'common.stand_b'], [u('ess1', 24), 'L', 'common.stand'], [u('tape', 6), 'R', 'common.stand_b'], [u('hedge', 30), 'L', 'common.stand']] as const) {
    if (!TRIM && n > 8 && n < 70) continue; const p = b.track.road, i = p.wrap(Math.round(p.sOf(n) / p.step)); face(b, m, n, s, 5, level(b, i, s === 'L' ? -1 : 1, 3)); }
  for (const [n, m] of [[u('start', 9), 'common.lights'], [u('last', -14), 'common.bunting']] as const) { const q = b.on(n); b.put(m, { ...q, y: q.y + 10.5, scale: 1.45 }); for (const d of [-10, 10]) { const p = b.on(n, d); b.put('common.pencil', { ...p, y: FLOOR + 8, pitch: -90, yaw: d * 5, scale: 1 }); } }
  // Trees, firs and bushes close to the road; the small ones nearest.
  const TREES = ['meadow.tree_a', 'meadow.fir_a', 'meadow.tree_c', 'meadow.fir_c', 'meadow.tree_a'], BIG = ['meadow.tree_b', 'meadow.fir_b', 'meadow.tree_a', 'meadow.fir_b'], LOW = ['meadow.bush_a', 'meadow.bush_b', 'meadow.bush_d', 'meadow.bush_e', 'meadow.bush_c', 'meadow.bush_e'], TINY = ['meadow.tufts', 'meadow.flowers_a', 'meadow.tufts', 'meadow.toadstool', 'meadow.tufts', 'meadow.flowers_b', 'meadow.toadstool_b'];
  const p = b.track.road;
  for (let i = 0; i < p.n; i += 8) for (const s of [-1, 1]) {
    const half = p.half[i]! + (s < 0 ? p.vergeL[i]! : p.vergeR[i]!);
    const put = (d: number, m: string[], clear: number, k: number) => {
      const w = s * (half + d), x = p.x[i]! + p.rx[i]! * w, z = p.z[i]! + p.rz[i]! * w; if (!b.free(x, z, clear)) return;
      // Bushes are wide: those too close are left out after the draw, so that the row of random numbers stays the same.
      const name = m[Math.floor(b.rnd() * m.length)]!, yaw = b.rnd() * 360; if (m !== LOW || b.free(x, z, 3.6)) b.put(name, { x, y: level(b, i, s, d), z, yaw, scale: k });
    };
    if (b.rnd() < 0.62 * MUCH) put(2.6 + b.rnd() * 1.6, TINY, 1.9, 0.8 + b.rnd() * 0.5); if (b.rnd() < 0.38 * MUCH) put(3 + b.rnd() * 2, LOW, 1.6, 0.8 + b.rnd() * 0.35); // Outside of a bend one must see where the road goes on.
    const far = p.bend[i]! * -s > 0.01 ? 10 : 0; if (b.rnd() < 0.36 * MUCH) put(6 + far + b.rnd() * 3, TREES, 3.2, 0.95 + b.rnd() * 0.4); if (b.rnd() < 0.22 * MUCH) put(12 + far + b.rnd() * 7, BIG, 5, 1.05 + b.rnd() * 0.5);
  }
  // Paper clouds on threads.
  const r = bounds(b); for (const [x, y, z, k, m] of [[-0.24, 46, 1.02, 2.6, 'a'], [0.12, 52, 1.16, 3, 'b'], [0.5, 44, 0.74, 2, 'a'], [0.28, 50, 0.4, 2.4, 'b'], [0.76, 48, 1.04, 2.6, 'a'], [1.16, 50, 0.74, 3, 'b'], [1, 46, 0.24, 2.6, 'a'], [0.56, 52, 0.03, 2.4, 'b'], [0.08, 48, -0.1, 2.8, 'a'], [-0.28, 54, 0.34, 3, 'b'], [-0.2, 44, 0.68, 2, 'a']] as const) b.put(`common.cloud_${m}`, { x: r.x0 + r.w * x, y, z: r.z0 + r.d * z, yaw: x * 900, scale: k });
}
function table(b: Builder) {
  const r = bounds(b); b.ground('floor', '#9a6b40', { x: r.x, y: TABLE, z: r.z }, 1500, 1500);
  around(b, TABLE, [
    ['meadow.machine', 3, 0.72, 92, 70, 1.5], ['meadow.jar', 3, 0.42, 74, 0, 1.4], ['meadow.glue', 3, 0.94, 66, 60, 1.5], ['common.books_a', 3, 0.14, 98, 80, 1.6], ['common.spool', 3, 0.53, 62, 0, 1.6], ['common.spool_b', 3, 0.58, 68, 0, 1.6], ['common.lamp', 3, -0.1, 84, 60, 1.7],
    ['meadow.scissors', 2, 0.25, 72, 100, 1.5], ['meadow.ruler', 2, 0.62, 72, 80, 1.6], ['common.books_b', 2, 0.95, 84, 170, 1.7], ['common.cup', 2, -0.1, 82, 30, 1.7], ['meadow.yarn_b', 2, 0.44, 96, 0, 2], ['common.spool', 2, 0.05, 74, 0, 1.8],
    ['common.books_c', 1, 0.75, 98, 100, 1.8], ['meadow.jar', 1, 0.48, 80, 0, 1.6], ['common.lamp', 1, 0.98, 100, -120, 1.8], ['common.pencil', 1, 0.24, 72, 10, 1.6], ['common.pencil_b', 1, 0.14, 80, 60, 1.6], ['meadow.glue', 1, -0.02, 88, -60, 1.7],
    ['common.cup', 0, 0.8, 80, 0, 1.8], ['common.books_b', 0, 0.45, 94, 5, 1.7], ['meadow.scissors', 0, 0.1, 74, 70, 1.6], ['common.spool_b', 0, 0.26, 74, 0, 1.8], ['common.spool', 0, 0.31, 82, 0, 1.8], ['meadow.yarn', 0, 1.1, 82, 40, 1.6], ['common.card_a', 3, 0.02, 60, 40, 1.4], ['common.card_c', 3, 0.8, 58, 70, 1.4],
  ]);
}
