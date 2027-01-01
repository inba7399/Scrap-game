/** The arcade at night: dark walls, neon, a patterned carpet. */
import type { Kind } from '../view/kinds.ts';
import type { At, Builder, Color, World } from '../view/api.ts';
import * as THREE from 'three';
import type { HazardDef } from '../../../../shared/kart/track.ts';
import { STRIKE } from '../../../../shared/kart/track.ts';
import { FLOOR, PROPS } from '../../../../shared/kart/tracks/rooms.ts';

/** What carries a road says so (see pile in rooms.ts). */ const CARRY = 'carries the road'; let track = '', snap: HazardDef | null = null;
const P = '#7a24a8', U = '#2743b8', R = '#b0242e', G = '#1d8a68', O = '#cc7420', B = '#1b7fb4', K = '#a3206c', S = '#4a4f68', PINK = '#ff5ab4', CYAN = '#4ae0ff', GOLD = '#ffc83c', LIME = '#a8ff5a', VIO = '#b47aff', NEON: Record<string, Color> = { [PINK]: '#e02478', [CYAN]: '#1c9ee0', [VIO]: '#7c34e0' };
/** A machine: coloured body, bright edges, the lit name, the picture that runs and the print on its sides are models of their own, so that no two look the same. kind: 0 old upright, 1 round with lit edges, 2 racer with a seat, 3 claw machine. */
const machine = (b: Builder, kind: number, x: number, z: number, yaw: number, n: number, body: Color, edge: Color, wide = 1, deep = 1) => {
  const a = (yaw * Math.PI) / 180, s = Math.sin(a), c = Math.cos(a), at = (dx = 0, dy = 0, dz = 0) => ({ x: x + dx * c + dz * s, y: FLOOR + dy, z: z - dx * s + dz * c, yaw, scale: [wide, 1, deep] as [number, number, number] }), id = kind === 3 ? 'crane0' : `cab${kind}`;
  b.put(`arcade.${id}`, { ...at(), tint: body }); b.put(`arcade.${id}t`, { ...at(), tint: edge }); b.put(`arcade.${id}x`, at()); if (kind === 3) return;
  b.put(`arcade.name${n % 8}`, at(0, 0, (kind === 2 ? -7.3 : 0) * deep)); b.put(`arcade.scr${(n * 5) % 6}`, kind === 2 ? { ...at(0, 45.75, -3.1 * deep), pitch: -6.3, scale: 1.1 } : { ...at(0, 49.1, 1.5 * deep), pitch: -18.7, scale: 1.1 }); if (kind !== 2) b.put(`arcade.art${n % 3}`, at());
};

/* ---------- the dinosaur ---------- */
/** Its middle in the room. Its skin is one soft piece that is bent along a line from the hips to the head: at rest, drawn back, and stretched out over the track. The first line is the one it was modelled with (SPINE in art/kart/arcade/rex.py). */
const REX = [-45, FLOOR, -90] as const, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), BALL = V(-19, 53, 6), LINE = [V(5, 30, 0), V(-3.5, 34.5, 0.4), V(-9.5, 42, 1.4), V(-9, 49.5, 2.4), V(-6, 55, 3)], BACK = [LINE[0]!, V(-2, 34.5, 0.4), V(-6, 43.5, 1.4), V(-4, 51, 2.6)], OUT = [LINE[0]!, V(-8.5, 34, 0.5), V(-21, 33.5, 1), V(-33, 27.5, 1.6)], N = 48, clamp = (v: number) => Math.max(0, Math.min(1, v)), soft = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const frames = () => Array.from({ length: N + 1 }, () => ({ p: V(0, 0, 0), t: V(0, 0, 0), n: V(0, 0, 0), s: V(0, 0, 0) })), Z = V(0, 0, 1);
/** A soft curve through the points, the same as curve() in the modelling kit, with three directions at each place. Gives its length. */
function along(P: THREE.Vector3[], to: ReturnType<typeof frames>): number {
  const m = P.length - 1, at = (i: number, k: 'x' | 'y' | 'z') => (i < 0 ? 2 * P[0]![k] - P[1]![k] : i > m ? 2 * P[m]![k] - P[m - 1]![k] : P[i]![k]); let L = 0;
  for (let j = 0; j <= N; j++) { const q = (j / N) * m, i = Math.min(m - 1, Math.floor(q)), u = q - i; for (const k of ['x', 'y', 'z'] as const) { const a = at(i - 1, k), b = at(i, k), c = at(i + 1, k), d = at(i + 2, k); to[j]!.p[k] = 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u); } if (j) L += to[j]!.p.distanceTo(to[j - 1]!.p); }
  for (let j = 0; j <= N; j++) { const f = to[j]!; f.t.copy(to[Math.min(N, j + 1)]!.p).sub(to[Math.max(0, j - 1)]!.p).normalize(); f.n.crossVectors(Z, f.t).normalize(); f.s.crossVectors(f.t, f.n); } return L;
}
/** Gives a function that puts the figure into a pose. ball: middle of its muzzle; b: 0 at rest, below: drawn back, 1: struck; s: seconds until it is at rest again. */
function dinosaur(parts: Record<string, THREE.Object3D>) {
  const mesh = parts.body!.children[0] as THREE.Mesh, g = mesh.geometry, pos = g.getAttribute('position') as THREE.BufferAttribute, nor = g.getAttribute('normal') as THREE.BufferAttribute, P = pos.array as Float32Array, D = nor.array as Int8Array, rest = frames(), now = frames(), L0 = along(LINE, rest), v = V(0, 0, 0), ids: number[] = [], own: number[] = []; if (parts.far) parts.far.visible = false;
  // Each point remembers where it lies beside the line. What belongs to hips and tail stays.
  for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); let k = 0, d = 1e9; for (let j = 0; j <= N; j++) { const e = v.distanceToSquared(rest[j]!.p); if (e < d) { d = e; k = j; } } const w = soft(0.05, 0.36, k / N); if (w <= 0) continue; const f = rest[k]!; v.sub(f.p); const a = [v.dot(f.t), v.dot(f.n), v.dot(f.s)]; v.set(D[i * 4]! / 127, D[i * 4 + 1]! / 127, D[i * 4 + 2]! / 127); ids.push(i, k); own.push(w, a[0]!, a[1]!, a[2]!, v.dot(f.t), v.dot(f.n), v.dot(f.s), P[i * 3]!, P[i * 3 + 1]!, P[i * 3 + 2]!, v.x, v.y, v.z); }
  for (const o of [mesh, parts.head!.children[0] as THREE.Mesh, parts.jaw!.children[0] as THREE.Mesh]) { o.geometry.computeBoundingSphere(); o.geometry.boundingSphere!.radius += o === mesh ? 34 : 2; } pos.setUsage(THREE.DynamicDrawUsage); nor.setUsage(THREE.DynamicDrawUsage);
  const line = [LINE[0]!, V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)], arm = BALL.clone().sub(LINE[4]!), axis = V(0, 0, 0), q = new THREE.Quaternion(), r = new THREE.Quaternion(), jaw = parts.jaw!.position.clone().sub(LINE[4]!), UP = V(0, 1, 0);
  return (ball: THREE.Vector3, b: number, s: number, t: number) => {
    // At rest it looks around, breathes, and roars once.
    const calm = clamp(1 - Math.abs(b) * 7), roar = calm * soft(4.5, 4.1, s) * soft(3.0, 3.4, s), hit = clamp(b), turn = calm * (1 - roar) * 0.26 * Math.sin(t * 0.9) - 0.23 * hit, nod = b < 0 ? b * 4.2 : 0.8 * soft(0, 0.9, b) - 0.5 * roar + calm * 0.05 * Math.sin(t * 1.3), S = STRIKE, d = s - S.up - S.lie;
    const open = s < S.up ? -0.2 + 0.2 * soft(S.up * 0.5, 0, s) : d < 0 ? -0.24 + 0.05 * Math.sin(t * 34) * soft(-S.lie, 0, d) : d < S.down ? 0.46 - 0.70 * soft(S.down * 0.3, 0, d) : d < S.down + S.back ? 0.46 * soft(S.down + S.back, S.down + S.back * 0.4, d) : 0.05 * Math.sin(t * 1.7) + 0.42 * roar + roar * 0.06 * Math.sin(t * 41);
    v.copy(arm).applyAxisAngle(UP, turn); axis.set(v.z, 0, -v.x).normalize(); q.setFromAxisAngle(axis, nod).multiply(r.setFromAxisAngle(UP, turn)); line[4]!.copy(ball).sub(v.copy(arm).applyQuaternion(q)); if (calm > 0) { v.copy(LINE[4]!); v.y += 0.35 * Math.sin(t * 1.8) + roar * 1.6; line[4]!.lerp(v, calm * (1 - hit)); }
    for (let i = 1; i < 4; i++) { const p = line[i]!.copy(LINE[i]!); if (b < 0) p.lerp(BACK[i]!, -b / 0.15); else p.lerp(OUT[i]!, hit); p.y += 3.2 * Math.sin(Math.PI * hit) * (i / 3) + calm * 0.2 * i * Math.sin(t * 1.8 - 0.5); }
    const thin = Math.max(0.74, Math.min(1.06, Math.sqrt(L0 / along(line, now))));
    for (let i = 0, o = 0; i < ids.length; i += 2, o += 13) { const k = ids[i]!, f = now[ids[i + 1]!]!, w = own[o]!, u = 1 - w, a = own[o + 1]!, m = own[o + 2]! * thin, c = own[o + 3]! * thin, x = own[o + 4]!, y = own[o + 5]!, z = own[o + 6]!;
      P[k * 3] = u * own[o + 7]! + w * (f.p.x + f.t.x * a + f.n.x * m + f.s.x * c); P[k * 3 + 1] = u * own[o + 8]! + w * (f.p.y + f.t.y * a + f.n.y * m + f.s.y * c); P[k * 3 + 2] = u * own[o + 9]! + w * (f.p.z + f.t.z * a + f.n.z * m + f.s.z * c);
      D[k * 4] = 126 * (u * own[o + 10]! + w * (f.t.x * x + f.n.x * y + f.s.x * z)); D[k * 4 + 1] = 126 * (u * own[o + 11]! + w * (f.t.y * x + f.n.y * y + f.s.y * z)); D[k * 4 + 2] = 126 * (u * own[o + 12]! + w * (f.t.z * x + f.n.z * y + f.s.z * z)); }
    pos.needsUpdate = nor.needsUpdate = true; parts.head!.position.copy(line[4]!); parts.head!.quaternion.copy(q); parts.jaw!.position.copy(jaw).applyQuaternion(q).add(line[4]!); parts.jaw!.quaternion.setFromAxisAngle(axis, open).multiply(q);
  };
}
/** Poses already made, by the node of the figure. */ const figures = new WeakMap<THREE.Object3D, ReturnType<typeof dinosaur>>(), ball = V(0, 0, 0);
function pose(node: THREE.Object3D, parts: Record<string, THREE.Object3D>, b: number, s: number, t: number) { let f = figures.get(node); if (!f) figures.set(node, (f = dinosaur(parts))); f(ball, b, s, t); }
export const world: World = {
  sets: ['arcade'], look: {
    sky: ['#1a1230', '#2a1c48', '#120d22'], fog: { color: '#2a2148', near: 130, far: 760 }, sun: { dir: [-0.3, 0.9, 0.35], color: '#ffe2c8', power: 1.65 }, above: '#6f66b0', below: '#5a3f78', soft: 0.95, dust: { color: '#d8c8ff', n: 30 },
    room: { x: [-280, 280], y: [-3, 125], z: [-220, 220], floor: '#1c1830', wall: '#2c2450', ceiling: '#26233a', stuff: { color: '#141126', height: 74 }, lights: [
      { on: 'top', at: [-80, -40], size: [70, 30], color: '#fff2e0', power: 5, soft: 4 }, { on: 'top', at: [70, 60], size: [70, 30], color: '#fff2e0', power: 5, soft: 4 }, { on: 'top', at: [-60, 120], size: [70, 30], color: '#e8e4ff', power: 4, soft: 4 },
      { on: '-z', at: [0, 96], size: [420, 3], color: '#ff3c9a', power: 7, soft: 2 }, { on: '-x', at: [0, 96], size: [320, 3], color: '#28d8ff', power: 7, soft: 2 }, { on: '+x', at: [0, 96], size: [320, 3], color: '#ff3c9a', power: 7, soft: 2 }, { on: '+z', at: [0, 96], size: [420, 3], color: '#28d8ff', power: 7, soft: 2 },
      { on: '-z', at: [-15, 46], size: [180, 20], color: '#7fb4ff', power: 1.8, soft: 8 }, { on: '-x', at: [-80, 46], size: [150, 20], color: '#9affc8', power: 1.6, soft: 8 }, { on: '-z', at: [170, 52], size: [90, 24], color: '#8ab8ff', power: 2.6, soft: 6 }, { on: '+z', at: [0, 46], size: [240, 20], color: '#ffa0d8', power: 1.5, soft: 8 }] },
  },
  build(b) {
    const id = b.track.def.id, put = (m: string, x: number, y: number, z: number, yaw = 0, o: Partial<At> = {}) => b.put(`arcade.${m}`, { x, y: FLOOR + y, z, yaw, ...o }); track = id;
    put('shell', 0, 0, 0, 0, { shadow: false });
    // Neon around the hall, two lines one above the other. Its light on the walls is painted into the model of the hall.
    for (const [side, up, low] of [['-z', PINK, CYAN], ['+z', CYAN, PINK], ['-x', CYAN, VIO], ['+x', PINK, CYAN]] as const) for (const [y, c] of [[95, up], [86, low]] as const) { const along = side[1] === 'z', g = side[0] === '-' ? -1 : 1, L = along ? 544 : 424; b.box('glow', NEON[c]!, { x: along ? 0 : g * 274.4, y: FLOOR + y - 0.6, z: along ? g * 214.4 : 0, shadow: false }, along ? L : 1.1, 1.2, along ? 1.1 : L); }
    for (const [x, z, color] of [[-240, -60, '#28d8ff'], [0, -190, '#ff3c9a'], [150, -150, '#8a7cff'], [0, 190, '#28d8ff'], [240, 60, '#ff3c9a'], [-200, 120, '#b45cff']] as const) b.lamp({ x, y: 60, z, color, power: 1.1, range: 130 });
    // The machines: at the back wall, at the left wall, back to back in the middle, and with the photo booth at the front wall.
    [[0, P, GOLD], [1, U, CYAN], [0, R, GOLD], [3, K, PINK], [0, G, LIME], [1, P, PINK]].forEach(([k, c, e], i) => machine(b, k as number, -15 + (i - 2.5) * 31.67, -200.5, 0, i, c as Color, e as Color, 1.03, 1.1));
    [[1, G, LIME], [0, O, CYAN], [2, R, GOLD], [0, U, PINK], [3, B, CYAN]].forEach(([k, c, e], i) => machine(b, k as number, -260.5, -80 + (i - 2) * 31.2, 90, i + 3, c as Color, e as Color, 1.02, 1.1));
    [[0, B, GOLD], [1, K, CYAN], [0, P, LIME]].forEach(([k, c, e], i) => machine(b, k as number, 62 + (i - 1) * 30, 110, 0, i + 2, c as Color, e as Color)); [[0, R, CYAN], [0, G, GOLD], [1, U, PINK]].forEach(([k, c, e], i) => machine(b, k as number, 62 + (i - 1) * 30, 80, 180, i + 5, c as Color, e as Color));
    let x = -130; for (const [k, w, c, e] of [[3, 32, U, CYAN], [3, 32, K, GOLD], [0, 30, G, GOLD], [1, 30, R, CYAN], [9, 44, S, S], [2, 30, B, GOLD], [2, 30, O, CYAN], [3, 32, P, LIME]] as [number, number, Color, Color][]) { if (k === 9) put('booth', x + w / 2, 0, 202, 180); else machine(b, k, x + w / 2, 202, 180, Math.round(x / 7) + 30, c, e, k === 3 ? 1.06 : 1, 1.06); x += w; }
    // More of them in the corners and at the right wall, beside the lanes.
    for (const [k, px, pz, yaw, c, e] of [[3, -218, -200, 0, R, GOLD], [3, -186, -200, 0, B, PINK], [3, -154, -200, 0, O, CYAN], [2, -212, 203, 180, P, CYAN], [2, -243, 203, 180, G, GOLD], [0, 263, -150, -90, K, GOLD], [1, 263, -119, -90, B, LIME], [0, 263, -88, -90, O, CYAN], [3, 263, -57, -90, P, PINK], [3, 262, 197, -90, O, CYAN], [0, 222, 203, 180, P, GOLD], [1, 191, 203, 180, B, PINK], [2, 160, 203, 180, R, CYAN]] as [number, number, number, number, Color, Color][]) machine(b, k, px, pz, yaw, Math.abs(Math.round(px + pz)), c, e);
    put('lanes', 170, 0, -35); put('pit', 170, 0, -185); put('strike', 147, 84, -190.5, 0, { scale: 0.86 }); put('hockey', -145, 0, 80); put('bigclaw', -66, 0, 80); put('bar', 256, 0, 110, -90); for (let i = 0; i < 6; i++) put('stool', 231.5, 0, 58 + i * 21, i * 37);
    // Pins on the middle lane only: the other two are roads.
    for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) put('lanepin', 169 + (i - r / 2) * 5.2, 1, -160 - r * 4.4);
    // Giant pins and balls where no track runs.
    for (const [px, pz, yaw] of [[50, -84, 0], [64, -74, 0], [67, -92, 0]] as const) put('bigpin', px, 0, pz, yaw); put('bigpin', 36, 4.2, -62, 70, { pitch: 90 }); put('bowl', 88, 9, -78, 40, { scale: 4.5, tint: '#c8ffff' }); put('bowl', 82, 7.5, -100, 200, { scale: 3.75 });
    // Signs.
    for (const [m, px, y, pz, yaw, k, c, r] of [['sign0', -15, 103, -212.5, 0, 1, '#a050ff', 60], ['sign1', -272.5, 96, -80, 90, 1, '#ff50a0', 50], ['sign2', 272.5, 108, 110, -90, 1, '#ff5090', 46], ['sign3', -52, 102, 212.5, 180, 1, '#40b0ff', 46], ['sign4', -186, 96, -213.5, 0, 1.3, '#60c0ff', 34], ['sign4', 170, 84, 213.5, 180, 1.5, '#60c0ff', 36], ['sign5', 273.5, 66, 5, -90, 1.3, '#50b0ff', 34], ['sign5', -273.5, 70, 110, 90, 1.5, '#ff70b0', 36]] as const) { put(m, px, y, pz, yaw, { scale: k, shadow: false }); b.halo({ x: px * 0.985, y: FLOOR + y, z: pz * 0.985, color: c, r, power: 0.10 }); } b.halo({ x: 147, y: 80, z: -184, color: '#ff3080', r: 48, power: 0.14 });
    // Where no track runs along below it, the dinosaur only looks around, and roars from time to time.
    snap = (b.track.def.hazards ?? []).find((h) => h.model === 'arcade.rex') ?? null; if (!snap) b.live('arcade.rex', { x: REX[0], y: REX[1], z: REX[2] }, (node, t, parts) => { ball.copy(BALL); pose(node, parts, 0, 8 - (t % 8), t); });
    for (const q of PROPS[id] ?? []) {
      const base = (q.base ?? FLOOR) - FLOOR, top = q.top - FLOOR, yaw = q.turn ?? 0;
      if (q.glow) { put('post', q.x, base, q.z, 0, { scale: [1, top - base - 5.7, 1] }); put('arrow', q.x, top - 5.9, q.z); b.halo({ x: q.x, y: q.top - 3, z: q.z, color: q.glow, r: 9, power: 1.1 }); b.lamp({ x: q.x, y: q.top - 3, z: q.z, color: q.glow, power: 2.2, range: 26 }); }
      else if (q.use === CARRY) { const n = Math.max(1, Math.round(top / 8)); for (let i = 0; i < n; i++) put('crate', q.x, (top / n) * i, q.z, yaw, { scale: [q.w / 13, top / n / 8, q.d / 13], tint: [R, U, G, '#d8a020', P][(i * 2 + Math.round(Math.abs(q.x))) % 5]! }); }
      else put({ return: 'hood', curtain2: 'curtain' }[q.id] ?? q.id, q.x, base, q.z, yaw);
    }
    for (const h of b.track.def.hazards ?? []) if (h.model === 'arcade.disco' && h.kind !== 'move' && h.kind !== 'roll') put('motor', h.x, h.y - FLOOR, h.z);
  },
  hazard(model, node, tick, parts, q) {
    if (model === 'arcade.rex') { const c = tick / 60 / snap!.period + (snap!.phase ?? 0); ball.set(q.x - REX[0], q.y - REX[1], q.z - REX[2]); node.position.set(...REX); node.rotation.set(0, 0, 0); pose(node, parts, q.b, (1 - c + Math.floor(c)) * snap!.period, tick / 60); return; }
    if (model === 'arcade.bowl') node.scale.setScalar(track === 'neon' ? 0.95 : 1.1); else if (model === 'arcade.disco') parts.ball!.rotation.y = tick * 0.03;
  },
};
