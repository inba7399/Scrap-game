/** Our own alphabet of chunky slab letters, as if sawn from thick cardboard. Built from a few kinds of pieces on a 100 high grid. */
const f = (n: number) => +n.toFixed(1);
/** Upright stem in the middle x. */ const v = (x: number, y0 = 0, y1 = 100, w = 22) => `M${f(x - w / 2)} ${y0}h${w}V${y1}h${-w}z`;
/** Level bar between x0 and x1. */ const h = (x0: number, x1: number, y: number, t = 18) => `M${x0} ${f(y - t / 2)}H${x1}v${t}H${x0}z`;
/** Slanted stem with level ends. */ const p = (x1: number, y1: number, x2: number, y2: number, w = 24) => `M${f(x1 - w / 2)} ${y1}h${w}L${f(x2 + w / 2)} ${y2}h${-w}z`;
/** Foot or cap of a stem: a slab. */ const s = (x: number, y: 0 | 100, a = 18, b = a) => `M${x - a} ${y ? 86 : 0}H${x + b}v14H${x - a}z`;
/** Piece of a ring, degrees clockwise from the right. Thick at the sides, thinner at the top and the bottom. */
function r(cx: number, cy: number, rx: number, ry: number, a: number, b: number, w = 22, t = 18): string {
  const q = (R: number, S: number, d: number) => `${f(cx + R * Math.cos((d * Math.PI) / 180))} ${f(cy + S * Math.sin((d * Math.PI) / 180))}`, i = rx - w, j = ry - t;
  if (b - a >= 360) return `M${q(rx, ry, 0)}A${rx} ${ry} 0 0 1 ${q(rx, ry, 180)}A${rx} ${ry} 0 0 1 ${q(rx, ry, 0)}zM${q(i, j, 0)}A${i} ${j} 0 0 0 ${q(i, j, 180)}A${i} ${j} 0 0 0 ${q(i, j, 0)}z`;
  const big = b - a > 180 ? 1 : 0; return `M${q(rx, ry, a)}A${rx} ${ry} 0 ${big} 1 ${q(rx, ry, b)}L${q(i, j, b)}A${i} ${j} 0 ${big} 0 ${q(i, j, a)}z`;
}
/** Width and pieces. */
const RAW: Record<string, [number, ...string[]]> = {
  A: [82, p(35, 0, 16, 92), p(47, 0, 66, 92), h(24, 58, 64, 16), s(15, 100, 15), s(67, 100, 15), h(28, 47, 8, 16)],
  B: [68, v(18), h(0, 34, 7, 14), h(0, 34, 93, 14), r(34, 25.5, 28, 25.5, -90, 90), r(35, 71.5, 33, 28.5, -90, 90), h(18, 36, 47, 14), h(18, 36, 91, 18), h(18, 36, 9, 18)],
  C: [70, r(36, 50, 36, 50, 42, 318), v(61, 5, 36, 15), v(62, 68, 84, 12)],
  D: [72, v(18), r(34, 50, 38, 50, -90, 90), h(0, 35, 9), h(0, 35, 91)],
  E: [64, v(18), h(0, 58, 9), h(16, 44, 50, 16), h(0, 62, 91), v(53, 0, 28, 12), v(57, 72, 100, 12), v(41, 38, 62, 9)],
  F: [60, v(18), h(0, 58, 9), h(16, 44, 50, 16), v(53, 0, 28, 12), v(41, 38, 62, 9), s(18, 100)],
  G: [76, r(36, 50, 36, 50, 20, 316), v(61, 5, 34, 15), v(60, 52, 100, 20), h(42, 76, 57, 14)],
  H: [80, v(18), v(62), h(20, 60, 50, 17), s(18, 0, 18, 17), s(18, 100, 18, 17), s(62, 0, 17, 18), s(62, 100, 17, 18)],
  I: [40, v(20), s(20, 0, 20), s(20, 100, 20)],
  J: [58, v(40, 0, 70), r(27, 70, 24, 30, 0, 172), s(40, 0, 20, 18)],
  K: [78, v(18), p(62, 8, 30, 56), p(38, 44, 62, 92, 26), s(18, 0, 18, 16), s(18, 100, 18, 16), s(62, 0, 15, 16), s(63, 100, 16, 15)],
  L: [62, v(18), s(18, 0), h(0, 60, 91), v(55, 66, 100, 13)],
  M: [98, v(17, 0, 100, 20), v(81), p(20, 0, 49, 78, 24), p(78, 0, 49, 78, 24), s(16, 100, 16, 15), s(81, 100, 17, 17), h(0, 26, 7, 14), h(72, 98, 7, 14)],
  N: [80, v(17, 0, 100, 17), v(63, 0, 100, 17), p(16, 0, 61, 100, 27), s(17, 100, 17), s(63, 0, 17), h(0, 20, 7, 14)],
  O: [74, r(37, 50, 37, 50, 0, 360)],
  P: [66, v(18), r(34, 30, 32, 30, -90, 90), h(0, 35, 9), h(18, 35, 51), s(18, 100)],
  Q: [76, r(37, 50, 37, 50, 0, 360), p(40, 62, 66, 106, 24)],
  R: [76, v(18), r(34, 28, 30, 28, -90, 90), h(0, 35, 9), h(18, 38, 47), p(40, 50, 60, 92, 24), s(18, 100, 18, 14), s(62, 100, 14)],
  S: [64, r(32, 28.5, 30, 28.5, 90, 325), r(32, 70, 32, 30, -90, 145), v(56, 4, 31, 12), v(6, 68, 96, 12)],
  T: [70, v(35), h(0, 70, 9), v(6, 0, 32, 12), v(64, 0, 32, 12), s(35, 100, 19)],
  U: [76, v(18, 0, 64), v(58, 0, 64), r(38, 64, 31, 36, 0, 180), s(18, 0, 18, 17), s(58, 0, 17, 18)],
  V: [78, p(17, 8, 39, 100), p(61, 8, 39, 100), s(16, 0, 16), s(62, 0, 16)],
  W: [108, p(16, 8, 34, 100, 22), p(54, 8, 34, 100, 20), p(54, 8, 74, 100, 20), p(92, 8, 74, 100, 22), s(16, 0, 16), s(92, 0, 16)],
  X: [76, p(16, 8, 60, 92, 26), p(60, 8, 16, 92, 26), s(16, 0, 16, 14), s(60, 0, 14, 16), s(16, 100, 16, 14), s(60, 100, 14, 16)],
  Y: [74, p(15, 8, 37, 58), p(59, 8, 37, 58), v(37, 52, 100), s(15, 0, 15), s(59, 0, 15), s(37, 100, 18)],
  Z: [64, h(2, 62, 9), p(48, 14, 16, 86, 28), h(0, 62, 91), v(8, 0, 30, 12), v(56, 70, 100, 12)],
  '0': [66, r(33, 50, 33, 50, 0, 360)],
  '1': [52, v(29, 0, 100, 24), p(20, 8, 12, 26, 26), h(18, 34, 8, 16), s(28, 100, 26, 24)],
  '2': [64, r(31, 32, 31, 32, 180, 372), p(48, 34, 16, 88, 27), h(0, 62, 90, 20), v(7, 28, 42, 13), v(57, 72, 100, 12)],
  '3': [62, r(29, 27, 28, 27, 200, 450), r(29, 71, 32, 29, -90, 158), h(18, 32, 47, 14), v(7, 16, 30, 13), v(6, 66, 82, 13)],
  '4': [70, v(47), p(42, 0, 10, 62, 22), h(0, 68, 65, 17), s(47, 100, 18), h(36, 58, 7, 14)],
  '5': [62, h(8, 56, 9), v(17, 0, 48, 18), r(29, 68, 32, 32, 215, 510), v(6, 74, 88, 12)],
  '6': [64, r(32, 68, 32, 32, 0, 360), 'M44 0L58 8C36 20 24 40 22 64L0 66C2 36 18 12 44 0z'],
  '7': [62, h(0, 60, 9), p(47, 10, 24, 100, 26), v(6, 0, 34, 12)],
  '8': [64, r(32, 26, 28, 26, 0, 360), r(32, 71, 32, 29, 0, 360)],
  '9': [64, r(32, 32, 32, 32, 0, 360), 'M20 100L6 92C28 80 40 60 42 36L64 34C62 64 46 88 20 100z'],
  s: [52, r(26, 48, 24, 20, 90, 330, 18, 14), r(26, 80, 26, 20, -90, 150, 18, 14)],
  t: [42, v(20, 8, 84, 18), h(0, 40, 36, 13), r(30, 80, 19, 20, 60, 180, 18, 14)],
  n: [60, v(16, 28, 100, 18), r(33, 50, 20, 22, 180, 360, 18, 15), v(44, 48, 100, 18), h(2, 26, 34, 12), h(2, 28, 94, 12), h(33, 58, 94, 12)],
  d: [62, v(44, 0, 100, 18), r(26, 64, 26, 36, 0, 360, 18, 14), h(32, 53, 6, 12), h(40, 62, 94, 12)],
  r: [46, v(16, 28, 100, 18), r(38, 52, 22, 24, 180, 292, 18, 14), h(2, 26, 34, 12), h(2, 32, 94, 12)],
  h: [60, v(16, 0, 100, 18), r(33, 50, 20, 22, 180, 360, 18, 15), v(44, 48, 100, 18), h(2, 26, 6, 12), h(2, 28, 94, 12), h(33, 58, 94, 12)],
  '!': [26, 'M1 0H25L20 66H6z', r(13, 87, 12, 12, 0, 360, 12, 12)], '?': [56, r(28, 28, 28, 28, 180, 430), v(28, 44, 68, 20), r(28, 87, 12, 12, 0, 360, 12, 12)],
  '.': [24, r(12, 88, 12, 12, 0, 360, 12, 12)], ',': [24, r(12, 88, 12, 12, 0, 360, 12, 12), 'M14 86H24C24 104 16 114 4 118L2 110C10 106 13 98 14 86z'], ':': [24, r(12, 32, 12, 12, 0, 360, 12, 12), r(12, 82, 12, 12, 0, 360, 12, 12)],
  '-': [38, h(2, 36, 54, 16)], '+': [54, h(0, 54, 54, 17), v(27, 27, 81, 17)], '/': [54, p(42, 0, 12, 104, 18)], "'": [22, 'M1 0H21L16 36H6z'], '&': [80, r(33, 26, 24, 26, 0, 360), r(32, 70, 32, 30, 20, 330), p(30, 34, 66, 100, 24)],
};
const GLYPH = new Map(Object.entries(RAW).map(([c, [w, ...d]]) => [c, { w, d: d.join('') }]));
const pick = (c: string) => GLYPH.get(c) ?? GLYPH.get(c.toUpperCase());
/** Can this text be written with our alphabet? Names of players may hold anything. */
export const canCut = (t: string) => t.length > 0 && [...t].every((c) => c === ' ' || pick(c));

export interface Letter { d: string; x: number; w: number; turn: number; dy: number }
/** crook: how many degrees a letter may stand askew. low: use the few small letters we have (st, nd, rd, th). */
export function letters(text: string, crook = 0, gap = 7, low = false): { list: Letter[]; width: number } {
  let x = 0; const list: Letter[] = [];
  [...(low ? text : text.toUpperCase())].forEach((c, i) => {
    if (c === ' ') { x += 34; return; } const g = pick(c); if (!g) return;
    const n = Math.sin((i + 1) * 12.9898 + c.charCodeAt(0) * 78.233) * 43758.5453, k = n - Math.floor(n) - 0.5;
    list.push({ d: g.d, x, w: g.w, turn: k * 2 * crook, dy: k * crook * 1.8 }); x += g.w + gap;
  });
  return { list, width: Math.max(1, x - gap) };
}
/** Font size = height of the letters. cut: thick letters with a visible edge, as the big numbers in the race. */
export function Cut({ text, crook = 0, cut, low, cls = '' }: { text: string; crook?: number; cut?: boolean; low?: boolean; cls?: string }) {
  const { list, width } = letters(text, crook, 7, low), l = cut ? 9 : crook ? 3 : 0, b = cut ? 15 : l;
  const run = list.map((q, i) => <path key={i} d={q.d} transform={`translate(${f(q.x)} ${f(q.dy)})${q.turn ? ` rotate(${f(q.turn)} ${q.w / 2} 50)` : ''}`} />);
  return (
    <svg class={`cut ${cut ? 'thick' : ''} ${cls}`} viewBox={`${-l} ${-l} ${width + l * 2} ${100 + l + b}`} style={{ width: `${((width + l * 2) / 100).toFixed(3)}em` }} role="img" aria-label={text}>
      {cut ? <><g class="low" transform="translate(3 8)">{run}</g><g class="rim">{run}</g></> : null}<g class="top">{run}</g>
    </svg>
  );
}
/** Our letters when the alphabet has them, otherwise plain text. */
export const Big = ({ text, cls = '', cut = false, crook = 0 }: { text: string; cls?: string; cut?: boolean; crook?: number }) => (canCut(text) ? <Cut text={text} cls={cls} cut={cut} crook={crook} /> : <span class={`bigtext ${cls}`}>{text}</span>);
