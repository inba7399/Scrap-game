/** Checks a track for mistakes in its layout. For the tests and for tools, not for the game. */
import { EDGE_OPEN, hazardAt, newFrame, newSpot, type Path, type Track } from '../track.ts';
import { ahead, hold, steerTo } from '../drive.ts';
import { CLASSES, GO_TICK, GRAVITY, KEY } from '../types.ts';
import { World } from '../world.ts';
import { FLOOR, inside, ROOMS, type Solid, solids } from './rooms.ts';

/** Slowest speed at which every jump has to carry: 80% of the top speed of the slowest class. */
export const SLOW = 0.8 * 21;
/** Free height above a road, and how much the road itself is thick, seams and connectors included. */ export const FREE = 6.5, THICK = 0.9;
const where = (p: Path, i: number) => `${p.index ? `branch ${p.index} ` : ''}u ${p.u[p.wrap(i)]!.toFixed(2)}`;

/** Bends that are too tight, slopes that are too steep, samples that do not find themselves. */
export function shape(t: Track): string[] {
  const say: string[] = [], s = newSpot();
  for (const p of t.paths) {
    let worst = 0, wi = 0, up = 0, ui = 0, lost = 0;
    for (let i = 0; i < p.n; i++) {
      if (p.loop[i]) continue; const b = p.bend[i]!, k = Math.abs(b) * (p.half[i]! + (b > 0 ? p.vergeR[i]! : p.vergeL[i]!) + 2); if (k > worst) { worst = k; wi = i; } if (Math.abs(p.ty[i]!) > up && !p.gap[i]) { up = Math.abs(p.ty[i]!); ui = i; }
      if (i > 1 && i < p.n - 2) { const o = t.probe(p.x[i]!, p.y[i]!, p.z[i]!, p.index, i - 1, s); if (o.path === p.index && Math.abs(o.d) > 0.05) lost++; }
    }
    if (worst > 1) say.push(`bend too tight for its width at ${where(p, wi)}: radius ${(1 / Math.abs(p.bend[wi]!)).toFixed(1)}`);
    if (up > 0.42) say.push(`too steep at ${where(p, ui)}: ${up.toFixed(2)}`); if (lost) say.push(`path ${p.index}: ${lost} samples do not find themselves`);
    for (const l of p.loops) for (const q of [l.a - 12, l.b + 12]) { const i = p.wrap(Math.round(q / p.step)); if (Math.abs(p.y[i]! - l.y) > 0.25) say.push(`not level before or behind the loop at ${where(p, i)}`); }
  }
  return say;
}

/** Roads that are in each other's way: every point of a surface needs FREE above it. near: units along the lap within which pieces are neighbours and do not count. */
export function crossings(t: Track, near = 30): string[] {
  const say: string[] = [], cells = new Map<number, number[]>(), P: { p: Path; i: number; x: number; y: number; z: number }[] = [], key = (x: number, z: number) => (Math.floor(x / 3) + 400) * 1000 + Math.floor(z / 3) + 400;
  for (const p of t.paths) for (let i = 0; i < p.n; i++) if (!p.gap[i]) for (let k = -4; k <= 4; k++) { const d = (k / 4) * (p.half[i]! + 0.9), q = { p, i, x: p.x[i]! + p.rx[i]! * d, y: p.y[i]! + p.ry[i]! * d, z: p.z[i]! + p.rz[i]! * d }, c = key(q.x, q.z), a = cells.get(c); P.push(q); if (a) a.push(P.length - 1); else cells.set(c, [P.length - 1]); }
  const lap = (p: Path, i: number) => t.lap(p.index, i * p.step), told = new Set<string>();
  /** Samples at both ends of a way that still lie on the road, and a little more. */
  const R = t.road, free = t.paths.map((p) => {
    if (p.closed) return [-1, 1e9]; const e = [0, p.n - 1];
    for (const end of [0, 1]) for (let k = 2, m = Math.round(((end ? p.to : p.from) % t.length) / R.step); k < p.n / 2; k++) { const i = end ? p.n - 1 - k : k; let best = 1e9, h = 6; for (let j = -20; j < 90; j++) { const q = R.wrap(m + (end ? -j : j)), d = Math.hypot(R.x[q]! - p.x[i]!, R.z[q]! - p.z[i]!); if (d < best && Math.abs(R.y[q]! - p.y[i]!) < 5) { best = d; h = R.half[q]!; } } e[end] = i; if (best > h + p.half[i]! + 3.2) break; }
    return [e[0]! + 2, e[1]! - 2];
  });
  P.forEach((a, n) => {
    for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) for (const m of cells.get(key(a.x + u * 3, a.z + v * 3)) ?? []) {
      const b = P[m]!; if (m <= n || Math.hypot(a.x - b.x, a.z - b.z) > 0.8) continue; const h = Math.abs(a.y - b.y); if (h >= FREE + THICK) continue;
      let e = Math.abs(lap(a.p, a.i) - lap(b.p, b.i)); e = Math.min(e, t.length - e); const on = (q: Path, i: number) => !q.closed && (i <= free[q.index]![0]! || i >= free[q.index]![1]!);
      if (a.p === b.p ? Math.min(Math.abs(a.i - b.i), a.p.closed ? a.p.n - Math.abs(a.i - b.i) : 1e9) * a.p.step < near : (on(a.p, a.i) || on(b.p, b.i)) && e < 90) continue;
      const name = `${where(a.p, Math.round(a.i / 20) * 20)} / ${where(b.p, Math.round(b.i / 20) * 20)}`; if (told.has(name)) continue; told.add(name); say.push(`roads too close: ${where(a.p, a.i)} and ${where(b.p, b.i)}, height between them ${h.toFixed(1)}`);
    }
  });
  return say;
}

const CARRY = 'carries the road';
/** How high a pile below a road may be: the lowest place of the road's underside above it. */
export function under(t: Track, q: Solid): number {
  let y = 99; const F = newFrame(); for (const p of t.paths) for (let i = 0; i < p.n; i++) if (!p.gap[i] && !p.loop[i] && p.y[i]! > q.y1 - 5) for (let k = -3; k <= 3; k++) { p.frame(i * p.step, (k / 3) * (p.half[i]! + 0.9), -0.8, F); if (inside({ ...q, y0: -99, y1: 999 }, F.x, F.y, F.z, 0.3) && F.y > -2) y = Math.min(y, F.y); } return y;
}
/** Furniture, walls, floor and ceiling in the way of a road, or of somebody who drives on it. */
export function furniture(t: Track, all: Solid[] = solids(t.def.world, t.def.id)): { path: number; i: number; what: string }[] {
  const out: { path: number; i: number; what: string }[] = [], R = ROOMS[t.def.world], F = newFrame();
  for (const p of t.paths) for (let i = 0; i < p.n; i++) {
    let what = ''; const loop = p.loop[i]!, top = loop ? 4 : FREE, E = p.half[i]! + 1.3;
    for (let k = -3; k <= 3 && !what; k++) for (let e = 0; e <= 4 && !what; e++) {
      const h = -THICK + ((top + THICK) * e) / 4, s = i * p.step, d = (k / 3) * E, lift = p.lift(s, d); p.frame(s, d, h + lift, F); if (p.gap[i] && h < 0) continue;
      const hit = all.find((q) => inside(q, F.x, F.y + (q.thing.use === CARRY ? 0.5 : 0), F.z, 0.1)); if (hit) what = hit.thing.id;
      else if (F.y < FLOOR - 0.01) what = 'floor'; else if (F.y > R.ceiling - 1) what = 'ceiling';
      else { const free = [[0, 0, R.w - 1, R.d - 1, FLOOR, R.ceiling], ...(R.open ?? [])] as const; if (!free.some((b) => Math.abs(F.x - b[0]) < b[2] / 2 && Math.abs(F.z - b[1]) < b[3] / 2 && F.y < b[5])) what = 'wall'; }
    }
    if (what) out.push({ path: p.index, i, what });
  }
  return out;
}
/** The same as sentences, one for each stretch. */
export const bumps = (t: Track) => { const say: string[] = []; let had = { path: -1, i: -9, what: '' }; for (const q of furniture(t)) { if (q.path !== had.path || q.i > had.i + 4 || q.what !== had.what) { const c = solids(t.def.world, t.def.id).find((e) => e.thing.id === q.what && e.thing.use === CARRY); say.push(`${q.what} in the way at ${where(t.paths[q.path]!, q.i)}${c ? `: its top may be ${under(t, c).toFixed(1)}, not ${c.y1}` : ''}`); }; had = q; } return say; };

export interface Jump { path: number; a: number; b: number; /** Units behind the hole where a kart comes down. Negative: it falls in. */ land: number }
/** Flies over every hole in the middle of the road, without steering, engine or hop. */
export function jumps(t: Track, v = SLOW): Jump[] {
  const out: Jump[] = [];
  for (const p of t.paths) for (const g of p.def.gaps ?? []) {
    const a = p.sOf(g.from), b = p.sOf(g.to), ramp = p.ramps.find((r) => Math.abs(r.b - a) < 2), d = ramp && ramp.d1 - ramp.d0 < 40 ? (ramp.d0 + ramp.d1) / 2 : 0, lip = (ramp?.b ?? a) - 0.1, y0 = p.point(lip, d).y, up = (y0 - p.point(lip - 0.4, d).y) / 0.4, l = Math.hypot(1, up); let s = lip, y = y0, vy = (v * up) / l;
    for (let k = 0; k < 400; k++) { s += v / l / 60; vy -= GRAVITY / 60; y += vy / 60; if (s >= b ? y <= p.point(s, 0).y : y < p.point(b, 0).y - 0.3) break; } out.push({ path: p.index, a, b, land: s - b });
  }
  return out;
}

/** Ticks that a careful driver needs from `before` units ahead of a fork to `after` units behind the place where the way comes back, on the road (way 0) or on the way. He follows the middle line, lifts his foot for bends that
 *  are too tight, never drifts and has no power-ups, but uses the pads that lie on his line. hit: how often he touched a rim, fell: how often he fell, low: his lowest speed. push: arrives with a boost. */
export interface Trip { time: number; hit: number; fell: number; low: number; top: number; at: [number, number][] }
export function trip(t: Track, way: number, a: number, b: number, o: { speed?: number; foot?: number; push?: boolean; v?: number } = {}): Trip {
  const speed = o.speed ?? 1, T = CLASSES[speed]!.top, w = new World(t, { entries: [{ id: 1, paint: 0, car: 3 }], speed, items: false, laps: 9, seed: 3 }), k = w.karts[0]!, R = t.road, W = way ? t.paths[way]! : null, L = t.length, res: Trip = { time: 0, hit: 0, fell: 0, low: 99, top: 0, at: [] };
  w.tick = GO_TICK; const p0 = R.point(a, 0), v0 = (o.v ?? 0.95) * T; t.probe(p0.x, p0.y, p0.z, 0, Math.floor((((a % L) + L) % L) / R.step), w.spots[0]); Object.assign(k, { x: p0.x, y: p0.y, z: p0.z, yaw: p0.yaw, vx: Math.sin(p0.yaw) * v0, vz: Math.cos(p0.yaw) * v0, speed: v0, path: 0, i: w.spots[0]!.i, d: 0, m: w.spots[0]!.m, back: Math.floor(w.spots[0]!.m), lap: 0, gate: 0 }); if (o.push) { k.boost = 200; k.push = 1; }
  // Where he is on the whole trip: the road, the way, the road again. s counts on without a break.
  const from = W ? W.from : 1e9, wrap = (m: number, near: number) => m + L * Math.round((near - m) / L); let m = a, on = false, done = !W, far = 0, lost = false;
  for (let n = 0; n < 60 * 90; n++) {
    const s = w.spots[0]!; if (s.path === 0) { if (lost && !k.rescue) { on = false; done = true; m = wrap(s.m, m); } else if (on) { on = false; if (far > W!.length - 70) done = true; m = wrap(s.m, done ? W!.to : W!.from + far); } else m = wrap(s.m, m); } else if (s.path === way) { on = true; far = s.s; }
    if (done && s.path === 0 && m >= b) break; const v = Math.max(4, k.speed), look = 5 + v * 0.3; let steer: number; const aim = { x: 0, y: 0, z: 0, yaw: 0, nx: 0, ny: 1, nz: 0 };
    // Turns off at the fork: from there on he looks along the way.
    const fork = W && !done && !lost && s.path === 0 && m + look > from && m < from + 70; if (k.loop) steer = hold(k, 0);
    else { if (fork) { const d = m - from; if (d + look < 0) ahead(t, 0, s.s, look, 0, aim); else W.point(d + look, 0, aim); } else ahead(t, s.path, s.s, look, 0, aim); steer = steerTo(k, aim.x, aim.z, T); }
    // The tightest bend that comes up, and how fast one may be there.
    let most = 99; const path = fork || on ? W! : R, s0 = fork ? Math.max(0, m - from) : s.s; for (let q = 0; q < 6 + v * 0.9; q += 2) { const over = path !== R && s0 + q > path.length, P = over ? R : path, i = P.wrap(Math.round((over ? path.to + s0 + q - path.length : s0 + q) / P.step)); if (P.loop[i]) break; const c = Math.abs(P.bend[i]!); if (c > 1 / 23) { const u = T * Math.sqrt(Math.max(0.02, (1 / c - 4.2) / 19)); most = Math.min(most, Math.sqrt(u * u + 2 * 26 * Math.max(0, q - 3))); } }
    const lift = k.speed > most, brake = k.speed > most * 1.06, gas = !lift && k.speed < T * (o.foot ?? 9); w.step([{ steer: Math.round(steer * 127), btn: brake ? KEY.BRAKE : gas ? KEY.GAS : 0 }]); res.time++; if (n % 6 === 0) res.at.push([k.x, k.z]);
    for (const e of w.events) { if (e.k === 'wall') res.hit++; if (e.k === 'fall') { res.fell++; lost = true; } } if (!k.rescue) { res.low = Math.min(res.low, k.speed); res.top = Math.max(res.top, k.speed); } if (res.fell > 2) break;
  }
  return res;
}
/** What a way brings, in seconds: the road's time minus its own. */
export function gain(t: Track, way: number, o: Parameters<typeof trip>[4] = {}) { const b = t.paths[way]!, a = trip(t, 0, b.from - 40, b.to + 40, o), c = trip(t, way, b.from - 40, b.to + 40, o); return { gain: (a.time - c.time) / 60, main: a, way: c }; }

/** The widest free lane beside the moving things, at the worst moment, for each place where something moves over the road. n: how often anything is in the way, 0..1. A mouth and a door close the whole road: for them see `shuts`. */
export function lanes(t: Track): { u: number; free: number; n: number; models: string[] }[] {
  const L = t.def.hazards ?? [], s = newSpot(), o = { x: 0, y: 0, z: 0, a: 0 }, KART = 0.75, places: { m: number; h: number[] }[] = [], over: [m: number, d: number, tick: number][][] = [];
  L.forEach((h, k) => {
    const list: [number, number, number][] = (over[k] = []); if (h.kind === 'bite' || h.kind === 'gate' || h.kind === 'pins') return;
    for (let q = 0; q < 240; q++) {
      const tick = (q / 240) * h.period * 60; hazardAt(h, tick, o);
      const p = t.road; let i = -1, best = 1e9; for (let j = 0; j < p.n; j++) { const e = (p.x[j]! - o.x) ** 2 + (p.z[j]! - o.z) ** 2; if (e < best && Math.abs(p.y[j]! - o.y) < 5) { best = e; i = j; } } if (i < 0) continue;
      t.probe(o.x, o.y, o.z, 0, i, s); const dy = o.y - s.y; if (Math.abs(s.d) > s.half + h.r || dy < -h.r || dy > 1.5 + h.r) continue; list.push([s.m, s.d, tick]);
      const f = places.find((e) => Math.abs(e.m - s.m) < 6); if (!f) places.push({ m: s.m, h: [k] }); else if (!f.h.includes(k)) f.h.push(k);
    }
  });
  return places.map((f) => {
    const i = Math.floor(f.m / t.road.step), half = t.road.half[i]!, span = Math.max(...f.h.map((k) => L[k]!.period)); let free = 99, n = 0, tries = 0;
    for (let tick = 0; tick < span * 60; tick += 3) {
      const cut: [number, number][] = []; for (const k of f.h) { const P = L[k]!.period * 60, q = Math.floor(((tick % P) / P) * 240), e = over[k]!.find((c) => Math.abs(c[2] - (q / 240) * P) < 1e-6 && Math.abs(c[0] - f.m) < 8); if (e) cut.push([e[1] - L[k]!.r, e[1] + L[k]!.r]); }
      cut.sort((a, b) => a[0] - b[0]); let at = -half, wide = 0; for (const [a, b] of cut) { wide = Math.max(wide, a - at); at = Math.max(at, b); } wide = Math.max(wide, half - at); free = Math.min(free, wide / KART / 2); tries++; if (cut.length) n++;
    }
    return { u: t.road.u[i]!, free, n: n / tries, models: f.h.map((k) => L[k]!.model) };
  });
}

/** Mouths and doors: the part of the time in which one gets through. */
export const shuts = (t: Track) => (t.def.hazards ?? []).filter((h) => h.kind === 'bite' || h.kind === 'gate').map((h) => { let n = 0; for (let q = 0; q < 300; q++) if (hazardAt(h, (q / 300) * h.period * 60).b > 0.9) n++; return { model: h.model, open: n / 300 }; });

/** Is a point on the surface of one of the roads? */
export function onRoad(t: Track, x: number, y: number, z: number, room = 0.5): boolean {
  return t.paths.some((p) => { for (let i = 0; i < p.n; i++) { if (Math.abs(p.y[i]! - y) > 3.5 || p.gap[i]) continue; const dx = x - p.x[i]!, dz = z - p.z[i]!; if (Math.abs(dx * p.tx[i]! + dz * p.tz[i]!) < 0.8 && Math.hypot(dx, dz) < p.half[i]! - room) return true; } return false; });
}
/** Share of the lap with an open edge on the main road. */
export const open = (t: Track) => { let n = 0; for (let i = 0; i < t.road.n; i++) if (t.road.edgeL[i] === EDGE_OPEN || t.road.edgeR[i] === EDGE_OPEN) n++; return n / t.road.n; };
