/** Whose turn it is: one throw each for the start, the highest begins, then round and round. Only a double throws again. */
import { expect, it } from 'vitest';
import { think } from '../shared/business/bot.ts';
import { Business } from '../shared/business/game.ts';
import { Rng } from '../shared/rng.ts';

it.each([2, 3, 4])('%i players: nobody is skipped, nobody comes twice without a double', (n) => {
  let turns = 0, doubles = 0, wrong = 0;
  for (let g = 0; g < 25; g++) {
    const r = new Rng(900 + g * 131), b = new Business({ players: Array.from({ length: n }, (_, i) => ({ id: i + 1, token: i })), cash: 35_000, minutes: 0 }, () => r.next()), out = new Set<number>(), start = new Map<number, number>(); let now = 0, throws = 0, last = false, more = false;
    const look = () => { for (const { e } of b.take()) {
      if (e.k === 'dice' && e.why === 'order') { if (now) wrong++; start.set(e.id, e.a + e.b); }
      if (e.k === 'first') { expect(start.size).toBe(n); expect(start.get(e.id)).toBeGreaterThan(1); now = -e.id; }
      if (e.k === 'bankrupt') out.add(e.id);
      if (e.k === 'turn') { turns++; if (now < 0) expect(e.id).toBe(-now); else { let q = now; do q = (q % n) + 1; while (out.has(q)); expect(e.id, `after ${now}`).toBe(q); } now = e.id; throws = 0; last = false; more = false; }
      if (e.k === 'dice' && e.why !== 'order') { expect(e.id).toBe(now); if (e.why === 'move') { if (throws) { expect(last, 'a second throw only after a double').toBe(true); doubles++; } throws++; expect(throws).toBeLessThan(4); last = e.a === e.b && !more; } else more = e.a === e.b; }
    } };
    look(); for (let k = 0; k < 5000 && b.state.phase !== 'over'; k++) { const id = b.state.asked; expect(b.act(id, think(b.state, id, g % 3, () => r.next()))).toBeFalsy(); look(); }
  }
  expect(wrong).toBe(0); expect(turns).toBeGreaterThan(400); expect(doubles).toBeGreaterThan(50);
});
