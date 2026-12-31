/** The Attic: trunks, suitcases, giant books and old toys on dusty floorboards, in golden afternoon light through a round window. */
import { LAPS } from '../../../../shared/kart/tracks/index.ts';
import type { Track } from '../../../../shared/kart/track.ts';
import type { Builder, Color, Paint, Theme } from '../view/api.ts';
import type { Kind } from '../view/kinds.ts';
import { face, group, heart, MUCH, ropes, Spots, TRIM } from './dress.ts';

const T = LAPS.attic!, u = T.at, FLOOR = -3, SLAB = 0.95;
let spots: Spots;
const flat = (w: number, up = 0.03): [number, number][] => [[-w, up], [w, up]];

export const theme: Theme = {
  sets: ['attic'],
  look: {
    sky: ['#4a3322', '#6e4d30', '#a87c48'], fog: { color: '#ab7f4a', near: TRIM ? 90 : 60, far: TRIM ? 680 : 320 }, sun: { dir: [0.7, 0.6, 0.39], color: '#ffc87c', power: 3.0 }, above: '#b3a698', below: '#a5743f', soft: 1.2, dust: { color: '#ffdf9e', n: 220 },
  },
  road: {
    kind: 'floor', color: '#a98a63', side: '#5d4029', thick: 0.9, joints: 'plank', jointEvery: 7, line: '#e2d3ae', kerb: { a: '#a2443a', b: '#e6d8b8', kind: 'cloth', every: 2.2, where: 'bends' }, verge: { kind: 'felt', color: '#8a7c66' },
    barrier: { profile: TRIM ? [[0, -0.9], [0.34, -0.9], [0.38, 1.1], [0.3, 1.25], [0.08, 1.25], [0, 1.1]] : [[0, -0.9], [0.36, -0.9], [0.36, 1.25], [0, 1.25]], kind: 'leather', color: '#8a4f2b', post: 'attic.buckle', step: 15, arrows: true },
    fence: { profile: [[0, -0.6], [0.35, -0.6], [0.35, 0.25], [0, 0.25]], kind: 'wood', color: '#8a5f38', post: 'attic.bobbin', step: 5 },
    pillars: { kind: 'wood', color: '#7a5230', every: 20, r: 0.95, ground: FLOOR, min: 1.4 }, paint: carpets,
  },
  branch: { 1: { kind: 'cloth', color: '#8f4a3e', side: '#5a2f28', joints: 'sheet', line: '#d9b45a', kerb: undefined } },
  build(b) { spots = new Spots(b); house(b); under(b); places(b); crowd(b); clutter(b); roadside(b); },
  hazard(model, node, tick) { if (model !== 'attic.lamp') node.position.y += Math.abs(Math.sin(tick * 0.35)) * 0.05; },
};

/** Floorboards, roof, the wall with the round window. Roof and window wall are 'live', so that they keep no sun away. */
function house(b: Builder) {
  const X0 = -128, X1 = 372, Z0 = -290, Z1 = 310, x = (X0 + X1) / 2, z = (Z0 + Z1) / 2; b.ground('floor', '#74543a', { x, y: FLOOR, z }, X1 - X0, Z1 - Z0);
  b.live('attic.roof', { x, y: 166, z: 60 }, () => {}); b.live('attic.gable', { x: X1, y: 42, z: 166, yaw: -90 }, () => {});
  b.box('floor', '#7a5a3e', { x: X0 - 3, y: FLOOR, z }, 6, 190, Z1 - Z0); for (const q of [Z0 - 3, Z1 + 3]) b.box('floor', '#6d4d34', { x, y: FLOOR, z: q }, X1 - X0, 40, 6);
  for (let q = Z0 + 40; q < Z1; q += 86) b.box('wood', '#553926', { x: X0 + 1, y: FLOOR, z: q }, 5, 190, 7);
  // Old timbers carry the roof; their shadows lie across the road.
  for (const [px, pz, h] of [[-34, 18, 140], [96, 14, 148], [66, -92, 108], [232, -48, 126], [222, 128, 140], [110, 152, 128], [-34, -128, 96], [250, -150, 88]] as const) { spots.keep(px, pz, 6); b.box('wood', '#7a5434', { x: px, y: FLOOR, z: pz }, 6, h, 6); b.box('stone', '#8a7a66', { x: px, y: FLOOR, z: pz }, 9, 2.4, 9); for (const s of [-1, 1]) b.box('wood', '#6b4a30', { x: px + s * 1.5, y: h - 34, z: pz, roll: -s * 42 }, 4, 38, 4); }
  b.lamp({ x: 344, y: 30, z: 160, color: '#ffb75c', power: 5, range: 70 });
}
/** What carries the road: suitcases, trunks, books. */
function under(b: Builder) {
  const p = b.track.road, at = (s: number) => { const q = p.point(s, 0); return { x: q.x, y: q.y, z: q.z, yaw: (q.yaw * 180) / Math.PI }; };
  /** Lowest point of a stretch of road, both edges included: roads lean in bends and climb, and nothing may come through. */
  const low = (s0: number, s1: number) => { let y = 1e9; for (let s = s0; s <= s1; s += 1) for (const d of [-6.6, 0, 6.6]) y = Math.min(y, p.point(s, d).y); return y; };
  for (let n = 5, k = 0; n < 60; n += 11, k++) { const q = b.on(u('cases', n)), s = p.sOf(u('cases', n)), H = low(s - 5.6, s + 5.6) - SLAB - 0.05 - FLOOR; if (H < 2.6) continue; const m = Math.max(1, Math.round(H / 4.1)); for (let i = 0; i < m; i++) b.put((k + i) % 2 ? 'attic.case_b' : 'attic.case_a', { x: q.x, y: FLOOR + (H * i) / m, z: q.z, yaw: q.yaw + ((k + i) % 2 ? 180 : 0), scale: [1.01, H / m / 4.1, 1.03], tint: ['#ffffff', '#c9d8c0', '#e8c9a0', '#b9cbe0'][(k * 2 + i) % 4]! }); }
  // Three trunks with the two jumps between them.
  const g = b.track.def.road.gaps ?? [], a = p.sOf(u('trunks', 0)), S = [a - 1, ...g.flatMap((q) => [p.sOf(q.from), p.sOf(q.to)]), p.sOf(u('window', 9))]; for (let i = 0; i + 1 < S.length; i += 2) { const l = S[i + 1]! - S[i]!, q = at((S[i]! + S[i + 1]!) / 2); b.put('attic.trunk', { ...q, y: FLOOR, scale: [0.97, (low(S[i]! + 0.8, S[i + 1]! - 0.8) - SLAB - FLOOR) / 13.25, (l - 1.4) / 29.6], tint: ['#ffffff', '#ffd2b8', '#dfe6ff'][(i / 2) % 3]! }); }
  for (const q of g) { const c = b.on((q.from + q.to) / 2); b.put('attic.quilt', { ...c, y: FLOOR, scale: 0.8 }); spots.keep(c.x, c.z, 16); }
  // Four stacks of books are the stairs.
  p.ramps.filter((r) => r.b - r.a > 15).forEach((r, i) => { const q = at((r.a + r.b) / 2); q.y = low(r.a - 1.5, r.b + 1.5); b.put(i % 2 ? 'attic.pile_b' : 'attic.pile_a', { ...q, y: FLOOR, yaw: q.yaw + (i > 1 ? 180 : 0), scale: [1, (q.y - SLAB - FLOOR) / 12, 1.02] }); });
}
function places(b: Builder) {
  const put = (m: string, x: number, z: number, yaw = 0, scale: number | [number, number, number] = 1, y = 0, tint?: Color) => b.put('attic.' + m, { x, y: FLOOR + y, z, yaw, scale, tint });
  // Rocking horse on a rag rug in the first bend.
  { const [x, z] = heart(T, 'horse', -40, 44), k = 1.2; spots.keep(x, z, 25); put('rug', x, z, 24); b.live('attic.horse', { x, y: FLOOR, z, yaw: -128, scale: k }, (n, t) => { const a = Math.sin(t * 1.4) * 0.13; n.rotation.set(a, -2.23, 0, 'YXZ'); n.position.y = FLOOR + 30 * k * (1 - Math.cos(a)); }); put('blocks', x - 14, z + 7, 40); put('fluff', x + 14, z - 14, 200, 1.4); }
  // Spinning wheel, wool and cobwebs in the second.
  { const [x, z] = heart(T, 'web', 32, 35); spots.keep(x, z, 20); b.live('attic.spinner', { x, y: FLOOR, z: z + 1, yaw: 72, scale: 1.12 }, (_, t, p) => { p.wheel!.rotation.x = -t * 1.3; }); put('basket', x - 13, z - 8, 60); put('web', x + 3, z + 14, 60, 1.1); }
  { const q = T.place('web', 26, -30); if (spots.ok(q[0], q[2], 8, 12)) { put('chair', q[0], q[2], 150, 1.3); put('web', q[0] - 5, q[2], 60, 1.0, 1); put('teddy', q[0], q[2], 150, 0.8, 14.4); spots.keep(q[0], q[2], 11); } }
  // The lantern swings under a gate of old timber.
  for (const h of b.track.def.hazards ?? []) if (h.kind === 'swing') { b.put('attic.gantry', { x: h.x, y: h.y - 15.6, z: h.z, yaw: h.yaw - 90 }); b.lamp({ x: h.x, y: h.y - 13, z: h.z, color: '#ffb650', power: 3, range: 24 }); }
  // Bedstead rail in front of the round window; a reading corner inside the bend, deep below.
  b.along('attic.bedpost', { from: u('window', 2), to: u('window', -2), side: 'R', off: 1.1, step: 7.6 }); for (const h of TRIM ? [0.75, 1.5] : [1.5]) b.sweep({ from: u('window', 0), to: u('window', -0.5), side: 'R', off: 1.1, profile: [[-0.15, h], [0, h - 0.15], [0.15, h], [0, h + 0.15]], kind: 'metal', color: '#c99b45' });
  { const [x, z] = heart(T, 'window', -38, 46); spots.keep(x, z, 24); group(b, { x, y: FLOOR, z, yaw: 70 }, [['attic.rug', 0, 0, 90, 0.95], ['attic.armchair', 0, -6, 0, 1.25], ['attic.floorlamp', 14, -10, 0, 1.15], ['attic.gramophone', -15, 2, 30, 1.1], ['attic.books', 12, 8, -30, 0.9]]); b.lamp({ x, y: 26, z, color: '#ffc06a', power: 2.6, range: 40 }); }
  // Hats and boxes.
  { const [x, z] = heart(T, 'hats', 30, 18); spots.keep(x, z, 21); put('hatboxes', x, z, 20, 1.12); put('hat_a', x - 13, z + 7, 40, 1.05); put('hat_b', x + 4, z - 14, 200, 1.1); put('hat_b', x + 1, z, 60, 0.8, 23.8); put('case_a', x + 13, z + 8, -60, 0.9); }
  // The dollhouse stands over the road.
  { const q = T.place('dollhouse', 50, 0); b.put('attic.dollhouse', { x: q[0], y: FLOOR, z: q[2], yaw: T.yaw('dollhouse', 50), scale: [1, 1.02, 1.04] }); spots.keep(q[0], q[2], 26); if (!TRIM) { const y = T.yaw('dollhouse', 50) * Math.PI / 180, c = Math.cos(y), s = Math.sin(y); for (const [lx, ly, w, h] of [[15.4, 11.2, 1.8, 1], [-12.6, 11.2, 1.8, 1], [14.2, 19, 1.8, 1], [1.4, 19, 1.8, 1], [-11.4, 19, 1.8, 1], [12, 26.4, 1.8, 1], [-7.2, 26.4, 1.8, 1], [-14.6, 3.6, 2.4, 2.2]] as const) b.box('glow', h > 1 ? '#ff8a35' : '#ffcf7a', { x: q[0] + c * lx - s * 9.5, y: FLOOR + ly, z: q[2] - s * lx - c * 9.5, yaw: T.yaw('dollhouse', 50) }, w, h, 1); } for (const n of [30, 52]) { const l = T.place('dollhouse', n, 0, 9); b.lamp({ x: l[0], y: l[1], z: l[2], color: '#ffbe62', power: 2.2, range: 24 }); } }
  // Globe in the hairpin.
  { const [x, z] = heart(T, 'ess', -28, 27); spots.keep(x, z, 18); b.live('attic.globe', { x, y: FLOOR, z, yaw: 30, scale: 1.12 }, (_, t, p) => { p.ball!.rotation.set(0, 0, -0.4); p.ball!.rotateY(t * 0.35); }); put('books', x - 12, z + 10, 120, 0.8); put('boat', x + 11, z + 9, 60, 0.75); }
  // Toy railway: portals where it leaves the road, signals before both crossings.
  { const [x, , z] = T.place('rails', 52, 0); b.put('attic.rails', { x, y: 0, z }); for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) { const Z = 12.8 * sz, X = Math.sqrt(23 * 23 - Z * Z) * sx; b.put('attic.portal', { x: x + X, y: 0, z: z + Z, yaw: (Math.atan2(X, Z) * 180) / Math.PI + 90 }); }
    for (const n of [19, 65]) { const q = b.beside(u('rails', n), 'R', 4.8); b.live('attic.signal', { x: q.x, y: FLOOR, z: q.z, yaw: q.yaw, scale: 1.3 }, (_, t, p) => { const on = Math.sin(t * 5) > 0; p.a!.scale.setScalar(on ? 1 : 0.35); p.b!.scale.setScalar(on ? 0.35 : 1); }); spots.keep(q.x, q.z, 3); }
    spots.keep(x, z, 28); for (const [m, dz, yaw, k] of [['blocks', 15, 20, 0.8], ['teddy', -14.5, 0, 0.75]] as const) put(m, x, z + dz, yaw, k); }
  // The wardrobe corner before the big trunk, and the trunk that the short cut goes through.
  { const [x, z] = heart(T, 'home', -34, 26); spots.keep(x, z, 24); put('rack', x + 4, z + 2, 60, 1.05); put('form', x - 12, z - 10, 200, 1.1); put('hat_a', x - 9, z + 9, 150, 0.9); }
  { const q = b.on((u('trunk2', 0) + u('last', 0)) / 2), c = branchAt(b, q.z); b.put('attic.tunnel', { x: c.x, y: FLOOR, z: c.z }); spots.keep(c.x - 5, c.z, 22); for (const dz of [-9, 9]) b.lamp({ x: c.x, y: 7, z: c.z + dz, color: '#ffc06a', power: 2, range: 16 }); }
  // A top that never stops, a cuckoo clock on a timber, planes and kites under the roof.
  { const q = T.place('toys', 20, 19); if (b.free(q[0], q[2], 6)) { spots.keep(q[0], q[2], 7); b.live('attic.top', { x: q[0], y: FLOOR, z: q[2] }, (n, t) => { n.rotation.set(0.1 * Math.sin(t * 1.7), t * 7, 0.1 * Math.cos(t * 1.7), 'XZY'); }); } }
  b.live('attic.cuckoo', { x: 96, y: 24, z: 9.6, yaw: 180, scale: 1.3 }, (_, t, p) => { p.swing!.rotation.z = Math.sin(t * 3.4) * 0.3; });
  for (const [x, y, z, r, v, d] of [[52, 25, 20, 46, 0.24, 0], [246, 40, 96, 52, -0.21, 2]] as const) b.live('attic.plane', { x, y, z, scale: 1.2 }, (n, t) => { const a = t * v + d; n.position.set(x + Math.sin(a) * r, y + Math.sin(t * 0.7 + d) * 3, z + Math.cos(a) * r); n.rotation.set(-Math.cos(t * 0.7 + d) * 0.12, a + (v > 0 ? Math.PI / 2 : -Math.PI / 2), v > 0 ? 0.45 : -0.45, 'YXZ'); });
  for (const [x, y, z, yaw] of [[20, 46, 128, 200], [196, 44, 60, 60], [84, 40, -128, 20]] as const) { b.put('attic.kite', { x, y, z, yaw, scale: 1.3 }); b.cylinder('rope', '#c9a877', { x, y: y + 8, z }, 0.12, 70, 4); }
}
/** Point of the short cut at a given z. */
function branchAt(b: Builder, z: number) { const p = b.track.paths[1] ?? b.track.road; let k = 0; for (let i = 0; i < p.n; i++) if (Math.abs(p.z[i]! - z) < Math.abs(p.z[k]! - z)) k = i; return { x: p.x[k]!, z: p.z[k]! }; }
function crowd(b: Builder) {
  for (const [k, s, m] of [[u('last', -26), 'R', 'common.stand'], [u('start', 16), 'R', 'common.stand_b'], [u('start', 32), 'L', 'common.stand']] as const) { const q = b.beside(k, s, 6.5); b.put(m, { x: q.x, y: q.y - 0.6, z: q.z, yaw: q.yaw + (s === 'L' ? -90 : 90) }); b.box('wood', '#7d5130', { x: q.x, y: FLOOR, z: q.z, yaw: q.yaw }, 6, q.y - 0.6 - FLOOR, 11); spots.keep(q.x, q.z, 9); }
  for (const [k, m] of [[u('start', 26), 'common.lights'], [u('last', -20), 'common.bunting']] as const) { const q = b.on(k); b.put(m, { ...q, y: q.y + 11, scale: 1.4 }); for (const d of [-9.8, 9.8]) { const e = b.on(k, d); b.cylinder('wood', '#8a5f36', { x: e.x, y: FLOOR, z: e.z }, 0.5, 14.6, 8); b.put('common.button', { x: e.x, y: FLOOR + 14.5, z: e.z, scale: 0.9 }); } }
}
function clutter(b: Builder) {
  // What has a face looks at the drivers: name, units, side, distance, model, turn, scale.
  for (const [n, k, s, o, m, turn, z] of [['start', 48, 'L', 16, 'radio', 40, 1.5], ['start', 60, 'R', 13, 'teddy', -45, 1.25], ['last', 24, 'L', 15, 'frame', 35, 1.3], ['toys', 14, 'R', 14, 'blocks', -30, 1.2], ['toys', 34, 'L', 15, 'teddy', 40, 1.1], ['cases', 12, 'R', 17, 'frame', -50, 1.6], ['cases', 30, 'L', 18, 'teddy', 40, 1.5], ['trunks', 20, 'R', 20, 'gramophone', -50, 1.8], ['trunks', 70, 'R', 20, 'floorlamp', 0, 1.35], ['stairs', 28, 'R', 18, 'boat', -20, 1.9], ['stairs', 66, 'L', 18, 'teddy', 45, 1.7], ['stairs', 104, 'R', 18, 'chair', -40, 1.4], ['stairs', 140, 'L', 16, 'gramophone', 40, 1.5], ['dollhouse', 14, 'R', 14, 'frame', -45, 1.3], ['dollhouse', 92, 'L', 14, 'radio', 35, 1.4], ['ess', 24, 'R', 19, 'teddy', -10, 1.4], ['rails', 6, 'L', 14, 'frame', 45, 1.25], ['rails', 108, 'R', 14, 'gramophone', -45, 1.3], ['home', 24, 'R', 18, 'frame', -10, 1.4], ['trunk3', 24, 'R', 16, 'teddy', -30, 1.2]] as const) { const q = b.beside(u(n, k), s, o); if ((!TRIM && m === 'gramophone') || !spots.ok(q.x, q.z, 6, 9)) continue; spots.keep(q.x, q.z, 9); face(b, 'attic.' + m, u(n, k), s, o, FLOOR, turn, z); }
  // Big old things along the walls, half in the haze; a phone gets every other one.
  let i = 0;
  for (const [m, x, z, yaw, k] of [['trunk', -92, -40, 14, 1.5], ['frame', -104, 60, 80, 3], ['armchair', -86, 130, 110, 1.9], ['chest', -90, -130, 70, 2.4], ['floorlamp', -100, 100, 0, 1.9], ['chair', -96, 8, 70, 2.1], ['frame', 40, 262, 172, 3.2], ['trunk', 120, 262, 96, 1.4], ['chair', 200, 250, 200, 1.9], ['rack', 10, 254, 178, 1.9], ['gramophone', 250, 254, 190, 2.2], ['trunk', 60, -254, 84, 1.5], ['rack', 180, -250, 4, 1.9], ['frame', 262, -244, -12, 3], ['chest', 120, -252, 8, 2.2], ['armchair', 318, -190, -60, 1.9], ['form', 330, -120, -80, 2], ['trunk', 332, -40, 8, 1.4], ['chair', 326, 40, -70, 1.8], ['chest', 340, 78, -80, 1.6]] as const) { if (!TRIM && i++ % 2) continue; b.put('attic.' + m, { x, y: FLOOR, z, yaw, scale: k }); spots.keep(x, z, 16 * (k > 2 ? 1.2 : 1)); }
  // Between the roads.
  spots.fill({ x0: -44, x1: 350, z0: -232, z1: 236, step: 29, y: FLOOR, chance: TRIM ? 0.82 : 0.5 }, [['attic.chest', 8, 1.3, 13], ['attic.books', 9, 1.25, 12], ['attic.floorlamp', 7, 1.1, 14], ['attic.crate', 8, 1.2, 12], ['attic.quilt', 12, 1.0, 14], ['attic.radio', 7, 1.3, 11], ['attic.blocks', 9, 1.2, 12], ['attic.boat', 7, 1.35, 13], ['attic.chair', 8, 1.15, 16], ['attic.basket', 9, 1.1, 11], ['attic.case_a', 9, 1.2, 12], ['attic.form', 6, 1.25, 15], ['attic.gramophone', 8, 1.25, 14], ['attic.hat_a', 7, 1.3, 10], ['attic.hatboxes', 10, 0.95, 16]]);
}
function roadside(b: Builder) {
  const n = b.track.def.road.pts.length - 0.01; ropes(b, 0, n, '#c98a54', [0.55, 1.05], 0.05);
  // Two rows of stitches on the leather belts; brass where the edge is open.
  if (TRIM) for (const h of [0.2, 0.98]) b.sweep({ from: 0, to: n, side: 'both', only: 'wall', off: 0, open: true, profile: [[-0.012, h - 0.05], [-0.012, h + 0.05]], kind: 'cotton', color: '#e2c896' });
  b.sweep({ from: 0, to: n, side: 'both', only: 'open', off: 0, profile: [[0, -0.7], [0.4, -0.7], [0.4, 0.25], [0, 0.25]], kind: 'metal', color: '#c89b3c' });
  const p = b.track.road, LOW = ['attic.fluff', 'common.pin', 'attic.fluff', 'common.thread', 'common.spool', 'common.button', 'common.coin'], TALL = ['attic.books', 'attic.chest', 'attic.radio', 'attic.boat', 'attic.crate', 'attic.case_a', 'attic.hat_a', 'attic.hat_b', 'attic.case_b'];
  for (let i = 0; i < p.n; i += 10) for (const s of [-1, 1]) {
    const put = (d: number, m: string[], r: number, k: number) => { const w = s * (p.half[i]! + (s < 0 ? p.vergeL[i]! : p.vergeR[i]!) + d), x = p.x[i]! + p.rx[i]! * w, z = p.z[i]! + p.rz[i]! * w; if (!spots.ok(x, z, r * 0.7, r)) return; spots.keep(x, z, r * 0.7); b.put(m[Math.floor(b.rnd() * m.length)]!, { x, y: FLOOR, z, yaw: b.rnd() * 360, scale: k }); };
    if (b.rnd() < 0.4 * MUCH) put(5 + b.rnd() * 2, LOW, 3.6, 0.8 + b.rnd() * 0.4); if (b.rnd() < 0.24 * MUCH) put((p.bend[i]! * -s > 0.01 ? 17 : 10.5) + b.rnd() * 3, TALL, 8, 0.9 + b.rnd() * 0.3);
  }
}
/** Every stretch has a floor of its own: worn runners in the bends, leather on suitcases and trunks, cloth covers on the books. */
function carpets(track: Track): Paint[] {
  const p = track.road, o: Paint[] = [], U = (s: number) => p.u[Math.round(s / p.step)]!, whole = (v: number) => U(Math.round(p.sOf(v) / 20) * 20), lay = (from: number, to: number, kind: Kind, c: Color) => o.push({ from, to, kind, strips: [[-5.55, 5.55, c]] });
  const runner = (from: number, to: number, c: Color, edge: Color) => o.push({ from: whole(from), to: whole(to), kind: 'cloth', strips: [[-3.4, -3.08, c], [-3.08, -2.52, edge], [-2.52, 2.52, c], [2.52, 3.08, edge], [3.08, 3.4, c]] });
  for (const [n, a, e, c] of [['horse', 9, -9, '#8f3f36'], ['web', 12, -12, '#3f5f5c'], ['hats', 7, -7, '#6d4a63'], ['ess', 10, -10, '#3f5570'], ['home', 10, -10, '#8f3f36']] as const) runner(u(n, a), u(n, e), c, '#d9b45a');
  const s = Math.ceil(p.sOf(u('cases', 0)) / 20) * 20; ['#8f5a34', '#5f6b4a', '#7c3a34', '#8f5a34', '#6b4226'].forEach((c, i) => lay(U(s + i * 20 + 0.6), U(s + i * 20 + 19.4), 'leather', c));
  const g = track.def.road.gaps ?? [], cut = [u('trunks', 0.5), ...g.flatMap((q) => [q.from, q.to]), u('window', 9)]; for (let i = 0; i + 1 < cut.length; i += 2) lay(cut[i]!, cut[i + 1]!, 'leather', ['#5d6443', '#7a4a38', '#4a5668'][(i / 2) % 3]!);
  runner(u('window', 20), u('window', -4), '#a8743a', '#e6d3a0');
  p.ramps.filter((r) => r.b - r.a > 15).forEach((r, i) => lay(U(r.a - 1.5), U(r.b + 1.5), 'cloth', ['#3c4a6a', '#8a4a2c', '#3f5a4a', '#7c332c'][i % 4]!)); return o;
}
