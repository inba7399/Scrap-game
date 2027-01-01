/** The little map: the track as a piece of orange plastic seen from above, drawn once. The dots of the cars go on top of it.
 *  Only the main road is on it: that there are other ways is a secret one has to find. */
import { Track } from '../../../../shared/kart/track.ts';

export interface Fit { k: number; ox: number; oz: number; w: number; h: number }
/** Scale so that the whole track, its other ways too, fits into w x h pixels. x to the left, z up: as seen from above when driving off upwards. */
export function fitOf(t: Track, w: number, h: number, rim: number): Fit {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const p of t.paths) for (let i = 0; i < p.n; i += 4) { x0 = Math.min(x0, p.x[i]!); x1 = Math.max(x1, p.x[i]!); z0 = Math.min(z0, p.z[i]!); z1 = Math.max(z1, p.z[i]!); }
  const k = Math.min((w - 2 * rim) / Math.max(1, x1 - x0), (h - 2 * rim) / Math.max(1, z1 - z0)); return { k, ox: w / 2 + ((x0 + x1) / 2) * k, oz: h / 2 + ((z0 + z1) / 2) * k, w, h };
}
export const px = (f: Fit, x: number) => f.ox - x * f.k; export const py = (f: Fit, z: number) => f.oz - z * f.k;
/** w: width of the road in pixels. Low pieces first, so that bridges lie on top of what they cross. */
export function drawRoad(c: CanvasRenderingContext2D, t: Track, f: Fit, w: number) {
  const r = t.road, n = r.n, step = Math.max(1, Math.round((w * 0.5) / (f.k * r.step))), L = step * 5, parts: { i: number; y: number }[] = []; for (let i = 0; i < n; i += L) parts.push({ i, y: r.y[i]! }); parts.sort((a, b) => a.y - b.y);
  const line = (i: number, to: number) => { c.beginPath(); for (let k = i; ; k = Math.min(to, k + step)) { const q = ((k % n) + n) % n; if (k === i) c.moveTo(px(f, r.x[q]!), py(f, r.z[q]!)); else c.lineTo(px(f, r.x[q]!), py(f, r.z[q]!)); if (k >= to) break; } };
  c.lineJoin = 'round';
  for (const { i } of parts) { const to = Math.min(n, i + L); c.lineCap = 'butt'; line(i, to); c.lineWidth = w * 1.5; c.strokeStyle = 'rgba(6,10,28,.9)'; c.stroke(); c.lineCap = 'round'; for (const [col, k] of [['#b8430a', 1.06], ['#ff8a3a', 0.9], ['#f26a1b', 0.6]] as const) { line(i - step, to + step); c.lineWidth = w * k; c.strokeStyle = col; c.stroke(); } }
  // Start line, and the way to go.
  c.save(); c.translate(px(f, r.x[0]!), py(f, r.z[0]!)); c.rotate(Math.atan2(-r.tz[0]!, -r.tx[0]!)); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? '#0a1026' : '#fff'; c.fillRect((j - 1) * w * 0.3, (i - 2) * w * 0.32, w * 0.3, w * 0.32); } c.restore();
  const m = Math.floor(n * 0.05); c.save(); c.translate(px(f, r.x[m]!), py(f, r.z[m]!)); c.rotate(Math.atan2(-r.tz[m]!, -r.tx[m]!)); c.strokeStyle = '#fff'; c.lineWidth = w * 0.22; c.lineCap = 'butt'; c.lineJoin = 'miter'; for (const x of [-0.3, 0.2]) { c.beginPath(); c.moveTo(w * (x - 0.16), -w * 0.34); c.lineTo(w * (x + 0.16), 0); c.lineTo(w * (x - 0.16), w * 0.34); c.stroke(); } c.restore();
}
const urls = new Map<string, string>();
/** Outline of a track as a picture, for the cards. */
export function outlineUrl(t: Track, w = 320, h = 200): string {
  const id = `${t.def.id} ${w} ${h}`, old = urls.get(id); if (old) return old;
  const e = document.createElement('canvas'); e.width = w; e.height = h; drawRoad(e.getContext('2d')!, t, fitOf(t, w, h, 18), 11); const u = e.toDataURL(); urls.set(id, u); return u;
}
