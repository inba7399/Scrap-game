/** Our own display letters as outlines, the same on every device. 100 units high, y down, every piece clockwise (holes the other way), so pieces may overlap. */
import { n, poly, ribbon } from './pen.ts';
const box = (x: number, y: number, w: number, h: number) => poly(x, y, x + w, y, x + w, y + h, x, y + h), dot = (x: number, y: number, r: number) => { const k = r * 0.5523; return `M${n(x - r)} ${y}C${n(x - r)} ${n(y - k)} ${n(x - k)} ${n(y - r)} ${x} ${n(y - r)}C${n(x + k)} ${n(y - r)} ${n(x + r)} ${n(y - k)} ${n(x + r)} ${y}C${n(x + r)} ${n(y + k)} ${n(x + k)} ${n(y + r)} ${x} ${n(y + r)}C${n(x - k)} ${n(y + r)} ${n(x - r)} ${n(y + k)} ${n(x - r)} ${y}z`; };
/** Heavy letters with small flared feet for the name of the game: [width, outline]. */
const feet = (x: number, w: number, l = 8, r = 8) => `M${x - l} 0H${x + w + r}V7Q${x + w} 9 ${x + w} 24V76Q${x + w} 91 ${x + w + r} 93V100H${x - l}V93Q${x} 91 ${x} 76V24Q${x} 9 ${x - l} 7z`;
const PLATE: Record<string, [number, string]> = {
  I: [47, feet(8, 31)],
  N: [110, 'M1 0H43L81 60V24Q81 9 72 7V0H110V7Q101 9 101 24V100H75L29 33V76Q29 91 38 93V100H1V93Q9 91 9 76V24Q9 9 1 7z'],
  D: [105, 'M1 0H50C86 0 105 21 105 50C105 79 86 100 50 100H1V93Q9 91 9 76V24Q9 9 1 7zM40 13V87H47C64 87 72 74 72 50C72 26 64 13 47 13z'],
  A: [115, 'M41 0H73L105 80Q109 91 115 93V100H66V93Q75 91 72 82L69.500 74H37L34 82Q31 91 41 93V100H0V93Q8 91 12 80zM53 28L41.500 61H65z'],
  B: [93, 'M1 0H50C75 0 85 11 85 25C85 37 77 45 65 47.500C82 50 93 59 93 73C93 91 78 100 52 100H1V93Q9 91 9 76V24Q9 9 1 7zM40 12V42H45C53 42 56 36 56 27C56 18 53 12 45 12zM40 55V88H47C57 88 61 82 61 71.500C61 61 57 55 47 55z'],
  U: [106, 'M1 0H48V7Q40 9 40 24V62C40 79 46 87 58 87C70 87 77 79 77 62V24Q77 9 68 7V0H106V7Q98 9 98 24V63C98 89 82 102 54 102C25 102 9 90 9 64V24Q9 9 1 7z'],
  S: [82, 'M75 0V33H67C63 18 55 11 44 11C35 11 30 15 30 21C30 28 37 31 49 35C70 42 82 51 82 70C82 91 65 102 43 102C32 102 24 99 18 95L14 100H5V65H13C17 81 28 89 41 89C51 89 56 85 56 78.500C56 71 49 68 37 64C15 57 4 47 4 29C4 10 20 -2 42 -2C52 -2 59 0 64 4L67 0z'],
  E: [87, 'M1 0H79V28H72Q69 13 53 13H40V42H50Q58 42 60 35H66V64H60Q58 56 50 56H40V87H57Q74 87 79 70H87L84 100H1V93Q9 91 9 76V24Q9 9 1 7z'],
};
/** Plain strong letters: THE TRADING GAME, GO, CLUB ... Upright, level and slanted bars and pieces of rings. */
const W = 21, T = 18, v = (x: number, a = 0, b = 100, w = W) => box(x, a, w, b - a), h = (a: number, b: number, y: number, t = T) => box(a, y, b - a, t), p = (a: number, y0: number, b: number, y1: number, w = W + 2) => poly(a, y0, a + w, y0, b + w, y1, b, y1);
/** Right half of a bowl between the heights a and b, straight from x to s, then round to r. */
const bowl = (x: number, s: number, r: number, a: number, b: number) => { const m = (b - a) / 2, k = m - T, i = r - W; return `M${x} ${a}H${s}C${n(s + (r - s) * 0.62)} ${a} ${r} ${n(a + m * 0.42)} ${r} ${a + m}C${r} ${n(b - m * 0.42)} ${n(s + (r - s) * 0.62)} ${b} ${s} ${b}H${x}V${b - T}H${s}C${n(s + (i - s) * 0.62)} ${b - T} ${i} ${n(a + m + k * 0.55)} ${i} ${a + m}C${i} ${n(a + m - k * 0.55)} ${n(s + (i - s) * 0.62)} ${a + T} ${s} ${a + T}H${x}z`; };
const O = (w: number) => `M0 50C0 18 14 -1.500 ${w / 2} -1.500C${w - 14} -1.500 ${w} 18 ${w} 50C${w} 82 ${w - 14} 101.500 ${w / 2} 101.500C14 101.500 0 82 0 50zM${W + 1} 50C${W + 1} 72 ${n(w * 0.36)} 83 ${w / 2} 83C${n(w * 0.64)} 83 ${w - W - 1} 72 ${w - W - 1} 50C${w - W - 1} 28 ${n(w * 0.64)} 17 ${w / 2} 17C${n(w * 0.36)} 17 ${W + 1} 28 ${W + 1} 50z`;
const PLAIN: Record<string, [number, string]> = {
  A: [80, p(28, 0, 0, 100) + p(29, 0, 57, 100) + h(17, 63, 62, 16)], B: [70, v(0) + bowl(10, 36, 66, 0, 55) + bowl(10, 36, 70, 45, 100)],
  C: [73, 'M73 34H51C49 23 45 17 38 17C27 17 22 28 22 50C22 72 27 83 38 83C45 83 49 77 51 66H73C71 89 58 101.500 38 101.500C14 101.500 0 82 0 50C0 18 14 -1.500 38 -1.500C58 -1.500 71 11 73 34z'], D: [74, v(0) + bowl(10, 34, 74, 0, 100)],
  E: [60, v(0) + h(0, 59, 0) + h(0, 53, 41) + h(0, 60, 82)], F: [58, v(0) + h(0, 58, 0) + h(0, 52, 43)],
  G: [76, 'M74 32H52C50 23 46 17 38.500 17C27 17 22 28 22 50C22 72 27 83 39 83C47 83 53 79 54 72V63H39V46H75V80C68 94 56 101.500 39 101.500C14 101.500 0 82 0 50C0 18 14 -1.500 38.500 -1.500C59 -1.500 72 10 74 32z'],
  H: [74, v(0) + v(53) + h(0, 74, 41)], I: [21, v(0)], J: [56, 'M35 0H56V68C56 90 46 101.500 28 101.500C11 101.500 1 91 0 72H20C21 80 24 83.500 28 83.500C33 83.500 35 79 35 69z'],
  K: [74, v(0) + poly(48, 0, 73, 0, 41, 44, 28, 62, 12, 62) + poly(28, 44, 45, 36, 75, 100, 50, 100, 26, 56)], L: [56, v(0) + h(0, 56, 82)],
  M: [92, v(0) + v(71) + poly(0, 0, 22, 0, 46, 60, 46, 92, 38, 92) + poly(70, 0, 92, 0, 54, 92, 46, 92, 46, 60)], N: [76, v(0) + v(55) + poly(0, 0, 22, 0, 76, 100, 54, 100)], O: [78, O(78)], P: [68, v(0) + bowl(10, 36, 68, 0, 62)],
  R: [72, v(0) + bowl(10, 36, 68, 0, 60) + poly(26, 52, 46, 48, 72, 100, 48, 100)],
  S: [68, 'M66 31H45C44 21 40 16 33 16C26 16 22 20 22 26C22 33 28 36 39 40C58 47 68 55 68 72C68 90 55 101.500 35 101.500C14 101.500 1 90 0 68H21C22 79 27 84 35 84C42 84 46 80 46 74C46 67 40 63 29 59C10 52 0 44 0 28C0 10 13 -1.500 33 -1.500C53 -1.500 65 10 66 31z'],
  T: [66, v(22.5) + h(0, 66, 0)], U: [73, 'M0 0H21V66C21 78 26 83.500 36.500 83.500C47 83.500 52 78 52 66V0H73V65C73 89 59 101.500 36.500 101.500C14 101.500 0 89 0 65z'],
  V: [78, poly(0, 0, 23, 0, 39, 66, 55, 0, 78, 0, 50, 100, 28, 100)], W: [110, poly(0, 0, 22, 0, 32, 62, 45, 0, 65, 0, 78, 62, 88, 0, 110, 0, 90, 100, 68, 100, 55, 42, 42, 100, 20, 100)], X: [76, p(1, 0, 51, 100, 24) + p(51, 0, 1, 100, 24)], Y: [74, poly(0, 0, 24, 0, 37, 38, 50, 0, 74, 0, 47.500, 62, 47.500, 100, 26.500, 100, 26.500, 62)], Z: [66, h(0, 65, 0) + h(0, 66, 82) + p(40, 8, 0, 92, 25)],
  '?': [66, ribbon([[10, 35, 20], [13.5, 18, 20], [32, 8.5, 19], [52, 16, 20], [55.500, 32, 20.500], [44, 46, 20], [35, 55, 20], [33, 66, 20]]) + dot(33, 89, 11.500)],
};
/** An outline moved to the right. Only M L H V C Q z occur here. */
const moved = (d: string, x: number) => d.replace(/([MLHVCQz])([^MLHVCQz]*)/g, (_, k: string, q: string) => { const v = (q.match(/-?[\d.]+/g) ?? []).map(Number); return k + v.map((w, i) => (k === 'V' || (k !== 'H' && i % 2) ? w : n(w + x))).join(' '); });
export interface Row { /** The whole line in one outline: quicker than letter by letter. */ d: string; width: number }
/** One line of these letters, from x = 0, standing on y = 100. */
function row(set: Record<string, [number, string]>, text: string, gap: number, space: number): Row { let x = 0, d = ''; for (const q of text) { const g = set[q]; if (!g) { x += space; continue; } d += moved(g[1], x); x += g[0] + gap; } return { d, width: x - gap }; }
export const plateLetters = (t: string, gap = 9) => row(PLATE, t, gap, 40);
export const plainLetters = (t: string, gap = 12) => row(PLAIN, t, gap, 34);
