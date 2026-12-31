/** The name of the game on its maroon and gold plate. Middle at 0 0; it takes PLATE.w x PLATE.h of its own units. */
import { plainLetters, plateLetters, type Row } from './letters.ts';
import { at, circle, fill, grad, glow, line, P, petal, shade, type C } from './pen.ts';
export const PLATE = { w: 1450, h: 800 };
const right = 'H414C452 -258 472 -238 472 -206C472 -186 461 -178 461 -158C461 -136 476 -128 481 -110C487 -90 503 -80 526 -80H598C640 -80 664 -56 664 -18C664 -2 653 6 653 20C653 36 670 42 692 52C670 62 653 68 653 84C653 98 664 106 664 122C664 160 640 184 598 184H508C480 184 465 196 465 216C465 228 470 234 470 240C466 256 446 262 420 262';
/** The left side is the right one in a mirror: numbers of the outline turned round. */
const mirror = () => { // every step as points, then walked backwards with -x
  const t = right.match(/[HC]|-?[\d.]+/g)!, seg: number[][] = [[0, -258]]; let i = 0, x = 0, y = -258;
  while (i < t.length) { if (t[i] === 'H') { x = +t[i + 1]!; seg.push([x, y]); i += 2; } else { const q = t.slice(i + 1, i + 7).map(Number); seg.push(q); x = q[4]!; y = q[5]!; i += 7; } }
  let d = `M0 -258${right}H0`; const end = (s: number[]) => s.slice(-2) as [number, number];
  for (let k = seg.length - 1; k > 0; k--) { const s = seg[k]!, a = end(seg[k - 1]!); if (k === seg.length - 1) d += `H${-end(s)[0]}`; d += s.length === 2 ? `L${-a[0]} ${a[1]}` : `C${-s[2]!} ${s[3]} ${-s[0]!} ${s[1]} ${-a[0]} ${a[1]}`; } return `${d}z`;
};
const BODY = mirror();
const RIM = '#8a4a10', LIGHT = '#ffedb0';
/** One leaf of the lotus: gold with a bright inner leaf and a stone. */
function leaf(c: C, x: number, y: number, turn: number, w: number, h: number, stone = '#8fc7c4') {
  at(c, x, y, turn, 1, () => {
    const p = petal(w, h); line(c, p, '#7a4210', 9); fill(c, p, grad(c, -h, 0, [0, '#ffe08a'], [0.55, '#e3ad45'], [1, '#b9772a']));
    at(c, 0, -h * 0.14, 0, 0.62, () => { line(c, p, '#a8661f', 5); fill(c, p, '#fff0c4'); }); at(c, 0, -h * 0.26, 0, 0.3, () => { line(c, p, '#a8661f', 7); fill(c, p, stone); });
  });
}
/** The big flower above and, turned round, below. */
function crown(c: C, h: number) {
  for (const s of [-1, 1]) { c.save(); c.scale(s, 1); leaf(c, 138, 6, 74, 54, 92); leaf(c, 112, 6, 46, 60, 100); leaf(c, 66, 6, 24, 66, 112); c.restore(); }
  const p = petal(146, h); line(c, p, '#7a4210', 26); line(c, p, grad(c, -h, 0, [0, '#fff0b4'], [0.5, '#e6b048'], [1, '#b06f1f']), 17); fill(c, p, glow(c, 0, -h * 0.45, h * 0.6, [0, '#c22a53'], [1, '#7f1433']));
  at(c, 0, -h * 0.2, 0, 0.46, () => { line(c, p, '#5e0c24', 18); fill(c, p, grad(c, -h, 0, [0, '#ffe594'], [1, '#c98a2e'])); at(c, 0, -h * 0.17, 0, 0.6, () => { line(c, p, '#8a4a10', 9); fill(c, p, '#2fa39d'); }); fill(c, circle(-12, -h * 0.55, 9), 'rgba(255,255,255,.75)'); });
}
/** Raised golden letters: dark foot, rim lit from above, face with the bright band of polished metal. */
function gold(c: C, r: Row, x: number, y: number, k: number, big: boolean, ky = k) {
  c.save(); c.translate(x - (r.width * k) / 2, y); c.scale(k, ky); const each = (f: (d: string) => void) => f(r.d), u = big ? 1 : 1.5;
  c.save(); c.translate(0, 6 * u); c.globalAlpha = 0.55; each((d) => line(c, d, '#3d0617', 15 * u)); c.restore(); c.save(); c.translate(0, 3 * u); each((d) => line(c, d, '#6d3408', 11 * u)); c.restore();
  const rim = grad(c, -4, 104, [0, '#fff2bd'], [0.4, '#eab54c'], [1, '#a9661a']); each((d) => line(c, d, rim, (big ? 8.5 : 5) * u)); if (big) each((d) => line(c, d, '#a3611a', 2.4));
  const face = big ? grad(c, 0, 100, [0, '#eebb45'], [0.2, '#f5cb5b'], [0.44, '#ffeaa4'], [0.52, '#fff6cf'], [0.56, '#e9b042'], [0.8, '#dc9c31'], [1, '#f3c353']) : grad(c, 0, 100, [0, '#fff0bd'], [0.55, '#fbd67c'], [1, '#e2a23c']); each((d) => fill(c, d, face)); c.restore();
}
/** Little stars and paisley dots pressed into the cloth. */
const CLOTH = (() => { let d = ''; for (let j = 0; j < 12; j++) for (let i = -15; i <= 15; i++) { const x = i * 46 + (j % 2 ? 23 : 0), y = -240 + j * 46; d += `M${x} ${y - 9}l3 6 6 3-6 3-3 6-3-6-6-3 6-3zM${x + 21} ${y}l2-2 2 2-2 2z`; } return d; })();
export function drawPlate(c: C, shadow = 1) {
  if (shadow) { shade(c, BODY, 46, 0, 26, 0.34 * shadow); at(c, 0, 262, 180, 0.8, () => shade(c, petal(146, 150), 26, 0, -16, 0.3 * shadow)); }
  at(c, 0, -248, 0, 1, () => crown(c, 134)); at(c, 0, 252, 180, 0.84, () => crown(c, 138));
  for (const s of [-1, 1]) { c.save(); c.scale(s, 1); for (const [a, h, w] of [[96, 78, 46], [12, 92, 50], [70, 94, 54], [40, 104, 58]] as const) leaf(c, 484, -84, a, w, h, a === 40 ? '#e0708a' : undefined); c.restore(); }
  at(c, 0, 9, 0, 1, () => line(c, BODY, '#6d3408', 34));
  c.save(); fill(c, BODY, grad(c, -258, 262, [0, '#a31e44'], [0.45, '#a81f46'], [1, '#7b1335'])); c.globalAlpha = 0.16; c.save(); fill(c, CLOTHED(), '#ff9db4'); c.restore(); c.restore();
  c.save(); c.clip(P(BODY)); line(c, BODY, 'rgba(60,4,22,.18)', 90); line(c, BODY, 'rgba(60,4,22,.26)', 60); c.restore(); line(c, BODY, RIM, 33); line(c, BODY, grad(c, -262, 266, [0, '#ffe9a6'], [0.3, '#e9b54e'], [0.62, '#d2963a'], [1, '#a9691f']), 27); at(c, 0, -3, 0, 1, () => line(c, BODY, LIGHT, 7)); at(c, 0, 5, 0, 1, () => line(c, BODY, 'rgba(150,86,20,.5)', 4));
  const a = plateLetters('INDIAN', 11), b = plateLetters('BUSINESS', 10), t = plainLetters('THE TRADING GAME', 15);
  gold(c, a, 0, -216, 1.42, true, 1.44); gold(c, b, 0, -42, 1.55, true, 1.62); gold(c, t, 0, 175, 0.6, false, 0.57);
}
/** Only the marks that lie inside the plate. */ const CLOTHED = () => CLOTH.replace(/M(-?[\d.]+) (-?[\d.]+)[^M]*/g, (s, x: string, y: string) => { const X = Math.abs(+x) + 14, Y = +y; return Y < -76 ? (X < 446 ? s : '') : Y < 166 ? (X < 640 ? s : '') : X < 448 && Y < 244 ? s : ''; });
