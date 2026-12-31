/** The little paper map: the road as a strip of cardboard, drawn once, and the heads of the racers on top of it. */
import { Track } from '../../../../shared/kart/track.ts';

export interface Fit { k: number; ox: number; oz: number; size: number }
/** Scale so that the whole track fits into a square of `size` pixels. x to the left, z up: as seen from above when driving off upwards. */
export function fitOf(t: Track, size: number, rim: number): Fit {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const p of t.paths) for (let i = 0; i < p.n; i += 4) { x0 = Math.min(x0, p.x[i]!); x1 = Math.max(x1, p.x[i]!); z0 = Math.min(z0, p.z[i]!); z1 = Math.max(z1, p.z[i]!); }
  const k = (size - 2 * rim) / Math.max(x1 - x0, z1 - z0, 1); return { k, ox: size / 2 + ((x0 + x1) / 2) * k, oz: size / 2 + ((z0 + z1) / 2) * k, size };
}
export const px = (f: Fit, x: number) => f.ox - x * f.k; export const py = (f: Fit, z: number) => f.oz - z * f.k;
export function drawRoad(c: CanvasRenderingContext2D, t: Track, f: Fit, w: number) {
  const line = (p: (typeof t.paths)[number]) => { c.beginPath(); for (let i = 0; i < p.n; i += 3) { const x = px(f, p.x[i]!), y = py(f, p.z[i]!); if (i) c.lineTo(x, y); else c.moveTo(x, y); } if (p.closed) c.closePath(); };
  c.lineJoin = c.lineCap = 'round'; c.save(); c.translate(0, w * 0.16); for (const p of t.paths) { line(p); c.lineWidth = w * 1.12; c.strokeStyle = 'rgba(25,12,4,.55)'; c.stroke(); } c.restore();
  for (const [col, k] of [['#e6cda2', 1.1], ['#7d5630', 0.98], ['#c29a6b', 0.86]] as const) for (const p of t.paths.slice().reverse()) { line(p); c.lineWidth = w * k * (p.closed ? 1 : 0.72); c.strokeStyle = col; c.stroke(); }
  c.setLineDash([w * 0.3, w * 0.4]); c.lineWidth = w * 0.09; c.strokeStyle = 'rgba(243,232,208,.75)'; line(t.road); c.stroke(); c.setLineDash([]);
  // Start line and the way to go.
  const r = t.road, x = px(f, r.x[0]!), y = py(f, r.z[0]!), a = Math.atan2(-r.tz[0]!, -r.tx[0]!); c.save(); c.translate(x, y); c.rotate(a); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? '#2b1b10' : '#f3e8d0'; c.fillRect((j - 1) * w * 0.2, (i - 2) * w * 0.215, w * 0.2, w * 0.215); } c.restore();
  const m = Math.floor(r.n * 0.06); c.save(); c.translate(px(f, r.x[m]!), py(f, r.z[m]!)); c.rotate(Math.atan2(-r.tz[m]!, -r.tx[m]!)); c.strokeStyle = '#a93a31'; c.lineWidth = w * 0.2; c.beginPath(); c.moveTo(-w * 0.16, -w * 0.26); c.lineTo(w * 0.14, 0); c.lineTo(-w * 0.16, w * 0.26); c.stroke(); c.restore();
}
const urls = new Map<string, string>();
/** Outline of a track as a picture, for the cards of the vote while there is no photo. */
export function outlineUrl(t: Track, size = 200): string {
  const id = t.def.id, old = urls.get(id); if (old) return old;
  const e = document.createElement('canvas'); e.width = e.height = size; const c = e.getContext('2d')!; drawRoad(c, t, fitOf(t, size, 18), 14); const u = e.toDataURL(); urls.set(id, u); return u;
}
