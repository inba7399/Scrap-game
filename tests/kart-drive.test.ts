import { describe, expect, test } from 'vitest';
import { below, CRANE, driftBend, PAY, RESCUE, TIERS, turnRadius } from '../shared/kart/drive.ts';
import { Track, type TrackDef } from '../shared/kart/track.ts';
import { TRACKS, trackOf } from '../shared/kart/tracks/index.ts';
import { CLASSES, GO_TICK, HZ, KARTS, KEY, type KartEvent, type KartState } from '../shared/kart/types.ts';
import { World } from '../shared/kart/world.ts';

const { GAS, BRAKE, DRIFT } = KEY, none = { boxes: [], name: '', place: '', about: '', laps: 3 };
/** A flat field, 400 wide. */
const FIELD = new Track({ ...none, id: 'field', floor: -20, road: { edge: 'open', lean: 0, pts: [[0, 0, 0, 400], [0, 0, 700], [600, 0, 1300], [1400, 0, 1300], [2000, 0, 700], [2000, 0, 0], [1400, 0, -600], [600, 0, -600]] } });
/** A ring with open edges. Its first side is straight, 500 long: x 0, z from 0, a point every 100. */
const oval = (over: Partial<TrackDef['road']> = {}, more: Partial<TrackDef> = {}) => new Track({ ...none, id: 'oval', floor: -15, road: { edge: 'open', lean: 0, pts: [[0, 0, -100, 12], [0, 0, 0], [0, 0, 100], [0, 0, 200], [0, 0, 300], [0, 0, 400], [80, 0, 480], [160, 0, 400], [160, 0, 0], [80, 0, -180]], ...over }, ...more });
/** Goes over itself, 8 units up, with open edges. */
const EIGHT = new Track({ ...none, id: 'eight', floor: -15, road: { edge: 'open', lean: 0, pts: [[0, 8, 0, 12], [0, 8, 60], [30, 6, 120], [90, 3, 120], [110, 0, 60], [60, 0, 20], [0, 0, 20], [-60, 0, 20], [-110, 0, -40], [-60, 4, -100], [0, 8, -60]] } });

const make = (t = FIELD, kart = 2, speed = 1, n = 1) => { const w = new World(t, { entries: Array.from({ length: n }, (_, i) => ({ id: i + 1, racer: i, kart })), speed, items: false, laps: 3, seed: 1 }); w.tick = GO_TICK; return w; };
const kart = (w: World) => w.karts[0]!, go = (w: World, ticks: number, steer: number, btn: number, see?: (e: KartEvent, i: number) => void) => { for (let i = 0; i < ticks; i++) { w.step([{ steer, btn }]); if (see) for (const e of w.events) see(e, i); } return w; };
const running = (t = FIELD, k = 2, c = 1) => go(make(t, k, c), 420, 0, GAS);
/** Distance along the ring of a place on its straight side. */
const Z = (t: Track, z: number) => t.road.sOf(1) + z;
/** Puts a kart somewhere on the road, at a speed along it. */
const place = (w: World, s: number, d: number, v: number, up = 0) => { const k = kart(w), p = w.track.road.point(s, d); Object.assign(k, { x: p.x, y: p.y + up, z: p.z, yaw: p.yaw, vx: Math.sin(p.yaw) * v, vz: Math.cos(p.yaw) * v, vy: 0, speed: v, ground: up ? 0 : 1, path: 0, i: w.track.road.wrap(Math.floor(s / w.track.road.step)), back: Math.floor(s) }); w.track.probe(k.x, k.y, k.z, 0, k.i, w.spots[0]!); return k; };
const radius = (w: World, steer: number, btn: number) => { const k = kart(w); go(w, 90, steer, btn); let len = 0, turned = 0, h = Math.atan2(k.vx, k.vz); for (let i = 0; i < 60; i++) { go(w, 1, steer, btn); const q = Math.atan2(k.vx, k.vz); let e = q - h; e -= Math.round(e / (2 * Math.PI)) * 2 * Math.PI; turned += e; h = q; len += Math.hypot(k.vx, k.vz) / HZ; } return { r: len / Math.abs(turned), right: turned < 0 }; };

describe('engine', () => {
  test.each([0, 1, 2])('class %i: its top speed, 90 %% of it after about 3 s', (c) => {
    const w = make(FIELD, 2, c), top = CLASSES[c]!.top; let t = 0; while (kart(w).speed < top * 0.9) { go(w, 1, 0, GAS); t++; } expect(t / HZ).toBeGreaterThan(2.4); expect(t / HZ).toBeLessThan(3.5);
    go(w, 400, 0, GAS); expect(kart(w).speed).toBeGreaterThan(top * 0.985); expect(kart(w).speed).toBeLessThan(top * 1.01);
  });
  test('karts differ a little: top speed by 4 %, the quick ones start faster; ten buttons are worth 6 %', () => {
    const v = KARTS.map((_, i) => kart(running(FIELD, i)).speed), early = KARTS.map((_, i) => kart(go(make(FIELD, i), 60, 0, GAS)).speed);
    KARTS.forEach((q, i) => expect(v[i]! / 25).toBeCloseTo(1 + 0.02 * q.speed, 1)); expect(Math.max(...v) / Math.min(...v)).toBeLessThan(1.07); expect(early[4]!).toBeGreaterThan(early[0]! * 1.2);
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
    for (const def of TRACKS) {
      const t = trackOf(def.id), w = make(t), p = t.road;
      for (let i = 0; i < p.n; i += 23) {
        if ([0, 10, 20, 30, 45].some((q) => p.gap[p.wrap(i + q)])) continue; const k = place(w, i * p.step, p.half[i]! * 0.3 * (i % 2 ? 1 : -1), 45, 4 + (i % 9)); Object.assign(k, { vy: -45, rescue: 0, air: 0, hop: 0, boost: 0, drift: 0 }); let landed = -1;
        for (let q = 0; q < 24; q++) { go(w, 1, 0, GAS); const s = w.spots[0]!; if (k.ground && landed < 0) landed = q; if (s.on < 2) expect(k.y - s.y, `${def.id} sample ${i}`).toBeGreaterThan(-0.05); } expect(landed, `${def.id} sample ${i}`).toBeGreaterThanOrEqual(0); expect(landed).toBeLessThan(22); expect(k.rescue).toBe(0);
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
  for (const def of TRACKS) { const w = make(trackOf(def.id)), k = kart(w); k.done = 1; k.lap = 3; let fell = 0; go(w, 60 * 60, 127, BRAKE | DRIFT, (e) => { if (e.k === 'fall') fell++; }); expect(fell).toBe(0); expect(w.distance(k) - 3 * w.track.length).toBeGreaterThan(900); }
});
test('a snapshot carries on like the race itself', () => {
  const w = make(trackOf(TRACKS[0]!.id), 2, 1, 6); let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, copy = make(trackOf(TRACKS[0]!.id), 2, 1, 6);
  for (let n = 0; n < 40; n++) {
    const inputs = w.karts.map(() => ({ steer: Math.round(rnd() * 160 - 80), btn: GAS | (rnd() < 0.5 ? DRIFT : 0) })); for (let i = 0; i < 25; i++) w.step(inputs); copy.load(w.save()); for (let i = 0; i < 20; i++) { w.step(inputs); copy.step(inputs); }
    w.karts.forEach((k, i) => { const c = copy.karts[i]!; expect(Math.hypot(k.x - c.x, k.y - c.y, k.z - c.z)).toBeLessThan(1e-3); expect([c.drift, c.charge, c.tier, c.boost, c.ground, c.air, c.rescue, c.hop]).toEqual([k.drift, k.charge, k.tier, k.boost, k.ground, k.air, k.rescue, k.hop]); });
  }
});
test('six karts take little time', () => { const w = make(trackOf(TRACKS[0]!.id), 2, 1, 6), q = w.karts.map((_, i) => ({ steer: i * 9 - 20, btn: GAS })); for (let i = 0; i < 2000; i++) w.step(q); let best = 1e9; for (let n = 0; n < 200; n++) { const t = performance.now(); for (let i = 0; i < 20; i++) w.step(q); best = Math.min(best, (performance.now() - t) / 20); } console.log(`a tick with six karts: ${(best * 1000).toFixed(1)} us`); expect(best).toBeLessThan(0.3); });
