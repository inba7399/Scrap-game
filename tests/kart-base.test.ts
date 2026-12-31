import { expect, test } from 'vitest';
import { Bot } from '../shared/kart/bot.ts';
import { newSpot } from '../shared/kart/track.ts';
import { TRACKS, trackOf } from '../shared/kart/tracks/index.ts';
import { KF, TF, World } from '../shared/kart/world.ts';

const race = (id: string, seed = 1) => new World(trackOf(id), { entries: [1, 2, 3, 4, 5, 6].map((n) => ({ id: n, racer: n - 1, kart: n - 1 })), speed: 1, items: true, laps: 3, seed });

for (const def of TRACKS) test(`${def.id}: right is right, and the surface is found again`, () => {
  const t = trackOf(def.id), s = newSpot();
  for (const p of t.paths) for (let i = 5; i < p.n - 5; i += 7) {
    // Right of the driving direction: (-cos yaw, 0, sin yaw).
    const yaw = Math.atan2(p.tx[i]!, p.tz[i]!); expect(p.rx[i]! * -Math.cos(yaw) + p.rz[i]! * Math.sin(yaw)).toBeGreaterThan(0.9); expect(p.uy[i]!).toBeGreaterThan(0.5);
    const d = p.half[i]! * 0.4, q = p.point(i * p.step, d); t.probe(q.x, q.y, q.z, p.index, i, s);
    if (s.path === p.index) { expect(Math.abs(s.d - d)).toBeLessThan(0.35); expect(Math.abs(s.y - q.y)).toBeLessThan(0.3); }
  }
});
test('six bots finish, and a snapshot carries on exactly like the race itself', () => {
  const w = race('meadow'), bots = w.karts.map((k) => new Bot(0.8, k.id)), go = (x: World) => x.karts.map((k, n) => bots[n]!.think(x, k, n));
  for (let i = 0; i < 1500; i++) w.step(go(w));
  const copy = race('meadow'); copy.load(w.save()); const inputs = go(w);
  for (let i = 0; i < 20; i++) { w.step(inputs); copy.step(inputs); }
  w.karts.forEach((k, n) => { expect(Math.hypot(k.x - copy.karts[n]!.x, k.z - copy.karts[n]!.z)).toBeLessThan(0.01); expect(copy.karts[n]!.lap).toBe(k.lap); });
  for (let i = 0; i < 60 * 240 && !w.over; i++) w.step(go(w));
  expect(w.over).toBe(true); expect([...w.karts].map((k) => k.place).sort()).toEqual([1, 2, 3, 4, 5, 6]);
});
test('every number that travels with 32 bits is rounded in the race too', () => {
  const w = race('meadow'), bots = w.karts.map((k) => new Bot(0.8, k.id)); w.things.push({ id: 1, kind: 4, owner: 1, x: 0.1, y: 0.1, z: 0.1, vx: 0.1, vy: 0.1, vz: 0.1, yaw: 0.1, path: 0, i: 5, target: 0, t: 0, n: 0 });
  for (let i = 0; i < 400; i++) { w.step(w.karts.map((k, n) => bots[n]!.think(w, k, n))); for (const k of w.karts) for (const f of KF) expect(k[f], f).toBe(Math.fround(k[f])); for (const q of w.things) for (const f of TF) expect(q[f], f).toBe(Math.fround(q[f])); }
});
