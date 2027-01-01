/** Contact: barriers, kart against kart, moving hazards. Owner: collisions.
 *  vx, vy, vz is the truth of a kart's motion; speed follows it here so that whoever reads it in the same tick is not misled.
 *  Answers of the helpers go into fixed objects: nothing is created in a tick, phones replay many ticks at once. */
import { hit } from './items.ts';
import { seat } from './drive.ts';
import { biting, EDGE_MOUTH, EDGE_OPEN, foot, type Frame, type HazardDef, hazardAt, newFrame, newMoment, onto, type Path, type Spot, type Track } from './track.ts';
import { BODY, HZ, CARS, type KartState } from './types.ts';
import type { World } from './world.ts';

const DT = 1 / HZ, clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
/** Height of the barriers above the edge of the road. Who is higher flies over. */
export const WALL_H = 1.6;
/** Size of a kart after the battery's shock (the picture should use the same). */
export const SMALL = 0.6;

export { foot, onto };

/** Smallest distance of two short level sticks (middle, direction, half length), and the direction from the second to the first. */
export const near = { dist: 0, nx: 0, nz: 0 };
export function sticks(ax: number, az: number, ux: number, uz: number, ha: number, bx: number, bz: number, vx: number, vz: number, hb: number) {
  const rx = ax - bx, rz = az - bz, c = ux * rx + uz * rz, e = vx * rx + vz * rz, b = ux * vx + uz * vz, den = 1 - b * b;
  let s = den > 1e-6 ? clamp((b * e - c) / den, -ha, ha) : 0, t = b * s + e; if (t > hb || t < -hb) { t = clamp(t, -hb, hb); s = clamp(b * t - c, -ha, ha); }
  let dx = rx + ux * s - vx * t, dz = rz + uz * s - vz * t, l = Math.sqrt(dx * dx + dz * dz); near.dist = l;
  if (l < 1e-4) { dx = rx; dz = rz; l = Math.sqrt(dx * dx + dz * dz); if (l < 1e-4) { dx = 1; dz = 0; l = 1; } }
  near.nx = dx / l; near.nz = dz / l;
}

/** The barrier beside a body: level normal that points back onto the road, and the room left between the two (negative: the body is in it). */
export const rim = { room: 0, nx: 0, nz: 0 };
/** verge: how much of a verge counts as ground. */
function line(p: Path, i: number, f: number, d: number, side: number, fx: number, fz: number, half: number, r: number, verge = 99) {
  const j = p.wrap(i + 1), v = side < 0 ? p.vergeL : p.vergeR, a = p.half[i]! + Math.min(verge, v[i]!), b = p.half[j]! + Math.min(verge, v[j]!), lim = a + (b - a) * f;
  // Where the road changes its width the barrier stands across: its true normal decides, otherwise karts would be shoved aside without a touch.
  const g = (b - a) / p.step, c = Math.max(0.2, 1 - side * p.bend[i]! * lim), l = Math.sqrt(c * c + g * g), cr = (-side * c) / l, ct = g / l;
  let tx = p.tx[i]! + (p.tx[j]! - p.tx[i]!) * f, tz = p.tz[i]! + (p.tz[j]! - p.tz[i]!) * f; const h = Math.sqrt(tx * tx + tz * tz) || 1; tx /= h; tz /= h;
  rim.nx = -tz * cr + tx * ct; rim.nz = tx * cr + tz * ct; rim.room = ((lim - side * d) * c) / l - r - half * Math.abs(fx * rim.nx + fz * rim.nz);
}
/** Furthest place to one side that still belonged to the road at this sample. */
const reach = (p: Path, i: number, side: number) => { const e = (side < 0 ? p.edgeL : p.edgeR)[i]; return e === EDGE_MOUTH ? Infinity : p.half[i]! + (e === EDGE_OPEN ? 0 : (side < 0 ? p.vergeL : p.vergeR)[i]!); };

/** Looks for the barrier beside a body and fills `rim`. s: fresh spot of the body. fx, fz, half, r: its shape. i0, d0: where it was on the same path a tick ago (i0 < 0: unknown).
 *  False: nothing there, or the body is above it, below the road, or already behind it. */
export function barrier(t: Track, s: Spot, x: number, y: number, z: number, fx: number, fz: number, half: number, r: number, i0: number, d0: number): boolean {
  const p = t.paths[s.path]!, side = s.d < 0 ? -1 : 1, lim = side < 0 ? -s.left : s.right;
  if (lim === Infinity) {
    if ((side < 0 ? p.edgeL : p.edgeR)[s.f < 0.5 ? s.i : p.wrap(s.i + 1)] !== EDGE_MOUTH) return false;
    // A mouth: two roads lie side by side. The body has to be on one of them; where it is on neither, the nearer edge holds it.
    line(p, s.i, s.f, s.d, side, fx, fz, half, r, 4); if (rim.room >= 0 || rim.room < -4 || y > s.y + WALL_H || y < s.y - 1.5) return false;
    const a = rim.room, nx = rim.nx, nz = rim.nz, q = other(t, s, x, y, z);
    if (q) { const sd = foot.d < 0 ? -1 : 1; line(q, foot.i, foot.f, foot.d, sd, fx, fz, half, r, 0); if (rim.room >= 0) return false; if (rim.room > a) return (sd < 0 ? q.edgeL : q.edgeR)[foot.i] !== EDGE_OPEN; }
    rim.room = a; rim.nx = nx; rim.nz = nz; return true;
  }
  const edge = s.y + p.ry[s.i]! * (side * lim - s.d); if (y > edge + WALL_H || y < edge - 1.5) return false;
  if (i0 >= 0 && side * d0 > Math.max(reach(p, p.wrap(i0), side), reach(p, p.wrap(i0 + 1), side)) + 0.6) return false;
  line(p, s.i, s.f, s.d, side, fx, fz, half, r); return true;
}
/** The road that joins at this place, with `foot` on it. */
function other(t: Track, s: Spot, x: number, y: number, z: number): Path | null {
  const high = (p: Path) => Math.abs(p.y[foot.i]! + p.ry[foot.i]! * foot.d - y) > 3.5;
  if (s.path) { const b = t.paths[s.path]!; onto(t.road, x, z, Math.floor((s.s < b.length / 2 ? b.from + s.s : b.to - b.length + s.s) / t.road.step)); return high(t.road) ? null : t.road; }
  let best: Path | null = null, out = 1e9, at = 0;
  for (let k = 1; k < t.paths.length; k++) for (let b = t.paths[k]!, e = 0; e < 2; e++) {
    let q = s.m - (e ? b.to : b.from); q -= Math.round(q / t.length) * t.length; if (q > 60 || q < -60) continue;
    onto(b, x, z, Math.floor(clamp(e ? b.length + q : q, 0, b.length - 1) / b.step)); if (high(b) || foot.s <= 0 || foot.s >= b.length) continue;
    const o = Math.abs(foot.d) - b.half[foot.i]!; if (o < out) { out = o; best = b; at = foot.i; }
  }
  if (best) onto(best, x, z, at); return best;
}

/** Moves a kart level and keeps it on the surface. */
function shift(w: World, k: KartState, n: number, dx: number, dz: number) {
  const s = w.spots[n]!, y = s.y; k.x += dx; k.z += dz; w.track.probe(k.x, k.y, k.z, s.path, s.i, s); if (k.ground && Math.abs(s.y - y) < 1) k.y += s.y - y;
}
/** Changes the velocity; on the ground it stays in the surface. */
function kick(k: KartState, dx: number, dz: number, fx: number, fz: number) { k.vx += dx; k.vz += dz; k.speed += dx * fx + dz * fz; if (k.ground && k.ny > 0.3) k.vy -= (k.nx * dx + k.nz * dz) / k.ny; }
const endDrift = (k: KartState) => { k.drift = 0; k.charge = 0; k.tier = 0; };
/** How far below / above the road a kart may be and still count as on it. */
const lost = (w: World, k: KartState, n: number) => k.rescue > 0 || k.y < w.spots[n]!.y - 1.5;

// ---- Barriers

/** Keeps a kart between the barriers. Called right after drive(). */
export function walls(w: World, k: KartState, n: number) {
  if (k.loop) return; // the track holds it
  const s = w.spots[n]!, lim = s.d < 0 ? -s.left : s.right;
  if ((s.d < 0 ? -s.d : s.d) + 2.6 < (lim === Infinity ? s.half : lim) || k.rescue) return;
  let fx = Math.sin(k.yaw), fz = Math.cos(k.yaw);
  if (!barrier(w.track, s, k.x, k.y, k.z, fx, fz, BODY.half, BODY.r, s.path === k.path ? k.i : -1, k.d)) {
    // Came down just behind the barrier, where a little ground still carries it: off it goes, nobody drives along there.
    if (s.on === 3 && k.ground) { const o = s.d < 0 ? -0.08 : 0.08; shift(w, k, n, -Math.cos(s.yaw) * o, Math.sin(s.yaw) * o); }
    return;
  }
  if (rim.room < 0.03 && k.ground && (w.tick + k.id) % 6 === 0 && Math.abs(k.speed) > 6) w.emit({ k: 'scrape', pid: k.id, side: s.d < 0 ? -1 : 1, f: Math.min(1, Math.abs(k.speed) / 30) });
  if (rim.room >= 0) return;
  const nx = rim.nx, nz = rim.nz, deep = -rim.room, vn = k.vx * nx + k.vz * nz, into = vn < 0 ? -vn : 0;
  // What the last tick brought in goes out again. What is more (the blunt end of a barrier, the tip between two roads) goes out over a few ticks.
  const out = Math.min(deep, into * DT + 0.25) * (s.ny > 0.5 ? s.ny : 1);
  if (into > 0) {
    const vx = k.vx, vz = k.vz, tx = vx - vn * nx, tz = vz - vn * nz, vt = Math.sqrt(tx * tx + tz * tz);
    // The rims are low, round and smooth: they lead a car round rather than stop it. Of a slanting knock a part becomes speed along the rim, and the rest is a light scrape. Only who drives straight at it bounces off.
    const all = Math.sqrt(vx * vx + vz * vz), back = Math.min(5, into * clamp((into - 5) * 0.03, 0, 0.3)), keep = vt > 0.01 ? Math.max(0, Math.min(all * (1 - Math.min(0.01, into * 0.0008)), vt + into * Math.max(0, 0.45 - (0.5 * into) / all)) - 0.02 * into - Math.max(0, into - 12) * 0.2) / vt : 0;
    // The nose turns along the barrier, so that nobody stays glued to it: head on towards the way of the road, otherwise the way it goes already.
    const fn = fx * nx + fz * nz;
    if (fn < 0 && k.speed > -1) {
      const along = fz * nx - fx * nz, angle = Math.asin(Math.min(1, -fn)), turn = Math.min(Math.max(0.022 + angle * 0.16, into > 5 ? angle * Math.min(0.35, into * 0.02) : 0), angle + 0.02);
      k.yaw += (Math.abs(along) < 0.25 ? Math.sin(s.yaw - k.yaw) : along) >= 0 ? turn : -turn; fx = Math.sin(k.yaw); fz = Math.cos(k.yaw);
    }
    k.vx = tx * keep + nx * back; k.vz = tz * keep + nz * back; k.speed = k.vx * fx + k.vz * fz; if (k.ground && k.ny > 0.3) k.vy -= (k.nx * (k.vx - vx) + k.nz * (k.vz - vz)) / k.ny;
    if (into > 13) { endDrift(k); k.boost >>= 1; }
    // Leaning on a barrier is no knock: there the depth is just the way of one tick.
    if (into > 5 && (into > 9 || deep < into * DT * 0.95)) w.emit({ k: 'wall', pid: k.id, x: k.x - nx * BODY.r, y: k.y + 0.5, z: k.z - nz * BODY.r, f: clamp((into - 2) / 18, 0.05, 1) });
  }
  shift(w, k, n, nx * out, nz * out);
}

// ---- Kart against kart

const N = 8, F = () => new Float64Array(N), X = F(), Z = F(), FX = F(), FZ = F(), EASE = F(), WX = F(), WZ = F(), ROOM = F(), MOST = F(), GX = F(), GZ = F(), LEAN = F(), PAIR = new Uint8Array(N * N);
const size = (k: KartState) => (k.zap ? SMALL : 1), tall = (k: KartState) => BODY.h * size(k), WEIGHT: number[] = CARS.map((q) => q.weight);
/** How easily a kart is pushed: 1 / mass. */
export const ease = (k: KartState) => (k.gold ? 0.15 : k.zap ? 2.6 : 1 / (1 + 0.2 * (WEIGHT[k.car] ?? 0)));
/** A shove to the side (units a second, right is positive) breaks the hold of the wheels for a moment: the body swings round a little, and while it does the car slides (see GLIDE in drive.ts). */
const skid = (k: KartState, side: number) => { if (!k.drift) k.slide = clamp(k.slide + side * 0.06, -0.45, 0.45); };
/** The knock between two cars. Springy, but nobody is thrown off; a soft touch still parts the two a little. */
const spring = (into: number, ea: number, eb: number) => Math.min(into + Math.max(into * 0.6, Math.min(into, 1.5)), 21) / (ea + eb);
/** How deep two cars are in each other. near.nx, nz: which way to push them, level. MX, MZ: what the level velocities count towards that.
 *  On a steep bank the cars lean, and what looks narrow from above is wide enough: there everything is measured in the plane of the road (GX, GZ: level direction in which it rises, LEAN: how much longer it is along that than it looks). */
let MX = 0, MZ = 0;
function gap(a: number, b: number, sa: number, sb: number) {
  const e = LEAN[a]!; if (e < 0.03) { sticks(X[a]!, Z[a]!, FX[a]!, FZ[a]!, BODY.half * sa, X[b]!, Z[b]!, FX[b]!, FZ[b]!, BODY.half * sb); MX = near.nx; MZ = near.nz; return BODY.r * (sa + sb) - near.dist; }
  const gx = GX[a]!, gz = GZ[a]!, x = X[a]! - X[b]!, z = Z[a]! - Z[b]!, g = (x * gx + z * gz) * e, h = (FX[a]! * gx + FZ[a]! * gz) * e, i = (FX[b]! * gx + FZ[b]! * gz) * e, ax = FX[a]! + gx * h, az = FZ[a]! + gz * h, bx = FX[b]! + gx * i, bz = FZ[b]! + gz * i, l = Math.sqrt(ax * ax + az * az), m = Math.sqrt(bx * bx + bz * bz);
  sticks(x + gx * g, z + gz * g, ax / l, az / l, BODY.half * sa, 0, 0, bx / m, bz / m, BODY.half * sb); const n = near.nx * gx + near.nz * gz; MX = near.nx + gx * n * e; MZ = near.nz + gz * n * e; const c = n * (e / (1 + e)); near.nx -= gx * c; near.nz -= gz * c; return BODY.r * (sa + sb) - near.dist;
}

const most = (a: number, v: number) => { if (v > MOST[a]!) MOST[a] = v; };
export function karts(w: World) {
  const K = w.karts, n = Math.min(N, K.length); let any = false; for (let a = 0; a < n; a++) if (K[a]!.loop) { looped(w, n); break; }
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
    const p = K[a]!, q = K[b]!, dx = p.x - q.x, dz = p.z - q.z, dy = p.y - q.y, on = dx < 2.6 && dx > -2.6 && dz < 2.6 && dz > -2.6 && dy < tall(q) && -dy < tall(p) && !p.rescue && !q.rescue && !p.loop && !q.loop; PAIR[a * N + b] = on ? 1 : 0; if (on) any = true;
  }
  if (!any) return;
  for (let a = 0; a < n; a++) { const k = K[a]!; X[a] = k.x; Z[a] = k.z; FX[a] = Math.sin(k.yaw); FZ[a] = Math.cos(k.yaw); EASE[a] = ease(k); ROOM[a] = NaN; MOST[a] = 0; const h = Math.sqrt(k.nx * k.nx + k.nz * k.nz); LEAN[a] = k.ground && k.ny > 0.5 ? 1 / k.ny - 1 : 0; GX[a] = h > 1e-6 ? -k.nx / h : 1; GZ[a] = h > 1e-6 ? -k.nz / h : 0; }
  // Knocks: each pair once.
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (PAIR[a * N + b]) {
    const p = K[a]!, q = K[b]!, deep = gap(a, b, size(p), size(q)); if (deep <= 0) continue;
    const nx = near.nx, nz = near.nz, vn = (p.vx - q.vx) * MX + (p.vz - q.vz) * MZ, into = vn < 0 ? -vn : 0, dy = p.y - q.y;
    // Coming down on somebody: flat if small, otherwise a little hop, and gently to the side.
    const up = dy > tall(q) * 0.45 && !p.ground && p.vy < 0 ? p : -dy > tall(p) * 0.45 && !q.ground && q.vy < 0 ? q : null;
    if (up) { const low = up === p ? q : p; if (low.zap && !up.zap) hit(w, low, 'squash', up.id); up.vy = 3.5; most(a, 0.14); most(b, 0.14); continue; }
    most(a, into * DT + 0.25); most(b, into * DT + 0.25);
    if (p.gold && !q.gold) hit(w, q, 'gold', p.id); else if (q.gold && !p.gold) hit(w, p, 'gold', q.id);
    if (into < 0.3) continue;
    const ea = EASE[a]!, eb = EASE[b]!, j = spring(into, ea, eb);
    kick(p, nx * j * ea, nz * j * ea, FX[a]!, FZ[a]!); kick(q, -nx * j * eb, -nz * j * eb, FX[b]!, FZ[b]!);
    if (into > 2) { skid(p, (nz * FX[a]! - nx * FZ[a]!) * j * ea); skid(q, -(nz * FX[b]! - nx * FZ[b]!) * j * eb); }
    if (into > 1.8 && (into > 7 || deep < into * DT * 0.95)) w.emit({ k: 'bump', pid: p.id, other: q.id, f: clamp(into / 14, 0.08, 1) });
  }
  // Apart again: a few rounds, in which the barriers push back.
  for (let round = 0; round < 12; round++) {
    let deepest = 0;
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (PAIR[a * N + b]) {
      const deep = gap(a, b, size(K[a]!), size(K[b]!)); if (deep <= 1e-4) continue;
      const ea = EASE[a]!, eb = EASE[b]!, e = deep / (ea + eb); X[a]! += near.nx * e * ea; Z[a]! += near.nz * e * ea; X[b]! -= near.nx * e * eb; Z[b]! -= near.nz * e * eb; if (deep > deepest) deepest = deep;
    }
    if (deepest < 1e-3) break;
    for (let a = 0; a < n; a++) {
      const k = K[a]!, dx = X[a]! - k.x, dz = Z[a]! - k.z; if (!dx && !dz) continue;
      if (ROOM[a] !== ROOM[a]) { // not asked yet (NaN)
        const s = w.spots[a]!, lim = s.d < 0 ? -s.left : s.right; ROOM[a] = Infinity;
        if (Math.abs(s.d) + 3 > (lim === Infinity ? s.half : lim) && !lost(w, k, a) && barrier(w.track, s, k.x, k.y, k.z, FX[a]!, FZ[a]!, BODY.half, BODY.r, -1, 0) && rim.room > -1) { ROOM[a] = Math.max(0, rim.room); WX[a] = rim.nx; WZ[a] = rim.nz; }
      }
      const room = ROOM[a]! + dx * WX[a]! + dz * WZ[a]!; if (room < 0) { X[a]! -= WX[a]! * room; Z[a]! -= WZ[a]! * room; }
    }
  }
  // Nobody jumps aside: who sits deep in another one (just put down, or landed on it) comes out over a few ticks.
  for (let a = 0; a < n; a++) { const k = K[a]!, dx = X[a]! - k.x, dz = Z[a]! - k.z; if (!dx && !dz) continue; const l = Math.sqrt(dx * dx + dz * dz), e = Math.min(1, Math.max(0.25, MOST[a]!) / l); shift(w, k, a, dx * e, dz * e); }
}

// ---- In a loop

/** A car as seen on the track rolled out flat: s along, d to the right, its speeds in both directions, and the nose. */
interface Flat { s: number; d: number; f: number; r: number; c: number; n: number }
const A: Flat = { s: 0, d: 0, f: 0, r: 0, c: 1, n: 0 }, B: Flat = { s: 0, d: 0, f: 0, r: 0, c: 1, n: 0 }, fr: Frame = newFrame();
function flat(w: World, k: KartState, n: number, o: Flat) {
  const s = w.spots[n]!, yaw = s.yaw - k.yaw; o.c = Math.cos(yaw); o.n = Math.sin(yaw);
  if (k.loop) { const q = w.track.paths[k.path]!.frame(k.s, k.d, 0, fr); o.s = k.s; o.d = k.d; o.f = k.speed * (o.c < 0 ? -1 : 1); o.r = k.vx * q.rx + k.vy * q.ry + k.vz * q.rz; }
  else { const x = Math.sin(s.yaw), z = Math.cos(s.yaw); o.s = s.s; o.d = s.d; o.f = k.vx * x + k.vz * z; o.r = k.vz * x - k.vx * z; }
}
/** Gives a car another speed along and across the track, and moves it. */
export function shove(w: World, k: KartState, n: number, df: number, dr: number, ds: number, dd: number) {
  const s = w.spots[n]!; if (!k.loop) { const x = Math.sin(s.yaw), z = Math.cos(s.yaw); kick(k, x * df - z * dr, z * df + x * dr, Math.sin(k.yaw), Math.cos(k.yaw)); if (ds || dd) shift(w, k, n, x * ds - z * dd, z * ds + x * dd); return; }
  flat(w, k, n, A); const p = w.track.paths[k.path]!, L = p.loops[k.loop - 1]!, lim = s.half - BODY.r, f = A.f + df; k.s = clamp(k.s + ds, L.a, L.b - 0.01); k.d = clamp(k.d + dd, -lim, lim); k.speed = A.c < 0 ? -f : f; seat(w, k, n, f, A.r + dr);
}
/** Cars that touch while at least one of them is in a loop. The same as on the road, on the flat track; near its ends the road goes on straight, so a car just before or behind it can be measured in the same way. */
function looped(w: World, n: number) {
  const K = w.karts;
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
    const p = K[a]!, q = K[b]!; if (!(p.loop || q.loop) || p.rescue || q.rescue || w.spots[a]!.path !== w.spots[b]!.path || (p.loop && q.loop && p.loop !== q.loop)) continue;
    const P = w.track.paths[w.spots[a]!.path]!; if ((!p.loop && p.y > w.spots[a]!.y + 1) || (!q.loop && q.y > w.spots[b]!.y + 1)) continue; flat(w, q, b, B); flat(w, p, a, A);
    let ds = A.s - B.s; if (P.closed) ds -= Math.round(ds / P.length) * P.length; const dd = A.d - B.d; if (ds > 2.6 || ds < -2.6 || dd > 2.6 || dd < -2.6) continue;
    const sa = size(p), sb = size(q); sticks(ds, dd, A.c, A.n, BODY.half * sa, 0, 0, B.c, B.n, BODY.half * sb); const deep = BODY.r * (sa + sb) - near.dist; if (deep <= 0) continue;
    const x = near.nx, z = near.nz, vn = (A.f - B.f) * x + (A.r - B.r) * z, into = vn < 0 ? -vn : 0, ea = ease(p), eb = ease(q), j = into < 0.3 ? 0 : spring(into, ea, eb), e = Math.min(deep, into * DT + 0.25) / (ea + eb);
    if (p.gold && !q.gold) hit(w, q, 'gold', p.id); else if (q.gold && !p.gold) hit(w, p, 'gold', q.id);
    shove(w, p, a, x * j * ea, z * j * ea, x * e * ea, z * e * ea); shove(w, q, b, -x * j * eb, -z * j * eb, -x * e * eb, -z * e * eb);
    if (into > 1.8 && (into > 7 || deep < into * DT * 0.95)) w.emit({ k: 'bump', pid: p.id, other: q.id, f: clamp(into / 14, 0.08, 1) });
  }
}

// ---- Things that move by the clock

/** Puts a kart that was pushed back between the barriers: rather in the thing that pushes than outside. */
function hold(w: World, k: KartState, n: number, fx: number, fz: number) {
  const s = w.spots[n]!, lim = s.d < 0 ? -s.left : s.right; if (Math.abs(s.d) + 2.6 < (lim === Infinity ? s.half : lim)) return;
  if (barrier(w.track, s, k.x, k.y, k.z, fx, fz, BODY.half, BODY.r, -1, 0) && rim.room < 0 && rim.room > -1.5) shift(w, k, n, -rim.nx * rim.room, -rim.nz * rim.room);
}
const H = newMoment(), H0 = newMoment();
export function hazards(w: World) {
  const L = w.track.def.hazards; if (!L) return;
  for (let h = 0; h < L.length; h++) {
    const q = L[h]!; if (q.kind === 'pins') { pins(w, q, h); continue; } if (q.kind === 'bite' && !biting(q, w.tick)) continue;
    hazardAt(q, w.tick, H); if (H.y < -999) continue; if (q.kind === 'gate') { gate(w, q); continue; }
    const r = q.r;
    for (let n = 0; n < w.karts.length; n++) {
      const k = w.karts[n]!, dx = k.x - H.x, dz = k.z - H.z; if (k.gold || k.rescue) continue;
      if (q.kind === 'bite') { const x = Math.sin(H.a), z = Math.cos(H.a), on = dx * x + dz * z, side = dx * z - dz * x; if (Math.abs(on) < q.len / 2 + 0.5 && Math.abs(side) < q.w / 2 && k.y > H.y - 1 && k.y < H.y + 3) hit(w, k, 'squash', 0); continue; }
      const far = r + 1.1; if (dx > far || dx < -far || dz > far || dz < -far || lost(w, k, n)) continue;
      const fx = Math.sin(k.yaw), fz = Math.cos(k.yaw), s = size(k), t = clamp(-(dx * fx + dz * fz), -BODY.half * s, BODY.half * s); let ex = dx + fx * t, ez = dz + fz * t; const l = Math.sqrt(ex * ex + ez * ez);
      // The kart is a round box that stands upright: level distance to its side, and height above or below it.
      const up = H.y > k.y + tall(k) ? H.y - k.y - tall(k) : H.y < k.y ? k.y - H.y : 0, side = Math.max(0, l - BODY.r * s); if (side * side + up * up >= r * r) continue;
      if (q.hit !== 'bump' || k.loop) { hit(w, k, q.hit === 'squash' ? 'squash' : 'hazard', 0); continue; }
      if (l < 1e-3) { ex = -fx; ez = -fz; } else { ex /= l; ez /= l; }
      hazardAt(q, w.tick - 1, H0); const go = H0.y < -999 ? 0 : HZ, vn = (k.vx - (H.x - H0.x) * go) * ex + (k.vz - (H.z - H0.z) * go) * ez, deep = Math.sqrt(r * r - up * up) + BODY.r * s - l;
      // Pushed away with the motion of the thing, at least at walking speed. Only a little in a tick, so that it does not jump.
      if (vn < 5) { const e = Math.min(18, Math.max(5, -vn * 0.5) - vn); kick(k, ex * e, ez * e, fx, fz); if (e > 9) endDrift(k); if (vn < -1) w.emit({ k: 'bump', pid: k.id, other: 0, f: clamp(-vn / 16, 0.1, 1) }); }
      const out = Math.min(0.35, deep); shift(w, k, n, ex * out, ez * out); hold(w, k, n, fx, fz);
    }
  }
}
/** A shut gate is a wall across the road, from both sides. H: where it is now. Half open one slips through. */
function gate(w: World, q: Extract<HazardDef, { kind: 'gate' }>) {
  if (H.b > 0.5) return; const x = Math.sin(H.a), z = Math.cos(H.a);
  for (let n = 0; n < w.karts.length; n++) {
    const k = w.karts[n]!, dx = k.x - H.x, dz = k.z - H.z, on = dx * x + dz * z, side = dz * x - dx * z; if (k.gold || k.rescue || k.loop || Math.abs(side) > q.w / 2 + BODY.r || k.y > H.y + q.h || k.y < H.y - 1.5) continue;
    const fx = Math.sin(k.yaw), fz = Math.cos(k.yaw), v = k.vx * x + k.vz * z, was = on - v * DT, way = was < 0 ? -1 : 1, deep = q.r + BODY.r + BODY.half * Math.abs(fx * x + fz * z) - way * on; if (deep <= 0) continue;
    if (q.hit !== 'bump' && hit(w, k, q.hit === 'squash' ? 'squash' : 'hazard', 0)) continue;
    const into = -v * way; if (into > 0) { kick(k, x * way * (into * 1.25 + 1), z * way * (into * 1.25 + 1), fx, fz); if (into > 8) endDrift(k); if (into > 2) w.emit({ k: 'bump', pid: k.id, other: 0, f: clamp(into / 18, 0.1, 1) }); }
    const out = Math.min(deep, into * DT + 0.25) * way; shift(w, k, n, x * out, z * out);
  }
}
/** Nothing happens to the car; the event tells that it came into the circle in this tick. */
function pins(w: World, q: Extract<HazardDef, { kind: 'pins' }>, h: number) {
  for (const k of w.karts) { const x = k.x - q.x, z = k.z - q.z, e = (q.r + BODY.r) ** 2, x0 = x - k.vx * DT, z0 = z - k.vz * DT; if (x * x + z * z < e && x0 * x0 + z0 * z0 >= e && !k.rescue && Math.abs(k.y - q.y) < 2) w.emit({ k: 'pins', pid: k.id, n: h, vx: k.vx, vz: k.vz }); }
}
