/** Driving: steering, engine, grip, drift, hops, boosts, slopes, jumps, falling and being lifted back, loops. Owner: physics.
 *  How it fits together: vx, vy, vz is the truth. k.speed (along the nose) is worked out from it in every tick, so whoever wants to push or stop a kart changes the velocity.
 *  drive() counts down boost, hop, spin, squash, zap, rescue, safe; items.ts counts down shield, gold and roll. */
import { circle, type Frame, newFrame, newSpot, type Place, SURF_ROUGH, SURF_SLICK, type Spot, type Track } from './track.ts';
import { CLASSES, type Drive, GO_TICK, GRAVITY, HZ, CARS, KEY, type KartState } from './types.ts';
import type { World } from './world.ts';

const DT = 1 / HZ;
/** Ticks of the push from two turning wheels. */ const WHEELS = 78;
/** Seconds that the engine needs for about two thirds of its top speed. */ const TAU = 1.05;
export const BRAKE = 34, REVERSE = 9, /** Push 1 adds this much top speed. */ BOOST = 0.35;
/** Tightest radius of normal steering: standing, and what comes on top at full speed. */ const TURN = 5, WIDEN = 17;
/** Curvature of a drift: steering in, straight, out. */ export const DRIFT_IN = 1 / 13, DRIFT_MID = 1 / 19, DRIFT_OUT = 1 / 44;
/** Charge at which blue, orange and violet are ready, and the boost they give: ticks and push. */
export const TIERS = [52, 116, 200] as const, PAY = [[42, 0.75], [72, 0.9], [114, 1]] as const;
/** Ticks from the first moment of a fall until the kart drives again, and what is left when the crane puts it above the road. */ export const RESCUE = 96, CRANE = 66;
/** Sideways hold on the plastic: rolling, and sliding in a drift. After a drift, or after a hard knock, it comes back only as the body turns straight again (k.slide), so the car glides on for a third of a second. */ const GRIP = 10, GLIDE = 3.4;
const HOP = 3.7, HOP_TICKS = 45, ARMED = 140, FASTEST_FALL = 45; /** k.hop while a trick is running. */ export const TRICK = 200;
/** So far below the edge of a road the kart is still helped up onto it. */ const LIP = 0.9;

/** Gives a kart a push for some ticks. push 0..1. Used by pads, drifts, items. */
export function boost(w: World, k: KartState, ticks: number, push: number, by: 'drift' | 'pad' | 'wheels' | 'turbo' | 'trick' | 'start' | 'draft' | 'gold') {
  if (k.rescue) return; k.boost = Math.max(k.boost, ticks); k.push = Math.max(k.push, push); w.emit({ k: 'boost', pid: k.id, by });
}
/** Tightest radius of normal steering at a speed. t: top speed of the class. */
export const turnRadius = (v: number, t: number) => { const x = Math.abs(v) / t; return x < 1 ? TURN + WIDEN * x * x : (TURN + WIDEN) * x; };
/** Curvature of a drift. tight: 1 steering in, -1 out. */
export const driftBend = (tight: number, v: number, t: number) => { const x = v / t; return (tight > 0 ? DRIFT_MID + (DRIFT_IN - DRIFT_MID) * tight : DRIFT_MID + (DRIFT_MID - DRIFT_OUT) * tight) / (x < 1 ? 0.55 + 0.45 * x : 1 + 0.6 * (x - 1)); };
/** Top speed of a kart on a level road without a boost. */
export const topSpeed = (w: World, k: KartState) => CLASSES[w.setup.speed]!.top * (1 + 0.012 * CARS[k.car]!.speed) * (1 + 0.006 * Math.min(10, k.buttons));

/** The point L further along the way, d to the right; from the end of a branch on along the main road. A loop that begins on the way there counts as a straight road, so that one can steer at the point. (Who is in a loop steers by d alone, see `hold`.) */
export function ahead(t: Track, path: number, s: number, L: number, d: number, o: Place): Place {
  let p = t.paths[path]!, q = s + L; if (path && q > p.length) { q += p.to - p.length; s += p.to - p.length; p = t.road; }
  for (const l of p.loops) { let e = l.a - s; if (p.closed && e < 0) e += p.length; if (e >= 0 && e < L) { const u = L - e; p.point(l.a, d, o); o.x += l.tx * u; o.z += l.tz * u; return o; } }
  return p.point(q, d, o);
}
/** The wheel that brings a car in a loop over to d. Only there: it knows nothing of the nose, so on the road the car would swing to and fro. Nobody needs it to get through: the track itself carries a car along, and without steering its d stays as it is. */
export const hold = (k: KartState, d: number) => Math.max(-1, Math.min(1, (d - k.d) * 0.35));

const seen = newSpot(), aim: Place = { x: 0, y: 0, z: 0, yaw: 0, nx: 0, ny: 1, nz: 0 };

/** n: place in w.karts. was: the buttons of the last tick. Moves the kart and refreshes w.spots[n]. */
export function drive(w: World, k: KartState, n: number, q: Drive, was: number) {
  const s = w.spots[n]!, T0 = CLASSES[w.setup.speed]!.top, stat = CARS[k.car]!; let want = q.steer / 127, btn = q.btn;
  if (k.safe) k.safe--; if (k.rescue) return crane(w, k, s);
  if (w.tick <= GO_TICK) { grid(w, k, btn); if (w.tick < GO_TICK) { k.steer += (want - k.steer) * 0.2; return; } }
  if (k.done) { want = calm(w, k, s); btn = k.speed < T0 * (jumpAhead(w.track, s) ? 1 : 0.78) ? KEY.GAS : 0; was = 0; }
  if (k.boost && !--k.boost) k.push = 0; if (k.zap) k.zap--; if (k.squash) k.squash--;
  const spun = k.spin > 0; if (spun) { k.spin--; want = 0; btn = 0; }

  // The wheel: quick for the small movements of a tilted phone, eased for a key that is simply down or up.
  const most = want * k.steer < 0 || Math.abs(want) < Math.abs(k.steer) ? 0.2 : 0.12; k.steer += Math.max(-most, Math.min(most, (want - k.steer) * 0.4));
  if (k.loop) return looping(w, k, n, btn, spun, T0);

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
    if (spun || k.squash || k.speed < T0 * (soft ? 0.6 : 0.35) || k.air > 45) endDrift(k);
    else if (!(btn & KEY.DRIFT)) { const p = PAY[k.tier - 1]; endDrift(k); if (p) boost(w, k, p[0], p[1], 'drift'); }
  } else if (!air && btn & KEY.DRIFT && k.hop && k.hop < 100 && Math.abs(want) > 0.15 && k.speed > T0 * 0.4 && !k.squash) { k.drift = Math.sign(want); k.charge = 0; k.tier = 0; k.hop = 0; w.emit({ k: 'drift', pid: k.id }); }
  const tight = k.drift ? k.steer * k.drift : 0;
  if (k.drift && !air && !soft) {
    // Steering in charges half as fast again, steering out a fifth slower.
    k.charge = Math.min(999, k.charge + (tight > 0.7 ? 1 + (w.tick & 1) : tight > 0.25 ? (w.tick & 3 ? 1 : 2) : tight < -0.5 ? (w.tick % 5 ? 1 : 0) : 1));
    if (k.tier < 3 && k.charge >= TIERS[k.tier]!) { k.tier++; w.emit({ k: 'tier', pid: k.id, n: k.tier }); }
  }

  // The nose. Yaw grows to the left.
  const f0 = k.speed, hopping = k.hop > 0 && k.hop < 100;
  // A banked road carries the car round: the same wheel turns it more, most of all towards the low side.
  const ny = air ? 1 : s.ny, low = air ? 0 : (Math.cos(k.yaw) * s.nx - Math.sin(k.yaw) * s.nz) * (k.drift || Math.sign(k.steer)), lean = (1 + 0.45 * Math.max(0, -low)) * Math.min(1.45, 1 / ny);
  if (k.drift) k.yaw -= k.drift * driftBend(tight, f0, T0) * f0 * DT * (air ? 0.5 : lean);
  else if (air && !hopping) k.yaw -= k.steer * 0.9 * DT;
  else k.yaw -= (k.steer * f0 * (1 + 0.03 * stat.grip) * lean * DT) / turnRadius(f0, T0);
  // Behind a loop that rolls out everybody who drives into it the wrong way, a car with its nose to it would stand for ever with full gas: too slow to turn, and back in again. So the nose comes round by itself there (over the middle of the road if a rim is in the way) and the car keeps rolling away from the loop.
  if (!air && !spun) for (const L of w.track.paths[s.path]!.loops) if (s.s > L.b && s.s < L.b + 10) {
    let e = s.yaw - k.yaw; e -= Math.round(e / (2 * Math.PI)) * 2 * Math.PI; const far = Math.abs(e), rim = far > 1.7 && s.half - Math.abs(s.d) < 2; k.yaw += (rim ? Math.sign(s.d) * -1 : far > 3 && k.steer ? -Math.sign(k.steer) : Math.sign(e)) * ROUND * Math.max(0, Math.min(1, far * 2 - 1.5)) * DT;
    const x = Math.sin(s.yaw), z = Math.cos(s.yaw), out = k.vx * x + k.vz * z; if (far > 1.7 && out < 7) { const a = Math.min(7 - out, LIFT * DT); k.vx += x * a; k.vz += z * a; }
  }
  if (k.yaw > Math.PI) k.yaw -= 2 * Math.PI; else if (k.yaw < -Math.PI) k.yaw += 2 * Math.PI;

  // The velocity as the nose sees it, in the surface: f along the nose, r to its right. (Both directions have length 1 and stand square on each other, also on a steep bank.)
  const nx = air ? 0 : s.nx, nz = air ? 0 : s.nz, sy = Math.sin(k.yaw), cy = Math.cos(k.yaw), up = -(sy * nx + cy * nz) / ny, lf = Math.sqrt(1 + up * up), fx = sy / lf, fy = up / lf, fz = cy / lf, rx = fy * nz - fz * ny, ry = fz * nx - fx * nz, rz = fx * ny - fy * nx, vy = -(nx * k.vx + nz * k.vz) / ny;
  let f = k.vx * fx + vy * fy + k.vz * fz, r = k.vx * rx + vy * ry + k.vz * rz;
  const had = Math.sqrt(f * f + r * r);
  // A wall took speed away: it takes the climbing along. (A blast from below, which lifts the kart, does not count.)
  if (!air && f0 > 2 && had < f0 * 0.9 && k.vy > 0 && k.vy < (f0 * up) / lf + 3) k.vy *= had / f0;
  // Grip pulls the velocity towards the nose. In a bend most of the sideways speed becomes forward speed again.
  const grip = air ? (hopping ? 3 : 1.5) : spun ? 1.5 : (slick ? 1.8 : soft ? 6 : k.drift ? GLIDE : GRIP + (GLIDE - GRIP) * Math.max(0, Math.min(1, (Math.abs(k.slide) - 0.09) * 3.7))) * (1 + 0.08 * stat.grip), r1 = r - r * grip * DT;
  if (!spun && f > 1 && Math.abs(r) < f * 0.7) f += (Math.sqrt(had * had - r1 * r1) - f) * (slick ? 0.4 : k.drift ? 0.88 : 0.65 + 0.06 * stat.grip); r = r1;

  if (!air) {
    const slope = up / lf, top = topSpeed(w, k) * Math.max(k.boost ? 1 + BOOST * k.push : 1, k.gold ? 1.2 : 1) * (soft ? 0.55 : 1) * (k.zap ? 0.7 : 1) * (k.squash ? 0.5 : 1) * (1 - slope * (slope > 0 ? 0.5 : 0.45));
    if (spun) { const a = (Math.abs(f) * 1.6 + 6) * (1 - 0.12 * stat.weight); // a heavy car rolls on for longer
      f = Math.abs(f) < a * DT ? 0 : f - Math.sign(f) * a * DT; }
    else if (btn & KEY.BRAKE) f += (f > 0 ? -BRAKE : -14 * (1 + f / REVERSE)) * DT;
    else if (btn & KEY.GAS || k.boost) {
      let a: number;
      if (f > top) a = -(f - top) * (soft || k.zap || k.squash ? 2.6 : 1.5) - 0.5;
      else if (f < 0) a = BRAKE; else if (k.boost) a = Math.min(62, (top - f) * 5 + 8);
      else { a = Math.max(1, (T0 / (TAU * (1 - 0.09 * stat.accel))) * (1 - f / top)); if (k.charge && !k.drift) a *= 0.12; }
      f += a * DT;
    } else if (f > 0) f = Math.max(0, f - (3.5 + 0.16 * f + Math.max(0, f - top) * 1.5 + (f > 1 ? GRAVITY * slope * 0.3 : 0)) * DT); else f = Math.min(0, f + 10 * DT);
  }
  // Who (nearly) stands on a steep bank slides down it.
  if (!air && ny < 0.94 && f < 7 && f > -7) r -= ry * GRAVITY * 0.9 * (1 - Math.abs(f) / 7) * DT;
  if (!k.drift && k.charge) k.charge--; // wheels that spin after a start that was too early
  k.speed = f; k.vx = fx * f + rx * r; k.vz = fz * f + rz * r;

  // Move. The kart flies its own way and the road only catches it, so crests and ramps throw it off by themselves.
  const y0 = k.y, path0 = s.path, h0 = k.y - s.y, s0 = s.s, d0 = s.d;
  // Where a steep bank flattens out its high side sinks away under the car: there it is held down, otherwise it would sail over the rim.
  let pull = GRAVITY; if (s.on === 0 && k.hop < 100 && h0 < 2.5 && (!k.ground || ny < 0.97)) { const p = w.track.paths[s.path]!, e = Math.max(Math.abs(p.ry[s.i]!), Math.abs(p.ry[p.wrap(s.i - 20)]!)); if (e > 0.2) pull += 110 * e; }
  k.vy = Math.max(-FASTEST_FALL, k.vy - pull * DT); k.x += k.vx * DT; k.y += k.vy * DT; k.z += k.vz * DT;
  w.track.probe(k.x, k.y, k.z, k.path, k.i, s);
  if (s.loop && enter(w, k, n)) return;
  if (s.loop) { k.ground = 0; if (++k.air > 400) return fall(w, k); } // still flies above the track of a loop, which soon comes up to it
  else if (s.path === path0) touch(w, k, s, y0, h0, LIP); else touch(w, k, s, y0, y0 - s.y, 1.6);
  if (k.rescue) return;
  if (!k.ground) { k.air = Math.min(9999, k.air + 1); k.nx -= k.nx * 0.05; k.nz -= k.nz * 0.05; k.ny += (1 - k.ny) * 0.05; }
  else {
    if (k.air) { if (k.air >= 20) w.emit({ k: 'land', pid: k.id }); if (k.hop === TRICK) { boost(w, k, 50, 0.85, 'trick'); k.hop = 0; } if (!k.hop && btn & KEY.DRIFT) k.hop = 12; k.air = 0; }
    k.nx += (s.nx - k.nx) * 0.3; k.ny += (s.ny - k.ny) * 0.3; k.nz += (s.nz - k.nz) * 0.3;
    if (s.on === 0) k.back = Math.floor(s.m);
    if (!spun) pads(w, k, s, path0, s0, d0);
  }
  // How far the body is turned further than the nose, for the picture: the same sign as yaw.
  k.slide += ((k.drift ? -k.drift * (0.36 + 0.16 * tight) : air || spun ? 0 : -k.steer * 0.07 * Math.min(1, Math.abs(f) / T0)) - k.slide) * (k.drift ? 0.14 : 0.08);
  if (k.done) { k.wrong = k.astray = 0; return; }
  wake(w, k, T0);
  if (!(w.tick & 3)) {
    if (f > 3 && !k.drift && !spun && Math.cos(k.yaw - s.yaw) < -0.25) { k.astray = Math.min(80, k.astray + 4); if (k.astray >= 48) k.wrong = 1; }
    else if (k.astray) { k.astray = Math.max(0, k.astray - 10); if (!k.astray) k.wrong = 0; }
  }
  if (btn & (KEY.GAS | KEY.BRAKE) && k.ground && Math.abs(f) < 1.5 && Math.abs(r) < 2) { if (++k.stuck >= 240) fall(w, k); } else if (k.stuck) k.stuck = Math.max(0, k.stuck - 4);
}
const endDrift = (k: KartState) => { k.drift = 0; k.charge = 0; k.tier = 0; k.hop = 0; };
/** Driven onto a pad in this tick? path0, s0, d0: where the car was before. */
function pads(w: World, k: KartState, s: Spot, path0: number, s0: number, d0: number) {
  for (const p of w.track.pads) {
    if (p.path !== s.path || s.d < p.d0 || s.d > p.d1 || !over(w.track, p, s.s) || (path0 === p.path && d0 >= p.d0 && d0 <= p.d1 && over(w.track, p, s0))) continue;
    if (!p.wheels) { boost(w, k, 60, 1, 'pad'); continue; }
    // The wheels grip the car: what it slides to the side goes, the nose comes round to the road, and out it shoots.
    let e = s.yaw - k.yaw; e -= Math.round(e / (2 * Math.PI)) * 2 * Math.PI; if (Math.abs(e) > 1.2) continue; endDrift(k); if (!k.loop) k.yaw += e * 0.6;
    const T0 = CLASSES[w.setup.speed]!.top, v = Math.max(Math.abs(k.speed), T0) + 0.12 * T0; if (k.loop) k.speed = k.speed < 0 ? -v : v; else { k.vx = Math.sin(k.yaw) * v; k.vz = Math.cos(k.yaw) * v; k.speed = v; } boost(w, k, WHEELS, 1.3, 'wheels');
  }
}
const over = (t: Track, p: { path: number; s0: number; s1: number }, s: number) => { let q = s - p.s0; if (!p.path) { if (q < 0) q += t.length; else if (q >= t.length) q -= t.length; } return q >= 0 && q <= p.s1 - p.s0; };

// ---- Loops
//
// A car that drives into a loop is held by its track until it comes out at the other end. Its place is k.s (distance along the path) and k.d (to the right of the middle); x, y, z, the normal and the velocity follow from them in every tick, so whoever reads those sees the truth.
// The track counts as if it were rolled out flat behind the way in: k.yaw is the yaw on that flat road, so nothing turns over at the top, and it is right again at the end without doing anything. k.speed is the speed along the track, negative if the nose points backwards.
// The speed to the side is the part of vx, vy, vz along the track's right. Who wants to push a car in a loop changes k.speed and that part (see `shove` in collide.ts); k.vx *= 0.7 together with k.speed *= 0.7 is right too.

/** How much gravity counts there. Real gravity would need 50 units a second at the bottom: this much takes a car without an engine from its top speed down to two thirds of it at the highest point, whatever the size of the loop. */
const PULL = 0.15, /** No slower than this part of the top speed, so that everybody gets through, also after a hit right before it. */ SLOWEST = 0.6, /** How quickly it gets there. */ LIFT = 45, /** Room that a car needs to the rim. */ RIM = 0.8, /** How quickly a nose that points the wrong way comes round, radians a second. */ ROUND = 4;
const fr = newFrame();
/** Puts a car in a loop where k.s and k.d say, with f along the track and r to its right. */
export function seat(w: World, k: KartState, n: number, f: number, r: number) {
  const p = w.track.paths[k.path]!, o = p.frame(k.s, k.d, 0, fr); k.x = o.x; k.y = o.y; k.z = o.z; k.nx = o.ux; k.ny = o.uy; k.nz = o.uz; k.vx = o.fx * f + o.rx * r; k.vy = o.fy * f + o.ry * r; k.vz = o.fz * f + o.rz * r; w.track.ride(k.path, k.s, k.d, w.spots[n]!);
}
/** The car has reached the track of a loop: from now on that holds it. False: it is still in the air above it. */
function enter(w: World, k: KartState, n: number): boolean {
  const s = w.spots[n]!, p = w.track.paths[s.path]!, L = p.loops[s.loop - 1]!, o = p.frame(s.s, s.d, 0, fr), high = (k.x - o.x) * o.ux + (k.y - o.y) * o.uy + (k.z - o.z) * o.uz; if (high > 0.5 && !k.ground) return false;
  const f = k.vx * L.tx + k.vz * L.tz, r = k.vz * L.tx - k.vx * L.tz, pay = PAY[k.tier - 1], back = Math.cos(k.yaw - L.yaw) < 0; if (k.drift) { endDrift(k); if (pay) boost(w, k, pay[0], pay[1], 'drift'); }
  if (k.hop === TRICK) boost(w, k, 50, 0.85, 'trick'); k.hop = 0; k.loop = s.loop; k.path = s.path; k.s = s.s; k.d = s.d; k.speed = back ? -f : f; k.ground = 1; k.air = k.stuck = k.charge = 0; w.emit({ k: 'loop', pid: k.id }); seat(w, k, n, f, r); return true;
}
/** One tick in a loop. */
function looping(w: World, k: KartState, n: number, btn: number, spun: boolean, T0: number) {
  const s = w.spots[n]!, p = w.track.paths[k.path]!, L = p.loops[k.loop - 1]!, s0 = k.s, d0 = k.d, o = p.frame(k.s, k.d, 0, fr), lim = p.half[p.wrap(Math.round(k.s / p.step))]! - RIM;
  let face = Math.cos(k.yaw - L.yaw) < 0 ? -1 : 1, f = k.speed * face, r = k.vx * o.rx + k.vy * o.ry + k.vz * o.rz, a = (L.yaw - k.yaw + (face < 0 ? Math.PI : 0)) % (2 * Math.PI); if (a > Math.PI) a -= 2 * Math.PI; else if (a < -Math.PI) a += 2 * Math.PI;
  // Along: gravity, engine, brake.
  const top = topSpeed(w, k) * Math.max(k.boost ? 1 + BOOST * k.push : 1, k.gold ? 1.2 : 1) * (k.zap ? 0.7 : 1) * (k.squash ? 0.5 : 1); f -= ((PULL * T0 * T0) / L.r) * o.fy * DT;
  if (spun) f -= (f * 0.8 + 3) * (1 - 0.12 * CARS[k.car]!.weight) * DT; else if (btn & KEY.BRAKE) f -= BRAKE * 0.5 * DT; else if (f > top) f -= ((f - top) * 1.2 + 0.5) * DT; else if (btn & KEY.GAS || k.boost) f += Math.min((top - f) * 5 + 2, k.boost ? 62 : Math.max(1, (T0 / (TAU * (1 - 0.09 * CARS[k.car]!.accel))) * (1 - f / top))) * DT; else f -= (2 + 0.1 * f) * DT;
  if (f < SLOWEST * T0) f = Math.min(SLOWEST * T0, f + LIFT * DT * (f < 0 ? 2 : 1));
  // Sideways: the nose follows the wheel, the car follows the nose; towards a rim it gets slower and slower, so it never knocks against it.
  // With the nose the wrong way round it comes about first.
  const about = face < 0 && !spun; if (about) a += (Math.abs(a) > 0.15 ? Math.sign(a) : k.steer < 0 ? -1 : 1) * ROUND * DT; else a += ((spun ? a : k.steer * 0.28 * face) - a) * 0.12;
  r += ((about ? 0 : f * Math.sin(a)) - r) * Math.min(1, (spun ? 2 : 10) * DT);
  const side = r < 0 ? -1 : 1, room = Math.max(0, lim - side * k.d) * 7; if (r * side > room) { r = side * room; if (!spun && !about && a * side > 0) a += (Math.asin(Math.min(1, room / Math.max(8, f))) * side - a) * 0.3; }
  k.s += f * DT; k.d += r * DT; if (Math.abs(k.d) > lim) k.d -= Math.sign(k.d) * Math.min(Math.abs(k.d) - lim, 3 * DT); k.yaw = L.yaw - a + (face < 0 ? Math.PI : 0); if (k.yaw > Math.PI) k.yaw -= 2 * Math.PI; else if (k.yaw < -Math.PI) k.yaw += 2 * Math.PI;
  face = Math.cos(k.yaw - L.yaw) < 0 ? -1 : 1; k.speed = f * face; k.ground = 1; k.slide += ((spun ? 0 : -k.steer * 0.07) - k.slide) * 0.14; if (k.draft) k.draft = Math.max(0, k.draft - 2); if (k.s < L.a) k.s = L.a;
  if (k.s < L.b) { seat(w, k, n, f, r); if (!spun) { const v = k.speed; pads(w, k, s, k.path, s0, d0); if (k.speed !== v) seat(w, k, n, k.speed * face, r); } return; }
  // Out again, on the level road behind it.
  k.loop = 0; k.s = Math.max(k.s, L.b + 0.02); const q = p.frame(k.s, k.d, 0, fr), h = q.fx * f + q.rx * r, v = q.fz * f + q.rz * r; k.x = q.x; k.y = q.y; k.z = q.z; k.nx = q.ux; k.ny = q.uy; k.nz = q.uz; k.vx = h; k.vz = v; k.vy = q.fy * f + q.ry * r; k.speed = h * Math.sin(k.yaw) + v * Math.cos(k.yaw);
  w.track.probe(k.x, k.y, k.z, k.path, Math.floor(k.s / p.step), s); k.path = s.path; k.i = s.i; k.d = s.d; k.back = Math.floor(s.m); if (!spun) pads(w, k, s, k.path, s0, d0);
}
/** Forward, right and up of a car as the picture and the camera need them: on hills and banks, in the air, and upside down in a loop. Smooth also where a loop begins and ends, and for states that are mixed from two ticks (x, y, z, yaw and the normal are enough). x, y, z: the car's place between the wheels. */
export function frameOf(t: Track, k: KartState, o: Frame = newFrame()): Frame {
  o.x = k.x; o.y = k.y; o.z = k.z; o.loop = k.loop; const L = k.loop ? t.paths[k.path]?.loops[k.loop - 1] : undefined;
  if (L) {
    let q = Math.atan2(-(k.nx * L.tx + k.nz * L.tz), k.ny) / (2 * Math.PI); if (q < 0) q++; const c = circle(L, q), a = L.yaw - k.yaw, x = Math.cos(a), y = Math.sin(a);
    o.fx = c.fx * x + c.rx * y; o.fy = c.fy * x + c.ry * y; o.fz = c.fz * x + c.rz * y; o.rx = c.rx * x - c.fx * y; o.ry = c.ry * x - c.fy * y; o.rz = c.rz * x - c.fz * y; o.ux = c.ux; o.uy = c.uy; o.uz = c.uz; return o;
  }
  let ux = k.nx, uy = k.ny, uz = k.nz, l = Math.sqrt(ux * ux + uy * uy + uz * uz) || 1; ux /= l; uy /= l; uz /= l; const s = Math.sin(k.yaw), c = Math.cos(k.yaw), e = s * ux + c * uz; let x = s - ux * e, y = -uy * e, z = c - uz * e; l = Math.sqrt(x * x + y * y + z * z) || 1; x /= l; y /= l; z /= l;
  o.fx = x; o.fy = y; o.fz = z; o.ux = ux; o.uy = uy; o.uz = uz; o.rx = y * uz - z * uy; o.ry = z * ux - x * uz; o.rz = x * uy - y * ux; return o;
}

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
    if (p.gap[i] || p.loop[i]) continue; // a loop is no ground to land on
    const L = p.half[i]! + p.vergeL[i]!, R = p.half[i]! + p.vergeR[i]!, id = p.index * 65536 + i;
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
  if (k.rescue) return; k.rescue = RESCUE; k.loop = 0; k.spin = k.squash = k.boost = k.push = k.draft = k.stuck = k.astray = k.wrong = 0; endDrift(k); w.emit({ k: 'fall', pid: k.id });
}
function crane(w: World, k: KartState, s: Spot) {
  const t = w.track, p = t.road; k.rescue--;
  if (k.rescue > CRANE) { k.vx *= 0.96; k.vz *= 0.96; k.vy = k.ground ? 0 : Math.max(-FASTEST_FALL, k.vy - GRAVITY * DT); k.x += k.vx * DT; k.y += k.vy * DT; k.z += k.vz * DT; return; }
  if (k.rescue === CRANE) {
    // Back to the last good place. When a gap comes soon there is no room to get up speed for the jump, so over to the other side.
    let i = p.wrap(Math.floor(k.back / p.step)), gap = -1; while (p.loop[i]) i = p.wrap(i - 1); for (let j = 0; j < 34 / p.step; j++) if (p.gap[p.wrap(i + j)]) gap = j; if (gap >= 0) while (p.gap[p.wrap(i + gap + 1)]) gap++; if (gap >= 0) i = p.wrap(i + gap + Math.ceil(5 / p.step));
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
  const d = ((k.id % 3) - 1) * 1.8; if (k.loop) return hold(k, d); const p = ahead(w.track, s.path, s.s, 7 + Math.max(0, k.speed) * 0.35, d, aim); return steerTo(k, p.x, p.z, CLASSES[w.setup.speed]!.top);
}
const jumpAhead = (t: Track, s: Spot) => { const p = t.paths[s.path]!; for (let j = 0; j < 40; j += 3) if (p.gap[p.wrap(s.i + j)]) return true; return false; };
/** The wheel (-1..1, right is positive) that brings a kart onto a point: along the circle through both. */
export function steerTo(k: KartState, x: number, z: number, t: number) {
  const dx = x - k.x, dz = z - k.z, sy = Math.sin(k.yaw), cy = Math.cos(k.yaw), a = dx * sy + dz * cy, b = dz * sy - dx * cy; if (a < 0) return b < 0 ? -1 : 1;
  return Math.max(-1, Math.min(1, ((2 * b) / Math.max(1, dx * dx + dz * dz)) * turnRadius(k.speed, t)));
}
