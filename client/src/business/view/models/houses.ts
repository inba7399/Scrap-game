/** Houses, shops, the town house, the hotel, the jail. Each group of buildings is one geometry on 0.95 x 0.6 and looks best from the front, from above. */
import { Clay, darker, ink, lighter, mix, smooth, type Dye, type Ink, type V2, type V3 } from './clay.ts';

const CREAM = ink('#ffe8bd', 0.62), PEACH = ink('#f8bf92', 0.62), BLUE = ink('#86b9df', 0.6), ROOF = ink('#e2603b', 0.6), LEAF = ink('#22a53a', 0.55), STONE = ink('#dcdde0', 0.65), TRIM = ink('#fff7e6', 0.55), GLASS = ink('#3f7fae', 0.14), DOOR = ink('#9a5a34', 0.5), RED = ink('#e8483c', 0.5), WHITE = ink('#ffffff', 0.5), GREEN = ink('#63b84a', 0.7);
/** A wall is darker near the ground and under the roof. */
const wall = (a: Ink, h: number): Dye => (_x, y) => mix(darker(a, 0.2), a, smooth(-h / 2, -h / 2 + 0.16, y));
/** A window with its frame, on a wall at z. */
function window(c: Clay, x: number, y: number, z: number, w: number, h: number, o: { frame?: Ink; bars?: boolean; sill?: boolean } = {}) {
  const f = o.frame ?? TRIM; c.pane(x, y, z + 0.004, w + 0.026, h + 0.026, f); c.pane(x, y, z + 0.007, w, h, (px, py) => mix(GLASS, lighter(GLASS, 0.5), smooth(-0.3, 0.9, (py - y) / h - (px - x) / w)));
  if (o.bars !== false) { c.pane(x, y, z + 0.01, 0.01, h, f); c.pane(x, y + h * 0.08, z + 0.01, w, 0.01, f); } if (o.sill !== false) { const b = y - h / 2 - 0.006, a = (w + 0.045) / 2; c.skin(1, 1, false, (u, v) => [x + (u * 2 - 1) * a, b, z + 0.024 * (1 - v)], f); c.pane(x, b - 0.01, z + 0.024, a * 2, 0.02, darker(f, 0.1)); }
}
/** A striped awning whose lower edge hangs in bows. */
function awning(c: Clay, x: number, y: number, z: number, w: number, o: { n?: number; out?: number; drop?: number; a?: Ink; b?: Ink } = {}) {
  const n = o.n ?? 6, out = o.out ?? 0.1, drop = o.drop ?? 0.085, s = w / n;
  for (let i = 0; i < n; i++) { const ink1 = i % 2 ? o.b ?? WHITE : o.a ?? RED; c.skin(3, 3, false, (u, v) => { const t = 1 - v, a = Math.min(1, t / 0.68), k = Math.sin(a * Math.PI / 2), hem = t > 0.68 ? (t - 0.68) / 0.32 : 0; return [x - w / 2 + s * (i + u), y - drop * (1 - Math.cos(a * Math.PI / 2)) * 1.0 - hem * (0.018 + 0.02 * Math.sin(u * Math.PI)), z + out * k]; }, (_x, _y, _z, _u, v) => (v < 0.1 ? darker(ink1, 0.08) : ink1)); }
  for (const e of [-1, 1]) c.skin(1, 3, false, (u, v) => { const a = (1 - v) * Math.PI / 2; return [x + e * w / 2, y - drop * (1 - Math.cos(a)) * (1 - u) - u * drop, z + out * Math.sin(a) * (1 - u * 0.0)]; }, darker(o.a ?? RED, 0.12), e > 0);
}
/** A sign in the colour of the group: a board with a light edge and two lines that look like writing. */
function sign(c: Clay, x: number, y: number, z: number, w: number, h: number, tint: Ink) { c.box([x, y, z], [w, h, 0.03], 0.008, WHITE); c.box([x, y, z + 0.008], [w - 0.022, h - 0.022, 0.03], 0.006, tint); c.pane(x, y, z + 0.0245, w * 0.6, h * 0.24, WHITE); }
/** A tiled gable roof; the ridge runs along z. half: half the width, rise: height of the gable. Every tile has its own shade. */
function roof(c: Clay, y: number, half: number, rise: number, depth: number, color: Ink, rows = 4) {
  const l = Math.hypot(half, rise), nx = rise / l, ny = half / l, t = 0.026, at = (s: number, f: number, k: number, z: number): V3 => [s * (half * (1 - f) + nx * k), rise * f + ny * k, z], cols = Math.max(3, Math.round(depth / 0.1)), base = darker(color, 0.22);
  c.at({ p: [0, y, 0] }, () => {
    const e = at(1, 0, t, 0), b = at(1, 0, 0, 0); c.slab([[b[0], b[1]], [e[0], e[1]], [0, rise + t * 1.3], [-e[0], e[1]], [-b[0], b[1]], [0, rise - 0.004]], depth, 0.006, color, { side: base, sharp: 20 });
    for (const s of [-1, 1]) for (let i = 0; i < rows; i++) for (let k = 0; k < cols; k++) {
      const a = (k + (i % 2 ? 0.5 : 0)) / cols, z0 = (Math.max(0, a - (i % 2 && !k ? 1 : 0)) - 0.5) * depth, z1 = (Math.min(1, a + 1 / cols) - 0.5) * depth, n = Math.sin(i * 12.9 + k * 78.2 + s * 3.1) * 43758.5, h = n - Math.floor(n), q = h > 0.5 ? lighter(color, (h - 0.5) * 0.1) : darker(color, (0.5 - h) * 0.17), lo = t + 0.014, f = i / rows, g = (i + 1) / rows;
      c.skin(1, 1, false, (u, v) => at(s, v ? g : f, v ? t + 0.001 : lo, (s > 0 ? z1 + (z0 - z1) * u : z0 + (z1 - z0) * u)), (_x, _y, _z, _u, v) => (v ? darker(q, 0.12) : q)); c.skin(1, 1, false, (u, v) => at(s, f, v ? lo : t - 0.004, (s > 0 ? z1 + (z0 - z1) * u : z0 + (z1 - z0) * u)), darker(q, 0.3));
    }
    c.tube([[0, rise + t * 1.5, -depth / 2 + 0.004], [0, rise + t * 1.5, depth / 2 - 0.004]], 0.022, darker(color, 0.08), { nu: 6, steps: 1 });
  });
}
interface House { w: number; d: number; h: number; rise: number; wall: Ink; roof: Ink; over?: number }
/** Walls and a tiled roof with the gable to the front; `front` draws on the front wall (z of it). */
function house(c: Clay, o: House, front: (z: number) => void, side?: (x: number) => void) {
  const z = o.d / 2; c.box([0, o.h / 2, 0], [o.w, o.h, o.d], 0.012, wall(o.wall, o.h), { open: 'yY' }); c.box([0, 0.02, 0], [o.w + 0.03, 0.04, o.d + 0.03], 0.01, darker(o.wall, 0.34), { open: 'y' });
  c.at({ p: [0, o.h - 0.002, 0] }, () => c.slab([[-o.w / 2, -0.015], [o.w / 2, -0.015], [o.w / 2, 0], [0, o.rise * (o.w / (o.w + 2 * (o.over ?? 0.05)))], [-o.w / 2, 0]], o.d, 0, lighter(o.wall, 0.06)));
  const ov = o.over ?? 0.05; roof(c, o.h - ov * o.rise / (o.w / 2), o.w / 2 + ov, o.rise + ov * o.rise / (o.w / 2), o.d + 0.09, o.roof); front(z); side?.(o.w / 2);
}
/** Turns what is drawn on a front into something on the right or left wall. */
const onSide = (c: Clay, x: number, f: () => void) => c.at({ r: [0, x > 0 ? 90 : -90, 0] }, f);
function door(c: Clay, x: number, z: number, w: number, h: number, color = DOOR) { c.pane(x, h / 2 + 0.03, z + 0.004, w + 0.03, h + 0.03, TRIM); c.box([x, h / 2 + 0.022, z + 0.006], [w, h, 0.016], 0.005, color, { open: 'z' }); c.pane(x, h * 0.72 + 0.02, z + 0.0155, w * 0.62, h * 0.26, lighter(GLASS, 0.25)); c.ball([x + w * 0.34, h * 0.45 + 0.02, z + 0.018], 0.01, ink('#ffd257', 0.3), { nu: 6, nv: 4 }); }
function steps(c: Clay, x: number, z: number, w: number, n = 2, color = STONE) { for (let i = 0; i < n; i++) c.box([x, 0.014 + i * 0.025, z + (n - i) * 0.03], [w - i * 0.03, 0.028 + i * 0.002, 0.065], 0.006, color, { open: 'yz' }); }
const bush = (c: Clay, x: number, z: number, r = 0.055) => { c.ball([x, r * 0.62, z], [r, r * 0.85, r], GREEN, { nu: 8, nv: 5 }); c.ball([x + r * 0.75, r * 0.45, z + r * 0.15], [r * 0.7, r * 0.6, r * 0.7], lighter(GREEN, 0.12), { nu: 7, nv: 5 }); };
/** A flat roof with a raised edge. */
function flat(c: Clay, y: number, w: number, d: number, edge: Ink, floor: Ink) { const t = 0.045, h = 0.05; c.box([0, y, 0], [w, 0.03, d], 0.008, edge); for (const s of [-1, 1]) { c.box([s * (w / 2 - t / 2), y + h / 2 + 0.005, 0], [t, h, d], 0.009, edge, { open: 'y' }); c.box([0, y + h / 2 + 0.005, s * (d / 2 - t / 2)], [w - t * 1.6, h, t], 0.009, edge, { open: 'y' }); } c.skin(1, 1, false, (u, v) => [(u - 0.5) * (w - t * 2), y + 0.018, (0.5 - v) * (d - t * 2)], floor); }

function small(c: Clay, tint: Ink) {
  c.at({ p: [0.0, 0, -0.01], r: [0, -24, 0] }, () => {
    house(c, { w: 0.42, d: 0.42, h: 0.36, rise: 0.25, wall: CREAM, roof: LEAF, over: 0.055 }, (z) => { door(c, 0, z, 0.1, 0.2); window(c, -0.137, 0.2, z, 0.075, 0.09); window(c, 0.137, 0.2, z, 0.075, 0.09); window(c, 0, 0.42, z, 0.07, 0.07, { sill: false }); steps(c, 0, z, 0.17); sign(c, 0, 0.318, z + 0.014, 0.2, 0.062, tint); }, () => { for (const x of [-1, 1]) onSide(c, x, () => { for (const k of [-0.1, 0.1]) window(c, k, 0.2, 0.21, 0.075, 0.09); }); });
    c.box([0.11, 0.62, -0.08], [0.07, 0.17, 0.07], 0.01, STONE, { open: 'y' }); c.box([0.11, 0.705, -0.08], [0.09, 0.026, 0.09], 0.008, darker(STONE, 0.2)); bush(c, -0.2, 0.25); bush(c, 0.18, 0.25);
  });
}
function shop(c: Clay, tint: Ink, o: { w: number; d: number; h: number; wall: Ink }) {
  const z = o.d / 2; c.box([0, o.h / 2, 0], [o.w, o.h, o.d], 0.012, wall(o.wall, o.h), { open: 'yY' }); c.box([0, 0.02, 0], [o.w + 0.03, 0.04, o.d + 0.03], 0.01, darker(o.wall, 0.34), { open: 'y' });
  window(c, -o.w * 0.14, 0.115, z, o.w * 0.5, 0.115, { bars: false }); c.pane(-o.w * 0.14, 0.115, z + 0.01, 0.01, 0.115, TRIM); door(c, o.w * 0.31, z, o.w * 0.2, 0.15); awning(c, 0, o.h * 0.72, z, o.w + 0.02, { n: 6 }); sign(c, 0, o.h * 0.86, z + 0.016, o.w * 0.8, 0.07, tint);
  for (const s of [-1, 1]) onSide(c, s, () => window(c, 0, 0.16, o.w / 2, o.d * 0.4, 0.11));
}
function two(c: Clay, tint: Ink) {
  c.at({ r: [0, -13, 0], p: [0, 0, -0.01] }, () => {
    c.at({ p: [-0.2, 0, -0.03] }, () => { house(c, { w: 0.42, d: 0.4, h: 0.48, rise: 0.25, wall: CREAM, roof: ROOF }, (z) => { c.box([0, 0.255, z], [0.44, 0.022, 0.02], 0.006, darker(CREAM, 0.3), { open: 'z' }); window(c, -0.1, 0.375, z, 0.085, 0.095); window(c, 0.1, 0.375, z, 0.085, 0.095); window(c, -0.1, 0.145, z, 0.1, 0.085); door(c, 0.095, z, 0.095, 0.185); steps(c, 0.095, z, 0.15, 1); window(c, 0, 0.54, z, 0.055, 0.055, { sill: false, bars: false }); }, () => { for (const e of [-1, 1]) onSide(c, e, () => { for (const k of [-0.095, 0.095]) { window(c, k, 0.375, 0.21, 0.075, 0.095); if (e < 0) window(c, k, 0.15, 0.21, 0.075, 0.085); } }); }); c.box([-0.11, 0.71, -0.07], [0.065, 0.16, 0.065], 0.01, STONE, { open: 'y' }); c.box([-0.11, 0.79, -0.07], [0.085, 0.024, 0.085], 0.008, darker(STONE, 0.2)); });
    c.at({ p: [0.215, 0, 0.0] }, () => { shop(c, tint, { w: 0.38, d: 0.36, h: 0.33, wall: ink('#f8dcae', 0.62) }); flat(c, 0.335, 0.42, 0.4, ink('#62a8ba', 0.5), ink('#4b8ba0', 0.7)); });
  });
}
function town(c: Clay, tint: Ink, o: { w: number; d: number; h: number; floors: number; wall: Ink }) {
  const z = o.d / 2; c.box([0, o.h / 2, 0], [o.w, o.h, o.d], 0.012, wall(o.wall, o.h), { open: 'yY' }); flat(c, o.h, o.w + 0.05, o.d + 0.05, ink('#f3ead8', 0.6), ink('#a9b6c2', 0.7)); c.box([0.03, o.h + 0.05, -0.03], [0.1, 0.06, 0.09], 0.01, STONE, { open: 'y' });
  c.box([0, 0.26, z], [o.w + 0.02, 0.02, 0.022], 0.006, lighter(o.wall, 0.45), { open: 'z' }); const step = (o.h - 0.34) / o.floors; for (let f = 0; f < o.floors; f++) { const y = 0.35 + f * step; for (const x of [-1, 0, 1]) window(c, x * o.w * 0.29, y, z, o.w * 0.155, step * 0.54, { frame: lighter(o.wall, 0.75), bars: false, sill: false }); for (const s of [-1, 1]) onSide(c, s, () => { for (const k of [-0.5, 0.5]) window(c, k * o.d * 0.45, y, o.w / 2, o.d * 0.17, step * 0.54, { frame: lighter(o.wall, 0.75), bars: false, sill: false }); }); }
  c.pane(0, 0.13, z + 0.005, o.w * 0.78, 0.22, darker(o.wall, 0.45)); door(c, 0, z + 0.003, 0.095, 0.185); steps(c, 0, z, 0.2, 2); sign(c, 0, 0.268, z + 0.02, o.w * 0.78, 0.062, tint);
}
function three(c: Clay, tint: Ink) {
  c.at({ r: [0, -10, 0], p: [0.0, 0, 0] }, () => {
    c.at({ p: [0.02, 0, -0.1] }, () => town(c, tint, { w: 0.34, d: 0.34, h: 0.84, floors: 3, wall: BLUE }));
    c.at({ p: [-0.31, 0, 0.1], r: [0, 2, 0] }, () => house(c, { w: 0.3, d: 0.34, h: 0.38, rise: 0.2, wall: CREAM, roof: ROOF }, (z) => { window(c, -0.065, 0.315, z, 0.06, 0.075); window(c, 0.065, 0.315, z, 0.06, 0.075); window(c, -0.03, 0.1, z, 0.15, 0.1, { bars: false }); c.box([0.1, 0.095, z + 0.004], [0.06, 0.15, 0.014], 0.004, DOOR, { open: 'z' }); awning(c, 0, 0.25, z, 0.32, { n: 6, out: 0.085, drop: 0.07 }); }, () => { for (const e of [-1, 1]) onSide(c, e, () => window(c, 0, 0.26, 0.15, 0.085, 0.09)); }));
    c.at({ p: [0.335, 0, 0.0], r: [0, -4, 0] }, () => { const w = 0.27, d = 0.3, h = 0.25, z = d / 2; c.box([0, h / 2, 0], [w, h, d], 0.012, wall(PEACH, h), { open: 'yY' }); c.box([0, 0.02, 0], [w + 0.03, 0.04, d + 0.03], 0.01, darker(PEACH, 0.34), { open: 'y' }); window(c, -0.035, 0.105, z, 0.14, 0.1, { bars: false }); c.box([0.092, 0.095, z + 0.004], [0.055, 0.15, 0.014], 0.004, DOOR, { open: 'z' }); awning(c, 0, 0.235, z, w + 0.02, { n: 6, out: 0.085, drop: 0.07 }); c.at({ r: [0, 90, 0] }, () => { c.at({ p: [0, h - 0.002, 0] }, () => c.slab([[-d / 2, -0.01], [d / 2, -0.01], [0, 0.13]], w, 0, PEACH)); roof(c, h - 0.035, d / 2 + 0.045, 0.18, w + 0.07, ROOF, 4); }); });
  });
}
const LETTERS: Record<string, readonly (readonly [number, number, number, number])[]> = { H: [[-0.35, 0, 0.3, 1], [0.35, 0, 0.3, 1], [0, 0, 0.5, 0.26]], O: [[-0.35, 0, 0.3, 1], [0.35, 0, 0.3, 1], [0, 0.37, 0.5, 0.26], [0, -0.37, 0.5, 0.26]], T: [[0, 0, 0.3, 1], [0, 0.37, 1, 0.26]], E: [[-0.35, 0, 0.3, 1], [0.1, 0.37, 0.7, 0.26], [0.05, 0, 0.6, 0.24], [0.1, -0.37, 0.7, 0.26]], L: [[-0.35, 0, 0.3, 1], [0.1, -0.37, 0.7, 0.26]] };
function hotel(c: Clay, tint: Ink) {
  const w = 0.66, d = 0.42, h = 0.94, z = d / 2, W = ink('#e2392f', 0.55), gold = ink('#ffcf4d', 0.35);
  c.at({ r: [0, -15, 0], p: [0, 0, -0.03] }, () => {
    c.box([0, h / 2, 0], [w, h, d], 0.014, wall(W, h), { open: 'yY' }); c.box([0, 0.025, 0], [w + 0.04, 0.05, d + 0.04], 0.012, darker(W, 0.34), { open: 'y' }); c.box([0, 0.3, 0], [w + 0.03, 0.03, d + 0.03], 0.008, TRIM); c.box([0, h - 0.02, 0], [w + 0.04, 0.03, d + 0.04], 0.008, TRIM); flat(c, h + 0.015, w + 0.075, d + 0.075, TRIM, ink('#d9c4a5', 0.7));
    for (let f = 0; f < 3; f++) { const y = 0.415 + f * 0.19; for (const x of [-0.24, -0.08, 0.08, 0.24]) window(c, x, y, z, 0.085, 0.1, { bars: false }); for (const s of [-1, 1]) onSide(c, s, () => { for (const k of [-0.1, 0.1]) window(c, k, y, w / 2, 0.085, 0.1, { bars: false }); }); }
    for (const x of [-0.235, 0.235]) window(c, x, 0.155, z, 0.12, 0.13); for (const s of [-1, 1]) onSide(c, s, () => window(c, 0, 0.155, w / 2, 0.2, 0.13)); c.pane(0, 0.125, z + 0.005, 0.25, 0.22, TRIM); for (const s of [-1, 1]) { c.pane(s * 0.052, 0.125, z + 0.009, 0.09, 0.19, (_x, y) => mix(GLASS, lighter(GLASS, 0.45), smooth(0.02, 0.22, y))); c.pane(s * 0.014, 0.12, z + 0.012, 0.008, 0.05, gold); }
    awning(c, 0, 0.3, z, 0.34, { n: 7, out: 0.14, drop: 0.08, a: tint }); steps(c, 0, z, 0.3, 2); c.box([0, 0.058, z + 0.055], [0.12, 0.006, 0.1], 0.002, RED); for (const s of [-1, 1]) { c.loft([{ y: 0, x: 0.03, z: 0.03, cx: s * 0.23, cz: z + 0.07 }, { y: 0.06, x: 0.038, z: 0.038, cx: s * 0.23, cz: z + 0.07 }], darker(tint, 0.15), { nu: 8, steps: 1 }); c.ball([s * 0.23, 0.11, z + 0.07], [0.05, 0.065, 0.05], GREEN, { nu: 8, nv: 6 }); }
    // The sign on the roof.
    for (const s of [-1, 1]) c.box([s * 0.2, h + 0.09, 0.03], [0.02, 0.1, 0.02], 0.004, darker(STONE, 0.3)); c.at({ p: [0, h + 0.19, 0.04], r: [-8, 0, 0] }, () => { c.box([0, 0, 0], [0.56, 0.17, 0.045], 0.014, gold); c.box([0, 0, 0.008], [0.525, 0.135, 0.045], 0.01, tint); 'HOTEL'.split('').forEach((l, i) => { for (const [x, y, a, b] of LETTERS[l]!) c.pane((i - 2) * 0.098 + x * 0.07, y * 0.088, 0.0315, a * 0.07, b * 0.088, WHITE); }); });
  });
}
export const building = (c: Clay, level: 1 | 2 | 3 | 4, color: string) => { const t = ink(color, 0.5); [small, two, three, hotel][level - 1]!(c, t); c.shade([], 0.25); };

/* ---------- the jail ---------- */
/** Half the width and depth of the cage, its height, distance of the bars. */
export const CAGE = { w: 0.69, d: 0.37, h: 1.2, gap: 0.14, scale: 0.82 } as const;
const STEEL = ink('#858b96', 0.45), LIGHT = ink('#a0a6b0', 0.45), INNER = ink('#4a4f5a', 0.7), FLOOR = ink('#c9ced6', 0.7), BACK = ink('#e6eaf0', 0.7);
const bar = (c: Clay, x: number, z: number, y0: number, y1: number, r = 0.0155) => c.loft([{ y: y0, x: r, z: r, cx: x, cz: z }, { y: y1, x: r, z: r, cx: x, cz: z }], STEEL, { nu: 6, steps: 1 });
export function jailBody(c: Clay) {
  const { w, d, h, gap } = CAGE, lo = 0.075, hi = h - 0.02;
  c.box([0, 0.04, 0], [w * 2 + 0.09, 0.08, d * 2 + 0.09], 0.016, LIGHT, { open: 'y' }); c.skin(1, 1, false, (u, v) => [(u - 0.5) * (w * 2 - 0.02), 0.082, (0.5 - v) * (d * 2 - 0.02)], FLOOR);
  // A light wall behind: hair and faces stand out in front of it. It is only there from the inside.
  c.pane(0, (lo + hi) / 2, -d + 0.01, w * 2, hi - lo, (_x, y) => mix(FLOOR, BACK, smooth(0.1, 0.7, y)));
  for (const sx of [-1, 1]) { for (const sz of [-1, 1]) c.box([sx * (w - 0.01), (lo + hi) / 2, sz * (d - 0.01)], [0.075, hi - lo, 0.075], 0.012, STEEL, { open: 'yY' }); for (let i = 1; i <= 4; i++) bar(c, sx * w, -d + i * (d * 2 / 5), lo, hi); c.box([sx * w, h * 0.5, 0], [0.02, 0.028, d * 2 - 0.08], 0.005, STEEL, { open: 'zZ' }); }
  for (const i of [3, 4]) for (const s of [-1, 1]) bar(c, s * i * gap, d, lo, hi); for (const s of [-1, 1]) { c.box([s * (gap * 2 + 0.022), (lo + hi) / 2, d], [0.034, hi - lo, 0.04], 0.008, STEEL, { open: 'yY' }); c.box([s * (gap * 2 + w) / 2, lo + 0.03, d], [w - gap * 2 - 0.04, 0.035, 0.032], 0.008, STEEL, { open: 'xX' }); }
  // The roof: a thick frame with a sunken plate, a little higher at the back, as in a toy.
  c.at({ p: [0, h, 0] }, () => { const a = w * 2 + 0.13, b = d * 2 + 0.13, t = 0.105; c.box([0, 0, 0], [a, 0.05, b], 0.012, STEEL); for (const s of [-1, 1]) { c.box([s * (a - t) / 2, 0.035, 0], [t, 0.075, b], 0.018, LIGHT, { open: 'y' }); c.box([0, 0.035, s * (b - t) / 2], [a - t * 1.7, 0.075, t], 0.018, LIGHT, { open: 'y' }); } c.skin(1, 1, false, (u, v) => [(u - 0.5) * (a - t * 2), 0.03, (0.5 - v) * (b - t * 2)], (_x, _y, z) => mix(darker(STEEL, 0.3), STEEL, smooth(-0.3, 0.3, z))); for (const x of [-1, 1]) for (const z of [-1, 1]) c.ball([x * (a - t) / 2, 0.074, z * (b - t) / 2], [0.022, 0.014, 0.022], STEEL, { nu: 7, nv: 4 }); });
  c.shade([], 0.2);
}
/** The door, from its hinge (x = 0) to the right. */
export function jailDoor(c: Clay) {
  const { gap, h } = CAGE, lo = 0.095, hi = h - 0.05, w = gap * 4; for (const x of [0.014, w - 0.014]) c.box([x, (lo + hi) / 2, 0], [0.032, hi - lo, 0.034], 0.007, LIGHT); for (const y of [lo + 0.016, hi - 0.016]) c.box([w / 2, y, 0], [w, 0.034, 0.034], 0.007, LIGHT); for (let i = 1; i <= 3; i++) bar(c, i * gap, 0, lo, hi);
  c.box([w - 0.035, 0.42, 0.016], [0.115, 0.135, 0.05], 0.012, LIGHT); c.ball([w - 0.035, 0.437, 0.04], [0.016, 0.016, 0.008], INNER, { nu: 8, nv: 4 }); c.box([w - 0.035, 0.405, 0.042], [0.013, 0.045, 0.006], 0.002, INNER);
}
export { awning, bush, flat, house, onSide, steps, wall, window }; export const LOOK = { CREAM, ROOF, STONE, GLASS, WHITE, GREEN };
