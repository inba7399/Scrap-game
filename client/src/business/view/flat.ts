/** The printed board: everything that lies flat, painted with the full sharpness of the screen. Painted again only when size, language or owners change. */
import { DEEDS, SQUARES } from '../../../../shared/business/board.ts';
import { GROUPS, NAVY, PLAYER_COLORS, type DeedState } from '../../../../shared/business/types.ts';
import type { Lang } from '../store.ts';
import { isCorner, sideOf, type Box, type Layout } from './layout.ts';
import { nameOf, noteOf } from './names.ts';

const FONT = 'Roboto, "Segoe UI Variable Text", "Segoe UI", system-ui, "Noto Sans Devanagari", "Nirmala UI", sans-serif', INK = '#2b3348', LINE = '#3a4560';
type Ctx = CanvasRenderingContext2D;
/** Canvas of w x h CSS pixels, empty, ready to be painted in CSS pixels. */
export function sized(canvas: HTMLCanvasElement, w: number, h: number, dpr: number): Ctx {
  const W = Math.max(1, Math.round(w * dpr)), H = Math.max(1, Math.round(h * dpr)); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
  canvas.style.width = `${w}px`; canvas.style.height = `${h}px`; const g = canvas.getContext('2d')!; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); return g;
}
const round = (g: Ctx, x: number, y: number, w: number, h: number, r: number | number[]) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const fall = (g: Ctx, y: number, h: number, ...c: string[]) => { const f = g.createLinearGradient(0, y, 0, y + h); c.forEach((s, i) => f.addColorStop(i / (c.length - 1), s)); return f; };
/** One line in the middle of (x, y): as large as `size` if it fits into `width`; then the letters get narrower, down to four fifths, and only after that smaller. */
function line(g: Ctx, text: string, x: number, y: number, width: number, size: number, color: string, weight = 700) {
  g.font = `${weight} ${size}px ${FONT}`; const w = g.measureText(text).width, squeeze = Math.max(0.8, Math.min(1, width / w)), s = Math.min(1, width / (w * squeeze));
  g.save(); g.translate(x, y); g.scale(squeeze * s, s); g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(text, 0, size * 0.355); g.restore(); return size * s;
}
const upper = (s: string, lang: Lang) => (lang === 'en' ? s.toUpperCase() : s);
/** Names of two words may take two lines when that makes the letters larger. */
function name(g: Ctx, text: string, x: number, y: number, width: number, size: number, color: string) {
  const parts = text.split(' '); g.font = `700 ${size}px ${FONT}`; if (parts.length === 2 && g.measureText(text).width * 0.8 > width) { line(g, parts[0]!, x, y - size * 0.52, width, size, color); line(g, parts[1]!, x, y + size * 0.52, width, size, color); } else line(g, text, x, y, width, size, color);
}
export function lock(g: Ctx, x: number, y: number, s: number) {
  g.lineWidth = s * 0.17; g.strokeStyle = '#7d8a99'; g.beginPath(); g.arc(x, y - s * 0.12, s * 0.27, Math.PI, 0); g.lineTo(x + s * 0.27, y + s * 0.1); g.moveTo(x - s * 0.27, y - s * 0.12); g.lineTo(x - s * 0.27, y + s * 0.1); g.stroke();
  round(g, x - s * 0.42, y, s * 0.84, s * 0.62, s * 0.13); g.fillStyle = fall(g, y, s * 0.62, '#ffd76a', '#e9a11f'); g.fill(); g.fillStyle = '#7a4d08'; g.beginPath(); g.arc(x, y + s * 0.26, s * 0.09, 0, 7); g.rect(x - s * 0.035, y + s * 0.28, s * 0.07, s * 0.18); g.fill();
}
/** What decides how the board looks besides its size: painted again when this changes. */
export const look = (deeds: readonly (DeedState | null)[] | undefined, lang: Lang) => lang + (deeds?.map((d) => (d ? `${d.owner}${d.houses > 0 ? 'b' : ''}${d.mortgaged ? 'm' : ''}` : '-')).join('') ?? '');

export function paintBoard(canvas: HTMLCanvasElement, l: Layout, deeds: readonly (DeedState | null)[] | undefined, lang: Lang) {
  const g = sized(canvas, l.w, l.h, l.dpr), { c, frame: f } = l, hair = Math.max(1, Math.round(l.dpr * c * 0.032)) / l.dpr, r = c * 0.2;
  round(g, 0, 0, l.w, l.h, r + f); g.fillStyle = '#0a2c58'; g.fill(); g.save(); round(g, f, f, l.w - 2 * f, l.h - 2 * f, r); g.clip(); lawn(g, l, hair);
  for (const q of SQUARES) space(g, l, q.i, deeds?.[q.i] ?? null, lang);
  // Lines last, so that they are the same everywhere.
  g.strokeStyle = LINE; g.lineWidth = hair; g.beginPath(); for (const b of l.boxes) g.rect(b.x - hair / 2, b.y - hair / 2, b.w, b.h); g.stroke(); g.restore();
  for (const q of SQUARES) { const d = deeds?.[q.i]; if (d?.owner) flag(g, l, q.i, PLAYER_COLORS[(d.owner - 1) % 4]!, d.houses > 0); }
}
/** Grass in two shades, a thin line, bushes, and the name of the game across it. */
function lawn(g: Ctx, l: Layout, hair: number) {
  const n = l.inner, c = l.c, x = n.x + n.w / 2, y = n.y + n.h / 2, far = Math.hypot(n.w, n.h) / 2; g.save(); g.beginPath(); g.rect(n.x, n.y, n.w, n.h); g.clip();
  const light = g.createRadialGradient(x, y, 0, x, y, far); light.addColorStop(0, '#93dc22'); light.addColorStop(0.7, '#7fcb12'); light.addColorStop(1, '#5da306'); g.fillStyle = light; g.fillRect(n.x, n.y, n.w, n.h);
  const cols = 9, s = n.w / cols, rows = Math.ceil(n.h / s); g.fillStyle = '#3f86000f'; for (let i = 0; i < cols; i++) for (let k = 0; k < rows; k++) if ((i + k) % 2) g.fillRect(n.x + i * s, n.y + k * s, s, s);
  const d = c * 0.3; for (const [x0, y0, x1, y1] of [[0, n.y, 0, n.y + d], [0, n.y + n.h, 0, n.y + n.h - d], [n.x, 0, n.x + d, 0], [n.x + n.w, 0, n.x + n.w - d, 0]] as const) { const e = g.createLinearGradient(x0, y0, x1, y1); e.addColorStop(0, '#1f4a0060'); e.addColorStop(1, '#1f4a0000'); g.fillStyle = e; g.fillRect(n.x, n.y, n.w, n.h); }
  g.strokeStyle = '#d6ff8a59'; g.lineWidth = hair * 1.5; const m = c * 0.72; round(g, n.x + m, n.y + m, n.w - 2 * m, n.h - 2 * m, c * 0.12); g.stroke();
  const a = Math.min(1, Math.atan2(n.h, n.w)), size = Math.min(far * 0.33, n.w * 0.24); g.save(); g.translate(x, y); g.rotate(-a); g.font = `900 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; const k = Math.min(1, (far * 1.36) / g.measureText('BUSINESS').width); g.scale(k, k * 1.12); g.fillStyle = '#2f6b0038'; g.fillText('BUSINESS', size * 0.03, size * 0.4); g.fillStyle = '#eaffc28c'; g.fillText('BUSINESS', 0, size * 0.355); g.restore();
  for (const [u, v, k] of [[0.17, 0.13, 1], [0.2, 0.4, 0.8], [0.42, 0.1, 0.72], [0.8, 0.56, 0.84], [0.58, 0.88, 0.76], [0.83, 0.87, 1]] as const) bush(g, n.x + n.w * u, n.y + n.h * v, c * 0.34 * k); g.restore();
}
/** Three round bushes on short trunks. */
function bush(g: Ctx, x: number, y: number, r: number) {
  g.fillStyle = '#2c60004d'; g.beginPath(); g.ellipse(x + r * 0.25, y + r * 1.05, r * 1.75, r * 0.6, 0, 0, 7); g.fill(); g.fillStyle = '#8a5a2b'; for (const q of [-0.72, 0.78]) g.fillRect(x + r * q - r * 0.12, y + r * 0.5, r * 0.24, r * 0.6);
  for (const [u, v, s, a, b] of [[0.1, -0.45, 0.95, '#4fae1a', '#2f8310'], [-0.72, 0, 0.92, '#c9ef3e', '#7fbf12'], [0.78, 0.1, 0.88, '#7ddb2b', '#3f9d14']] as const) { const f = g.createRadialGradient(x + r * (u - 0.3 * s), y + r * (v - 0.35 * s), r * 0.1, x + r * u, y + r * v, r * s * 1.05); f.addColorStop(0, a); f.addColorStop(1, b); g.fillStyle = f; g.beginPath(); g.arc(x + r * u, y + r * v, r * s, 0, 7); g.fill(); }
}
/** Who owns it: a small flag on the lawn that points at the space, a bit further away when houses stand there. */
function flag(g: Ctx, l: Layout, i: number, color: string, built: boolean) {
  const b = l.band(i), c = l.c, side = sideOf(i), w = c * 0.235, h = c * 0.35, gap = c * (built ? (side === 'top' ? 0.1 : 0.17) : 0.05), near = c * (i % 9 === 1 ? 0.12 : i % 9 === 8 ? -0.12 : 0); g.save(); // next to a corner a bit away from it, where the flags of two edges would meet
  if (side === 'bottom') g.translate(b.x + b.w / 2 - near, b.y - gap); else if (side === 'top') { g.translate(b.x + b.w / 2 + near, b.y + b.h + gap); g.rotate(Math.PI); } else if (side === 'left') { g.translate(b.x + b.w + gap, b.y + b.h / 2 - near); g.rotate(Math.PI / 2); } else { g.translate(b.x - gap, b.y + b.h / 2 + near); g.rotate(-Math.PI / 2); }
  g.beginPath(); g.moveTo(0, 0); g.lineTo(w, -h * 0.34); g.lineTo(w, -h); g.lineTo(-w, -h); g.lineTo(-w, -h * 0.34); g.closePath(); g.lineJoin = 'round'; g.shadowColor = '#16380080'; g.shadowBlur = c * 0.08 * l.dpr; g.fillStyle = color; g.fill(); g.shadowColor = 'transparent'; g.strokeStyle = '#ffffff'; g.lineWidth = c * 0.05; g.stroke();
  g.translate(0, -h * 0.58); if (side === 'top') g.rotate(Math.PI); else if (side === 'left') g.rotate(-Math.PI / 2); else if (side === 'right') g.rotate(Math.PI / 2); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, -c * 0.05, c * 0.058, 0, 7); g.fill(); g.beginPath(); g.ellipse(0, c * 0.095, c * 0.105, c * 0.078, 0, Math.PI, 0); g.fill(); g.restore();
}
const CORNER: Record<string, readonly [string, string]> = { go: ['#17a552', '#0d7a39'], club: ['#9a3fd6', '#6d22a5'], rest: ['#2b8be8', '#1862b5'] };
function space(g: Ctx, l: Layout, i: number, d: DeedState | null, lang: Lang) {
  const b = l.boxes[i]!, { c } = l, side = sideOf(i), deed = DEEDS[i], kind = SQUARES[i]!.kind, text = upper(nameOf(i, lang), lang), hi = lang === 'hi', x = b.x + b.w / 2; g.fillStyle = fall(g, b.y, b.h, '#fbfcff', '#e6eaf6'); g.fillRect(b.x, b.y, b.w, b.h);
  if (isCorner(i)) {
    const note = noteOf(i, lang), low = b.y + b.h, w = b.w - c * 0.12, r = Math.min(b.w * 0.47, (b.h - c * (note ? 0.6 : 0.4)) * 0.49), y = b.y + c * 0.05 + r, tile = CORNER[kind];
    if (tile) { const [a, z] = tile; g.save(); g.translate(x, y); g.rotate(Math.PI / 4); const s = r * 0.707; round(g, -s, -s, 2 * s, 2 * s, c * 0.09); g.fillStyle = z; g.fill(); round(g, -s * 0.94, -s * 0.94, s * 1.88, s * 1.88, c * 0.07); g.fillStyle = a; g.fill(); round(g, -s * 0.84, -s * 0.84, s * 1.68, s * 1.68, c * 0.05); g.strokeStyle = '#ffffff66'; g.lineWidth = c * 0.035; g.stroke(); g.restore(); }
    if (!note) line(g, text, x, low - c * 0.2, w, c * 0.33, INK, 800); else { line(g, nameOf(i, lang), x, low - c * 0.43, w, c * 0.29, INK, 800); line(g, note, x, low - c * 0.16, w, c * 0.24, kind === 'go' ? '#0d7a39' : '#55607a', 700); } return;
  }
  const t = l.text(i), across = side === 'top' || side === 'bottom', long = (across ? t.h : t.w) - c * 0.12, off = !!d?.mortgaged, band = l.band(i);
  if (off) { g.fillStyle = '#cfd4de'; g.fillRect(b.x, b.y, b.w, b.h); }
  if (deed && deed.group >= 0) { g.fillStyle = GROUPS[deed.group]!.color; g.fillRect(band.x, band.y, band.w, band.h); g.fillStyle = '#ffffff30'; if (across) g.fillRect(band.x, band.y, band.w, band.h * 0.3); else g.fillRect(band.x, band.y, band.w * 0.3, band.h); g.fillStyle = LINE; const e = Math.max(1, c * 0.03); if (side === 'bottom') g.fillRect(band.x, band.y + band.h - e, band.w, e); else if (side === 'top') g.fillRect(band.x, band.y, band.w, e); else g.fillRect(side === 'left' ? band.x : band.x + band.w - e, band.y, e, band.h); }
  // Words: along the way at the sides, turned in the upper and lower row, as in a printed game. Paler when somebody owns it.
  g.save(); g.translate(t.x + t.w / 2, t.y + t.h / 2); if (across) g.rotate(-Math.PI / 2); g.globalAlpha = d?.owner ? 0.5 : 1;
  if (!deed) { if (!across) name(g, text, 0, 0, long, c * (hi ? 0.34 : 0.31), INK); else line(g, text, -c * (side === 'bottom' ? 0.1 : -0.04), 0, long - c * 0.2, c * (hi ? 0.4 : 0.36), INK, 800); }
  else { const up = (across ? t.w : t.h) * (across ? 0.2 : 0.19); const away = across ? c * (deed.group < 0 ? 0.13 : d && d.houses ? 0.1 : 0) : 0, room = long - 2 * away; g.translate(side === 'bottom' ? -away : away, 0); line(g, '₹' + deed.price.toLocaleString('en-IN'), 0, -up, room, c * (across ? 0.4 : 0.37), INK, 800); line(g, text, 0, up + c * 0.02, room, c * (across ? (hi ? 0.33 : 0.285) : hi ? 0.31 : 0.265), INK, 700); }
  g.restore(); const p = l.sign(i); if (deed && deed.group < 0) { g.globalAlpha = off ? 0.5 : 1; firm(g, i, p.x, p.y - c * 0.27, c * (across ? 0.3 : 0.25)); g.globalAlpha = 1; }
  if (off) { const q = l.band(i), x0 = q.x + q.w / 2, y0 = q.y + q.h / 2, r = c * 0.29; g.fillStyle = '#a3131f'; g.beginPath(); g.arc(x0, y0, r, 0, 7); g.fill(); g.strokeStyle = '#ffffffd0'; g.lineWidth = c * 0.04; g.beginPath(); g.arc(x0, y0, r * 0.84, 0, 7); g.stroke(); lock(g, x0, y0 - c * 0.05, c * 0.27); }
}
/** Signs of the six companies, drawn on 24 x 24. Two that belong together have the same colour. */
const FIRMS: Record<string, readonly [color: string, path: string]> = {
  Internet: ['#e98a00', 'M12 20.5a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4zM5.6 13.2l2 2a6.3 6.3 0 0 1 8.8 0l2-2a9.1 9.1 0 0 0-12.8 0zM1.8 9.3l2 2a11.7 11.7 0 0 1 16.4 0l2-2a14.5 14.5 0 0 0-20.4 0z'], Electricity: ['#e98a00', 'M14 1.5L4.5 13.5h6L8.8 22.5 19.5 9.6h-6.6z'],
  Railways: ['#a01fc4', 'M6.5 2.5h11A2.5 2.5 0 0 1 20 5v10a3 3 0 0 1-3 3l2 3.5h-2.6L15.2 19H8.8l-1.2 2.5H5L7 18a3 3 0 0 1-3-3V5a2.5 2.5 0 0 1 2.5-2.5zM6.6 5.2v5h4.3v-5zM13.1 5.2v5h4.3v-5zM8 15.8a1.4 1.4 0 1 0 0-2.8 1.4 1.4 0 0 0 0 2.8zM16 15.8a1.4 1.4 0 1 0 0-2.8 1.4 1.4 0 0 0 0 2.8z'], Roadways: ['#a01fc4', 'M1.5 5h13v11.5H9.9a2.9 2.9 0 0 0-5.6 0H1.5zM16 8.5h3.6l3 4v4h-1.3a2.9 2.9 0 0 0-5.3-.8zM17.3 10v2.7h3.4l-2-2.7zM7.1 19.7a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4zM18.6 19.7a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4z'],
  Airways: ['#0e86d4', 'M12 1.5c1 0 1.7 1.3 1.7 3.2v4.1l8.3 5v2.4l-8.3-2.5v4.6l2.5 1.9v1.9L12 21l-4.2 1.1v-1.9l2.5-1.9v-4.6L2 16.2v-2.4l8.3-5V4.7c0-1.9.7-3.2 1.7-3.2z'], Waterways: ['#0e86d4', 'M10.5 2h3v3h3.8v4.6l3.9 1.4-2.5 7c-1 .2-2-.1-2.8-.8a5.5 5.5 0 0 1-7.8 0c-.8.7-1.8 1-2.8.8l-2.5-7 3.9-1.4V5h3.8zM8.6 7v2.1l3.4-1.2 3.4 1.2V7zM2 20.2c1.7 0 3-.4 4-1.2 1.800 1.500 4 1.500 6 1.500s4.200 0 6-1.500c1 .8 2.300 1.200 4 1.200v1.900c-1.600 0-3-.3-4.100-1-1.700 1-3.800 1.100-5.900 1.100s-4.200-.1-5.900-1.100c-1.100.7-2.500 1-4.100 1z'],
};
function firm(g: Ctx, i: number, x: number, y: number, r: number) { const [color, path] = FIRMS[SQUARES[i]!.name] ?? [NAVY, 'M4 4h16v16H4z'], k = (2 * r) / 24; g.save(); g.translate(x - r, y - r); g.scale(k, k); g.fillStyle = color; g.fill(new Path2D(path), 'evenodd'); g.restore(); }
/** The big amount that rises over a figure: red gold when money goes, green gold when it comes. Gives back its size in CSS pixels. */
export function paintAmount(canvas: HTMLCanvasElement, text: string, size: number, dpr: number, good: boolean) {
  const g0 = canvas.getContext('2d')!; g0.font = `900 ${size}px ${FONT}`; const edge = size * 0.2, w = g0.measureText(text).width * 0.96 + edge * 2.4, h = size * 1.32, g = sized(canvas, w, h, dpr); g.translate(w / 2, h / 2); g.scale(0.96, 1); g.font = `900 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; const y = size * 0.355;
  g.shadowColor = '#00000045'; g.shadowBlur = size * 0.16 * dpr; g.shadowOffsetY = size * 0.06 * dpr; g.strokeStyle = good ? '#11602a' : '#8d1a10'; g.lineWidth = edge; g.strokeText(text, 0, y + size * 0.03); g.shadowColor = 'transparent'; g.strokeStyle = good ? '#1f8a3c' : '#c02e16'; g.lineWidth = edge * 0.62; g.strokeText(text, 0, y);
  g.fillStyle = good ? fall(g, y - size * 0.72, size * 0.74, '#fbffd0', '#b9ec55', '#4fbb2e') : fall(g, y - size * 0.72, size * 0.74, '#fff3bd', '#ffc64a', '#f5842a'); g.fillText(text, 0, y); return { w, h };
}
