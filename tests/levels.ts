import { describe, expect, it } from 'vitest';
import { Planner, botPlace, goalField } from '../shared/bot.ts';
import { canPlace, type Placed } from '../shared/geom.ts';
import { LEVELS } from '../shared/levels.ts';
import { Rng } from '../shared/rng.ts';
import { World } from '../shared/sim.ts';

/** Each course must become possible after a sensible number of platforms. */
export const suite = (from: number, to: number) => describe.each(LEVELS.slice(from, to).map((l) => [l.id, l] as const))('%s', (_, level) => {
  it('has a free start and goal', () => { for (const z of [level.start, level.goal]) { for (const s of level.solids) expect(s.x < z.x + z.w && s.x + s.w > z.x && s.y < z.y + z.h && s.y + s.h > z.y).toBe(false); expect(level.solids.some((s) => s.y + s.h === z.y && s.x <= z.x + 1 && s.x + s.w >= z.x + z.w - 1)).toBe(true); } });
  it('can be beaten with a few platforms', () => {
    const need: number[] = [];
    for (let seed = 1; seed <= 2; seed++) {
      const rng = new Rng(seed), placed: Placed[] = []; let ok = false;
      for (let n = 0; n <= 12 && !ok; n += n ? 2 : 3) {
        while (placed.length < n) { const type = rng.pick(['plank', 'ibeam', 'spring', 'plank'] as const), p = botPlace(level, placed, type, rng); if (!p) break; expect(canPlace(level, placed, { type, ...p })).toBe(true); placed.push({ id: placed.length + 1, type, owner: 1, ...p }); }
        const w = new World(level, placed), plan = new Planner(w, goalField(level, placed), w.spawn(1, 1, 0, 1), 9000); plan.think(2500); ok = plan.solved; if (ok) need.push(n);
      }
    }
    console.log(level.id, 'platforms needed:', need.join(', ') || 'more than 12'); expect(need.length).toBeGreaterThan(0);
  });
});
