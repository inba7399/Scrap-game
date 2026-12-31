/** What lies round the board: notes, mats, the tray of the bank, and the wood of the table. */
import { PLAYER_COLORS } from '../../../../../shared/business/types.ts';
import { lotus } from './icons.ts';
import { at, box, canvas, circle, dicey, drop, fibres, fill, glow, grad, line, mix, n, OUTLINE, petal, poly, ribbon, say, type C } from './pen.ts';

// ---- notes: our own play money ----
type Draw = (c: C, a: string, b: string) => void;
/** Each in a box from -50 to 50, dark colour a, light colour b. */
const MOTIF: Record<number, Draw> = {
  50(c, a, b) { // spinning wheel
    fill(c, box(-50, 37, 100, 8, 3) + box(-44, 45, 12, 5) + box(32, 45, 12, 5), a); line(c, 'M-14 4L-24 38M-14 4L-4 38M35 16V38', a, 5); line(c, 'M-16 -30L36 5M-12 38L34 24', a, 1.8); for (const r of [34, 27]) line(c, circle(-14, 4, r), a, r === 34 ? 5 : 2); for (let i = 0; i < 12; i++) at(c, -14, 4, i * 30, 1, () => { line(c, 'M0 -8V-33', a, 2.2); fill(c, circle(0, -20, 2.2), a); }); fill(c, circle(-14, 4, 8), a); fill(c, circle(-14, 4, 3.4), b); fill(c, circle(35, 14, 9), a); fill(c, circle(35, 14, 3.4), b); line(c, 'M35 14H50', a, 3); line(c, 'M-14 4L-30 14V22', a, 3.5);
  },
  100(c, a, b) { at(c, 0, 30, 0, 1.14, () => lotus(c, a, a, b, 1.5)); for (const s of [-1, 1]) { c.save(); c.scale(s, 1); line(c, 'M4 36C18 32 34 34 46 42', a, 3); fill(c, 'M20 38C28 30 42 30 50 38C42 44 28 44 20 38z', a); c.restore(); } line(c, 'M-34 47H34', a, 2.5); },
  200(c, a, b) { // elephant in its festival cloth
    fill(c, 'M41 -6C45 -26 26 -34 6 -32C-4 -41 -25 -40 -33 -26C-39 -17 -40 -6 -42 6C-43 18 -45 23 -49 25C-50 32 -40 33 -37 24C-35 16 -34 9 -30 3C-28 10 -25 14 -20 15L-21 42H-7L-5 21C4 25 13 25 20 21L21 42H35L37 17C41 11 42 2 41 -6z', a); line(c, 'M41 -8C47 -2 47 8 45 16', a, 2.6); fill(c, 'M-29 4C-34 11 -41 11 -46 6C-41 7 -36 3 -34 -2z', b);
    line(c, 'M-15 -27C-2 -29 3 -16 -3 -4C-9 4 -17 0 -18 -11', b, 2.2); fill(c, circle(-27, -17, 2.2), b); const k = 'M3 -34C13 -37 28 -34 35 -27L33 0C23 5 12 5 3 0z'; line(c, k, a, 5); fill(c, k, b); fill(c, 'M7 -29C15 -32 25 -30 31 -25L29.500 -4C22 -1 14 -1 7 -4z', a); at(c, 18.500, -7, 0, 1, () => fill(c, petal(12, 19), b)); for (const x of [6, 12.500, 19, 25.500, 31]) fill(c, circle(x, 7 - Math.abs(x - 18.500) * 0.16, 2), a);
    fill(c, box(5, -42, 28, 7, 2), a); line(c, 'M9 -42V-52M29 -42V-52', a, 2.600); fill(c, 'M4 -51C6 -59 14 -59 19 -66C24 -59 32 -59 34 -51z', a); line(c, 'M7 -38.500H31', b, 1.400); for (const x of [-18, -11, 24, 31]) fill(c, box(x - 2, 37, 3, 3), b); fill(c, box(-46, 43, 92, 3), a);
  },
  500(c, a, b) { // gate of a fort
    const tower = (x: number) => { fill(c, poly(x - 11, 40, x - 9, -16, x + 9, -16, x + 11, 40), a); fill(c, box(x - 12, -22, 24, 6), a); fill(c, `M${x - 9} -23C${x - 11} -34 ${x - 3} -36 ${x} -45C${x + 3} -36 ${x + 11} -34 ${x + 9} -23z`, a); fill(c, `M${x - 3} 2V-4C${x - 3} -8 ${x} -8 ${x} -11C${x} -8 ${x + 3} -8 ${x + 3} -4V2z`, b); line(c, `M${x - 9} 8H${x + 9}M${x - 10} 24H${x + 10}`, b, 1.6); };
    fill(c, box(-28, -4, 56, 44), a); for (let i = 0; i < 6; i++) at(c, -20 + i * 8, -3, 0, 1, () => fill(c, 'M-3 0V-5L0 -9L3 -5V0z', a)); tower(-36); tower(36); fill(c, box(-13, -24, 26, 14), a); for (const x of [-8, 0, 8]) fill(c, box(x - 2.4, -20, 4.8, 9), b); fill(c, 'M-14 -25C-16 -38 -5 -41 0 -52C5 -41 16 -38 14 -25z', a); line(c, 'M0 -52V-58', a, 2.5);
    fill(c, 'M-13 40V18C-13 8 -5 7 0 -1C5 7 13 8 13 18V40z', b); fill(c, 'M-9 40V20C-9 12 -4 11 0 5C4 11 9 12 9 20V40z', a); line(c, 'M0 12V40', b, 1.4); fill(c, box(-50, 40, 100, 5), a);
  },
  2000(c, a, b) { // peacock
    for (let i = 0; i < 11; i++) at(c, 0, 26, -85 + i * 17, 1, () => { const p = petal(20, 74); line(c, p, b, 1.6); fill(c, p, a); at(c, 0, -46, 0, 1, () => { fill(c, petal(11, 19), b); at(c, 0, -5, 0, 0.55, () => fill(c, petal(11, 17), a)); }); line(c, 'M0 -8V-42', b, 1.2); });
    const d = ribbon([[10, 40, 5], [2, 34, 22], [-3, 18, 24], [-3, 2, 13], [-6, -10, 9], [-10, -17, 11], [-13, -19, 7]]); line(c, d, b, 4); fill(c, d, a); fill(c, poly(-15, -22, -25, -16.500, -14, -14.500), a); fill(c, circle(-11, -18.500, 1.8), b); for (const t of [-22, 0, 22]) at(c, -9, -23, t, 1, () => { line(c, 'M0 0V-9', a, 1.4); fill(c, circle(0, -11, 2), a); }); line(c, 'M-10 20C-6 27 4 28 8 22M-10 12C-5 18 3 19 7 14', b, 1.5); line(c, 'M-2 42V49M6 42V49', a, 2.4);
  },
};
const PAPERS: Record<number, [mid: string, light: string, dark: string, words: string]> = { 50: ['#5cc3bd', '#dcf4f0', '#0f5a5a', 'FIFTY'], 100: ['#a296dc', '#ebe7fa', '#3a3083', 'ONE HUNDRED'], 200: ['#efa552', '#fdeed4', '#80400c', 'TWO HUNDRED'], 500: ['#aeb08e', '#eff0e2', '#454b2c', 'FIVE HUNDRED'], 2000: ['#e07fb4', '#fce5f1', '#7e1c58', 'TWO THOUSAND'] };
/** Fine engraved lines round a point: a wavy ring, turned a little for every next one. */
const engine = (R: number, waves: number, deep: number, rows: number) => { let d = ''; for (let k = 0; k < rows; k++) { const s = 96; for (let i = 0; i <= s; i++) { const t = (i / s) * Math.PI * 2, r = R * (1 + deep * Math.cos(waves * t + (k * Math.PI * 2) / rows)); d += `${i ? 'L' : 'M'}${n(r * Math.cos(t))} ${n(r * Math.sin(t))}`; } } return d; };
export function note(value: 50 | 100 | 200 | 500 | 2000, w: number): HTMLCanvasElement {
  const [e, c] = canvas(w, w / 2.2), [m, l, k, words] = PAPERS[value]!, W = 880, H = 400; c.scale(e.width / W, e.height / H); c.lineCap = 'round';
  fill(c, box(0, 0, W, H), mix(l, '#ffffff', 0.45)); const g = c.createLinearGradient(0, 0, W, H * 0.6); g.addColorStop(0, mix(m, l, 0.1)); g.addColorStop(0.3, l); g.addColorStop(0.5, mix(m, l, 0.35)); g.addColorStop(0.74, l); g.addColorStop(1, mix(m, l, 0.15)); fill(c, box(13, 13, W - 26, H - 26, 6), g);
  let waves = ''; for (let r = 0; r < 15; r++) { for (let x = 16; x <= W - 16; x += 16) waves += `${x > 16 ? 'L' : 'M'}${x} ${n(28 + r * 24.6 + Math.sin(x * 0.021 + r * 0.55) * 13 + Math.sin(x * 0.05 - r * 0.9) * 4)}`; } line(c, waves, mix(m, k, 0.15), 1.3); // the paper behind everything
  fill(c, box(13, 300, W - 26, 87, 6), mix(m, l, 0.2)); line(c, 'M24 300H856', mix(m, k, 0.35), 2);
  for (const [x, y, s, t] of [[13, 13, 1, 1], [W - 13, 13, -1, 1], [13, H - 13, 1, -1], [W - 13, H - 13, -1, -1]] as const) { c.save(); c.translate(x, y); c.scale(s, t); fill(c, 'M0 0H92C70 18 50 26 46 46C26 50 18 70 0 92z', mix(m, k, 0.28)); line(c, 'M8 66C22 50 34 44 38 38C44 34 50 22 66 8M8 46C18 40 28 32 30 30C32 28 40 18 46 8', mix(l, '#ffffff', 0.3), 2.2); c.restore(); }
  const X = 452, Y = 190; fill(c, circle(X, Y, 152), glow(c, X, Y, 152, [0, mix(l, '#ffffff', 0.7)], [0.78, mix(l, '#ffffff', 0.4)], [1, `${l}00`])); at(c, X, Y, 0, 1, () => { for (let i = 0; i < 20; i++) at(c, 0, 0, i * 18, 1, () => { c.translate(0, -112); fill(c, petal(30, 36), i % 2 ? mix(m, k, 0.12) : mix(m, k, 0.38)); }); line(c, engine(122, 20, 0.055, 4), k, 1.3); line(c, circle(0, 0, 107), k, 2.5); line(c, circle(0, 0, 101), mix(m, k, 0.4), 1.4); at(c, 0, 6, 0, 1.52, () => MOTIF[value]!(c, k, mix(l, '#ffffff', 0.6))); });
  say(c, 'BHARAT BANK', 112, 70, 31, { align: 'left', color: k, w: 700, gap: 5, max: 250 }); say(c, 'PLAY MONEY', 112, 101, 16, { align: 'left', color: mix(k, m, 0.25), gap: 9, w: 600 }); say(c, `₹${value}`, 42, 262, 84, { align: 'left', color: k, w: 700, max: 268, gap: -1 });
  say(c, String(value), W - 112, 80, 40, { align: 'right', color: k, w: 700 }); at(c, 716, 192, 0, 1, () => { line(c, engine(58, 12, 0.13, 6), mix(m, k, 0.35), 1.5); fill(c, circle(0, 0, 42), mix(l, '#ffffff', 0.5)); line(c, circle(0, 0, 42), k, 2); at(c, 0, 22, 0, 0.62, () => lotus(c, k, mix(m, k, 0.4))); });
  const s = box(200, 318, 480, 50, 25); fill(c, s, mix(l, '#ffffff', 0.35)); line(c, s, k, 2); say(c, `${words} RUPEES`, 440, 353, 21, { color: k, gap: 7, w: 700, max: 440 }); say(c, String(value), 108, 357, 30, { color: k, w: 700 }); say(c, String(value), W - 108, 357, 30, { color: k, w: 700 });
  line(c, box(13, 13, W - 26, H - 26, 6), k, 2.4); line(c, box(1, 1, W - 2, H - 2), mix(k, '#ffffff', 0.35), 2); return e;
}

// ---- mats ----
/** Seat 1..4: 4.6 x 2.3 units; 0: the tray of the bank, 5.2 x 2.6 units. The places are where the table lays things (view/layout.ts). */
export function mat(seat: number, name: string, w: number): HTMLCanvasElement {
  const [e, c] = canvas(w, w / 2); if (!seat) { tray(c, e.width / 5.2); return e; } const k = e.width / 4.6; c.setTransform(k, 0, 0, k, e.width / 2, e.height / 2);
  const col = PLAYER_COLORS[seat - 1]!, p = box(-2.28, -1.13, 4.56, 2.26, 0.24), edge = mix(col, '#101820', 0.3), f = fibres(128, 34);
  fill(c, p, grad(c, -1.13, 1.13, [0, mix(col, '#ffffff', 0.07)], [0.6, col], [1, mix(col, '#101820', 0.14)])); const q = c.createPattern(f, 'repeat')!; q.setTransform?.(new DOMMatrix().scale(1 / k)); c.save(); c.globalAlpha = 0.6; fill(c, p, q); c.restore(); drop(f);
  line(c, box(-2.265, -1.115, 4.53, 2.23, 0.235), edge, 0.03); line(c, box(-2.215, -1.065, 4.43, 2.13, 0.19), mix(col, '#ffffff', 0.5), 0.02);
  const slot = (x: number, y: number, a: number, b: number) => { const d = box(x, y, a, b, 0.07); fill(c, d, 'rgba(0,0,0,.11)'); line(c, d, 'rgba(255,255,255,.42)', 0.014); }; c.save(); slot(-2.06, -0.82, 1.68, 1.24); for (let i = 0; i < 5; i++) slot(-0.19 + i * 0.48, -0.82, 0.44, 1.24); c.restore();
  const soft = 'rgba(255,255,255,.72)'; say(c, 'DEEDS', -1.22, 0.575, 0.085, { color: soft, gap: 14 }); [2000, 500, 200, 100, 50].forEach((v, i) => say(c, `₹${v}`, 0.03 + i * 0.48, 0.575, 0.085, { color: soft, max: 0.42 }));
  for (const s of [-1, 1]) at(c, s * 1.88, 0.94, 0, 0.0036, () => { c.globalAlpha = 0.5; lotus(c, '#ffffff', mix(col, '#ffffff', 0.55)); }); if (name) say(c, name, 0, 0.92, 0.22, { color: '#ffffff', max: 3.1, gap: 3, w: 700 }); return e;
}
function tray(c: C, k: number) {
  c.setTransform(k, 0, 0, k, 2.6 * k, 1.3 * k); const X = 2.42, A = -1.27, B = 0.87, F = 1.27, r = 0.2, body = `M${-X + r} ${A}H${X - r}A${r} ${r} 0 0 1 ${X} ${A + r}V${B - r}A${r} ${r} 0 0 1 ${X - r} ${B}H2.02C1.86 ${B} 1.86 ${F} 1.68 ${F}H-1.68C-1.86 ${F} -1.86 ${B} -2.02 ${B}H${-X + r}A${r} ${r} 0 0 1 ${-X} ${B - r}V${A + r}A${r} ${r} 0 0 1 ${-X + r} ${A}z`;
  line(c, body, '#7d5414', 0.05); fill(c, body, grad(c, A, F, [0, '#e9c46c'], [0.5, '#d8ab4c'], [1, '#c8963a'])); line(c, body, '#f8e2a0', 0.016);
  for (let i = 0; i < 4; i++) { const d = box(-1.74 + i * 1.16 - 0.525, A + 0.1, 1.05, B - A - 0.2, 0.1); line(c, d, '#8d6120', 0.034); fill(c, d, grad(c, A, B, [0, '#7e4d29'], [0.14, '#94603a'], [1, '#9d6840'])); line(c, d, 'rgba(255,238,190,.35)', 0.01); } // dark wood below the stacks
  say(c, 'BHARAT BANK / RESERVE CASH', 0, 1.155, 0.16, { color: OUTLINE, gap: 5, w: 700, max: 3.1 });
}

// ---- the table ----
/** Warm boards with a soft grain. Whatever leaves one edge comes in again at the opposite one, so the picture can be laid side by side. */
export function wood(px: number): HTMLCanvasElement {
  const [e, c] = canvas(px, px), r = dicey(41), N = 4, h = px / N, k = px / 1024; c.lineCap = 'butt'; fill(c, box(0, 0, px, px), '#a66b3c');
  const wrapX = (d: () => void) => { for (const x of [-px, 0, px]) { c.save(); c.translate(x, 0); d(); c.restore(); } };
  for (let i = 0; i < N; i++) {
    const y = i * h, joint = r() * px, tone = ['#ad7142', '#a2673a', '#b0764a', '#a86c3e'][i]!; c.save(); c.beginPath(); c.rect(0, y, px, h); c.clip(); c.fillStyle = tone; c.fillRect(0, y, px, h);
    for (let j = 0; j < 7; j++) { const by = y + r() * h, bh = h * (0.12 + r() * 0.26), g = c.createLinearGradient(0, by - bh, 0, by + bh), q = r() < 0.5 ? '120,66,30' : '205,148,98', a = 0.1 + r() * 0.12; g.addColorStop(0, `rgba(${q},0)`); g.addColorStop(0.5, `rgba(${q},${a})`); g.addColorStop(1, `rgba(${q},0)`); c.fillStyle = g; c.fillRect(0, by - bh, px, bh * 2); }
    const eye = r() * px, ey = y + h * (0.3 + r() * 0.4), wide = h * (0.5 + r() * 0.5); // the grain bends round one place in every board
    for (let j = 0; j < 46; j++) { const t = (j + r() * 0.8) / 46, y0 = y + t * h, side = Math.sign(y0 - ey) || 1, near = Math.exp(-Math.abs(y0 - ey) / (h * 0.24)), f1 = 1 + Math.floor(r() * 2), p1 = r() * 6.28, a1 = h * 0.012 * (0.5 + r()); c.strokeStyle = r() < 0.72 ? `rgba(98,52,22,${0.07 + r() * 0.13})` : `rgba(236,190,140,${0.06 + r() * 0.1})`; c.lineWidth = k * (0.8 + r() * r() * 4.2); c.beginPath();
      for (let s = 0; s <= 48; s++) { const x = (s / 48) * px; let dx = Math.abs(x - eye); dx = Math.min(dx, px - dx); const yy = y0 + side * near * h * 0.1 * Math.exp(-(dx * dx) / (2 * wide * wide)) + Math.sin((x / px) * 6.2832 * f1 + p1) * a1; if (s) c.lineTo(x, yy); else c.moveTo(x, yy); } c.stroke(); }
    c.strokeStyle = 'rgba(86,44,18,.2)'; c.lineWidth = 1.1 * k; c.beginPath(); for (let j = 0; j < 70; j++) { const x = r() * px, yy = y + r() * h, l = k * (10 + r() * 46); for (const o of x + l > px ? [0, -px] : [0]) { c.moveTo(x + o, yy); c.lineTo(x + o + l, yy); } } c.stroke();
    wrapX(() => { c.fillStyle = 'rgba(70,34,12,.3)'; c.fillRect(joint, y, 1.8 * k, h); c.fillStyle = 'rgba(255,220,175,.2)'; c.fillRect(joint + 1.8 * k, y, 1.4 * k, h); }); c.fillStyle = 'rgba(70,34,12,.32)'; c.fillRect(0, y + h - 1.8 * k, px, 1.8 * k); c.fillStyle = 'rgba(255,220,175,.22)'; c.fillRect(0, y, px, 1.4 * k); c.restore();
  }
  return e;
}
