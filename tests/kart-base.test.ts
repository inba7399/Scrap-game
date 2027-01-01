import { expect, test } from 'vitest';
import { newFrame, newSpot, onto, foot } from '../shared/kart/track.ts';
import { KF, TF } from '../shared/kart/world.ts';
import { dice, LOOP, looping, oval, pilot, race, ROADS, set, ways } from './kart-help.ts';

test.each(ROADS)('%s: right is right, and every place finds itself again', (_, t) => {
  const s = newSpot(), f = newFrame();
  for (const p of t.paths) for (let i = 5; i < p.n - 5; i += 3) {
    // Right of the driving direction: (-cos yaw, 0, sin yaw).
    const yaw = p.loop[i] ? p.loops[p.loop[i]! - 1]!.yaw : Math.atan2(p.tx[i]!, p.tz[i]!); expect(p.rx[i]! * -Math.cos(yaw) + p.rz[i]! * Math.sin(yaw)).toBeGreaterThan(0.7); if (!p.loop[i]) expect(p.uy[i]!).toBeGreaterThan(0.5);
    for (const [a, b] of [[p.tx, p.rx], [p.tx, p.ux], [p.rx, p.ux]] as const) { const q = a === p.tx ? [p.ty, p.tz] : [p.ry, p.rz], r = b === p.rx ? [p.ry, p.rz] : [p.uy, p.uz]; expect(Math.abs(a[i]! * b[i]! + q[0]![i]! * r[0]![i]! + q[1]![i]! * r[1]![i]!)).toBeLessThan(0.1); }
    for (const d of [p.half[i]! * 0.4, -p.half[i]! * 0.8]) {
      p.frame((i + 0.3) * p.step, d, 0.1, f); t.probe(f.x, f.y, f.z, p.index, i - 3, s); if (s.path !== p.index) continue; // a branch that still lies on the main road
      expect(Math.abs(s.d - d)).toBeLessThan(0.35); expect(Math.abs(s.s - (i + 0.3) * p.step)).toBeLessThan(0.45); if (p.round(s.s - 1) === p.round(s.s + 1)) expect(s.loop).toBe(p.round(s.s));
      onto(p, f.x, f.z, i + 4, f.y); expect(Math.abs(foot.s - (i + 0.3) * p.step)).toBeLessThan(0.45); expect(Math.abs(foot.d - d)).toBeLessThan(0.35);
    }
  }
});

test('a loop is a full circle, comes down beside the way in, and the road before and behind it does not know about it', () => {
  for (const r of [8, 12, 16]) for (const side of [10, -10]) {
    const move = (k: number) => (k > 3 ? side : 0), pts = LOOP.map((p, i) => (i < 3 || i > 6 ? p : [move(i), ...p.slice(1)] as typeof p)), t = oval({ pts, loops: [{ k: 3, r }] }), p = t.road, L = p.loops[0]!, flat = oval({ pts: pts.flatMap((q, i) => (i === 3 ? [] : [i < 3 ? ([q[0] + side, ...q.slice(1)] as typeof q) : q])) });
    expect(L.b - L.a).toBeGreaterThan(2 * Math.PI * r); expect(L.b - L.a).toBeLessThan(2 * Math.PI * r + side * side / r); expect(L.side).toBeCloseTo(-side, 3); let high = 0, turned = 0, calm = 0;
    for (let i = Math.ceil(L.a / p.step); i * p.step < L.b; i++) {
      expect(p.loop[i]).toBe(1); high = Math.max(high, p.y[i]!); const up = L.y + r - p.y[i]!, on = L.z - p.z[i]!; expect(Math.hypot(up, on)).toBeCloseTo(r, 1); expect(p.uy[i]! * r).toBeCloseTo(up, 0); expect(p.bend[i]).toBe(0);
      turned += Math.acos(Math.min(1, p.tx[i]! * p.tx[i + 1]! + p.ty[i]! * p.ty[i + 1]! + p.tz[i]! * p.tz[i + 1]!)); calm = Math.max(calm, Math.hypot(p.ux[i]! - p.ux[i - 1]!, p.uy[i]! - p.uy[i - 1]!, p.uz[i]! - p.uz[i - 1]!));
      if (p.y[i]! < 2.5) expect(Math.min(Math.abs(p.x[i]!), Math.abs(p.x[i]! - side)), 'clear of the other lane').toBeLessThan(0.6);
    }
    expect(high).toBeCloseTo(2 * r, 0); expect(turned).toBeGreaterThan(6.1); expect(calm).toBeLessThan(1.1 / r + 0.02);
    for (let s = 20; s < 100; s += 5) { const a = p.point(s, 0); expect(a.x).toBeCloseTo(0, 1); } for (let s = 1; s < 80; s += 5) { const a = p.point(L.b + s, 0), b = flat.road.point(flat.road.sOf(3) + s, 0); expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(0.3); }
  }
  // Two in a row, and one on a branch.
  const two = oval({ loops: [{ k: 2, r: 10 }, { k: 3, r: 10 }], pts: [[0, 0, 0, 8], [0, 0, 60], [0, 0, 110], [10, 0, 110], [20, 0, 110], [20, 0, 170], [70, 0, 210], [120, 0, 150], [120, 0, 0], [60, 0, -60]] }); expect(two.road.loops.length).toBe(2); expect(two.road.loops[1]!.a).toBeCloseTo(two.road.loops[0]!.b, 1); expect(ways().paths[5]!.loops.length).toBe(1);
});

test.each(ROADS.filter(([, t]) => t.paths.length > 1))('%s: the lap goes on evenly along every branch', (_, t) => {
  for (const b of t.paths.slice(1)) { let was = t.lap(b.index, 0), sum = 0; for (let s = 0.5; s <= b.length; s += 0.5) { const m = t.lap(b.index, s); let e = m - was; e -= Math.round(e / t.length) * t.length; expect(e).toBeGreaterThanOrEqual(0); expect(e).toBeLessThan(1.5); sum += e; was = m; } expect(sum).toBeCloseTo(b.to - b.from, 0); }
});

test.each(ROADS)('%s: a snapshot carries on exactly like the race itself', (_, t) => {
  const w = race(t, 6, { items: false }), c = race(t, 6, { items: false }), r = dice(5), go = () => w.karts.map((_, n) => { const q = pilot(w, n, n, (n % 3) * 2 - 2, r() < 0.3 ? 5 : 1); q.steer = Math.round(q.steer * 0.8 + (r() - 0.5) * 60); return q; });
  const long = t.road.loops.length || t.paths.length > 2 ? 60 : 30; for (let round = 0; round < long; round++) {
    for (let i = 0; i < 37; i++) w.step(go()); c.load(w.save()); for (let i = 0; i < 25; i++) { const q = go(); w.step(q); c.step(q); }
    w.karts.forEach((k, n) => { const q = c.karts[n]!; expect(Math.hypot(k.x - q.x, k.y - q.y, k.z - q.z)).toBeLessThan(2e-3); expect([q.loop, q.lap, q.gate, q.path, q.place, q.drift, q.boost, q.rescue, q.ground]).toEqual([k.loop, k.lap, k.gate, k.path, k.place, k.drift, k.boost, k.rescue, k.ground]); });
  }
});
test('the snapshot is taken in the middle of a loop too', () => {
  const t = looping(), L = t.road.loops[0]!, w = race(t, 3, { items: false }), c = race(t, 3, { items: false }); for (const at of [1, 20, 40, 60, 70]) { w.karts.forEach((_, n) => { set(w, n, L.a - 1 - n * 3, n - 1, 0, 24); }); while (w.karts[0]!.s < L.a + at) w.step([null, null, null].map(() => ({ steer: 40, btn: 1 }))); c.load(w.save()); expect(c.karts[0]!.loop).toBe(1); for (let i = 0; i < 200; i++) { w.step([null, null, null]); c.step([null, null, null]); } w.karts.forEach((k, n) => { const q = c.karts[n]!; expect(Math.hypot(k.x - q.x, k.y - q.y, k.z - q.z, k.yaw - q.yaw)).toBeLessThan(1e-3); }); }
});
test('every number that travels with 32 bits is rounded in the race too', () => {
  const w = race(looping(), 6); w.things.push({ id: 1, kind: 4, owner: 1, x: 0.1, y: 0.1, z: 0.1, vx: 0.1, vy: 0.1, vz: 0.1, yaw: 0.1, path: 0, i: 5, target: 0, t: 0, n: 1 });
  for (let i = 0; i < 400; i++) { w.step(w.karts.map((_, n) => pilot(w, n, 0, n - 2))); for (const k of w.karts) for (const f of KF) expect(k[f], f).toBe(Math.fround(k[f])); for (const q of w.things) for (const f of TF) expect(q[f], f).toBe(Math.fround(q[f])); }
});
test('a race comes to its end with places 1 to 6', () => { const w = race(ways(), 6, { items: false, tick: 0 }); for (let i = 0; i < 60 * 260 && !w.over; i++) w.step(w.karts.map((_, n) => pilot(w, n, n, (n % 3) * 2 - 2))); expect(w.over).toBe(true); expect(w.karts.map((k) => k.place).sort()).toEqual([1, 2, 3, 4, 5, 6]); });

