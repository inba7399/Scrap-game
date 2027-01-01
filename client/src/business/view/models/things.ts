/** Small things on the corners and the special spaces, the die and the coin. */
import { arc, Clay, darker, ink, lighter, mix, ribbon, smooth, type Dye, type Ink, type V2, type V3 } from './clay.ts';
import { awning, flat, house, LOOK, onSide, steps, wall, window } from './houses.ts';

export const GOLD = ink('#ffc430', 0.3), DEEP = ink('#f59a14', 0.36), PALE = ink('#ffe07a', 0.28);
/** The rupee sign as flat outlines, 1 high, its middle at 0. */
export const RUPEE: readonly (readonly V2[])[] = [ribbon([[-0.31, 0.43], [0.31, 0.43]], 0.062), ribbon([[-0.31, 0.2], [0.31, 0.2]], 0.062), ribbon([[-0.31, 0.43], [-0.1, 0.43], ...arc(-0.08, 0.205, 0.222, 90, -90, 10), [-0.31, -0.017]], 0.064), ribbon([[-0.255, -0.01], [0.17, -0.49]], 0.07)];
/** Lays the rupee sign on a surface. */
export const rupee = (c: Clay, p: V3, size: number, thick: number, dye: Ink, turn?: V3) => c.at({ p, r: turn, s: [size, size, 1] }, () => RUPEE.forEach((l, i) => c.at({ p: [0, 0, i * 0.0006] }, () => c.slab(l, thick, Math.min(0.02, thick * 0.3), dye, { sharp: 50 }))));

/** The same for what is tiny on the board: flat, 24 triangles. */
const SMALL: readonly (readonly V2[])[] = [RUPEE[0]!, RUPEE[1]!, ribbon([[-0.31, 0.43], [-0.1, 0.43], ...arc(-0.08, 0.205, 0.222, 90, -90, 4), [-0.31, -0.017]], 0.064), RUPEE[3]!];
const mark = (c: Clay, p: V3, size: number, dye: Ink, turn?: V3) => c.at({ p, r: turn, s: [size, size, 1] }, () => SMALL.forEach((l, i) => c.sheet(l, i * 0.0006, dye)));
/** It is held up: the face looks at +z. Diameter 1. */
export function coin(c: Clay) {
  const big = c.fine > 1, rim = ink('#ffc834', 0.4), face: Dye = (x, _y, z) => { const r = Math.hypot(x, z); return r > 0.41 ? rim : r > 0.38 ? darker(DEEP, 0.3) : mix(ink('#f9a622', 0.42), ink('#f2921a', 0.42), smooth(0, 0.35, r)); }, half: V2[] = big ? [[0, 0.045], [0.2, 0.045], [0.37, 0.045], [0.395, 0.045], [0.413, 0.07], [0.465, 0.074], [0.492, 0.058], [0.5, 0.03]] : [[0, 0.045], [0.37, 0.045], [0.395, 0.045], [0.42, 0.072], [0.5, 0.055]];
  c.at({ r: [90, 0, 0] }, () => c.turn([...half.map(([x, y]): V2 => [x, -y]), ...[...half].reverse()], face, { nu: big ? 30 : 19, sharp: 50 })); for (const a of [0, 180]) if (big) rupee(c, [0.01, 0, a ? -0.05 : 0.05], 0.56, 0.05, PALE, [0, a, 0]); else mark(c, [0.01, 0, a ? -0.054 : 0.054], 0.6, PALE, [0, a, 0]);
}
export function die(c: Clay) {
  c.pillow([0, 0, 0], [1, 1, 1], 0.2, ink('#fbfaf5', 0.3), { steps: 3 }); const red = ink('#e01526', 0.35), dark = ink('#26304d', 0.4); const k = 0.235, at: Record<number, V2[]> = { 1: [[0, 0]], 2: [[-k, k], [k, -k]], 3: [[-k, k], [0, 0], [k, -k]], 4: [[-k, k], [k, k], [-k, -k], [k, -k]], 5: [[-k, k], [k, k], [0, 0], [-k, -k], [k, -k]], 6: [[-k, k], [k, k], [-k, 0], [k, 0], [-k, -k], [k, -k]] };
  for (const [n, r] of [[1, [-90, 0, 0]], [6, [90, 0, 0]], [2, [0, 0, 0]], [5, [0, 180, 0]], [3, [0, 90, 0]], [4, [0, -90, 0]]] as const) c.at({ r }, () => { for (const [x, y] of at[n]!) { const q = n === 1 ? 0.13 : 0.092; c.skin(14, 1, true, (u, v) => { const a = u * Math.PI * 2; return [x + Math.cos(a) * q * (1 - v), y + Math.sin(a) * q * (1 - v), 0.503]; }, n % 2 ? dark : red); } });
}
function club(c: Clay) {
  const W = ink('#eebd72', 0.55), D = ink('#b87a3c', 0.55), L = ink('#fff0cf', 0.55), w = 0.72, d = 0.44, h = 0.46, z = d / 2;
  c.box([0, 0.03, 0.03], [w + 0.18, 0.06, d + 0.2], 0.014, W, { open: 'y' }); c.box([0, 0.075, 0.02], [w + 0.1, 0.05, d + 0.12], 0.012, lighter(W, 0.2), { open: 'y' }); c.box([0, 0.1 + h / 2, 0], [w, h, d], 0.014, wall(W, h), { open: 'yY' }); steps(c, 0, z + 0.075, 0.3, 3, D);
  for (const s of [-1, 1]) { window(c, s * 0.23, 0.27, z, 0.13, 0.15, { frame: L }); for (const x of [0.125, 0.335]) c.loft([{ y: 0.1, x: 0.034, z: 0.034, cx: s * x, cz: z + 0.05 }, { y: 0.13, x: 0.026, z: 0.026, cx: s * x, cz: z + 0.05 }, { y: 0.4, x: 0.024, z: 0.024, cx: s * x, cz: z + 0.05 }, { y: 0.43, x: 0.034, z: 0.034, cx: s * x, cz: z + 0.05 }], L, { nu: 8, steps: 1 }); onSide(c, s, () => window(c, 0, 0.28, w / 2, 0.16, 0.15, { frame: L })); }
  c.pane(0, 0.23, z + 0.004, 0.19, 0.27, L); c.pane(0, 0.225, z + 0.008, 0.155, 0.25, ink('#7a4422', 0.5)); c.pane(0, 0.225, z + 0.011, 0.008, 0.25, D); awning(c, 0, 0.56, z, w + 0.06, { n: 9, out: 0.13, drop: 0.09, a: D, b: L });
  c.box([0, 0.595, 0], [w + 0.08, 0.06, d + 0.08], 0.016, W); c.box([0, 0.65, 0], [w + 0.02, 0.08, d + 0.02], 0.016, lighter(D, 0.12), { open: 'yY' }); c.at({ p: [0, 0.69, 0] }, () => flat(c, 0, w + 0.07, d + 0.07, W, ink('#c98f4e', 0.65))); c.box([-0.2, 0.735, -0.06], [0.14, 0.07, 0.12], 0.012, L, { open: 'y' }); c.box([0.2, 0.73, -0.08], [0.18, 0.05, 0.1], 0.012, LOOK.GLASS, { open: 'y' }); c.at({ p: [0, 0.68, z + 0.02] }, () => { c.slab([[-0.19, -0.05], [0.19, -0.05], ...arc(0, 0.0, 0.19, 0, 180, 12)], 0.07, 0.014, W); c.slab([[-0.15, -0.02], [0.15, -0.02], ...arc(0, 0.01, 0.145, 0, 180, 12)], 0.085, 0.01, L); });
  // A star: the club is where one is seen.
  c.at({ p: [0, 0.755, z + 0.066] }, () => c.slab(Array.from({ length: 10 }, (_, i): V2 => { const a = (90 + i * 36) * Math.PI / 180, r = i % 2 ? 0.038 : 0.088; return [Math.cos(a) * r, Math.sin(a) * r]; }), 0.03, 0.01, ink('#f0523d', 0.4), { back: false }));
}
function rest(c: Clay) {
  const wood = ink('#a9713f', 0.6); c.at({ r: [0, 38, 0], s: 1.08 }, () => {
    house(c, { w: 0.44, d: 0.52, h: 0.34, rise: 0.28, wall: LOOK.CREAM, roof: LOOK.ROOF, over: 0.07 }, (z) => { c.box([-0.06, 0.15, z + 0.004], [0.11, 0.22, 0.02], 0.005, wood, { open: 'z' }); window(c, 0.12, 0.19, z, 0.09, 0.11); c.ball([0, 0.44, z + 0.004], [0.042, 0.042, 0.012], ink('#8a5630', 0.6), { nu: 10, nv: 4 }); for (const x of [-0.18, 0.18]) c.box([x, 0.17, z + 0.085], [0.03, 0.3, 0.03], 0.006, wood, { open: 'yY' }); c.box([0, 0.325, z + 0.05], [0.42, 0.03, 0.12], 0.008, wood); }, () => { for (const s of [-1, 1]) onSide(c, s, () => { for (const k of [-0.12, 0.12]) window(c, k, 0.2, 0.22, 0.1, 0.12, { frame: ink('#8a5630', 0.6) }); }); });
    c.box([0, 0.035, 0.33], [0.5, 0.07, 0.19], 0.014, ink('#d9ad78', 0.65), { open: 'y' }); c.box([0, 0.018, 0.43], [0.56, 0.036, 0.13], 0.01, ink('#c9965c', 0.65), { open: 'y' }); c.box([0.14, 0.62, -0.1], [0.08, 0.17, 0.08], 0.012, LOOK.STONE, { open: 'y' }); c.box([0.14, 0.71, -0.1], [0.1, 0.026, 0.1], 0.008, darker(LOOK.STONE, 0.2));
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) c.ball([s * 0.3, 0.055, -0.2 + i * 0.125], [0.065, 0.075 + (i % 2) * 0.012, 0.08], i % 2 ? LOOK.GREEN : lighter(LOOK.GREEN, 0.1), { nu: 8, nv: 5 });
  }); c.shade([], 0.25);
}
/** Coins on top of each other: one turned shape with grooves. */
const pile = (c: Clay, x: number, z: number, n: number, r = 0.17) => { const h = 0.056, line: V2[] = []; for (let i = 0; i < n; i++) line.push([r * 0.93, i * h], [r, i * h + 0.012], [r, i * h + h - 0.012], [r * 0.93, i * h + h]); line.push([r * 0.79, n * h], [r * 0.76, n * h - 0.007], [0, n * h - 0.007]); c.at({ p: [x, 0, z] }, () => c.turn(line, (px, py, pz) => { const q = Math.hypot(px, pz); return q < r * 0.78 ? DEEP : q < r * 0.95 && py < n * h - 0.01 ? darker(GOLD, 0.3) : Math.floor(py / h) % 2 ? GOLD : lighter(GOLD, 0.14); }, { nu: 18, sharp: 200 })); c.at({ p: [x, n * h, z], r: [-90, 0, 0] }, () => (c.fine > 1 ? rupee(c, [0, 0, 0], r * 1.1, 0.014, PALE) : mark(c, [0, 0, 0.001], r * 1.15, PALE))); };
/** A bundle of notes with a paper band. */
const notes = (c: Clay, p: V3, turn: V3, k = 1) => c.at({ p, r: turn, s: k }, () => { const g = ink('#54b26a', 0.6); c.box([0, 0.055, 0], [0.5, 0.11, 0.26], 0.012, (_x, y) => (Math.abs(y) > 0.045 ? g : lighter(g, 0.55)), { open: 'y' }); c.box([0, 0.055, 0], [0.11, 0.122, 0.272], 0.01, ink('#fff3cf', 0.55), { open: 'y' }); for (const s of [-1, 1]) c.at({ p: [s * 0.145, 0.1115, 0], r: [-90, 0, 0] }, () => c.sheet(arc(0, 0, 0.055, 0, 330, 11), 0, lighter(g, 0.6))); });
function salary(c: Clay) { notes(c, [0.04, 0, -0.16], [0, 12, 0], 1.25); notes(c, [0.05, 0.138, -0.17], [0, -6, 0], 1.2); pile(c, -0.25, 0.1, 5); pile(c, 0.1, 0.2, 3); pile(c, 0.36, 0.06, 2, 0.15); c.at({ p: [-0.02, 0.16, 0.37], r: [-16, 14, 0], s: 0.34 }, () => coin(c)); c.shade([[0, 0.1, 0, 0.2, 0.2]], 0.3); }
function gift(c: Clay) {
  const red = ink('#ee4f3a', 0.42), gold = ink('#ffc83d', 0.34); c.at({ r: [0, 26, 0] }, () => {
    c.pillow([0, 0.22, 0], [0.52, 0.44, 0.52], 0.035, (_x, y) => mix(darker(red, 0.2), red, smooth(-0.2, 0.05, y)), { steps: 1 }); c.pillow([0, 0.48, 0], [0.6, 0.14, 0.6], 0.035, lighter(red, 0.06), { steps: 1 });
    for (const a of [0, 90]) c.at({ r: [0, a, 0] }, () => { c.box([0, 0.215, 0], [0.13, 0.44, 0.535], 0.01, gold, { open: 'y' }); c.box([0, 0.48, 0], [0.14, 0.155, 0.615], 0.012, gold); });
    for (const s of [-1, 1]) { c.tube([[s * 0.02, 0.56, 0], [s * 0.12, 0.7, 0.03], [s * 0.25, 0.73, 0.04], [s * 0.27, 0.63, 0.04], [s * 0.14, 0.575, 0.02], [s * 0.02, 0.57, 0]], [0.03, 0.062, 0.07, 0.066, 0.05, 0.03], (x, _y, _z, u) => (Math.sin(u * Math.PI * 2) > 0.2 ? gold : darker(gold, 0.06 + 0.1 * (1 - Math.abs(x)))), { nu: 8, steps: 3, flat: 1.15, up: [0, 0, 1] }); c.tube([[s * 0.02, 0.565, 0.03], [s * 0.11, 0.575, 0.13], [s * 0.17, 0.562, 0.24]], [0.035, 0.045, 0.05], gold, { nu: 6, steps: 2, flat: 0.35, up: [0, 1, 0] }); } c.ball([0, 0.6, 0.015], [0.065, 0.055, 0.065], lighter(gold, 0.15), { nu: 10, nv: 7 });
  }); c.shade([], 0.3);
}
function moneybag(c: Clay) {
  const bag = ink('#f7bf3d', 0.5), rope = ink('#a9642a', 0.6); c.loft([{ y: 0, x: 0, z: 0 }, { y: 0.005, x: 0.2, z: 0.18 }, { y: 0.09, x: 0.31, z: 0.27 }, { y: 0.24, x: 0.335, z: 0.29 }, { y: 0.4, x: 0.27, z: 0.235 }, { y: 0.53, x: 0.14, z: 0.13 }, { y: 0.575, x: 0.1, z: 0.095 }], (_x, y, _z, u) => mix(mix(darker(bag, 0.28), bag, smooth(0, 0.25, y)), darker(bag, 0.3), smooth(0.36, 0.56, y) * (0.5 + 0.5 * Math.cos(u * Math.PI * 2 * 7))), { nu: 28, steps: 3 });
  c.loft([{ y: 0.575, x: 0.1, z: 0.095 }, { y: 0.64, x: 0.135, z: 0.125 }, { y: 0.72, x: 0.2, z: 0.17 }], (_x, _y, _z, u) => mix(darker(bag, 0.22), lighter(bag, 0.1), 0.5 + 0.5 * Math.cos(u * Math.PI * 14)), { nu: 28, steps: 2 }); c.loft([{ y: 0.715, x: 0.2, z: 0.17 }, { y: 0.72, x: 0.18, z: 0.15 }, { y: 0.62, x: 0.08, z: 0.075 }], darker(bag, 0.35), { nu: 28, steps: 1 }); c.tube(arc(0, 0, 1, 0, 330, 11).map(([x, y]): V3 => [x * 0.112, 0.58, y * 0.106]), 0.026, rope, { nu: 6, steps: 1, loop: true });
  for (const s of [-1, 1]) c.tube([[0.03 * s, 0.58, 0.11], [0.09 * s, 0.5, 0.2], [0.07 * s, 0.43, 0.25]], [0.018, 0.016, 0.02], rope, { nu: 5, steps: 2 }); rupee(c, [0, 0.262, 0.284], 0.27, 0.05, ink('#8d4f1c', 0.45), [-14, 0, 0]); c.shade([], 0.3);
}
function bill(c: Clay) {
  const paper = ink('#f9fcff', 0.6), blue = ink('#4f97cf', 0.5), w = 0.3, h = 0.4, zig = 8, teeth: V2[] = Array.from({ length: zig * 2 + 1 }, (_, i): V2 => [w - i * w / zig, h + (i % 2 ? 0.035 : 0)]), line: V2[] = [[-w, -h], [w, -h], ...teeth];
  c.at({ p: [0, 0.44, 0], r: [-22, 0, 0] }, () => { c.slab(line, 0.05, 0.01, paper, { side: blue }); const z = 0.027; rupee(c, [0, 0.235, z], 0.19, 0.012, blue); for (const [y, a, b] of [[0.09, -0.21, 0.07], [0.0, -0.21, 0.05], [-0.09, -0.21, 0.09]] as const) { c.pane((a + b) / 2, y, z + 0.003, b - a, 0.03, blue); c.pane(0.17, y, z + 0.003, 0.09, 0.03, lighter(blue, 0.3)); } c.pane(0, -0.18, z + 0.003, 0.44, 0.012, lighter(blue, 0.4)); c.pane(-0.09, -0.27, z + 0.003, 0.24, 0.045, ink('#e24a43', 0.5)); c.pane(0.16, -0.27, z + 0.003, 0.12, 0.045, blue); });
}
function question(c: Clay) {
  const red = ink('#ea4a3e', 0.34), dye: Dye = (_x, y) => mix(red, lighter(red, 0.12), smooth(-0.1, 0.45, y)); c.at({ p: [0, 0.5, 0], r: [-12, 0, 0] }, () => { c.slab(ribbon([...arc(0, 0.2, 0.185, 168, -40, 12), [0.06, -0.01], [0.015, -0.075], [0.0, -0.17]], 0.078, 5), 0.17, 0.035, dye, { side: darker(red, 0.12), sharp: 50 }); c.at({ p: [0, -0.345, 0] }, () => c.slab(arc(0, 0, 0.092, 0, 342, 19), 0.17, 0.035, dye, { side: darker(red, 0.12) })); });
}
export const THINGS = { club, rest, salary, gift, moneybag, bill, question } as const;
