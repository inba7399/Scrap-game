/** The materials of the screens: torn cardboard, paper, leather, felt, wood and amber glass. Painted once at the start on small canvases
 *  and used by CSS as nine-slice frames (--k-<name>), so nothing here costs anything while the game runs. */
/** Outer size, corner and middle in CSS pixels; the canvas has twice as many. The middle repeats, so all texture has its length. */
const S = 200, A = 28, N = S - 2 * A, X = 2, M = 9;
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
type C2 = CanvasRenderingContext2D;
const make = (w: number, h: number, draw: (c: C2) => void) => { const e = document.createElement('canvas'); e.width = w * X; e.height = h * X; const c = e.getContext('2d')!; c.scale(X, X); draw(c); return e; };
/** Grain and fibres, light and dark, seamless. */
function grain(fibres: number, long: number, speck: number, bold: number) {
  return make(N, N, (c) => {
    for (let i = 0; i < speck; i++) { c.fillStyle = rnd() < 0.5 ? `rgba(40,20,5,${0.05 + rnd() * 0.12})` : `rgba(255,240,210,${0.05 + rnd() * 0.14})`; const r = 0.4 + rnd() * 0.7; c.fillRect(rnd() * N, rnd() * N, r, r); }
    c.lineCap = 'round';
    for (let i = 0; i < fibres; i++) {
      const x = rnd() * N, y = rnd() * N, a = rnd() * Math.PI * 2, l = long * (0.4 + rnd()), dx = Math.cos(a) * l, dy = Math.sin(a) * l, b = (rnd() - 0.5) * l; c.lineWidth = 0.4 + rnd() * 0.7; c.strokeStyle = rnd() < 0.55 ? `rgba(50,26,8,${bold * (0.4 + rnd())})` : `rgba(255,238,205,${bold * (0.5 + rnd())})`;
      for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { if (x + ox < -20 || x + ox > N + 20 || y + oy < -20 || y + oy > N + 20) continue; c.beginPath(); c.moveTo(x + ox, y + oy); c.quadraticCurveTo(x + ox + dx / 2 - b, y + oy + dy / 2 + b, x + ox + dx, y + oy + dy); c.stroke(); }
    }
  });
}
/** Outline with uneven edges. The offset is zero where the slices meet, so repeated pieces fit together. */
function outline(m: number, rough: number, round: number): Path2D {
  const p = new Path2D(), a = m, b = S - m, step = rough > 1.5 ? 4 : 7, pts: [number, number][] = [];
  const off = (t: number) => (Math.abs(t - A) < 0.1 || Math.abs(t - (S - A)) < 0.1 ? 0 : (rnd() - 0.5) * 2 * rough), side = (f: (t: number, o: number) => [number, number]) => { const ts: number[] = []; for (let t = a + round; t < b - round; t += step * (0.6 + rnd() * 0.8)) ts.push(t); ts.push(A, S - A); for (const t of ts.sort((q, w) => q - w)) pts.push(f(t, off(t))); };
  side((t, o) => [t, a + o]); side((t, o) => [b + o, t]); side((t, o) => [S - t, b + o]); side((t, o) => [a + o, S - t]);
  pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p;
}
const soft = (m: number, r: number, dy = 0) => { const p = new Path2D(); p.roundRect(m, m + dy, S - 2 * m, S - 2 * m, r); return p; };
const shade = (c: C2, p: Path2D, color: string, blur: number, dy: number, k: number) => { c.save(); c.shadowColor = `rgba(18,8,2,${k})`; c.shadowBlur = blur * X; c.shadowOffsetY = dy * X; c.fillStyle = color; c.fill(p); c.restore(); };
const texture = (c: C2, p: Path2D, tile: HTMLCanvasElement, alpha = 1) => { c.save(); c.clip(p); c.globalAlpha = alpha; const q = c.createPattern(tile, 'repeat')!; q.setTransform(new DOMMatrix([1 / X, 0, 0, 1 / X, A, A])); c.fillStyle = q; c.fillRect(0, 0, S, S); c.restore(); };
/** Lighter upper edge, darker lower edge: thick material under a lamp from above. */
const lit = (c: C2, p: Path2D, hi: number, lo: number, w = 5) => { c.save(); c.clip(p); c.lineWidth = w; c.filter = 'blur(1.2px)'; c.translate(0, w * 0.35); c.strokeStyle = `rgba(255,244,220,${hi})`; c.stroke(p); c.translate(0, -w * 0.7); c.strokeStyle = `rgba(30,12,0,${lo})`; c.stroke(p); c.restore(); };
function stitches(c: C2, m: number, thread: string, blanket = false) {
  const one = (x: number, y: number, dx: number, dy: number) => { for (const [o, col, w] of [[0.9, 'rgba(20,8,0,.55)', 2.6], [0, thread, 1.9]] as const) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x, y + o); c.lineTo(x + dx, y + dy + o); c.stroke(); } };
  c.lineCap = 'round';
  for (let t = A - 12; t < S - A + 4; t += 12) for (const far of [false, true]) { const k = far ? S - m : m; if (blanket) { const d = far ? 7 : -7; one(t + 3, k, 0, d); one(k, t + 3, d, 0); } else { const j = (rnd() - 0.5) * 0.9; one(t, k + j, 7, 0); one(k + j, t, 0, 7); } }
}
const bands = make(N, N, (c) => { for (let x = 0; x < N; x += 8) { const g = c.createLinearGradient(x, 0, x + 8, 0); g.addColorStop(0, 'rgba(60,30,8,.13)'); g.addColorStop(0.5, 'rgba(255,240,212,.13)'); g.addColorStop(1, 'rgba(60,30,8,.13)'); c.fillStyle = g; c.fillRect(x, 0, 8, N); } });
const planks = make(N, N, (c) => { for (let i = 0; i < 70; i++) { const y = rnd() * N, k = rnd() * 3; c.strokeStyle = rnd() < 0.6 ? `rgba(45,20,5,${0.06 + rnd() * 0.16})` : `rgba(255,225,180,${0.05 + rnd() * 0.1})`; c.lineWidth = 0.5 + rnd() * 1.3; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(N * 0.3, y + k, N * 0.7, y - k, N, y); c.stroke(); } });

function card(c: C2, t: { fine: HTMLCanvasElement }, fill: string, core: string, edge: string, rough: number, wave = 0.6) {
  const o = outline(M + 1, rough, 3), i = outline(M + 4.4, rough * 0.8, 3); shade(c, o, core, 6, 3.5, 0.55);
  // The torn rim shows the paper inside and, below, the dark cut of the corrugation.
  c.save(); c.clip(o); c.fillStyle = edge; c.fillRect(0, S - M - 4.6, S, 6); c.fillStyle = 'rgba(30,12,0,.4)'; for (let x = 0; x < S; x += 4) c.fillRect(x, S - M - 3.6, 2, 2.2); c.restore();
  c.save(); c.translate(0, -1.2); c.fillStyle = fill; c.fill(i); if (wave) texture(c, i, bands, wave); texture(c, i, t.fine); lit(c, i, 0.34, 0.2, 3); c.restore();
}
function felt(c: C2, t: { wool: HTMLCanvasElement }, fill: string, dark: string, thread: string) {
  const lip = soft(M + 1, 9, 2.5), p = soft(M + 1, 9, -1); shade(c, lip, dark, 5, 3, 0.55); c.fillStyle = dark; c.fill(lip); c.fillStyle = fill; c.fill(p); texture(c, p, t.wool); lit(c, p, 0.22, 0.24, 5); stitches(c, M + 8, thread);
}
const PAINT: Record<string, (c: C2, t: { fine: HTMLCanvasElement; wool: HTMLCanvasElement }) => void> = {
  card: (c, t) => card(c, t, '#c79f70', '#e6cda2', '#8d6238', 2.6),
  /** Buttons: a clean cut piece, thick. */ tag: (c, t) => { const lip = soft(M + 1, 6, 3.4), p = soft(M + 1, 6, -1.4); shade(c, lip, '#8a5f36', 4, 2.5, 0.5); c.fillStyle = '#8a5f36'; c.fill(lip); c.fillStyle = 'rgba(40,18,4,.45)'; for (let x = 14; x < S - 14; x += 4) c.fillRect(x, S - M - 0.6, 2, 2.4); c.fillStyle = '#d6b080'; c.fill(p); texture(c, p, bands, 0.8); texture(c, p, t.fine); lit(c, p, 0.5, 0.16, 3); },
  paper: (c, t) => { const p = outline(M + 1, 0.9, 2); shade(c, p, '#f1e4c8', 5, 2.5, 0.5); texture(c, p, t.fine, 0.55); lit(c, p, 0.5, 0.18, 4); },
  leather: (c, t) => { const p = soft(M + 1, 9); shade(c, p, '#4a2c1b', 6, 3, 0.6); c.fillStyle = '#4a2c1b'; c.fill(p); texture(c, p, t.fine, 0.55); lit(c, p, 0.26, 0.5, 6); stitches(c, M + 8, '#d9b27a'); },
  wood: (c, t) => { const p = outline(M + 1, 0.7, 5); shade(c, p, '#a2703f', 6, 3, 0.55); c.fillStyle = '#a2703f'; c.fill(p); texture(c, p, planks); texture(c, p, t.fine, 0.4); lit(c, p, 0.42, 0.42, 5); },
  amber: (c) => { const lip = soft(M + 1, 8, 3.4), p = soft(M + 1, 8, -1.4), q = soft(M + 5, 5, -1.4); shade(c, lip, '#a4530a', 5, 2.5, 0.55); c.fillStyle = '#a4530a'; c.fill(lip); c.fillStyle = '#ffae2e'; c.fill(p); c.save(); c.clip(p); c.lineWidth = 9; c.filter = 'blur(3px)'; c.strokeStyle = '#ee8410'; c.stroke(p); c.restore(); c.lineWidth = 1.4; c.strokeStyle = 'rgba(255,240,190,.75)'; c.stroke(q); c.lineWidth = 2.2; c.lineCap = 'round'; c.strokeStyle = 'rgba(255,252,232,.95)'; c.beginPath(); c.moveTo(M + 7, M + 16); c.lineTo(M + 7, M + 9); c.quadraticCurveTo(M + 7, M + 4.5, M + 12, M + 4.5); c.lineTo(A - 3, M + 4.5); c.stroke(); },
  red: (c, t) => felt(c, t, '#a93a31', '#6f1f1a', '#f0cfa0'), green: (c, t) => felt(c, t, '#5d7f3a', '#3a5522', '#e9dca6'), teal: (c, t) => felt(c, t, '#2f8f89', '#1a5b58', '#f0dfb4'), night: (c, t) => felt(c, t, '#3a3d63', '#23253f', '#c9b98f'),
};
/** Paints all of them. Takes a few milliseconds per material, one at a time so that a phone stays quick. */
export async function installSkins(root: HTMLElement) {
  if (root.dataset.skins) return; root.dataset.skins = 'wait';
  const t = { fine: grain(150, 7, 900, 0.1), wool: grain(620, 9, 500, 0.13) };
  await Promise.all(Object.entries(PAINT).map(([k, draw]) => new Promise<void>((ok) => make(S, S, (c) => draw(c, t)).toBlob((b) => { if (b) root.style.setProperty(`--k-${k}`, `url("${URL.createObjectURL(b)}")`); ok(); }))));
  root.dataset.skins = 'ready';
}
