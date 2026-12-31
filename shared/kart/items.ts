/** Power-ups: boxes, buttons, the draw, using them, rockets, puddles, bombs, and what a hit does. Owner: collisions.
 *  Counting down: here shield, gold, ink and roll; drive() does spin, squash, zap, safe and the boosts. */
import { barrier, foot, near, onto, rim, sticks } from './collide.ts';
import { boost } from './drive.ts';
import { newSpot, type Place, type Track } from './track.ts';
import { BODY, CLASSES, GO_TICK, GRAVITY, HZ, itemNo, type ItemId, itemOf, ITEMS, KEY, type KartEvent, type KartState, THING, type Thing } from './types.ts';
import type { World } from './world.ts';

const DT = 1 / HZ, clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
/** Numbers of the power-ups, in ticks and units. */
export const TUNE = {
  boxBack: 120, buttonBack: 480, roll: 78, key: 80, shield: 720, gold: 420, ink: 360, zapLeader: 360, zapLast: 210,
  spin: 66, blast: 90, squash: 96, zapSpin: 30, safe: 96, /** An owner is not hit by the own thing this long. */ mine: 40,
  rocket: 1.7, seeker: 1.55, comet: 2.8, /** ... times top speed. */ bounces: 4, jamLife: 2400, jams: 12, fuse: 150, radius: 6, /** Nothing for everybody before this. */ early: GO_TICK + 15 * HZ,
};

// ---- Hits

export type Blow = Extract<KartEvent, { k: 'hit' }>['what'];
/** Something hits a kart. Looks at shield, gold and safe. Returns whether it hurt. */
export function hit(w: World, k: KartState, what: Blow, by: number): boolean {
  if (k.safe || k.rescue || k.done || k.gold) return false;
  if (k.shield) { k.shield = 0; k.safe = 40; w.emit({ k: 'shieldoff', pid: k.id }); return false; }
  const blast = what === 'bomb' || what === 'comet', zap = what === 'zap', flat = what === 'squash', keep = zap ? 0.85 : flat ? 0.5 : 0.7;
  if (flat) k.squash = TUNE.squash; else k.spin = blast ? TUNE.blast : zap ? TUNE.zapSpin : TUNE.spin;
  if (zap) { const n = w.karts.length; k.zap = Math.round(TUNE.zapLeader + ((TUNE.zapLast - TUNE.zapLeader) * (k.place - 1)) / Math.max(1, n - 1)); k.item = 0; k.uses = 0; k.roll = 0; }
  k.safe = (flat ? TUNE.squash : k.spin) + (zap ? 50 : TUNE.safe); k.vx *= keep; k.vz *= keep; k.speed *= keep;
  if (blast) { k.vy = Math.max(k.vy, 9); k.ground = 0; }
  k.drift = 0; k.charge = 0; k.tier = 0; k.boost = 0; k.push = 0; k.draft = 0; k.buttons -= Math.min(3, k.buttons); w.emit({ k: 'hit', pid: k.id, by, what }); return true;
}
/** A bang: everybody around is hit, puddles go, bombs go off too. */
function bang(w: World, x: number, y: number, z: number, r: number, what: 'comet' | 'bomb', by: number) {
  w.emit({ k: 'blast', x, y, z, r, what });
  for (const k of w.karts) { const dx = k.x - x, dz = k.z - z, e = r + BODY.r; if (dx * dx + dz * dz < e * e && Math.abs(k.y - y) < 4) hit(w, k, what, by); }
  for (const t of w.things) { const dx = t.x - x, dz = t.z - z; if (t.kind && dx * dx + dz * dz < r * r && Math.abs(t.y - y) < 4) { if (t.kind === THING.BOMB) t.t = Math.max(t.t, TUNE.fuse - 6); else if (t.kind !== THING.COMET) t.kind = 0; } }
}

// ---- Boxes and buttons

/** What lies in each square of 8 x 8 units seen from above, with a margin for the reach of a kart. Made once per track. */
type Near = Map<number, number[]>;
const cell = (x: number, z: number) => (Math.floor(x / 8) + 512) * 1024 + Math.floor(z / 8) + 512, R = 2.7;
const sort = (L: Place[]): Near => { const m: Near = new Map(); L.forEach((p, i) => { for (const c of new Set([cell(p.x - R, p.z - R), cell(p.x + R, p.z - R), cell(p.x - R, p.z + R), cell(p.x + R, p.z + R)])) { const a = m.get(c); if (a) a.push(i); else m.set(c, [i]); } }); return m; };
let last: Track | null = null, boxes: Near = new Map(), buttons = boxes; const known = new WeakMap<Track, [Near, Near]>();
const spotsOf = (t: Track) => { if (t === last) return; let q = known.get(t); if (!q) known.set(t, (q = [sort(t.boxes), sort(t.buttons)])); last = t; [boxes, buttons] = q; };

/** Boxes and buttons under the kart. */
export function pickups(w: World, k: KartState, _n: number) {
  if (k.rescue) return; spotsOf(w.track); const c = cell(k.x, k.z), A = w.setup.items ? boxes.get(c) : undefined, B = buttons.get(c);
  if (A) for (const i of A) if (w.boxes[i]! <= w.tick && touches(k, w.track.boxes[i]!, 0.75)) {
    w.boxes[i] = w.tick + TUNE.boxBack; w.emit({ k: 'box', pid: k.id, box: i });
    if (!k.item && !k.roll) { const q = draw(w, k); k.item = itemNo(q); k.uses = q === 'keys' || q === 'rockets' ? 3 : 1; k.roll = TUNE.roll; }
  }
  if (B) for (const i of B) if (w.buttons[i]! <= w.tick && touches(k, w.track.buttons[i]!, 0.6)) { w.buttons[i] = w.tick + TUNE.buttonBack; if (k.buttons < 10) k.buttons++; w.emit({ k: 'button', pid: k.id, n: k.buttons }); }
}
/** Did the kart touch this place on its way through the tick? r: size of the thing. The body from nose to tail is made longer by the way it moved. */
function touches(k: KartState, p: Place, r: number) {
  const mx = k.vx * DT, mz = k.vz * DT, dx = p.x - k.x + mx * 0.5, dz = p.z - k.z + mz * 0.5, dy = p.y - k.y; if (dy > 1.4 || dy < -2.2 || dx > R || dx < -R || dz > R || dz < -R) return false;
  const l = Math.sqrt(mx * mx + mz * mz), fx = l > 1e-3 ? mx / l : Math.sin(k.yaw), fz = l > 1e-3 ? mz / l : Math.cos(k.yaw), h = BODY.half + l / 2, t = clamp(dx * fx + dz * fz, -h, h), ex = dx - fx * t, ez = dz - fz * t, e = BODY.r + r; return ex * ex + ez * ez < e * e;
}

// ---- The draw

/** Weights at a need of 0 (leader), 0.2, 0.4, 0.6, 0.8 and 1 (last and far behind). */
export const ODDS: Record<ItemId, readonly [number, number, number, number, number, number]> = {
  key: [30, 26, 18, 9, 3, 0], keys: [0, 3, 10, 20, 24, 22], rocket: [6, 22, 18, 8, 2, 0], rockets: [0, 3, 9, 16, 18, 15], seeker: [0, 4, 14, 17, 11, 3], comet: [0, 0, 0, 3, 8, 13],
  jam: [34, 18, 8, 2, 0, 0], bomb: [8, 12, 12, 9, 4, 0], shield: [22, 12, 7, 3, 0, 0], gold: [0, 0, 1, 7, 18, 30], zap: [0, 0, 0, 2, 7, 13], ink: [0, 0, 5, 8, 6, 3],
};
/** 0 for the leader .. 1 for the last one far behind. Counts places for the number of karts, and how far away the leader is. */
export function need(w: World, k: KartState) {
  const n = w.karts.length; if (n < 2) return 0.45; if (k.place <= 1) return 0;
  let far = -Infinity; for (const q of w.karts) far = Math.max(far, w.distance(q)); return ((k.place - 1) / (n - 1)) * (0.6 + 0.4 * clamp((far - w.distance(k)) / 170, 0, 1));
}
const W = new Float64Array(ITEMS.length);
export function draw(w: World, k: KartState): ItemId {
  const q = need(w, k) * 5, a = Math.min(4, Math.floor(q)), f = q - a, early = w.tick < TUNE.early; let comet = early, zap = early, sum = 0;
  // One comet and one battery in the world at most, in a hand or at work.
  for (const t of w.things) if (t.kind === THING.COMET) comet = true; for (const o of w.karts) { const i = itemOf(o.item); if (i === 'comet') comet = true; if (i === 'zap' || o.zap) zap = true; }
  for (let i = 0; i < ITEMS.length; i++) { const id = ITEMS[i]!.id, o = ODDS[id]; sum += W[i] = (id === 'comet' && comet) || (id === 'zap' && zap) ? 0 : o[a]! + (o[a + 1]! - o[a]!) * f; }
  let r = w.random() * sum; for (let i = 0; i < ITEMS.length; i++) if (W[i]! > 0 && (r -= W[i]!) < 0) return ITEMS[i]!.id; return 'key';
}

// ---- Using them

const S = newSpot(), P: Place = { x: 0, y: 0, z: 0, yaw: 0, nx: 0, ny: 1, nz: 0 };
/** Makes a thing 2 units before (side 1) or behind (-1) a kart. */
const put = (w: World, kind: number, k: KartState, side: number, up: number, target = 0): Thing => {
  const fx = Math.sin(k.yaw) * side, fz = Math.cos(k.yaw) * side, t: Thing = { id: w.nextThing, kind, owner: k.id, x: k.x + fx * 2, y: k.y + up, z: k.z + fz * 2, vx: 0, vy: 0, vz: 0, yaw: Math.atan2(fx, fz), path: k.path, i: k.i, target, t: 0, n: 0 };
  // With the nose at a barrier the place in front lies behind it: then it starts from the kart itself.
  w.track.probe(t.x, t.y, t.z, t.path, t.i, S); if (S.on === 3) { t.x = k.x; t.z = k.z; }
  w.nextThing = (w.nextThing % 65535) + 1; w.things.push(t); return t;
};
const throwIt = (t: Thing, vx: number, vz: number, v: number, vy: number) => { t.vx = vx + Math.sin(t.yaw) * v; t.vz = vz + Math.cos(t.yaw) * v; t.vy = vy; };
/** The kart one place ahead that still races. */
const ahead = (w: World, k: KartState) => { for (const q of w.karts) if (q.place === k.place - 1 && !q.done) return q; return null; };
const leader = (w: World, not: number) => { let b: KartState | null = null; for (const q of w.karts) if (!q.done && q.id !== not && (!b || q.place < b.place)) b = q; return b; };

/** On the press of ITEM. BACK held, or backing up, uses it the other way round: rockets and bombs go behind, jam (which drops behind by itself) flies ahead. */
export function useItem(w: World, k: KartState, _n: number, btn: number, was: number) {
  if (!(btn & KEY.ITEM) || was & KEY.ITEM || !k.item || k.roll || k.rescue || k.spin || k.squash) return;
  const id = itemOf(k.item)!, back = (btn & KEY.BACK) !== 0 || ((btn & KEY.BRAKE) !== 0 && k.speed < -1), side = back ? -1 : 1, top = CLASSES[w.setup.speed]!.top;
  w.emit({ k: 'use', pid: k.id, item: k.item }); if (k.uses > 1) k.uses--; else { k.item = 0; k.uses = 0; }
  switch (id) {
    case 'key': case 'keys': boost(w, k, TUNE.key, 1, 'key'); break;
    case 'rocket': case 'rockets': throwIt(put(w, THING.ROCKET, k, side, 0.6), 0, 0, top * TUNE.rocket, 0); break;
    case 'seeker': throwIt(put(w, THING.SEEKER, k, 1, 0.6, ahead(w, k)?.id ?? 0), 0, 0, top * TUNE.seeker, 0); break;
    case 'comet': throwIt(put(w, THING.COMET, k, 1, 1.6), 0, 0, top * TUNE.comet, 0); break;
    case 'jam': {
      let n = 0, old: Thing | null = null; for (const t of w.things) if (t.kind === THING.JAM) { n++; if (!old || t.t > old.t) old = t; } if (old && n >= TUNE.jams) old.kind = 0;
      const t = put(w, THING.JAM, k, -side, 0.5); if (back) { t.y += 0.9; throwIt(t, k.vx, k.vz, 24, 11); } break;
    }
    case 'bomb': { const t = put(w, THING.BOMB, k, side, 0.6); if (back) throwIt(t, k.vx * 0.3, k.vz * 0.3, 6, 2); else throwIt(t, k.vx, k.vz, 18, 6); break; }
    case 'shield': k.shield = TUNE.shield; w.emit({ k: 'shieldup', pid: k.id }); break;
    case 'gold': k.gold = TUNE.gold; k.zap = 0; w.emit({ k: 'gold', pid: k.id }); break;
    case 'zap': w.emit({ k: 'zap', pid: k.id }); for (const q of w.karts) if (q !== k) hit(w, q, 'zap', k.id); break;
    case 'ink': {
      // For everybody ahead. Who leads splashes the one behind instead. A shield and gold keep it off.
      const from = k.place > 1 ? 0 : 1; w.emit({ k: 'ink', pid: k.id });
      for (const q of w.karts) if (q !== k && !q.done && !q.gold && (from ? q.place === 2 : q.place < k.place)) { if (q.shield) { q.shield = 0; w.emit({ k: 'shieldoff', pid: q.id }); } else q.ink = TUNE.ink; }
    }
  }
}

// ---- Rockets, puddles, bombs

const SIZE = [0, 0.5, 0.5, 0.8, 0.95, 0.65];

/** Moves rockets, puddles and bombs and lets them hit. */
export function things(w: World) {
  for (const k of w.karts) {
    if (k.shield && !--k.shield) w.emit({ k: 'shieldoff', pid: k.id }); if (k.gold) k.gold--; if (k.ink) k.ink--;
    if (k.roll && !--k.roll && k.item) w.emit({ k: 'got', pid: k.id, item: k.item });
  }
  const L = w.things; if (!L.length) return;
  for (let a = 0; a < L.length; a++) {
    const t = L[a]!; if (!t.kind) continue; const x = t.x, y = t.y, z = t.z; t.t++;
    if (t.kind === THING.COMET) comet(w, t); else if (t.kind === THING.SEEKER) seeker(w, t); else if (t.kind === THING.ROCKET) rocket(w, t); else if (t.kind === THING.BOMB) bomb(w, t); else jam(w, t);
    if (!t.kind || t.kind === THING.COMET) continue;
    if (t.kind !== THING.JAM && t.kind !== THING.BOMB) clash(w, t, x, z);
    if (t.kind) against(w, t, x, y, z);
  }
  let n = 0; for (let a = 0; a < L.length; a++) if (L[a]!.kind) L[n++] = L[a]!; if (n < L.length) L.length = n;
}
const puff = (w: World, t: Thing) => { w.emit({ k: 'blast', x: t.x, y: t.y, z: t.z, r: 1.6, what: 'rocket' }); t.kind = 0; };
const explode = (w: World, t: Thing) => { const what = t.kind === THING.COMET ? 'comet' : 'bomb'; t.kind = 0; bang(w, t.x, t.y, t.z, TUNE.radius, what, t.owner); };

/** Karts in the way. Both moved in this tick: the way of the thing is looked at from the kart, so that nothing slips through at speed. */
function against(w: World, t: Thing, x0: number, y0: number, z0: number) {
  const r = SIZE[t.kind]!;
  for (const k of w.karts) {
    const dx = t.x - k.x, dz = t.z - k.z; if (dx > 4 || dx < -4 || dz > 4 || dz < -4 || k.rescue || k.done || (t.t < TUNE.mine && k.id === t.owner)) continue;
    const low = Math.min(y0, t.y), high = Math.max(y0, t.y); if (low > k.y + BODY.h + 0.3 || high < k.y - (t.kind === THING.JAM ? 0.35 : 0.8)) continue;
    const ax = x0 - k.x + k.vx * DT, az = z0 - k.z + k.vz * DT, mx = dx - ax, mz = dz - az, l = Math.sqrt(mx * mx + mz * mz);
    sticks((ax + dx) / 2, (az + dz) / 2, l > 1e-6 ? mx / l : 1, l > 1e-6 ? mz / l : 0, l / 2, 0, 0, Math.sin(k.yaw), Math.cos(k.yaw), BODY.half); if (near.dist > BODY.r + r) continue;
    if (t.kind === THING.BOMB) { explode(w, t); return; }
    if (k.safe) continue; // blinking: it goes past
    if (t.kind === THING.JAM) { t.kind = 0; hit(w, k, 'jam', t.owner); return; }
    const what = t.kind === THING.SEEKER ? 'seeker' : 'rocket'; puff(w, t); hit(w, k, what, t.owner); return;
  }
}
/** A rocket takes puddles, bombs and other rockets with it: something dropped behind is a guard. */
function clash(w: World, t: Thing, x0: number, z0: number) {
  const mx = t.x - x0, mz = t.z - z0, m = mx * mx + mz * mz || 1;
  for (const o of w.things) {
    if (o === t || !o.kind || o.kind === THING.COMET || (o.owner === t.owner && t.t < 12) || Math.abs(o.y - t.y) > 1.6) continue;
    const dx = o.x - x0, dz = o.z - z0; if (dx > 4 || dx < -4 || dz > 4 || dz < -4) continue; const f = clamp((dx * mx + dz * mz) / m, 0, 1), ex = dx - mx * f, ez = dz - mz * f; if (ex * ex + ez * ez > 1.7) continue;
    if (o.kind === THING.BOMB) explode(w, o); else o.kind = 0; if (t.kind) puff(w, t); return;
  }
}

/** Off a barrier. spring: how much of the knock comes back. True: it touched one. */
function rebound(w: World, t: Thing, r: number, spring: number) {
  const s = S; if (Math.abs(s.d) + 3 < (s.d < 0 ? Math.min(s.half, -s.left) : Math.min(s.half, s.right))) return false;
  const go = (t.vx * Math.sin(s.yaw) + t.vz * Math.cos(s.yaw)) * DT, d0 = s.d + (t.vx * Math.cos(s.yaw) - t.vz * Math.sin(s.yaw)) * DT;
  if (!barrier(w.track, s, t.x, t.y - 0.5, t.z, 0, 0, 0, r, Math.floor((s.s - go) / w.track.paths[s.path]!.step), d0) || rim.room >= 0) return false;
  const nx = rim.nx, nz = rim.nz, vn = t.vx * nx + t.vz * nz; t.x -= nx * rim.room; t.z -= nz * rim.room; if (vn < 0) { t.vx -= (1 + spring) * vn * nx; t.vz -= (1 + spring) * vn * nz; }
  w.track.probe(t.x, t.y, t.z, s.path, s.i, s); return vn < 0;
}
const step = (w: World, t: Thing) => { t.x += t.vx * DT; t.y += t.vy * DT; t.z += t.vz * DT; w.track.probe(t.x, t.y, t.z, t.path, t.i, S); };
const keep = (t: Thing) => { t.path = S.path; t.i = S.i; };
const gone = (w: World, t: Thing) => t.y < w.track.def.floor || (S.on >= 2 && t.y < S.y - 4);

/** Straight on at the height of the road, over ramps, off the barriers. Falls where there is no road. */
function rocket(w: World, t: Thing) {
  t.vy -= GRAVITY * DT; step(w, t);
  if (rebound(w, t, 0.35, 1)) { t.yaw = Math.atan2(t.vx, t.vz); t.n++; w.emit({ k: 'bounce', x: t.x, y: t.y, z: t.z }); if (t.n > TUNE.bounces) { puff(w, t); return; } }
  const high = t.y - S.y - 0.6;
  if (S.on < 2) {
    if (high < -1) { puff(w, t); return; } // the edge beyond a gap
    // Held down to the road where that falls away, so that it does not fly over the karts behind a hilltop. Over a hole it flies on freely.
    t.y -= clamp(high, -2, 20 * DT); t.vy = 0;
  }
  keep(t); if (t.t > 600) puff(w, t); else if (gone(w, t)) t.kind = 0;
}
function bomb(w: World, t: Thing) {
  t.vy -= GRAVITY * DT; step(w, t); if (rebound(w, t, 0.55, 0.7)) w.emit({ k: 'bounce', x: t.x, y: t.y, z: t.z });
  if (S.on < 2 && t.y < S.y + 0.6 && t.y > S.y - 1.6) {
    // Rolls: slows down, and a slope carries it along.
    t.y = S.y + 0.6; t.vy = t.vy < -5 ? -t.vy * 0.35 : 0; const f = 1 - 0.4 * DT; t.vx = t.vx * f + S.nx * GRAVITY * 0.6 * DT; t.vz = t.vz * f + S.nz * GRAVITY * 0.6 * DT;
  }
  if (t.vx * t.vx + t.vz * t.vz > 0.1) t.yaw = Math.atan2(t.vx, t.vz); keep(t); if (t.t >= TUNE.fuse) explode(w, t); else if (gone(w, t)) t.kind = 0;
}
/** n: 0 in the air, 1 lying. */
function jam(w: World, t: Thing) {
  if (t.t > TUNE.jamLife) { t.kind = 0; return; } if (t.n) return;
  t.vy -= GRAVITY * DT; step(w, t); rebound(w, t, 0.7, 0.2); keep(t);
  if (S.on < 2 && t.y <= S.y + 0.05 && t.y > S.y - 1.6) { t.y = S.y; t.vx = 0; t.vy = 0; t.vz = 0; t.n = 1; } else if (gone(w, t)) t.kind = 0;
}

/** Along the road by `v` units a second, sideways towards dT by at most `lat`. Takes the branch that `goal` drives on. Leaves the place on the road in P and returns the distance along the lap. */
function glide(w: World, t: Thing, v: number, dT: number, lat: number, goal: KartState | null) {
  const T = w.track; let p = T.paths[t.path]!; onto(p, t.x, t.z, t.i); let d = foot.d, s = foot.s + (v * DT) / clamp(1 - p.bend[foot.i]! * d, 0.4, 1.6);
  if (!t.path) {
    if (goal && goal.path) { const b = T.paths[goal.path]!; let e = s - b.from; e -= Math.round(e / T.length) * T.length; if (e >= 0 && e < 10) { onto(b, t.x, t.z, Math.floor(e / b.step)); if (Math.abs(foot.d) <= b.half[foot.i]! + 0.5) { t.path = goal.path; p = b; d = foot.d; s = foot.s + v * DT; } } }
  } else if (s >= p.length - 0.5) { onto(T.road, t.x, t.z, Math.floor(p.to / T.road.step)); t.path = 0; p = T.road; d = foot.d; s = foot.s + v * DT; }
  if (!t.path) s = ((s % T.length) + T.length) % T.length; else if (s < 0) s = 0;
  const i = p.wrap(Math.floor(s / p.step)); d += clamp(dT - d, -lat * DT, lat * DT); d = clamp(d, -p.half[i]! - p.vergeL[i]! + 0.8, p.half[i]! + p.vergeR[i]! - 0.8);
  p.point(s, d, P); t.vx = (P.x - t.x) * HZ; t.vz = (P.z - t.z) * HZ; t.x = P.x; t.z = P.z; t.i = i; if (t.vx || t.vz) t.yaw = Math.atan2(t.vx, t.vz); return T.lap(t.path, s);
}
/** How far the kart is ahead along the lap, 0 .. a lap. */
const lead = (w: World, k: KartState, m: number) => { const L = w.track.length; return (((k.m - m) % L) + L) % L; };
const height = (t: Thing, y: number, up: number, down: number) => { const e = clamp(y - t.y, -down * DT, up * DT); t.vy = e * HZ; t.y += e; };

function seeker(w: World, t: Thing) {
  const q = t.target ? w.byId(t.target) : undefined, goal = q && !q.done && !q.rescue ? q : null, L = w.track.length, was = goal ? lead(w, goal, w.track.lap(t.path, t.i * w.track.paths[t.path]!.step)) : L;
  // From behind it keeps to the middle; close to its target it steers over, and waits beside it rather than shoot past.
  const close = goal !== null && goal.path === t.path && was < 30, side = goal && was < 6 && Math.abs(goal.d - lane(w, t)) > 1.2, top = CLASSES[w.setup.speed]!.top * TUNE.seeker;
  const m = glide(w, t, side ? Math.min(top, Math.max(12, goal.speed)) : top, close ? goal.d : goal ? 0 : lane(w, t), close ? 18 : 5, goal);
  if (goal && lead(w, goal, m) > L - 12) t.target = 0; // past it: from here on it just flies along the road
  height(t, close && was < 9 ? Math.max(P.y + 0.6, goal.y + 0.5) : P.y + 0.6, 40, 14); if (t.t > 720) puff(w, t);
}
/** Where it is now: keeps its lane. */
const lane = (w: World, t: Thing) => { const p = w.track.paths[t.path]!; onto(p, t.x, t.z, t.i); return foot.d; };
/** Over everybody to the leader, then down. n: 1 on the way down. */
function comet(w: World, t: Thing) {
  const goal = leader(w, t.owner), L = w.track.length; if (!goal) { puff(w, t); return; }
  const v = CLASSES[w.setup.speed]!.top * TUNE.comet, dive = 26, before = lead(w, goal, w.track.lap(t.path, t.i * w.track.paths[t.path]!.step)), close = before < 45, m = glide(w, t, v, close ? goal.d : 0, close ? 22 : 8, goal); t.target = goal.id;
  const far = lead(w, goal, m); if (far < dive) t.n = 1; height(t, t.n ? P.y + 0.7 + 3.4 * clamp((far - 4) / dive, 0, 1) : P.y + 4.1, 30, 30);
  const dx = goal.x - t.x, dz = goal.z - t.z; if (dx * dx + dz * dz < 4 && Math.abs(goal.y - t.y) < 3.5 || (t.n && far > L - 40)) { explode(w, t); return; } if (t.t > 3600) puff(w, t);
}
