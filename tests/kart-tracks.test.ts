/** The tracks: does everything fit into its room, can every jump be made, is there always a way past, and do the secret ways keep their promises? */
import { describe, expect, test } from 'vitest';
import { Bot } from '../shared/kart/bot.ts';
import { steerTo } from '../shared/kart/drive.ts';
import { newSpot } from '../shared/kart/track.ts';
import { bumps, crossings, gain, jumps, lanes, onRoad, shape, shuts, trip } from '../shared/kart/tracks/check.ts';
import { C, complaints, evenly, O, route, W, way } from '../shared/kart/tracks/draw.ts';
import { LAPS, TRACKS, trackOf, WAYS } from '../shared/kart/tracks/index.ts';
import { PROPS } from '../shared/kart/tracks/rooms.ts';
import { CLASSES, GO_TICK, KEY, type KartEvent } from '../shared/kart/types.ts';
import { World } from '../shared/kart/world.ts';

test('every named place exists', () => { expect(complaints).toEqual([]); expect(new Set(TRACKS.map((t) => t.id)).size).toBe(TRACKS.length); expect(Object.keys(LAPS)).toEqual(TRACKS.map((t) => t.id)); });

for (const def of TRACKS) describe(def.id, () => {
  const t = trackOf(def.id), r = t.road, turned = (a: number, b: number) => { let q = 0; for (let i = Math.floor(a / r.step); i <= b / r.step; i++) q += Math.abs(r.bend[r.wrap(i)]!) * r.step; return (q * 180) / Math.PI; };
  test('the layout is sound', () => { expect(shape(t)).toEqual([]); });
  test('roads keep clear of each other', () => { expect(crossings(t)).toEqual([]); });
  test('the furniture and the walls are not in the way', () => { expect(bumps(t)).toEqual([]); });
  test('length, width, number of things', () => {
    expect(t.length).toBeGreaterThan(900); expect(t.length).toBeLessThan(1420); expect(2 * Math.min(...r.half)).toBeGreaterThanOrEqual(8); expect(2 * Math.max(...r.half)).toBeLessThanOrEqual(14.1);
    // Everything in a snapshot has to fit into its bytes.
    expect(t.boxes.length).toBeLessThan(100); expect(t.buttons.length).toBeLessThan(200); expect(def.hazards!.length).toBeGreaterThan(0);
  });
  test('the start is straight and wide, and the first bubbles come later', () => { expect(turned(0, 45)).toBeLessThan(5); expect(turned(t.length - 24, t.length)).toBeLessThan(5); for (let i = -24; i < 40; i++) expect(2 * r.half[r.wrap(i)]!).toBeGreaterThanOrEqual(12.9); for (const b of def.boxes) if (!b.path) expect(r.sOf(b.u)).toBeGreaterThan(140); });
  test('nothing is dull: no straight longer than five seconds, something for a drift', () => {
    let run = 0, most = 0, drift = 0, best = 0; for (let i = 0; i < 2 * r.n; i++) { const b = Math.abs(r.bend[i % r.n]!), busy = b > 1 / 90 || Math.abs(r.ty[i % r.n]!) > 0.17 || r.loop[i % r.n] || r.gap[i % r.n]; run = busy ? 0 : run + r.step; most = Math.max(most, run); drift = b > 1 / 48 ? drift + b * r.step : 0; best = Math.max(best, drift); }
    expect(most).toBeLessThan(165); expect((best * 180) / Math.PI).toBeGreaterThan(80);
  });
  test('bubbles, discs and pads lie on the road, and the rows are spread', () => {
    for (const b of t.boxes) expect(onRoad(t, b.x, b.y, b.z, 1), `bubble at ${b.x.toFixed(0)}, ${b.z.toFixed(0)}`).toBe(true); for (const b of t.buttons) expect(onRoad(t, b.x, b.y, b.z), `disc at ${b.x.toFixed(0)}, ${b.z.toFixed(0)}`).toBe(true);
    for (const q of t.pads) { const p = t.paths[q.path]!, h = p.half[p.wrap(Math.round((q.s0 + q.s1) / 2 / p.step))]!; expect(q.d0).toBeGreaterThan(-h); expect(q.d1).toBeLessThan(h); expect(p.closed || (q.s0 > 0 && q.s1 < p.length)).toBe(true); }
    const rows = def.boxes.filter((b) => !b.path).map((b) => r.sOf(b.u)).sort((a, b) => a - b); expect(rows.length).toBeGreaterThanOrEqual(3); rows.forEach((s, i) => { const next = i + 1 < rows.length ? rows[i + 1]! : rows[0]! + t.length; expect(next - s).toBeGreaterThan(90); });
  });
  test('wheels or arrows before every loop, a straight before and behind it, nothing else near', () => {
    for (const p of t.paths) for (const l of p.loops) {
      const pads = def.pads!.filter((q) => (q.path ?? 0) === p.index).map((q) => l.a - p.sOf(q.u)); expect(pads.some((d) => d >= 15 && d < 75) || p.loops.some((o) => o !== l && l.a - o.b > 0 && l.a - o.b < 30), `loop at ${l.a.toFixed(0)}`).toBe(true);
      for (const q of def.branches!) for (const u of [q.from, q.to]) if (!p.index) { const s = r.sOf(u); expect(s < l.a - 28 || s > l.b + 26, `fork at ${s.toFixed(0)} near the loop`).toBe(true); }
      for (const g of [...p.def.gaps ?? []].map((g) => p.sOf(g.from))) expect(g < l.a - 30 || g > l.b + 30).toBe(true);
    }
  });
  test('every jump carries, also a slow car, and the road behind it is straight for a while', () => {
    for (const j of jumps(t)) { const p = t.paths[j.path]!; expect((p.def.ramps ?? []).some((q) => Math.abs(p.sOf(q.u) - j.a) < 1), 'a ramp before the hole').toBe(true); if (j.path && def.branches![j.path - 1]!.boost) { expect(j.land, 'not without a boost').toBeLessThan(0); expect(jumps(t, 1.3 * 21).find((q) => q.path === j.path)!.land, 'with a boost, also in the slowest class').toBeGreaterThan(0.3); continue; } expect(j.land, `jump at ${j.a.toFixed(0)}`).toBeGreaterThan(1); }
    for (const j of jumps(t, 25)) if (!j.path) { expect(j.land).toBeGreaterThan(3); expect(turned(j.b, j.b + 14)).toBeLessThan(12); }
  });
  test('there is always a way past the moving things', () => { for (const q of lanes(t)) { expect(q.free, `${q.models.join(' ')} at u ${q.u.toFixed(1)}: free lane in car widths`).toBeGreaterThan(1.5); expect(q.n).toBeGreaterThan(0.02); } for (const q of shuts(t)) expect(q.open, q.model).toBeGreaterThan(0.5); });
  test('ways: two short ones, one long one, one hidden', () => { const B = def.branches!; expect(B.filter((b) => b.kind === 'short').length).toBeGreaterThanOrEqual(2); expect(B.some((b) => b.kind === 'long')).toBe(true); expect(B.some((b) => b.hidden)).toBe(true); expect(Object.values(WAYS[def.id]!).map((w) => w.def)).toEqual(B); });
  test('a hidden way gives itself away: a light in its mouth, and discs that turn off the road', () => {
    t.paths.slice(1).forEach((b, i) => { if (!def.branches![i]!.hidden) return; const near = (x: number, z: number, most: number) => { let d = 1e9; for (let s = 0; s < most; s++) { const p = b.point(s, 0); d = Math.min(d, Math.hypot(p.x - x, p.z - z)); } return d; };
      expect(PROPS[def.id]!.some((q) => q.glow && near(q.x, q.z, 60) < 9), `way ${i + 1}: light`).toBe(true); expect(def.buttons!.some((q) => q.path === i + 1 && b.sOf(q.u) < 10 && q.n * (q.step ?? 4) > 20), `way ${i + 1}: discs`).toBe(true); });
  });
  test('a way leaves the road and comes back without a step', () => {
    for (const b of t.paths.slice(1)) {
      const s = newSpot(), seen: number[] = []; let path = 0, i = Math.floor(b.from / r.step) % r.n, y = r.point(b.from, 0).y;
      const go = (x: number, h: number, z: number, gap: boolean) => { t.probe(x, h, z, path, i, s); if (s.path !== path) seen.push(s.path); path = s.path; i = s.i; if (!gap) { expect(s.on, `way ${b.index}: on the road at ${x.toFixed(0)}, ${z.toFixed(0)}`).toBeLessThan(2); expect(Math.abs(s.y - y), `way ${b.index}: step at ${x.toFixed(0)}, ${z.toFixed(0)}`).toBeLessThan(0.45); } y = s.y; };
      for (let q = 0.6, off = 0; q < b.length - 0.6; q += 0.4) { const p = b.point(q, 0), k = b.wrap(Math.round(q / b.step)); off = b.gap[k] || b.gap[k + 1] || b.gap[k + 2] || b.loop[k] ? 4 : off - 1; go(p.x, off > 0 ? p.y : y, p.z, off > 0); } for (let q = 0; q < 12; q += 0.4) { const p = r.point(b.to + q, 0); go(p.x, y, p.z, false); }
      expect(seen.filter((q) => q === b.index).length, 'gets onto the way').toBeGreaterThan(0); expect(seen[seen.length - 1], 'and back').toBe(0); expect(2 * Math.min(...b.half)).toBeGreaterThanOrEqual(5.9);
    }
  });
  test('ways keep their promise', () => {
    for (const b of t.paths.slice(1)) {
      const q = def.branches![b.index - 1]!, g = gain(t, b.index), name = `way ${b.index} (${q.kind}) brings ${g.gain.toFixed(1)} s`; expect(g.main.fell, name).toBe(0);
      // A jump that only works with a boost may fail without one: it costs time and nothing else.
      if (q.boost) { const o = gain(t, b.index, { push: true }); expect(o.way.fell, name).toBe(0); expect(o.gain, name).toBeGreaterThan(1.3); expect(o.gain).toBeLessThan(5.5); expect(g.way.fell).toBeLessThan(2); continue; }
      expect(g.way.fell, name).toBe(0); expect(g.way.hit, name).toBeLessThan(4); const [lo, hi] = { short: [1.5, 5], long: [-6, -2], even: [-1, 1] }[q.kind] as [number, number]; expect(g.gain, name).toBeGreaterThanOrEqual(lo); expect(g.gain, name).toBeLessThanOrEqual(hi);
      const slow = trip(t, b.index, b.from - 75, b.to + 40, { speed: 0, foot: 0.6, v: 0.5 }); expect(slow.fell, `${name}: slow beginner`).toBe(0);
    }
  });
  test('a careful driver gets around', () => { const q = trip(t, 0, 60, t.length + 60); expect(q.fell).toBe(0); expect(q.hit).toBeLessThan(6); expect(q.time / 60).toBeGreaterThan(36); expect(q.time / 60).toBeLessThan(64); });
  test('six bots race it: nobody gets stuck', () => {
    const w = new World(t, { entries: [1, 2, 3, 4, 5, 6].map((n) => ({ id: n, paint: n - 1, car: n - 1 })), speed: 1, items: true, laps: 2, seed: 5 }), bots = w.karts.map((k) => new Bot(0.35 + 0.12 * (k.id - 1), k.id)), ev: KartEvent[] = [];
    for (let i = 0; i < 60 * 200 && !w.over; i++) { w.step(w.karts.map((k, n) => bots[n]!.think(w, k, n))); for (const e of w.events) if (e.k === 'lap' || e.k === 'fall') ev.push(e); }
    expect(w.over).toBe(true); const laps = ev.filter((e) => e.k === 'lap').map((e) => e.time / 60).sort((a, b) => a - b); expect(laps.length).toBe(12); expect(laps[6]!).toBeGreaterThan(32); expect(laps[6]!).toBeLessThan(66); expect(ev.filter((e) => e.k === 'fall').length).toBeLessThan(10);
  }, 60000);
});

test('a jump that needs a boost: the arrows before it carry every class across, and who misses them goes on along the main road', () => {
  for (const def of TRACKS) def.branches!.forEach((q, i) => { if (!q.boost) return; const t = trackOf(def.id), b = t.paths[i + 1]!, hole = Math.max(...b.def.gaps!.map((g) => b.sOf(g.to)));
    for (const speed of [0, 1, 2]) for (const aside of [0, 2.9]) {
      const w = new World(t, { entries: [{ id: 1, paint: 0, car: 3 }], speed, items: false, laps: 9, seed: 1 }), k = w.karts[0]!, v = 0.95 * CLASSES[speed]!.top, p = b.point(2, aside); w.tick = GO_TICK; t.probe(p.x, p.y, p.z, 0, Math.floor(b.from / t.road.step), w.spots[0]!); Object.assign(k, { x: p.x, y: p.y, z: p.z, yaw: p.yaw, vx: Math.sin(p.yaw) * v, vz: Math.cos(p.yaw) * v, speed: v, path: 0, i: w.spots[0]!.i, m: w.spots[0]!.m, back: Math.floor(w.spots[0]!.m), lap: 0 });
      let fell = false, over = false; for (let n = 0; n < 900 && !over && !(fell && !k.rescue); n++) { const s = w.spots[0]!, e = b.point(Math.min(b.length, (s.path ? s.s : Math.max(0, s.m - b.from)) + 14), aside); w.step([{ steer: Math.round(steerTo(k, e.x, e.z, 25) * 127), btn: KEY.GAS }]); fell ||= w.events.some((e) => e.k === 'fall'); over = w.spots[0]!.path === i + 1 && w.spots[0]!.s > hole + 8 && !!k.ground; }
      if (!aside) expect(over, `${def.id}, class ${speed}: over the arrows`).toBe(true); else { expect(over || fell).toBe(true); if (speed < 2) expect(fell, `${def.id}, class ${speed}: beside the arrows`).toBe(true); if (fell) expect(k.path, 'back on the main road').toBe(0); }
    } });
});

test('drawing with corners: laps close, places are found, wrong places are pulled back and reported', () => {
  const l = route({ w: 12 }, [W('a', 40, { y: 0 }), C('b', 100, 0, 30, { y: 4 }), W('c'), C('d', 100, -100, 20), W('e', 12), O('f', 10, 11), W('g'), C('h', 0, -111, 30), W('i'), C('j', 0, 0, 25), W('k')]);
  expect(l.at('a')).toBe(0); const s = l.place('a', 0), [x, y, z] = l.place('a', 20, 3, 1); expect(x - s[0]).toBeCloseTo(20, 1); expect(z).toBeCloseTo(3, 1); expect(y).toBeCloseTo(1, 1); expect(l.span('b', 'c').from).toBe(l.at('b')); expect(l.yaw('b', 0)).toBeCloseTo(90, 5); expect(l.loops.length).toBe(1); const a = l.pts[l.loops[0]!.k]!, b = l.pts[l.loops[0]!.k + 1]!; expect(Math.hypot(a[0] - b[0], a[2] - b[2])).toBeCloseTo(11, 1); expect(a[1]).toBeCloseTo(b[1], 1);
  const v = way(l, ['c', 10], ['i', 30], { w: 6, kind: 'short', edge: 'wall' }, []); expect(v.pts[0]!.slice(0, 1)).toEqual([l.pts[v.def.from]![0]]); expect(v.spot(0)[2]).toBeCloseTo(l.pts[v.def.from]![2], 1); expect(v.spot(-0.01)[0]).toBeCloseTo(l.pts[v.def.to]![0], 0);
  const n = complaints.length; expect(l.at('a', 90)).toBe(l.at('b')); expect(l.at('nowhere', 5)).toBe(l.at('a', 5)); expect(complaints.length).toBe(n + 2); complaints.length = n;
  const P = evenly([[0, 0, 0], [10, 0, 0], [10, 0, 10], [0, 0, 10]], 16); P.forEach((p, i) => { const q = P[(i + 1) % 16]!; expect(Math.hypot(p[0] - q[0], p[2] - q[2])).toBeCloseTo(2.5, 1); });
  expect(() => route({}, [W('a', 90), C('b', 50, 0, 30), C('c', 50, -60, 30), C('d', 0, -60, 30), C('e', 0, 0, 30), W('f')])).toThrow();
});
