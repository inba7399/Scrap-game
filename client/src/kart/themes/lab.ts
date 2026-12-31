/** Tinkerer's Lab: a workbench with a rocket, a big coil, a crane and far too many pipes. Cool daylight from the window, warm lamps on the bench. */
import { LAPS } from '../../../../shared/kart/tracks/index.ts';
import type { Builder, Theme } from '../view/api.ts';
import { group, MUCH, pane, roll, room, shelf, TRIM } from './dress.ts';

const T = LAPS.lab!, u = T.at, FLOOR = -3, GROUND = -190;
/** The bench: board with tools behind +z, shelf at -x, window far behind -z. */
const X0 = -268, X1 = 152, Z0 = -124, Z1 = 236, CX = (X0 + X1) / 2, CZ = (Z0 + Z1) / 2;
const trim: [number, number][] = [[0, -0.5], [0.4, -0.5], [0.4, 0.22], [0, 0.22]], round = (x: number, y: number, r: number): [number, number][] => [0, 1, 2, 3, 4].map((i) => [x + Math.sin(i * 1.2566) * r, y + Math.cos(i * 1.2566) * r]);

export const theme: Theme = {
  sets: ['lab'],
  look: {
    sky: ['#1f2a33', '#364650', '#59655f'], fog: { color: '#46525a', near: 170, far: 820 }, sun: { dir: [0.42, 0.74, -0.5], color: '#dfeaf6', power: 2.3 }, above: '#9db4c9', below: '#8a6a48', soft: 0.9, dust: { color: '#ffe2ae', n: 110 },
  },
  road: {
    kind: 'floor', color: '#b98450', side: '#7c5531', thick: 0.8, joints: 'plank', jointEvery: 6.4, line: '#efe3c8',
    // Two copper rails and a dark board, level with the road, where the marbles roll across.
    paint: ([[37.9, 38.3, 'metal', '#b8683c'], [38.3, 41.7, 'floor', '#8a5f3a'], [41.7, 42.1, 'metal', '#b8683c']] as const).map(([a, e, kind, c]) => ({ from: u('gears', a), to: u('gears', e), kind, colors: [c, c] as [string, string] })),
    kerb: { a: '#b8352c', b: '#ece0c8', kind: 'paint', every: 2.4, where: 'bends' }, verge: { kind: 'cork', color: '#c9a469' },
    barrier: { profile: [[0, -0.8], [0.4, -0.8], [0.4, 0.95], [0, 0.95]], kind: 'wood', color: '#8a5f38', post: 'lab.post', step: 8, arrows: true },
    fence: { profile: [[0, -0.6], [0.35, -0.6], [0.35, 0.22], [0, 0.22]], kind: 'wood', color: '#8a5f38', post: 'lab.post', step: 8 },
    pillars: { kind: 'metal', color: '#b0643a', every: 18, r: 0.85, ground: FLOOR, min: 1.4 },
  },
  // A folding rule of box wood lies over the corner of the vice.
  branch: { 1: { kind: 'floor', color: '#dcb871', side: '#b98a4a', joints: 'sheet', kerb: undefined, line: undefined, thick: 0.5 } },
  build(b) { bench(b); road(b); places(b); middle(b); roadside(b); around(b); },
  hazard(m, node) { if (m === 'lab.marble') roll(node, 1.5); },
};

function bench(b: Builder) {
  // Thick boards, each a little different.
  const n = 9, w = (Z1 - Z0) / n; for (let i = 0; i < n; i++) b.box('wood', (['#80603f', '#76563a', '#886645', '#7a5a3b'] as const)[i % 4]!, { x: CX, y: FLOOR - 8, z: Z0 + (i + 0.5) * w }, X1 - X0, 8, w - 0.5);
  b.box('wood', '#4f3622', { x: CX, y: FLOOR - 8.4, z: CZ }, X1 - X0 - 2, 8, Z1 - Z0 - 2); b.box('wood', '#5d4129', { x: CX, y: FLOOR - 26, z: Z0 + 5 }, X1 - X0 - 12, 18, 6); b.box('wood', '#5d4129', { x: X1 - 5, y: FLOOR - 26, z: CZ }, 6, 18, Z1 - Z0 - 12);
  for (const x of [X0 + 14, X1 - 14]) b.box('wood', '#5d4129', { x, y: GROUND, z: Z0 + 14 }, 20, FLOOR - 8 - GROUND, 20);
}
function road(b: Builder) {
  const n = b.track.def.road.pts.length - 0.01; if (TRIM) b.sweep({ from: 0, to: n, side: 'both', only: 'wall', off: 0, profile: round(0.2, 1.42, 0.2), kind: 'aged', color: '#b8683c' });
  for (const [path, to] of [[0, n], [1, b.track.paths[1]!.def.pts.length - 1.01]] as const) b.sweep({ from: 0, to, path, side: 'both', only: 'open', off: 0, profile: trim, kind: 'metal', color: path ? '#c89b3c' : '#b8693d' });
  b.sweep({ from: 0, to: n, side: 'both', only: 'verge', off: 0.12, profile: round(0, 1.5, 0.2), kind: 'aged', color: '#b8683c' });
  // Pipes run along the climb and carry the current for the bulbs.
  if (TRIM) b.sweep({ from: u('pipes', 70), to: u('crane', 90), side: 'both', off: 0.8, profile: round(0.4, -0.7, 0.42), kind: 'metal', color: '#b0643a' });
  // The scale of the ruler.
  { const p = b.track.paths[1]!, r = b.track.road, own = (x: number, z: number) => { for (let j = Math.floor(r.sOf(u('planks', 60)) / r.step); j < r.sOf(u('cans', 40)) / r.step; j++) if (Math.hypot(r.x[j]! - x, r.z[j]! - z) < r.half[j]! + 3.4) return false; return true; }; let k = 0;
    for (let s = 4; s < p.length - 4; s += 5) { const i = p.wrap(Math.round(s / p.step)), q = b.on(p.u[i]!, 0, 1); if (!own(q.x, q.z)) continue; k++; b.put('lab.ruler', { ...q, y: q.y + 0.03, scale: [(p.half[i]! - 0.3) / 2.85, 1, 1] }); const e = b.on(p.u[i]!, k % 2 ? 1.1 : -1.1, 1); b.put(`lab.no_${(k % 5) + 1}`, { ...e, y: q.y + 0.03 }); } }
  // Through the big pipe; under the bulbs.
  b.put('lab.tunnel', b.on(u('pipes', 45))); for (let s = 6; s < 90; s += 16.4) { const q = b.on(u('bulbs', s)); b.put('lab.bulbgate', { ...q, scale: [1, 1.3, 1] }); if (s < 80) b.lamp({ x: q.x, y: q.y + 9, z: q.z, color: '#ffc77c', power: 1.4, range: 24 }); }
  // From tin to tin: the holes are between the rows.
  [6, 19, 32, 51.5, 62.5, 73.5, 94, 105].forEach((s, i) => { const q = b.on(u('cans', s)); b.put(`lab.can_${'abc'[i % 3]}`, { x: q.x, y: FLOOR, z: q.z, yaw: 180 + ((i * 47) % 60) - 30, scale: [0.86, (q.y - 0.7 - FLOOR) / 10, 0.86] }); });
  // The houses of the marbles; the rails between them are painted into the road. A dark curtain hides the barrier behind each door.
  { const k = u('gears', 40), i = b.track.road.wrap(Math.round(b.track.road.sOf(k) / b.track.road.step)), h = b.track.road.half[i]! - 0.25; for (const s of [-1, 1]) { const q = b.on(k, s * h); b.put('lab.hutch', { ...q, yaw: q.yaw + s * 90 }); const c = b.on(k, s * (h + 0.17)); b.box('cloth', '#0d0b0a', { x: c.x, y: c.y - 0.1, z: c.z, yaw: c.yaw + 90 }, 4, 3.6, 0.06); } }
}
function places(b: Builder) {
  b.put('lab.boiler', { x: -151, y: FLOOR, z: 86, yaw: 200 }); b.lamp({ x: -154, y: 7, z: 76, color: '#ff8a3a', power: 1.6, range: 24 });
  b.put('lab.crane', { x: -154.3, y: FLOOR, z: -2.2, yaw: 30.9 });
  b.put('lab.vice', { x: -88, y: FLOOR, z: 145, yaw: 8, scale: 1.05 });
  b.put('common.lamp', { x: 17, y: FLOOR, z: 128, yaw: 40, scale: 1.12 }); b.lamp({ x: 28, y: 34, z: 142, color: '#ffce86', power: 1.7, range: 62 });
  b.live('lab.motor', { x: 28, y: FLOOR, z: -43, yaw: 90 }, (_, t, p) => { p.rotor!.rotation.z = t * 9; });
  // The big coil works by fits and starts.
  b.live('lab.tesla', { x: -36, y: FLOOR, z: 58, yaw: 60 }, (_, t, p) => { const k = Math.floor(t * 13), on = (k * 7919) % 11 < 6 && Math.sin(t * 0.9) > -0.3; p.spark!.visible = on; p.spark!.rotation.y = k * 2.4; p.spark!.scale.setScalar(0.8 + ((k * 31) % 7) * 0.07); }); b.lamp({ x: -36, y: 32, z: 58, color: '#9cc8ff', power: 1.3, range: 46 });
  b.put('lab.rocket', { x: -72, y: FLOOR, z: 14, yaw: 30, scale: 1.15 }); b.lamp({ x: -62, y: 4, z: 26, color: '#ffb35a', power: 1.8, range: 24 });
  b.put('lab.bigmagnet', { x: -24, y: FLOOR, z: 6, yaw: 25, scale: 0.95 });
}
/** What lies in the middle of the bench, seen from the road above. */
function middle(b: Builder) {
  const put = (m: string, x: number, z: number, yaw = 0, scale = 1, y = 0) => b.put(m.includes('.') ? m : 'lab.' + m, { x, y: FLOOR + y, z, yaw, scale });
  // Plans under the rocket and beside the start.
  put('plan_b', -86, 44, 30, 1.15); put('plan_a', 27, 40, 90, 0.95); put('plan_a', -58, 92, 10, 1); put('plan_b', -44, -32, -20, 1); put('plan_a', -160, 44, 80, 0.8);
  let n = 0; // phones leave out every third
  for (const [m, x, z, yaw, k] of [
    // between start and alley
    ['battery', 28, 102, 78, 1], ['spool_a', 21, 86, 40, 1], ['spool_b', 34, 82, 160, 0.9], ['wire_a', 27, 66, 20, 0.9], ['switch', 29, 14, 160, 1], ['valves', 22, -4, 30, 1.05], ['wire_b', 34, 2, 100, 0.8], ['driver', 20, 30, 20, 0.9], ['bits_a', 34, 28, 0, 1], ['jar_a', 37, 58, 200, 0.9], ['bits_a', 24, 118, 0, 1.1],
    // around rocket, coil and magnet
    ['hammer', -48, 28, 130, 1.1], ['wrench', -92, 22, 200, 1.1], ['toolbox', -76, -42, 12, 1], ['scope', -96, 80, 222, 1.15], ['flask_a', -24, 86, 160, 1.15], ['flask_b', -34, 92, 200, 1], ['tubes', -20, 98, 150, 1.1], ['pot', -66, 62, 0, 1.05], ['battery', -94, -8, 110, 1], ['wheel', -46, -6, 0, 1.2], ['wheel_b', -38, 8, 0, 1], ['wire_a', -56, 44, 80, 1.2],
    ['wire_b', -48, 70, 220, 1.2], ['jar_b', -100, 40, 90, 1.2], ['jar_a', -102, 52, 60, 1.1], ['spool_b', -56, 78, 30, 1.2], ['bits_a', -64, -8, 0, 1.4], ['bits_a', -84, 60, 0, 1.4], ['gclamp', -22, -34, 70, 1], ['pliers', -58, -20, 40, 1.1], ['common.books_c', -98, -40, 100, 0.8], ['key', -16, 34, 80, 1.3], ['nut', -20, 26, 0, 1.2], ['bolt', -28, 20, 130, 1.1],
    // under the crane
    ['elbow', -154, 52, 15, 1.2], ['gauge', -143, 60, 140, 1.4], ['valves', -164, 28, 0, 1.3], ['jar_a', -142, 24, 0, 1.2], ['jar_b', -140, 36, 30, 1.2], ['spool_a', -168, 56, 20, 1.3], ['bits_a', -152, 32, 0, 1.4], ['wire_b', -146, 74, 40, 0.8], ['saw', -146, 14, 100, 0.8],
    // in the bends
    ['flask_b', -27, 97, 30, 1.1], ['blocks', -72, 146, 20, 1.1], ['jar_b', -58, 148, 200, 1.2], ['pot', -46, 152, 0, 1.2], ['wrench', -30, 142, 70, 1.1], ['spool_a', 2, 150, 0, 1.2], ['tubes', 32, 146, 200, 1.1], ['gauge', 36, 122, 200, 1.3], ['valves', 6, 116, 60, 1.2],
  ] as const) if (TRIM || n++ % 3 !== 2) put(m, x, z, yaw, k);
}
function roadside(b: Builder) {
  // Low things close to the road, taller ones behind them, only where the road is not high above the bench.
  const p = b.track.road, LOW = ['lab.bits_a', 'lab.nut', 'lab.spool_a', 'lab.wheel_b', 'common.button', 'lab.spool_b'], TALL = ['lab.jar_a', 'lab.jar_b', 'lab.valves', 'lab.gauge', 'lab.flask_a', 'lab.key', 'lab.pot', 'lab.elbow', 'lab.blocks', 'lab.flask_b'];
  for (let i = 0; i < p.n; i += 8) for (const s of [-1, 1]) {
    const put = (d: number, m: string[], r: number, k: number) => { const w = s * (p.half[i]! + (s < 0 ? p.vergeL[i]! : p.vergeR[i]!) + d), x = p.x[i]! + p.rx[i]! * w, z = p.z[i]! + p.rz[i]! * w; if (x < X0 + 14 || x > X1 - 8 || z < Z0 + 8 || z > Z1 - 14 || !b.free(x, z, r)) return; b.put(m[Math.floor(b.rnd() * m.length)]!, { x, y: FLOOR, z, yaw: Math.atan2(p.tx[i]!, p.tz[i]!) * 57.3 + (s < 0 ? -90 : 90) + (b.rnd() - 0.5) * 70, scale: k }); };
    const high = p.y[i]! > 4, inner = p.bend[i]! * s > 0.01; if (!high && b.rnd() < 0.42 * MUCH) put(5.5 + b.rnd() * 2, LOW, 4.8, 0.8 + b.rnd() * 0.4); if (b.rnd() < (high ? 0.17 : 0.27) * MUCH && !inner) put((p.bend[i]! * -s > 0.01 ? 13 : 7) + b.rnd() * 4, TALL, 5, high ? 1.3 + b.rnd() * 0.5 : 1 + b.rnd() * 0.35);
  }
  // Red and white boards on the outside of the bends, copper and gauges on the high road.
  for (const [n, s] of [[u('valve', 26), 'L'], [u('elbow', 26), 'L'], [u('ess2', 24), 'R'], [u('home', 30), 'R'], [u('home', 58), 'R'], [u('lamp', 28), 'R']] as const) { const q = b.beside(n, s, 5); if (q.y < 4) b.put('lab.barrier', { x: q.x, y: FLOOR, z: q.z, yaw: q.yaw + (s === 'L' ? -90 : 90), scale: 1.5 }); }
  // Fans and flags at the start.
  for (const [k, s, m] of [[u('last', -30), 'L', 'common.stand'], ...(TRIM ? [[u('start', 16), 'L', 'common.stand_b'], [u('start', 60), 'L', 'common.stand']] as const : [])] as const) { const q = b.beside(k, s, 6); b.put(m, { x: q.x, y: FLOOR, z: q.z, yaw: q.yaw + (s === 'L' ? -90 : 90) }); }
  for (const [k, m] of [[u('start', 28), 'common.lights'], [u('last', -22), 'common.bunting']] as const) { const q = b.on(k); b.put(m, { ...q, y: q.y + 11, scale: 1.4 }); for (const d of [-9.8, 9.8]) { const e = b.on(k, d); b.cylinder('metal', '#b8693d', { x: e.x, y: FLOOR, z: e.z }, 0.5, 14.6, 8); b.cylinder('metal', '#c89b3c', { x: e.x, y: FLOOR + 14.4, z: e.z }, 0.8, 0.8, 8); } }
  // Lamps hang from the dark.
  for (const [x, y, z, k] of [[-62, 40, 66, 1.5], [28, 34, 60, 1.2], [-92, 46, -20, 1.6], [-205, 34, 40, 1.4], [-20, 44, 196, 1.6], [-150, 44, 150, 1.5], [84, 36, 40, 1.4]] as const) { b.put('lab.pendant', { x, y, z, scale: k }); b.lamp({ x, y: y - 2, z, color: '#ffc983', power: 1.1, range: 46 }); }
}
function around(b: Builder) {
  // The board with the tools; paint shows where each belongs.
  const W = X1 - X0 + 30, Z = Z1 + 2, wall = (m: string, x: number, y: number, k = 1.5, turn = 0) => b.put('lab.' + m, { x, y, z: Z - 0.4, pitch: -90, yaw: 0, roll: turn, scale: k });
  b.box('card', '#a47d52', { x: CX, y: FLOOR - 2, z: Z + 2 }, W, 118, 4); for (const y of [FLOOR + 112, FLOOR + 1]) b.box('wood', '#5d4129', { x: CX, y, z: Z + 1 }, W + 6, 6, 8); for (const x of [CX - W / 2, CX - W / 6, CX + W / 6, CX + W / 2]) b.box('wood', '#5d4129', { x, y: FLOOR, z: Z + 1 }, 6, 116, 8);
  for (const [m, x, y, k] of [['hammer', 92, 78, 1.5], ['wrench', 66, 80, 1.6], ['pliers', 40, 84, 1.6], ['driver', 20, 82, 1.7], ['driver_b', 4, 82, 1.7], ['wrench', -24, 80, 1.3], ['pliers', -48, 84, 1.7], ['hammer', -96, 78, 1.6], ['driver_b', -118, 82, 1.7], ['driver', -132, 82, 1.5], ['wrench', -158, 80, 1.8], ['pliers', -186, 84, 1.7], ['hammer', -214, 78, 1.5]] as const) wall(m, x, y, k);
  wall('saw', -70, 44, 1.5); wall('saw', 62, 40, 1.5); b.put('lab.wheel', { x: -140, y: 44, z: Z - 1, pitch: -90, scale: 1.7 }); b.put('lab.wheel_b', { x: -166, y: 36, z: Z - 1, pitch: -90, scale: 1.7 }); b.put('lab.plan_b', { x: 6, y: 42, z: Z - 0.5, pitch: -90, scale: 1.1 }); b.put('lab.plan_a', { x: -204, y: 46, z: Z - 0.5, pitch: -90, scale: 1.1 });
  // In front of it and at the edges of the bench.
  group(b, { x: 0, y: FLOOR, z: 0 }, [
    ['lab.can_a', 58, 218, 200, 1.6], ['lab.can_c', 82, 214, 150, 1.6], ['lab.can_b', 70, 216, 180, 1.35, 16], ['lab.jar_a', 34, 220, 190, 2], ['lab.jar_b', 14, 222, 170, 2], ['lab.pot', -10, 216, 0, 1.9], ['lab.scope', -46, 214, 175, 1.7], ['lab.gclamp', -76, 216, 200, 1.5], ['lab.jar_b', -96, 220, 190, 2.1], ['lab.jar_a', -116, 218, 160, 2.1], ['lab.spool_b', -134, 214, 30, 2.2], ['lab.spool_a', -154, 216, 60, 2.4], ['lab.battery', -186, 214, 8, 1.7], ['lab.can_b', -224, 212, 150, 1.8], ['lab.can_a', -248, 200, 130, 1.8], ['common.lamp', -206, 196, 130, 1.2],
    ['lab.toolbox', 114, 120, 95, 1.3], ['lab.jar_a', 98, 84, 260, 1.8], ['lab.can_c', 102, 60, 250, 1.6], ['lab.scope', 102, 20, 270, 1.5], ['lab.gclamp', 96, -10, 280, 1.3], ['lab.pot', 88, -34, 0, 1.6], ['common.books_a', 96, -76, 100, 1], ['lab.flask_a', 78, 104, 250, 1.8], ['lab.flask_b', 90, 170, 230, 2],
    ['lab.battery', 40, -98, 10, 1.4], ['lab.spool_a', 4, -102, 0, 1.8], ['lab.jar_b', -18, -98, 20, 1.6], ['lab.key', -40, -96, 10, 1.8], ['lab.scope', -84, -100, 20, 1.4], ['common.books_b', -136, -92, 12, 1], ['lab.elbow', -186, -84, 30, 1.6], ['lab.can_a', -216, -70, 60, 1.7], ['lab.wheel', -112, -76, 0, 1.2],
  ]);
  // The shelf behind the bulbs, full of jars and tins.
  const q = X0 - 4; for (const y of [FLOOR, FLOOR + 40, FLOOR + 78]) b.box('wood', '#5d4129', { x: q, y: y - 2, z: 60 }, 34, 3, 300); for (const z of [-90, 60, 210]) b.box('wood', '#543923', { x: q - 4, y: FLOOR - 6, z }, 30, 120, 5); b.box('wood', '#3f2c1c', { x: q - 18, y: FLOOR - 6, z: 60 }, 3, 122, 306);
  const M = ['lab.can_a', 'lab.jar_a', 'lab.can_b', 'lab.jar_b', 'lab.spool_b', 'lab.can_c', 'lab.jar_a', 'lab.pot', 'lab.spool_a', 'lab.jar_b', 'lab.can_b']; let k = 0; for (const [y, z0, d] of [[FLOOR + 1, -78, 23], [FLOOR + 41, -74, 21], [FLOOR + 79, -80, 26]] as const) for (let z = z0; z < 204; z += TRIM ? d : d * 1.6) if (Math.abs(z - 60) > 9) b.put(M[k++ % M.length]!, { x: q + 2, y, z, yaw: 90 + (b.rnd() - 0.5) * 50, scale: 1.7 + b.rnd() * 0.5 });
  room(b, { x: CX, z: CZ - 60, w: 1100, d: 1000, h: 520, floor: GROUND, wall: '#5c6a70', low: '#3f3a34', ground: '#5a4a3c', ledge: '#6b5138' });
  pane(b, { x: CX - 120, y: FLOOR + 6, z: CZ - 554 }, 220, 250, '#c4dcf2', '#d5cbb8', 3, 3); pane(b, { x: CX + 180, y: FLOOR + 6, z: CZ - 554 }, 220, 250, '#c4dcf2', '#d5cbb8', 3, 3);
  shelf(b, { x: CX + 546, y: GROUND + 60, z: CZ - 40, yaw: -90 }, 340, 330, 5, '#4d3524', ['#8c5a2e', '#a8412f', '#41627c', '#4c7566', '#d8c39a', '#5a3820', '#9aa0a4']);
}
