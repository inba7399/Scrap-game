/** The top of the board. All numbers here are board units: x to the right, z down, middle at 0 0 (docs/business.md, "The board"). */
import { DEEDS, RULES, SQUARES } from '../../../../../shared/business/board.ts';
import { GROUPS } from '../../../../../shared/business/types.ts';
import { CARD, DECKS, DEEP, DICE, FRAME, HALF, isCorner, isNear, LANES, sideOf, spot, TILE } from '../place.ts';
import { arrow, chance, chanceBlue, ICONS } from './icons.ts';
import { plainLetters } from './letters.ts';
import { at, box, canvas, circle, CREAM, drop, fibres, fill, forget, glow, GOLD, grad, hole, INK, LINE, line, MINT, mix, n, NAVY, paisley, petal, poly, rs, say, type C } from './pen.ts';
import { drawPlate, PLATE } from './plate.ts';
const IN = HALF - DEEP, THIN = 0.034;
/** Our plain letters, middle at x, standing on y. */
export function big(c: C, text: string, x: number, y: number, cap: number, color: string, stretch = 1, gap = 12) { const r = plainLetters(text, gap), k = cap / 100; at(c, x - (r.width * k) / 2, y - cap * stretch, 0, k, () => fill(c, r.d, color), k * stretch); return r.width * k; }

export function frame(c: C) {
  const o = HALF + FRAME; fill(c, box(-o, -o, 2 * o, 2 * o), NAVY); // a bevel: light on the two far edges, dark on the near ones
  fill(c, `M${-o} ${o}V${-o}H${o}L${HALF} ${-HALF}H${-HALF}V${HALF}z`, '#2d4a68'); fill(c, `M${-o} ${o}H${o}V${-o}L${HALF} ${-HALF}V${HALF}H${-HALF}z`, '#1d3247'); fill(c, box(-o + 0.04, -o + 0.04, 2 * o - 0.08, 2 * o - 0.08), '#263f59');
  const g = HALF + 0.045; line(c, box(-g, -g, 2 * g, 2 * g), '#7d5414', 0.105); line(c, box(-g, -g, 2 * g, 2 * g), GOLD, 0.075); line(c, box(-g - 0.012, -g - 0.012, 2 * g, 2 * g), 'rgba(255,236,170,.75)', 0.018);
}
/** One space. x: along the writing, 0 in the middle; y: down in the direction of the writing, 0 at the outer edge. */
export function space(c: C, i: number) {
  const near = isNear(i), q = SQUARES[i]!, d = DEEDS[i], L = LANES[near ? 'near' : 'far'], s = near ? -1 : 1, mid = (a: readonly number[]) => ((a[0]! + a[1]!) / 2) * s, p = spot(i, 0, 0);
  const foot = (a: readonly number[], cap: number) => mid(a) + cap / 2;
  at(c, p.x, p.z, sideOf(i) % 2 ? -90 : 0, 1, () => {
    const ground = (t: string) => { const y = mid(L.figure) + 0.03; fill(c, circle(0, y, 0.43, 0.28), mix(MINT, t, 0.2)); fill(c, circle(0, y, 0.37, 0.235), mix(MINT, t, 0.34)); }; // a 3D figure stands on it
    if (d?.kind === 'company') ground('#8fb0b6');
    else if (d) {
      const col = GROUPS[d.group]!.color, a = Math.min(s * (L.strip[0] - 0.02), s * DEEP), h = DEEP - L.strip[0] + 0.02; fill(c, box(-0.5, a, 1, h), col); fill(c, box(-0.5, a, 1, h), grad(c, a, a + h, [0, 'rgba(255,255,255,.2)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,.1)']));
      line(c, `M-.5 ${s * (L.strip[0] - 0.02)}H.5`, LINE, THIN);
      ground(mix(col, '#c9b98a', 0.45));
    } else if (q.kind === 'chance' || q.kind === 'community') {
      const y = near ? -1.08 : 0.46; fill(c, circle(0, y, 0.44, 0.44), glow(c, 0, y, 0.44, [0, 'rgba(255,255,255,.75)'], [1, 'rgba(255,255,255,0)'])); at(c, 0, y, q.kind === 'chance' ? 10 : 0, q.kind === 'chance' ? 0.0084 : 0.0072, () => (q.kind === 'community' ? ICONS.community! : near ? chance : chanceBlue)(c));
    } else {
      const y = mid(L.figure) + (near ? -0.1 : 0.02); fill(c, circle(0, y, 0.44, 0.4), glow(c, 0, y, 0.44, [0, 'rgba(255,255,255,.7)'], [1, 'rgba(255,255,255,0)'])); at(c, 0, y, 0, near ? 0.0072 : 0.0058, () => ICONS[q.kind]!(c));
    }
    const name = q.name.toUpperCase(); const put = (t: string, y: number) => say(c, t, 0, y, 0.168, { max: 0.875, color: INK, gap: 1, w: 700 }), y0 = foot(L.name, 0.168), two = !near && d?.kind === 'company' && name.length > 10 ? name.split(' ') : null; // no strip there: room for a second line
    put(two ? two[0]! : name, y0); if (two) put(two[1]!, y0 + 0.225);
    if (d) say(c, rs(d.price), 0, foot(L.price, 0.134), 0.134, { max: 0.88, color: INK, gap: 1, w: 700 });
    else if (q.kind === 'income' || q.kind === 'wealth') say(c, q.kind === 'income' ? `${rs(RULES.perSite)} PER DEED` : `${rs(RULES.perBuilding)} PER HOUSE`, 0, foot(L.price, 0.108), 0.108, { max: 0.88, color: INK, gap: 1, w: 700 });
  });
}
function corners(c: C) {
  const m = HALF - DEEP / 2, stand = (x: number, z: number, draw: () => void) => at(c, x, z, -45, 1, draw), soft = (y: number, r: number) => fill(c, circle(0, y, r), glow(c, 0, y, r, [0, 'rgba(255,255,255,.75)'], [1, 'rgba(255,255,255,0)']));
  // GO: the way the tokens walk is to the left along this edge
  at(c, m - 0.1, m + 0.6, 0, 0.0126, () => arrow(c));
  stand(m, m, () => { say(c, 'COLLECT', 0, -0.54, 0.14, { color: INK, gap: 3, w: 700, max: 0.84 }); say(c, rs(RULES.go), 0, -0.31, 0.175, { color: INK, gap: 3, w: 700 }); big(c, 'GO', 0.1, 0.3, 0.42, '#1f3448', 1.26, 8); });
  // jail, and the Rest House round it
  const a = -HALF + 0.58, b = -HALF + DEEP, u = b - a; fill(c, box(a, -b, u, u), grad(c, -b, -a, [0, '#f59a35'], [1, '#e67f18'])); line(c, `M${a} ${-b}V${-a}H${b}`, LINE, THIN); line(c, box(a + 0.05, -b + 0.05, u - 0.1, u - 0.1), 'rgba(140,60,0,.35)', 0.012);
  fill(c, circle((a + b) / 2, -(a + b) / 2 - 0.03, 0.44, 0.4), 'rgba(120,50,0,.14)'); big(c, 'JAIL', (a + b) / 2 - 0.12, -a - 0.075, 0.17, '#3c1704', 1, 14); // the figure stands behind the word
  say(c, 'REST HOUSE', -HALF + DEEP / 2, HALF - 0.19, 0.2, { color: INK, max: 1.56, gap: 4, w: 700 });
  at(c, -HALF, -(a + b) / 2, -90, 1, () => { say(c, 'EVERY PLAYER', 0.02, 0.265, 0.105, { color: INK, max: 0.98, gap: 1, w: 700 }); say(c, `PAYS YOU ${rs(RULES.rest)}`, 0.02, 0.43, 0.105, { color: INK, max: 0.98, gap: 1, w: 700 }); });
  stand(-m, -m, () => { soft(-0.28, 0.6); at(c, 0, -0.27, 0, 0.0088, () => ICONS.club!(c), 0.0104); big(c, 'CLUB', 0, 0.58, 0.215, '#1f3448', 1.25); say(c, `PAY EACH ${rs(RULES.club)}`, 0, 0.76, 0.1, { color: INK, max: 0.72, gap: 0, w: 700 }); });
  stand(m, -m, () => { soft(-0.36, 0.6); at(c, 0, -0.38, 0, 0.0086, () => ICONS.police!(c), 0.0098); big(c, 'GO TO', 0, 0.44, 0.13, '#1f3448', 1.25); big(c, 'JAIL', 0, 0.74, 0.2, '#b3262b', 1.2); });
}
export function grid(c: C) {
  let d = `M${-IN} ${-IN}H${IN}V${IN}H${-IN}z`; for (let k = 0; k <= 9; k++) { const t = -IN + k * TILE; d += `M${t} ${IN}V${HALF}M${t} ${-IN}V${-HALF}M${IN} ${t}H${HALF}M${-IN} ${t}H${-HALF}`; } line(c, d, LINE, THIN); line(c, box(-HALF, -HALF, 2 * HALF, 2 * HALF), LINE, 0.04);
}
/** One link of the border: two paisleys that look at each other, each with a hole, two dots, and behind them a stone between two dots. */
const STEP = 8.12 / 22, STONE = `M${n(STEP / 2)} -.075l.036 .075-.036 .075-.036-.075z${circle(STEP / 2, -0.103, 0.014)}${circle(STEP / 2, 0.103, 0.014)}`;
const LINK = [-1, 1].map((m) => { const d = paisley(0.17).replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x: string, y: string) => `${n(m * (0.066 - +x))} ${n(+y + 0.088)}`), x = m * 0.078; return d + (m > 0 ? circle : hole)(x, 0.038, 0.026); }).join('') + circle(0, -0.087, 0.019) + circle(0, 0.115, 0.012) + STONE;
/** Gold border: a chain of paisley pairs and stones between fine lines, a small lotus wheel in every corner. */
export function border(c: C) {
  const ring = (a: number, b: number, s: string) => { const h = (r: number) => `M${-r} ${-r}H${r}V${r}H${-r}z`, k = (r: number) => `M${-r} ${-r}V${r}H${r}V${-r}z`; fill(c, h(a) + k(b), s); }, o = IN - 0.017;
  ring(o, 4.4, '#d9a441'); ring(o, 4.455, '#c58d31'); ring(4.418, 4.4, '#f6d68a'); ring(4.4, 4.05, '#fbeec9'); ring(4.372, 4.358, '#cf9a45'); ring(4.092, 4.078, '#cf9a45'); ring(4.03, 4.012, '#d9ae62');
  for (let s = 0; s < 4; s++) at(c, 0, 0, s * 90, 1, () => {
    for (let i = 0; i < 22; i++) at(c, -4.06 + i * STEP, 4.225, 0, 1, () => fill(c, i ? LINK : STONE, '#d09b49'));
    at(c, 4.225, 4.225, 0, 1, () => { fill(c, box(-0.175, -0.175, 0.35, 0.35), '#fbeec9'); line(c, box(-0.146, -0.146, 0.292, 0.292), '#cf9a45', 0.014); for (let k = 0; k < 8; k++) at(c, 0, 0, k * 45, 1, () => fill(c, petal(0.07, 0.128), k % 2 ? '#dcae60' : '#c98f3c')); fill(c, circle(0, 0, 0.03), '#b0415c'); });
  });
}
/** A drawn circle of petals, very light, as people put it on the floor before a house. */
function rangoli(c: C, r: number, color: string) { let d = ''; for (const [k, s] of [[1, 12], [0.62, 12]] as const) for (let i = 0; i < s; i++) { const t = ((i + (k < 1 ? 0.5 : 0)) * 2 * Math.PI) / s, w = r * k * 0.34, x = Math.sin(t), y = -Math.cos(t), X = -y, Y = x, e = (u: number, v: number) => `${(x * u + X * v).toFixed(3)} ${(y * u + Y * v).toFixed(3)}`; d += `M${e(r * k * 0.7, 0)}C${e(r * k * 0.74, w)} ${e(r * k * 0.9, w * 0.62)} ${e(r * k, 0)}C${e(r * k * 0.9, -w * 0.62)} ${e(r * k * 0.74, -w)} ${e(r * k * 0.7, 0)}z`; } line(c, d + circle(0, 0, r * 0.7) + circle(0, 0, r * 0.4) + circle(0, 0, r * 1.05), color, 0.014); }
function middle(c: C) {
  const e = 4.05; fill(c, box(-e, -e, 2 * e, 2 * e), glow(c, 0, 0, 5.4, [0, '#fdf4d9'], [0.5, '#f9eac5'], [0.8, CREAM], [1, '#efd9a8']));
  for (const [k, name] of [['chance', 'CHANCE'], ['community', 'COMMUNITY'], ['deeds', 'TITLE DEEDS']] as const) { const p = DECKS[k]; at(c, p.x, p.z, -45, 1, () => { const w = CARD.w + 0.26, h = CARD.d + 0.24, r = box(-w / 2, -h / 2, w, h, 0.12); fill(c, r, 'rgba(196,140,60,.14)'); c.save(); c.setLineDash([0.095, 0.062]); line(c, r, '#c0812f', 0.024); c.restore(); say(c, name, 0, h / 2 + 0.21, 0.12, { color: '#9a6322', gap: 6, w: 700 }); }); }
  const x = (DICE[0].x + DICE[1].x) / 2, z = (DICE[0].z + DICE[1].z) / 2; at(c, x, z, -45, 1, () => { fill(c, circle(0, 0, 1.5, 1.2), glow(c, 0, 0, 1.4, [0, 'rgba(255,255,255,.95)'], [0.45, 'rgba(255,253,242,.6)'], [1, 'rgba(255,250,230,0)'])); rangoli(c, 0.86, 'rgba(208,152,70,.42)'); });
}
/** Lets the page breathe between two pieces of work. */ const pause = () => new Promise<void>((r) => { const m = new MessageChannel(); m.port1.onmessage = () => r(); m.port2.postMessage(0); });
export async function board(px: number): Promise<HTMLCanvasElement> {
  const [e, c] = canvas(px, px), U = px / (2 * (HALF + FRAME)); c.setTransform(U, 0, 0, U, px / 2, px / 2); let t = performance.now(); const rest = async () => { if (performance.now() - t > 10) { await pause(); t = performance.now(); } };
  const paper = fibres(), pat = c.createPattern(paper, 'repeat')!; pat.setTransform?.(new DOMMatrix().scale(1 / U));
  frame(c); fill(c, box(-HALF, -HALF, 2 * HALF, 2 * HALF), glow(c, -1.5, -1.5, 9.5, [0, '#e0f4e8'], [0.6, MINT], [1, '#cfe8da'])); await rest();
  middle(c); await rest(); border(c); await rest(); for (let i = 0; i < 40; i++) if (!isCorner(i)) { space(c, i); await rest(); } corners(c); await rest(); grid(c);
  fill(c, box(-HALF, -HALF, 2 * HALF, 2 * HALF), pat); await rest();
  const k = 6.05 / PLATE.w; at(c, 0, 0, -45, k, () => drawPlate(c), k * 1.36); drop(paper); forget(); return e;
}
