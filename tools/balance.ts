/** How hard is a course? npx tsx tools/balance.ts <level> : solves it for each character with 0, 3 and 6 random platforms. */
import { Planner, botPlace, goalField } from '../shared/bot.ts';
import { CHARACTERS } from '../shared/characters.ts';
import type { Placed } from '../shared/geom.ts';
import { levelById } from '../shared/levels.ts';
import { Rng } from '../shared/rng.ts';
import { World } from '../shared/sim.ts';
const level = levelById(process.argv[2]!), row: string[] = [];
for (const [name, ch, gadgets] of [['none', 0, false], ...CHARACTERS.map((c, i) => [c.id, i, true] as const)] as const) {
  const r: string[] = [];
  for (const n of [0, 3, 6]) {
    let ok = 0; const tries = n ? 2 : 1;
    for (let seed = 1; seed <= tries; seed++) {
      const rng = new Rng(seed * 31), placed: Placed[] = [];
      while (placed.length < n) { const type = rng.pick(['plank', 'ibeam', 'spring', 'plank'] as const), p = botPlace(level, placed, type, rng); if (!p) break; placed.push({ id: placed.length + 1, type, owner: 1, ...p }); }
      const w = new World(level, placed, gadgets), p = new Planner(w, goalField(level, placed), w.spawn(1, ch, 0, 1), 16000); p.think(900); if (p.solved) ok++;
    }
    r.push(`${ok}/${tries}`);
  }
  row.push(`${name} ${r.join(' ')}`);
}
console.log(level.id.padEnd(10), row.join(' | '));
