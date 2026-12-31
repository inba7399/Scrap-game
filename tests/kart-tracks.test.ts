/** The seven tracks: is everything on the road, can every jump be made, is there always a way past, do the branches join? */
import { describe, expect, test } from 'vitest';
import { Bot } from '../shared/kart/bot.ts';
import { newSpot, SURF_ROUGH } from '../shared/kart/track.ts';
import { jumps, lanes, onRoad, open, shape } from '../shared/kart/tracks/check.ts';
import { LAPS, TRACKS, trackOf } from '../shared/kart/tracks/index.ts';
import { complaints, evenly, L, lap, R, S } from '../shared/kart/tracks/turtle.ts';
import { type KartEvent } from '../shared/kart/types.ts';
import { World } from '../shared/kart/world.ts';

test('every named place exists', () => { expect(complaints).toEqual([]); expect(TRACKS.map((t) => t.id)).toEqual(['meadow', 'play', 'piano', 'kitchen', 'clock', 'lab', 'attic']); expect(new Set(TRACKS.map((t) => t.name)).size).toBe(7); });
test('all tracks together have their short cuts', () => { expect(TRACKS.reduce((a, t) => a + (t.branches?.length ?? 0), 0)).toBeGreaterThanOrEqual(3); });

for (const def of TRACKS) describe(def.id, () => {
  const t = trackOf(def.id), r = t.road, turned = (a: number, b: number) => { let q = 0; for (let i = Math.floor(a / r.step); i <= b / r.step; i++) q += Math.abs(r.bend[r.wrap(i)]!) * r.step; return (q * 180) / Math.PI; };
  test('the layout is sound', () => { expect(shape(t)).toEqual([]); });
  test('it is big, wide and hilly', () => {
    expect(t.length).toBeGreaterThan(900); expect(t.length).toBeLessThan(1300); expect(2 * Math.min(...r.half)).toBeGreaterThanOrEqual(9.9); expect(2 * Math.max(...r.half)).toBeLessThanOrEqual(14.1); expect(Math.max(...r.y) - Math.min(...r.y)).toBeGreaterThan(6);
    // Everything in a snapshot has to fit into its bytes.
    expect(t.boxes.length + t.buttons.length).toBeLessThan(200); expect(def.hazards?.length ?? 0).toBeLessThanOrEqual(4);
  });
  test('a sweeping bend for a long drift', () => {
    let best = 0, run = 0, dir = 0; for (let i = 0; i < 2 * r.n; i++) { const b = r.bend[i % r.n]!, k = Math.abs(b) > 1 / 60 ? Math.sign(b) : 0; run = k && k === dir ? run + Math.abs(b) * r.step : 0; dir = k; best = Math.max(best, run); } expect((best * 180) / Math.PI).toBeGreaterThan(90);
  });
  test('the start is straight, and the first boxes come later', () => { expect(turned(0, 45)).toBeLessThan(5); expect(turned(t.length - 24, t.length)).toBeLessThan(5); for (let i = 0; i < 40; i++) expect(2 * r.half[i]!).toBeGreaterThanOrEqual(13); for (const b of def.boxes) if (!b.path) expect(r.sOf(b.u)).toBeGreaterThan(145); });
  test('boxes, buttons and pads lie on the road, and the rows are spread', () => {
    for (const b of t.boxes) expect(onRoad(t, b.x, b.y, b.z, 1), `box at ${b.x.toFixed(0)}, ${b.z.toFixed(0)}`).toBe(true); for (const b of t.buttons) expect(onRoad(t, b.x, b.y, b.z), `button at ${b.x.toFixed(0)}, ${b.z.toFixed(0)}`).toBe(true);
    expect(def.boxes.length).toBeGreaterThanOrEqual(3); expect(def.boxes.length).toBeLessThanOrEqual(4); expect(def.pads!.length).toBeGreaterThanOrEqual(3); expect(def.pads!.length).toBeLessThanOrEqual(7);
    for (const q of t.pads) { const p = t.paths[q.path]!, h = p.half[p.wrap(Math.round((q.s0 + q.s1) / 2 / p.step))]!; expect(q.d0).toBeGreaterThan(-h); expect(q.d1).toBeLessThan(h); expect(p.closed || (q.s0 > 0 && q.s1 < p.length)).toBe(true); }
    const rows = def.boxes.map((b) => r.sOf(b.u)).sort((a, b) => a - b); rows.forEach((s, i) => { const next = i + 1 < rows.length ? rows[i + 1]! : rows[0]! + t.length; expect(next - s).toBeGreaterThan(90); });
  });
  test('every jump carries, also a slow kart, and the road behind it is straight for a while', () => {
    for (const j of jumps(t)) expect(j.land, `jump at ${j.a.toFixed(0)}`).toBeGreaterThan(0.8); for (const j of jumps(t, 25)) { expect(j.land).toBeGreaterThan(3); expect(turned(j.b, j.b + 14)).toBeLessThan(12); }
    for (const p of t.paths) for (const g of p.def.gaps ?? []) expect((p.def.ramps ?? []).some((q) => Math.abs(p.sOf(q.u) - p.sOf(g.from)) < 1), 'a ramp before the hole').toBe(true);
  });
  test('moving things reach the road, and there is always a way past', () => { const all = lanes(t); expect(new Set(all.flatMap((q) => q.models)).size).toBe(new Set((def.hazards ?? []).map((h) => h.model)).size); for (const q of all) { expect(q.free, `${q.models.join(' ')} at u ${q.u.toFixed(1)}: free lane in kart widths`).toBeGreaterThan(1.5); expect(q.n).toBeGreaterThan(0.05); } });
  test('a branch leaves the road and comes back without a step', () => {
    for (const b of t.paths.slice(1)) {
      const s = newSpot(), seen: number[] = []; let path = 0, i = Math.floor(b.from / r.step), y = r.point(b.from, 0).y;
      const go = (x: number, h: number, z: number) => { t.probe(x, h, z, path, i, s); if (s.path !== path) seen.push(s.path); path = s.path; i = s.i; expect(s.on, `on the road at ${x.toFixed(0)}, ${z.toFixed(0)}`).toBeLessThan(2); expect(Math.abs(s.y - y), `step at ${x.toFixed(0)}, ${z.toFixed(0)}`).toBeLessThan(0.45); y = s.y; };
      for (let q = -12; q < 0; q += 0.4) { const p = r.point(b.from + q, 0); y = p.y; i = Math.floor((b.from + q + t.length) / r.step) % r.n; } i = Math.floor(b.from / r.step);
      for (let q = 0.6; q < b.length - 0.6; q += 0.4) { const p = b.point(q, 0); go(p.x, y, p.z); } for (let q = 0; q < 12; q += 0.4) { const p = r.point(b.to + q, 0); go(p.x, y, p.z); }
      expect(seen, 'main road, branch, main road').toEqual([b.index, 0]);
      const main = b.to - b.from, soft = b.surf.includes(SURF_ROUGH); expect(b.length).toBeLessThan(main - (soft ? 25 : 8)); expect(2 * Math.min(...b.half)).toBeGreaterThanOrEqual(5.4);
    }
  });
  test('six bots race it: nobody gets stuck, laps take as long as they should', () => {
    const w = new World(t, { entries: [1, 2, 3, 4, 5, 6].map((n) => ({ id: n, racer: n - 1, kart: n - 1 })), speed: 1, items: true, laps: 3, seed: 5 }), bots = w.karts.map((k) => new Bot(0.35 + 0.12 * (k.id - 1), k.id)), ev: KartEvent[] = [];
    for (let i = 0; i < 60 * 260 && !w.over; i++) { w.step(w.karts.map((k, n) => bots[n]!.think(w, k, n))); for (const e of w.events) if (e.k === 'lap' || e.k === 'fall') ev.push(e); }
    expect(w.over).toBe(true); const laps = ev.filter((e) => e.k === 'lap').map((e) => e.time / 60).sort((a, b) => a - b); expect(laps.length).toBe(18); expect(laps[9]!).toBeGreaterThan(36); expect(laps[9]!).toBeLessThan(56); expect(ev.filter((e) => e.k === 'fall').length).toBeLessThan(8);
  });
});
test('the open edges are where they belong', () => { for (const id of ['meadow', 'play']) { expect(open(trackOf(id))).toBe(0); expect(trackOf(id).def.road.gaps ?? []).toEqual([]); } for (const id of ['piano', 'clock', 'lab', 'attic']) expect(open(trackOf(id))).toBeGreaterThan(0.05); });

test('drawing with pieces: laps close, places are found, wrong places are pulled back and reported', () => {
  const l = lap({ yaw: 90, w: 12 }, [S('a', 60, { y: 0 }), L('b', 30, 90, { y: 4 }), S('c', 50, { flex: true }), L('d', 20, 90), S('e', 60, { flex: true }), L('f', 30, 90), S('g', 50, { flex: true }), L('h', 25, 90, { y: 0 })]);
  expect(l.at('a')).toBe(0); const [x, y, z] = l.place('a', 20, 3, 1); expect(x).toBeCloseTo(20, 1); expect(z).toBeCloseTo(3, 1); expect(y).toBeCloseTo(1, 1); expect(l.span('b', 'c').from).toBe(l.at('b')); expect(l.yaw('b', 0)).toBeCloseTo(90, 5);
  const n = complaints.length; expect(l.at('a', 90)).toBe(l.at('b')); expect(l.at('nowhere', 5)).toBe(l.at('a', 5)); expect(complaints.length).toBe(n + 2); complaints.length = n;
  const P = evenly([[0, 0, 0], [10, 0, 0], [10, 0, 10], [0, 0, 10]], 16); P.forEach((p, i) => { const q = P[(i + 1) % 16]!; expect(Math.hypot(p[0] - q[0], p[2] - q[2])).toBeCloseTo(2.5, 1); });
  expect(Object.keys(LAPS).sort()).toEqual(TRACKS.map((t) => t.id).sort());
});
