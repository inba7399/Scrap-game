/** Clockmaker's Workbench: an open tool chest full of brass, blue steel and oak under one warm lamp, blue daylight in the window behind. */
import { LAPS } from '../../../../shared/kart/tracks/index.ts';
import type { Builder, Theme } from '../view/api.ts';
import { around, bounds, heart, MUCH, pane, room, shelf, Spots, TRIM } from './dress.ts';

const T = LAPS.clock!, u = T.at, FLOOR = -3, BENCH = -16, GROUND = -190;
/** The chest from inside, found from the road when the dress is made. */
let X0 = 0, X1 = 0, Z0 = 0, Z1 = 0, CX = 0, CZ = 0, spots: Spots;
const open: [number, number][] = [[0, -0.7], [0.4, -0.7], [0.4, 0.25], [0, 0.25]];

export const theme: Theme = {
  sets: ['clock'],
  look: {
    sky: ['#33291f', '#55412f', '#866a4a'], fog: { color: '#6e5638', near: 170, far: 820 }, sun: { dir: [0.52, 0.76, 0.32], color: '#ffd9a0', power: 2.7 }, above: '#a3a8b8', below: '#94693a', soft: 1.0, dust: { color: '#ffdf9e', n: 150 },
  },
  road: {
    kind: 'floor', color: '#a87e4e', side: '#6f4a2a', thick: 0.9, joints: 'plank', jointEvery: 8.4, line: '#d2a85a', kerb: { a: '#a8412f', b: '#e2cfa6', kind: 'paint', every: 2.2, where: 'bends' }, verge: { kind: 'felt', color: '#4c5a36' },
    barrier: { profile: [[0, -0.9], [0.42, -0.9], [0.42, 1.25], [0, 1.25]], kind: 'wood', color: '#7a4d2a', post: 'clock.post', step: 7.5, arrows: true },
    fence: { profile: [[0, -0.6], [0.35, -0.6], [0.35, 0.25], [0, 0.25]], kind: 'wood', color: '#7a4d2a', post: 'clock.post', step: 7.5 },
    pillars: { kind: 'metal', color: '#b98a3a', every: 20, r: 0.85, ground: FLOOR, min: 1.4 },
  },
  branch: { 1: { kind: 'metal', color: '#6d7da0', side: '#3f4c69', joints: 'sheet', kerb: undefined, line: '#c89b3c', thick: 0.7 } },
  build(b) {
    const r = bounds(b); X0 = r.x0 - 26; X1 = r.x1 + 24; Z0 = r.z0 - 24; Z1 = r.z1 + 23; CX = (X0 + X1) / 2; CZ = (Z0 + Z1) / 2; spots = new Spots(b);
    chest(b); spring(b); places(b); crowd(b); trays(b); roadside(b); bench(b);
  },
};

function chest(b: Builder) {
  const w = X1 - X0, d = Z1 - Z0, H = 9.5; b.ground('felt', '#4a5533', { x: CX, y: FLOOR, z: CZ }, w, d);
  for (const [x, z, W, D] of [[CX, Z1 + 3, w + 12, 6], [CX, Z0 - 3, w + 12, 6], [X0 - 3, CZ, 6, d], [X1 + 3, CZ, 6, d]] as const) { b.box('wood', '#64401f', { x, y: BENCH, z }, W, FLOOR - BENCH + H - 1, D); b.box('wood', '#875a30', { x, y: FLOOR + H - 1, z }, W + (W > D ? 1 : 0.8), 1, D + (W > D ? 0.8 : 1)); }
  for (const [x, z, yaw] of [[X1 + 6, Z1 + 6, 0], [X1 + 6, Z0 - 6, 90], [X0 - 6, Z0 - 6, 180], [X0 - 6, Z1 + 6, -90]] as const) b.put('clock.corner', { x, y: FLOOR - 4.2, z, yaw });
  for (const x of [CX - 80, CX + 80]) b.put('clock.lock', { x, y: FLOOR - 6, z: Z1 + 6.4 });
  // The lid stands open: chimes, clock face and a train of wheels in three fields, as in a wall clock.
  const L = Z0 - 12, h = 96, a = X0 - 6, c = X1 + 6, F = [a, a + (c - a) * 0.31, a + (c - a) * 0.66, c], mid = (i: number) => (F[i]! + F[i + 1]!) / 2; b.box('wood', '#5d3a20', { x: CX, y: FLOOR + 4, z: L - 7 }, w + 12, h, 4);
  for (const x of F) b.box('wood', '#7d5130', { x, y: FLOOR + 4, z: L - 1 }, 6, h, 10); for (const y of [FLOOR + 4, FLOOR + h - 1]) b.box('wood', '#7d5130', { x: CX, y, z: L - 1 }, w + 12, 6, 10.4);
  b.live('clock.dial', { x: mid(1), y: 50, z: L - 1.4, scale: 1.25 }, (_, t, p) => { p.hour!.rotation.z = -(t / 90 + 5.3); p.min!.rotation.z = -(t / 7.5); });
  b.put('clock.chimes', { x: mid(0), y: 86, z: L - 1, scale: 1.7 }); b.put('clock.bell', { x: mid(0) + 34, y: 66, z: L, scale: 1.5 }); b.put('clock.bell', { x: mid(0) - 34, y: 60, z: L, scale: 1.2 });
  for (const [m, x, y, k, v, z] of [['clock.gear_a', -8, 42, 1.4, 0.10, 0], ['clock.gear_b', 30, 64, 1.3, -0.15, 0.8], ['clock.gear_c', -26, 77, 1.3, -0.24, 1.2]] as const) b.live(m, { x: mid(2) + x, y, z: L - 5 + z, pitch: 90, scale: k }, (n, t) => { n.rotation.set(Math.PI / 2, 0, 0); n.rotateY(t * v * 2); });
  b.put('clock.balance', { x: mid(2) + 30, y: 28, z: L - 4, pitch: 90, scale: 1.6 }); for (const [x, y] of [[-44, 20], [44, 24], [-46, 92], [46, 90]] as const) b.put('clock.gem', { x: mid(2) + x, y, z: L - 4.6, pitch: 90, scale: 1.4 });
  for (const x of [X0 + 24, X1 - 24]) b.box('metal', '#b98a3a', { x, y: FLOOR + 1, z: Z0 - 8 }, 16, 6, 6);
}
/** Two bands of blue steel stand on edge under the climbing road, so that it is the watch spring itself. */
function spring(b: Builder) {
  const s = T.span('coil1', 'coil4'); for (const side of ['L', 'R'] as const) b.sweep({ from: s.from, to: s.to, side, off: 0.1, open: true, profile: [[0.5, -0.4], [0.5, -12]], kind: 'gloss', color: '#3b4c78' });
  b.sweep({ from: s.from, to: s.to, side: 'both', off: 0.1, open: true, profile: [[0.02, 1.0], [0.62, 1.0], [0.62, -0.5]], kind: 'gloss', color: '#4f659c' });
  const [x, z] = heart(T, 'coil3', -31, 26); b.put('clock.arbor', { x, y: FLOOR, z, yaw: 20 }); b.put('clock.ratchet', { x: x + 14.6, y: FLOOR + 0.2, z: z - 2, yaw: 70, scale: 1.1 }); spots.keep(x, z, 34);
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.4; b.put(['clock.ruby', 'clock.heap', 'clock.amber', 'clock.heap_b', 'clock.blue', 'clock.heap'][i]!, { x: x + Math.sin(a) * 17.5, y: FLOOR, z: z + Math.cos(a) * 17.5, yaw: i * 77, scale: i % 2 ? 0.8 : 0.9 }); }
  b.lamp({ x, y: 13, z, color: '#ffc36a', power: 3.2, range: 34 });
}
function places(b: Builder) {
  // A brass gate for everything that swings: a tall one, and a slim one where the road has no rim.
  for (const h of b.track.def.hazards ?? []) if (h.kind === 'swing') { const big = h.model === 'clock.pendulum'; b.put(big ? 'clock.gallows' : 'clock.gallows_b', { x: h.x, y: h.y - (big ? 20 : 13.4), z: h.z, yaw: h.yaw - 90 }); }
  // The shelf stands on closed drawers; the jump goes over an open one.
  const g = b.track.def.road.gaps?.[0], jump = g ? (g.from + g.to) / 2 : -9, s0 = u('shelf', 0), s1 = u('shelf', -1);
  for (let n = 14; n < 150; n += 32) { const k = u('shelf', n), q = b.on(k); if (k > s1 || k < s0 || Math.hypot(q.x - b.on(jump).x, q.z - b.on(jump).z) < 27) continue; b.put('clock.cabinet', { x: q.x, y: FLOOR, z: q.z, yaw: q.yaw + 90, scale: [0.46, (q.y - 1.5 - FLOOR) / 10, 0.30] }); }
  if (g) { const q = b.on(jump); b.put('clock.drawer', { x: q.x, y: FLOOR, z: q.z, yaw: q.yaw + 90, scale: [0.62, 0.9, 1.1] }); b.put('clock.heap', { x: q.x, y: FLOOR + 0.6, z: q.z, scale: 1.4 }); b.put('clock.helix', { x: q.x + 6, y: FLOOR + 1.5, z: q.z + 4, roll: 80 }); b.lamp({ x: q.x, y: 9, z: q.z, color: '#ffb35a', power: 2.6, range: 30 }); }
  // Pocket watch in the bend behind the shelf, loupe and tweezers in the one before.
  { const [x, z] = heart(T, 'drop', -32, 33); b.put('clock.pocketwatch', { x, y: FLOOR, z, yaw: 118, scale: 0.98 }); spots.keep(x, z, 17); b.lamp({ x: x - 10, y: 18, z: z - 6, color: '#ffd08a', power: 2.6, range: 36 }); }
  { const [x, z] = heart(T, 'tweezer', 40, 17); b.put('clock.loupe', { x, y: FLOOR, z: z - 6, scale: 1.3 }); b.put('clock.tweezers', { x: x + 24, y: FLOOR, z: z - 8, yaw: 75 }); b.put('clock.loupe', { x: x - 26, y: FLOOR, z: z - 10, scale: 0.9 }); spots.keep(x, z - 6, 9).keep(x + 24, z - 8, 14).keep(x - 26, z - 10, 7); }
  // Wheels turn inside the gears bend; the hand of a tower clock lies over them.
  { const [x, z] = heart(T, 'gear2', -27, 30); for (const [m, dx, dz, k, v] of [['clock.gear_a', 1.6, 0, 0.98, 0.22], ['clock.gear_b', 30.4, 6, 1, -0.314], ['clock.gear_c', 24.6, -20.5, 1.02, -0.5]] as const) { b.live(m, { x: x + dx, y: FLOOR - 1, z: z + dz, scale: k }, (n, t) => { n.rotation.y = t * v; }); spots.keep(x + dx, z + dz, 13 * k); } }
  // Ruby and amber stones at the jewels.
  for (const [m, n, d, k] of [['clock.ruby', 8, 15, 1.4], ['clock.amber', 13, 21, 1.1], ['clock.blue', 13, -15, 1.4], ['clock.gem', 4, 21, 1.6], ['clock.ruby', 2, -21, 1.6], ['clock.amber', 14, -24, 1.7]] as const) { const q = T.place('jewels', n, d); if (b.free(q[0], q[2], 4)) { b.put(m, { x: q[0], y: FLOOR, z: q[2], yaw: n * 31, scale: k }); spots.keep(q[0], q[2], 4 * k); } }
}
/** Compartments fill the ground along the front, loose works the middle of the chest. */
function trays(b: Builder) {
  const put = (m: string, x: number, z: number, yaw = 0, scale = 1, y = 0.3) => b.put('clock.' + m, { x, y: FLOOR + y, z, yaw, scale });
  const F = [['dial_a', 'heap', 'ruby', 'key'], ['hair', 'dial_b', 'heap_b', 'amber'], ['key', 'gem', 'balance', 'screw_b'], ['heap', 'blue', 'dial_a', 'hair'], ['stack', 'hand', 'heap', 'dial_b'], ['amber', 'heap_b', 'stack_b', 'gem_b'], ['dial_b', 'screw_b', 'heap', 'ruby']], K: Record<string, number> = { balance: 0.62, key: 0.72, heap: 0.85, heap_b: 0.85, dial_a: 0.72, hair: 0.75, stack: 0.8, stack_b: 0.8 }; let k = 0;
  for (let j = 0; j < 3; j++) for (let x = X0 + 30; x < X1 - 20; x += 31.6) {
    const z = Z1 - 50 - j * 22.4; if (!b.free(x, z, 17) || (j === 2 && k % 3 === 0 && k++)) continue; b.put('clock.tray', { x, y: FLOOR, z, scale: [1.02, 0.95, 1.05] }); spots.keep(x, z, 17);
    F[k++ % 7]!.forEach((m, i) => put(m, x + (i % 2 ? 7.4 : -7.4), z + (i < 2 ? -5 : 5), m === 'hand' || m === 'key' ? 90 : i * 40, K[m] ?? 0.95));
  }
  // Along the front rim: a narrow box of compartments.
  for (let i = 0, x = X0 + 14; x < X1 - 12; x += 24, i++) { const z = Z1 - 7; if (!b.free(x, z, 9)) continue; b.put('clock.tray_b', { x, y: FLOOR, z, scale: [1.02, 0.9, 0.95] }); spots.keep(x, z, 11); ['heap', 'gem', 'dial_b', 'amber', 'heap_b', 'ruby', 'dial_b', 'gem_b', 'blue'].slice((i % 3) * 3, (i % 3) * 3 + 3).forEach((m, q) => put(m, x - 7.4 + q * 7.4, z, q * 50, 0.72)); }
  spots.fill({ x0: X0 + 4, x1: X1 - 4, z0: Z0 + 4, z1: Z1 - 4, step: 21, y: FLOOR, chance: 0.9 }, [['clock.movement', 11, 1.2], ['clock.standkey', 5, 1.15, 11], ['clock.stack', 6, 1.5, 12], ['clock.heap', 6, 1.4, 7], ['clock.hourglass', 7, 1.1, 14], ['clock.gear_c', 9, 1.05, 10], ['clock.dial_c', 7, 1.15, 14], ['clock.balance', 9, 1.3, 10], ['clock.bell', 5, 1.15, 9], ['clock.gear_d', 7, 1.3, 8], ['clock.stack_b', 6, 1.4, 12], ['clock.blue', 5, 1.4, 7], ['clock.driver', 13, 1, 15], ['clock.helix', 4, 1.4, 8], ['clock.heap_b', 6, 1.4, 7], ['clock.standkey', 5, 1, 11], ['clock.amber', 5, 1.3, 7], ['clock.hair', 7, 1.2, 8], ['clock.screw', 4, 1.6, 8], ['clock.gear_b', 11, 0.85, 12], ['clock.ruby', 5, 1.4, 7]]);
}
function crowd(b: Builder) {
  // Fans and flags at the start.
  for (const [k, s, m] of [[u('last', -30), 'L', 'common.stand'], [u('start', 14), 'L', 'common.stand_b'], [u('start', 28), 'L', 'common.stand']] as const) { const q = b.beside(k, s, 6.5); b.put(m, { x: q.x, y: q.y - 0.6, z: q.z, yaw: q.yaw - 90 }); b.box('wood', '#7d5130', { x: q.x, y: FLOOR, z: q.z, yaw: q.yaw }, 6, q.y - 0.6 - FLOOR, 11); spots.keep(q.x, q.z, 8); }
  for (const [k, m] of [[u('start', 26), 'common.lights'], [u('last', -20), 'common.bunting']] as const) { const q = b.on(k); b.put(m, { ...q, y: q.y + 11, scale: 1.4 }); for (const d of [-9.8, 9.8]) { const e = b.on(k, d); b.cylinder('metal', '#c09140', { x: e.x, y: FLOOR, z: e.z }, 0.42, 14.4, 8); b.put('clock.gem', { x: e.x, y: FLOOR + 14.2, z: e.z, scale: 0.6 }); } }
}
function roadside(b: Builder) {
  // A brass rail on the wooden rim, and brass edges where there is no rim at all.
  const n = b.track.def.road.pts.length - 0.01; if (TRIM) b.sweep({ from: 0, to: n, side: 'both', only: 'wall', off: 0, profile: [[0.05, 1.5], [0.35, 1.5], [0.2, 1.78]], kind: 'metal', color: '#cda14a' });
  b.sweep({ from: 0, to: n, side: 'both', only: 'open', off: 0, profile: open, kind: 'metal', color: '#c89b3c' }); b.sweep({ from: 0, to: 7, path: 1, side: 'both', only: 'open', off: 0, profile: open, kind: 'metal', color: '#c89b3c' });
  b.sweep({ from: 0, to: n, side: 'both', only: 'verge', off: 0.12, profile: [[-0.1, 1.5], [0.12, 1.5], [0, 1.75]], kind: 'metal', color: '#cda14a' });
  // Small parts lie close to the road, taller ones a little behind.
  const p = b.track.road, LOW = ['clock.heap', 'clock.gem', 'clock.screw_b', 'clock.heap_b', 'clock.gem_b', 'clock.gear_e', 'clock.ruby', 'clock.gear_d'], TALL = ['clock.stack', 'clock.helix', 'clock.screw', 'clock.stack_b', 'clock.standkey', 'clock.bell'];
  for (let i = 0; i < p.n; i += 9) for (const s of [-1, 1]) {
    const put = (d: number, m: string[], r: number, k: number) => { const w = s * (p.half[i]! + (s < 0 ? p.vergeL[i]! : p.vergeR[i]!) + d), x = p.x[i]! + p.rx[i]! * w, z = p.z[i]! + p.rz[i]! * w; if (x < X0 + 3 || x > X1 - 3 || z < Z0 + 4 || z > Z1 - 15 || !spots.ok(x, z, r * 0.7, r)) return; spots.keep(x, z, 2.5); b.put(m[Math.floor(b.rnd() * m.length)]!, { x, y: FLOOR, z, yaw: b.rnd() * 360, scale: k }); };
    if (b.rnd() < 0.42 * MUCH) put(5 + b.rnd() * 2, LOW, 3.5, 0.8 + b.rnd() * 0.4); if (b.rnd() < 0.24 * MUCH) put((p.bend[i]! * -s > 0.01 ? 15 : 7) + b.rnd() * 3, TALL, 5, 1 + b.rnd() * 0.4);
  }
}
function bench(b: Builder) {
  b.box('wood', '#7d5230', { x: CX, y: BENCH - 10, z: CZ + 10 }, X1 - X0 + 270, 10, Z1 - Z0 + 190);
  around(b, BENCH, [
    ['clock.magnifier', 1, 0.86, 92, -112, 1.5], ['clock.clocktower', 1, 0.36, 100, -55, 1.7], ['clock.oilcan', 1, 1.1, 70, 30, 1.6], ['common.books_a', 1, 0.62, 92, 80, 1.3], ['clock.gear_a', 1, 0.7, 66, 0, 1.3], ['clock.dial_a', 1, 1.0, 88, 0, 2.4],
    ['clock.hourglass', 3, 0.78, 72, 0, 2.2], ['clock.oilcan', 3, 0.28, 66, 200, 1.7], ['common.books_b', 3, 0.5, 96, 95, 1.3], ['common.lamp', 3, 0.05, 90, 60, 1.7], ['clock.dial_a', 3, 0.98, 64, 0, 2.6], ['clock.clocktower', 3, 0.3, 104, 60, 1.4],
    ['clock.tweezers', 2, 0.4, 62, 80, 1.6], ['clock.key', 2, 0.65, 58, 110, 2], ['clock.gear_a', 2, 0.88, 76, 0, 1.1], ['clock.dial_a', 2, 0.12, 70, 0, 2],
  ]);
  room(b, { x: CX, z: CZ, w: 1240, d: 1100, h: 540, floor: GROUND, wall: '#94795a', low: '#5b3b24', ground: '#6a4529', ledge: '#7d5130' });
  // Blue daylight on the left behind, shelves in the warm half-dark.
  pane(b, { x: CX - 350, y: BENCH + 10, z: CZ - 544 }, 190, 250, '#a9c4e6', '#c9b999'); pane(b, { x: CX - 614, y: BENCH + 10, z: CZ - 160, yaw: 90 }, 170, 250, '#b9cfea', '#c9b999');
  shelf(b, { x: CX + 320, y: BENCH - 20, z: CZ - 546 }, 280, 220, 4, '#5a3820', ['#9c6a38', '#a8412f', '#c89b3c', '#4f6a6e', '#d8c39a', '#6b4226']); shelf(b, { x: CX + 614, y: BENCH - 20, z: CZ - 60, yaw: -90 }, 320, 200, 4, '#5a3820', ['#9c6a38', '#6d7da0', '#c89b3c', '#7a4d2a', '#d8c39a']);
  for (const [x, y, k] of [[-70, 170, 5], [80, 200, 3.4]] as const) b.put('clock.dial_c', { x: CX + x, y, z: CZ - 540, pitch: 22, scale: k });
}
