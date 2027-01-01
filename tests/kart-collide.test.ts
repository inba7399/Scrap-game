import { describe, expect, test } from 'vitest';
import { barrier, rim, WALL_H } from '../shared/kart/collide.ts';
import { BITE, biting, GATE, type HazardDef, hazardAt, newMoment, newSpot, STRIKE, type Track } from '../shared/kart/track.ts';
import { BODY, KEY } from '../shared/kart/types.ts';
import { along, bowl, dice, GAS, LANE, looping, mixed, of, oval, overlap, race, run, set, through } from './kart-help.ts';

const flat = oval(), rough = mixed();

describe('barriers', () => {
  test('a glancing touch slides, a hard one costs more and springs back', () => {
    const after = (turn: number, v = 25) => { const w = race(flat, 1), k = set(w, 0, 60, turn < 10 ? 4 : 0, turn, v); let t = 0, back = 0; run(w, 90, () => GAS, () => { if (!t && Math.abs(through(w, 0)) < 0.05) t = 1; if (t && t++ === 2) back = k.speed; }); return back; };
    const a = after(8), b = after(30), c = after(60), d = after(90); expect(a).toBeGreaterThan(23.5); expect(b).toBeGreaterThan(15); expect(b).toBeLessThan(a - 2); expect(c).toBeLessThan(b - 5); expect(Math.abs(d)).toBeLessThan(6);
  });
  test('nothing sticks through at any angle and speed, and no speed is won', () => {
    for (const v of [12, 25, 35, 45]) for (const turn of [2, 10, 25, 45, 70, 90, 120]) for (const side of [1, -1]) {
      const w = race(flat, 1), k = set(w, 0, 60, side * 2, side * turn, v); let worst = -9; run(w, 80, () => ({ steer: 0, btn: 0 }), () => { worst = Math.max(worst, through(w, 0)); expect(Math.hypot(k.vx, k.vz)).toBeLessThan(v + 0.3); }); expect(worst, `${v} ${turn}`).toBeLessThan(0.03);
    }
  });
  test('leaning on it with full steering: no jitter, hardly any noise, still fast, and not glued', () => {
    for (const side of [1, -1]) {
      const w = race(flat, 1), k = set(w, 0, 20, side * 4, 0, 24), D: number[] = [], ev = run(w, 150, () => ({ steer: side * 127, btn: KEY.GAS }), () => { D.push(w.spots[0]!.d); });
      const last = D.slice(60); expect(Math.max(...last) - Math.min(...last)).toBeLessThan(0.08); expect(of(ev, 'wall').length).toBeLessThan(3); expect(k.speed).toBeGreaterThan(18);
      run(w, 45, () => ({ steer: -side * 127, btn: KEY.GAS })); expect(side * w.spots[0]!.d).toBeLessThan(4);
    }
  });
  test('head on and only gas: the kart comes free by itself, along the road', () => { const w = race(flat, 1), k = set(w, 0, 60, 0, 90, 20); run(w, 260); expect(k.speed).toBeGreaterThan(8); expect(Math.cos(k.yaw - w.spots[0]!.yaw)).toBeGreaterThan(0.95); });
  test('a drift goes on along the outer barrier, a hard knock ends it', () => {
    const ring = oval({ pts: Array.from({ length: 12 }, (_, i) => [22 * Math.cos((i * Math.PI) / 6), 0, 22 * Math.sin((i * Math.PI) / 6), 12]) }), bend = Math.sign(ring.road.bend[5]!), w = race(ring, 1, { car: 2 }), k = set(w, 0, 10, 0, 0, 22); let touch = 0, tier = 0;
    run(w, 280, (_, i) => { const e = (-bend * 5.3 - w.spots[0]!.d) * bend; return { steer: Math.round(Math.max(-1, Math.min(1, k.drift ? e * 0.5 : 1)) * bend * 127), btn: KEY.GAS | (i > 2 ? KEY.DRIFT : 0) }; }, () => { if (k.drift && through(w, 0) > -0.03) touch++; tier = Math.max(tier, k.tier); });
    expect(touch).toBeGreaterThan(10); expect(k.drift).not.toBe(0); expect(tier).toBe(3);
    const x = race(flat, 1), q = set(x, 0, 60, 3, 60, 25); q.drift = 1; q.charge = 100; run(x, 12, () => ({ steer: 127, btn: KEY.GAS | KEY.DRIFT })); expect(q.drift).toBe(0);
  });
  test('knocks are told once, with their strength', () => { const soft = of(run((() => { const w = race(flat, 1); set(w, 0, 60, 3, 14, 22); return w; })(), 40), 'wall'), w = race(flat, 1); set(w, 0, 60, 0, 70, 30); const hard = of(run(w, 40), 'wall'); expect(soft.length).toBeLessThan(3); expect(hard.length).toBeGreaterThan(0); expect(hard.length).toBeLessThan(4); expect(hard[0]!.f).toBeGreaterThan(0.8); for (const e of soft) expect(e.f).toBeLessThan(0.5); });
  test('who flies higher than the barrier passes over it and falls, who is lower is held', () => {
    for (const [up, over] of [[2.6, true], [0.8, false]] as const) { const w = race(flat, 1), k = set(w, 0, 60, 3.5, 90, 20); k.y += up; k.ground = 0; k.vy = up > 1 ? 3 : 0; const ev = run(w, 60, () => ({ steer: 0, btn: 0 })); expect(of(ev, 'fall').length > 0 || k.rescue > 0, `${up}`).toBe(over); if (!over) expect(through(w, 0)).toBeLessThan(0.03); }
    const s = newSpot(), t = flat, p = t.road.point(60, 5.8); t.probe(p.x, p.y, p.z, 0, 60, s); expect(barrier(t, s, p.x, p.y + WALL_H - 0.1, p.z, 0, 1, BODY.half, BODY.r, -1, 0) && rim.room < 0).toBe(true); expect(barrier(t, s, p.x, p.y + WALL_H + 0.1, p.z, 0, 1, BODY.half, BODY.r, -1, 0)).toBe(false); expect(barrier(t, s, p.x, p.y - 2, p.z, 0, 1, BODY.half, BODY.r, -1, 0)).toBe(false);
  });
  test('an open edge has no barrier', () => { const w = race(oval({ edges: [{ from: 0, to: 2, side: 'R', kind: 'open' }] }), 1); set(w, 0, 60, 3, 40, 22); expect(of(run(w, 90), 'fall').length).toBe(1); });
  test('the end of a verge is a slanting barrier, not a push from nowhere', () => {
    const w = race(rough, 1), s = rough.road.sOf(1.6), k = set(w, 0, s - 14, 9, 0, 24); let jump = 0, worst = -9, was = w.spots[0]!.d; const ev = run(w, 90, () => GAS, () => { const d = w.spots[0]!.d; jump = Math.max(jump, Math.abs(d - was)); was = d; worst = Math.max(worst, Math.abs(d) - w.spots[0]!.right); });
    expect(of(ev, 'fall').length).toBe(0); expect(jump).toBeLessThan(1); expect(worst).toBeLessThan(0); expect(k.speed).toBeGreaterThan(3);
  });
  test('six wild drivers, two minutes each of verges, banks, a ramp, branches and their mouths: nobody gets out', () => {
    const r = dice(7); let falls = 0;
    for (let go = 0; go < 10; go++) {
      const w = race(rough, 6, { items: false, seed: go }), st = w.karts.map(() => ({ steer: 0, btn: 1, n: 0 })), len = [rough.length, ...rough.paths.slice(1).map((p) => p.length)]; w.karts.forEach((_, n) => { const p = go % 3 === 2 && n < 3 ? 1 + (n % 2) : 0; set(w, n, (0.1 + 0.8 * r()) * len[p]!, r() * 4 - 2, 0, 20, p); });
      for (let i = 0; i < 1200; i++) {
        w.karts.forEach((k, n) => { const q = st[n]!; if (--q.n > 0) return; const home = Math.sin(k.yaw - w.spots[n]!.yaw); q.n = 10 + r() * 50; q.steer = Math.round((r() < 0.5 ? Math.max(-1, Math.min(1, home * 3)) : r() * 2 - 1) * 127); q.btn = KEY.GAS | (r() < 0.25 ? KEY.DRIFT : 0); if (r() < 0.1) { k.boost = 80; k.push = 1; } });
        w.step(st); falls += w.events.filter((e) => e.k === 'fall').length; for (const k of w.karts) expect(Number.isFinite(k.x + k.y + k.z + k.vx + k.vy + k.vz + k.yaw)).toBe(true);
      }
    }
    expect(falls).toBeLessThan(3); // over the barrier in a jump from the ramp is allowed
  });
  test('the tip between two roads turns a kart aside instead of swallowing it', () => {
    // Straight at the place where the branch parts from the road, at every width across.
    const b = rough.paths[2]!, tip = Math.max(...Array.from(b.edgeR, (e, i) => (e === 3 && i < b.n / 2 ? i : 0))), m = tip * b.step - 3;
    for (let q = -4; q <= 4; q++) for (const v of [20, 40]) { const w = race(rough, 1), side = b.half[tip]! + q * 0.5, k = set(w, 0, m - 12, 0, 0, v, 2), p = b.point(m + 2, side); k.yaw = Math.atan2(p.x - k.x, p.z - k.z); k.vx = Math.sin(k.yaw) * v; k.vz = Math.cos(k.yaw) * v; const ev = run(w, 120, (n) => along(w, n)); expect(of(ev, 'fall').length, `${q} ${v}`).toBe(0); expect(w.spots[0]!.on).toBeLessThan(2); expect(k.speed).toBeGreaterThan(5); }
  });
});

describe('kart against kart', () => {
  test('a bump from behind: the one in front goes faster, the other slower, nothing is won', () => { const w = race(flat, 2, { car: 2 }), a = set(w, 0, 50, 0, 0, 24), b = set(w, 1, 52.4, 0, 0, 14), ev = run(w, 10, () => ({ steer: 0, btn: 0 })); expect(of(ev, 'bump').length).toBe(1); expect(b.speed).toBeGreaterThan(17); expect(a.speed).toBeLessThan(20); expect(a.speed + b.speed).toBeLessThan(38.5); expect(overlap(w)).toBeLessThan(0.01); });
  test('heavy karts push light ones further', () => {
    const push = (ka: number, kb: number) => { const w = race(flat, 2), a = set(w, 0, 50, -0.6, 25, 24), b = set(w, 1, 50, 1.1, 0, 23); a.car = ka; b.car = kb; const d0 = w.spots[1]!.d; run(w, 25, () => GAS); return w.spots[1]!.d - d0; }; const heavy = push(3, 1), same = push(2, 2), light = push(1, 3); expect(heavy).toBeGreaterThan(same); expect(same).toBeGreaterThan(light); expect(light).toBeGreaterThan(0.05);
  });
  test('six in a pile between narrow barriers: no overlap, nobody outside, nobody thrown', () => {
    const lane = oval({ pts: LANE(8) });
    for (const mode of [0, 1, 2]) {
      const w = race(lane, 6, { items: false }); w.karts.forEach((_, n) => { if (mode === 2) set(w, n, 60 + (n < 3 ? -n * 2.6 : 14 + (n - 3) * 2.6), ((n % 3) - 1) * 0.3, n < 3 ? 0 : 180, 25); else set(w, n, 50 + Math.floor(n / 2) * 2.3, n % 2 ? 2 : -2, 0, 15); });
      let deep = 0, out = -9, fast = 0, high = 0; run(w, 240, (n) => ({ steer: mode === 1 ? 127 : mode === 2 ? 0 : n % 2 ? -90 : 90, btn: KEY.GAS }), () => { deep = Math.max(deep, overlap(w)); w.karts.forEach((k, n) => { out = Math.max(out, through(w, n)); fast = Math.max(fast, Math.hypot(k.vx, k.vz)); high = Math.max(high, k.y - w.spots[n]!.y); }); });
      expect(deep, `${mode}`).toBeLessThan(0.06); expect(out).toBeLessThan(0.05); expect(fast).toBeLessThan(32); expect(high).toBeLessThan(0.4);
    }
  });
  test('six on one spot come apart calmly', () => { const w = race(flat, 6, { items: false }); w.karts.forEach((_, n) => set(w, n, 60 + n * 0.1, n * 0.05, 0, 0)); let step = 0; const at = w.karts.map((k) => [k.x, k.z] as [number, number]); run(w, 90, () => ({ steer: 0, btn: 0 }), () => w.karts.forEach((k, n) => { step = Math.max(step, Math.hypot(k.x - at[n]![0], k.z - at[n]![1])); at[n] = [k.x, k.z]; })); expect(overlap(w)).toBeLessThan(0.02); expect(step).toBeLessThan(1.2); });
  test('leaning on each other is quiet and does not shake', () => { const w = race(flat, 2, { car: 2 }); set(w, 0, 20, -0.8, 0, 22); set(w, 1, 20, 0.8, 0, 22); const ev = run(w, 120, (n) => ({ steer: n ? -40 : 40, btn: KEY.GAS })); expect(of(ev, 'bump').length).toBeLessThan(12); expect(overlap(w)).toBeLessThan(0.01); });
  test('at different heights they pass each other', () => { const w = race(flat, 2), a = set(w, 0, 50, 0, 0, 10), b = set(w, 1, 50.5, 0, 0, 10); b.y += 3; b.ground = 0; b.vy = 1; const ev = run(w, 3); expect(of(ev, 'bump').length).toBe(0); expect(Math.abs(a.d - b.d)).toBeLessThan(0.05); });
  test('landing on a small kart flattens it, landing on a normal one does not', () => {
    for (const zap of [200, 0]) { const w = race(flat, 2), a = set(w, 0, 50, 0, 0, 10), b = set(w, 1, 50.2, 0, 0, 10); a.y += 1.2; a.ground = 0; a.vy = -4; b.zap = zap; const ev = run(w, 40, () => ({ steer: 0, btn: 0 })); expect(of(ev, 'hit').map((e) => `${e.pid} ${e.what} ${e.by}`)).toEqual(zap ? ['2 squash 1'] : []); expect(a.y).toBeLessThan(2.5); expect(overlap(w)).toBeLessThan(0.05); }
  });
  test('gold spins whoever it touches and is not slowed much', () => { const w = race(flat, 2, { car: 2 }), a = set(w, 0, 50, 0, 0, 28), b = set(w, 1, 54, 0.3, 0, 18); a.gold = 200; const ev = run(w, 20); expect(of(ev, 'hit')).toMatchObject([{ pid: 2, by: 1, what: 'gold' }]); expect(b.spin).toBeGreaterThan(0); expect(a.speed).toBeGreaterThan(24); });
  test('a kart at the crane is left alone', () => { const w = race(flat, 2), a = set(w, 0, 50, 0, 0, 0), b = set(w, 1, 50.5, 0, 0, 0); a.rescue = 40; const x = b.x; run(w, 3, () => ({ steer: 0, btn: 0 })); expect(b.x).toBeCloseTo(x, 3); });
});

describe('on a steep bank and in a loop', () => {
  test('on a bank of 45 degrees two cars stand side by side without a hole between them, and do not push each other away', () => {
    const t = bowl(45), s = t.road.sOf(4), w = race(t, 2, { car: 2 }), a = set(w, 0, s, -0.74, 0, 20), b = set(w, 1, s, 0.74, 0, 20), ev = run(w, 3); expect(of(ev, 'bump').length).toBe(0); expect(w.spots[1]!.d - w.spots[0]!.d).toBeLessThan(1.6);
    set(w, 0, s, -0.5, 0, 20); set(w, 1, s, 0.5, 0, 20); run(w, 6); const gap = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z); expect(gap).toBeGreaterThan(1.4); expect(gap).toBeLessThan(1.75);
  });
  const t = looping(), L = t.road.loops[0]!;
  /** Both in the loop: n at distance s behind its start. */
  const inside = (w: ReturnType<typeof race>, n: number, s: number, d: number, v: number) => { const k = set(w, n, L.a - 0.5, d, 0, v); let i = 0; while (!k.loop && i++ < 30) w.step(w.karts.map((_, q) => (q === n ? { steer: 0, btn: 1 } : { steer: 0, btn: 0 }))); k.s = L.a + s; k.d = d; k.speed = v; w.step(w.karts.map(() => ({ steer: 0, btn: 0 }))); return k; };
  const apart = (w: ReturnType<typeof race>) => { const [a, b] = w.karts as [typeof w.karts[0], typeof w.karts[0]]; return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z); };
  test('the faster one pushes the slower one on, at the side, at the top and at the seams', () => {
    for (const at of [1, 18, 37, 55, L.b - L.a - 2]) {
      const w = race(t, 2, { car: 2 }), b = inside(w, 1, at, 0.2, 15), a = inside(w, 0, 0.5, 0, 27); a.loop = b.loop = 1; a.s = L.a + at - 2.4; if (a.s < L.a) { set(w, 0, a.s, 0, 0, 27); } else { a.d = 0; a.speed = 27; } b.s = L.a + at; b.d = 0.2; b.speed = 15; w.things = [];
      let near = 9; const ev = run(w, 30, () => ({ steer: 0, btn: 0 }), () => { near = Math.min(near, apart(w)); }); expect(of(ev, 'bump').length, `${at}`).toBeGreaterThan(0); expect(near, `${at}`).toBeGreaterThan(1.3); expect(w.spots[1]!.s, `${at}`).toBeGreaterThan(w.spots[0]!.s + 1); expect(a.rescue + b.rescue).toBe(0);
    }
  });
  test('side by side they shove each other by weight, and nobody leaves the track', () => {
    const push = (ca: number, cb: number) => { const w = race(t, 2), a = inside(w, 0, 20, -1.2, 22), b = inside(w, 1, 20, 0.6, 22); a.car = ca; b.car = cb; a.s = b.s; a.speed = b.speed = 22; let out = 0; run(w, 40, (n) => ({ steer: n ? 0 : 127, btn: 1 }), () => w.karts.forEach((k) => { if (k.loop) out = Math.max(out, Math.abs(k.d)); })); expect(out).toBeLessThan(t.road.half[130]! - 0.7); return b.d; }; const strong = push(2, 1), weak = push(1, 2); expect(strong).toBeGreaterThan(1); expect(strong).toBeGreaterThan(weak);
  });
  test('six in a heap go through', () => { const w = race(t, 6, { items: false }); w.karts.forEach((_, n) => set(w, n, L.a - 3 - Math.floor(n / 2) * 2.2, n % 2 ? 1.2 : -1.2, 0, 10 + n * 3)); let worst = 9; const ev = run(w, 60 * 7, (n, i) => ({ steer: Math.round(Math.sin(i / 20 + n) * 100), btn: 1 }), () => w.karts.forEach((p, a) => w.karts.forEach((q, b) => { if (a < b && p.loop && q.loop) worst = Math.min(worst, Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z)); }))); expect(of(ev, 'fall').length).toBe(0); expect(of(ev, 'bump').length).toBeGreaterThan(3); expect(worst).toBeGreaterThan(1.1); w.karts.forEach((k, n) => { expect(w.spots[n]!.s, `${n}`).toBeGreaterThan(L.b); expect(k.loop).toBe(0); }); });
  test('a car on the road beside or under the loop is not touched by those in it', () => { const w = race(t, 2, { car: 2 }), b = inside(w, 1, 38, 0, 25); const a = set(w, 0, L.b + 2, 0, 0, 10); const ev = run(w, 20, () => ({ steer: 0, btn: 0 })); expect(b.loop).toBe(1); expect(a.loop).toBe(0); expect(of(ev, 'bump').length).toBe(0); });
});
test('the rims: a light touch scrapes and costs next to nothing', () => {
  const w = race(flat, 1, { car: 2 }), k = set(w, 0, 40, 4, 6, 25), ev = run(w, 120, () => ({ steer: 12, btn: KEY.GAS })); expect(k.speed).toBeGreaterThan(24.2); expect(of(ev, 'wall').length).toBe(0); const s = of(ev, 'scrape'); expect(s.length).toBeGreaterThan(8); expect(s.length).toBeLessThan(22); expect(s[0]).toMatchObject({ pid: 1, side: 1 });
  const x = race(flat, 1, { car: 2 }), q = set(x, 0, 40, 2, 30, 25); let low = 99; run(x, 60, () => GAS, () => { low = Math.min(low, Math.hypot(q.vx, q.vz)); }); expect(low).toBeGreaterThan(19.5);
});
test('a hard bump from the side is a clear shove, a light car flies further', () => {
  const push = (ca: number, cb: number) => { const w = race(oval({ pts: LANE(30) }), 2), a = set(w, 0, 50, -3, 35, 26), b = set(w, 1, 51, 0, 0, 20); a.car = ca; b.car = cb; const d = w.spots[1]!.d; run(w, 40, () => GAS); return w.spots[1]!.d - d; }; const even = push(7, 7), onto = push(2, 1), from = push(1, 2); expect(even).toBeGreaterThan(1.3); expect(onto).toBeGreaterThan(even * 1.2); expect(from).toBeLessThan(even * 0.85); expect(onto).toBeLessThan(6);
});

describe('moving things on the road', () => {
  const at = (t: Track, s: number, y: number): [number, number, number] => { const p = t.road.point(s, 0); return [p.x, p.y + y, p.z]; };
  const put = (hit: HazardDef['hit'], o: Partial<HazardDef> = {}) => oval({}, { hazards: [{ model: 'x', kind: 'move', pts: [at(flat, 60, 0.8), at(flat, 60, 0.8)], r: 1.2, hit, period: 4, ...o } as HazardDef] });
  test('spin, squash, and what keeps them off', () => {
    for (const hit of ['spin', 'squash'] as const) for (const guard of ['', 'safe', 'shield', 'gold'] as const) {
      const w = race(put(hit), 1), k = set(w, 0, 50, 0, 0, 24); if (guard) k[guard] = 200; const ev = run(w, 40), h = of(ev, 'hit'); expect(h.length, `${hit} ${guard}`).toBe(guard ? 0 : 1); if (!guard) expect(h[0]).toMatchObject({ by: 0, what: hit === 'spin' ? 'hazard' : 'squash' }); if (guard === 'shield') { expect(k.shield).toBe(0); expect(of(ev, 'shieldoff').length).toBe(1); }
    }
  });
  test('bump pushes away with the motion and never through the barrier', () => {
    const p = flat.road.point(60, -5), q = flat.road.point(60, 5), t = oval({}, { hazards: [{ model: 'x', kind: 'move', pts: [[p.x, 0.8, p.z], [q.x, 0.8, q.z]], r: 1.4, hit: 'bump', period: 1.6 }] });
    const w = race(t, 1), k = set(w, 0, 60, 0, 0, 0); let worst = -9, moved = 0; const ev = run(w, 200, () => ({ steer: 0, btn: 0 }), () => { worst = Math.max(worst, through(w, 0)); moved = Math.max(moved, Math.abs(w.spots[0]!.d)); }); expect(of(ev, 'bump').some((e) => e.other === 0)).toBe(true); expect(of(ev, 'hit').length).toBe(0); expect(moved).toBeGreaterThan(2); expect(worst).toBeLessThan(0.05); expect(k.rescue).toBe(0);
    const x = race(put('bump'), 1), a = set(x, 0, 40, 0, 0, 25); run(x, 50); expect(a.speed).toBeLessThan(14); const g = race(put('bump'), 1), b = set(g, 0, 40, 0, 0, 25); b.gold = 300; run(g, 60); expect(b.speed).toBeGreaterThan(22);
  });
  test('at full speed it is not missed, above it is free', () => {
    for (let q = 0; q < 12; q++) { const w = race(put('spin', { r: 0.5 } as Partial<HazardDef>), 1); set(w, 0, 45 + q * 0.07, 0.9, 0, 45); expect(of(run(w, 30), 'hit').length).toBe(1); }
    const w = race(put('spin'), 1), k = set(w, 0, 57, 0, 0, 24); k.y += 3.5; k.ground = 0; k.vy = 4; expect(of(run(w, 15), 'hit').length).toBe(0);
  });
  const at60 = flat.road.point(60, 0), yaw = (at60.yaw * 180) / Math.PI, P60 = { x: at60.x, y: at60.y, z: at60.z };
  const only = (h: Partial<HazardDef>) => oval({}, { hazards: [{ model: 'x', r: 1.5, hit: 'squash', period: 4, ...P60, ...h } as HazardDef] });
  /** Puts a car at the place at this second of the period and lets it stand there for `ticks`. */
  const stand = (t: Track, sec: number, ticks: number, d = 0, s = 60) => { const w = race(t, 1, { tick: 240 * 20 + Math.round(sec * 60) }); set(w, 0, s, d, 0, 0); return { w, ev: run(w, ticks, () => ({ steer: 0, btn: 0 })) }; };
  test('a mouth hurts only while it snaps shut', () => {
    const t = only({ kind: 'bite', yaw, w: 10, len: 5 }), h = t.def.hazards![0]!, o = newMoment(), snap = 4 - BITE.open - BITE.shut - BITE.snap; let bites = 0; for (let q = 0; q < 240; q++) { const on = biting(h, 4800 + q); if (on) bites++; hazardAt(h, 4800 + q, o); expect(o.b).toBeGreaterThanOrEqual(0); expect(o.b).toBeLessThanOrEqual(1); if (on) expect(Math.abs(q / 60 - snap - BITE.snap / 2)).toBeLessThan(BITE.snap); } expect(bites).toBe(Math.round(BITE.snap * 60)); expect(hazardAt(h, 4800, o).b).toBe(1); expect(hazardAt(h, 4800 + (snap + BITE.snap + 0.05) * 60, o).b).toBe(0);
    expect(of(stand(t, snap - 0.4, 20).ev, 'hit').length).toBe(0); expect(of(stand(t, snap - 0.1, 20).ev, 'hit')).toMatchObject([{ pid: 1, by: 0, what: 'squash' }]); expect(of(stand(t, snap + BITE.snap + 0.05, 100).ev, 'hit').length).toBe(0); expect(of(stand(t, snap - 0.1, 20, 0, 55).ev, 'hit').length).toBe(0);
    const fast = race(t, 1, { tick: 4800 }), k = set(fast, 0, 20, 0, 0, 25); expect(of(run(fast, 130), 'hit').length).toBe(0); expect(k.speed).toBeGreaterThan(24);
  });
  test('a head comes down on one side of the road and goes up again', () => {
    const side = flat.road.point(60, 3), t = only({ kind: 'head', x: side.x, y: side.y, z: side.z, r: 1.8, from: [side.x - 8, 9, side.z] }), h = t.def.hazards![0]!, o = newMoment(), down = 4 - STRIKE.up - STRIKE.lie; expect(hazardAt(h, 4800, o)).toMatchObject({ x: side.x - 8, y: 9, b: 0 }); hazardAt(h, 4800 + (down + 0.1) * 60, o); expect(o.b).toBe(1); expect(Math.hypot(o.x - side.x, o.z - side.z)).toBeLessThan(1e-6); expect(hazardAt(h, 4800 + (down - STRIKE.down - 0.02) * 60, o).b).toBeLessThan(-0.1); let was = 0, step = 0; for (let q = 0; q <= 480; q++) { const b = hazardAt(h, 4800 + q / 2, o).b; step = Math.max(step, Math.abs(b - was)); was = b; } expect(step).toBeLessThan(0.15);
    expect(of(stand(t, down - 0.5, 60, 3).ev, 'hit').length).toBe(1); expect(of(stand(t, down - 0.5, 60, -3).ev, 'hit').length).toBe(0); expect(of(stand(t, 0.1, 60, 3).ev, 'hit').length).toBe(0);
  });
  test('a gate: a wall while it is shut, from both sides; open it is not there', () => {
    const t = only({ kind: 'gate', yaw, w: 12, h: 3, r: 0.3, hit: 'bump', shut: 0.4 }), h = t.def.hazards![0]!, shut = 4 * 0.6 - GATE, o = newMoment(); expect(hazardAt(h, 4800, o).b).toBe(1); expect(hazardAt(h, 4800 + (shut + 0.1) * 60, o).b).toBe(0); expect(hazardAt(h, 4800 + (shut + 1.5) * 60, o).b).toBe(0);
    for (const back of [false, true]) { const w = race(t, 1, { tick: 4800 + Math.round(shut * 60) }), k = set(w, 0, back ? 66 : 54, 0, back ? 180 : 0, 25); let past = 0; const ev = run(w, 60, () => GAS, () => { if (back ? w.spots[0]!.s < 60 : w.spots[0]!.s > 60) past++; }); expect(past).toBe(0); expect(of(ev, 'bump')[0]).toMatchObject({ other: 0 }); expect(of(ev, 'bump').length).toBeLessThan(4); expect(k.rescue).toBe(0); }
    const w = race(t, 1, { tick: 4800 }), k = set(w, 0, 40, 0, 0, 25); expect(of(run(w, 60), 'bump').length).toBe(0); expect(k.speed).toBeGreaterThan(24); const hurt = race(only({ kind: 'gate', yaw, w: 12, h: 3, r: 0.3, hit: 'spin' }), 1, { tick: 4800 + 150 }); set(hurt, 0, 54, 0, 0, 25); expect(of(run(hurt, 30), 'hit').length).toBe(1);
  });
  test('a ball rolls along once, is gone, and comes again', () => {
    const a = flat.road.point(90, 0), b = flat.road.point(30, 0), t = only({ kind: 'roll', pts: [[a.x, 0, a.z], [b.x, 0, b.z]], r: 1.4, hit: 'spin', part: 0.5 }), h = t.def.hazards![0]!, o = newMoment(); hazardAt(h, 4800, o); expect(o.y).toBeCloseTo(1.4, 5); expect(Math.hypot(o.x - a.x, o.z - a.z)).toBeLessThan(1e-6); hazardAt(h, 4800 + 60, o); expect(o.b * 1.4).toBeCloseTo(30, 0); expect(hazardAt(h, 4800 + 180, o).y).toBeLessThan(-999);
    const w = race(t, 1, { tick: 4800 }); set(w, 0, 50, 0, 0, 5); expect(of(run(w, 120), 'hit').length).toBe(1); const q = race(t, 1, { tick: 4800 + 130 }); set(q, 0, 50, 0, 0, 20); expect(of(run(q, 90), 'hit').length).toBe(0);
  });
  test('pins: told when a car drives into them, it does not feel them', () => { const t = only({ kind: 'pins', hit: 'bump', r: 2 }), w = race(t, 1), k = set(w, 0, 40, 0, 0, 25), ev = run(w, 80); expect(of(ev, 'pins')).toMatchObject([{ pid: 1, n: 0 }]); expect(of(ev, 'hit').length + of(ev, 'bump').length).toBe(0); expect(k.speed).toBeGreaterThan(24.5); expect(Math.hypot(of(ev, 'pins')[0]!.vx, of(ev, 'pins')[0]!.vz)).toBeGreaterThan(24); });
  test('two turning wheels shoot a car forward, stronger than arrows, and put it straight', () => {
    const go = (kind: 'arrows' | 'wheels', v: number, turn = 0) => { const t = oval({}, { pads: [{ u: 1.2, d: 0, kind }] }), w = race(t, 1, { car: 2 }), k = set(w, 0, 50, turn > 0 ? -1.5 : turn < 0 ? 1.5 : 0, turn, v); let high = 0; const ev = run(w, 90, () => GAS, () => { high = Math.max(high, k.speed); }); return { high, by: of(ev, 'boost').map((e) => e.by), off: Math.abs(w.spots[0]!.d), yaw: Math.abs(k.yaw - w.spots[0]!.yaw), s: w.spots[0]!.s }; };
    const a = go('arrows', 25), b = go('wheels', 25); expect(b.by).toEqual(['wheels']); expect(a.by).toEqual(['pad']); expect(b.high).toBeGreaterThan(a.high + 1); expect(b.s).toBeGreaterThan(a.s + 2); expect(go('wheels', 5).s).toBeGreaterThan(go('arrows', 5).s + 3); const x = go('wheels', 25, 9), y = go('arrows', 25, 9); expect(x.by).toEqual(['wheels']); expect(x.off).toBeLessThan(y.off);
  });
});

test('contact after a snapshot goes on like the race itself', () => {
  const r = dice(3), w = race(rough, 6, { items: false }), c = race(rough, 6, { items: false }); w.karts.forEach((_, n) => set(w, n, 40 + n * 1.2, (n % 3) * 2 - 2, 0, 20)); run(w, 60, (n) => ({ steer: n % 2 ? 60 : -60, btn: 1 })); c.load(w.save());
  for (let i = 0; i < 200; i++) { const q = w.karts.map(() => ({ steer: Math.round(r() * 254 - 127), btn: KEY.GAS })); w.step(q); c.step(q); } w.karts.forEach((k, n) => { const q = c.karts[n]!; expect(Math.hypot(q.x - k.x, q.y - k.y, q.z - k.z)).toBeLessThan(0.01); expect([q.lap, q.path, q.drift, q.rescue]).toEqual([k.lap, k.path, k.drift, k.rescue]); });
});
