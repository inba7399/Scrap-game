/** Title deeds and the cards of the two decks. */
import { DEEDS } from '../../../../../shared/business/board.ts';
import { CHANCE, COMMUNITY } from '../../../../../shared/business/cards.ts';
import { GROUPS } from '../../../../../shared/business/types.ts';
import { ICONS, lotus } from './icons.ts';
import { plainLetters } from './letters.ts';
import { at, box, canvas, circle, fill, glow, grad, INK, line, mix, paisley, PAPER, petal, poly, rs, say, wrap, type C } from './pen.ts';
/** Words on this colour: white, or dark on the light ones. */
const on = (col: string) => { const v = [1, 3, 5].map((i) => parseInt(col.slice(i, i + 2), 16)); return v[0]! * 0.3 + v[1]! * 0.59 + v[2]! * 0.11 > 165 ? INK : '#ffffff'; };
function sheet(w: number, h: number, W: number, H: number): [HTMLCanvasElement, C] { const [e, c] = canvas(w, h); c.scale(e.width / W, e.height / H); const p = box(1.5, 1.5, W - 3, H - 3, 34); fill(c, p, grad(c, 0, H, [0, '#ffffff'], [1, PAPER])); line(c, p, '#cfc6b2', 3); return [e, c]; }
/** A little house from the front, as big as the letters of a line: green one, red two, blue the hotel. */
function hut(c: C, x: number, y: number, col: string, big = false) { const w = big ? 14 : 11, h = big ? 15 : 11; const d = poly(x - w, y, x - w, y - h, x - w - 3, y - h, x, y - h - 13, x + w + 3, y - h, x + w, y - h, x + w, y); line(c, d, mix(col, '#101820', 0.55), 4); fill(c, d, col); fill(c, poly(x - w - 3, y - h, x, y - h - 13, x + w + 3, y - h), mix(col, '#ffffff', 0.28)); fill(c, box(x - 3.5, y - 9, 7, 9), mix(col, '#101820', 0.5)); }
/** Header of a deed, exactly inside the thin frame. */ const HEAD = 'M26 156V52A26 26 0 0 1 52 26H448A26 26 0 0 1 474 52V156z', WORK = ['railways', 'electric', 'bus', 'airways', 'water', 'boat'], AT = [5, 12, 15, 17, 25, 35];
const pack = (c: C) => rear(c, 700, 500, '#a81f46', '#741030', () => { at(c, 0, 48, 0, 2.3, () => lotus(c, '#ffe39a', '#e5b04c', '#5b0c24', 1.6)); say(c, 'TITLE DEEDS', 0, 128, 28, { color: '#ffe7ae', gap: 9, w: 700 }); });
/** back: the same for all, for the pack on the table. */
export function deed(i: number, h: number, back = false): HTMLCanvasElement {
  const [e, c] = sheet((h * 5) / 7, h, 500, 700); if (back) { c.translate(500, 0); c.rotate(Math.PI / 2); pack(c); return e; } // lies crosswise in the middle of the board
  const d = DEEDS[i]; if (!d) return e; const col = d.group < 0 ? '#2f4f6f' : GROUPS[d.group]!.color, ink = on(col), deep = mix(col, '#101820', ink === INK ? 0.35 : 0.12);
  fill(c, HEAD, col); fill(c, HEAD, grad(c, 26, 156, [0, 'rgba(255,255,255,.18)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,.12)'])); line(c, box(26, 26, 448, 648, 26), deep, 5); line(c, 'M26 156H474', deep, 5);
  say(c, d.name.toUpperCase(), 250, 114, 46, { max: 400, color: ink, gap: 3, w: 700 }); say(c, d.line.toUpperCase(), 250, 200, 24, { max: 410, color: INK, gap: 4, w: 600 });
  const pill = box(120, 222, 260, 50, 25); fill(c, pill, mix(col, '#ffffff', 0.8)); say(c, 'PRICE', 146, 257, 20, { align: 'left', color: mix(INK, col, 0.25), gap: 4 }); say(c, rs(d.price), 356, 258, 25, { align: 'right', color: INK, w: 700 });
  let y = 318; const row = (a: string, v: number, icon?: () => void, strong = false) => { if (icon) icon(); say(c, a, icon ? 122 : 56, y, 20.5, { align: 'left', color: INK, max: icon ? 200 : 270, w: strong ? 700 : 500, gap: 1 }); say(c, rs(v), 444, y, 21, { align: 'right', color: INK, w: 700 }); y += 41; }, rule = () => { line(c, `M56 ${y - 24}H444`, mix(col, '#ffffff', 0.35), 2.5); y += 12; };
  if (d.kind === 'city') {
    const [G, R, B] = ['#2f9e52', '#d4282c', '#2468b8']; row('Rent of the site', d.rent[0]!); row('with all three cities', d.rent[0]! * 2); row('1 house', d.rent[1]!, () => hut(c, 80, y, G)); row('2 houses', d.rent[2]!, () => hut(c, 80, y, R)); row('3 houses', d.rent[3]!, () => { hut(c, 69, y, G); hut(c, 98, y, R); }); row('Hotel', d.rent[4]!, () => hut(c, 80, y, B, true)); rule();
    row('One house costs', d.house); row('Hotel, after 3 houses', d.hotel); row('Mortgage', d.mortgage);
  } else { fill(c, circle(250, 366, 84), glow(c, 250, 366, 84, [0, '#d9ecf4'], [1, '#eef6f8'])); at(c, 250, 364, 0, 1.28, () => ICONS[WORK[AT.indexOf(i)]!]!(c)); y = 494; row('Rent', d.rent[0]!); row(`with ${DEEDS[d.partner]!.name}`, d.rent[1]!); rule(); row('Mortgage', d.mortgage); }
  return e;
}
/** Back of a card: colour, fine frame, an ornament in every corner, something in the middle. */
function rear(c: C, W: number, H: number, a: string, b: string, draw: () => void) {
  const p = box(26, 26, W - 52, H - 52, 20); fill(c, p, glow(c, W / 2, H * 0.45, Math.max(W, H) * 0.62, [0, a], [1, b])); line(c, box(42, 42, W - 84, H - 84, 12), 'rgba(255,244,214,.85)', 3);
  for (const [x, y, s, t] of [[42, 42, 1, 1], [W - 42, 42, -1, 1], [42, H - 42, 1, -1], [W - 42, H - 42, -1, -1]] as const) { c.save(); c.translate(x, y); c.scale(s, t); c.globalAlpha = 0.62; const o = '#fff1cf'; line(c, 'M0 84C34 82 52 66 60 44C68 24 82 6 84 0M0 104C48 100 98 50 104 0', o, 2.4); at(c, 8, 8, 135, 1, () => { fill(c, petal(26, 54), o); }); for (const [q, r] of [[112, 34], [158, 34]] as const) at(c, 10, 10, q, 1, () => line(c, petal(20, r + 14), o, 2.2)); at(c, 72, 26, 100, 0.34, () => fill(c, paisley(70), o)); at(c, 26, 72, 170, 0.34, () => { c.scale(-1, 1); fill(c, paisley(70), o); }); c.restore(); }
  at(c, W / 2, H / 2, 0, 1, draw);
}
/** Open chest in two colours, for the back of the Community cards. */
function chest(c: C, a: string, b: string) { fill(c, 'M-40 -10C-46 -42 -34 -50 -22 -50H22C34 -50 46 -42 40 -10z', a); fill(c, 'M-31 -10C-35 -32 -27 -40 -19 -40H19C27 -40 35 -32 31 -10z', b); for (const [x, y, r] of [[-17, -11, 11], [17, -12, 11], [0, -17, 13]] as const) { fill(c, circle(x, y, r), a); line(c, circle(x, y, r - 4), b, 2); } fill(c, 'M-44 -6H44L40 40C40 44 37 46 34 46H-34C-37 46 -40 44 -40 40z', a); line(c, 'M-44 6H44M-26 7L-24 46M26 7L24 46', b, 4); fill(c, box(-10, 0, 20, 21, 3), a); line(c, box(-10, 0, 20, 21, 3), b, 4); fill(c, circle(0, 9, 3.4) + poly(-2, 10, 2, 10, 3, 17, -3, 17), b); }
const LOOK = { chance: ['#f29a35', '#dd6f16', 'CHANCE', '#c9640f'], community: ['#27a39c', '#14726f', 'COMMUNITY', '#14726f'] } as const;
/** n: 0..10 the text, -1 the back. deeds: only a back, for the pack in the middle of the board. */
export function card(deck: 'chance' | 'community' | 'deeds', n: number, w: number): HTMLCanvasElement {
  const [e, c] = sheet(w, (w * 5) / 7, 700, 500); if (deck === 'deeds') { pack(c); return e; } const [a, b, name, dark] = LOOK[deck];
  if (n < 0) { rear(c, 700, 500, a, b, () => { if (deck === 'community') { at(c, 0, 4, 0, 2.5, () => chest(c, '#fffaf0', '#157874')); return; } const q = plainLetters('?').d; at(c, -83, -126, 0, 2.52, () => { c.save(); c.translate(0, 3); line(c, q, 'rgba(120,48,0,.55)', 9); c.restore(); line(c, q, '#c9640f', 6); fill(c, q, '#fffaf0'); }); }); return e; }
  const T = (deck === 'chance' ? CHANCE : COMMUNITY)[n]?.text ?? ''; line(c, box(26, 26, 648, 448, 22), a, 5); line(c, box(36, 36, 628, 428, 16), mix(a, '#ffffff', 0.5), 2); const h = 'M26 122V48A22 22 0 0 1 48 26H652A22 22 0 0 1 674 48V122z'; fill(c, h, grad(c, 26, 122, [0, a], [1, b]));
  if (deck === 'chance') at(c, 78, 40, 0, 0.68, () => { const q = plainLetters('?').d; line(c, q, dark, 9); fill(c, q, '#fff'); }); else at(c, 98, 76, 0, 0.74, () => chest(c, '#ffffff', dark)); say(c, name, 152, 90, 34, { align: 'left', color: '#fff', gap: 5, w: 700, max: 250 });
  fill(c, circle(610, 74, 34), '#fff'); say(c, String(n + 2), 610, 86, 28, { color: dark, w: 700, gap: 0, max: 50 }); say(c, 'YOU THREW', 562, 82, 15, { align: 'right', color: '#fff', gap: 4 });
  at(c, 350, 456, 0, 0.95, () => { c.globalAlpha = 0.28; lotus(c, a, a); }); const cut = T.length > 78 ? 27 : 31, l = wrap(c, T, cut, 560); l.forEach((t, k) => say(c, t, 350, 274 + cut / 2 + (k - (l.length - 1) / 2) * cut * 1.95, cut, { color: INK, max: 580 })); return e;
}
