import { describe, expect, test } from 'vitest';
import { below, CRANE, driftBend, frameOf, hold, PAY, RESCUE, TIERS, turnRadius } from '../shared/kart/drive.ts';
import { newFrame, Track, type TrackDef } from '../shared/kart/track.ts';
import { CLASSES, GO_TICK, HZ, CARS, KEY, type KartEvent, type KartState } from '../shared/kart/types.ts';
import { World } from '../shared/kart/world.ts';
import { hit } from '../shared/kart/items.ts';
import { bowl, dice, looping, of, oval as ring, pilot, race, ROADS, run, set, spiral, ways } from './kart-help.ts';

const { GAS, BRAKE, DRIFT } = KEY, none = { boxes: [], name: '', world: 'garage' as const, place: '', about: '', laps: 3 };
/** A flat field, 400 wide. */
const FIELD = new Track({ ...none, id: 'field', floor: -20, road: { edge: 'open', lean: 0, pts: [[0, 0, 0, 400], [0, 0, 700], [600, 0, 1300], [1400, 0, 1300], [2000, 0, 700], [2000, 0, 0], [1400, 0, -600], [600, 0, -600]] } });
/** A ring with open edges. Its first side is straight, 500 long: x 0, z from 0, a point every 100. */
const oval = (over: Partial<TrackDef['road']> = {}, more: Partial<TrackDef> = {}) => new Track({ ...none, id: 'oval', floor: -15, road: { edge: 'open', lean: 0, pts: [[0, 0, -100, 12], [0, 0, 0], [0, 0, 100], [0, 0, 200], [0, 0, 300], [0, 0, 400], [80, 0, 480], [160, 0, 400], [160, 0, 0], [80, 0, -180]], ...over }, ...more });
/** Goes over itself, 8 units up, with open edges. */
const EIGHT = new Track({ ...none, id: 'eight', floor: -15, road: { edge: 'open', lean: 0, pts: [[0, 8, 0, 12], [0, 8, 60], [30, 6, 120], [90, 3, 120], [110, 0, 60], [60, 0, 20], [0, 0, 20], [-60, 0, 20], [-110, 0, -40], [-60, 4, -100], [0, 8, -60]] } });

const make = (t = FIELD, kart = 2, speed = 1, n = 1) => { const w = new World(t, { entries: Array.from({ length: n }, (_, i) => ({ id: i + 1, paint: i, car: kart })), speed, items: false, laps: 3, seed: 1 }); w.tick = GO_TICK; return w; };
const kart = (w: World) => w.karts[0]!, go = (w: World, ticks: number, steer: number, btn: number, see?: (e: KartEvent, i: number) => void) => { for (let i = 0; i < ticks; i++) { w.step([{ steer, btn }]); if (see) for (const e of w.events) see(e, i); } return w; };
const running = (t = FIELD, k = 2, c = 1) => go(make(t, k, c), 420, 0, GAS);
/** Distance along the ring of a place on its straight side. */
const Z = (t: Track, z: number) => t.road.sOf(1) + z;
/** Puts a kart somewhere on the road, at a speed along it. */
const place = (w: World, s: number, d: number, v: number, up = 0) => { const k = kart(w), p = w.track.road.point(s, d); Object.assign(k, { x: p.x, y: p.y + up, z: p.z, yaw: p.yaw, vx: Math.sin(p.yaw) * v, vz: Math.cos(p.yaw) * v, vy: 0, speed: v, ground: up ? 0 : 1, path: 0, i: w.track.road.wrap(Math.floor(s / w.track.road.step)), back: Math.floor(s) }); w.track.probe(k.x, k.y, k.z, 0, k.i, w.spots[0]!); return k; };
const radius = (w: World, steer: number, btn: number) => { const k = kart(w); go(w, 90, steer, btn); let len = 0, turned = 0, h = Math.atan2(k.vx, k.vz); for (let i = 0; i < 60; i++) { go(w, 1, steer, btn); const q = Math.atan2(k.vx, k.vz); let e = q - h; e -= Math.round(e / (2 * Math.PI)) * 2 * Math.PI; turned += e; h = q; len += Math.hypot(k.vx, k.vz) / HZ; } return { r: len / Math.abs(turned), right: turned < 0 }; };

describe('engine', () => {
  test.each([0, 1, 2])('class %i: its top speed, 90 %% of it after about 2.4 s', (c) => {
    const w = make(FIELD, 2, c), top = CLASSES[c]!.top; let t = 0; while (kart(w).speed < top * 0.9) { go(w, 1, 0, GAS); t++; } expect(t / HZ).toBeGreaterThan(1.8); expect(t / HZ).toBeLessThan(3.2);
    go(w, 400, 0, GAS); expect(kart(w).speed).toBeGreaterThan(top * 0.985); expect(kart(w).speed).toBeLessThan(top * 1.01);
  });
  test('karts differ a little: top speed by 5 %, the quick ones start faster; ten buttons are worth 6 %', () => {
    const v = CARS.map((_, i) => kart(running(FIELD, i)).speed), early = CARS.map((_, i) => kart(go(make(FIELD, i), 60, 0, GAS)).speed);
    CARS.forEach((q, i) => expect(v[i]! / 25).toBeCloseTo(1 + 0.012 * q.speed, 2)); expect(Math.max(...v) / Math.min(...v)).toBeLessThan(1.07); expect(early[4]!).toBeGreaterThan(early[7]! * 1.2);
    const w = running(); kart(w).buttons = 10; go(w, 300, 0, GAS); expect(kart(w).speed / 25).toBeCloseTo(1.06, 1);
  });
  test('rolls out, brakes within a second, then backs up', () => {
    const w = running(); go(w, 60, 0, 0); expect(kart(w).speed).toBeGreaterThan(15); expect(kart(w).speed).toBeLessThan(20);
    const b = running(); go(b, 58, 0, BRAKE); expect(kart(b).speed).toBeLessThan(0); go(b, 60, 0, BRAKE); expect(kart(b).speed).toBeLessThan(-6); expect(kart(b).speed).toBeGreaterThan(-10); go(b, 300, 0, 0); expect(kart(b).speed).toBe(0);
  });
  test('up costs a little, down gives a little', () => {
    const t = oval({ pts: [[0, 0, 0, 12], [0, 0, 60], [0, 14, 200], [0, 28, 340], [60, 30, 400], [120, 28, 340], [120, 14, 200], [120, 0, 60], [120, 0, 0], [60, 0, -60]] });
    const up = make(t); place(up, 90, 0, 25); go(up, 240, 0, GAS); const down = make(t); const m = t.road.sOf(5.3); place(down, m, 0, 25); go(down, 240, 0, GAS);
    expect(kart(up).speed).toBeGreaterThan(22); expect(kart(up).speed).toBeLessThan(24.4); expect(kart(down).speed).toBeGreaterThan(25.5); expect(kart(down).speed).toBeLessThan(28);
  });
  test('soft ground slows to about 55 %, not with a boost or the golden gear', () => {
    const t = oval({ surfaces: [{ from: 0.5, to: 5.2, kind: 'rough' }] }), v = (f: (k: KartState) => void) => { const w = make(t); const k = place(w, Z(t, 0), 0, 25); f(k); go(w, 150, 0, GAS); return k.speed; };
    expect(v(() => {}) / 25).toBeLessThan(0.62); expect(v(() => {}) / 25).toBeGreaterThan(0.5); expect(v((k) => { k.boost = 200; k.push = 1; }) / 25).toBeGreaterThan(1.3); expect(v((k) => { k.gold = 200; }) / 25).toBeGreaterThan(1.1);
  });
});

describe('steering', () => {
  test('radius about 24 at full speed, tighter when slow; right is right; half the wheel is half the bend', () => {
    const a = radius(running(), 127, GAS); expect(a.r).toBeGreaterThan(21); expect(a.r).toBeLessThan(26); expect(a.right).toBe(true); expect(radius(running(), -127, GAS).right).toBe(false);
    const half = radius(running(), 64, GAS); expect(half.r / a.r).toBeGreaterThan(1.85); expect(half.r / a.r).toBeLessThan(2.2); expect(turnRadius(8, 25)).toBeLessThan(8);
  });
  test('a key eases in and out, a small movement of a phone comes through at once', () => {
    const w = running(), k = kart(w); go(w, 5, 127, GAS); expect(k.steer).toBeLessThan(0.6); go(w, 10, 127, GAS); expect(k.steer).toBeGreaterThan(0.93); go(w, 9, 0, GAS); expect(k.steer).toBeLessThan(0.12);
    const p = running(); go(p, 6, 20, GAS); expect(kart(p).steer).toBeGreaterThan((20 / 127) * 0.9);
  });
  test('the kart slides a little, more on slippery ground, and a push from the side fades', () => {
    const slip = (w: World) => { const k = kart(w); let e = Math.atan2(k.vx, k.vz) - k.yaw; e -= Math.round(e / (2 * Math.PI)) * 2 * Math.PI; return Math.abs(e); };
    const w = running(); go(w, 60, 127, GAS); expect(slip(w)).toBeGreaterThan(0.05); expect(slip(w)).toBeLessThan(0.2);
    const t = oval({ surfaces: [{ from: 0.5, to: 5.2, kind: 'slick' }] }), s = make(t); place(s, Z(t, 20), -3, 25); go(s, 20, 127, GAS); const f = make(oval()); place(f, Z(t, 20), -3, 25); go(f, 20, 127, GAS); expect(slip(s)).toBeGreaterThan(slip(f) * 1.6);
    const b = running(), k = kart(b); k.vx += 8 * -Math.cos(k.yaw); k.vz += 8 * Math.sin(k.yaw); go(b, 3, 0, GAS); expect(slip(b)).toBeGreaterThan(0.12); go(b, 40, 0, GAS); expect(slip(b)).toBeLessThan(0.02);
  });
});

/** Hop and drift, and what happened: name -> tick. */
const slide = (steer: number, hold: number, ticks: number, w = running()) => { const at: Record<string, number> = {}; go(w, 20, steer, GAS | DRIFT, (e, i) => { at[e.k === 'tier' ? `tier${e.n}` : e.k] ??= i; }); go(w, ticks, hold, GAS | DRIFT, (e, i) => { at[e.k === 'tier' ? `tier${e.n}` : e.k] ??= i + 20; }); return { w, k: kart(w), at }; };
describe('drift', () => {
  test('a press hops, landing with the wheel held begins the drift; without the wheel nothing begins', () => {
    const { k, at } = slide(127, 127, 5); expect(at.hop).toBe(0); expect(at.drift).toBeGreaterThan(9); expect(at.drift).toBeLessThan(19); expect(k.drift).toBe(1); expect(slide(-127, -127, 5).k.drift).toBe(-1); expect(slide(0, 0, 40).k.drift).toBe(0);
  });
  test('the direction is locked, steering makes it tighter or wider', () => {
    const r = [127, 0, -127].map((s) => { const { w, k } = slide(127, s, 60), q = radius(w, s, GAS | DRIFT); expect(k.drift).toBe(1); expect(q.right).toBe(true); return q.r; });
    expect(r[0]!).toBeGreaterThan(11); expect(r[0]!).toBeLessThan(14.5); expect(r[1]!).toBeGreaterThan(15.5); expect(r[1]!).toBeLessThan(20); expect(r[2]!).toBeGreaterThan(30); expect(driftBend(1, 12, 25)).toBeGreaterThan(driftBend(1, 25, 25));
  });
  test('three tiers, sooner when steering in', () => {
    const a = slide(127, 127, 260).at, b = slide(127, 0, 260).at, sec = (q: number, from: number) => (q - from) / HZ;
    expect(sec(a.tier1!, a.drift!)).toBeCloseTo(0.6, 0); expect(sec(b.tier1!, b.drift!)).toBeLessThan(1); expect(sec(b.tier2!, b.drift!)).toBeGreaterThan(1.6); expect(sec(b.tier2!, b.drift!)).toBeLessThan(2.1); expect(sec(b.tier3!, b.drift!)).toBeLessThan(3.5); expect(a.tier3!).toBeLessThan(b.tier3! * 0.75); expect(TIERS[2]).toBeGreaterThan(TIERS[1]);
  });
  test.each([0, 1, 2])('release after tier %i + 1 gives its boost: faster by up to 35 %', (n) => {
    const { w, k } = slide(127, 0, TIERS[n]! + 6); expect(k.tier).toBe(n + 1); let by = ''; go(w, 1, 0, GAS, (e) => { if (e.k === 'boost') by = e.by; }); expect(by).toBe('drift'); let t = 1, v = 0; while (k.boost) { go(w, 1, 0, GAS); v = Math.max(v, k.speed); t++; }
    expect(Math.abs(t - PAY[n]![0])).toBeLessThan(2); expect(v).toBeGreaterThan(25 * 1.18); expect(v).toBeLessThan(25 * 1.36); go(w, 150, 0, GAS); expect(k.speed).toBeLessThan(26);
  });
  test('ends without a boost when hit, stopped or long on soft ground; the brake does no harm', () => {
    const { w, k } = slide(127, 0, 80); k.spin = 60; go(w, 1, 0, GAS | DRIFT); expect([k.drift, k.tier, k.boost]).toEqual([0, 0, 0]);
    const b = slide(127, 0, 80); go(b.w, 60, 0, GAS | DRIFT | BRAKE); expect(b.k.drift).toBe(0); expect(b.k.boost).toBe(0); expect(Number.isFinite(b.k.x + b.k.yaw)).toBe(true);
    const t = oval({ surfaces: [{ from: 1.5, to: 5.2, kind: 'rough' }] }), v = make(t); place(v, Z(t, 15), 4, 25); go(v, 20, -127, GAS | DRIFT); expect(kart(v).drift).toBe(-1); let n = 0; while (kart(v).drift && n < 200) { go(v, 1, 127, GAS | DRIFT); n++; } expect(n).toBeLessThan(100); expect(kart(v).boost).toBe(0);
  });
});

describe('boosts', () => {
  test('start: just right, good, too early, asleep', () => {
    const start = (from: number) => { const w = make(); w.tick = 0; let q = 9; for (let i = 1; i <= GO_TICK + 45; i++) go(w, 1, 0, i >= from ? GAS : 0, (e) => { if (e.k === 'start') q = e.q; }); return { q, v: kart(w).speed }; };
    const best = start(185), good = start(225), slow = start(GO_TICK + 1), early = start(60); expect([best.q, good.q, slow.q, early.q]).toEqual([2, 1, 0, -1]); expect(best.v).toBeGreaterThan(good.v); expect(good.v).toBeGreaterThan(slow.v + 3); expect(early.v).toBeLessThan(slow.v * 0.6);
  });
  test('a pad pushes once', () => {
    const t = oval({}, { pads: [{ u: 1.6, d: 0 }] }), w = make(t); place(w, Z(t, 20), 0, 25); let n = 0, v = 0; go(w, 90, 0, GAS, (e) => { if (e.k === 'boost' && e.by === 'pad') n++; if (e.k === 'boost') v = kart(w).speed; }); expect(n).toBe(1); expect(v).toBeLessThan(26); place(w, Z(t, 50), 0, 25); go(w, 40, 0, GAS); expect(kart(w).speed).toBeGreaterThan(31);
  });
  test('close behind another kart the air is easier, after a second and a half it pushes', () => {
    const w = make(FIELD, 2, 1, 2), [a, b] = w.karts as [KartState, KartState]; let at = 0; b.x = a.x - Math.sin(a.yaw) * 5; b.z = a.z - Math.cos(a.yaw) * 5; b.yaw = a.yaw; for (let i = 0; i < 400 && !at; i++) { w.step([{ steer: 0, btn: GAS }, { steer: 0, btn: GAS }]); if (w.events.some((e) => e.k === 'boost' && e.by === 'draft' && e.pid === 2)) at = i; } expect(at).toBeGreaterThan(80); expect(at).toBeLessThan(260);
  });
});

const hop = (len: number, h: number, gap: number) => oval({ ramps: [{ u: 2, len, h }], gaps: [{ from: 2.02, to: 2.02 + gap / 100 }] });
describe('air', () => {
  test('a ramp throws the kart over a gap, DRIFT on it is a trick with a boost on landing', () => {
    for (const btn of [GAS, GAS | DRIFT]) for (const late of [false, true]) {
      const w = make(hop(8, 1.6, 9)), k = place(w, Z(w.track, 60), 0, 25), ev: string[] = []; let high = 0, air = 0;
      for (let i = 0; i < 150; i++) { const press = late ? !k.ground && k.air >= 6 : k.z > 94; go(w, 1, 0, press ? btn : GAS, (e) => ev.push(e.k === 'boost' ? `boost ${e.by}` : e.k)); high = Math.max(high, k.y); air = Math.max(air, k.air); }
      expect(high).toBeGreaterThan(2); expect(air).toBeGreaterThan(25); expect(air).toBeLessThan(60); expect(k.ground).toBe(1); expect(ev).toContain('land'); expect(ev).not.toContain('fall'); expect(k.speed).toBeGreaterThan(23); expect(ev.filter((e) => e === 'trick').length).toBe(btn & DRIFT ? 1 : 0); expect(ev.includes('boost trick')).toBe((btn & DRIFT) > 0);
    }
  });
  test('stays on gentle crests, flies off sharp ones', () => {
    const over = (h: number, half: number) => { const w = make(oval({ pts: [[0, 0, -100, 12], [0, 0, 0], [0, 0, 60], [0, 0, 100 - half], [0, h, 100], [0, 0, 100 + half], [0, 0, 200], [0, 0, 300], [80, 0, 380], [160, 0, 300], [160, 0, 0], [80, 0, -180]] })), k = place(w, Z(w.track, 40), 0, 25); let air = 0; for (let i = 0; i < 240; i++) { go(w, 1, 0, GAS); air = Math.max(air, k.air); } return air; };
    expect(over(1.2, 30)).toBe(0); expect(over(5, 13)).toBeGreaterThan(8);
  });
  test('a blast from below lifts it although it stands on the road', () => { const w = running(), k = kart(w); k.vy = 9; let high = 0; for (let i = 0; i < 60; i++) { go(w, 1, 0, GAS); high = Math.max(high, k.y); } expect(high).toBeGreaterThan(0.9); expect(k.ground).toBe(1); });
  test('never sinks through a road, however fast', () => {
    for (const [id, t] of ROADS) {
      const w = make(t), p = t.road;
      for (let i = 0; i < p.n; i += 23) {
        if ([0, 10, 20, 30, 45].some((q) => p.gap[p.wrap(i + q)] || p.loop[p.wrap(i + q)])) continue; const k = place(w, i * p.step, p.half[i]! * 0.3 * (i % 2 ? 1 : -1), 45, 4 + (i % 9)); Object.assign(k, { vy: -45, rescue: 0, air: 0, hop: 0, boost: 0, drift: 0 }); let landed = -1;
        for (let q = 0; q < 24; q++) { go(w, 1, 0, GAS); const s = w.spots[0]!; if (k.ground && landed < 0) landed = q; if (s.on < 2) expect(k.y - s.y, `${id} sample ${i}`).toBeGreaterThan(-0.05); } expect(landed, `${id} sample ${i}`).toBeGreaterThanOrEqual(0); expect(landed).toBeLessThan(22); expect(k.rescue).toBe(0);
      }
    }
  });
  test('under a bridge it stays below, and from the bridge it falls onto the road below or is fetched', () => {
    const s = EIGHT.road.sOf(6), w = make(EIGHT), k = place(w, s - 25, 0, 25); for (let i = 0; i < 110; i++) { go(w, 1, 0, GAS); expect(k.y).toBeLessThan(2); } expect(k.rescue).toBe(0); expect(k.x).toBeLessThan(-10);
    const o = below(EIGHT, 0, 7, 20)!; expect(o.y).toBeLessThan(0.5); expect(below(EIGHT, 0, 9, 20)!.y).toBeGreaterThan(7);
    // Off the side of the bridge.
    const v = make(EIGHT), c = place(v, 12, 5, 12); c.vx = -9; c.vz = 5; let low = 9, seen = ''; for (let i = 0; i < 90; i++) { go(v, 1, 0, 0, (e) => { seen += e.k; }); if (!c.rescue) low = Math.min(low, c.y); } expect(low).toBeGreaterThan(-6.5); expect(c.ground || seen.includes('fall')).toBeTruthy();
  });
});

describe('the crane', () => {
  test('fetches a kart that fell off the edge: middle of the road, facing forward, safe', () => {
    const w = make(oval()), k = place(w, Z(w.track, 60), 4, 20); k.yaw -= 0.7; const ev: string[] = []; let fell = -1, back = -1; for (let i = 0; i < 300 && back < 0; i++) { go(w, 1, 0, GAS, (e) => ev.push(e.k)); if (fell < 0 && k.rescue) fell = i; if (fell >= 0 && !k.rescue) back = i; }
    expect(ev).toContain('fall'); expect(ev).toContain('rescue'); expect(back - fell).toBeGreaterThan(RESCUE - 4); expect(back - fell).toBeLessThan(RESCUE + 4); expect(CRANE).toBeLessThan(RESCUE); expect(k.ground).toBe(1); expect(Math.abs(k.d)).toBeLessThan(2); expect(Math.abs(k.yaw)).toBeLessThan(0.05); expect(k.safe).toBeGreaterThan(110); expect(k.z).toBeGreaterThan(55); expect(k.z).toBeLessThan(75); go(w, 60, 0, GAS); expect(k.speed).toBeGreaterThan(10); expect(k.rescue).toBe(0);
  });
  test('puts a kart that was too slow for a jump on the other side', () => { const w = make(hop(8, 1.6, 14)), k = place(w, Z(w.track, 92), 0, 6); go(w, 260, 0, GAS); expect(k.rescue).toBe(0); expect(k.z).toBeGreaterThan(116); });
  test('comes when a kart gets nowhere for four seconds, and not to one that waits', () => {
    const w = running(), k = kart(w); let seen = 0; for (let i = 0; i < 300; i++) { k.vx = k.vz = 0; k.speed = 0; go(w, 1, 0, GAS, (e) => { if (e.k === 'fall') seen = i; }); } expect(seen).toBeGreaterThan(200); const q = make(); go(q, 900, 0, 0); expect(kart(q).rescue).toBe(0); expect(kart(q).stuck).toBe(0);
  });
  test('wrong way: told after a moment, taken back soon', () => {
    const w = make(oval()), k = place(w, Z(w.track, 200), 0, 15); k.yaw += Math.PI; k.vz *= -1; go(w, 20, 0, GAS); expect(k.wrong).toBe(0); go(w, 60, 0, GAS); expect(k.wrong).toBe(1); k.yaw -= Math.PI; k.vz *= -1; go(w, 40, 0, GAS); expect(k.wrong).toBe(0);
    const r = make(oval()); place(r, Z(r.track, 200), 0, 5); go(r, 150, 0, BRAKE); expect(kart(r).wrong).toBe(0);
  });
});

test('spin, squash and battery take speed and control', () => {
  const w = running(), k = kart(w), yaw = k.yaw; k.spin = 66; go(w, 66, 127, GAS); expect(k.speed).toBeLessThan(8); expect(k.yaw).toBeCloseTo(yaw, 1); const a = running(); kart(a).squash = 96; go(a, 90, 0, GAS); expect(kart(a).speed).toBeLessThan(16); const z = running(); kart(z).zap = 200; go(z, 150, 0, GAS); expect(kart(z).speed / 25).toBeCloseTo(0.7, 1);
});
test('after the finish it drives on by itself, whatever is pressed', () => {
  for (const [id, t] of ROADS) { const w = make(t), k = kart(w); k.done = 1; k.lap = 3; let fell = 0; go(w, 60 * 60, 127, BRAKE | DRIFT, (e) => { if (e.k === 'fall') fell++; }); expect(fell, id).toBe(0); expect(w.distance(k) - 3 * w.track.length).toBeGreaterThan(900); }
});
test('a snapshot carries on like the race itself', () => {
  const w = make(ROADS[1]![1], 2, 1, 6); let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, copy = make(ROADS[1]![1], 2, 1, 6);
  for (let n = 0; n < 40; n++) {
    const inputs = w.karts.map(() => ({ steer: Math.round(rnd() * 160 - 80), btn: GAS | (rnd() < 0.5 ? DRIFT : 0) })); for (let i = 0; i < 25; i++) w.step(inputs); copy.load(w.save()); for (let i = 0; i < 20; i++) { w.step(inputs); copy.step(inputs); }
    w.karts.forEach((k, i) => { const c = copy.karts[i]!; expect(Math.hypot(k.x - c.x, k.y - c.y, k.z - c.z)).toBeLessThan(1e-3); expect([c.drift, c.charge, c.tier, c.boost, c.ground, c.air, c.rescue, c.hop]).toEqual([k.drift, k.charge, k.tier, k.boost, k.ground, k.air, k.rescue, k.hop]); });
  }
});

describe('loops', () => {
  const t = looping(), L = t.road.loops[0]!, lim = t.road.half[130]! - 0.8;
  /** Drives through and tells the speeds at the way in, at the top and at the way out. */
  const through = (v: number, o: { car?: number; speed?: number; btn?: number; turn?: number; d?: number; before?: number; steer?: number; each?: (k: KartState) => void; track?: Track } = {}) => {
    const T = o.track ?? t, l = T.road.loops[0]!, w = race(T, 1, { car: o.car ?? 2, speed: o.speed ?? 1, items: false }), k = set(w, 0, l.a - (o.before ?? 1), o.d ?? 0, o.turn ?? 0, v); let inn = 0, top = 0, out = 0, ticks = 0, low = 99; const ev: KartEvent[] = [];
    for (let i = 0; i < 60 * 20; i++) { w.step([{ steer: o.steer ?? 0, btn: o.btn ?? GAS }]); ev.push(...w.events); o.each?.(k); if (k.loop) { inn ||= k.speed; ticks++; low = Math.min(low, k.speed); if (k.ny < -0.97) top = k.speed; out = k.speed; } else if (ticks) break; } return { w, k, inn, top, out, ticks, low, ev };
  };
  test.each([0, 1, 2])('class %i: every car loses speed on the way up, has it again at the bottom, and wins nothing', (speed) => {
    const T = CLASSES[speed]!.top; for (let car = 0; car < CARS.length; car++) {
      const a = through(T, { car, speed }); expect(a.top / T, `${car}`).toBeGreaterThan(0.72); expect(a.top / T).toBeLessThan(0.95); expect(a.out / T).toBeGreaterThan(0.97); expect(a.out / T).toBeLessThan(1.14); expect(a.ticks / HZ).toBeLessThan(4.5);
      const roll = through(T, { car, speed, btn: 0 }); expect(roll.top / T).toBeGreaterThan(0.59); expect(roll.top).toBeLessThan(a.top); expect(roll.out).toBeLessThan(roll.inn * 1.001); const fast = through(T * 1.35, { car, speed }); expect(fast.top).toBeGreaterThan(a.top); expect(fast.out).toBeLessThan(T * 1.35);
    }
  });
  test('the size does not matter for the speeds', () => { const s = [8, 12, 16].map((r) => through(25, { track: looping(r), btn: 0 })); for (const q of s) expect(q.top).toBeCloseTo(s[0]!.top, -0.5); expect(s[2]!.ticks).toBeGreaterThan(s[0]!.ticks * 1.5); });
  test('without steering a car comes through cleanly: the same lane, no rim, straight on behind it', () => {
    for (const v of [26, 40]) for (const d of [-3, -1, 0, 0.5, 3]) for (const before of [1, 50]) {
      let off = 0; const q = through(v, { d, before, each: (k) => { off = Math.max(off, Math.abs(k.d - d)); } }); expect(off, `${v} ${d}`).toBeLessThan(0.02); expect(q.ev.filter((e) => e.k !== 'loop')).toEqual([]); expect(Math.abs(q.k.yaw - L.yaw)).toBeLessThan(0.001); run(q.w, 60, () => ({ steer: 0, btn: GAS })); expect(Math.abs(q.w.spots[0]!.d - d)).toBeLessThan(0.05);
    }
    // Not quite straight into it: it straightens the car out by itself.
    for (const turn of [-12, 12]) { const q = through(28, { turn }); expect(of(q.ev, 'scrape').length + of(q.ev, 'fall').length).toBe(0); expect(Math.abs(q.k.d)).toBeLessThan(2); expect(Math.abs(q.k.yaw - L.yaw)).toBeLessThan(0.01); }
  });
  test('the wheel moves it over, softly at the rim; hold() brings it to a lane without swinging', () => {
    for (const side of [1, -1]) { const D: number[] = [], q = through(26, { steer: side * 127, each: (k) => { if (k.loop) D.push(k.d * side); } }); expect(Math.max(...D)).toBeGreaterThan(lim - 0.25); expect(Math.max(...D)).toBeLessThan(lim + 0.001); let jolt = 0; for (let i = 2; i < D.length; i++) jolt = Math.max(jolt, Math.abs(D[i]! - 2 * D[i - 1]! + D[i - 2]!)); expect(jolt).toBeLessThan(0.02); expect(q.ticks).toBeLessThan(260); }
    for (const v of [26, 40]) { const w = race(t, 1, { car: 2 }), k = set(w, 0, L.a - 1, 3, 0, v); let low = 9, last = 0; for (let i = 0; i < 400 && (k.loop || i < 20); i++) { w.step([{ steer: Math.round(hold(k, 0.5) * 127), btn: GAS }]); if (k.loop) { low = Math.min(low, k.d); last = k.d; } } expect(low).toBeGreaterThan(0); expect(last).toBeCloseTo(0.5, 1); }
  });
  test('comes out with exactly the speed and the direction it has', () => {
    for (const steer of [-60, 0, 90]) { let was: [number, number, number, number] = [0, 0, 0, 0], jump = 9; through(28, { steer, each: (k) => { if (k.loop) was = [k.x, k.y, k.z, k.yaw]; else if (was[2]) { jump = Math.hypot(k.x - was[0], k.y - was[1], k.z - was[2]); expect(jump).toBeCloseTo(Math.hypot(k.vx, k.vz) / HZ, 1); expect(Math.abs(k.yaw - was[3])).toBeLessThan(0.05); let e = Math.atan2(k.vx, k.vz) - k.yaw; e -= Math.round(e / 6.2832) * 6.2832; expect(Math.abs(e)).toBeLessThan(0.12); expect(k.speed).toBeGreaterThan(24); } } }); expect(jump).toBeLessThan(0.7); }
  });
  test('frameOf: three directions, upside down at the top, no jump anywhere', () => {
    const w = race(t, 1, { car: 2 }), k = set(w, 0, L.a - 30, 0, 0, 25), f = newFrame(), g = newFrame(); frameOf(t, k, g); let turn = 0, lowest = 1, off = 0;
    for (let i = 0; i < 330; i++) {
      w.step([{ steer: Math.round(Math.sin(i / 30) * 30), btn: GAS }]); frameOf(t, k, f); const dot = (a: number, b: number, c: number, x: number, y: number, z: number) => a * x + b * y + c * z;
      expect(dot(f.fx, f.fy, f.fz, f.ux, f.uy, f.uz)).toBeCloseTo(0, 5); expect(dot(f.fx, f.fy, f.fz, f.fx, f.fy, f.fz)).toBeCloseTo(1, 5); expect(f.fy * f.uz - f.fz * f.uy).toBeCloseTo(f.rx, 5); expect(f.fz * f.ux - f.fx * f.uz).toBeCloseTo(f.ry, 5);
      turn = Math.max(turn, 1 - dot(f.fx, f.fy, f.fz, g.fx, g.fy, g.fz), 1 - dot(f.ux, f.uy, f.uz, g.ux, g.uy, g.uz)); lowest = Math.min(lowest, f.uy); if (k.loop) { const v = Math.hypot(k.vx, k.vy, k.vz); off = Math.max(off, 1 - dot(f.fx, f.fy, f.fz, k.vx, k.vy, k.vz) / v); } Object.assign(g, f);
    }
    expect(Math.acos(1 - turn)).toBeLessThan(0.08); expect(lowest).toBeLessThan(-0.99); expect(Math.acos(1 - off)).toBeLessThan(0.15);
    // Two ticks mixed, as the picture does it between them, with the seam of the loop in between.
    const at = set(w, 0, L.a - 0.3, 0, 0, 25), a = { ...at }; w.step([{ steer: 0, btn: GAS }]); w.step([{ steer: 0, btn: GAS }]); expect(at.loop).toBe(1); const mid = { ...at, x: (a.x + at.x) / 2, nx: (a.nx + at.nx) / 2, ny: (a.ny + at.ny) / 2, nz: (a.nz + at.nz) / 2 }; frameOf(t, a, g); frameOf(t, mid, f); expect(f.fz).toBeGreaterThan(0.99); expect(f.uy).toBeGreaterThan(0.99); expect(Math.abs(f.fx - g.fx)).toBeLessThan(0.01);
  });
  test('standing still right before it, or hit there or inside: everybody gets through', () => {
    for (const what of ['', 'rocket', 'squash', 'storm', 'fire'] as const) for (const at of [-4, -0.5, 1, 20, 40, 60]) {
      const w = race(t, 1, { car: 2, speed: 0, items: false }), k = set(w, 0, L.a - 6, 1, 0, at < 0 ? 4 : 21); let i = 0; while (w.spots[0]!.s < L.a + at && i++ < 300) w.step([{ steer: 0, btn: GAS }]); if (at < 0) { k.vx = k.vy = k.vz = k.speed = 0; } if (what) { k.safe = 0; expect(hit(w, k, what, 0)).toBe(true); } const ev = run(w, 60 * 9, () => ({ steer: 20, btn: GAS })); expect(k.rescue, `${what} ${at}`).toBe(0); expect(of(ev, 'fall').length).toBe(0); expect(w.spots[0]!.s > L.b || k.lap > 0, `${what} ${at}`).toBe(true); expect(Math.cos(k.yaw - w.spots[0]!.yaw)).toBeGreaterThan(0.8);
    }
  });
  test('nobody drives round it the wrong way, however fast', () => { for (const v of [10, 25, 40]) for (const before of [1, 12, 30]) { const w = race(t, 1, { car: 2 }), k = set(w, 0, L.b + before, 1, 180, v); let low = 999, rescue = 0; for (let i = 0; i < 300; i++) { w.step([{ steer: 0, btn: GAS }]); low = Math.min(low, w.spots[0]!.s); rescue += k.rescue; } expect(rescue).toBe(0); expect(low, `${v} ${before}`).toBeGreaterThan(L.b - 20); expect(w.spots[0]!.s).toBeGreaterThan(L.b); expect(Math.cos(k.yaw - w.spots[0]!.yaw)).toBeGreaterThan(0.5); } });
  test('who stands behind it or in it with the nose the wrong way and full gas is turned round and drives on', () => {
    for (const r of [8, 12]) { const q = looping(r), l = q.road.loops[0]!; for (const at of [0.3, 2, 6, 20]) for (const turn of [180, 179, -170, 140, -120]) for (const v of [0, 12, 25]) for (const steer of [0, 127, -127]) { const w = race(q, 1, { car: 2 }), k = set(w, 0, l.b + at, 1, turn, v); let loops = 0; for (let i = 0; i < 60 * 7; i++) { w.step([{ steer: i < 60 ? steer : Math.round(hold(k, 0) * (k.loop ? 127 : 0)), btn: GAS }]); loops += of(w.events, 'loop').length; } expect(loops, `${r} ${at} ${turn} ${v} ${steer}`).toBeLessThan(4); if (at < 7) expect(Math.cos(k.yaw - w.spots[0]!.yaw), `${r} ${at} ${turn} ${v} ${steer}`).toBeGreaterThan(0); expect(k.rescue).toBe(0); } }
    // Inside it, for instance after somebody was pushed in backwards: it comes out forwards.
    for (const s of [2, 30, 60]) { const w = race(t, 1, { car: 2 }), k = set(w, 0, L.a - 1, 0, 0, 25); while (!k.loop || k.s < L.a + s) w.step([{ steer: 0, btn: GAS }]); k.yaw += 3; k.speed = -k.speed; let out = 0; for (let i = 0; i < 400 && k.loop; i++) { w.step([{ steer: 0, btn: GAS }]); out = Math.max(out, Math.abs(k.d)); } expect(k.loop).toBe(0); expect(Math.cos(k.yaw - L.yaw), `${s}`).toBeGreaterThan(s > 50 ? -1 : 0.95); expect(out).toBeLessThan(lim + 0.001); run(w, 90, () => ({ steer: 0, btn: GAS })); expect(Math.cos(k.yaw - w.spots[0]!.yaw)).toBeGreaterThan(0); }
  });
  test('a jump right into it lands on its track', () => { for (const up of [0.4, 1.5, 4, 8]) for (const v of [20, 40]) { const w = race(t, 1, { car: 2 }), k = set(w, 0, L.a - 4, 0.5, 0, v); k.y += up; k.ground = 0; k.vy = 1; let i = 0; while (!k.loop && i++ < 90) w.step([{ steer: 0, btn: GAS }]); expect(k.loop, `${up} ${v}`).toBe(1); for (i = 0; i < 400 && k.loop; i++) w.step([{ steer: 0, btn: GAS }]); expect(k.loop + k.rescue).toBe(0); expect(Math.abs(k.d - 0.5)).toBeLessThan(0.4); } });
  test('a drift ends at the way in and pays, a boost goes on, a pad inside works', () => {
    const w = race(t, 1, { car: 2 }), k = set(w, 0, L.a - 1, 0, 0, 25); Object.assign(k, { drift: 1, charge: 80, tier: 1 }); run(w, 4, () => ({ steer: 20, btn: GAS | DRIFT })); expect([k.loop, k.drift, k.tier]).toEqual([1, 0, 0]); expect(k.boost).toBeGreaterThan(30); expect(through(30, { each: (q) => { if (q.boost < 20) { q.boost = 20; q.push = 1; } } }).low).toBeGreaterThan(25);
    const p = looping(12, {}, { pads: [{ u: 3.5, d: 0, w: 8 }] }); const a = through(25, { track: p }), b = through(25); expect(of(a.ev, 'boost').length).toBe(1); expect(a.ticks).toBeLessThan(b.ticks - 10);
  });
  test('over a loop the road below is not mistaken for it, and nobody lands on a loop from outside', () => { const p = t.road.point(L.a + 38, 0); expect(p.y).toBeGreaterThan(20); expect(below(t, p.x, p.y + 1, p.z)?.y ?? 0).toBeLessThan(0.5); });
});

describe('steep roads', () => {
  test('down a screw and round a bowl: full gas, no rim, nobody thrown out', () => { for (const t of [spiral(), spiral(45), bowl(), bowl(25)]) for (const speed of [0, 1, 2]) { const w = race(t, 3, { speed, items: false }); w.karts.forEach((_, n) => set(w, n, 4 + n * 4, n * 2 - 2, 0, 20)); let sunk = 0; const ev = run(w, 60 * 60, (n) => pilot(w, n, 0, n * 2 - 2), () => w.karts.forEach((k, n) => { if (k.ground) sunk = Math.min(sunk, k.y - w.spots[n]!.y); })); expect(of(ev, 'fall').length).toBe(0); expect(of(ev, 'wall').length).toBeLessThan(6); expect(sunk).toBeGreaterThan(-0.05); w.karts.forEach((k) => expect(w.distance(k)).toBeGreaterThan(CLASSES[speed]!.top * 60 * 0.9)); } });
  test('a banked bend is taken tighter, and one can lean on its outer rim at little cost', () => {
    const bend = (bank: number) => { const P = (b: number) => Array.from({ length: 12 }, (_, i): [number, number, number, number, number] => [26 * Math.cos((i * Math.PI) / 6), 0, 26 * Math.sin((i * Math.PI) / 6), 11, b]), flat = ring({ pts: P(0) }); return ring({ pts: P(bank * Math.sign(flat.road.bend[5]!)) }); };
    const tight = (bank: number) => { const t = bend(bank), w = race(t, 1, { car: 2 }), k = set(w, 0, 5, 0, 0, 25), yaw = k.yaw; run(w, 12, () => ({ steer: Math.sign(t.road.bend[5]!) * 127, btn: GAS })); return Math.abs(k.yaw - yaw); }; expect(tight(40)).toBeGreaterThan(tight(0) * 1.3);
    for (const bank of [0, 35]) { const t = bend(bank), w = race(t, 1, { car: 2 }), k = set(w, 0, 5, 0, 0, 25); const ev = run(w, 300, () => ({ steer: 0, btn: GAS })); expect(k.speed, `${bank}`).toBeGreaterThan(23.5); expect(of(ev, 'scrape').length).toBeGreaterThan(20); expect(of(ev, 'fall').length).toBe(0); }
  });
  test('who stands on a steep bank slides down it', () => { const t = bowl(), s = t.road.sOf(4), w = race(t, 1, { car: 2 }); const k = set(w, 0, s, 0, 0, 0), y = k.y; run(w, 60, () => ({ steer: 0, btn: 0 })); expect(k.y).toBeLessThan(y - 0.5); expect(k.ground).toBe(1); });
});

describe('ways', () => {
  const t = ways();
  test.each([1, 2])('class %i: every branch is taken and left cleanly, in every lane', (speed) => {
    for (let b = 1; b < t.paths.length; b++) for (const d of [0, 2, -2]) {
      const w = race(t, 1, { car: 3, speed, items: false }), k = set(w, 0, t.road.wrap(Math.floor(t.paths[b]!.from - 60)), 0, 0, 24); k.lap = 0; let was = w.distance(k), on = 0, step = 0, back = 0, sunk = 0; const ev: KartEvent[] = []; let left = false;
      for (let i = 0; i < 60 * 40 && !(left && k.path === 0 && w.spots[0]!.s > 30); i++) { w.step([pilot(w, 0, b, d)]); ev.push(...w.events); const q = w.distance(k), e = q - was; step = Math.max(step, e); back = Math.min(back, e); was = q; if (k.path === b) { on++; left = true; } if (w.spots[0]!.on < 2) sunk = Math.min(sunk, k.y - w.spots[0]!.y); }
      expect(sunk).toBeGreaterThan(-0.3);
      expect(on, `${b} ${d}`).toBeGreaterThan(90); expect(of(ev, 'fall').length, `${b} ${d}`).toBe(0); expect(step).toBeLessThan(6); expect(back).toBeGreaterThan(-1.5); expect(k.lap).toBeLessThan(2);
    }
  });
  test('a car on the main road is never drawn into a branch beside, above or below it', () => { let drawn = 0; const w = race(t, 3, { items: false }), ev = run(w, 60 * 100, (n) => pilot(w, n, 0, n * 3.6 - 3.6), () => w.karts.forEach((k) => { drawn += k.path; })); expect(drawn).toBe(0); expect(of(ev, 'fall').length).toBe(0); w.karts.forEach((k) => expect(k.lap).toBeGreaterThan(1)); });
  test('places on the long way round change little by little', () => {
    const w = race(t, 2, { car: 3, items: false }); set(w, 0, 20, 0, 0, 25); set(w, 1, 16, 1, 0, 25); const gap: number[] = []; for (let i = 0; i < 60 * 32; i++) { w.step([pilot(w, 0, 5), pilot(w, 1, 0)]); gap.push(w.distance(w.karts[0]!) - w.distance(w.karts[1]!)); } expect(gap[0]).toBeGreaterThan(0); expect(gap[gap.length - 1]).toBeLessThan(-150); let jump = 0; for (let i = 1; i < gap.length; i++) jump = Math.max(jump, Math.abs(gap[i]! - gap[i - 1]!)); expect(jump).toBeLessThan(3);
  });
});

test.each(ROADS)('%s: six cars, three minutes of mistakes, knocks and hits: nobody is lost, stuck, turned round in a loop, or a lap ahead', (name, t) => {
  for (const speed of [1, 2]) {
    const r = dice(speed * 31), w = race(t, 6, { speed, items: false, tick: GO_TICK }), L = t.length, st = w.karts.map(() => ({ n: 0, mode: 0, take: 0, d: 0, steer: 0, btn: 1 })), was = w.karts.map((k) => k.m), sum = w.karts.map((k) => w.distance(k)), still = w.karts.map(() => 0), inside = w.karts.map(() => 0); let falls = 0, hits = 0, lost = 0, jump = 0, lap = 0, stop = 0, long = 0, round = 0;
    for (let i = 0; i < 180 * 60; i++) {
      const q = w.karts.map((k, n) => {
        const s = st[n]!; if (--s.n <= 0) Object.assign(s, { n: 20 + r() * 90, mode: r() < 0.7 ? 0 : 1, take: Math.floor(r() * t.paths.length), d: r() * 7 - 3.5, steer: r() * 254 - 127, btn: GAS | (r() < 0.3 ? DRIFT : 0) });
        if (r() < 0.0015 && hit(w, k, (['rocket', 'fire', 'squash', 'storm', 'zap'] as const)[Math.floor(r() * 5)]!, 0)) hits++; if (r() < 0.002) { k.boost = 80; k.push = 1; } const p = pilot(w, n, s.take, s.d); return { steer: Math.round(s.mode ? Math.max(-127, Math.min(127, p.steer * 0.7 + s.steer * 0.6)) : p.steer), btn: s.btn };
      });
      const before = w.karts.map((k) => k.rescue), loop = w.karts.map((k) => (k.loop ? Math.cos(k.yaw - w.spots[w.karts.indexOf(k)]!.yaw) : 9)); w.step(q); falls += of(w.events, 'fall').length;
      w.karts.forEach((k, n) => {
        if (!Number.isFinite(k.x + k.y + k.z + k.vx + k.vy + k.vz + k.yaw + k.speed + k.d + k.s)) lost++; let e = k.m - was[n]!; e -= Math.round(e / L) * L; was[n] = k.m; sum[n]! += e; if (k.rescue || before[n]) return; jump = Math.max(jump, Math.abs(e)); lap = Math.max(lap, Math.abs(sum[n]! - w.distance(k)));
        still[n] = Math.abs(k.speed) < 1.5 ? still[n]! + 1 : 0; stop = Math.max(stop, still[n]!); inside[n] = k.loop ? inside[n]! + 1 : 0; long = Math.max(long, inside[n]!); if (k.loop && loop[n]! < 9 && loop[n]! > 0 && Math.cos(k.yaw - w.spots[n]!.yaw) < 0) round++;
      });
    }
    expect([lost, round], name).toEqual([0, 0]); expect(jump, name).toBeLessThan(9); expect(lap, name).toBeLessThan(1); expect(stop, name).toBeLessThan(200); expect(long, name).toBeLessThan(60 * 7); expect(hits).toBeGreaterThan(20); expect(falls, name).toBeLessThan(name === 'ways' ? 9 : 2); w.karts.forEach((k) => expect(w.distance(k), name).toBeGreaterThan(CLASSES[speed]!.top * 180 * 0.62));
  }
});

test.each(ROADS)('%s: a tick with six cars takes less than 60 microseconds', (name, t) => { const w = race(t, 6, { items: false }), q = w.karts.map(() => ({ steer: 0, btn: GAS })), go = (n: number) => { for (let i = 0; i < n; i++) { if (i % 4 === 0) w.karts.forEach((_, k) => { q[k]!.steer = pilot(w, k, k, (k % 3) * 2 - 2).steer; }); w.step(q); } }; go(4000); const all: number[] = []; for (let n = 0; n < 200; n++) { const a = performance.now(); go(40); all.push((performance.now() - a) / 40); } all.sort((a, b) => a - b); console.log(`${name}: ${(all[100]! * 1000).toFixed(1)} us, best ${(all[0]! * 1000).toFixed(1)}`); expect(all[40]! * 1000).toBeLessThan(60); });
