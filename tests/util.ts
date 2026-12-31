import type { PartId } from '../shared/catalog.ts';
import type { Placed } from '../shared/geom.ts';
import type { LevelDef } from '../shared/levels.ts';
import { World, type Runner, type SimEvent } from '../shared/sim.ts';

/** A flat test course: floor from x=0 to 20 at height 5, a gap, then floor again from 26. */
export const flat = (over: Partial<LevelDef> = {}): LevelDef => ({
  id: 't', name: 't', blurb: '', w: 40, h: 24, killY: -3, liquid: 'sludge', start: { x: 0, y: 5, w: 3, h: 3 }, goal: { x: 36, y: 5, w: 4, h: 4 },
  solids: [{ x: 0, y: 4, w: 20, h: 1, skin: 'deck' }, { x: 26, y: 4, w: 14, h: 1, skin: 'deck' }], fixed: [], ...over,
});
let n = 1;
export const part = (type: PartId, gx: number, gy: number, o = 0, owner = 9): Placed => ({ id: n++, type, gx, gy, o, owner });
export function run(w: World, r: Runner, ticks: number, input: (r: Runner, i: number) => [number, number, number] = () => [0, 0, 0]) {
  const ev: SimEvent[] = [], trail: { x: number; y: number }[] = [];
  for (let i = 0; i < ticks; i++) { const [mx, my, b] = input(r, i); w.step(r, mx, my, b, ev); trail.push({ x: r.x, y: r.y }); }
  return { ev, trail, died: ev.find((e) => e.k === 'die') as Extract<SimEvent, { k: 'die' }> | undefined };
}
export const at = (w: World, x: number, y = 5.6, ch = 1) => { const r = w.spawn(1, ch, 0, 1); r.x = x; r.y = y; return r; };
