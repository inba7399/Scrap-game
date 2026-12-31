/** Tools for everything drawn flat. All shapes are SVG path texts, so the same drawing goes on a canvas and into the pictures of the shelf (hub/business*.svg). */
export type C = CanvasRenderingContext2D;
export const INK = '#16242f', LINE = '#1f3448', NAVY = '#22384f', GOLD = '#d9a441', MINT = '#d8efe2', CREAM = '#f7e6bf', MAROON = '#9c1c3f', OUTLINE = '#2c1a12', ORANGE = '#ee8a22', TEAL = '#1f8f8a', BLUE = '#2f86c4', PAPER = '#fbf7ec';
export function canvas(w: number, h: number): [HTMLCanvasElement, C] { const e = document.createElement('canvas'); e.width = Math.max(1, Math.round(w)); e.height = Math.max(1, Math.round(h)); const c = e.getContext('2d')!; c.lineJoin = 'round'; return [e, c]; }
/** A canvas that is no longer needed gives its memory back at once: phones have little of it. */ export const drop = (e: HTMLCanvasElement) => { e.width = e.height = 0; };
let made = new Map<string, Path2D>();
/** Every outline is read only once. */ export function P(d: string): Path2D { let p = made.get(d); if (!p) made.set(d, p = new Path2D(d)); return p; }
export const forget = () => { made = new Map(); };

// ---- shapes ----
export const n = (v: number) => +v.toFixed(3);
export const circle = (x: number, y: number, r: number, ry = r) => `M${n(x - r)} ${n(y)}a${n(r)} ${n(ry)} 0 1 1 ${n(2 * r)} 0a${n(r)} ${n(ry)} 0 1 1 ${n(-2 * r)} 0z`;
/** The same the other way round: a hole. */ export const hole = (x: number, y: number, r: number, ry = r) => `M${n(x - r)} ${n(y)}a${n(r)} ${n(ry)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(ry)} 0 1 0 ${n(-2 * r)} 0z`;
export const box = (x: number, y: number, w: number, h: number, r = 0) => (r ? `M${n(x + r)} ${n(y)}h${n(w - 2 * r)}a${n(r)} ${n(r)} 0 0 1 ${n(r)} ${n(r)}v${n(h - 2 * r)}a${n(r)} ${n(r)} 0 0 1 ${n(-r)} ${n(r)}h${n(2 * r - w)}a${n(r)} ${n(r)} 0 0 1 ${n(-r)} ${n(-r)}v${n(2 * r - h)}a${n(r)} ${n(r)} 0 0 1 ${n(r)} ${n(-r)}z` : `M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}z`);
export const poly = (...q: number[]) => { let d = ''; for (let i = 0; i < q.length; i += 2) d += `${i ? 'L' : 'M'}${n(q[i]!)} ${n(q[i + 1]!)}`; return `${d}z`; };
/** Petal of a lotus, foot at 0 0, tip at 0 -h, with the drawn-in point of an Indian arch. */
export const petal = (w: number, h: number) => `M0 0C${n(-w * 0.62)} ${n(-h * 0.06)} ${n(-w * 0.72)} ${n(-h * 0.5)} ${n(-w * 0.32)} ${n(-h * 0.74)}C${n(-w * 0.16)} ${n(-h * 0.84)} ${n(-w * 0.05)} ${n(-h * 0.9)} 0 ${n(-h)}C${n(w * 0.05)} ${n(-h * 0.9)} ${n(w * 0.16)} ${n(-h * 0.84)} ${n(w * 0.32)} ${n(-h * 0.74)}C${n(w * 0.72)} ${n(-h * 0.5)} ${n(w * 0.62)} ${n(-h * 0.06)} 0 0z`;
/** Paisley (boteh) as high as h, foot in the middle, tip bent to the right. */
export const paisley = (h: number) => { const f = (...v: number[]) => v.map((q) => n(q * h)).join(' '); return `M${f(-0.02, 0)}C${f(-0.3, 0, -0.42, -0.2, -0.36, -0.42)}C${f(-0.28, -0.72, 0.02, -0.7, 0.1, -0.92)}C${f(0.12, -0.98, 0.2, -1.02, 0.3, -0.96)}C${f(0.2, -0.94, 0.2, -0.88, 0.24, -0.8)}C${f(0.32, -0.62, 0.36, -0.44, 0.32, -0.28)}C${f(0.28, -0.1, 0.14, 0, -0.02, 0)}z`; };
/** A band that changes its width: points x, y, width, joined smoothly. */
export function ribbon(q: [number, number, number][], steps = 6): string {
  const at = (i: number) => q[Math.max(0, Math.min(q.length - 1, i))]!, l: string[] = [], r: string[] = [];
  const cr = (a: number, b: number, c: number, d: number, t: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  const p = (s: number) => { const i = Math.min(q.length - 2, Math.floor(s)), t = s - i, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2); return [cr(a[0], b[0], c[0], d[0], t), cr(a[1], b[1], c[1], d[1], t), b[2] + (c[2] - b[2]) * t] as const; };
  const N = (q.length - 1) * steps;
  for (let k = 0; k <= N; k++) { const s = k / steps, [x, y, w] = p(s), a = p(Math.max(0, s - 0.02)), b = p(Math.min(q.length - 1, s + 0.02)), dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1; l.push(`${n(x + (dy / m) * w / 2)} ${n(y - (dx / m) * w / 2)}`); r.unshift(`${n(x - (dy / m) * w / 2)} ${n(y + (dx / m) * w / 2)}`); }
  return `M${l.join('L')}L${r.join('L')}z`;
}
/** Draws in its own little system: moved, turned (degrees), scaled. */
export function at(c: C, x: number, y: number, turn: number, k: number, draw: () => void, ky = k) { c.save(); c.translate(x, y); if (turn) c.rotate((turn * Math.PI) / 180); if (k !== 1 || ky !== 1) c.scale(k, ky); draw(); c.restore(); }
export const fill = (c: C, d: string, s: string | CanvasGradient | CanvasPattern) => { c.fillStyle = s; c.fill(P(d)); };
export const line = (c: C, d: string, s: string | CanvasGradient, w: number) => { c.strokeStyle = s; c.lineWidth = w; c.stroke(P(d)); };
/** Filled with a thin dark line round it, like the figures. */ export const inked = (c: C, d: string, s: string | CanvasGradient, w: number, ink = OUTLINE) => { line(c, d, ink, w * 2); fill(c, d, s); };
export function grad(c: C, y0: number, y1: number, ...s: [number, string][]) { const g = c.createLinearGradient(0, y0, 0, y1); for (const [o, k] of s) g.addColorStop(o, k); return g; }
export function glow(c: C, x: number, y: number, r: number, ...s: [number, string][]) { const g = c.createRadialGradient(x, y, 0, x, y, r); for (const [o, k] of s) g.addColorStop(o, k); return g; }
/** Mixes two #rrggbb colours. */
export function mix(a: string, b: string, t: number) { const v = (s: string, i: number) => parseInt(s.slice(i, i + 2), 16); return `#${[1, 3, 5].map((i) => Math.round(v(a, i) + (v(b, i) - v(a, i)) * t).toString(16).padStart(2, '0')).join('')}`; }
/** Soft shadow under a flat piece. It is thrown by a copy far outside the picture, so that only the shadow itself is seen. */
export function shade(c: C, d: string, size: number, dx: number, dy: number, dark = 0.3, color = '58,30,8') {
  if (!c.canvas) { c.save(); c.translate(dx, dy); c.globalAlpha *= dark / 5; for (let i = 0; i < 5; i++) line(c, d, `rgb(${color})`, size * (1 - i * 0.2)); fill(c, d, `rgb(${color})`); c.restore(); return; } // into a file: no blur there
  const m = c.getTransform(), far = 3 * c.canvas.width, k = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)), v = m.transformPoint(new DOMPoint(dx, dy)), o = m.transformPoint(new DOMPoint(0, 0)); c.save(); c.shadowColor = `rgba(${color},${Math.min(1, dark * 2)})`; c.shadowBlur = size * k * 0.6; c.shadowOffsetX = far + v.x - o.x; c.shadowOffsetY = v.y - o.y; c.setTransform(m.a, m.b, m.c, m.d, m.e - far, m.f); fill(c, d, '#000'); c.restore();
}

// ---- writing ----
/** 12500 -> ₹12,500, 125000 -> ₹1,25,000. Not with toLocaleString: its first call takes a phone a quarter of a second. */ export const rs = (v: number) => `₹${String(Math.round(v)).replace(/(\d)(?=(\d\d)*\d{3}$)/g, '$1,')}`;
const WIDE = 'Bahnschrift,"Avenir Next",Roboto,"Helvetica Neue",Arial,sans-serif', SLIM = 'Bahnschrift,"Avenir Next Condensed","Roboto Condensed","sans-serif-condensed","DIN Condensed","Arial Narrow",Roboto,Arial,sans-serif';
export interface Say { /** Widest it may be: first the narrow letters are taken, then they are pressed together. Never cut. */ max?: number; w?: number; align?: 'left' | 'center' | 'right'; slim?: boolean; /** Space between letters, in hundredths of the size. */ gap?: number; color?: string }
/** Writes one line. cap: height of the capitals; y: where the letters stand. Gives the width back. */
export function say(c: C, s: string, x: number, y: number, cap: number, o: Say = {}): number {
  const k = cap / 71, w = o.w ?? 600, max = (o.max ?? 1e9) / k; c.save(); c.translate(x, y); (c as { letterSpacing?: string }).letterSpacing = `${o.gap ?? 1}px`; c.textBaseline = 'alphabetic'; c.textAlign = o.align ?? 'center'; if (o.color) c.fillStyle = o.color;
  c.font = o.slim ? `${w} condensed 100px ${SLIM}` : `${w} 100px ${WIDE}`; let m = c.measureText(s).width;
  if (m * 0.8 > max && !o.slim) { c.font = `${w} condensed 100px ${SLIM}`; m = c.measureText(s).width; } // every further kind of letter costs time at the start, so a little pressing comes first
  const q = Math.min(1, max / m); c.scale(k * q, k); c.fillText(s, 0, 0); c.restore(); return m * q * k;
}
/** Breaks a text into lines of at most `max` (same units as cap). */
export function wrap(c: C, s: string, cap: number, max: number, w = 600): string[] {
  c.save(); c.font = `${w} 100px ${WIDE}`; (c as { letterSpacing?: string }).letterSpacing = '1px'; const k = cap / 71, out: string[] = []; let q = '';
  for (const word of s.split(' ')) { const t = q ? `${q} ${word}` : word; if (q && c.measureText(t).width * k > max) { out.push(q); q = word; } else q = t; } if (q) out.push(q); c.restore(); return out;
}
/** Always the same "chance", so that the same thing looks the same on every device. */
export function dicey(seed: number) { let a = seed * 2654435761 >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** Fine fibres of paper to lay over a surface: small, repeated, very light. */
export function fibres(size = 256, strength = 22): HTMLCanvasElement {
  const [e, c] = canvas(size, size), r = dicey(7), im = c.createImageData(size, size), d = im.data;
  for (let i = 0; i < d.length; i += 4) { const v = r(); d[i] = d[i + 1] = v > 0.5 ? 255 : 90; d[i + 2] = v > 0.5 ? 245 : 50; d[i + 3] = Math.abs(v - 0.5) * strength; }
  c.putImageData(im, 0, 0); c.lineWidth = 0.7;
  for (let i = 0; i < 90; i++) { const x = r() * size, y = r() * size, a = r() * 6.3, l = 4 + r() * 12; c.strokeStyle = i % 2 ? 'rgba(120,80,30,.07)' : 'rgba(255,255,255,.12)'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 2, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
  return e;
}
