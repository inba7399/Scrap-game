/** The four people. Big round heads that look up a little, because the camera looks down on them. */
import { Clay, darker, fabric, ink, lighter, mix, smooth, spline, type Dye, type Ink, type Skin, type V2, type V3 } from './clay.ts';
import { ARM_L, ARM_R, BODY, FROWN, HAIR, HEAD, HIP, LAUGH, LEG_L, LEG_R, SHOULDER } from './rig.ts';

const WHITE = ink('#fbfbf7', 0.5), EYE = ink('#1d110e', 0.2), SHINE = ink('#ffffff', 0.2), GOLD = ink('#ffc73a', 0.3);
/** Middle of the head, and how far it is turned up (degrees). */
const TOP = 0.85, UP = -17;
/** The head: an egg with full cheeks and a small chin. */
const skull = (x = 0.262, y = 0.258, z = 0.245): Skin => (yaw, lat) => {
  const a = yaw * Math.PI / 180, b = lat * Math.PI / 180, c = Math.cos(b), s = Math.sin(b), low = smooth(-0.15, -1, s), k = 1 - 0.13 * low + 0.03 * smooth(0.15, -0.35, s) * smooth(-0.9, -0.3, s), front = Math.max(0, Math.cos(a));
  return [Math.sin(a) * c * x * k, s * y * (1 - 0.03 * low), Math.cos(a) * c * z * k + 0.02 * low * front * c];
};
/** Points given as [degrees to the side, height in degrees], the same on both sides of the face. */
const edge = (pts: readonly V2[]) => { const at = (a: number) => { for (let i = 1; i < pts.length; i++) if (a <= pts[i]![0]) { const p = pts[i - 1]!, q = pts[i]!; return p[1] + (q[1] - p[1]) * smooth(p[0], q[0], a); } return pts[pts.length - 1]![1]; }; return (yaw: number) => at(Math.abs(((yaw + 540) % 360) - 180)); };
/** Hair or a cap: a thick shell on the head, from an edge up to the top. puff: how far it stands off there. */
function shell(c: Clay, on: Skin, from: (yaw: number) => number, puff: (yaw: number, lat: number, v: number) => number, dye: Dye, nu = 30, nv = 9) {
  return c.skin(Math.round(nu * c.fine), Math.round(nv * c.fine), true, (u, v) => { const yaw = u * 360, w = v ** 1.25, a = from(yaw), lat = a + (90 - a) * w, p = on(yaw, lat), r = Math.hypot(...p), k = 1 + (puff(yaw > 180 ? yaw - 360 : yaw, lat, w) * Math.sqrt(1 - (1 - Math.min(1, v / 0.14)) ** 2) - (v === 0 ? 0.012 : 0)) / r; return [p[0] * k, p[1] * k, p[2] * k]; }, dye);
}
/** A lock of hair that lies on the head: [yaw, lat, distance, thickness]. */
const lock = (c: Clay, on: Skin, pts: readonly (readonly [number, number, number, number])[], dye: Dye, flat = 0.55, nu = 6) => c.tube(pts.map(([y, l, d]): V3 => { const p = on(y, l), k = 1 + d / Math.hypot(...p); return [p[0] * k, p[1] * k, p[2] * k]; }), pts.map((q) => q[3]), dye, { nu, steps: 2, flat, up: on(pts[0]![0], pts[0]![1]) });
/** Hair with a warm brown shine in a broad ring around the head, in soft strands. */
const strands = (hair: Ink, shine: Ink): Dye => (x, y, z, u) => mix(hair, shine, smooth(0.02, 0.15, y) * smooth(0.3, 0.2, y) * (0.55 + 0.45 * Math.sin(u * 44)) * smooth(0.02, 0.12, Math.hypot(x, z)));

interface Face { skin: Ink; brow: Ink; lash?: boolean; mouth?: 'smile' | 'grin'; cheek?: Ink; browUp?: number }
function face(c: Clay, H: Skin, f: Face) {
  const line = mix(f.skin, ink('#7c2f22', 0.5), 0.72), cheek = f.cheek ?? mix(f.skin, ink('#f26a5a', 0.55), 0.42);
  c.skin(Math.round(20 * c.fine), Math.round(11 * c.fine), false, (u, v) => H(u * 250 - 125, v * 135 - 90), f.skin);
  for (const s of [-1, 1]) {
    c.ball([s * 0.256, -0.035, -0.012], [0.036, 0.052, 0.034], f.skin, { nu: 9, nv: 6 }); c.ball([s * 0.272, -0.035, 0.012], [0.018, 0.03, 0.014], mix(f.skin, line, 0.35), { nu: 7, nv: 4 });
    c.spot(H, s * 35, -18, 12, 8, (_x, _y, _z, _u, v) => mix(f.skin, cheek, smooth(0, 0.9, v)), { rings: 2, lift: 0.0025 });
    c.spot(H, s * 20.5, -1, 7.6, 11.2, EYE, { lift: 0.006, nu: 16 }); c.spot(H, s * 20.5 - 2.3, 3.4, 2.7, 3.4, SHINE, { lift: 0.0085, nu: 9 }); c.spot(H, s * 20.5 + 2.4, -5.2, 1.5, 1.8, SHINE, { lift: 0.0085, nu: 7 });
    const b = f.browUp ?? 0; c.line(H, [[s * 11.5, 15.5 + b, 1.5], [s * 20, 18.5 + b, 2], [s * 30, 15 + b, 1]].map((q): V3 => [q[0]!, q[1]!, q[2]!]).sort((p, q) => p[0] - q[0]), f.brow, { lift: 0.006 });
    if (f.lash) c.line(H, [[s * 13.5, 6.5, 0.8], [s * 21, 11, 1.5], [s * 30.5, 6.5, 1.1], [s * 33.5, 9.5, 0.4]].map((q): V3 => [q[0]!, q[1]!, q[2]!]).sort((p, q) => p[0] - q[0]), EYE, { lift: 0.0095 });
  }
  const n = H(0, -10); c.ball([0, n[1], n[2] - 0.006], [0.021, 0.017, 0.021], mix(f.skin, line, 0.13), { nu: 8, nv: 5 });
  if (f.mouth === 'grin') laugh(c, H, 9.5, 9, 0.005); else { const w = 10; c.line(H, [[-w, -22, 0.8], [-w * 0.55, -25, 1.25], [0, -26, 1.35], [w * 0.55, -25, 1.25], [w, -22, 0.8]], line, { lift: 0.005, steps: 2 }); }
  // The mouths for joy and for sorrow; the second one covers the usual one with skin.
  c.bone = LAUGH; laugh(c, H, 12.5, 14, 0.0105); c.bone = FROWN; c.spot(H, 0, -24, 13.5, 8, f.skin, { lift: 0.0105, nu: 12 }); c.line(H, [[-8.5, -28, 0.8], [-4.5, -25, 1.2], [0, -24, 1.3], [4.5, -25, 1.2], [8.5, -28, 0.8]], line, { lift: 0.0135, steps: 2 }); c.bone = HEAD;
}
/** An open, laughing mouth: teeth above, tongue below. w, deep: in degrees. */
function laugh(c: Clay, H: Skin, w: number, deep: number, lift: number) {
  const part = (a: number, top: number, low: (t: number) => number, dye: Ink, by: number) => c.skin(Math.round(10 * c.fine), 1, false, (u, v) => { const t = u * 2 - 1, y = -19.5 - 1.5 * (1 - t * t) - top, p = H(t * a, y + (1 - v) * low(t)), k = 1 + (lift + by) / 0.25; return [p[0] * k, p[1] * k, p[2] * k]; }, dye), bow = (t: number) => -Math.sqrt(Math.max(0, 1 - t * t));
  part(w, 0, (t) => deep * bow(t), ink('#7e2420', 0.5), 0); part(w * 0.86, 0.6, (t) => deep * 0.3 * bow(t * 0.8), WHITE, 0.002); c.spot(H, 0, -19.5 - deep * 0.8, w * 0.5, deep * 0.22, ink('#f0796f', 0.45), { lift: lift + 0.003, nu: 10 });
}
/** Darkness under the head, between the arms and the body, between the legs. */
const SHADE = [[0, TOP - 0.04, 0.02, 0.25, 0.5], [0, 0.4, 0, 0.13, 0.3], [0.08, 0.14, 0, 0.07, 0.3], [-0.08, 0.14, 0, 0.07, 0.3]] as const;

function legs(c: Clay, cloth: Ink, shoe: Ink, sole: Ink, o: { wide?: number; bare?: Ink; short?: number } = {}) {
  const w = o.wide ?? 0;
  for (const s of [1, -1]) {
    c.bone = s > 0 ? LEG_L : LEG_R; const x = s * HIP.x, lo = o.short ?? 0.055;
    c.loft([{ y: lo - 0.001, x: 0.02, z: 0.02, cx: x * 1.06 }, { y: lo, x: 0.056 + w, z: 0.06 + w, cx: x * 1.06 }, { y: 0.15, x: 0.06 + w * 0.6, z: 0.066 + w * 0.5, cx: x }, { y: 0.24, x: 0.072, z: 0.085, cx: x * 0.95 }, { y: 0.3, x: 0.07, z: 0.08, cx: x * 0.9 }], (_x, y) => mix(darker(cloth, 0.25), cloth, smooth(lo, lo + 0.1, y)), { nu: 12, steps: 1 });
    if (o.bare) c.loft([{ y: 0.03, x: 0.038, z: 0.04, cx: x * 1.05 }, { y: lo + 0.03, x: 0.042, z: 0.045, cx: x * 1.03 }], o.bare, { nu: 9, steps: 1 });
    c.at({ p: [x * 1.12, 0, 0.022], r: [0, s * 9, 0] }, () => { c.ball([0, 0.042, 0], [0.062, 0.05, 0.098], shoe, { nu: 12, nv: 8, low: -0.026 }); c.ball([0, 0.016, 0.001], [0.066, 0.018, 0.103], sole, { nu: 12, nv: 4, low: -0.016 }); });
  }
}
function arms(c: Clay, sleeve: Ink, hand: Ink, o: { cuff?: Ink; bare?: number; wide?: number } = {}) {
  for (const s of [1, -1]) {
    c.bone = s > 0 ? ARM_L : ARM_R;
    c.at({ p: [s * SHOULDER.x, SHOULDER.y, 0], r: [0, 0, s * 24] }, () => {
      const end = o.bare ? -0.19 + o.bare : -0.19, w = o.wide ?? 0; c.loft([{ y: end, x: 0.03, z: 0.032 }, { y: end + 0.002, x: 0.047 + w, z: 0.05 + w }, { y: -0.1, x: 0.05 + w * 0.5, z: 0.055 + w * 0.5 }, { y: -0.03, x: 0.054, z: 0.06 }, { y: 0.02, x: 0.045, z: 0.05 }, { y: 0.045, x: 0, z: 0 }], sleeve, { nu: 11, steps: 1 });
      if (o.cuff) c.loft([{ y: end - 0.004, x: 0.05 + w, z: 0.053 + w }, { y: end + 0.012, x: 0.055 + w, z: 0.058 + w }, { y: end + 0.028, x: 0.05 + w, z: 0.053 + w }], o.cuff, { nu: 11, steps: 1 });
      if (o.bare) c.loft([{ y: -0.2, x: 0.034, z: 0.036 }, { y: end + 0.03, x: 0.038, z: 0.04 }], hand, { nu: 9, steps: 1 });
      c.ball([0, -0.222, 0.004], [0.043, 0.05, 0.045], hand, { nu: 10, nv: 7 }); c.ball([-s * 0.03, -0.212, 0.03], [0.016, 0.026, 0.018], hand, { nu: 6, nv: 5 });
    });
  }
}
/** An open jacket over a shirt. gap: how wide it stands open, in degrees. */
function jacket(c: Clay, cloth: Ink, shirt: Ink, gap: number, o: { trim?: Ink; zip?: boolean } = {}) {
  const trim = o.trim ?? darker(cloth, 0.28); c.bone = BODY;
  c.loft([{ y: 0.235, x: 0.05, z: 0.04 }, { y: 0.24, x: 0.125, z: 0.1 }, { y: 0.34, x: 0.132, z: 0.108 }, { y: 0.48, x: 0.118, z: 0.1 }, { y: 0.57, x: 0.075, z: 0.07 }, { y: 0.62, x: 0.06, z: 0.06 }], (_x, y) => mix(darker(shirt, 0.18), shirt, smooth(0.24, 0.3, y)), { nu: 16, steps: 1 });
  const coat = [{ y: 0.232, x: 0.15, z: 0.123 }, { y: 0.3, x: 0.157, z: 0.13 }, { y: 0.42, x: 0.146, z: 0.122 }, { y: 0.52, x: 0.12, z: 0.108 }, { y: 0.58, x: 0.085, z: 0.083 }], open = (y: number) => gap * (1 - 0.45 * smooth(0.25, 0.6, y));
  const wall = (u: number, v: number): V3 => { const t = v * 4, y = spline(coat.map((q) => q.y), t), g = open(y), a = (g + (360 - 2 * g) * u) * Math.PI / 180; return [Math.sin(a) * spline(coat.map((q) => q.x), t), y, Math.cos(a) * spline(coat.map((q) => q.z), t)]; };
  c.skin(Math.round(22 * c.fine), Math.round(7 * c.fine), false, wall, (_x, y) => mix(darker(cloth, 0.2), cloth, smooth(0.23, 0.33, y)));
  c.skin(Math.round(22 * c.fine), 1, false, (u, v) => { const p = wall(u, 0), k = 1 - v * 0.14; return [p[0] * k, p[1] + v * 0.002, p[2] * k]; }, darker(cloth, 0.35), true);
  for (const s of [0, 1]) c.tube([0, 0.3, 0.6, 1].map((v) => wall(s, v)), [0.011, 0.011, 0.011, 0.01], trim, { nu: 5, steps: 2 });
  c.tube([wall(0.02, 0.01), wall(0.25, 0.01), wall(0.5, 0.01), wall(0.75, 0.01), wall(0.98, 0.01)], 0.013, trim, { nu: 5, steps: 4 });
  if (o.zip) for (const s of [0, 1]) c.tube([0.02, 0.3, 0.6, 0.9].map((v): V3 => { const p = wall(s, v); return [p[0] * 0.84, p[1], p[2] * 1.02]; }), 0.0065, ink('#aebbc9', 0.35), { nu: 5, steps: 1 });
  for (const s of [-1, 1]) c.tube([[s * 0.022, 0.535, 0.112], [s * 0.07, 0.565, 0.095], [s * 0.105, 0.59, 0.02], [s * 0.07, 0.6, -0.07], [0, 0.6, -0.095]], [0.014, 0.022, 0.026, 0.024, 0.022], lighter(cloth, 0.05), { nu: 6, steps: 2 });
}

export function boy(c: Clay, color: string) {
  const skin = ink('#f6bd92', 0.55), hair = ink('#2b201d', 0.62), cloth = fabric(color), jeans = ink('#33527c', 0.62), H = skull();
  legs(c, jeans, ink('#5f88ad', 0.5), WHITE); jacket(c, cloth, WHITE, 30, { zip: true }); arms(c, cloth, skin, { cuff: darker(cloth, 0.28) });
  c.bone = HEAD;
  c.at({ p: [0, TOP, 0], r: [UP, 0, 0] }, () => {
    face(c, H, { skin, brow: hair, mouth: 'smile' });
    const dye = strands(hair, ink('#6a4632', 0.5)), low = edge([[0, 33], [36, 30], [50, 22], [62, 2], [72, -12], [80, -10], [92, 0], [106, -6], [124, -27], [150, -35], [180, -37]]);
    shell(c, H, (yaw) => { const b = Math.abs(((yaw + 540) % 360) - 180); return low(yaw) - 4.5 * smooth(112, 135, b) * Math.cos(yaw * Math.PI / 30); }, (yaw, lat, v) => { const top = smooth(86, 62, lat); return 0.044 + 0.034 * smooth(10, 65, lat) + top * v * (0.011 * Math.sin(yaw * 0.105 + lat * 0.06) + 0.013 * smooth(0, 60, yaw) * smooth(140, 80, yaw)); }, dye, 42, 9);
    // The tousled top: thick locks from the left over to the right, and two that stand up.
    for (const q of [
      [[-54, 52, 0.03, 0.048], [-28, 47, 0.052, 0.06], [2, 37, 0.046, 0.054], [24, 27, 0.03, 0.022]], [[-24, 64, 0.05, 0.054], [8, 53, 0.06, 0.064], [34, 38, 0.05, 0.052], [49, 23, 0.03, 0.02]], [[-46, 46, 0.026, 0.04], [-37, 36, 0.036, 0.04], [-24, 27, 0.03, 0.02]], [[-64, 44, 0.02, 0.044], [-60, 28, 0.028, 0.038], [-53, 15, 0.02, 0.016]],
      [[-40, 60, 0.02, 0.07], [-62, 69, 0.07, 0.062], [-88, 75, 0.118, 0.022]], [[40, 66, 0.03, 0.074], [-20, 78, 0.075, 0.066], [-72, 74, 0.12, 0.022]], [[20, 60, 0.03, 0.074], [64, 62, 0.07, 0.06], [92, 56, 0.1, 0.02]],
    ] as const) lock(c, H, q, dye, 0.55, 8);
  });
  c.shade(SHADE);
}

export function cap(c: Clay, color: string) {
  const skin = ink('#b9764a', 0.55), hair = ink('#1f1715', 0.62), cloth = fabric(color), H = skull(0.264, 0.256, 0.246), rim = edge([[0, 32], [48, 27], [90, 9], [140, -2], [180, -5]]), dark = darker(cloth, 0.3);
  legs(c, darker(cloth, 0.42), ink('#6b4a3c', 0.5), ink('#e9dcc8', 0.6)); jacket(c, cloth, ink('#f2f0e2', 0.55), 15, { trim: dark }); arms(c, cloth, skin, { cuff: dark });
  c.bone = HEAD;
  c.at({ p: [0, TOP, 0], r: [UP, 0, 0] }, () => {
    face(c, H, { skin, brow: hair, mouth: 'grin', cheek: mix(skin, ink('#e0523f', 0.55), 0.35) });
    shell(c, H, edge([[0, 30], [48, 26], [58, 4], [68, -10], [78, -10], [88, 4], [104, 0], [116, -22], [145, -32], [180, -36]]), () => 0.017, hair, 24, 3);
    // The cap: six seams, a button, and a peak that is bent like a real one.
    shell(c, H, rim, (yaw, lat, v) => 0.027 + 0.02 * smooth(8, 40, lat) + 0.046 * smooth(35, 85, lat) - 0.0045 * Math.abs(Math.cos(yaw * 3 * Math.PI / 180)) ** 14 * v * smooth(88, 70, lat) + 0.012 * smooth(55, 0, Math.abs(yaw)) * smooth(0, 0.4, v), (_x, y) => mix(cloth, lighter(cloth, 0.12), smooth(0.1, 0.3, y)), 30, 9);
    c.ball([0, 0.352, 0], [0.032, 0.018, 0.032], dark, { nu: 8, nv: 5 });
    const peak = (u: number, v: number, under: number): V3 => { const a = (u - 0.5) * 132, w = Math.cos(a / 66 * Math.PI / 2) ** 0.5, p = H(a * (1 - 0.2 * v), rim(a) + 2), k = 1 + (0.03 + 0.185 * v * w) / 0.255; return [p[0] * k * (1 - 0.05 * v), p[1] * 1.12 + 0.016 * Math.sin(v * 2.2) * w - 0.05 * v * (a / 66) ** 2 - under, p[2] * k]; }, nu = Math.round(16 * c.fine);
    c.skin(nu, 4, false, (u, v) => peak(u, v, 0), lighter(cloth, 0.06), true); c.skin(nu, 3, false, (u, v) => peak(u, v, 0.024), dark); c.skin(nu, 1, false, (u, v) => peak(u, 1, 0.024 * (1 - v)), cloth);
  });
  c.shade(SHADE);
}

export function girl(c: Clay, color: string) {
  const skin = ink('#dc9c6c', 0.55), hair = ink('#201513', 0.6), cloth = fabric(color), H = skull(0.258, 0.256, 0.243), trim = GOLD;
  legs(c, WHITE, ink('#c9803c', 0.45), ink('#8a4f26', 0.5), { wide: -0.008 });
  // A kurta that swings out below, with a golden hem.
  c.bone = BODY; c.loft([{ y: 0.17, x: 0.1, z: 0.09 }, { y: 0.172, x: 0.2, z: 0.17 }, { y: 0.26, x: 0.172, z: 0.145 }, { y: 0.37, x: 0.136, z: 0.114 }, { y: 0.49, x: 0.122, z: 0.103 }, { y: 0.57, x: 0.082, z: 0.078 }, { y: 0.62, x: 0.058, z: 0.058 }], (_x, y, _z, u) => mix(darker(cloth, 0.16 + 0.1 * Math.cos(u * Math.PI * 20)), cloth, smooth(0.16, 0.4, y)), { nu: 20, steps: 2 });
  c.loft([{ y: 0.168, x: 0.2, z: 0.17 }, { y: 0.178, x: 0.206, z: 0.176 }, { y: 0.196, x: 0.2, z: 0.17 }], trim, { nu: 20, steps: 1 });
  c.loft([{ y: 0.555, x: 0.095, z: 0.088 }, { y: 0.572, x: 0.095, z: 0.09 }, { y: 0.585, x: 0.08, z: 0.075 }], trim, { nu: 14, steps: 1 }); c.tube([[0, 0.555, 0.088], [0, 0.49, 0.107], [0, 0.43, 0.111]], 0.011, trim, { nu: 5, steps: 2 });
  // The scarf over one shoulder.
  const scarf = lighter(mix(cloth, WHITE, 0.55), 0.1); c.tube([[0.1, 0.565, -0.07], [0.105, 0.6, 0.0], [0.07, 0.53, 0.1], [-0.02, 0.42, 0.13], [-0.11, 0.31, 0.125], [-0.15, 0.25, 0.08]], [0.03, 0.032, 0.034, 0.034, 0.032, 0.026], scarf, { nu: 7, steps: 2, flat: 0.4, up: [0, 0, 1] });
  arms(c, cloth, skin, { cuff: trim, bare: 0.05 });
  const part = edge([[0, 44], [10, 36], [30, 24], [48, 12], [62, -2], [80, -8], [95, -12], [120, -26], [180, -36]]), shine = ink('#5f3b2a', 0.5), dye = strands(hair, shine);
  c.bone = HEAD;
  c.at({ p: [0, TOP, 0], r: [UP, 0, 0] }, () => {
    face(c, H, { skin, brow: hair, lash: true, mouth: 'smile', browUp: 1.5 }); c.spot(H, 0, 19, 2.6, 3.2, ink('#d8232f', 0.35), { lift: 0.006, nu: 10 });
    shell(c, H, part, (yaw, lat, v) => 0.036 + 0.02 * smooth(20, 70, lat) - 0.02 * smooth(9, 0, Math.abs(yaw)) * smooth(0.05, 0.25, v) * smooth(90, 64, lat), dye, 36, 9);
    for (const s of [-1, 1]) {
      lock(c, H, [[s * 4, 64, 0.035, 0.03], [s * 20, 45, 0.034, 0.045], [s * 42, 24, 0.026, 0.04], [s * 62, 4, 0.016, 0.014]], dye, 0.5);
      c.ball([s * 0.262, -0.1, 0.012], 0.019, GOLD, { nu: 8, nv: 6 }); c.ball([s * 0.262, -0.128, 0.012], [0.024, 0.015, 0.024], GOLD, { nu: 8, nv: 5 });
    }
  });
  c.bone = HAIR;
  for (const s of [-1, 1]) {
    // Braids: thick, with knots, lying in front of the shoulders.
    const way: V3[] = [[s * 0.235, 0.79, -0.05], [s * 0.285, 0.69, 0.01], [s * 0.262, 0.57, 0.07], [s * 0.232, 0.46, 0.1]], n = 20; c.tube(way.flatMap((p, i) => { const q = way[i + 1]; return q ? [0, 1, 2, 3, 4, 5].map((k): V3 => [p[0] + (q[0] - p[0]) * k / 6, p[1] + (q[1] - p[1]) * k / 6, p[2] + (q[2] - p[2]) * k / 6]) : [p]; }), Array.from({ length: n }, (_, i) => (0.05 - i * 0.0009) * (0.82 + 0.24 * Math.abs(Math.sin(i / 19 * Math.PI * 4.5)))), (_x, _y, _z, _u, v) => mix(hair, shine, 0.7 * Math.abs(Math.sin(v * Math.PI * 4.5))), { nu: 8, steps: 1 });
    c.ball([s * 0.232, 0.452, 0.1], [0.032, 0.02, 0.032], trim, { nu: 8, nv: 5 }); c.ball([s * 0.228, 0.412, 0.104], [0.028, 0.038, 0.028], mix(hair, shine, 0.3), { nu: 8, nv: 5 });
    for (const t of [-1, 1]) c.ball([s * 0.245 + t * 0.03, 0.758, -0.012], [0.03, 0.022, 0.016], cloth, { nu: 7, nv: 5, turn: [0, 0, t * 24] });
  }
  c.shade(SHADE);
}

export function glasses(c: Clay, color: string) {
  const skin = ink('#eab083', 0.55), hair = ink('#3f2419', 0.6), cloth = fabric(color, 0.56), H = skull(0.262, 0.256, 0.245), dark = darker(cloth, 0.28), frame = ink('#2b2d3a', 0.25);
  legs(c, ink('#3a4566', 0.6), WHITE, ink('#dfe3ea', 0.5), { wide: 0.004 });
  c.bone = BODY; c.loft([{ y: 0.235, x: 0.07, z: 0.06 }, { y: 0.237, x: 0.138, z: 0.115 }, { y: 0.27, x: 0.146, z: 0.122 }, { y: 0.3, x: 0.166, z: 0.14 }, { y: 0.42, x: 0.156, z: 0.132 }, { y: 0.52, x: 0.13, z: 0.115 }, { y: 0.585, x: 0.09, z: 0.09 }, { y: 0.63, x: 0.06, z: 0.06 }], (_x, y) => (y < 0.275 ? dark : mix(darker(cloth, 0.12), cloth, smooth(0.28, 0.38, y))), { nu: 20, steps: 2 });
  // Hood, pocket, strings.
  c.tube([[0.028, 0.555, 0.122], [0.1, 0.575, 0.075], [0.125, 0.6, -0.02], [0.075, 0.6, -0.12], [0, 0.59, -0.15], [-0.075, 0.6, -0.12], [-0.125, 0.6, -0.02], [-0.1, 0.575, 0.075], [-0.028, 0.555, 0.122]], [0.018, 0.032, 0.042, 0.052, 0.058, 0.052, 0.042, 0.032, 0.018], lighter(cloth, 0.06), { nu: 7, steps: 2 });
  c.loft([{ y: 0.3, x: 0.118, z: 0.155, q: 3 }, { y: 0.33, x: 0.112, z: 0.155, q: 3 }, { y: 0.395, x: 0.08, z: 0.147, q: 3 }], dark, { nu: 8, steps: 1, from: -48, to: 48 }); for (const s of [-1, 1]) c.tube([[s * 0.034, 0.55, 0.13], [s * 0.04, 0.49, 0.137], [s * 0.038, 0.445, 0.14]], 0.009, WHITE, { nu: 5, steps: 1 });
  arms(c, cloth, skin, { cuff: dark, wide: 0.006 });
  const dye = strands(hair, ink('#85502f', 0.5));
  c.bone = HEAD;
  c.at({ p: [0, TOP, 0], r: [UP, 0, 0] }, () => {
    face(c, H, { skin, brow: hair, lash: false, mouth: 'smile', browUp: 4 });
    // The bob: full at the sides, turned in at the chin, with a straight fringe.
    shell(c, H, edge([[0, 29], [40, 26], [52, 8], [62, -20], [74, -33], [100, -38], [140, -41], [180, -43]]), (yaw, lat, v) => 0.04 + 0.026 * smooth(10, 65, lat) + 0.03 * smooth(40, 75, Math.abs(yaw)) * smooth(40, 0, lat) * smooth(-44, -18, lat) + 0.005 * Math.cos(yaw * 0.21) * v * smooth(85, 65, lat), dye, 42, 11);
    for (const q of [[[-28, 64, 0.036, 0.05], [-33, 44, 0.048, 0.058], [-31, 27, 0.028, 0.036]], [[-7, 66, 0.036, 0.05], [-11, 44, 0.05, 0.058], [-10, 25, 0.028, 0.038]], [[16, 66, 0.036, 0.05], [12, 44, 0.05, 0.058], [12, 25, 0.028, 0.038]], [[34, 62, 0.036, 0.05], [34, 44, 0.048, 0.056], [33, 27, 0.028, 0.036]]] as const) lock(c, H, q, dye, 0.5, 8);
    for (const s of [-1, 1]) {
      const rim: V3[] = []; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, p = H(s * 20.5 + Math.sin(a) * 15.5, -1.5 + Math.cos(a) * 15.5), k = 1 + 0.02 / 0.25; rim.push([p[0] * k, p[1] * k, p[2] * k + 0.004]); } c.tube(rim, 0.0095, frame, { nu: 5, steps: 1, loop: true });
      const e = H(s * 37, 0), f = H(s * 68, 2); c.tube([[e[0] * 1.08, e[1], e[2] * 1.08], [f[0] * 1.07, f[1], f[2] * 1.07]], 0.008, frame, { nu: 5, steps: 1 });
    }
    const l = H(-5.5, 1), r = H(5.5, 1), m = H(0, 3); c.tube([[l[0], l[1], l[2] + 0.022], [0, m[1], m[2] + 0.026], [r[0], r[1], r[2] + 0.022]], 0.009, frame, { nu: 5, steps: 2 });
  });
  c.shade(SHADE);
}
