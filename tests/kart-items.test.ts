import { describe, expect, test } from 'vitest';
import { Bot } from '../shared/kart/bot.ts';
import { draw, hit, need, type Blow } from '../shared/kart/items.ts';
import type { Track } from '../shared/kart/track.ts';
import { TRACKS, trackOf } from '../shared/kart/tracks/index.ts';
import { type Drive, GO_TICK, HZ, itemNo, type ItemId, itemOf, ITEMS, KEY, type KartState, THING, type Thing } from '../shared/kart/types.ts';
import type { World } from '../shared/kart/world.ts';
import { along, dice, GAS, mixed, of, oval, race, run, set } from './kart-help.ts';

const flat = oval(), rough = mixed(), still: Drive = { steer: 0, btn: 0 };
const give = (k: KartState, id: ItemId, uses = 1) => { k.item = itemNo(id); k.uses = uses; k.roll = 0; };
/** Presses ITEM once. */
const use = (w: World, n: number, extra = 0, rest: Drive = still) => { w.step(w.karts.map((_, i) => (i === n ? { steer: 0, btn: KEY.ITEM | extra } : rest))); const ev = [...w.events]; w.step(w.karts.map(() => rest)); return [...ev, ...w.events]; };
const thing = (w: World, kind: number, s: number, d = 0, v = 0, o: Partial<Thing> = {}, turn = 0) => { const p = w.track.road.point(s, d), yaw = p.yaw - (turn * Math.PI) / 180, t: Thing = { id: w.nextThing++, kind, owner: 0, x: p.x, y: p.y + (kind === THING.JAM ? 0 : 0.6), z: p.z, vx: Math.sin(yaw) * v, vy: 0, vz: Math.cos(yaw) * v, yaw, path: 0, i: Math.floor(s / w.track.road.step), target: 0, t: 0, n: kind === THING.JAM ? 1 : 0, ...o }; w.things.push(t); return t; };
const hitsOf = (ev: Parameters<typeof of>[0]) => of(ev, 'hit').map((e) => `${e.pid} ${e.what} ${e.by}`);

describe('a hit', () => {
  test('safe, gold, shield, then it hurts', () => {
    const w = race(flat, 2), k = set(w, 0, 50, 0, 0, 20); k.safe = 5; expect(hit(w, k, 'rocket', 2)).toBe(false); k.safe = 0; k.gold = 50; k.shield = 100; expect(hit(w, k, 'rocket', 2)).toBe(false); expect(k.shield).toBe(100); k.gold = 0;
    expect(hit(w, k, 'rocket', 2)).toBe(false); expect(k.shield).toBe(0); expect(of(w.events, 'shieldoff').length).toBe(1); expect(k.spin).toBe(0); k.safe = 0; k.buttons = 5; k.drift = 1; k.charge = 90; k.tier = 1; k.boost = 40; give(k, 'key');
    expect(hit(w, k, 'rocket', 2)).toBe(true); expect(k.spin).toBe(66); expect(k.safe).toBe(66 + 96); expect(k.buttons).toBe(2); expect([k.drift, k.charge, k.tier, k.boost, k.push]).toEqual([0, 0, 0, 0, 0]); expect(itemOf(k.item)).toBe('key'); expect(hit(w, k, 'bomb', 2)).toBe(false); expect(hitsOf(w.events)).toEqual(['1 rocket 2']); k.safe = 0; hit(w, k, 'jam', 0); expect(k.buttons).toBe(0);
  });
  test('each kind does its own', () => {
    for (const what of ['rocket', 'seeker', 'jam', 'bomb', 'comet', 'zap', 'gold', 'hazard', 'squash'] as Blow[]) {
      const w = race(flat, 6), k = set(w, 0, 50, 0, 0, 24); give(k, 'jam'); k.place = 1; expect(hit(w, k, what, 3)).toBe(true); const blast = what === 'bomb' || what === 'comet'; expect(k.spin, what).toBe(blast ? 90 : what === 'zap' ? 30 : what === 'squash' ? 0 : 66); expect(k.squash > 0).toBe(what === 'squash'); expect(k.zap > 0).toBe(what === 'zap'); expect(k.item > 0).toBe(what !== 'zap');
      let top = 0; run(w, 60, () => GAS, () => { top = Math.max(top, k.y - w.spots[0]!.y); }); if (blast) expect(top).toBeGreaterThan(0.8); else expect(top).toBeLessThan(0.1); expect(top).toBeLessThan(2);
      expect(k.speed).toBeLessThan(22); for (const v of [k.spin, k.squash]) expect(v).toBeLessThan(256);
    }
  });
  test('the kart drives again and can be hit again after about two and a half seconds', () => { const w = race(flat, 1), k = set(w, 0, 50, 0, 0, 24); hit(w, k, 'jam', 0); let free = 0; run(w, 240, () => GAS, (i) => { if (!free && !k.safe) free = i; }); expect(free / HZ).toBeGreaterThan(2.3); expect(free / HZ).toBeLessThan(3); expect(k.speed).toBeGreaterThan(18); });
});

describe('boxes and buttons', () => {
  const t = oval({}, { boxes: [{ u: 1, n: 3, gap: 2.4 }], buttons: [{ u: 1.5, n: 4 }] }), S = t.road.sOf(1);
  test('a box gives something after the roulette, only into an empty hand, and comes back', () => {
    const w = race(t, 2), k = set(w, 0, S - 5, 0, 0, 24); let got = -1, box = -1; run(w, 120, () => GAS, (i) => { for (const e of w.events) { if (e.k === 'box' && e.pid === 1 && box < 0) { box = i; expect(e.box).toBe(1); expect(w.boxes[1]! - w.tick).toBe(120); } if (e.k === 'got') { got = i; expect(e.item).toBe(k.item); } } });
    expect(box).toBeGreaterThan(-1); expect(got - box).toBeGreaterThan(74); expect(got - box).toBeLessThan(82); expect(k.item).toBeGreaterThan(0); expect(k.uses).toBeGreaterThan(0);
    const held = k.item, left = k.uses; set(w, 0, S - 5, 0, 0, 24); const ev = run(w, 30); expect(of(ev, 'box').length).toBe(1); expect(k.item).toBe(held); expect(k.uses).toBe(left); expect(k.roll).toBe(0); expect(w.boxes[1]!).toBeGreaterThan(w.tick);
    const x = race(t, 1); x.boxes[1] = x.tick + 10; const q = set(x, 0, S, 0, 0, 0); expect(of(run(x, 8, () => still), 'box').length).toBe(0); expect(of(run(x, 8, () => still), 'box').length).toBe(1); expect(q.roll).toBeGreaterThan(0);
  });
  test('without power-ups there are only buttons', () => { const w = race(t, 1, { items: false }), k = set(w, 0, S - 5, 0, 0, 24), ev = run(w, 160, () => along(w, 0)); expect(of(ev, 'box').length).toBe(0); expect(k.item).toBe(0); expect(of(ev, 'button').length).toBe(4); expect(k.buttons).toBe(4); expect(Math.max(...w.buttons) - w.tick).toBeGreaterThan(300); });
  test('never more than ten buttons', () => { const w = race(t, 1), k = set(w, 0, t.road.sOf(1.5) - 4, 0, 0, 24); k.buttons = 9; run(w, 50); expect(k.buttons).toBe(10); });
  test('at 45 units a second no box is missed, from any starting point, also at the edge of the kart and in a hop; high above it is', () => {
    for (let q = 0; q < 20; q++) for (const [d, y, want] of [[0, 0, true], [1.25, 0, true], [0, 1, true], [0, 4, false], [3.9, 0, false]] as const) { const w = race(oval({}, { boxes: [{ u: 1, n: 1 }] }), 1), k = set(w, 0, S - 6 + q * 0.04, d, 0, 45); k.y += y; if (y) { k.ground = 0; k.vy = 2; } expect(of(run(w, 14), 'box').length > 0, `${q} ${d} ${y}`).toBe(want); }
  });
});

describe('the draw', () => {
  /** What karts get at their places, spread over the lap with `apart` units between two. */
  const stats = (n: number, apart: number, tick = GO_TICK + 60 * HZ, N = 4000) => { const w = race(flat, n, { tick }), out: Record<string, number>[] = []; for (let q = 0; q < n; q++) { const k = set(w, q, 580 - q * apart); k.place = q + 1; } for (const k of w.karts) { const c: Record<string, number> = {}; for (const i of ITEMS) c[i.id] = 0; for (let i = 0; i < N; i++) c[draw(w, k)]! += 100 / N; out.push(c); } return out; };
  const strong = (c: Record<string, number>) => c.gold! + c.zap! + c.comet! + c.keys! + c.rockets!, weak = (c: Record<string, number>) => c.jam! + c.shield! + c.key!;
  test('leaders get jam, shield and key; the last ones gold, zap, comet and the threes', () => {
    const c = stats(6, 60); expect(weak(c[0]!)).toBeGreaterThan(80); expect(strong(c[0]!)).toBe(0); expect(c[0]!.seeker).toBe(0); expect(strong(c[5]!)).toBeGreaterThan(85); expect(c[5]!.jam! + c[5]!.key! + c[5]!.shield!).toBeLessThan(4); for (let i = 1; i < 6; i++) expect(strong(c[i]!)).toBeGreaterThan(strong(c[i - 1]!)); for (const i of ['gold', 'zap', 'comet', 'keys', 'rockets']) expect(c[5]![i]!, i).toBeGreaterThan(8); expect(c[2]!.seeker! + c[3]!.seeker!).toBeGreaterThan(15);
  });
  test('the distance to the leader counts, and so does the number of karts', () => { expect(strong(stats(6, 60)[5]!)).toBeGreaterThan(strong(stats(6, 3)[5]!) + 15); const two = stats(2, 60); expect(strong(two[1]!)).toBeGreaterThan(45); expect(strong(two[0]!)).toBe(0); const w = race(flat, 1); expect(need(w, w.karts[0]!)).toBeGreaterThan(0.3); expect(need(w, w.karts[0]!)).toBeLessThan(0.6); });
  test('no comet and no battery in the first 15 seconds, and never two of them', () => {
    const c = stats(6, 60, GO_TICK + 14 * HZ); for (const q of c) expect(q.comet! + q.zap!).toBe(0); expect(stats(6, 60, GO_TICK + 16 * HZ)[5]!.comet!).toBeGreaterThan(5);
    const w = race(flat, 6), k = w.karts[5]!; w.karts.forEach((_, q) => { set(w, q, 580 - q * 60).place = q + 1; }); const n = (id: ItemId) => { let c = 0; for (let i = 0; i < 600; i++) if (draw(w, k) === id) c++; return c; };
    expect(n('comet')).toBeGreaterThan(20); give(w.karts[2]!, 'comet'); expect(n('comet')).toBe(0); w.karts[2]!.item = 0; thing(w, THING.COMET, 100); expect(n('comet')).toBe(0); w.things = []; expect(n('zap')).toBeGreaterThan(20); w.karts[0]!.zap = 50; expect(n('zap')).toBe(0); w.karts[0]!.zap = 0; give(w.karts[1]!, 'zap'); expect(n('zap')).toBe(0);
  });
});

describe('using them', () => {
  test('one press, one use; not while the box still spins, not while spinning', () => {
    const w = race(flat, 2), k = set(w, 0, 50, 0, 0, 10); set(w, 1, 150); give(k, 'keys', 3); const ev = run(w, 30, (n) => ({ steer: 0, btn: n ? 0 : KEY.ITEM })); expect(of(ev, 'use').length).toBe(1); expect(k.uses).toBe(2); expect(of(ev, 'boost').map((e) => e.by)).toEqual(['key']); expect(k.boost).toBeGreaterThan(40);
    run(w, 2, () => still); use(w, 0); use(w, 0); expect([k.item, k.uses]).toEqual([0, 0]); expect(of(use(w, 0), 'use').length).toBe(0); give(k, 'key'); k.roll = 30; expect(of(use(w, 0), 'use').length).toBe(0); k.roll = 0; k.spin = 20; expect(of(use(w, 0), 'use').length).toBe(0);
  });
  test('rocket and bomb go ahead, with BACK behind; jam the other way round', () => {
    for (const id of ['rocket', 'bomb', 'jam'] as const) for (const back of [false, true]) for (const v of [0, 25]) {
      const w = race(flat, 1), k = set(w, 0, 60, 0, 0, v); give(k, id); use(w, 0, back ? KEY.BACK : 0, GAS); const t = w.things[0]!; expect(t).toBeDefined(); run(w, 34); const ds = t.i - k.i, ahead = back === (id === 'jam'); if (ahead) expect(ds, `${id} ${back} ${v}`).toBeGreaterThan(3); else expect(ds, `${id} ${back} ${v}`).toBeLessThan(-2); if (id === 'jam') { run(w, 40); expect(t.n).toBe(1); }
    }
    const w = race(flat, 1), k = set(w, 0, 60, 0, 0, -5); give(k, 'rocket'); use(w, 0, KEY.BRAKE, { steer: 0, btn: KEY.BRAKE }); expect(w.things[0]!.vx * Math.sin(k.yaw) + w.things[0]!.vz * Math.cos(k.yaw)).toBeLessThan(0);
  });
  test('three rockets are three', () => { const w = race(flat, 1), k = set(w, 0, 20, 0, 0, 20); give(k, 'rockets', 3); let most = 0; for (let i = 0; i < 3; i++) { use(w, 0); most = Math.max(most, w.things.length); } expect(most).toBe(3); expect(k.item).toBe(0); });
  test('shield, gold, their time and their end', () => {
    const w = race(flat, 1), k = set(w, 0, 20, 0, 0, 0); give(k, 'shield'); expect(of(use(w, 0), 'shieldup').length).toBe(1); let off = 0; run(w, 760, () => still, (i) => { if (!off && of(w.events, 'shieldoff').length) off = i; }); expect(off / HZ).toBeCloseTo(12, 0); k.zap = 100; give(k, 'gold'); expect(of(use(w, 0), 'gold').length).toBe(1); expect(k.zap).toBe(0); expect(k.gold / HZ).toBeCloseTo(7, 0); run(w, 430, () => still); expect(k.gold).toBe(0);
  });
  test('battery: everybody else shrinks, leaders longest; shield and gold keep it off', () => {
    const w = race(flat, 6); w.karts.forEach((_, n) => { set(w, n, 180 - n * 12).place = n + 1; }); w.karts[1]!.shield = 100; w.karts[2]!.gold = 100; give(w.karts[5]!, 'zap'); give(w.karts[0]!, 'rocket'); const ev = use(w, 5), z = w.karts.map((k) => k.zap); expect(of(ev, 'zap')).toMatchObject([{ pid: 6 }]); expect([z[1], z[2], z[5]]).toEqual([0, 0, 0]); expect(z[0]!).toBeGreaterThan(z[3]!); expect(z[3]!).toBeGreaterThan(z[4]!); expect(z[0]! / HZ).toBeCloseTo(6, 0); expect(z[4]! / HZ).toBeCloseTo(4, 0); expect(w.karts[0]!.item).toBe(0); expect(w.karts[1]!.shield).toBe(0);
  });
  test('ink: everybody ahead', () => { const w = race(flat, 6); w.karts.forEach((_, n) => { set(w, n, 180 - n * 12).place = n + 1; }); w.karts[0]!.gold = 90; give(w.karts[3]!, 'ink'); use(w, 3); expect(w.karts.map((k) => k.ink > 0)).toEqual([false, true, true, false, false, false]); expect(w.karts[1]!.ink / HZ).toBeCloseTo(6, 0); run(w, 380, () => still); expect(w.karts[1]!.ink).toBe(0); });
});

describe('rockets', () => {
  test('about 1.7 times top speed, bounces four times, then it is gone', () => { const w = race(flat, 1); set(w, 0, 10); const t = thing(w, THING.ROCKET, 40, 0, 42.5, {}, 40); let out = -9, v = 0; const ev = run(w, 400, () => still, () => { if (w.things.length) { const s = flat.probe(t.x, t.y, t.z, t.path, t.i); out = Math.max(out, Math.abs(s.d) - s.half); v = Math.hypot(t.vx, t.vz); expect(v).toBeCloseTo(42.5, 0); } }); expect(of(ev, 'bounce').length).toBe(5); expect(w.things.length).toBe(0); expect(out).toBeLessThan(0); });
  test('never slips through a kart, whatever the speeds, the place across and the starting point', () => {
    for (let q = 0; q < 30; q++) for (const [vk, vt, d] of [[45, 50, 0], [-45, 50, 0.7], [0, 50, 1.1], [25, 42, -0.9]] as const) { const w = race(flat, 1); set(w, 0, 100, 0, vk < 0 ? 180 : 0, Math.abs(vk)); thing(w, THING.ROCKET, 85 + q * 0.05, d, vt); expect(hitsOf(run(w, 300, () => still)), `${q} ${vk}`).toEqual(['1 rocket 0']); }
    for (let q = 0; q < 20; q++) { const w = race(flat, 1); set(w, 0, 100, 0, 90, 0); thing(w, THING.ROCKET, 85 + q * 0.05, 1.3, 50); expect(hitsOf(run(w, 40, () => still)).length).toBe(1); const x = race(flat, 1); set(x, 0, 100, 0, 0, 0); thing(x, THING.ROCKET, 85 + q * 0.05, 1.6, 50); expect(hitsOf(run(x, 25, () => still)).length).toBe(0); }
  });
  test('the owner is safe only at first', () => { const w = race(flat, 1), k = set(w, 0, 60, 0, 90, 0); give(k, 'rocket'); const ev = use(w, 0); let at = 0; ev.push(...run(w, 200, () => still, (i) => { if (!at && of(w.events, 'hit').length) at = i; })); expect(hitsOf(ev)).toEqual(['1 rocket 1']); expect(at).toBeGreaterThan(30); });
  test('fired with the nose at the barrier it comes back, not through', () => { for (const turn of [90, 60, 100]) { const w = race(flat, 1), k = set(w, 0, 60, 5.2, turn, 0); give(k, 'rocket'); use(w, 0); let on = 0; run(w, 60, () => still, () => { for (const t of w.things) on = Math.max(on, flat.probe(t.x, t.y, t.z, t.path, t.i).on); }); expect(on, `${turn}`).toBeLessThan(3); } });
  test('jam and bomb behind a kart stop it, and so does the shield', () => {
    for (const guard of ['jam', 'bomb', 'shield'] as const) { const w = race(flat, 1), k = set(w, 0, 100, 0, 0, 0); if (guard === 'shield') k.shield = 400; else thing(w, guard === 'jam' ? THING.JAM : THING.BOMB, guard === 'jam' ? 96 : 91, 0.3, 0, { owner: 1 }); thing(w, THING.ROCKET, 70, 0, 42); const ev = run(w, 60, () => still); expect(hitsOf(ev), guard).toEqual([]); expect(w.things.filter((t) => t.kind).length).toBe(0); expect(of(ev, 'blast').length).toBeGreaterThan(0); expect(k.shield).toBe(0); }
  });
  test('gold is not touched, a blinking kart is passed', () => { const w = race(flat, 2), k = set(w, 0, 100, 0, 0, 0); set(w, 1, 110, 0, 0, 0); k.gold = 300; thing(w, THING.ROCKET, 80, 0, 42); expect(hitsOf(run(w, 40, () => still))).toEqual([]); expect(w.things.length).toBe(0); k.gold = 0; k.safe = 300; thing(w, THING.ROCKET, 80, 0, 42); expect(hitsOf(run(w, 60, () => still))).toEqual(['2 rocket 0']); });
  test('over a ramp and a gap it flies, without a ramp it drops in', () => {
    const gap = (ramp: boolean) => oval({ gaps: [{ from: 2, to: 2.3 }], ramps: ramp ? [{ u: 1.99, len: 6, h: 1.6 }] : [] });
    for (const ramp of [true, false]) { const w = race(gap(ramp), 1); set(w, 0, 130, 0, 0, 0); thing(w, THING.ROCKET, 70, 0, 42.5); expect(hitsOf(run(w, 100, () => still))).toEqual(ramp ? ['1 rocket 0'] : []); expect(w.things.length).toBe(0); }
  });
});

describe('seeker and comet', () => {
  const chase = (t: Track, kind: number, from: number, to: number, path = 0, d = 0) => { const w = race(t, 2, { items: true }), a = set(w, 0, 5), b = set(w, 1, to, d, 0, 22, path); a.rescue = 65000; b.place = 1; a.place = 2; a.safe = 0; const g = thing(w, kind, from, 0, 40, { owner: 1, target: 2 }); let through = 0, step = 0, x = g.x, z = g.z, i = 0; const ev = []; for (; i < 1500 && w.things.length; i++) { a.rescue = 250; b.lap = 1; w.step([still, along(w, 1, d)]); ev.push(...w.events); const s = t.probe(g.x, g.y, g.z, g.path, g.i); if (s.on === 3) through++; step = Math.max(step, Math.hypot(g.x - x, g.z - z)); x = g.x; z = g.z; } return { ev, through, step, i }; };
  test('the seeker follows bends, hills, ramps and branches to its target, never through a barrier', () => {
    for (const [path, from, to, d] of [[0, 20, 70, 2], [0, 120, 200, -3], [0, 330, 420, 3], [0, 560, 640, 0], [1, 100, 60, 0], [1, 60, 20, 2], [2, 450, 40, 0]] as const) { const r = chase(rough, THING.SEEKER, from, to, path, d); expect(hitsOf(r.ev), `${path} ${from}`).toEqual(['2 seeker 1']); expect(r.through).toBe(0); expect(r.step).toBeLessThan(1.6); }
  });
  test('the comet passes over everybody and blows up at the leader', () => {
    const w = race(rough, 3), a = set(w, 0, 10, 0, 0, 0), b = set(w, 1, 60, 0, 0, 0), c = set(w, 2, 200, 0, 0, 0); a.place = 3; b.place = 2; c.place = 1; give(a, 'comet'); const ev = [...use(w, 0), ...run(w, 500, () => still)]; expect(hitsOf(ev)).toEqual(['3 comet 1']); expect(of(ev, 'blast')).toMatchObject([{ what: 'comet', r: 6 }]); expect(w.things.length).toBe(0);
    for (const [path, to] of [[0, 640], [1, 80], [2, 60]] as const) expect(hitsOf(chase(rough, THING.COMET, 20, to, path).ev), `${path}`).toEqual(['2 comet 1']);
  });
  test('the seeker looks for the one just ahead', () => { const w = race(flat, 3), a = set(w, 0, 20, 0, 0, 0), b = set(w, 1, 70, 3, 0, 0), c = set(w, 2, 120, 0, 0, 0); a.place = 3; b.place = 2; c.place = 1; w.step([still, still, still]); give(a, 'seeker'); expect(hitsOf([...use(w, 0), ...run(w, 200, () => still)])).toEqual(['2 seeker 1']); });
});

describe('jam and bomb', () => {
  test('a puddle waits, spins the first one who comes, and is gone', () => { const w = race(flat, 2); set(w, 0, 60, 0, 0, 20); set(w, 1, 20, 0, 0, 0); thing(w, THING.JAM, 80, 1.2); const ev = run(w, 100, (n) => (n ? still : GAS)); expect(hitsOf(ev)).toEqual(['1 jam 0']); expect(w.things.length).toBe(0); });
  test('at most twelve, the oldest goes; after 40 seconds it dries up', () => { const w = race(flat, 1), k = set(w, 0, 20); for (let i = 0; i < 15; i++) { set(w, 0, 20 + i * 5); give(k, 'jam'); use(w, 0); } expect(w.things.length).toBe(12); expect(w.things[0]!.id).toBe(4); set(w, 0, 300); run(w, 2300, () => still); expect(w.things.length).toBe(12); run(w, 130, () => still); expect(w.things.length).toBe(0); });
  test('a kart in the air passes over a puddle, at speed nobody passes through it', () => { for (let q = 0; q < 20; q++) { const w = race(flat, 1); set(w, 0, 70 + q * 0.04, 0.8, 0, 45); thing(w, THING.JAM, 80); expect(hitsOf(run(w, 25)).length).toBe(1); } const w = race(flat, 1), k = set(w, 0, 78, 0, 0, 24); k.y += 1; k.ground = 0; k.vy = 2; thing(w, THING.JAM, 80); expect(hitsOf(run(w, 9)).length).toBe(0); });
  test('the bomb rings for two and a half seconds; the blast has a radius of six', () => {
    const w = race(flat, 3); set(w, 0, 100, 0, 0, 0); set(w, 1, 108.5, 0, 0, 0); set(w, 2, 96.8, 0.5, 0, 0); thing(w, THING.BOMB, 101.5, -2.5); let at = 0; const ev = run(w, 200, () => still, (i) => { if (!at && of(w.events, 'blast').length) at = i; }); expect(at / HZ).toBeCloseTo(2.5, 1); expect(hitsOf(ev).sort()).toEqual(['1 bomb 0', '3 bomb 0']); expect(of(ev, 'blast')).toMatchObject([{ what: 'bomb', r: 6 }]);
  });
  test('it goes off when touched, takes puddles along and sets off other bombs', () => { const w = race(flat, 1); set(w, 0, 60, 0, 0, 20); thing(w, THING.BOMB, 70); thing(w, THING.JAM, 73, 2); thing(w, THING.BOMB, 74, -2); const ev = run(w, 50); expect(hitsOf(ev)).toEqual(['1 bomb 0']); expect(of(ev, 'blast').length).toBe(2); expect(w.things.length).toBe(0); });
  test('thrown ahead by a kart at full speed it does not wait right under the nose', () => { let self = 0; for (let q = 0; q < 10; q++) { const w = race(flat, 1), k = set(w, 0, 20 + q * 8, 0, 0, 25); give(k, 'bomb'); w.step([{ steer: 0, btn: KEY.ITEM | KEY.GAS }]); self += of(run(w, 200, () => along(w, 0)), 'hit').length; } expect(self).toBeLessThan(3); });
  test('jam thrown beside the road or into a gap is gone', () => { const t = oval({ edges: [{ from: 0, to: 2, side: 'both', kind: 'open' }] }), w = race(t, 1), k = set(w, 0, 60, 4, 90, 0); give(k, 'jam'); use(w, 0, KEY.BACK); run(w, 200, () => still); expect(w.things.length).toBe(0); });
});

describe('whole races', () => {
  for (const def of [...TRACKS.map((t) => t.id), 'mixed']) test(`${def}: six bots with everything, and a snapshot in the middle goes on the same`, () => {
    const t = def === 'mixed' ? rough : trackOf(def), w = race(t, 6, { tick: 0, seed: 11 }), c = race(t, 6, { tick: 0, seed: 11 }), bots = w.karts.map((k) => new Bot(0.8, k.id)), r = dice(5); let most = 0; const n: Record<string, number> = {};
    for (let i = 0; i < 4200; i++) {
      // Some more things than bots alone would use.
      if (i > 700 && i % 150 === 0 && i % 600 >= 150) { const k = w.karts[Math.floor(r() * 6)]!; if (!k.item) give(k, ITEMS[Math.floor(r() * ITEMS.length)]!.id); }
      const q = w.karts.map((k, a) => bots[a]!.think(w, k, a)); w.step(q); for (const e of w.events) n[e.k] = (n[e.k] ?? 0) + 1; most = Math.max(most, w.things.length);
      if (i >= 600 && i % 600 < 90) { c.step(q); if (i % 30 === 0) { w.karts.forEach((k, a) => { const o = c.karts[a]!; expect(Math.hypot(o.x - k.x, o.y - k.y, o.z - k.z)).toBeLessThan(0.02); expect([o.item, o.uses, o.spin, o.zap, o.lap, o.place]).toEqual([k.item, k.uses, k.spin, k.zap, k.lap, k.place]); }); expect(c.things.map((g) => [g.id, g.kind, g.n])).toEqual(w.things.map((g) => [g.id, g.kind, g.n])); expect(c.rng).toBe(w.rng); } }
      if (i % 600 === 599) c.load(w.save());
      for (const k of w.karts) if (!Number.isFinite(k.x + k.y + k.z + k.vx + k.vy + k.vz)) throw new Error('lost a kart');
      for (const g of w.things) if (g.n > 255 || g.n < 0 || g.t > 65535 || g.i < 0 || !Number.isFinite(g.x + g.y + g.z)) throw new Error('bad thing');
    }
    expect(most).toBeLessThan(40); expect(n.hit ?? 0).toBeGreaterThan(3);
  });
});
