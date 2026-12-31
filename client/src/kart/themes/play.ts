/** Playroom Railway: a wooden toy railway on a braided rug, blocks, dominoes, a train that really drives, and a bright window. */
import { LAPS } from '../../../../shared/kart/tracks/index.ts';
import type { Builder, Theme } from '../view/api.ts';
import { bounds, face, group, heart, MUCH, roll, room, Spots, TRIM } from './dress.ts';

const T = LAPS.play!, u = T.at, FLOOR = -3.1, RAD = Math.PI / 180, PAINTS = ['#c23b2e', '#e6b02e', '#2f6da8', '#4f9150', '#dc7a2f', '#8f6f9c'];
/** The small railway: an oval that passes twice under the bridge. Half its width and length are those of the model play.railway. */
const RAIL = { x: 0, z: 0, rx: 46, rz: 56 }; let spots: Spots;
const at = (name: string, units: number, d: number): [number, number] => { const q = T.place(name, units, d); return [q[0], q[2]]; };

export const theme: Theme = {
  sets: ['play'],
  look: {
    sky: ['#f3e9d4', '#efdcb8', '#d9b98a'], fog: { color: '#ecd9b6', near: 240, far: 980 }, sun: { dir: [-0.62, 0.70, 0.36], color: '#ffedcc', power: 2.15 }, above: '#b9c8da', below: '#b98d5c', soft: 0.9, dust: { color: '#fff3d6', n: 70 },
  },
  road: {
    kind: 'wood', color: '#dbb077', side: '#b0824e', thick: 0.9, joints: 'rail', jointEvery: 15, kerb: { a: '#c23b2e', b: '#f1e8d6', kind: 'paint', every: 2.4, where: 'bends' }, verge: { kind: 'knit', color: '#6f9f9b' },
    barrier: { profile: [[0, -0.9], [0.95, -0.9], [0.95, 1.05], [0.75, 1.3], [0.2, 1.3], [0, 1.05]], kind: 'wood', color: '#c9985f', post: 'play.knob', step: 15, arrows: true },
    fence: { profile: [[0, -0.6], [1.3, -0.6], [1.55, 0.35], [1.0, 1.15], [0.35, 1.1], [0, 0.4]], kind: 'knit', color: '#c98a93', color2: '#e6d8bd', every: 3 },
  },
  build(b) { const [x, z] = at('bridge', 112, 0); RAIL.x = x - 32; RAIL.z = z + 14; spots = new Spots(b); ground(b); bridge(b); railway(b); places(b); crowd(b); rest(b); walls(b); },
  hazard(model, node, tick) {
    if (model === 'play.ball') roll(node, 1.7);
    // The clown looks at whoever comes, and nods.
    else if (model === 'play.jack') node.rotation.set(0.12 * Math.sin(tick * 0.16), (T.yaw('jack', 63) + 180) * RAD, 0.1 * Math.sin(tick * 0.11));
    else if (model === 'play.robot') {
      const [right, left, key] = node.children, was = node.userData.was as number | undefined, now = node.position.x, goes = was !== undefined && Math.abs(now - was) > 1e-4; node.userData.was = now;
      const a = goes ? Math.sin(tick * 0.2) * 0.5 : 0; if (right && left && key) { right.rotation.x = a; left.rotation.x = -a; key.rotation.z = -tick * 0.05; } if (goes) node.rotation.z = Math.sin(tick * 0.2) * 0.06;
    }
  },
};

function ground(b: Builder) {
  const r = bounds(b); for (const yaw of [0, 180]) b.put(TRIM ? 'play.rug' : 'play.rug_plain', { x: r.x, y: FLOOR + 0.1, z: r.z, yaw, scale: [(r.w + 150) / 100, 1, (r.d + 146) / 100] });
  // Low parts of the road are one thick piece of wood down to the rug; where the edge is soft the rug is pushed up against it.
  for (const [from, to] of [[u('robot2', 20), u('climb')]] as const) b.sweep({ from, to, side: 'both', only: 'wall', open: true, profile: [[0.6, -0.5], [0.6, -5.4]], kind: 'wood', color: '#b0824e' });
  b.sweep({ from: 0, to: b.track.def.road.pts.length - 0.01, side: 'both', only: 'verge', open: true, profile: [[0.9, -0.5], [2.0, -1.7], [7.5, -9]], kind: 'knit', color: '#5f8f94' });
  if (TRIM) b.sweep({ from: 0, to: b.track.def.road.pts.length - 0.01, side: 'both', only: 'verge', open: true, profile: [[1.5, -1.0], [2.5, -1.2], [3.0, -2.6]], kind: 'knit', color: '#d8b45c', color2: '#c8705a', every: 4 });
}
/** Arches carry the road where it lies high, but not on the rails or on the road below. */
function bridge(b: Builder) {
  const p = b.track.road; let k = 0;
  for (let s = p.sOf(u('castle', -4)); s < p.sOf(u('robot1', -2)); s += 14.6) {
    const q = p.point(s, 0), i = p.wrap(Math.round(s / p.step)), yaw = q.yaw / RAD; let ok = q.y > 2.2;
    for (const d of [-7.7, 0, 7.7]) { const x = q.x + p.rx[i]! * d, z = q.z + p.rz[i]! * d; if (!b.free(x, z, 3.4, -1, 1.5) || onRails(x, z, 6)) ok = false; }
    if (ok) { b.put(++k % 3 ? 'play.pier' : 'play.pier_b', { x: q.x, y: FLOOR, z: q.z, yaw, scale: [1, (q.y - 0.86 - Math.abs(p.ry[i]!) * 8 - FLOOR) / 10.1, 1] }); spots.keep(q.x, q.z, 9); }
  }
}
/** Is a place on the small railway, r units to each side? */
function onRails(x: number, z: number, r: number) { const a = Math.atan2((x - RAIL.x) / RAIL.rx, (z - RAIL.z) / RAIL.rz); return Math.hypot(x - RAIL.x - Math.sin(a) * RAIL.rx, z - RAIL.z - Math.cos(a) * RAIL.rz) < r; }
function railway(b: Builder) {
  const { x, z, rx, rz } = RAIL; b.put('play.railway', { x, y: FLOOR, z });
  // Even speed on an oval: a table of the way against the angle.
  const N = 180, way = new Float32Array(N + 1); for (let i = 0; i < N; i++) { const a = ((i + 0.5) / N) * Math.PI * 2; way[i + 1] = way[i]! + (Math.hypot(Math.cos(a) * rx, Math.sin(a) * rz) * Math.PI * 2) / N; }
  const len = way[N]!, angle = (s: number) => { s = ((s % len) + len) % len; let lo = 0, hi = N; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (way[m]! <= s) lo = m; else hi = m; } return ((lo + (s - way[lo]!) / (way[hi]! - way[lo]!)) / N) * Math.PI * 2; };
  b.live('play.train', { x, y: FLOOR + 1.25, z }, (_, t, p) => { for (let i = 0; i < 4; i++) { const n = p[`t${i}`]; if (!n) continue; const a = angle(t * 10 - (i ? 0.9 + i * 10 : 0)); n.position.set(Math.sin(a) * rx, 0.03 * Math.abs(Math.sin(t * 9 + i)), Math.cos(a) * rz); n.rotation.y = Math.atan2(Math.cos(a) * rx, -Math.sin(a) * rz); } });
  // A little town inside the oval, the station at its side towards the start.
  group(b, { x, y: FLOOR, z }, [['play.station', rx - 9, 24, 78], ['play.signal', rx - 8, 44, 70], ['play.house_a', -8, 26, 40, 1.1], ['play.house_b', 6, 32, 150, 1.1], ['play.house_a', -22, 12, 100, 1], ['play.house_b', -26, -4, 60, 1.05], ['play.house_a', -4, 8, 200, 1.2], ['play.tree_a', 8, 18, 0, 1.1], ['play.tree_b', 16, 30, 0, 1.1], ['play.tree_a', -16, 34, 0, 1.2], ['play.tree_b', -14, 20, 0, 1], ['play.tree_a', -32, 8, 0, 1], ['play.tree_b', -8, -6, 0, 1.2], ['play.tree_a', 20, 6, 0, 1.2], ['play.car', 10, 8, 130, 0.8], ['play.tree_b', 26, 12, 0, 1]]);
  spots.keep(x, z + 6, 50);
}

function places(b: Builder) {
  // The box in the middle of the first bend: the head swings on its spring.
  { const [x, z] = heart(T, 'jack', -40, 63); b.live('play.jackbox', { x, y: FLOOR, z, yaw: 215 }, (_, t, p) => { const h = 1 + 0.13 * Math.sin(t * 2.6), w = 0.11 * Math.sin(t * 1.7); if (p.spring) { p.spring.scale.y = h; p.spring.rotation.z = w; } if (p.head) { p.head.position.set(-Math.sin(w) * 12 * h, 19 + 12 * h * Math.cos(w), 0); p.head.rotation.z = w * 1.6; p.head.rotation.x = 0.08 * Math.sin(t * 2.1); } }); spots.keep(x, z, 26); group(b, { x, y: FLOOR, z }, [['play.abc_a', -19, -14, 20, 0.9], ['play.abc_b', -14, -21, 65, 0.9], ['play.skittle', 21, -10, 0, 1], ['play.skittle', 23, -3, 0, 1]]); }
  { const q = b.on(u('jack', 63), -4), p = b.track.road, i = p.wrap(Math.round(p.sOf(u('jack', 63)) / p.step)); b.put('play.hole', { ...q, y: q.y + 0.03, roll: -Math.asin(p.ry[i]!) / RAD, scale: 0.88 }); }
  // The castle stands across the road.
  { const q = b.on(u('castle', 26)); b.put('play.castle', { ...q, y: FLOOR + 3.8 }); spots.keep(q.x, q.z, 28); }
  // Dominoes: a standing row on the outside of the bend, then a row that falls over and gets up again.
  for (let k = 3; k < 44; k += 6.4) { const q = b.beside(u('domino', k), 'L', 6), h = Math.min(1.06, (q.y + 2.3 - FLOOR) / 12.6); b.put(`play.dom_${'rybg'[Math.round(k / 6.4) % 4]}`, { x: q.x, y: FLOOR, z: q.z, yaw: q.yaw, scale: [1, h, 1] }); spots.keep(q.x, q.z, 4); }
  { const q = b.beside(u('wedge', 1), 'L', 6.5); b.live('play.dominoes', { x: q.x, y: FLOOR, z: q.z, yaw: T.yaw('wedge', 10), scale: 0.95 }, (_, t, p) => { const c = t % 9; for (let i = 0; i < 8; i++) { const n = p[`d${i}`]; if (!n) continue; const a = Math.min(1, Math.max(0, (c - 2.5 - i * 0.17) / 0.55)), z = Math.min(1, Math.max(0, (c - 5.4 - (7 - i) * 0.12) / 0.7)); n.rotation.x = (i === 7 ? 1.5 : 1.17) * (a * a) * (1 - z * z * (3 - 2 * z)); } }); spots.keep(q.x, q.z - 18, 22); }
  // The tin robot watches his small brother.
  { const q = b.on(u('robot', 48), -27); b.live('play.bigrobot', { x: q.x, y: FLOOR, z: q.z, yaw: q.yaw + 206, scale: 1.25 }, (_, t, p) => { if (p.key) p.key.rotation.z = -t * 0.9; }); spots.keep(q.x, q.z, 13); }
  { const q = b.on(u('drum', 10), -33); b.put('play.drum', { x: q.x, y: FLOOR, z: q.z, yaw: 40, scale: 1.25 }); spots.keep(q.x, q.z, 14); }
  // Marble run in the big right bend.
  { const [x, z] = heart(T, 'marbles', 40, 39), yaw = 62, k = 1.12, P = [[13, 36], [-10, 31], [10, 24.5], [-10, 18], [12, 11.5]] as const, c = Math.cos(yaw * RAD), s = Math.sin(yaw * RAD); b.put('play.marblerun', { x, y: FLOOR, z, yaw, scale: k }); spots.keep(x, z, 22);
    for (let i = 0; i < 2; i++) b.live('play.marble', { x, y: FLOOR + 20, z, scale: k }, (n, t) => { const w = (t * 0.55 + i * 2) % 4, j = Math.floor(w), f = w - j, e = f * f * 0.45 + f * 0.55, A = P[j]!, B = P[j + 1]!, X = (A[0] + (B[0] - A[0]) * e) * k; n.position.set(x + c * X, FLOOR + (A[1] + (B[1] - A[1]) * e + 0.1) * k, z - s * X); n.rotation.z = -X / 1.4; }); }
  // Blocks: towers in and around the three quick bends.
  { const [x, z] = heart(T, 'blocks2', 30, 21); group(b, { x, y: FLOOR, z, yaw: 20 }, [['play.tower_c', 0, 0, 0, 1.05], ['play.tower_b', 13, 3, 20, 0.95], ['play.heap', -4, 11, 200, 0.8]]); spots.keep(x, z, 20); }
  { const [x, z] = heart(T, 'blocks1', -30, 10); group(b, { x, y: FLOOR, z: z - 6 }, [['play.tower_a', 0, 0, 10, 1.1], ['play.abc_c', 14, 6, 30, 1.1], ['play.abc_a', -14, 4, 70, 1.1]]); spots.keep(x, z - 6, 20); }
  { const [x, z] = heart(T, 'blocks3', -30, 10); group(b, { x, y: FLOOR, z: z - 5 }, [['play.tower_b', 0, 0, 0, 1.1], ['play.tower_a', 18, -6, -30, 1], ['play.heap', -14, -4, 0, 1]]); spots.keep(x, z - 5, 24); }
  // Cardboard tunnel with a string of lights.
  { const p = b.track.road, s0 = p.sOf(u('tunnel')), len = p.sOf(u('tunnel', -0.01)) - s0, q = b.on(u('tunnel', len / 2)); b.put('play.tunnel', { ...q, scale: [1, 1, (len - 1) / 44] }); b.lamp({ x: q.x, y: q.y + 8, z: q.z, color: '#ffc978', power: 3.2, range: 26 }); spots.keep(q.x, q.z, 24); }
  // The ball falls into one chute and comes out of the other.
  for (const d of [-13, 13]) { const q = b.on(u('last', 86), d); b.put('play.chute', { x: q.x, y: q.y - 0.12, z: q.z, yaw: q.yaw + (d > 0 ? 90 : -90) }); spots.keep(q.x, q.z, 9); }
  // In the last fast bends.
  { const [x, z] = heart(T, 'home', 38, 22); b.put('play.rings', { x: x - 4, y: FLOOR, z: z + 4, scale: 1.1 }); b.put('play.xylo', { x: x + 14, y: FLOOR, z: z + 10, yaw: 60, scale: 1.05 }); spots.keep(x, z, 24); }
  { const [x, z] = heart(T, 'swing1', -42, 15); b.live('play.top', { x: x + 2, y: FLOOR, z }, (n, t) => { n.rotation.set(0.12 * Math.sin(t * 1.3), t * 7, 0.12 * Math.cos(t * 1.3)); }); spots.keep(x, z, 12); }
  // Big toys at the edge of the rug: the teddy sits where the start straight ends.
  for (const [m, name, units, d, yaw, k, r] of [['play.teddy', 'jack', 32, 72, 166, 1.25, 26], ['play.toychest', 'start', 56, 62, 100, 1.1, 30], ['play.crayonbox', 'start', 88, 78, 120, 1.25, 14], ['play.duck', 'start', 22, 34, 60, 1.15, 14], ['play.storybook', 'jack', 50, 47, 176, 1.15, 28], ['play.bigball', 'jack', 96, 34, 0, 1.1, 13], ['play.abacus', 'castle', 40, -34, -62, 1.25, 16], ['play.rings', 'castle', 2, -36, 0, 1, 10], ['play.storybook', 'robot1', 20, 40, 60, 1.1, 26], ['play.toychest', 'last', 40, -52, -62, 1, 28], ['play.duck', 'last', 104, -30, -120, 1.1, 14], ['play.abacus', 'last', 24, 44, 60, 1.3, 18], ['play.crayonbox', 'wedge', 20, 40, 130, 1.2, 14], ['play.bigball', 'home', 34, -40, 0, 1, 13], ['play.storybook', 'marbles', 22, -46, 72, 1.1, 26]] as const) {
    const [x, z] = at(name, units, d); b.put(m, { x, y: FLOOR, z, yaw, scale: k }); spots.keep(x, z, r);
  }
  // A wooden plane on a thread.
  { const [x, z] = at('start', 40, -44); b.live('play.plane', { x, y: 46, z }, (n, t, p) => { n.rotation.y = -t * 0.42; if (p.prop) p.prop.rotation.z = t * 22; }); }
}
function crowd(b: Builder) {
  for (const [n, s, m] of [[u('last', -30), 'R', 'play.pegs'], [u('last', -11), 'L', 'common.stand'], [u('start', 14), 'R', 'play.pegs'], [u('start', 14), 'L', 'common.stand_b'], [u('start', 32), 'L', 'play.pegs'], [u('castle', 4), 'L', 'play.pegs'], [u('tunnel', -4), 'R', 'common.stand'], [u('last', 44), 'R', 'play.pegs'], [u('robot', 18), 'R', 'common.stand_b']] as const) { const q = b.beside(n, s, 6.4); if (!spots.ok(q.x, q.z, 5, 3)) continue; face(b, m, n, s, 6.4, FLOOR, 0, 1.15); spots.keep(q.x, q.z, 9); }
  for (const [n, m] of [[u('start', 24), 'common.bunting'], [u('last', 26), 'common.lights']] as const) { const q = b.on(n); b.put(m, { ...q, y: q.y + 11.8, scale: 1.45 }); for (const d of [-10.4, 10.4]) { const p = b.on(n, d); b.put('play.crayon', { x: p.x, y: FLOOR + 7.6, z: p.z, pitch: -90, tint: d < 0 ? '#c23b2e' : '#2f6da8', scale: [0.72, 0.72, 1.05] }); spots.keep(p.x, p.z, 3); } }
}
/** Small toys everywhere else, on the rug and on the floor around it. */
function rest(b: Builder) {
  const r = bounds(b), lying = (x: number, z: number, k: number) => b.put(`play.dom_${'rybg'[k % 4]}`, { x, y: FLOOR + 1.1, z, yaw: b.rnd() * 360, pitch: 90 });
  for (const [name, units, d] of [['home', 10, -17], ['home', 16, -21], ['swing2', 12, -20], ['last', 60, -17], ['last', 66, -20], ['start', 70, -16], ['castle', 10, 18]] as const) { const [x, z] = at(name, units, d); if (spots.ok(x, z, 4, 4)) { lying(x, z, units); spots.keep(x, z, 6); } }
  const area = { x0: r.x0 - 40, x1: r.x1 + 40, z0: r.z0 - 40, z1: r.z1 + 40, y: FLOOR };
  spots.fill({ ...area, step: 34, chance: TRIM ? 0.8 : 0.55 }, [['play.tower_a', 9, 0.9, 12], ['play.heap', 11, 0.9], ['play.tower_b', 6, 0.9, 12], ['play.abc_a', 6, 1.2], ['play.tower_c', 10, 0.85, 12], ['play.car', 7, 1.2], ['play.heap', 11, 0.8], ['play.abc_c', 6, 1.2], ['play.skittle', 3, 1.1], ['play.abc_b', 6, 1.2]]);
  for (let i = 0; i < 46 * MUCH; i++) { const x = area.x0 + b.rnd() * (area.x1 - area.x0), z = area.z0 + b.rnd() * (area.z1 - area.z0), k = i % 3; if (!spots.ok(x, z, k ? 3 : 12, k ? 5 : 15)) continue; if (k === 0) b.put('play.crayon', { x, y: FLOOR, z, yaw: b.rnd() * 360, tint: PAINTS[i % 6] }); else if (k === 1) b.put('play.marble', { x, y: FLOOR + 1.9, z, scale: 1.5, yaw: i * 50 }); else b.put('play.skittle', { x, y: FLOOR, z }); spots.keep(x, z, 3); }
}
function walls(b: Builder) {
  const r = bounds(b), W = r.w + 520, D = r.d + 480, F = FLOOR - 0.7; room(b, { x: r.x, z: r.z, w: W, d: D, h: 330, floor: F, wall: '#e9d3a2', low: '#efe5d0', ground: '#c08c56', ledge: '#f6eddc' });
  const X0 = r.x - W / 2, X1 = r.x + W / 2, Z0 = r.z - D / 2, Z1 = r.z + D / 2;
  for (const [x, z, yaw, k] of [[X0 + 5, r.z + 120, 90, 1.25], [X0 + 5, r.z - 130, 90, 1.25], [r.x - 60, Z1 - 5, 180, 1.2]] as const) b.put('play.window', { x, y: F + 40, z, yaw, scale: k });
  for (const [x, z, yaw, all] of [[r.x + 130, Z1 - 18, 180, 1], [r.x + 20, Z0 + 18, 0, 1], [r.x - 150, Z0 + 18, 0, 0], [X1 - 18, r.z + 60, -90, 0], [X1 - 18, r.z - 110, -90, 1]] as const) if (all || TRIM) b.put('play.shelf', { x, y: F, z, yaw, scale: 1.35 });
  for (const [m, x, z, yaw, k] of [['common.books_a', r.x + 60, Z1 - 60, 170, 1.6], ['common.books_b', X1 - 60, r.z - 20, 80, 1.6], ['play.bigball', r.x + 210, r.z + 230, 0, 2], ['play.bigball', X0 + 90, r.z - 10, 40, 1.8], ['common.books_c', X0 + 80, r.z + 240, 60, 1.8]] as const) b.put(m, { x, y: F + (m === 'play.bigball' ? 11 * k : 0), z, yaw, scale: k });
}
