/** Driving: steering, engine, grip, drift, hops, boosts, slopes, jumps, falling and being lifted back. Owner: physics.
 *  How it fits together: vx, vy, vz is the truth. k.speed (along the nose) is worked out from it in every tick, so whoever wants to push or stop a kart changes the velocity.
 *  drive() counts down boost, hop, spin, squash, zap, rescue, safe; items.ts counts down shield, gold, ink and roll. */
import { newSpot, type Place, SURF_ROUGH, SURF_SLICK, type Spot, type Track } from './track.ts';
import { CLASSES, type Drive, GO_TICK, GRAVITY, HZ, KARTS, KEY, type KartState } from './types.ts';
import type { World } from './world.ts';

const DT = 1 / HZ;
/** Seconds that the engine needs for about two thirds of its top speed. */ const TAU = 1.3;
export const BRAKE = 34, REVERSE = 9, /** Push 1 adds this much top speed. */ BOOST = 0.35;
/** Tightest radius of normal steering: standing, and what comes on top at full speed. */ const TURN = 5, WIDEN = 19;
/** Curvature of a drift: steering in, straight, out. */ export const DRIFT_IN = 1 / 12.5, DRIFT_MID = 1 / 18, DRIFT_OUT = 1 / 38;
/** Charge at which blue, orange and violet are ready, and the boost they give: ticks and push. */
export const TIERS = [52, 116, 200] as const, PAY = [[42, 0.75], [72, 0.9], [114, 1]] as const;
/** Ticks from the first moment of a fall until the kart drives again, and what is left when the crane puts it above the road. */ export const RESCUE = 96, CRANE = 66;
const HOP = 4.2, HOP_TICKS = 45, ARMED = 140, FASTEST_FALL = 45; /** k.hop while a trick is running. */ export const TRICK = 200;
/** So far below the edge of a road the kart is still helped up onto it. */ const LIP = 0.9;

/** Gives a kart a push for some ticks. push 0..1. Used by pads, drifts, items. */
export function boost(w: World, k: KartState, ticks: number, push: number, by: 'drift' | 'pad' | 'key' | 'trick' | 'start' | 'draft' | 'gold') {
  if (k.rescue) return; k.boost = Math.max(k.boost, ticks); k.push = Math.max(k.push, push); w.emit({ k: 'boost', pid: k.id, by });
}
/** Tightest radius of normal steering at a speed. t: top speed of the class. */
export const turnRadius = (v: number, t: number) => { const x = Math.abs(v) / t; return x < 1 ? TURN + WIDEN * x * x : (TURN + WIDEN) * x; };
/** Curvature of a drift. tight: 1 steering in, -1 out. */
export const driftBend = (tight: number, v: number, t: number) => { const x = v / t; return (tight > 0 ? DRIFT_MID + (DRIFT_IN - DRIFT_MID) * tight : DRIFT_MID + (DRIFT_MID - DRIFT_OUT) * tight) / (x < 1 ? 0.55 + 0.45 * x : 1 + 0.6 * (x - 1)); };
/** Top speed of a kart on a level road without a boost. */
export const topSpeed = (w: World, k: KartState) => CLASSES[w.setup.speed]!.top * (1 + 0.02 * KARTS[k.kart]!.speed) * (1 + 0.006 * Math.min(10, k.buttons));

/** The point L further along the way, d to the right; from the end of a branch on along the main road. */
export function ahead(t: Track, path: number, s: number, L: number, d: number, o: Place): Place {
  const p = t.paths[path]!; return path && s + L > p.length ? t.road.point(p.to + s + L - p.length, d, o) : p.point(s + L, d, o);
}

const seen = newSpot(), aim: Place = { x: 0, y: 0, z: 0, yaw: 0, nx: 0, ny: 1, nz: 0 };

/** n: place in w.karts. was: the buttons of the last tick. Moves the kart and refreshes w.spots[n]. */
export function drive(w: World, k: KartState, n: number, q: Drive, was: number) {
  const s = w.spots[n]!, T0 = CLASSES[w.setup.speed]!.top, stat = KARTS[k.kart]!; let want = q.steer / 127, btn = q.btn;
  if (k.safe) k.safe--; if (k.rescue) return crane(w, k, s);
  if (w.tick <= GO_TICK) { grid(w, k, btn); if (w.tick < GO_TICK) { k.steer += (want - k.steer) * 0.2; return; } }
  if (k.done) { want = calm(w, k, s); btn = k.speed < T0 * (jumpAhead(w.track, s) ? 1 : 0.78) ? KEY.GAS : 0; was = 0; }
  if (k.boost && !--k.boost) k.push = 0; if (k.zap) k.zap--; if (k.squash) k.squash--;
  const spun = k.spin > 0; if (spun) { k.spin--; want = 0; btn = 0; }

  // The wheel: quick for the small movements of a tilted phone, eased for a key that is simply down or up.
  const most = want * k.steer < 0 || Math.abs(want) < Math.abs(k.steer) ? 0.16 : 0.09; k.steer += Math.max(-most, Math.min(most, (want - k.steer) * 0.35));

  // DRIFT pressed: a trick on a ramp or just after it, otherwise a hop.
  if (btn & ~was & KEY.DRIFT && !k.squash) {
    if (k.ground) {
      const p = w.track.paths[s.path]!;
      if (k.speed > 10 && p.ramps.length && p.lift(s.s, s.d) > 0) k.hop = ARMED;
      else { k.hop = HOP_TICKS; k.ground = 0; k.air = 0; k.vy += HOP; w.emit({ k: 'hop', pid: k.id }); }
    } else if (!k.hop && k.air <= 22 && (s.on === 2 || k.y - s.y > 0.2)) { k.hop = TRICK; w.emit({ k: 'trick', pid: k.id }); }
  }
  if (k.hop && k.hop < TRICK && --k.hop === 100) k.hop = 0;

  // A verge or a rough road slows. Between two roads that part (no barrier, but ground) it is like on the road.
  const boosted = k.boost > 0 || k.gold > 0, air = !k.ground, wedge = s.on === 1 && !Number.isFinite(s.d < 0 ? s.left : s.right);
  const soft = !boosted && (s.surf === SURF_ROUGH || s.on === 3 || (s.on === 1 && !wedge)), slick = s.surf === SURF_SLICK && s.on === 0;

  // Drift: begins when the kart lands from the hop with the button and the wheel held.
  if (k.drift) {
    if (spun || k.squash || k.speed < T0 * (soft ? 0.6 : 0.4) || k.air > 45) endDrift(k);
    else if (!(btn & KEY.DRIFT)) { const p = PAY[k.tier - 1]; endDrift(k); if (p) boost(w, k, p[0], p[1], 'drift'); }
  } else if (!air && btn & KEY.DRIFT && k.hop && k.hop < 100 && Math.abs(want) > 0.2 && k.speed > T0 * 0.45 && !k.squash) { k.drift = Math.sign(want); k.charge = 0; k.tier = 0; k.hop = 0; w.emit({ k: 'drift', pid: k.id }); }
  const tight = k.drift ? k.steer * k.drift : 0;
  if (k.drift && !air && !soft) {
    // Steering in charges half as fast again, steering out a fifth slower.
    k.charge = Math.min(999, k.charge + (tight > 0.7 ? 1 + (w.tick & 1) : tight > 0.25 ? (w.tick & 3 ? 1 : 2) : tight < -0.5 ? (w.tick % 5 ? 1 : 0) : 1));
    if (k.tier < 3 && k.charge >= TIERS[k.tier]!) { k.tier++; w.emit({ k: 'tier', pid: k.id, n: k.tier }); }
  }

  // The nose. Yaw grows to the left.
  const f0 = k.speed, hopping = k.hop > 0 && k.hop < 100;
  if (k.drift) k.yaw -= k.drift * driftBend(tight, f0, T0) * f0 * DT * (air ? 0.5 : 1);
  else if (air && !hopping) k.yaw -= k.steer * 0.9 * DT;
  else k.yaw -= (k.steer * f0 * (1 + 0.03 * stat.grip) * DT) / turnRadius(f0, T0);
  if (k.yaw > Math.PI) k.yaw -= 2 * Math.PI; else if (k.yaw < -Math.PI) k.yaw += 2 * Math.PI;

  // The velocity as the nose sees it, on the surface: f along the nose, r to its right.
  const sy = Math.sin(k.yaw), cy = Math.cos(k.yaw), up = air ? 0 : -(sy * s.nx + cy * s.nz) / s.ny, side = air ? 0 : -(sy * s.nz - cy * s.nx) / s.ny, lf = Math.sqrt(1 + up * up), lr = Math.sqrt(1 + side * side);
  let f = (k.vx * sy + k.vz * cy) * lf, r = (k.vz * sy - k.vx * cy) * lr;
  const had = Math.sqrt(f * f + r * r);
  // A wall took speed away: it takes the climbing along. (A blast from below, which lifts the kart, does not count.)
  if (!air && f0 > 2 && had < f0 * 0.9 && k.vy > 0 && k.vy < (f0 * up) / lf + 3) k.vy *= had / f0;
  // Grip pulls the velocity towards the nose. In a bend most of the sideways speed becomes forward speed again.
  const grip = air ? (hopping ? 3 : 1.5) : spun ? 1.5 : (slick ? 1.8 : soft ? 6 : k.drift ? 5 : 8.5) * (1 + 0.08 * stat.grip), r1 = r - r * grip * DT;
  if (!spun && f > 1 && Math.abs(r) < f * 0.7) f += (Math.sqrt(had * had - r1 * r1) - f) * (slick ? 0.4 : k.drift ? 0.88 : 0.55); r = r1;

  if (!air) {
    const slope = up / lf, top = topSpeed(w, k) * Math.max(k.boost ? 1 + BOOST * k.push : 1, k.gold ? 1.2 : 1) * (soft ? 0.55 : 1) * (k.zap ? 0.7 : 1) * (k.squash ? 0.5 : 1) * (1 - slope * (slope > 0 ? 0.5 : 0.45));
    if (spun) { const a = Math.abs(f) * 1.6 + 6; f = Math.abs(f) < a * DT ? 0 : f - Math.sign(f) * a * DT; }
    else if (btn & KEY.BRAKE) f += (f > 0 ? -BRAKE : -14 * (1 + f / REVERSE)) * DT;
    else if (btn & KEY.GAS || k.boost) {
      let a: number;
      if (f > top) a = -(f - top) * (soft || k.zap || k.squash ? 2.6 : 1.5) - 0.5;
      else if (f < 0) a = BRAKE; else if (k.boost) a = Math.min(62, (top - f) * 5 + 8);
      else { a = Math.max(1, (T0 / (TAU * (1 - 0.08 * stat.accel))) * (1 - f / top)); if (k.charge && !k.drift) a *= 0.12; }
      f += a * DT;
    } else if (f > 0) f = Math.max(0, f - (3.5 + 0.16 * f + Math.max(0, f - top) * 1.5 + (f > 1 ? GRAVITY * slope * 0.3 : 0)) * DT); else f = Math.min(0, f + 10 * DT);
  }
  if (!k.drift && k.charge) k.charge--; // wheels that spin after a start that was too early
  k.speed = f; const fh = f / lf, rh = r / lr; k.vx = sy * fh - cy * rh; k.vz = cy * fh + sy * rh;

  // Move. The kart flies its own way and the road only catches it, so crests and ramps throw it off by themselves.
  const y0 = k.y, path0 = s.path, h0 = k.y - s.y, s0 = s.s, d0 = s.d;
  k.vy = Math.max(-FASTEST_FALL, k.vy - GRAVITY * DT); k.x += k.vx * DT; k.y += k.vy * DT; k.z += k.vz * DT;
  w.track.probe(k.x, k.y, k.z, k.path, k.i, s);
  if (s.path === path0) touch(w, k, s, y0, h0, LIP); else touch(w, k, s, y0, y0 - s.y, 1.6);
  if (k.rescue) return;
  if (!k.ground) { k.air = Math.min(9999, k.air + 1); k.nx -= k.nx * 0.05; k.nz -= k.nz * 0.05; k.ny += (1 - k.ny) * 0.05; }
  else {
    if (k.air) { if (k.air >= 20) w.emit({ k: 'land', pid: k.id }); if (k.hop === TRICK) { boost(w, k, 50, 0.85, 'trick'); k.hop = 0; } if (!k.hop && btn & KEY.DRIFT) k.hop = 12; k.air = 0; }
    k.nx += (s.nx - k.nx) * 0.3; k.ny += (s.ny - k.ny) * 0.3; k.nz += (s.nz - k.nz) * 0.3;
    if (s.on === 0) k.back = Math.floor(s.m);
    if (!spun) for (const p of w.track.pads) if (p.path === s.path && s.d >= p.d0 && s.d <= p.d1 && over(w.track, p, s.s) && !(path0 === p.path && d0 >= p.d0 && d0 <= p.d1 && over(w.track, p, s0))) boost(w, k, 60, 1, 'pad');
  }
  // How far the body is turned further than the nose, for the picture: the same sign as yaw.
  k.slide += ((k.drift ? -k.drift * (0.36 + 0.16 * tight) : air || spun ? 0 : -k.steer * 0.07 * Math.min(1, Math.abs(f) / T0)) - k.slide) * 0.14;
  if (k.done) { k.wrong = k.astray = 0; return; }
  wake(w, k, T0);
  if (!(w.tick & 3)) {
    if (f > 3 && !k.drift && !spun && Math.cos(k.yaw - s.yaw) < -0.25) { k.astray = Math.min(80, k.astray + 4); if (k.astray >= 48) k.wrong = 1; }
    else if (k.astray) { k.astray = Math.max(0, k.astray - 10); if (!k.astray) k.wrong = 0; }
  }
  if (btn & (KEY.GAS | KEY.BRAKE) && k.ground && Math.abs(f) < 1.5 && Math.abs(r) < 2) { if (++k.stuck >= 240) fall(w, k); } else if (k.stuck) k.stuck = Math.max(0, k.stuck - 4);
}
const endDrift = (k: KartState) => { k.drift = 0; k.charge = 0; k.tier = 0; k.hop = 0; };
const over = (t: Track, p: { path: number; s0: number; s1: number }, s: number) => { let q = s - p.s0; if (!p.path) { if (q < 0) q += t.length; else if (q >= t.length) q -= t.length; } return q >= 0 && q <= p.s1 - p.s0; };

/** Before GO the charge counts how long GAS is held. Pressed around the last light it gives a flying start; much too early the wheels spin. */
function grid(w: World, k: KartState, btn: number) {
  if (w.tick < GO_TICK) { k.charge = btn & KEY.GAS ? Math.min(999, k.charge + 1) : 0; return; }
  const h = k.charge, q = h > 100 ? -1 : h >= 36 && h <= 70 ? 2 : h > 0 ? 1 : 0; k.charge = q < 0 ? 55 : 0; w.emit({ k: 'start', pid: k.id, q });
  if (q > 0) { k.vx += Math.sin(k.yaw) * q * 4; k.vz += Math.cos(k.yaw) * q * 4; boost(w, k, q > 1 ? 66 : 34, q > 1 ? 1 : 0.6, 'start'); }
}

/** Is there road under the wheels? y0: height before the step, h0: height above the surface then. */
function touch(w: World, k: KartState, s: Spot, y0: number, h0: number, lip: number) {
  const past = s.d < 0 ? (s.on === 3 ? s.left : -s.half) - s.d : s.d - (s.on === 3 ? s.right : s.half);
  const firm = s.on < 2 || (s.on === 3 && past < 1.5) || (s.on === 2 && past > 0 && past < 0.3), h = k.y - s.y, under = h < 0 && !k.ground && h0 < -lip;
  if (firm && !under && h < 0.15) {
    const climb = -(s.nx * k.vx + s.nz * k.vz) / s.ny;
    if (h <= 0) {
      k.y = Math.min(s.y, Math.max(k.y, y0 + 0.4 + Math.max(0, climb) * DT));
      // The height gained is better than the normal: at the lip of a ramp the normal is already level.
      const real = (k.y - y0) * HZ; k.vy = k.ground && Math.abs(real - climb) < 0.5 * Math.hypot(k.vx, k.vz) + 1 ? real : climb; k.ground = 1; return;
    }
    if (k.ground && k.vy < climb + 3) return; // skims over a small crest
  }
  if (k.ground) { k.ground = 0; k.air = 0; if (k.hop > 100 && k.hop < TRICK) { k.hop = TRICK; w.emit({ k: 'trick', pid: k.id }); } }
  if (k.y < w.track.def.floor || k.air > 400) return fall(w, k);
  if (firm && !under) return;
  // Nothing of this road below. Perhaps another piece of it, further down.
  const t = below(w.track, k.x, Math.max(k.y, y0), k.z);
  if (t) {
    if (k.y > t.y) return;
    let far = t.m - k.back; far -= Math.round(far / w.track.length) * w.track.length; if (far > 60) return fall(w, k); // no such short cuts
    k.y = t.y; k.vy = -(t.nx * k.vx + t.nz * k.vz) / t.ny; k.ground = 1; Object.assign(s, t); return;
  }
  if (k.y < s.y - 6 || (k.air > 72 && k.y < s.y - 1.5)) fall(w, k);
}

/** Which samples of the roads are near a place seen from above: one list for every square of 8 x 8. */
const maps = new WeakMap<Track, Map<number, number[]>>(), cell = (x: number, z: number) => (Math.floor(x / 8) + 512) * 1024 + Math.floor(z / 8) + 512;
function mapOf(t: Track) {
  let m = maps.get(t); if (m) return m; maps.set(t, (m = new Map()));
  for (const p of t.paths) for (let i = 0; i < p.n; i++) {
    if (p.gap[i]) continue; const L = p.half[i]! + p.vergeL[i]!, R = p.half[i]! + p.vergeR[i]!, id = p.index * 65536 + i;
    for (let d = -L; ; d = Math.min(R, d + 3)) { const c = cell(p.x[i]! + p.rx[i]! * d, p.z[i]! + p.rz[i]! * d), a = m.get(c); if (!a) m.set(c, [id]); else if (a[a.length - 1] !== id) a.push(id); if (d >= R) break; }
  }
  return m;
}
/** The highest road below a point. The answer is only good until the next call. */
export function below(t: Track, x: number, y: number, z: number): Spot | null {
  let best = -Infinity, id = -1; const list = mapOf(t).get(cell(x, z)); if (!list) return null;
  for (const e of list) {
    const p = t.paths[e >> 16]!, i = e & 65535, dx = x - p.x[i]!, dz = z - p.z[i]!, a = dx * p.tx[i]! + dz * p.tz[i]!; if (a > 1 || a < -1) continue;
    const d = (dx * p.rx[i]! + dz * p.rz[i]!) / (p.rx[i]! * p.rx[i]! + p.rz[i]! * p.rz[i]!); if (d < -p.half[i]! - p.vergeL[i]! || d > p.half[i]! + p.vergeR[i]!) continue;
    const h = p.y[i]! + p.ry[i]! * d; if (h <= y + 0.3 && h > best) { best = h; id = e; }
  }
  if (id < 0) return null; const o = t.probe(x, best, z, id >> 16, id & 65535, seen); return o.on < 2 && o.y <= y + 0.5 ? o : null;
}

/** The kart is lost: it falls on for a moment, then the crane brings it back. */
export function fall(w: World, k: KartState) {
  if (k.rescue) return; k.rescue = RESCUE; k.spin = k.squash = k.boost = k.push = k.draft = k.stuck = k.astray = k.wrong = 0; endDrift(k); w.emit({ k: 'fall', pid: k.id });
}
function crane(w: World, k: KartState, s: Spot) {
  const t = w.track, p = t.road; k.rescue--;
  if (k.rescue > CRANE) { k.vx *= 0.96; k.vz *= 0.96; k.vy = k.ground ? 0 : Math.max(-FASTEST_FALL, k.vy - GRAVITY * DT); k.x += k.vx * DT; k.y += k.vy * DT; k.z += k.vz * DT; return; }
  if (k.rescue === CRANE) {
    // Back to the last good place. When a gap comes soon there is no room to get up speed for the jump, so over to the other side.
    let i = p.wrap(Math.floor(k.back / p.step)), gap = -1; for (let j = 0; j < 34 / p.step; j++) if (p.gap[p.wrap(i + j)]) gap = j; if (gap >= 0) while (p.gap[p.wrap(i + gap + 1)]) gap++; if (gap >= 0) i = p.wrap(i + gap + Math.ceil(5 / p.step));
    const o = p.point(i * p.step, ((k.id % 3) - 1) * 1.4, aim); k.x = o.x; k.y = o.y + 5; k.z = o.z; k.yaw = o.yaw; k.vx = k.vy = k.vz = k.speed = k.slide = k.steer = 0; k.nx = o.nx; k.ny = o.ny; k.nz = o.nz; k.ground = 0; k.air = 0;
    t.probe(k.x, o.y, k.z, 0, i, s); k.path = s.path; k.i = s.i; k.d = s.d; k.m = s.m; k.back = Math.floor(s.m); w.emit({ k: 'rescue', pid: k.id });
  }
  const u = k.rescue / CRANE; k.y = s.y + 5 * u * u; if (!k.rescue) { k.ground = 1; k.safe = 120; }
}

/** Behind another kart, close and in line, the air is easier: after 1.5 s it gives a little boost. */
function wake(w: World, k: KartState, T0: number) {
  let on = false;
  if (!k.boost && k.speed > T0 * 0.7) {
    const fx = Math.sin(k.yaw), fz = Math.cos(k.yaw);
    for (const o of w.karts) { if (o === k || o.speed < T0 * 0.6 || o.rescue) continue; const x = o.x - k.x, z = o.z - k.z, a = x * fx + z * fz, b = z * fx - x * fz, h = o.y - k.y; if (a > 2 && a < 9.5 && b < 1.5 && b > -1.5 && h < 2 && h > -2) { on = true; break; } }
  }
  if (!on) { if (k.draft) k.draft = Math.max(0, k.draft - 2); return; }
  if (w.tick % 3 && ++k.draft >= 60) { k.draft = 0; boost(w, k, 50, 0.6, 'draft'); }
}

/** Steering of a kart that has finished: calmly along the middle, each in its own lane. */
function calm(w: World, k: KartState, s: Spot) {
  const p = ahead(w.track, s.path, s.s, 7 + Math.max(0, k.speed) * 0.35, ((k.id % 3) - 1) * 1.8, aim); return steerTo(k, p.x, p.z, CLASSES[w.setup.speed]!.top);
}
const jumpAhead = (t: Track, s: Spot) => { const p = t.paths[s.path]!; for (let j = 0; j < 40; j += 3) if (p.gap[p.wrap(s.i + j)]) return true; return false; };
/** The wheel (-1..1, right is positive) that brings a kart onto a point: along the circle through both. */
export function steerTo(k: KartState, x: number, z: number, t: number) {
  const dx = x - k.x, dz = z - k.z, sy = Math.sin(k.yaw), cy = Math.cos(k.yaw), a = dx * sy + dz * cy, b = dz * sy - dx * cy; if (a < 0) return b < 0 ? -1 : 1;
  return Math.max(-1, Math.min(1, ((2 * b) / Math.max(1, dx * dx + dz * dz)) * turnRadius(k.speed, t)));
}
