/** Figures that are only needed for the pictures on the buttons. The game itself does not load this file; tools/business-pictures.mjs takes the pictures. */
import type { Mood } from '../api.ts';
import { arc, Clay, darker, ink, lighter, mix, smooth, type Dye, type Ink, type V2, type V3 } from './clay.ts';
import { awning, bush, house, LOOK, steps, wall, window } from './houses.ts';
import { GOLD } from './things.ts';

/** el: how far the camera looks down; yaw, pitch: how the thing is turned. list: made of figures of the game. */
export interface Icon { make: (c: Clay) => void; el?: number; yaw?: number; pitch?: number; list?: { m: string; at?: [number, number]; yaw?: number; pitch?: number; roll?: number; y?: number; scale?: number; color?: string; mood?: Mood; door?: number }[] }
const WHITE = ink('#ffffff', 0.5), WOOD = ink('#a9693a', 0.5), STEEL = ink('#c3ccd8', 0.25), SLATE = ink('#46608c', 0.35), BLUE = ink('#2f86e0', 0.35), RED = ink('#ea4a3e', 0.35), SKIN = ink('#fbc58d', 0.55), PAPER = ink('#fffdf6', 0.6);
const rounded = (w: number, h: number, r: number, n = 5): V2[] => [...arc(w - r, h - r, r, 0, 90, n), ...arc(r - w, h - r, r, 90, 180, n), ...arc(r - w, r - h, r, 180, 270, n), ...arc(w - r, r - h, r, 270, 360, n)];

function door(c: Clay) {
  const W: Dye = (_x, y) => mix(darker(WOOD, 0.14), lighter(WOOD, 0.08), smooth(-0.5, 0.5, y)), deep = darker(WOOD, 0.34);
  c.slab([[-0.36, -0.56], [0.36, -0.56], [0.36, 0.56], [-0.36, 0.56]], 0.13, 0.02, darker(WOOD, 0.22), { holes: [[[-0.275, -0.5], [0.275, -0.5], [0.275, 0.475], [-0.275, 0.475]]] }); c.box([0, -0.02, -0.005], [0.57, 1.02, 0.07], 0.012, W);
  for (const [y, h] of [[0.235, 0.36], [-0.285, 0.34]] as const) { c.box([0, y, 0.03], [0.4, h, 0.03], 0.012, deep); c.box([0, y, 0.042], [0.33, h - 0.07, 0.03], 0.016, lighter(WOOD, 0.1)); }
  c.ball([0.215, -0.03, 0.075], [0.042, 0.042, 0.03], GOLD, { nu: 12, nv: 8 }); c.tube([[0.215, -0.03, 0.1], [0.11, -0.03, 0.105]], 0.022, GOLD, { nu: 8, steps: 1 }); c.box([0, -0.575, 0.04], [0.84, 0.05, 0.24], 0.014, LOOK.STONE);
}
function book(c: Clay) {
  const cover = ink('#c4572f', 0.45), page = (s: number, k: number) => (u: number, v: number): V3 => { const t = s > 0 ? u : 1 - u; return [s * t * 0.6, 0.05 + k + 0.115 * Math.sin(Math.min(1, t * 1.35) * Math.PI * 0.72) * (1 - 0.35 * t), (0.5 - v) * 0.86]; };
  c.at({ r: [22, 0, 0] }, () => {
    for (const s of [-1, 1]) c.box([s * 0.325, 0.012, 0], [0.66, 0.04, 0.95], 0.014, cover, { turn: [0, 0, s * 3] }); c.tube([[0, 0.0, -0.46], [0, 0.0, 0.46]], 0.045, darker(cover, 0.2), { nu: 8, steps: 1 });
    for (const s of [-1, 1]) { c.skin(12, 1, false, page(s, 0), (_x, _y, _z, u) => mix(darker(PAPER, 0.24), PAPER, smooth(0, 0.3, s > 0 ? u : 1 - u))); c.skin(12, 1, false, (u, v) => { const p = page(s, 0)(u, 0); return [p[0], v * p[1] + (1 - v) * 0.03, p[2]]; }, (_x, _y, _z, _u, v) => (v > 0.5 ? darker(PAPER, 0.04) : darker(PAPER, 0.22))); c.skin(1, 1, false, (u, v) => { const p = page(s, 0)(s > 0 ? 1 : 0, s > 0 ? u : 1 - u); return [p[0], v * p[1] + (1 - v) * 0.03, p[2]]; }, darker(PAPER, 0.12)); for (let i = 0; i < 5; i++) c.skin(8, 1, false, (u, v) => page(s, 0.004)(0.17 + u * (i === 4 ? 0.4 : 0.66), 0.8 - i * 0.145 + (v - 0.5) * 0.045), ink(i ? '#9fb4cc' : '#d9694a', 0.6)); }
    c.box([0.2, 0.075, 0.47], [0.07, 0.012, 0.2], 0.004, RED);
  });
}
function notes(c: Clay, ink1: Ink) { const d = darker(ink1, 0.1); for (const [x, y] of [[-0.3, -0.36], [0.27, -0.26]] as const) { c.at({ p: [x - 0.085, y, 0], r: [0, 0, 22] }, () => c.ball([0, 0, 0], [0.18, 0.135, 0.12], ink1, { nu: 18, nv: 12 })); c.box([x + 0.055, y + 0.34, 0], [0.07, 0.68, 0.09], 0.02, d); } c.slab([[-0.28, 0.2], [0.36, 0.31], [0.36, 0.52], [-0.28, 0.41]], 0.11, 0.02, ink1); }
function globe(c: Clay) {
  const sea = ink('#58aef0', 0.2), line = ink('#f4fbff', 0.35), R = 0.5; c.ball([0, 0, 0], R, (_x, y) => mix(darker(sea, 0.16), sea, smooth(-0.5, 0.1, y)), { nu: 32, nv: 20 });
  c.at({ r: [0, 0, -14] }, () => { for (const a of [0, 60, 120]) c.at({ r: [0, a + 12, 0] }, () => c.tube(arc(0, 0, R + 0.004, 0, 330, 23).map(([x, y]): V3 => [x, y, 0]), 0.021, line, { nu: 6, steps: 1, loop: true })); for (const y of [-0.27, 0, 0.27]) { const r = Math.sqrt(R * R - y * y) + 0.004; c.tube(arc(0, 0, r, 0, 345, 23).map(([x, z]): V3 => [x, y, z]), 0.021, line, { nu: 6, steps: 1, loop: true }); } });
}
function bubble(c: Clay) {
  const line = (e: number): V2[] => { const r = 0.34 + e, x = 0.2, y = 0.05; return [...arc(x, y, r, 0, 90, 8), ...arc(-x, y, r, 90, 180, 8), ...arc(-x, y, r, 180, 222, 4), [-0.43 - e * 1.1, -0.5 - e * 1.5], [-0.08 + e * 0.6, -0.285 - e], ...arc(x, y, r, 270, 360, 8)]; };
  c.slab(line(0.045), 0.16, 0.03, ink('#2f66a8', 0.4), { sharp: 60 }); c.at({ p: [0, 0, 0.06] }, () => c.slab(line(0), 0.16, 0.05, WHITE, { sharp: 60 })); for (const x of [-0.24, 0, 0.24]) c.ball([x, 0.05, 0.145], [0.068, 0.068, 0.035], ink('#2c5f9e', 0.3), { nu: 14, nv: 8 });
}
/** Two hands that hold each other: the front one from the right, its fingers around the other. */
function handshake(c: Clay) {
  const a = ink('#eaa970', 0.55), b = ink('#ffd0a0', 0.55), finger = (pts: readonly V3[], r: readonly number[], dye: Ink) => c.tube(pts, r, dye, { nu: 12, steps: 3 }), arm = (s: number, z: number, dye: Ink) => c.tube([[s * 0.42, 0.2, z * 0.4], [s * 0.3, 0.13, z * 0.6], [s * 0.14, 0.03, z], [-s * 0.03, -0.04, z]], [0.135, 0.15, 0.185, 0.16], dye, { nu: 16, steps: 3, flat: 0.68, up: [0, 0, 1] });
  // From the left, behind; its finger tips come out below.
  arm(-1, -0.02, a); for (let i = 0; i < 3; i++) finger([[0.02 + i * 0.085, -0.13 + i * 0.03, 0.02], [0.055 + i * 0.1, -0.235 + i * 0.05, 0.05], [0.03 + i * 0.1, -0.27 + i * 0.055, 0.11]], [0.064, 0.064, 0.056], a);
  // From the right, in front; the thumbs lie on top of each other.
  finger([[-0.22, 0.15, 0.06], [-0.09, 0.215, 0.12], [0.06, 0.2, 0.14]], [0.075, 0.072, 0.06], a); arm(1, 0.075, b); finger([[0.2, 0.14, 0.11], [0.06, 0.165, 0.2], [-0.08, 0.13, 0.215]], [0.078, 0.073, 0.06], b);
  for (let i = 0; i < 4; i++) finger([[0.07 - i * 0.015, 0.045 - i * 0.083, 0.16], [-0.11 - i * 0.002, 0.0 - i * 0.086, 0.185], [-0.255 + i * 0.026, -0.03 - i * 0.079, 0.12]], [0.06, 0.058, 0.05], b);
  for (const [s, color] of [[-1, ink('#2f86e0', 0.5)], [1, ink('#f0653a', 0.5)]] as const) { c.tube([[s * 0.375, 0.17, 0.01], [s * 0.455, 0.215, 0.01]], [0.178, 0.184], WHITE, { nu: 18, steps: 1, flat: 0.82, up: [0, 0, 1] }); c.tube([[s * 0.465, 0.222, 0], [s * 0.48, 0.231, 0], [s * 0.495, 0.24, 0]], [0.195, 0.2, 0.2], color, { nu: 30, steps: 2, flat: 0.82, up: [0, 0, 1] }); }
}
function build(c: Clay, roof: Ink, heart = false) {
  const W = ink('#fff3dc', 0.6); house(c, { w: 0.56, d: 0.44, h: 0.4, rise: 0.3, wall: W, roof, over: 0.085 }, (z) => { c.pane(0, 0.17, z + 0.004, 0.2, 0.3, darker(WOOD, 0.25)); c.box([0, 0.16, z + 0.006], [0.165, 0.27, 0.025], 0.01, WOOD, { open: 'z' }); c.ball([0.05, 0.15, z + 0.022], 0.015, GOLD, { nu: 7, nv: 5 }); for (const s of [-1, 1]) window(c, s * 0.185, 0.22, z, 0.1, 0.11); steps(c, 0, z, 0.26, 1); if (heart) c.ball([0, 0.46, z], [0.055, 0.055, 0.02], LOOK.GLASS, { nu: 12, nv: 6 }); else window(c, 0, 0.46, z, 0.085, 0.085, { sill: false }); });
  for (const s of heart ? [1] : [-1, 1]) { c.box([s * 0.2, 0.63, -0.05], [0.09, 0.24, 0.09], 0.012, ink('#b9876a', 0.6), { open: 'y' }); c.box([s * 0.2, 0.75, -0.05], [0.12, 0.035, 0.12], 0.01, ink('#8f6650', 0.6)); } bush(c, -0.27, 0.27, 0.085); bush(c, 0.22, 0.27, 0.085); c.shade([], 0.2);
}
function shop(c: Clay) {
  const W = ink('#fff1d8', 0.6), w = 0.74, h = 0.6, d = 0.42, z = d / 2; c.box([0, 0.025, 0.03], [w + 0.1, 0.05, d + 0.12], 0.014, ink('#8b93a1', 0.6)); c.box([0, 0.04 + h / 2, 0], [w, h, d], 0.014, wall(W, h));
  c.box([-0.14, 0.25, z], [0.36, 0.26, 0.03], 0.01, ink('#8a5230', 0.5)); c.pane(-0.14, 0.255, z + 0.017, 0.3, 0.2, (x, y) => (x - y > -0.41 && x - y < -0.33 ? ink('#dff6ff', 0.2) : ink('#6fc9ea', 0.2))); c.box([0.22, 0.22, z + 0.006], [0.2, 0.36, 0.03], 0.01, WOOD); c.ball([0.15, 0.22, z + 0.026], 0.018, GOLD, { nu: 8, nv: 5 });
  awning(c, 0, 0.72, z - 0.02, w + 0.12, { n: 7, out: 0.24, drop: 0.2, a: RED }); c.box([0, 0.715, -0.02], [w + 0.13, 0.06, d + 0.02], 0.02, darker(RED, 0.1)); c.shade([], 0.2);
}
function lock(c: Clay, open: boolean) {
  const g: Dye = (_x, y) => mix(ink('#f0a01e', 0.3), ink('#ffd24a', 0.26), smooth(-0.3, 0.25, y)), hook = [[-0.2, 0.12], [-0.2, 0.36], ...arc(0, 0.4, 0.2, 180, 0, 8).slice(1), [0.2, open ? 0.33 : 0.12]] as V2[];
  c.at(open ? { p: [-0.2, 0.1, 0], r: [0, -38, 0] } : {}, () => c.tube(hook.map(([x, y]): V3 => [open ? x + 0.2 : x, y, 0]), 0.058, STEEL, { nu: 12, steps: 2, up: [0, 0, 1] })); c.at({ p: [0, -0.16, 0] }, () => { c.pillow([0, 0, 0], [0.72, 0.56, 0.3], 0.09, g, { steps: 3 }); c.slab(rounded(0.3, 0.22, 0.05), 0.31, 0.01, ink('#ffdc6a', 0.3)); c.ball([0, 0.05, 0.155], [0.068, 0.068, 0.014], ink('#5b3410', 0.5), { nu: 14, nv: 6 }); c.slab([[-0.045, -0.13], [0.045, -0.13], [0.024, 0.04], [-0.024, 0.04]], 0.336, 0.004, ink('#5b3410', 0.5)); });
}
function scroll(c: Clay) {
  const p = ink('#ffe9ba', 0.6), e = ink('#e8b76a', 0.6); c.skin(1, 14, false, (u, v) => [(u - 0.5) * 0.74, (v - 0.5) * 0.86, 0.03 * Math.sin(v * Math.PI * 2)], (_x, _y, _z, _u, v) => mix(darker(p, 0.25), p, smooth(0, 0.16, v) * smooth(1, 0.84, v)));
  c.skin(1, 14, false, (u, v) => [(0.5 - u) * 0.74, (v - 0.5) * 0.86, 0.03 * Math.sin(v * Math.PI * 2) - 0.012], e); for (const s of [-1, 1]) { const y = s * 0.45, z = s * 0.05; c.tube([[-0.43, y, z], [0.43, y, z]], 0.088, p, { nu: 16, steps: 1 }); for (const x of [-1, 1]) { c.ball([x * 0.44, y, z], [0.025, 0.07, 0.07], e, { nu: 10, nv: 8 }); c.ball([x * 0.49, y, z], [0.045, 0.045, 0.045], WOOD, { nu: 10, nv: 8 }); } }
  for (let i = 0; i < 4; i++) c.pane(i === 3 ? -0.1 : 0, 0.2 - i * 0.135, 0.034 * Math.sin((0.5 + (0.2 - i * 0.135) / 0.86) * Math.PI * 2) + 0.012, i === 3 ? 0.34 : 0.54, 0.042, i ? ink('#a97b4c', 0.6) : ink('#d05a3c', 0.6));
}
function trophy(c: Clay) {
  const g: Dye = (_x, y) => mix(ink('#f2a01c', 0.25), ink('#ffd54f', 0.22), smooth(0.1, 0.8, y)), wood = ink('#8a4f2b', 0.45); c.box([0, 0.06, 0], [0.46, 0.12, 0.46], 0.02, wood); c.box([0, 0.15, 0], [0.34, 0.07, 0.34], 0.016, darker(wood, 0.15)); c.pane(0, 0.06, 0.232, 0.24, 0.065, GOLD);
  c.turn([[0.14, 0.185], [0.135, 0.21], [0.07, 0.25], [0.05, 0.31], [0.07, 0.36], [0.16, 0.42], [0.25, 0.53], [0.29, 0.66], [0.305, 0.84], [0.325, 0.865], [0.31, 0.89], [0.285, 0.88], [0.27, 0.8], [0.2, 0.55], [0, 0.48]], g, { nu: 30, sharp: 200 }); for (const s of [-1, 1]) c.tube([[s * 0.28, 0.78, 0], [s * 0.42, 0.79, 0], [s * 0.47, 0.67, 0], [s * 0.38, 0.54, 0], [s * 0.22, 0.49, 0]], [0.034, 0.036, 0.036, 0.034, 0.03], g, { nu: 9, steps: 4 });
  c.at({ p: [0, 0.66, 0.285], r: [-9, 0, 0] }, () => c.slab(star(0.135, 0.06), 0.05, 0.014, ink('#fff3b8', 0.3)));
}
const star = (a: number, b: number): V2[] => Array.from({ length: 10 }, (_, i): V2 => { const t = (90 + i * 36) * Math.PI / 180, r = i % 2 ? b : a; return [Math.cos(t) * r, Math.sin(t) * r]; });
function hammer(c: Clay) {
  const w = ink('#b8743f', 0.4), d = ink('#8f5229', 0.42), barrel = (x: number, h: number): V2[] => [[0, -h], [x * 0.9, -h], [x, -h + 0.02], [x, h - 0.02], [x * 0.9, h], [0, h]];
  c.at({ p: [0.1, -0.3, 0] }, () => { c.turn([[0, -0.07], [0.36, -0.07], [0.38, -0.05], [0.38, 0.01], [0.33, 0.04], [0.3, 0.07], [0, 0.07]], d, { nu: 30 }); c.turn([[0.345, 0.032], [0.35, 0.045], [0.33, 0.055]], GOLD, { nu: 30 }); });
  c.at({ p: [-0.06, 0.15, 0.02], r: [0, 0, 36] }, () => { c.at({ r: [0, 0, 90] }, () => { c.turn(barrel(0.165, 0.27), w, { nu: 24 }); for (const s of [-1, 1]) { c.at({ p: [0, s * 0.235, 0] }, () => c.turn(barrel(0.19, 0.06), d, { nu: 24 })); c.at({ p: [0, s * 0.15, 0] }, () => c.turn(barrel(0.175, 0.02), GOLD, { nu: 24 })); } }); c.tube([[0, -0.12, 0], [0, -0.3, 0.06], [0, -0.52, 0.14]], [0.042, 0.05, 0.06], d, { nu: 12, steps: 2 }); });
}
function bell(c: Clay) { const g: Dye = (_x, y) => mix(ink('#f0991a', 0.25), ink('#ffd44c', 0.22), smooth(-0.35, 0.3, y)); c.turn([[0.36, -0.34], [0.44, -0.34], [0.45, -0.3], [0.41, -0.24], [0.33, -0.1], [0.29, 0.1], [0.25, 0.25], [0.17, 0.36], [0.07, 0.41], [0, 0.42]], g, { nu: 32, sharp: 80 }); c.turn([[0, -0.335], [0.36, -0.34]], darker(GOLD, 0.5), { nu: 24 }); c.ball([0, -0.38, 0], [0.11, 0.1, 0.11], darker(GOLD, 0.22), { nu: 14, nv: 10 }); c.tube(arc(0, 0.46, 0.075, -60, 240, 10).map(([x, y]): V3 => [x, y, 0]), 0.03, g, { nu: 9, steps: 1 }); c.turn([[0.375, -0.2], [0.392, -0.195], [0.37, -0.15], [0.352, -0.152]], ink('#fff0a8', 0.3), { nu: 32 }); }
function gear(c: Clay) {
  const g: Dye = (_x, y) => mix(ink('#7d93b2', 0.35), ink('#b4c6dd', 0.3), smooth(-0.45, 0.45, y)), n = 8, line: V2[] = []; for (let i = 0; i < n; i++) for (const [a, r] of [[-15, 0.37], [-9.5, 0.5], [9.5, 0.5], [15, 0.37]] as const) { const t = (i * 360 / n + a + 22.5) * Math.PI / 180; line.push([Math.cos(t) * r, Math.sin(t) * r]); }
  c.slab(line, 0.2, 0.035, g, { holes: [arc(0, 0, 0.15, 0, 345, 23)], sharp: 20 }); c.at({ r: [90, 0, 0] }, () => c.turn([[0.255, 0.09], [0.29, 0.09], [0.28, 0.125], [0.18, 0.125], [0.165, 0.09]], ink('#d7e3f2', 0.3), { nu: 28 }));
}
function friends(c: Clay) { for (const [x, z, k, hex] of [[-0.3, -0.12, 0.86, '#f5b921'], [0.3, -0.12, 0.86, '#56b64a'], [0, 0.1, 1, '#2f86e0']] as const) c.at({ p: [x, 0, z], s: k }, () => { const q = ink(hex, 0.35); c.loft([{ y: 0, x: 0, z: 0 }, { y: 0.002, x: 0.25, z: 0.17 }, { y: 0.05, x: 0.27, z: 0.19 }, { y: 0.2, x: 0.235, z: 0.165 }, { y: 0.32, x: 0.13, z: 0.12 }, { y: 0.36, x: 0, z: 0 }], (_x, y) => mix(darker(q, 0.2), q, smooth(0, 0.16, y)), { nu: 24, steps: 3 }); c.ball([0, 0.52, 0], 0.195, lighter(q, 0.1), { nu: 24, nv: 16 }); }); c.shade([[0, 0.5, 0.1, 0.2, 0.3]], 0.2); }
function phone(c: Clay) {
  c.slab(rounded(0.33, 0.6, 0.09), 0.11, 0.025, ink('#2f3c55', 0.3), { side: ink('#5b6f93', 0.3) }); c.slab(rounded(0.285, 0.53, 0.05), 0.115, 0.002, (x, y) => mix(ink('#2f86e0', 0.2), ink('#8fd0ff', 0.2), smooth(-0.55, 0.5, y + x * 0.3))); c.slab(rounded(0.075, 0.014, 0.013, 3), 0.12, 0, ink('#22304a', 0.4), {}); c.at({ p: [0, 0.465, 0] }, () => c.slab(rounded(0.075, 0.02, 0.018, 3), 0.122, 0.001, ink('#22304a', 0.4)));
  c.at({ p: [0, 0.04, 0.12], r: [16, 34, 0], s: 0.34 }, () => THINGS_DIE(c)); c.at({ p: [0, -0.34, 0] }, () => c.slab(rounded(0.17, 0.065, 0.064, 5), 0.15, 0.014, ink('#ffce43', 0.35)));
}
const THINGS_DIE = (c: Clay) => { c.pillow([0, 0, 0], [1, 1, 1], 0.2, WHITE, { steps: 2 }); const pip = (r: V3, at: readonly V2[]) => c.at({ r }, () => { for (const [x, y] of at) c.ball([x, y, 0.495], [0.1, 0.1, 0.014], RED, { nu: 12, nv: 4 }); }); pip([0, 0, 0], [[-0.22, 0.22], [0.22, -0.22]]); pip([0, -90, 0], [[-0.22, 0.22], [0, 0], [0.22, -0.22]]); pip([-90, 0, 0], [[0, 0]]); };
const none = () => { /* made of figures of the game */ };
/** A piece of the board, 4.4 x 2.7, for the big pictures: pale blue with two rows of spaces. */
function plate(c: Clay) {
  const edge = ink('#9cc6e8', 0.45), top = ink('#f2f8fe', 0.6), line = ink('#a9c6e0', 0.6), W = 2.2, D = 1.35; c.at({ p: [0, -0.09, 0], r: [-90, 0, 0] }, () => { c.slab(rounded(W, D, 0.26, 8), 0.18, 0.04, edge); c.slab(rounded(W - 0.08, D - 0.08, 0.2, 8), 0.186, 0.004, top); });
  const flat = (x: number, z: number, w: number, d: number, dye: Ink, y = 0.006) => c.skin(1, 1, false, (u, v) => [x + (u - 0.5) * w, y, z + (0.5 - v) * d], dye), cols = ['#2f7fd0', '#f2c230', '#35a853', '#e24a43', '#2c4468'];
  for (const s of [-1, 1]) { flat(0, s * 0.5, W * 2 - 0.16, 0.014, line); for (let i = -2; i <= 2; i++) { const x = i * 0.84; flat(x + 0.42, s * 0.88, 0.014, 0.76, line); flat(x - 0.42, s * 0.88, 0.014, 0.76, line); flat(x, s * 0.57, 0.826, 0.13, ink(cols[(i + 2 + (s > 0 ? 2 : 0)) % 5]!, 0.5)); flat(x, s * 0.57 + 0.33, 0.52, 0.05, ink('#3d5876', 0.6)); flat(x, s * 0.57 + 0.47, 0.36, 0.05, ink('#6f9cca', 0.6)); } }
}
/** In the order of icons.md. */
export const ICONS: Record<string, Icon> = {
  door: { make: door, yaw: 20, el: 14 }, book: { make: book, el: 42 }, note: { make: (c) => notes(c, SLATE), yaw: -14, el: 12 },
  noteoff: { make: (c) => { notes(c, ink('#8fa3bf', 0.45)); c.tube([[-0.5, 0.48, 0.13], [0.5, -0.5, 0.13]], 0.055, RED, { nu: 10, steps: 1 }); }, yaw: -14, el: 12 },
  globe: { make: globe, el: 16 }, bubble: { make: bubble, yaw: -12, el: 10 }, handshake: { make: (c) => c.at({ s: [0.86, 1.12, 1] }, () => handshake(c)), el: 10 }, house: { make: (c) => build(c, LOOK.ROOF), yaw: 16, el: 20 }, shop: { make: shop, yaw: 14, el: 16 }, lock: { make: (c) => lock(c, false), yaw: 14, el: 14 }, unlock: { make: (c) => lock(c, true), yaw: 14, el: 14 },
  dice: { make: none, el: 34, list: [{ m: 'die', at: [-0.42, 0.25], yaw: 32, y: 0.5 }, { m: 'die', at: [0.56, -0.42], yaw: -28, y: 0.5, roll: 90, scale: 0.92 }] }, scroll: { make: scroll, yaw: -10, el: 14, pitch: -6 }, coin: { make: none, el: 8, list: [{ m: 'coin', yaw: 16 }] }, trophy: { make: trophy, yaw: 10, el: 16 }, hammer: { make: hammer, yaw: -14, el: 24 },
  jail: { make: none, el: 24, list: [{ m: 'jail', yaw: 22 }, { m: 'boy', color: '#f5b921', mood: 'jail', yaw: 22, scale: 0.82, at: [0.02, 0.05] }] }, moneybag: { make: none, el: 16, list: [{ m: 'moneybag', yaw: 8 }] }, bell: { make: bell, yaw: 0, el: 14, pitch: 0 }, gear: { make: gear, yaw: -16, el: 12 }, home: { make: (c) => build(c, ink('#3a8ee6', 0.5), true), yaw: -18, el: 20 }, people: { make: friends, el: 16 }, phone: { make: phone, yaw: -20, el: 14, pitch: -4 },
  gift: { make: none, el: 24, list: [{ m: 'gift' }] }, question: { make: none, el: 14, list: [{ m: 'question', yaw: -12 }] },
};
export const plateOf = plate;
