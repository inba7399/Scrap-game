/** Piano Parlor: inside an open grand piano and over its keys, a music box on the velvet beside it, lamplight in the evening. */
import { LAPS } from '../../../../shared/kart/tracks/index.ts';
import type { At, Builder, Theme } from '../view/api.ts';
import { group, heart, MUCH, pane, room, ropes, shelf, TRIM } from './dress.ts';

const T = LAPS.piano!, u = T.at, FLOOR = -3, GROUND = -112, RAD = Math.PI / 180;
/** The keyboard lies between the last bend and the first one; x of its two ends. */
// The keys end where the road starts to bank: on the bends they would come up through it.
const K0 = T.place('last', 22, 0)[0], K1 = T.place('start', 138, 0)[0], OCTAVES = 6, WIDE = (K1 - K0) / (OCTAVES * 26.25), octave = (i: number) => K0 + (i + 0.5) * 26.25 * WIDE;
/** Inner side of the bass wall, where the lid is hinged. */
const WALL = -122;
const PAPER = '#f1e6cc', INK = '#3a302a';

export const theme: Theme = {
  sets: ['piano'],
  look: {
    sky: ['#2a211d', '#4a3a2c', '#6d5238'], fog: { color: '#5a4431', near: 190, far: 880 }, sun: { dir: [0.4, 0.78, 0.48], color: '#ffd6a0', power: 2.6 }, above: '#a99f9c', below: '#8a5f34', soft: 0.95, dust: { color: '#ffe0a8', n: 140 },
  },
  road: {
    kind: 'floor', color: '#b27f48', side: '#6f4527', thick: 0.9, joints: 'plank', jointEvery: 8.4, line: '#e0bd74', kerb: { a: '#211b19', b: '#efe5cf', kind: 'gloss', every: 2.2, where: 'bends' }, verge: { kind: 'felt', color: '#8c2432' },
    barrier: { profile: [[0, -0.9], [0.42, -0.9], [0.42, 0.62], [0, 0.62]], kind: 'gloss', color: '#5e2a1a', post: 'piano.post', step: 6.4 },
    fence: { profile: [[0, -0.6], [0.3, -0.6], [0.3, 0.1], [0, 0.1]], kind: 'metal', color: '#c4983d', post: 'piano.stanchion', step: 7.5 },
    pillars: { kind: 'metal', color: '#c4983d', every: 22, r: 0.62, ground: FLOOR, min: 1.5 },
  },
  build(b) { body(b); keyboard(b); strings(b); rows(b); musicbox(b); paper(b); bends(b); props(b); arrows(b); parlor(b); },
  hazard(model, node, tick) { if (model === 'piano.dancer') node.rotation.y = tick * 0.09; },
};

/** Flat on the road, following its slope and its bank. turn: degrees to the left of the direction of travel. */
function lay(b: Builder, k: number, d: number, lift: number, turn = 0): At {
  const n = b.track.def.road.pts.length, e = 0.08, q = b.on(k, d), f = b.on((k + e) % n, d), a = b.on(Math.max(0, k - e), d), l = b.on(k, d - 1), r = b.on(k, d + 1), ahead = (f.y - a.y) / (Math.hypot(f.x - a.x, f.z - a.z) || 1), right = (r.y - l.y) / (Math.hypot(r.x - l.x, r.z - l.z) || 1), c = Math.cos(turn * RAD), s = Math.sin(turn * RAD);
  return { ...q, y: q.y + lift, yaw: q.yaw + turn, pitch: -Math.atan(ahead * c - right * s) / RAD, roll: -Math.atan(right * c + ahead * s) / RAD };
}

function body(b: Builder) {
  b.ground('floor', '#bb8645', { x: 45, y: FLOOR, z: -177 }, 340, 378);
  for (let i = 0; i < 5; i++) b.put(`piano.rim_${i}`, { x: 100, y: FLOOR, z: -160 }); b.put('piano.cloth', { x: 100, y: FLOOR + 0.02, z: -160 });
  // The high wall on the bass side carries the lid.
  for (let i = 0; i < 5; i++) { const z = -324 + i * 80; b.box('gloss', '#5a2718', { x: WALL - 3, y: -20, z }, 6, 28.4, 80); b.box('gloss', '#35180f', { x: WALL - 3, y: 8.4, z }, 7, 1, 80); b.box('metal', '#c4983d', { x: WALL + 0.1, y: 7.4, z }, 0.3, 0.5, 80); b.box('felt', '#9c2838', { x: WALL + 0.3, y: FLOOR, z }, 1, 2.4, 80); }
  b.put('piano.lid', { x: WALL - 6, y: 9, z: -166, roll: 13, scale: [1, 1, 1.26] });
  // Underside and legs, for whoever looks down past the edge.
  b.box('gloss', '#2c140d', { x: 44, y: -22, z: -164 }, 330, 3, 380); for (const [x, z] of [[-100, 10], [190, 10], [-60, -330]] as const) b.cylinder('gloss', '#3a1a11', { x, y: GROUND, z }, 5, -22 - GROUND, 10, 11);
}
function keyboard(b: Builder) {
  for (let i = 0; i < OCTAVES; i++) b.put(i === 2 ? 'piano.octave_b' : 'piano.octave', { x: octave(i), y: 0, z: 0, scale: [WIDE, 1, 1] });
  // Somebody unseen plays three of the black keys.
  [3, 4, 5].forEach((k, i) => b.live('piano.key', { x: octave(2) + (k + 1 - 3.5) * 3.75 * WIDE, y: 0, z: -29 }, (n, t) => { const q = (t * 1.6 + i * 1.37) % 4.1; n.rotation.x = 0.07 * Math.min(1, Math.max(0, Math.min(q * 9, 5 - q * 5))); }));
  const x = (K0 + K1) / 2, w = K1 - K0; b.box('wood', '#2a1610', { x, y: FLOOR, z: -9 }, w, 0.9, 40);
  b.sweep({ from: u('last', 22), to: u('start', 138), d: 0, open: true, profile: [[-6.95, 0.006], [6.95, 0.006]], kind: 'wood', color: '#2a1a12' });
  // A brass threshold and a block of the case at each end.
  for (const [a, x] of [[u('last', 21.5), K0 - 5], [u('start', 137.8), K1 + 5]] as const) { b.sweep({ from: a, to: a === u('last', 21.5) ? u('last', 22.2) : u('start', 138.5), d: 0, open: true, profile: [[-6.95, 0.03], [6.95, 0.03]], kind: 'metal', color: '#c4983d' }); b.box('gloss', '#57261a', { x, y: FLOOR, z: -22 }, 9.6, 4.6, 20); b.box('gloss', '#35180f', { x, y: FLOOR + 4.6, z: -22 }, 10.4, 0.6, 20.8); }
  // Red felt and the board behind the keys; the shelf in front of them.
  for (let i = 0; i < 4; i++) { const X = K0 + (w * (i + 0.5)) / 4 + 3; b.box('felt', '#b02c3c', { x: X, y: FLOOR, z: -30.1 }, w / 4 - 0.02, 4.1, 1.7); b.box('gloss', '#4a2014', { x: X, y: FLOOR, z: -32.6 }, w / 4, 4.6, 3.4); }
  for (let i = 0; i < 4; i++) { const X = -116.6 + 82.2 * (i + 0.5) - 5; b.box('gloss', '#57261a', { x: X, y: -20, z: 23 }, 82.2, 20.2, 23); b.box('metal', '#c4983d', { x: X, y: 0.2, z: 12.2 }, 82.2, 0.25, 0.7); b.box('metal', '#c4983d', { x: X, y: 0.2, z: 33.6 }, 82.2, 0.6, 1); }
  // Blocks at both ends of the keyboard.
  b.box('gloss', '#57261a', { x: -109, y: -20, z: -7 }, 26, 21.6, 40); b.box('gloss', '#35180f', { x: -109, y: 1.6, z: -7 }, 27, 0.7, 41); b.box('gloss', '#57261a', { x: 200.5, y: -20, z: 18 }, 16, 21.8, 34); b.box('gloss', '#35180f', { x: 200.5, y: 1.8, z: 18 }, 17, 0.7, 35);
}
function strings(b: Builder) {
  // Steel strings on their gold frame, over the wooden bridges.
  for (let i = 0; i < 4; i++) b.put('piano.harp_a', { x: -20 + i * 48, y: FLOOR, z: -47 }); for (let i = -1; i < 4; i++) b.put('piano.harp_b', { x: -20 + i * 48, y: FLOOR, z: -113 });
  b.box('metal', '#b98d3a', { x: 149.5, y: FLOOR, z: -112 }, 2.6, 5.2, 132); b.put('piano.bridge', { x: 104, y: FLOOR, z: -128, yaw: -8 }); b.put('piano.bridge', { x: 10, y: FLOOR, z: -146, yaw: -14 });
  // Copper strings beside the fast straight.
  { const q = b.on(u('strings', 55)); b.put('piano.bass', { x: q.x + 23, y: FLOOR, z: q.z, scale: [1, 1.42, 0.72] }); const r = b.on(u('strings', 114)); b.put('piano.bass', { x: r.x + 23, y: FLOOR, z: r.z, scale: [1, 1.0, 0.72] }); }
  { const x = -46; b.put('piano.bass', { x, y: FLOOR, z: -124, yaw: 200, scale: [0.9, 1.28, 1.25] }); }
  b.box('gloss', '#a87a2e', { x: 46, y: FLOOR, z: -223 }, 176, 0.9, 84); b.box('gloss', '#a87a2e', { x: -4, y: FLOOR, z: -330 }, 170, 0.9, 48);
  // The iron plate with its holes fills the back of the piano.
  for (const [x, z, yaw, k] of [[-14, -204, 0, 1], [46, -204, 4, 1.02], [105, -205, 10, 0.95], [18, -244, 3, 1], [78, -249, 14, 0.94], [-60, -322, 185, 1.1], [6, -330, 178, 1.05], [62, -334, 160, 0.72]] as const) b.put('piano.cast', { x, y: FLOOR, z, yaw, scale: k });
  { const q = b.on(u('leap', 14)); b.box('felt', '#7e1b2a', { x: q.x, y: FLOOR, z: q.z, yaw: q.yaw }, 30, 0.35, 44); }
}
function rows(b: Builder) {
  // Felt hammers inside, tuning pins outside, all along the climb.
  const a = u('felts', 10), z = u('rest', 33); b.along('piano.hammers', { from: a, to: z, side: 'L', off: 6, step: 9.7, dy: -0.4 }); b.along('piano.pins', { from: a, to: u('rest', 26), side: 'R', off: 7.1, step: 9.7, yaw: 180, dy: -0.2 });
}
function musicbox(b: Builder) {
  const [x, z] = heart(T, 'dancers', -38, 63), yaw = 10, K = 1.12, c = Math.cos(yaw * RAD), s = Math.sin(yaw * RAD), at = { x, y: FLOOR + 4.6, z: z + 1.5, yaw, scale: K }; b.box('gloss', '#35180f', { x, y: FLOOR, z: z + 0.5, yaw }, 46, 1.6, 34); b.box('felt', '#7e1b2a', { x, y: FLOOR + 1.6, z: z + 0.5, yaw }, 43, 3, 31);
  b.live('piano.musicbox', at, (_, t, p) => { p.cyl!.rotation.x = t * 0.35; }); b.live('piano.dancer', { x: at.x + (14 * c + 1.2 * s) * K, y: at.y + 8 * K + 1.4 * 2.7, z: at.z + (1.2 * c - 14 * s) * K, scale: 2.7 }, (n, t) => { n.rotation.y = -t * 1.1; });
  b.lamp({ x: x + 10, y: 24, z: z + 18, color: '#ffcf8a', power: 1.9, range: 44 }); { const q = lay(b, u('dancers', 63), 4.4, 0.03); b.put('piano.pearl', q); }
  // Guests watch the dancers from outside the bend.
  for (const n of [36, 63, 90]) { const q = b.on(u('dancers', n), 31); b.put('piano.loge', { x: q.x, y: FLOOR + 3, z: q.z, yaw: q.yaw + 90, scale: 1.45 }); b.box('gloss', '#35180f', { x: q.x, y: FLOOR, z: q.z, yaw: q.yaw + 90 }, 20, 3, 10); }
  group(b, { x: x - 34, y: FLOOR + 0.3, z: z - 2 }, [['piano.roll', 0, 0, 70, 0.8], ['piano.rosin', 3, 15, 20, 1.1], ['piano.weights', 1, -15, 200, 0.9]]);
}
function paper(b: Builder) {
  // The road is a sheet of music, from the end of the box to the jump.
  const from = u('sheet', 13), to = u('leap', 3.4); b.sweep({ from, to, d: 0, open: true, profile: [[-5.42, 0.05], [5.42, 0.05]], kind: 'paper', color: PAPER }); b.sweep({ from, to, side: 'both', off: 0, open: true, profile: [[-0.1, 0.05], [0.25, -0.2], [0.34, -0.9]], kind: 'paper', color: '#dccba4' });
  for (const m of [-2.7, 2.7]) for (let i = -2; i <= 2; i++) b.sweep({ from: u('sheet', 13.6), to: u('leap', 2), d: 0, open: true, profile: [[m + i * 0.78 - 0.055, 0.1], [m + i * 0.78 + 0.055, 0.1]], kind: 'paint', color: INK });
  for (let s = 23, i = 0; s < 100; s += 6.2, i++) for (const m of [-2.7, 2.7]) if (b.rnd() < 0.8 && Math.abs(s - 31) > 4) b.put(b.rnd() < 0.5 ? 'piano.mark_a' : 'piano.mark_b', { ...lay(b, u('sheet', s + (m > 0 ? 2 : 0)), m + (Math.floor(b.rnd() * 5) - 2) * 0.39, 0.115, 90), scale: 0.62 });
  for (const m of [-2.7, 2.7]) { b.put('piano.mark_c', { ...lay(b, u('sheet', 18), m * 0.96, 0.115, 90), scale: 0.31 }); for (const s of [40, 60, 80]) b.sweep({ from: u('sheet', s), to: u('sheet', s + 0.2), d: 0, open: true, profile: [[m - 1.6, 0.105], [m + 1.6, 0.105]], kind: 'paint', color: INK }); }
  for (const n of [20, 48, 76]) { const q = b.on(u('sheet', n)); b.put('piano.stand', { x: q.x, y: FLOOR, z: q.z, yaw: q.yaw, scale: [1, (q.y - 1 - FLOOR) / 11.1, 1] }); }
  // Loose sheets lie around as hills.
  for (const [n, k, d, yaw, m, scale] of [['sheet', 30, -34, 30, 'hill', 1.1], ['sheet', 66, -30, -20, 'hill_b', 1.1], ['sheet', 58, 27, 200, 'hill', 1], ['plate2', 26, 34, 185, 'hill_b', 1.25], ['plate2', 30, -30, 10, 'hill', 1.05], ['forks', 44, 26, 160, 'hill', 1.1], ['leap', 20, -30, 60, 'hill', 1]] as const) { const p = T.place(n, k, d); b.put(`piano.${m}`, { x: p[0], y: FLOOR + 0.4, z: p[2], yaw, scale }); }
}
function bends(b: Builder) {
  // Inside the first bend: a clef between candles.
  { const [x, z] = heart(T, 'cheek', -32, 28); b.cylinder('gloss', '#4a2014', { x: x - 2, y: FLOOR, z: z - 2 }, 15, 2.6, 24, 14); group(b, { x: x - 2, y: FLOOR + 2.6, z: z - 2, yaw: 60 }, [['piano.clef', 0, 0, 0, 1.25], ['piano.candelabra', 8, -7, 20, 0.8], ['piano.weights', -9, 2, 100, 0.9]]); b.lamp({ x: x + 4, y: 20, z: z - 6, color: '#ffb45a', power: 3.4, range: 42 }); }
  // Inside the bend before the music box: bells on a frame.
  { const [x, z] = heart(T, 'turn', 30, 23); b.live('piano.carillon', { x, y: FLOOR + 0.3, z, yaw: -48, scale: 1.05 }, (_, t, p) => { p.a!.rotation.x = Math.sin(t * 2.6) * 0.3; p.b!.rotation.x = Math.sin(t * 2.6 + 1.3) * 0.3; }); group(b, { x: x + 10, y: FLOOR + 0.3, z: z - 2 }, [['piano.candle', 4, 6, 40, 1], ['piano.roll', 0, 14, 100, 0.7]]); b.lamp({ x: x + 12, y: 9, z: z + 4, color: '#ffb45a', power: 2.4, range: 30 }); }
  // Tuning forks where the road turns towards the strings.
  { const [x, z] = heart(T, 'forks', -34, 41); group(b, { x, y: FLOOR, z, yaw: 20 }, [['piano.fork', 0, -2, 20, 1.15], ['piano.fork', 13, 6, 60, 0.86], ['piano.fork', -11, 8, -20, 0.66], ['piano.lever', 6, -14, 25, 0.9]]); b.lamp({ x: x + 6, y: 18, z: z + 8, color: '#ffc878', power: 2.4, range: 36 }); }
  // Metronome in the last bend.
  { const [x, z] = heart(T, 'home', -32, 25); b.live('piano.metronome', { x: x + 2, y: FLOOR, z: z - 3, yaw: 200, scale: 1.15 }, (_, t, p) => { p.arm!.rotation.z = Math.sin(t * 3.1) * 0.36; }); b.live('piano.metronome', { x: x - 11, y: FLOOR, z: z + 9, yaw: 250, scale: 0.5 }, (_, t, p) => { p.arm!.rotation.z = Math.sin(t * 5.2) * 0.42; }); group(b, { x, y: FLOOR, z }, [['piano.weights', 6, 12, 30, 1], ['piano.candle', -3, 14, 0, 0.9], ['piano.note', 16, 5, 200, 0.8]]); b.lamp({ x: x - 3, y: 9, z: z + 14, color: '#ffb45a', power: 2.4, range: 30 }); }
  // Bells of brass and glass along the S.
  const TEAL = '#5fb0a6', ROSE = '#d0627e', AMBER = '#e0a040';
  { const [x, z] = heart(T, 'bells1', -28, 15), [X, Z] = heart(T, 'bells2', 28, 15); b.put('piano.handbell', { x: x + 2, y: FLOOR, z: z - 1, yaw: 30, scale: 1.7 }); b.put('piano.glassbell', { x: x - 7, y: FLOOR, z: z + 5, scale: 1.15, tint: ROSE }); b.put('piano.glassbell', { x: x + 11, y: FLOOR, z: z + 8, scale: 1.3, tint: TEAL }); b.put('piano.glassbell', { x: X - 1, y: FLOOR, z: Z + 2, scale: 1.9, tint: TEAL }); b.put('piano.handbell', { x: X + 9, y: FLOOR, z: Z + 4, scale: 0.95 }); b.put('piano.glassbell', { x: X - 3, y: FLOOR, z: Z - 9.5, scale: 1.05, tint: AMBER }); b.lamp({ x: x + 6, y: 12, z: z - 9, color: '#ffc070', power: 2.4, range: 34 }); }
  for (const [n, k, d, m, s, c] of [['bells1', 6, 18, 'deskbell', 0.9], ['bells2', 9, -18, 'deskbell', 1.1], ['bells2', 20, -18.5, 'glassbell', 0.8, ROSE], ['bells2', 9, -32, 'handbell', 1.3], ['bells2', 20, -33, 'glassbell', 1.4, AMBER]] as [string, number, number, string, number, string?][]) { const p = T.place(n, k, d); if (p[0] > WALL + 5) b.put(`piano.${m}`, { x: p[0], y: FLOOR, z: p[2], yaw: k * 37, scale: s, tint: c }); }
  ropes(b, u('dancers', 0), u('sheet', 14), '#a02838', [1.62], 0.15); ropes(b, u('strings', -2), u('rim', 6), '#a02838', [1.62], 0.15);
}
function props(b: Builder) {
  for (const h of b.track.def.hazards ?? []) if (h.kind === 'swing') b.put('piano.bellarch', { x: h.x, y: h.y - 15.7, z: h.z, yaw: h.yaw - 90 });
  // Brass rail on the posts.
  b.sweep({ from: 0, to: b.track.def.road.pts.length - 0.01, side: 'both', only: 'wall', off: 0.15, open: !TRIM, profile: TRIM ? [[-0.12, 1.62], [0, 1.5], [0.12, 1.62], [0, 1.74]] : [[0.12, 1.58], [0, 1.72], [-0.12, 1.58]], kind: 'metal', color: '#c4983d' });
  const back = -37.5, top = 0.2; b.put('piano.desk', { x: 74, y: FLOOR + 2, z: back - 2, scale: 1.12 }); b.box('gloss', '#35180f', { x: 74, y: FLOOR, z: back - 2 }, 76, 2, 9);
  // Theatre boxes: on the shelf in front of the keys and behind them.
  for (const x of TRIM ? [-22, 14, 30, 66, 112] : [-22, 30, 112]) b.put('piano.loge', { x, y: top, z: 19.5, yaw: 180, tint: x === 30 || x === 112 ? '#fff0d8' : '#ffffff' }); for (const x of [8, 134]) b.put('piano.loge', { x, y: 1.6, z: back + 0.6, scale: 1.02 });
  for (const [m, x, z, yaw, k] of [['candelabra', -4, 21, 20, 0.95], ['binoculars', 49, 24, 210, 0.85], ['notes', 57, 21, 170, 1], ['candelabra', 90, 21, 80, 0.95], ['note', 82, 25, 190, 1], ['roll', 134, 22, 8, 0.8], ['rosin', 97, 17, 0, 0.8], ['weights', -40, 20, 60, 1], ['clef', -58, 24, 170, 0.8], ['lever', 152, 19, -12, 0.9], ['note', 162, 26, 200, 1.1], ['binoculars', -84, 23, 150, 0.9], ['roll', -66, 28, 20, 0.8]] as const) b.put(`piano.${m}`, { x, y: top, z, yaw, scale: k });
  group(b, { x: 200, y: 2.5, z: 18 }, [['piano.deskbell', -2, -8, 0, 1], ['piano.candle', 2, 6, 200, 1.1]]); group(b, { x: -108, y: 2.3, z: -4 }, [['piano.candelabra', -3, 0, 40, 0.9], ['piano.rosin', 6, 10, 10, 0.9], ['piano.candle', -2, -12, 90, 1]]);
  for (const [x, z] of [[-4, 21], [90, 21]] as const) b.lamp({ x, y: 22, z: z - 3, color: '#ffb45a', power: 3.2, range: 44 }); b.lamp({ x: -106, y: 20, z: -4, color: '#ffb45a', power: 2.6, range: 36 });
  // Candles on the high wall, one for each part of the straight.
  for (const n of [-128, -96, -34]) { const z = T.place('strings', n, 0)[2]; b.put('piano.candle', { x: WALL - 3.5, y: 9.4, z, yaw: n, scale: 1.2 }); } b.lamp({ x: WALL + 2, y: 18, z: T.place('strings', -112, 0)[2], color: '#ffb45a', power: 3, range: 46 }); b.lamp({ x: WALL + 2, y: 18, z: T.place('strings', -34, 0)[2], color: '#ffb45a', power: 2.6, range: 40 });
  // Notes on strings over the road.
  for (const [k, up] of [[u('start', 44), 0], [u('felts', 2), 0], [u('rest', 41), 0], [u('plate2', 28), 0.9], [u('rim', 10), 0]] as const) {
    const q = b.on(k); b.put('piano.banner', { ...q, y: q.y + up, scale: [1.15, 1, 1] });
    for (const d of [-12.42, 12.42]) { const e = b.on(k, d), h = q.y + up - 3.9 - FLOOR; if (h > 0) b.cylinder('cork', '#8a6238', { x: e.x, y: FLOOR, z: e.z }, 0.75, h, 7); }
  }
  // Violin and bow lean in the far corner.
  b.put('piano.violin', { x: -88, y: FLOOR + 0.5, z: -336, yaw: 42, pitch: -13, scale: 0.8 }); b.put('piano.bow', { x: -58, y: FLOOR + 0.5, z: -346, yaw: 20, pitch: -9, scale: 0.78 }); b.lamp({ x: -80, y: 26, z: -306, color: '#ffc070', power: 2.8, range: 60 });
  // Small things on the velvet and on the soundboard.
  for (const [n, k, d, m, yaw, s] of [['dancers', 30, 26, 'candle', 0, 1.1], ['dancers', 46, 25, 'note', 260, 1.1], ['dancers', 86, 25, 'binoculars', 20, 1], ['dancers', 104, 26, 'notes', 330, 1.1], ['dancers', 74, 34, 'candelabra', 30, 1], ['sheet', 14, 24, 'clef', 20, 1], ['sheet', 36, 24, 'candle', 0, 1.1], ['leap', 8, 22, 'note', 20, 1.2], ['plate1', 10, 20, 'candelabra', 0, 1], ['forks', 20, 22, 'glassbell', 0, 1.2], ['leap', 34, -20, 'notes', 200, 1.1], ['turn', 6, -22, 'glassbell', 0, 1.1], ['strings', 24, -36, 'weights', 0, 1.2]] as const) { const p = T.place(n, k, d); b.put(`piano.${m}`, { x: p[0], y: FLOOR + 0.3, z: p[2], yaw, scale: s }); }
  { const p = T.place('dancers', 74, 34); b.lamp({ x: p[0], y: 20, z: p[2], color: '#ffb45a', power: 2.6, range: 40 }); const q = T.place('plate1', 10, 20); b.lamp({ x: q[0], y: 20, z: q[2], color: '#ffb45a', power: 2.6, range: 40 }); }
}
/** Red arrows on the outside of every bend. */
function arrows(b: Builder) {
  const p = b.track.road; for (let s = 4; s < p.length; s += MUCH < 1 ? 13 : 10) { const i = p.wrap(Math.round(s / p.step)), c = p.bend[i]!; if (Math.abs(c) < 0.019 || p.gap[i]) continue; const sd = c > 0 ? -1 : 1, d = sd * (p.half[i]! + (sd < 0 ? p.vergeL[i]! : p.vergeR[i]!) + 0.55); b.put('piano.arrow', { x: p.x[i]! + p.rx[i]! * d, y: p.y[i]! + p.ry[i]! * d, z: p.z[i]! + p.rz[i]! * d, yaw: Math.atan2(-p.rx[i]! * sd, -p.rz[i]! * sd) / RAD, scale: [sd, 1, 1] }); }
}
/** The room far below and around, soft and dark. */
function parlor(b: Builder) {
  const X = 60, Z = -140, W = 940, D = 900, H = 430; room(b, { x: X, z: Z, w: W, d: D, h: H, floor: GROUND, wall: '#54604c', low: '#4a2c1c', ground: '#7a4e2c', ledge: '#6b4226' });
  b.put('piano.rug', { x: 60, y: GROUND, z: 130, scale: [1.5, 1, 1.2] }); b.put('piano.rug', { x: 330, y: GROUND, z: -250, yaw: 90, scale: [1.3, 1, 1.1] });
  // Window with curtains behind the music box, another at the end of the keys.
  for (const [x, z, yaw] of [[150, Z - D / 2 + 4, 0], [X + W / 2 - 4, -60, -90]] as const) { const c = Math.cos(yaw * RAD), s = Math.sin(yaw * RAD); pane(b, { x, y: GROUND + 96, z, yaw }, 150, 220, '#3b3946', '#b9a684', 2, 3); for (const e of [1, -1]) b.put('piano.curtain', { x: x + c * e * 88 + s * 10, y: GROUND, z: z - s * e * 88 + c * 10, yaw, scale: [1.5 * e, 1.5, 1.6] }); b.box('metal', '#c4983d', { x: x + s * 16, y: GROUND + 342, z: z + c * 16, yaw }, 270, 5, 5); }
  shelf(b, { x: -40, y: GROUND, z: Z + D / 2 - 6, yaw: 180 }, 170, 280, 5, '#4a2c1c', ['#7c2f2b', '#2f4a5e', '#c08a3a', '#3f5a3a', '#6a3a55', '#d8c9a4']); b.put('piano.floorlamp', { x: -36, y: GROUND, z: 236, scale: 1.9 });
  // Beside the piano: gramophone, lamp, armchair.
  b.put('piano.table', { x: 296, y: GROUND, z: 6, scale: [1.25, 1.56, 1.25] }); b.live('piano.gramophone', { x: 296, y: GROUND + 100.6, z: 6, yaw: -96, scale: 1.12 }, (_, t, p) => { p.disc!.rotation.y = -t * 2.4; });
  for (const [x, z, k] of [[372, 74, 1.9], [390, -330, 1.8]] as const) b.put('piano.floorlamp', { x, y: GROUND, z, scale: k }); b.lamp({ x: 330, y: 60, z: 60, color: '#ffb866', power: 3, range: 120 }); b.lamp({ x: -60, y: 60, z: 120, color: '#ffb866', power: 3, range: 120 });
  b.put('piano.armchair', { x: 40, y: GROUND, z: 210, yaw: 190, scale: 1.4 }); b.put('piano.armchair', { x: -110, y: GROUND, z: 200, yaw: 160, scale: 1.4 });
  for (const [x, y, z, yaw, k] of [[-90, 90, Z - D / 2 + 5, 0, 1.6], [10, 70, Z - D / 2 + 5, 0, 1.1], [330, 90, Z - D / 2 + 5, 0, 1.5], [X + W / 2 - 5, 90, 130, -90, 1.6], [X + W / 2 - 5, 80, -270, -90, 1.5], [-190, 80, Z + D / 2 - 5, 180, 1.7], [120, 80, Z + D / 2 - 5, 180, 1.2], [250, 90, Z + D / 2 - 5, 180, 1.8]] as const) b.put('piano.frame', { x, y, z, yaw, scale: k });
}
