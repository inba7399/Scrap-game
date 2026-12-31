import { isBomb, PARTS, type Box, type PartId } from './catalog.ts';
import type { LevelDef } from './levels.ts';

/** A part standing in the course. gx, gy: lower left cell of its turned footprint. */
export interface Placed { id: number; type: PartId; gx: number; gy: number; o: number; owner: number; link?: number }
export interface Rect { x0: number; y0: number; x1: number; y1: number }

export function footprint(type: PartId, o: number): { w: number; h: number } {
  const d = PARTS[type], r = d.orients[o % d.orients.length]![0];
  return r & 1 ? { w: d.h, h: d.w } : { w: d.w, h: d.h };
}
export function center(p: Pick<Placed, 'type' | 'gx' | 'gy' | 'o'>) {
  const f = footprint(p.type, p.o);
  return { x: p.gx + f.w / 2, y: p.gy + f.h / 2 };
}
const COS = [1, 0, -1, 0], SIN = [0, 1, 0, -1];
/** Turn a direction from the part's own space into the world. */
export function turn(type: PartId, o: number, x: number, y: number): [number, number] {
  const d = PARTS[type], [r, f] = d.orients[o % d.orients.length]!;
  const mx = f ? -x : x;
  return [mx * COS[r]! - y * SIN[r]!, mx * SIN[r]! + y * COS[r]!];
}
export function worldBox(p: Pick<Placed, 'type' | 'gx' | 'gy' | 'o'>, b: Box): Rect {
  const c = center(p), [x, y] = turn(p.type, p.o, b.x, b.y);
  const r = PARTS[p.type].orients[p.o % PARTS[p.type].orients.length]![0] & 1;
  const w = r ? b.h : b.w, h = r ? b.w : b.h;
  return { x0: c.x + x - w / 2, y0: c.y + y - h / 2, x1: c.x + x + w / 2, y1: c.y + y + h / 2 };
}
export function cellsOf(p: Pick<Placed, 'type' | 'gx' | 'gy' | 'o'>): Rect {
  const f = footprint(p.type, p.o);
  return { x0: p.gx, y0: p.gy, x1: p.gx + f.w, y1: p.gy + f.h };
}
export const hits = (a: Rect, b: Rect) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
const zone = (z: { x: number; y: number; w: number; h: number }): Rect => ({ x0: z.x, y0: z.y, x1: z.x + z.w, y1: z.y + z.h });

/** Can this part stand here? */
export function canPlace(level: LevelDef, placed: readonly Placed[], p: Pick<Placed, 'type' | 'gx' | 'gy' | 'o'>): boolean {
  const c = cellsOf(p);
  if (c.x0 < 0 || c.y0 < 0 || c.x1 > level.w || c.y1 > level.h) return false;
  if (isBomb(p.type)) return true;
  if (hits(c, zone(level.start)) || hits(c, zone(level.goal))) return false;
  for (const s of level.solids) if (hits(c, zone(s))) return false;
  for (const f of level.fixed) if (hits(c, cellsOf(f))) return false;
  for (const q of placed) if (hits(c, cellsOf(q))) return false;
  return true;
}
/** What a bomb takes away: every part it touches, and the other half of a pair of dishes. */
export function blasted(placed: readonly Placed[], p: Pick<Placed, 'type' | 'gx' | 'gy' | 'o'>): Placed[] {
  const c = cellsOf(p), hit = placed.filter((q) => hits(c, cellsOf(q))), ids = new Set(hit.map((q) => q.id));
  return placed.filter((q) => ids.has(q.id) || (q.link !== undefined && ids.has(q.link)));
}
