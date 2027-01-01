/** Stand-ins: a room as plain boxes, straight from the numbers the tracks are planned with. Good enough to drive in until the real furniture is there. */
import { FLOOR, ROOMS, solids, type Room } from '../../../../shared/kart/tracks/rooms.ts';
import type { Builder, Color } from '../view/api.ts';
import type { Kind } from '../view/kinds.ts';

/** A hole in a wall: middle along the wall, width, bottom, top. */
export interface Hole { at: number; w: number; y0: number; y1: number }
export interface Shell { floor: [Kind, Color]; wall: Color; ceiling: Color; skirt?: Color; holes?: Partial<Record<'-x' | '+x' | '-z' | '+z', Hole[]>> }
/** Floor, four walls with their holes, ceiling. The walls throw no shadow, so the main light can come from anywhere. */
export function shell(b: Builder, id: Room['id'], s: Shell) {
  const R = ROOMS[id], W = R.w / 2, D = R.d / 2, H = R.ceiling - FLOOR, T = 3; b.ground(s.floor[0], s.floor[1], { x: 0, y: FLOOR, z: 0 }, R.w, R.d); b.box('wall', s.ceiling, { x: 0, y: R.ceiling, z: 0, shadow: false }, R.w, T, R.d);
  for (const side of ['-x', '+x', '-z', '+z'] as const) {
    const along = side[1] === 'z', L = along ? W : D, sg = side[0] === '-' ? -1 : 1, put = (a0: number, a1: number, y0: number, y1: number, kind: Kind = 'wall', color: Color = s.wall, t = T) => { if (a1 - a0 < 0.01 || y1 - y0 < 0.01) return; const m = (a0 + a1) / 2, off = sg * ((along ? D : W) + T / 2 - (t - T) / 2); b.box(kind, color, along ? { x: m, y: y0, z: off, shadow: false } : { x: off, y: y0, z: m, shadow: false }, along ? a1 - a0 : t, y1 - y0, along ? t : a1 - a0); };
    let a = -L; for (const h of [...(s.holes?.[side] ?? [])].sort((p, q) => p.at - q.at)) { const x0 = h.at - h.w / 2, x1 = h.at + h.w / 2; put(a, x0, FLOOR, R.ceiling); put(x0, x1, FLOOR, h.y0); put(x0, x1, h.y1, R.ceiling); a = x1; } put(a, L, FLOOR, R.ceiling); void H;
    if (s.skirt && !s.holes?.[side]?.some((h) => h.y0 <= FLOOR)) put(-L, L, FLOOR, FLOOR + 4, 'gloss', s.skirt, T + 1.4);
  }
}
/** The furniture as boxes. skins: what each piece is made of. */
export function blocks(b: Builder, id: Room['id'], skins: Record<string, [Kind, Color]>) {
  for (const q of solids(id, b.track.def.id)) { const [kind, color] = skins[q.thing.id] ?? skins[q.thing.id.replace(/\d+$/, '')] ?? (['card', '#b98d5e'] as [Kind, Color]), at = { x: q.x, y: q.y0, z: q.z, yaw: q.turn }; if (q.round) b.cylinder(kind, color, at, q.w / 2, q.y1 - q.y0, 28); else b.box(kind, color, at, q.w, q.y1 - q.y0, q.d); }
}
