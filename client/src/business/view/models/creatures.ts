/** The two figures that are not people: the auto rickshaw, seen as a living toy, and the small elephant in its festival cloth. */
import { arc, Clay, darker, fabric, ink, lighter, mix, ribbon, smooth, spline, type Skin, type V2, type V3 } from './clay.ts';
import type { Joint, Moves, Pose } from './rig.ts';

const WHITE = ink('#fbfbf7', 0.45), EYE = ink('#1d110e', 0.2), SHINE = ink('#ffffff', 0.2), GOLD = ink('#ffc73a', 0.3), TYRE = ink('#2e3036', 0.6), DARK = ink('#25282f', 0.7);

/* ---------- auto rickshaw ---------- */
const FRONT: V3 = [0, 0.118, 0.345], BACK: V3 = [0.245, 0.125, -0.27];
export const AUTO: readonly Joint[] = [[[0, 0, 0], -1], [[0, 0.16, -0.05], 0], [FRONT, 0], [BACK, 0], [[-BACK[0], BACK[1], BACK[2]], 0]];
function wheel(c: Clay, p: V3, r: number, w: number) {
  const rim = ink('#e6e9ee', 0.35), half: V2[] = c.fine > 1 ? [[0, w * 0.4], [r * 0.5, w * 0.4], [r * 0.56, w * 0.5], [r * 0.9, w * 0.5], [r, w * 0.3]] : [[0, w * 0.42], [r * 0.55, w * 0.42], [r * 0.6, w * 0.5], [r, w * 0.36]];
  c.at({ p, r: [0, 0, -90] }, () => { c.turn([...half.map(([x, y]): V2 => [x, -y]), ...[...half].reverse()], (x, _y, z) => (Math.hypot(x, z) < r * 0.57 ? rim : TYRE), { nu: 15, sharp: 50 });
    // Spokes, so that one sees it turn.
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) c.at({ r: [s * -90, 0, 0], p: [0, s * w * 0.43, 0] }, () => c.at({ r: [0, 0, i * 90 + 20] }, () => c.pane(r * 0.29, 0, 0, r * 0.34, r * 0.17, ink('#8d98a8', 0.4)))); });
}
export function auto(c: Clay, color: string) {
  const hood = fabric(color, 0.55), body = ink('#3f5552', 0.42), yellow = ink('#ffc62e', 0.42), inside = ink('#23262d', 0.8), glass = ink('#a9cfe4', 0.12);
  c.bone = 1;
  // Underneath, the box with the seats, the dark inside.
  c.box([0, 0.3, -0.13], [0.56, 0.25, 0.52], 0.045, (_x, y) => mix(darker(body, 0.3), body, smooth(-0.13, 0, y)), { open: 'y' }); c.box([0, 0.425, -0.13], [0.575, 0.032, 0.53], 0.012, yellow);
  c.box([0, 0.62, -0.1], [0.42, 0.46, 0.44], 0.02, inside, { open: 'yY' }); c.box([0, 0.485, -0.2], [0.52, 0.1, 0.24], 0.035, ink('#a83a35', 0.55), { open: 'y' }); c.box([0, 0.62, -0.335], [0.52, 0.22, 0.09], 0.035, ink('#a83a35', 0.55), { open: 'y' });
  // The hood: a cloth over bows, round at its sides, from above the window down to the back.
  const line = [[0.33, 0.79], [0.335, 0.845], [0.29, 0.915], [0.17, 0.955], [0, 0.968], [-0.2, 0.958], [-0.33, 0.915], [-0.4, 0.82], [-0.418, 0.66], [-0.415, 0.43]] as const, over = (u: number, v: number, k: number): V3 => { const a = (u - 0.5) * Math.PI, t = v * 9, z = spline(line.map((q) => q[0]), t), y = spline(line.map((q) => q[1]), t), h = 1 - (1 - Math.max(0, Math.cos(a)) ** 0.5) * (0.17 - 0.1 * smooth(0.65, 1, v)); return [Math.sign(a) * Math.abs(Math.sin(a)) ** 0.5 * 0.298 * k, 0.56 + (y - 0.56) * h * k, -0.04 + (z + 0.04) * (h * 0.5 + 0.5) * k]; };
  c.skin(Math.round(14 * c.fine), Math.round(13 * c.fine), false, (u, v) => over(u, v, 1), (_x, y) => mix(darker(hood, 0.16), hood, smooth(0.45, 0.85, y)), false); c.skin(4, 7, false, (u, v) => over(0.02 + u * 0.96, v, 0.955), darker(hood, 0.45), true);
  for (const s of [0, 1]) c.tube(Array.from({ length: 10 }, (_, i) => over(s, i / 9, 0.985)), 0.016, darker(hood, 0.25), { nu: 5, steps: 1 }); c.tube([0, 0.15, 0.3, 0.5, 0.7, 0.85, 1].map((u) => over(u, 0, 0.99)), 0.018, darker(hood, 0.25), { nu: 5, steps: 1 }); for (const v of [0.34, 0.52]) c.tube([0.06, 0.2, 0.35, 0.5, 0.65, 0.8, 0.94].map((u) => over(u, v, 1.0)), 0.009, darker(hood, 0.25), { nu: 4, steps: 1 });
  for (const s of [-1, 1]) c.tube([[s * 0.28, 0.8, 0.285], [s * 0.287, 0.6, 0.285], [s * 0.285, 0.43, 0.27]], 0.02, yellow, { nu: 6, steps: 1 });
  // The nose: narrow below, with the lamps as eyes and a smile.
  const nose = [[0.15, 0.1, 0.1, 0.16], [0.2, 0.2, 0.17, 0.14], [0.33, 0.27, 0.235, 0.11], [0.47, 0.285, 0.235, 0.1], [0.53, 0.28, 0.2, 0.1]] as const;
  c.loft(nose.map(([y, x, z, cz]) => ({ y, x, z, cz, q: 2.7 })), (_x, y) => mix(darker(body, 0.28), body, smooth(0.16, 0.34, y)), { nu: 18, steps: c.fine > 1 ? 2 : 1 }); c.loft([{ y: 0.515, x: 0.288, z: 0.21, cz: 0.1, q: 2.7 }, { y: 0.53, x: 0.293, z: 0.215, cz: 0.1, q: 2.7 }, { y: 0.548, x: 0.28, z: 0.2, cz: 0.1, q: 2.7 }, { y: 0.55, x: 0, z: 0, cz: 0.1, q: 2.7 }], yellow, { nu: 20, steps: 1 });
  // The window in its yellow frame.
  c.at({ p: [0, 0.665, 0.285], r: [-9, 0, 0] }, () => {
    const box = (w: number, h: number, r: number): V2[] => [...arc(w - r, h - r, r, 0, 90, 3), ...arc(r - w, h - r, r, 90, 180, 3), ...arc(r - w, r - h, r, 180, 270, 3), ...arc(w - r, r - h, r, 270, 360, 3)];
    c.slab(box(0.268, 0.155, 0.07), 0.05, 0.014, yellow, { holes: [box(0.212, 0.107, 0.045)], back: false }); c.slab(box(0.225, 0.12, 0.05), 0.02, 0, (x, y) => (x + y * 0.9 > 0.02 ? lighter(glass, 0.35) : mix(darker(glass, 0.12), glass, smooth(-0.1, 0.1, y))), { back: false });
    for (const [x, w] of [[-0.06, 0.03], [0.0, 0.012]] as const) c.skin(1, 1, false, (u, v) => [x + (u - 0.5) * w * 2 + (v - 0.5) * 0.11, (v - 0.5) * 0.19, 0.012], lighter(glass, 0.75));
  });
  for (const s of [-1, 1]) {
    c.at({ p: [s * 0.15, 0.405, 0.322], r: [-14, s * 20, 0] }, () => { c.at({ r: [90, 0, 0] }, () => c.turn([[0.078, -0.02], [0.08, 0.008], [0.07, 0.02], [0.058, 0.014]], ink('#dfe5ec', 0.25), { nu: 15, sharp: 70 })); c.ball([0, 0, 0], [0.064, 0.064, 0.032], WHITE, { nu: 12, nv: 6 }); c.ball([-s * 0.01, -0.002, 0.014], [0.034, 0.044, 0.026], EYE, { nu: 11, nv: 4 }); c.ball([-0.016 - s * 0.01, 0.018, 0.034], [0.012, 0.014, 0.007], SHINE, { nu: 6, nv: 3 }); });
    c.tube([[s * 0.28, 0.56, 0.25], [s * 0.325, 0.6, 0.285]], 0.011, TYRE, { nu: 5, steps: 1 }); c.ball([s * 0.335, 0.635, 0.29], [0.034, 0.05, 0.022], TYRE, { nu: 9, nv: 6 });
    c.at({ p: BACK[0] * s > 0 ? [BACK[0], 0.2, BACK[2]] : [-BACK[0], 0.2, BACK[2]] }, () => c.ball([s * 0.005, 0, 0], [0.07, 0.085, 0.155], body, { nu: 11, nv: 5, low: -0.03 }));
  }
  const smile = ribbon([[-0.062, 0.018], [-0.03, -0.004], [0, -0.01], [0.03, -0.004], [0.062, 0.018]], [0.007, 0.011, 0.012, 0.011, 0.007], 2); c.at({ p: [0, 0.345, 0.346], r: [-10, 0, 0] }, () => c.slab(smile, 0.03, 0.005, yellow, { back: false }));
  // Mudguard and fork of the front wheel.
  c.at({ p: FRONT }, () => c.skin(10, 4, false, (u, v) => { const a = (-62 + v * 130) * Math.PI / 180, b = (u - 0.5) * 2, r = 0.15 - 0.022 * b * b; return [b * 0.062, Math.cos(a) * r, Math.sin(a) * r]; }, yellow, true)); c.tube([[0, 0.24, 0.2], [0, 0.2, 0.33]], 0.03, body, { nu: 7, steps: 1 });
  c.bone = 2; wheel(c, FRONT, 0.118, 0.085); c.bone = 3; wheel(c, BACK, 0.125, 0.09); c.bone = 4; wheel(c, [-BACK[0], BACK[1], BACK[2]], 0.125, 0.09);
  c.shade([[0, 0.3, 0, 0.16, 0.25]], 0.4);
}
/** A rolling toy has no legs: it bobs, leans, and nods. */
export const autoMoves: Moves = {
  walk(p, phase, on) { const s = Math.sin(phase * Math.PI * 2), c = Math.cos(phase * Math.PI); p.move(1, 0, 0.012 * on + Math.abs(s) * 0.022 * on); p.turn(1, s * 2.4 * on, 0, c * 3.2 * on); p.squash(1, 1 + s * 0.025 * on); for (const w of [2, 3, 4]) p.turn(w, phase * 250); },
  mood(p, m, t) {
    if (m === 'happy') { const f = (t * 1.7) % 1, air = Math.max(0, Math.sin(f * Math.PI)) ** 0.8; p.move(0, 0, air * 0.2); p.squash(0, 0.94 + air * 0.1); p.turn(0, -air * 13, 0, Math.sin(t * 5.3) * 7); for (const w of [2, 3, 4]) p.turn(w, t * 420); }
    else if (m === 'sad') { const k = smooth(0, 0.5, t); p.turn(1, 8 * k, 0, Math.sin(t * 2.6) * 1.5 * k * (t < 4 ? 1 : 0)); p.move(1, 0, -0.02 * k); p.squash(1, 1 - 0.06 * k); }
    else if (m === 'jail') { const w = Math.sin(t * 1.5); p.turn(1, 0, w * 5, w * 1.6); }
  },
};

/* ---------- elephant ---------- */
const LEGS: readonly V3[] = [[0.135, 0.3, 0.07], [-0.135, 0.3, 0.07], [0.135, 0.3, -0.27], [-0.135, 0.3, -0.27]];
const E = { root: 0, body: 1, head: 2, trunk: 3, leg: 4, ear: 8 } as const, HEAD: V3 = [0, 0.73, 0.14];
export const ELEPHANT: readonly Joint[] = [[[0, 0, 0], -1], [[0, 0.3, -0.1], 0], [[0, 0.66, 0.06], 1], [[0, 0.67, 0.33], 2], ...LEGS.map((p): Joint => [p, 0]), [[0.19, 0.78, 0.1], 2], [[-0.19, 0.78, 0.1], 2]];
export function elephant(c: Clay, color: string) {
  const grey = ink('#9fb0c6', 0.55), dark = darker(grey, 0.28), pink = ink('#f2b3b4', 0.6), cloth = fabric(color), nail = ink('#f4efe6', 0.5), deep = darker(cloth, 0.28);
  LEGS.forEach((p, i) => { c.bone = E.leg + i; c.loft([{ y: 0, x: 0.03, z: 0.03, cx: p[0], cz: p[2] }, { y: 0.004, x: 0.088, z: 0.09, cx: p[0], cz: p[2] }, { y: 0.05, x: 0.09, z: 0.092, cx: p[0], cz: p[2] }, { y: 0.13, x: 0.078, z: 0.08, cx: p[0], cz: p[2] }, { y: 0.3, x: 0.088, z: 0.095, cx: p[0] * 0.95, cz: p[2] }, { y: 0.44, x: 0.07, z: 0.08, cx: p[0] * 0.8, cz: p[2] * 0.85 }], (_x, y) => mix(dark, grey, smooth(0, 0.14, y)), { nu: 12, steps: 1 }); for (const a of [-34, 0, 34]) { const t = a * Math.PI / 180; c.ball([p[0] + Math.sin(t) * 0.082, 0.026, p[2] + Math.cos(t) * 0.084], [0.022, 0.024, 0.014], nail, { nu: 7, nv: 4, turn: [0, a, 0] }); } c.at({ p: [p[0], 0.105, p[2]] }, () => c.turn([[0.078, -0.014], [0.09, -0.008], [0.09, 0.008], [0.078, 0.014]], GOLD, { nu: 12, sharp: 70 })); });
  c.bone = E.body; const mid: V3 = [0, 0.47, -0.11], R: V3 = [0.235, 0.225, 0.285];
  c.ball(mid, R, (_x, y) => mix(dark, grey, smooth(-0.2, 0.02, y)), { nu: 20, nv: 12 });
  // The cloth lies over the back: player's colour, golden edge and dots.
  const over = (u: number, v: number, k: number): V3 => { const a = (v - 0.5) * 210 * Math.PI / 180, z = (u - 0.5) * 1.3, w = Math.sqrt(1 - z * z); return [mid[0] + Math.sin(a) * R[0] * w * k, mid[1] + Math.cos(a) * R[1] * w * k, mid[2] + z * R[2] * k]; };
  c.skin(8, 16, false, (u, v) => over(u, v, 1.045), (_x, _y, _z, u, v) => (Math.min(v, 1 - v) < 0.1 || Math.min(u, 1 - u) < 0.07 ? GOLD : cloth)); for (const v of [0.085, 0.915]) for (const u of [0.2, 0.5, 0.8]) c.ball(over(u, v - Math.sign(v - 0.5) * -0.012, 1.07), 0.022, GOLD, { nu: 6, nv: 4 });
  c.loft([{ y: 0.69, x: 0.02, z: 0.02, cz: -0.13 }, { y: 0.7, x: 0.11, z: 0.13, cz: -0.13 }, { y: 0.735, x: 0.115, z: 0.135, cz: -0.13 }, { y: 0.755, x: 0.06, z: 0.08, cz: -0.13 }, { y: 0.757, x: 0, z: 0, cz: -0.13 }], deep, { nu: 14, steps: 1 }); c.tube([[0, 0.5, -0.385], [0.03, 0.4, -0.44], [-0.01, 0.31, -0.45]], [0.02, 0.014, 0.012], grey, { nu: 6, steps: 2 }); c.ball([-0.012, 0.29, -0.45], [0.022, 0.032, 0.022], dark, { nu: 7, nv: 5 });
  // Head: big and round, a forehead cloth, kind eyes.
  c.bone = E.head; const H: Skin = (yaw, lat) => { const a = yaw * Math.PI / 180, b = lat * Math.PI / 180, k = Math.cos(b), s = Math.sin(b); return [Math.sin(a) * k * 0.232 * (1 - 0.06 * smooth(0.2, -0.8, s)), s * 0.225, Math.cos(a) * k * 0.215]; };
  c.at({ p: HEAD, r: [-14, 0, 0] }, () => {
    c.skin(20, 13, true, (u, v) => H(u * 360, v * 180 - 90), (_x, y) => mix(mix(dark, grey, 0.5), grey, smooth(-0.2, 0, y)));
    for (const s of [-1, 1]) { c.spot(H, s * 31, 0, 8.2, 11.5, EYE, { lift: 0.005, nu: 16 }); c.spot(H, s * 31 - 2.4, 4.4, 3, 3.7, SHINE, { lift: 0.0075, nu: 9 }); c.spot(H, s * 31 + 2.6, -5.2, 1.6, 2, SHINE, { lift: 0.0075, nu: 7 }); c.spot(H, s * 47, -17, 11, 8, (_x, _y, _z, _u, v) => mix(grey, pink, smooth(0, 0.9, v) * 0.75), { rings: 2, lift: 0.003 }); c.line(H, [[s * 23, 17.5, 1], [s * 32, 20, 1.5], [s * 41, 16, 0.9]].map((q): V3 => [q[0]!, q[1]!, q[2]!]).sort((p, q) => p[0] - q[0]), dark, { lift: 0.006 });
      c.tube([[s * 0.075, -0.1, 0.165], [s * 0.1, -0.15, 0.215], [s * 0.098, -0.155, 0.265]], [0.026, 0.023, 0.01], ink('#fff6e4', 0.35), { nu: 7, steps: 2 }); }
    // The ornament hangs from the top of the head down between the eyes.
    const shield = (u: number, v: number, lift: number): V3 => { const lat = 88 - v * 74, w = 8 + 27 * smooth(0, 0.5, v) * (1 - smooth(0.55, 1.02, v)) + (v < 0.5 ? 26 * (1 - v * 2) : 0), p = H((u - 0.5) * 2 * w, lat), k = 1 + lift / 0.22; return [p[0] * k, p[1] * k, p[2] * k]; }; c.skin(10, 10, false, (u, v) => shield(u, v, 0.016), (_x, _y, _z, u, v) => (Math.abs(u - 0.5) > 0.36 || v > 0.9 ? GOLD : cloth), true); const gem = shield(0.5, 0.62, 0.02); c.ball(gem, [0.03, 0.034, 0.014], GOLD, { nu: 9, nv: 5, turn: [-28, 0, 0] }); c.ball([0, 0.236, 0.01], [0.036, 0.03, 0.036], GOLD, { nu: 9, nv: 6 });
  });
  c.bone = E.trunk; c.at({ p: HEAD, r: [-14, 0, 0] }, () => { c.tube([[0, -0.035, 0.17], [0, -0.06, 0.245], [0, -0.15, 0.285], [0, -0.25, 0.272], [0, -0.31, 0.3], [0, -0.3, 0.355]], [0.082, 0.078, 0.064, 0.052, 0.045, 0.04], (_x, _y, _z, _u, v) => mix(grey, dark, 0.28 * (0.5 + 0.5 * Math.cos(v * 62)) * smooth(0.1, 0.3, v)), { nu: 11, steps: 4 }); c.ball([0, -0.296, 0.375], [0.026, 0.022, 0.02], pink, { nu: 8, nv: 5 }); });
  for (const s of [1, -1]) { c.bone = s > 0 ? E.ear : E.ear + 1; c.at({ p: [s * 0.315, 0.745, 0.085], r: [-6, s * -18, s * -8] }, () => { c.ball([0, 0, 0], [0.155, 0.185, 0.03], grey, { nu: 16, nv: 8 }); c.ball([s * 0.006, -0.008, 0.014], [0.115, 0.142, 0.022], pink, { nu: 14, nv: 6 }); }); }
  c.shade([[0, 0.72, 0.14, 0.2, 0.4], [0, 0.4, -0.1, 0.17, 0.25]], 0.35);
}
const gait = (p: Pose, a: number) => { p.turn(E.leg, -a); p.turn(E.leg + 3, -a); p.turn(E.leg + 1, a); p.turn(E.leg + 2, a); };
export const elephantMoves: Moves = {
  walk(p, phase, on) { const s = Math.sin(phase * Math.PI) * on, up = Math.abs(s), c = Math.cos(phase * Math.PI) * on; gait(p, s * 32); p.move(0, 0, up * 0.04); p.turn(0, 0, 0, -s * 4); p.turn(E.head, up * 5 - 3 * on, -s * 6, s * 3); p.turn(E.trunk, -8 * on, 0, s * 20 + c * 5); p.turn(E.ear, 0, up * 22); p.turn(E.ear + 1, 0, -up * 22); },
  mood(p, m, t) {
    if (m === 'happy') { const f = (t * 1.7) % 1, air = Math.max(0, Math.sin(f * Math.PI)) ** 0.8; p.move(0, 0, air * 0.16); p.squash(0, 0.94 + air * 0.1); p.turn(0, -air * 12, 0, Math.sin(t * 5.3) * 5); p.turn(E.trunk, -78 + Math.sin(t * 12) * 9, 0, Math.sin(t * 7) * 12); p.turn(E.head, -8); p.turn(E.ear, 0, 24 + Math.sin(t * 14) * 16); p.turn(E.ear + 1, 0, -24 - Math.sin(t * 14) * 16); p.turn(E.leg, -air * 42); p.turn(E.leg + 1, -air * 42); }
    else if (m === 'sad') { const k = smooth(0, 0.5, t); p.turn(E.head, 13 * k, Math.sin(t * 2.6) * 9 * k * (t < 4 ? 1 : 0)); p.turn(E.trunk, 14 * k); p.turn(E.ear, 0, -12 * k, -12 * k); p.turn(E.ear + 1, 0, 12 * k, 12 * k); }
    else if (m === 'jail') { const w = Math.sin(t * 1.5); p.turn(E.head, 0, w * 12, w * 3); p.turn(E.trunk, -16, 0, w * 14); p.turn(E.ear, 0, 8 + w * 6); p.turn(E.ear + 1, 0, -8 - w * 6); }
  },
};
