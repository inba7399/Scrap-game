import { expect, test } from 'vitest';
import { Bot, linesOf, steerHelp } from '../shared/kart/bot.ts';
import { ahead, steerTo } from '../shared/kart/drive.ts';
import { Track } from '../shared/kart/track.ts';
import { TRACKS, trackOf } from '../shared/kart/tracks/index.ts';
import { CLASSES, GO_TICK, HZ, KEY } from '../shared/kart/types.ts';
import { World } from '../shared/kart/world.ts';

const SKILL = [0.15, 0.9, 0.55, 0.15, 0.9, 0.55], race = (id: string, speed = 1, seed = 1, laps = 3) => new World(trackOf(id), { entries: SKILL.map((_, n) => ({ id: n + 1, paint: n, car: (n + seed) % 6 })), speed, items: true, laps, seed });
const start = (w: World) => { for (let i = 0; i < GO_TICK; i++) w.step(w.karts.map(() => ({ steer: 0, btn: 0 }))); return w; };

test.each(TRACKS.map((t) => t.id))('%s: six bots of three skills finish in believable times', (id) => {
  for (const speed of [1, 2]) {
    const w = race(id, speed, 3 + speed), bots = w.karts.map((k, n) => new Bot(SKILL[n]!, k.id * 7)), laps: number[][] = SKILL.map(() => []), n = { fall: 0, drift: 0, tier: 0, trick: 0, use: 0, wall: 0 }, end = SKILL.map(() => 0);
    for (let i = 0; i < HZ * 300 && !w.over; i++) { w.step(w.karts.map((k, j) => bots[j]!.think(w, k, j))); for (const e of w.events) { if (e.k in n) n[e.k as keyof typeof n]++; if (e.k === 'lap') laps[e.pid - 1]!.push(e.time / HZ); if (e.k === 'finish') end[e.pid - 1] = e.time / HZ; } }
    const mean = (a: number) => laps.filter((_, j) => SKILL[j] === a).flat().reduce((q, v, _, l) => q + v / l.length, 0), par = w.track.length / CLASSES[speed]!.top;
    console.log(`${id}, ${CLASSES[speed]!.name}: lap ${mean(0.15).toFixed(1)} / ${mean(0.55).toFixed(1)} / ${mean(0.9).toFixed(1)} s for skill 0.15 / 0.55 / 0.9, ${n.fall} falls, ${n.wall} walls, ${n.drift} drifts, ${n.tier} tiers, ${n.trick} tricks, ${n.use} items used`);
    expect(w.over).toBe(true); expect(n.fall).toBeLessThanOrEqual(6); expect(n.drift).toBeGreaterThan(18); expect(n.tier).toBeGreaterThan(10); expect(n.use).toBeGreaterThan(5);
    for (const l of laps.flat()) { expect(l).toBeGreaterThan(par * 0.72); expect(l).toBeLessThan(par * 1.6); } expect(Math.max(...end) - Math.min(...end)).toBeLessThan(45);
  }
});
test('the better driver is faster when luck stays out of it', () => {
  const sum = new Map<number, number>(); for (const def of TRACKS) { const w = new World(trackOf(def.id), { entries: SKILL.map((_, n) => ({ id: n + 1, paint: n, car: 2 })), speed: 1, items: false, laps: 2, seed: 1 }), bots = w.karts.map((k, n) => new Bot(SKILL[n]!, k.id)); for (let i = 0; i < HZ * 200 && !w.over; i++) w.step(w.karts.map((k, j) => bots[j]!.think(w, k, j))); w.karts.forEach((k, n) => sum.set(SKILL[n]!, (sum.get(SKILL[n]!) ?? 0) + k.done)); }
  expect(sum.get(0.15)!).toBeGreaterThan(sum.get(0.55)! * 1.02); expect(sum.get(0.55)!).toBeGreaterThan(sum.get(0.9)! * 1.02);
});
test('bots take the other ways too, not always', () => {
  let fork = 0, taken = 0; for (const def of TRACKS.filter((t) => t.branches?.length)) { const w = race(def.id, 1, 5, 2), bots = w.karts.map((k, n) => new Bot(SKILL[n]!, k.id + 40)), on = w.karts.map(() => 0); fork += 12 * def.branches!.length; for (let i = 0; i < HZ * 200 && !w.over; i++) { w.step(w.karts.map((k, j) => bots[j]!.think(w, k, j))); w.karts.forEach((k, j) => { if (k.path && !on[j]) taken++; on[j] = k.path; }); } }
  if (fork) { expect(taken).toBeGreaterThan(0); expect(taken).toBeLessThan(fork); }
});
test('the racing line stays on the road, is shorter than the middle, and is worked out quickly', () => {
  for (const def of TRACKS) {
    const t = new Track(def), t0 = performance.now(), L = linesOf(t), ms = performance.now() - t0; expect(ms).toBeLessThan(400); expect(linesOf(t)).toBe(L);
    t.paths.forEach((p, n) => { const l = L[n]!; let line = 0, mid = 0; for (let i = 0; i < p.n; i++) { expect(Math.abs(l.d[i]!)).toBeLessThan(p.half[i]! - 0.4); const j = p.wrap(i + 1), X = (q: number) => p.x[q]! + p.rx[q]! * l.d[q]!, Z = (q: number) => p.z[q]! + p.rz[q]! * l.d[q]!; line += Math.hypot(X(j) - X(i), Z(j) - Z(i)); mid += Math.hypot(p.x[j]! - p.x[i]!, p.z[j]! - p.z[i]!); } if (!n) expect(line).toBeLessThan(mid); });
  }
});
test('a bot gets back on its way from everywhere: backwards, across, off the road, at a wall', () => {
  const id = TRACKS[0]!.id;
  for (let n = 0; n < 12; n++) {
    const w = start(race(id, 1, n + 1)), t = w.track, k = w.karts[0]!, bot = new Bot(0.1 + 0.07 * n, n), s = (t.length * (n + 0.5)) / 12, p = t.road.point(s, (n % 3 - 1) * 5.5); Object.assign(k, { x: p.x, y: p.y + (n % 4) * 2, z: p.z, yaw: p.yaw + n * 1.1, i: Math.floor(s / t.road.step), vx: 0, vz: 0, back: Math.floor(s) }); t.probe(k.x, k.y, k.z, 0, k.i, w.spots[0]!);
    let way = 0, m = s; for (let i = 0; i < HZ * 20; i++) { w.step(w.karts.map((q, j) => (j ? { steer: 0, btn: 0 } : bot.think(w, q, 0)))); let e = k.m - m; e -= Math.round(e / t.length) * t.length; way += e; m = k.m; } expect(way, `start ${n}`).toBeGreaterThan(200);
  }
});
test('steering help: nothing on a good way, back onto the road before the edge', () => {
  let sum = [0, 0];
  for (const def of TRACKS) {
    const off = [0, 0]; let same = 0, all = 0;
    // Three people who look a little late and turn too little. The narrow shortcuts are meant to be risky and do not count.
    for (const lag of [8, 14, 18]) for (const help of [0, 1]) {
      const w = new World(trackOf(def.id), { entries: [{ id: 1, paint: 0, car: 2 }], speed: 1, items: false, laps: 1, seed: 1 }), k = w.karts[0]!, late: number[] = [], o = { x: 0, y: 0, z: 0, yaw: 0, nx: 0, ny: 1, nz: 0 };
      for (let i = 0; i < HZ * 80 && !k.done; i++) { const s = w.spots[0]!, p = ahead(w.track, s.path, s.s, 6 + k.speed * 0.3, 0, o); late.push(steerTo(k, p.x, p.z, 25)); let st = (late.length > lag ? late.shift()! : 0) * 0.62; if (help) { const q = steerHelp(w, k, 0, st); all++; if (q === st) same++; expect(Math.abs(q)).toBeLessThanOrEqual(1); st = q; } w.step([{ steer: Math.round(st * 127), btn: KEY.GAS }]); if (!k.path && !k.rescue && (w.events.some((e) => e.k === 'wall' || e.k === 'fall') || (w.spots[0]!.on && Math.abs(w.spots[0]!.d) > w.spots[0]!.half) /* beyond the edge; over the gap of a jump is no mistake */)) off[help]!++; }
    }
    console.log(`${def.id}: ${off[0]} contacts without help, ${off[1]} with it, untouched ${((same / all) * 100).toFixed(0)}% of the time`);
    expect(off[1]!, def.id).toBeLessThanOrEqual(off[0]! + 5); expect(same / all).toBeGreaterThan(0.6); sum = [sum[0]! + off[0]!, sum[1]! + off[1]!];
  }
  expect(sum[1]!).toBeLessThan(sum[0]! * 0.7);
}, 90_000);
