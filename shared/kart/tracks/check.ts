/** Checks a track for mistakes in its layout. For the tests and for tools, not for the game. */
import { EDGE_OPEN, hazardAt, newSpot, type Path, type Track } from '../track.ts';
import { GRAVITY } from '../types.ts';

/** Slowest speed at which every jump has to carry: 80% of the top speed of the slowest class. */
export const SLOW = 0.8 * 21;
const where = (p: Path, i: number) => `${p.index ? `branch ${p.index} ` : ''}u ${p.u[p.wrap(i)]!.toFixed(2)}`;

/** Bends that are too tight, slopes that are too steep, roads that touch, samples that do not find themselves. */
export function shape(t: Track): string[] {
  const say: string[] = [], s = newSpot();
  for (const p of t.paths) {
    let worst = 0, wi = 0, up = 0, ui = 0, lost = 0;
    for (let i = 0; i < p.n; i++) {
      const b = p.bend[i]!, k = Math.abs(b) * (p.half[i]! + (b > 0 ? p.vergeR[i]! : p.vergeL[i]!) + 2); if (k > worst) { worst = k; wi = i; } if (Math.abs(p.ty[i]!) > up) { up = Math.abs(p.ty[i]!); ui = i; }
      if (i > 1 && i < p.n - 2) { const o = t.probe(p.x[i]!, p.y[i]!, p.z[i]!, p.index, i - 1, s); if (o.path === p.index && Math.abs(o.d) > 0.05) lost++; }
    }
    if (worst > 1) say.push(`bend too tight for its width at ${where(p, wi)}: radius ${(1 / Math.abs(p.bend[wi]!)).toFixed(1)}`);
    if (up > 0.42) say.push(`too steep at ${where(p, ui)}`); if (lost) say.push(`path ${p.index}: ${lost} samples do not find themselves`);
    for (const q of t.paths) {
      if (q.index < p.index) continue; let hit = '';
      for (let i = 0; i < p.n && !hit; i += 3) for (let j = q === p ? i + 40 : 0; j < q.n; j += 3) {
        if (q === p && p.closed && p.n - (j - i) < 40) continue; const h = Math.abs(p.y[i]! - q.y[j]!); if (h >= 6) continue; const d = Math.hypot(p.x[i]! - q.x[j]!, p.z[i]! - q.z[j]!);
        if (d < p.half[i]! + q.half[j]! + 1.5) { if (p !== q && Math.min(j, q.n - j) * q.step < 45) continue; hit = `roads touch: ${where(p, i)} and ${where(q, j)}, height between them ${h.toFixed(1)}`; break; }
      }
      if (hit) say.push(hit);
    }
  }
  return say;
}

export interface Jump { path: number; a: number; b: number; /** Units behind the hole where a kart comes down. Negative: it falls in. */ land: number }
/** Flies over every hole in the middle of the road, without steering, engine or hop. */
export function jumps(t: Track, v = SLOW): Jump[] {
  const out: Jump[] = [];
  for (const p of t.paths) for (const g of p.def.gaps ?? []) {
    const a = p.sOf(g.from), b = p.sOf(g.to), lip = a - 0.4, y0 = p.point(lip, 0).y, up = (y0 - p.point(lip - 0.4, 0).y) / 0.4, l = Math.hypot(1, up); let s = lip, y = y0, vy = (v * up) / l;
    for (let k = 0; k < 400; k++) { s += v / l / 60; vy -= GRAVITY / 60; y += vy / 60; if (s >= b ? y <= p.point(s, 0).y : y < p.point(b, 0).y - 0.3) break; } out.push({ path: p.index, a, b, land: s - b });
  }
  return out;
}

/** The widest free lane beside the moving things, at the worst moment, for each place where something moves over the road. n: how often anything is in the way, 0..1. */
export function lanes(t: Track): { u: number; free: number; n: number; models: string[] }[] {
  const L = t.def.hazards ?? [], s = newSpot(), o = { x: 0, y: 0, z: 0, a: 0 }, KART = 0.75, places: { m: number; h: number[] }[] = [], over: [m: number, d: number, tick: number][][] = [];
  L.forEach((h, k) => {
    const list: [number, number, number][] = (over[k] = []);
    for (let q = 0; q < 240; q++) {
      const tick = (q / 240) * h.period * 60; hazardAt(h, tick, o);
      // Two pieces of road can lie on top of each other, and a round track crosses one road twice: ask everywhere.
      const p = t.road; let i = -1, best = 1e9; for (let j = 0; j < p.n; j++) { const e = (p.x[j]! - o.x) ** 2 + (p.z[j]! - o.z) ** 2; if (e < best && Math.abs(p.y[j]! - o.y) < 5) { best = e; i = j; } } if (i < 0) continue;
      t.probe(o.x, o.y, o.z, 0, i, s); const dy = o.y - s.y; if (Math.abs(s.d) > s.half + h.r || dy < -h.r || dy > 1.5 + h.r) continue; list.push([s.m, s.d, tick]);
      const f = places.find((e) => Math.abs(e.m - s.m) < 6); if (!f) places.push({ m: s.m, h: [k] }); else if (!f.h.includes(k)) f.h.push(k);
    }
  });
  return places.map((f) => {
    const i = Math.floor(f.m / t.road.step), half = t.road.half[i]!, span = Math.max(...f.h.map((k) => L[k]!.period)); let free = 99, n = 0, tries = 0;
    for (let tick = 0; tick < span * 60; tick += 3) {
      const cut: [number, number][] = []; for (const k of f.h) { const P = L[k]!.period * 60, q = Math.floor(((tick % P) / P) * 240), e = over[k]!.find((c) => Math.abs(c[2] - (q / 240) * P) < 1e-6 && Math.abs(c[0] - f.m) < 8); if (e) cut.push([e[1] - L[k]!.r, e[1] + L[k]!.r]); }
      cut.sort((a, b) => a[0] - b[0]); let at = -half, wide = 0; for (const [a, b] of cut) { wide = Math.max(wide, a - at); at = Math.max(at, b); } wide = Math.max(wide, half - at); free = Math.min(free, wide / KART / 2); tries++; if (cut.length) n++;
    }
    return { u: t.road.u[i]!, free, n: n / tries, models: f.h.map((k) => L[k]!.model) };
  });
}

/** Is a point on the surface of one of the roads? */
export function onRoad(t: Track, x: number, y: number, z: number, room = 0.5): boolean {
  return t.paths.some((p) => { for (let i = 0; i < p.n; i++) { if (Math.abs(p.y[i]! - y) > 3.5 || p.gap[i]) continue; const dx = x - p.x[i]!, dz = z - p.z[i]!; if (Math.abs(dx * p.tx[i]! + dz * p.tz[i]!) < 0.8 && Math.hypot(dx, dz) < p.half[i]! - room) return true; } return false; });
}
/** Share of the lap with an open edge on the main road. */
export const open = (t: Track) => { let n = 0; for (let i = 0; i < t.road.n; i++) if (t.road.edgeL[i] === EDGE_OPEN || t.road.edgeR[i] === EDGE_OPEN) n++; return n / t.road.n; };
