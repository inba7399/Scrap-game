/** Contact: barriers, kart against kart, moving hazards. Owner: collisions.
 *  vx, vy, vz is the truth of a kart's motion; speed follows it here so that whoever reads it in the same tick is not misled.
 *  Answers of the helpers go into fixed objects: nothing is created in a tick, phones replay many ticks at once. */
import { hit } from './items.ts';
import { EDGE_MOUTH, EDGE_OPEN, hazardAt, type Path, type Spot, type Track } from './track.ts';
import { BODY, HZ, KARTS, type KartState } from './types.ts';
import type { World } from './world.ts';

const DT = 1 / HZ, clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
/** Height of the barriers above the edge of the road. Who is higher flies over. */
export const WALL_H = 1.6;
/** Size of a kart after the battery's shock (the picture should use the same). */
export const SMALL = 0.6;

/** Foot of a point on the middle line of one given path. (Track.probe changes the path on its own, which things that follow the road do not want.) */
export const foot = { i: 0, f: 0, s: 0, d: 0 };
export function onto(p: Path, x: number, z: number, i: number) {
  let f = 0; i = p.wrap(i);
  for (let k = 0; k < 60; k++) {
    const j = p.wrap(i + 1); if (j === i) { i = p.wrap(i - 1); f = 1; break; }
    const a = (x - p.x[i]!) * p.tx[i]! + (z - p.z[i]!) * p.tz[i]!, b = (p.x[j]! - x) * p.tx[j]! + (p.z[j]! - z) * p.tz[j]!;
    if (a < 0 && b >= 0) { if (!p.closed && i === 0) { f = 0; break; } i = p.wrap(i - 1); f = 1; if (k > 57) break; continue; }
    if (b < 0 && a >= 0) { if (!p.closed && i >= p.n - 2) { f = 1; break; } i = j; f = 0; continue; }
    f = clamp(a / Math.max(1e-6, a + b), 0, 1); break;
  }
  const j = p.wrap(i + 1), rx = p.rx[i]! + (p.rx[j]! - p.rx[i]!) * f, rz = p.rz[i]! + (p.rz[j]! - p.rz[i]!) * f;
  foot.i = i; foot.f = f; foot.s = (i + f) * p.step; foot.d = ((x - p.x[i]! - (p.x[j]! - p.x[i]!) * f) * rx + (z - p.z[i]! - (p.z[j]! - p.z[i]!) * f) * rz) / (rx * rx + rz * rz || 1);
}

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
  const s = w.spots[n]!, lim = s.d < 0 ? -s.left : s.right;
  if ((s.d < 0 ? -s.d : s.d) + 2.6 < (lim === Infinity ? s.half : lim) || k.rescue) return;
  let fx = Math.sin(k.yaw), fz = Math.cos(k.yaw);
  if (!barrier(w.track, s, k.x, k.y, k.z, fx, fz, BODY.half, BODY.r, s.path === k.path ? k.i : -1, k.d)) {
    // Came down just behind the barrier, where a little ground still carries it: off it goes, nobody drives along there.
    if (s.on === 3 && k.ground) { const o = s.d < 0 ? -0.08 : 0.08; shift(w, k, n, -Math.cos(s.yaw) * o, Math.sin(s.yaw) * o); }
    return;
  }
  if (rim.room >= 0) return;
  const nx = rim.nx, nz = rim.nz, deep = -rim.room, vn = k.vx * nx + k.vz * nz, into = vn < 0 ? -vn : 0;
  // What the last tick brought in goes out again. What is more (the blunt end of a barrier, the tip between two roads) goes out over a few ticks.
  const out = Math.min(deep, into * DT + 0.25) * (s.ny > 0.5 ? s.ny : 1);
  if (into > 0) {
    const vx = k.vx, vz = k.vz, tx = vx - vn * nx, tz = vz - vn * nz, vt = Math.sqrt(tx * tx + tz * tz);
    // A light touch only slides. From about 3 units a second on it springs back, and costs more the harder it is.
    const back = Math.min(6, into * clamp((into - 3) * 0.03, 0, 0.35)), keep = vt > 0.01 ? 1 - Math.min(vt, 0.08 * into + Math.max(0, into - 9) * 0.2) / vt : 0;
    // The nose turns along the barrier, so that nobody stays glued to it: head on towards the way of the road, otherwise the way it goes already.
    const fn = fx * nx + fz * nz;
    if (fn < 0 && k.speed > -1) {
      const along = fz * nx - fx * nz, angle = Math.asin(Math.min(1, -fn)), turn = Math.min(Math.max(0.022 + angle * 0.12, into > 5 ? angle * Math.min(0.3, into * 0.015) : 0), angle + 0.02);
      k.yaw += (Math.abs(along) < 0.25 ? Math.sin(s.yaw - k.yaw) : along) >= 0 ? turn : -turn; fx = Math.sin(k.yaw); fz = Math.cos(k.yaw);
    }
    k.vx = tx * keep + nx * back; k.vz = tz * keep + nz * back; k.speed = k.vx * fx + k.vz * fz; if (k.ground && k.ny > 0.3) k.vy -= (k.nx * (k.vx - vx) + k.nz * (k.vz - vz)) / k.ny;
    if (into > 10) { endDrift(k); k.boost >>= 1; }
    // Leaning on a barrier is no knock: there the depth is just the way of one tick.
    if (into > 4 && (into > 9 || deep < into * DT * 0.95)) w.emit({ k: 'wall', pid: k.id, x: k.x - nx * BODY.r, y: k.y + 0.5, z: k.z - nz * BODY.r, f: clamp((into - 2) / 18, 0.05, 1) });
  }
  shift(w, k, n, nx * out, nz * out);
}

// ---- Kart against kart

const N = 8, F = () => new Float64Array(N), X = F(), Z = F(), FX = F(), FZ = F(), EASE = F(), WX = F(), WZ = F(), ROOM = F(), MOST = F(), PAIR = new Uint8Array(N * N);
const size = (k: KartState) => (k.zap ? SMALL : 1), tall = (k: KartState) => BODY.h * size(k), WEIGHT: number[] = KARTS.map((q) => q.weight);
/** How easily a kart is pushed: 1 / mass. */
export const ease = (k: KartState) => (k.gold ? 0.15 : k.zap ? 2.6 : 1 / (1 + 0.13 * (WEIGHT[k.kart] ?? 0)));
const gap = (a: number, b: number, sa: number, sb: number) => { sticks(X[a]!, Z[a]!, FX[a]!, FZ[a]!, BODY.half * sa, X[b]!, Z[b]!, FX[b]!, FZ[b]!, BODY.half * sb); return BODY.r * (sa + sb) - near.dist; };

const most = (a: number, v: number) => { if (v > MOST[a]!) MOST[a] = v; };
export function karts(w: World) {
  const K = w.karts, n = Math.min(N, K.length); let any = false;
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
    const p = K[a]!, q = K[b]!, dx = p.x - q.x, dz = p.z - q.z, dy = p.y - q.y, on = dx < 2.6 && dx > -2.6 && dz < 2.6 && dz > -2.6 && dy < tall(q) && -dy < tall(p) && !p.rescue && !q.rescue; PAIR[a * N + b] = on ? 1 : 0; if (on) any = true;
  }
  if (!any) return;
  for (let a = 0; a < n; a++) { const k = K[a]!; X[a] = k.x; Z[a] = k.z; FX[a] = Math.sin(k.yaw); FZ[a] = Math.cos(k.yaw); EASE[a] = ease(k); ROOM[a] = NaN; MOST[a] = 0; }
  // Knocks: each pair once.
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (PAIR[a * N + b]) {
    const p = K[a]!, q = K[b]!, deep = gap(a, b, size(p), size(q)); if (deep <= 0) continue;
    const nx = near.nx, nz = near.nz, vn = (p.vx - q.vx) * nx + (p.vz - q.vz) * nz, into = vn < 0 ? -vn : 0, dy = p.y - q.y;
    // Coming down on somebody: flat if small, otherwise a little hop, and gently to the side.
    const up = dy > tall(q) * 0.45 && !p.ground && p.vy < 0 ? p : -dy > tall(p) * 0.45 && !q.ground && q.vy < 0 ? q : null;
    if (up) { const low = up === p ? q : p; if (low.zap && !up.zap) hit(w, low, 'squash', up.id); up.vy = 3.5; most(a, 0.14); most(b, 0.14); continue; }
    most(a, into * DT + 0.25); most(b, into * DT + 0.25);
    if (p.gold && !q.gold) hit(w, q, 'gold', p.id); else if (q.gold && !p.gold) hit(w, p, 'gold', q.id);
    if (into < 0.3) continue;
    // Springy, but nobody is thrown off; a soft touch still parts the two a little.
    const ea = EASE[a]!, eb = EASE[b]!, j = Math.min((into + Math.max(into * 0.45, Math.min(into, 1.5))) / (ea + eb), 9 / Math.max(ea, eb));
    kick(p, nx * j * ea, nz * j * ea, FX[a]!, FZ[a]!); kick(q, -nx * j * eb, -nz * j * eb, FX[b]!, FZ[b]!);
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

// ---- Things that move by the clock

/** Puts a kart that was pushed back between the barriers: rather in the thing that pushes than outside. */
function hold(w: World, k: KartState, n: number, fx: number, fz: number) {
  const s = w.spots[n]!, lim = s.d < 0 ? -s.left : s.right; if (Math.abs(s.d) + 2.6 < (lim === Infinity ? s.half : lim)) return;
  if (barrier(w.track, s, k.x, k.y, k.z, fx, fz, BODY.half, BODY.r, -1, 0) && rim.room < 0 && rim.room > -1.5) shift(w, k, n, -rim.nx * rim.room, -rim.nz * rim.room);
}
const H = { x: 0, y: 0, z: 0, a: 0 }, H0 = { x: 0, y: 0, z: 0, a: 0 };
export function hazards(w: World) {
  const L = w.track.def.hazards; if (!L) return;
  for (let h = 0; h < L.length; h++) {
    const q = L[h]!, r = q.r; hazardAt(q, w.tick, H);
    for (let n = 0; n < w.karts.length; n++) {
      const k = w.karts[n]!, dx = k.x - H.x, dz = k.z - H.z, far = r + 1.1; if (dx > far || dx < -far || dz > far || dz < -far || k.gold || lost(w, k, n)) continue;
      const fx = Math.sin(k.yaw), fz = Math.cos(k.yaw), s = size(k), t = clamp(-(dx * fx + dz * fz), -BODY.half * s, BODY.half * s); let ex = dx + fx * t, ez = dz + fz * t; const l = Math.sqrt(ex * ex + ez * ez);
      // The kart is a round box that stands upright: level distance to its side, and height above or below it.
      const up = H.y > k.y + tall(k) ? H.y - k.y - tall(k) : H.y < k.y ? k.y - H.y : 0, side = Math.max(0, l - BODY.r * s); if (side * side + up * up >= r * r) continue;
      if (q.hit !== 'bump') { hit(w, k, q.hit === 'squash' ? 'squash' : 'hazard', 0); continue; }
      if (l < 1e-3) { ex = -fx; ez = -fz; } else { ex /= l; ez /= l; }
      hazardAt(q, w.tick - 1, H0); const vn = (k.vx - (H.x - H0.x) * HZ) * ex + (k.vz - (H.z - H0.z) * HZ) * ez, deep = Math.sqrt(r * r - up * up) + BODY.r * s - l;
      // Pushed away with the motion of the thing, at least at walking speed. Only a little in a tick, so that it does not jump.
      if (vn < 5) { const e = Math.min(18, Math.max(5, -vn * 0.5) - vn); kick(k, ex * e, ez * e, fx, fz); if (e > 9) endDrift(k); if (vn < -1) w.emit({ k: 'bump', pid: k.id, other: 0, f: clamp(-vn / 16, 0.1, 1) }); }
      const go = Math.min(0.35, deep); shift(w, k, n, ex * go, ez * go); hold(w, k, n, fx, fz);
    }
  }
}
