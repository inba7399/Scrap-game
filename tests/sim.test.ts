import { describe, expect, it } from 'vitest';
import { FX, PARTS, PART_IDS } from '../shared/catalog.ts';
import { blasted, canPlace } from '../shared/geom.ts';
import { LEVELS } from '../shared/levels.ts';
import { copyRunner, ST, World, type Runner } from '../shared/sim.ts';
import { at, flat, part, run } from './util.ts';

const right = (): [number, number, number] => [1, 0, 4], walk = (): [number, number, number] => [1, 0, 0], idle = (): [number, number, number] => [0, 0, 0];
const top = (t: { y: number }[]) => Math.max(...t.map((p) => p.y));

describe('moving', () => {
  it('jumps 3 cells high, a short press jumps lower', () => {
    const w = new World(flat(), []), a = at(w, 5), b = at(w, 5);
    const high = top(run(w, a, 60, () => [0, 0, 1]).trail) - 5.6, low = top(run(w, b, 60, (_, i) => [0, 0, i < 4 ? 1 : 0]).trail) - 5.6;
    expect(high).toBeGreaterThan(3.1); expect(high).toBeLessThan(3.9); expect(low).toBeLessThan(high * 0.65);
  });
  it('clears a 5 cell gap, and walking into it is a fall', () => {
    const w = new World(flat({ solids: [{ x: 0, y: 4, w: 20, h: 1, skin: 'deck' }, { x: 25, y: 4, w: 15, h: 1, skin: 'deck' }] }), []), a = at(w, 14), b = at(w, 14);
    expect(run(w, a, 120, (r) => [1, 0, r.x > 19.7 && r.x < 25 ? 5 : 4]).died).toBeUndefined(); expect(a.x).toBeGreaterThan(25);
    expect(run(w, b, 160, right).died?.cause).toBe('fall');
  });
  it('sprints with the button held, and a sprint jump goes further', () => {
    const w = new World(flat({ solids: [{ x: 0, y: 4, w: 60, h: 1, skin: 'deck' }], w: 60 }), []), dist = (btn: number) => { const r = at(w, 3); run(w, r, 60, () => [1, 0, btn]); return r.x - 3; };
    expect(dist(0)).toBeGreaterThan(5.4); expect(dist(0)).toBeLessThan(6.5); expect(dist(4)).toBeGreaterThan(dist(0) * 1.4);
    const jump = (btn: number) => { const r = at(w, 3); run(w, r, 20, () => [1, 0, btn]); const x = r.x; run(w, r, 4, () => [1, 0, btn | 1]); run(w, r, 90, (q) => (q.ground ? [0, 0, 0] : [1, 0, btn | 1])); return r.x - x; };
    expect(jump(0)).toBeGreaterThan(3.8); expect(jump(4)).toBeGreaterThan(jump(0) + 1.8);
  });
  it('falls faster while down is held', () => { const w = new World(flat(), []), a = at(w, 5, 18), b = at(w, 5, 18); a.ground = b.ground = 0; run(w, a, 25, idle); run(w, b, 25, () => [0, -1, 0]); expect(b.y).toBeLessThan(a.y - 1); });
  it('a head slides past a corner and feet make it over an edge', () => {
    const w = new World(flat({ solids: [{ x: 0, y: 4, w: 20, h: 1, skin: 'deck' }, { x: 8, y: 7.4, w: 3, h: 1, skin: 'deck' }] }), []), a = at(w, 7.85), b = at(w, 8.2);
    expect(top(run(w, a, 40, () => [0, 0, 1]).trail)).toBeGreaterThan(8.5); expect(top(run(w, b, 40, () => [0, 0, 1]).trail)).toBeLessThan(6.9);
    const e = at(w, 7.4, 8.4 + 0.6 - 0.2); e.ground = 0; e.vx = 9; run(w, e, 12, right); expect(e.y).toBeGreaterThan(8.95); expect(e.x).toBeGreaterThan(8);
  });
  it('climbs between two walls with wall jumps', () => {
    const w = new World(flat({ solids: [{ x: 0, y: 4, w: 20, h: 1, skin: 'deck' }, { x: 8, y: 5, w: 1, h: 14, skin: 'tower' }, { x: 12, y: 5, w: 1, h: 14, skin: 'tower' }] }), []), r = at(w, 10);
    let dir = 1; const { trail } = run(w, r, 240, (q) => { if (q.ground) return [dir, 0, q.btn & 1 ? 0 : 1]; if (q.wall && !(q.btn & 1)) { dir = -q.wall; return [dir, 0, 1]; } return [dir, 0, q.vy > 1 ? 1 : 0]; });
    expect(top(trail)).toBeGreaterThan(12);
  });
  it('never ends up inside a solid', () => {
    for (const level of LEVELS) {
      const w = new World(level, []); let seed = 7;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let k = 0; k < 12; k++) {
        const r = w.spawn(1, k % 6, k % 6, 6); let c: [number, number, number] = [1, 0, 0], inside = 0;
        run(w, r, 600, (_, i) => { if (i % 9 === 0) c = [rnd() < 0.7 ? 1 : -1, 0, (rnd() < 0.5 ? 1 : rnd() < 0.3 ? 2 : 0) | (rnd() < 0.5 ? 4 : 0)]; for (const s of level.solids) if (r.x > s.x + 0.01 && r.x < s.x + s.w - 0.01 && r.y > s.y + 0.01 && r.y < s.y + s.h - 0.01) inside++; return c; });
        expect(inside, `${level.id} run ${k}`).toBe(0);
      }
    }
  });
  it('gives the same result when it is replayed from a saved moment', () => {
    const parts = [part('fan', 8, 5), part('pendulum', 14, 9), part('conveyor', 10, 8)], w = new World(flat(), parts), r = at(w, 4), log: Runner[] = [];
    const inp = (_: Runner, i: number): [number, number, number] => [1, 0, i % 40 < 12 ? 1 : 0];
    for (let i = 0; i < 200; i++) { log.push(copyRunner({} as Runner, r)); run(w, r, 1, () => inp(r, i)); }
    const again = copyRunner({} as Runner, log[60]!); for (let i = 60; i < 200; i++) run(w, again, 1, () => inp(again, i));
    expect(again).toEqual(r);
  });
});

describe('gadgets', () => {
  const plain = (ch: number, f: (r: Runner, i: number) => [number, number, number], n = 90) => { const w = new World(flat(), []), r = at(w, 5, 5.6, ch); return { r, ...run(w, r, n, f) }; };
  it('rooster floats down slowly', () => { const a = plain(0, (_, i) => [0, 0, i < 20 ? 1 : 2], 70), b = plain(1, (_, i) => [0, 0, i < 20 ? 1 : 0], 70); expect(a.r.y).toBeGreaterThan(b.r.y + 1); });
  it('horse bursts forward', () => { const a = plain(1, () => [1, 0, 2], 20), b = plain(0, () => [1, 0, 0], 20); expect(a.r.x - b.r.x).toBeGreaterThan(1); });
  it('raccoon hangs on a wall', () => {
    const w = new World(flat({ solids: [{ x: 0, y: 4, w: 20, h: 1, skin: 'deck' }, { x: 8, y: 5, w: 1, h: 12, skin: 'tower' }] }), []), r = at(w, 7.5, 9, 2);
    run(w, r, 60, () => [1, 0, 2]); expect(r.y).toBeGreaterThan(8.5); run(w, r, 90, () => [1, 0, 2]); expect(r.y).toBeLessThan(8.5);
  });
  it('frog jumps 6 cells', () => expect(top(plain(3, (_, i) => [0, 0, i < 3 ? 2 : 0]).trail) - 5.6).toBeGreaterThan(5.8));
  it('pangolin survives one hit, not two', () => {
    const w = new World(flat(), [part('spikes', 8, 5)]), r = at(w, 8.8, 8, 4), { ev } = run(w, r, 200, idle);
    expect(ev.filter((e) => e.k === 'plate').length).toBe(1); r.x = 9; r.y = 7; r.st = ST.RUN; expect(run(w, r, 150, idle).died?.cause).toBe('spikes');
  });
  it('badger jumps again in the air', () => expect(top(plain(5, (_, i) => [0, 0, i < 20 ? 1 : i < 24 ? 2 : 0]).trail) - 5.6).toBeGreaterThan(5));
  it('can be switched off', () => { const w = new World(flat(), [], false), r = at(w, 5, 5.6, 3); expect(top(run(w, r, 40, () => [0, 0, 2]).trail)).toBeLessThan(5.7); });
});

describe('parts', () => {
  const one = (p: ReturnType<typeof part>, x: number, y: number, n: number, f = idle as (r: Runner, i: number) => [number, number, number], ch = 1) => { const w = new World(flat(), [p]), r = at(w, x, y, ch); return { w, r, ...run(w, r, n, f) }; };
  it('every kind can be placed in every orientation', () => { for (const id of PART_IDS) PARTS[id].orients.forEach((_, o) => expect(canPlace(flat(), [], { type: id, gx: 10, gy: 10, o }), id).toBe(true)); });
  it('conveyor carries, both ways', () => { const a = one(part('conveyor', 8, 5), 9.5, 6.6, 14), b = one(part('conveyor', 8, 5, 1), 9.5, 6.6, 14); expect(a.r.x).toBeGreaterThan(10.2); expect(b.r.x).toBeLessThan(8.8); });
  it('spring throws up and sideways', () => { expect(top(one(part('spring', 8, 5), 8.5, 7, 60).trail)).toBeGreaterThan(11); expect(one(part('spring', 8, 5, 3), 9.6, 5.6, 25, () => [-1, 0, 0]).r.x).toBeGreaterThan(11); });
  it('sticky pad slows down', () => expect(one(part('sticky', 8, 5), 8.4, 6.6, 20, right).r.x).toBeLessThan(9.6));
  it('ladder can be climbed and stood on', () => { const q = one(part('ladder', 8, 5), 8.5, 5.6, 90, (_, i) => [0, i < 60 ? 1 : 0, 0]); expect(q.r.y).toBeCloseTo(8.6, 1); });
  it.each([['spikes', 8.8, 8], ['saw', 9, 9], ['hole', 9, 8]] as const)('%s ends the run and credits the owner', (id, x, y) => { const q = one(part(id, 8, 5), x, y, 120); expect(q.died?.cause).toBe(id); expect(q.died?.by).toBe(9); });
  it('barbed wire lets you through if you hurry', () => { const wire = () => part('wire', 8, 5); expect(one(wire(), 6, 5.6, 100, right).died).toBeUndefined(); expect(one(wire(), 9, 5.6, 140).died?.cause).toBe('wire'); });
  it('wrecking ball hits below, not beside', () => { expect(one(part('pendulum', 8, 9), 8.5, 5.6, 200).died?.cause).toBe('pendulum'); expect(one(part('pendulum', 8, 9), 14, 5.6, 200).died).toBeUndefined(); });
  it('glove pushes but does not kill', () => { const q = one(part('glove', 8, 5), 10, 5.6, 40); expect(q.r.x).toBeGreaterThan(13); expect(q.died).toBeUndefined(); });
  it('glove gets the credit for a fall', () => { const q = one(part('glove', 16, 5), 18, 5.6, 200); expect(q.died?.cause).toBe('fall'); expect(q.died?.by).toBe(9); });
  it('crossbow hits far away, a wall stops it', () => { const bow = part('crossbow', 4, 5); expect(one(bow, 15, 5.6, 400).died?.cause).toBe('crossbow'); const w = new World(flat(), [bow, part('plank', 10, 5, 1)]); expect(run(w, at(w, 15), 400, idle).died).toBeUndefined(); });
  it('flame and laser have a safe moment', () => {
    for (const [id, x] of [['flame', 10.5], ['laser', 10]] as const) { let safe = 0, burnt = 0; for (let t = 0; t < 170; t += 5) { const w = new World(flat(), [part(id, 8, 5)]), r = at(w, x); r.tick = t; if (run(w, r, 1, idle).died) burnt++; else safe++; } expect(safe, id).toBeGreaterThan(8); expect(burnt, id).toBeGreaterThan(8); }
  });
  it('fan lifts and pushes', () => { expect(top(one(part('fan', 8, 5, 1), 9, 6.7, 90).trail)).toBeGreaterThan(9.5); expect(one(part('fan', 6, 5), 8, 5.6, 60).r.x).toBeGreaterThan(11.5); });
  it('fan slows you down but does not stop you', () => { const q = one(part('fan', 14, 5, 2), 5, 5.6, 150, right); expect(q.r.x).toBeGreaterThan(13); expect(q.trail[60]!.x).toBeLessThan(12); });
  it('tnt blows up neighbours after the fuse, but not an i-beam', () => {
    const tnt = part('tnt', 8, 5), plank = part('plank', 9, 5), beam = part('ibeam', 6, 7), w = new World(flat(), [tnt, plank, beam]), r = at(w, 8.5, 6.65); const q = run(w, r, FX.tntFuse + 8, idle);
    expect(q.died?.cause).toBe('tnt'); expect(w.byId.get(plank.id)!.gone).toBeLessThan(Infinity); expect(w.byId.get(beam.id)!.gone).toBe(Infinity);
  });
  it('one barrel sets off the next, in any message order', () => {
    const mk = () => [part('tnt', 8, 5), part('tnt', 10, 5), part('plank', 11, 5)], p = mk(), a = new World(flat(), p), b = new World(flat(), p);
    a.trigger(p[0]!.id, 10); b.trigger(p[1]!.id, 30); b.trigger(p[0]!.id, 10); b.trigger(p[1]!.id, 30);
    expect(a.byId.get(p[2]!.id)!.gone).toBe(10 + FX.tntFuse + 9); expect(b.byId.get(p[2]!.id)!.gone).toBeLessThan(Infinity);
  });
  it('dishes connect both ways', () => { const a = part('dish', 8, 5), b = part('dish', 15, 9); a.link = b.id; b.link = a.id; const w = new World(flat(), [a, b]), r = at(w, 7); run(w, r, 20, right); expect(r.x).toBeGreaterThan(14); });
  it('gate holds on red and drops on green', () => { const q = one(part('gate', 8, 8), 11, 9.8, 400); const ys = q.trail.map((p) => p.y); expect(ys.some((y) => y > 8.9)).toBe(true); expect(q.r.y).toBeLessThan(6); });
  it('crane grabs, carries and lets go', () => { const w = new World(flat(), [part('crane', 6, 11)]), r = at(w, 9, 7.6); let held = 0; const xs: number[] = []; for (let i = 0; i < 400; i++) { run(w, r, 1, () => [0, 0, held === 0 && i % 30 < 2 ? 1 : 0]); if (r.held) { held++; xs.push(r.x); } } expect(held).toBeGreaterThan(60); expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(2); run(w, r, 3, (_, i) => [0, 0, i ? 1 : 0]); expect(r.held).toBe(0); });
  it('terminal brings you back once', () => { const w = new World(flat(), [part('terminal', 8, 5)]), r = at(w, 7); const { ev } = run(w, r, 400, right); expect(ev.filter((e) => e.k === 'back').length).toBe(1); expect(ev.filter((e) => e.k === 'die').length).toBe(2); expect(r.st).toBe(ST.DEAD); });
  it('coin is carried and dropped', () => { const c = part('coin', 8, 5), w = new World(flat(), [c]), r = at(w, 7); run(w, r, 20, right); expect(w.coins.get(c.id)).toBe(1); run(w, r, 160, right); expect(w.coins.size).toBe(0); });
});

describe('new parts', () => {
  const alone = (id: Parameters<typeof part>[0], x: number, y: number, o = 0) => { const p = part(id, x, y, o); return { p, w: new World(flat(), [p]) }; };
  /** For how many of the ticks in one cycle somebody standing at x, y is hit. */
  const hot = (id: Parameters<typeof part>[0], gx: number, gy: number, period: number, x: number, y: number) => { let n = 0; for (let t = 0; t < period; t += 3) { const { w } = alone(id, gx, gy), r = at(w, x, y); r.tick = t; if (run(w, r, 1, idle).died) n += 3; } return n; };
  it('car and steps are solid', () => {
    const c = at(alone('cube', 8, 5).w, 9, 8); run(alone('cube', 8, 5).w, c, 60, idle); expect(c.y).toBeCloseTo(7.6, 2);
    const { w } = alone('stairs', 8, 5), low = at(w, 8.4, 9), high = at(w, 9.6, 9); run(w, low, 60, idle); run(w, high, 60, idle); expect(low.y).toBeCloseTo(6.6, 2); expect(high.y).toBeCloseTo(7.6, 2);
  });
  it('grate falls after a moment, and is back for the next race', () => {
    const { p, w } = alone('grate', 21, 4), r = at(w, 22, 5.6), { ev } = run(w, r, 30, idle); expect(ev.some((e) => e.k === 'trig')).toBe(true); expect(r.y).toBeCloseTo(5.6, 2);
    run(w, r, 30, idle); expect(r.y).toBeLessThan(5); expect(w.broken(p.id)).toBe(false); w.reset(); expect(w.byId.get(p.id)!.gone).toBe(Infinity);
  });
  it('TNT breaks a grate for good', () => { const g = part('grate', 8, 5), t = part('tnt', 11, 5), w = new World(flat(), [g, t]); w.trigger(g.id, 100); w.trigger(t.id, 10); expect(w.byId.get(g.id)!.gone).toBe(10 + FX.tntFuse); expect(w.broken(g.id)).toBe(true); });
  it('trapdoor holds, opens and closes again', () => { const { w } = alone('hatch', 8, 8), r = at(w, 9.5, 9.6), { trail } = run(w, r, FX.hatchPeriod, idle); expect(trail.some((q) => q.y < 7)).toBe(true); let holds = 0; for (let t = 0; t < FX.hatchPeriod; t += 5) { const q = at(w, 9.5, 9.6); q.tick = t; run(w, q, 2, idle); if (q.ground) holds += 5; } expect(holds).toBeGreaterThan(130); expect(holds).toBeLessThan(170); });
  it('grease has no grip', () => { const stop = (id: 'grease' | 'plank') => { const { w } = alone(id, 8, 5), r = at(w, 8.2, 6.6); r.vx = 8; run(w, r, 20, idle); return r.x; }; expect(stop('grease')).toBeGreaterThan(stop('plank') + 1); });
  it('press crushes below itself for a short time only', () => { const n = hot('press', 8, 8, FX.pressPeriod, 9, 5.6); expect(n).toBeGreaterThan(12); expect(n).toBeLessThan(40); expect(hot('press', 8, 8, FX.pressPeriod, 11, 5.6)).toBe(0); });
  it('press stops at what is below it, and can be turned', () => {
    const p = part('press', 8, 9), k = part('ibeam', 7, 7), w = new World(flat(), [p, k]); for (let t = 0; t < FX.pressPeriod; t += 2) { const r = at(w, 9, 5.6); r.tick = t; expect(run(w, r, 1, idle).died).toBeUndefined(); }
    const side = part('press', 8, 5, 1), v = new World(flat(), [side]); let hit = 0; for (let t = 0; t < FX.pressPeriod; t += 2) { const r = at(v, 10.4, 5.8); r.tick = t; if (run(v, r, 1, idle).died) hit++; } expect(hit).toBeGreaterThan(5);
  });
  it('coil and flail leave time to pass', () => { const a = hot('tesla', 8, 5, FX.teslaPeriod, 9.9, 5.6), b = hot('flail', 8, 8, FX.flailPeriod, 8.5, 5.6); expect(a).toBeGreaterThan(30); expect(a).toBeLessThan(60); expect(b).toBeGreaterThan(8); expect(b).toBeLessThan(60); expect(hot('tesla', 8, 5, FX.teslaPeriod, 12, 5.6)).toBe(0); });
  it('jaw trap gets a walker, not a sprinter', () => { const go = (f: typeof walk) => { const { w } = alone('snap', 8, 5), r = at(w, 4); return run(w, r, 80, f).died?.cause; }; expect(go(walk)).toBe('snap'); expect(go(right)).toBeUndefined(); });
  it('bumper throws you back the way you came', () => { const { w } = alone('bumper', 8, 5), r = at(w, 6), { ev, trail } = run(w, r, 40, right); expect(ev.some((e) => e.k === 'spring')).toBe(true); expect(Math.max(...trail.map((q) => q.x))).toBeLessThan(8.6); const v = alone('bumper', 8, 5).w, q = at(v, 8.5, 8); q.ground = 0; expect(top(run(v, q, 60, idle).trail.slice(20))).toBeGreaterThan(8); });
});

describe('bombs', () => {
  it('go anywhere on the grid and take what they touch, dishes in pairs', () => {
    const a = part('dish', 8, 5), b = part('dish', 15, 9), k = part('ibeam', 10, 7), far = part('plank', 20, 10); a.link = b.id; b.link = a.id; const all = [a, b, k, far];
    expect(canPlace(flat(), all, { type: 'bomb', gx: 8, gy: 5, o: 0 })).toBe(true); expect(canPlace(flat(), all, { type: 'bigbomb', gx: 38, gy: 5, o: 0 })).toBe(false);
    expect(blasted(all, { type: 'bomb', gx: 8, gy: 5, o: 0 }).map((p) => p.id)).toEqual([a.id, b.id]); expect(blasted(all, { type: 'bigbomb', gx: 9, gy: 6, o: 0 })).toEqual([k]); expect(blasted(all, { type: 'bomb', gx: 1, gy: 20, o: 0 })).toEqual([]);
  });
});
