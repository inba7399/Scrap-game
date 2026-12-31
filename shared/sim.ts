/** The physics of a run. The server and every client run this same file.
 *
 *  Every moving part is a pure function of the tick, or of the tick when somebody set it off.
 *  So each player can be simulated on their own clock: a late packet never changes what happened. */
import { BTN, DT, HH, HW, MOVE } from './const.ts';
import { FX, PARTS, TOUGH, type PartId } from './catalog.ts';
import { CHARACTERS, type GadgetId } from './characters.ts';
import { center, turn, worldBox, type Placed, type Rect } from './geom.ts';
import type { LevelDef } from './levels.ts';
import { hash } from './rng.ts';

export const ST = { RUN: 0, DEAD: 1, DONE: 2 } as const;

/** Everything about one runner. Numbers only, so it can be copied and sent as one array. */
export interface Runner {
  id: number; ch: number; st: number;
  x: number; y: number; vx: number; vy: number;
  face: number; ground: number; coy: number; jb: number; btn: number; cut: number;
  wall: number; wcoy: number; wdir: number; lock: number; sv: number; sticky: number; climb: number;
  gt: number; gc: number; ga: number; shield: number; inv: number;
  held: number; cc: number; tele: number; snag: number; /** Sideways push of the wind, on top of the runner's own speed. */ wx: number;
  cp: number; cpUsed: number; back: number;
  push: number; pushT: number; punch: number; endT: number; tick: number;
}
export const RUNNER_KEYS = [
  'id', 'ch', 'st', 'x', 'y', 'vx', 'vy', 'face', 'ground', 'coy', 'jb', 'btn', 'cut', 'wall', 'wcoy', 'wdir', 'lock', 'sv', 'sticky', 'climb',
  'gt', 'gc', 'ga', 'shield', 'inv', 'held', 'cc', 'tele', 'snag', 'wx', 'cp', 'cpUsed', 'back', 'push', 'pushT', 'punch', 'endT', 'tick',
] as const satisfies readonly (keyof Runner)[];
export const copyRunner = (to: Runner, from: Runner) => { for (const k of RUNNER_KEYS) to[k] = from[k]; return to; };

export type Cause = PartId | 'fall' | 'quit' | 'time';
export type SimEvent =
  | { k: 'jump' | 'wall' | 'land' | 'flutter' | 'piston' | 'coil' | 'burner' | 'plate' | 'back' | 'grab'; pid: number; x: number; y: number }
  | { k: 'spring' | 'terminal' | 'dish'; pid: number; part: number; x: number; y: number }
  | { k: 'trig'; part: number; tick: number; pid: number }
  | { k: 'coin'; part: number; pid: number }
  | { k: 'die'; pid: number; tick: number; cause: Cause; part: number; by: number; x: number; y: number }
  | { k: 'done'; pid: number; tick: number };

/** A part with its numbers worked out once. */
export interface Live {
  p: Placed; type: PartId; id: number; cx: number; cy: number; dx: number; dy: number; off: number;
  trig: number; gone: number; reach: { from: number; len: number }[];
}
interface SolidR extends Rect { live: Live | null; oneway: boolean }

const TAU = Math.PI * 2;
const wrap = (n: number, m: number) => ((n % m) + m) % m;
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const toward = (v: number, to: number, by: number) => (v < to ? Math.min(to, v + by) : Math.max(to, v - by));

/* Where the moving pieces are. The renderer uses these as well. */
export const ballAngle = (l: Live, t: number) => FX.ballSwing * Math.sin((TAU * t) / FX.ballPeriod + (l.dx < 0 ? Math.PI : 0) + l.off * 0.01);
export const magnetX = (l: Live, t: number) => l.cx + FX.craneTravel * Math.sin((TAU * (t + l.off)) / FX.cranePeriod);
export function gloveOut(l: Live, t: number): number {
  const a = t - l.trig;
  if (l.trig < 0 || a < 0 || a >= FX.gloveBack) return 0;
  if (a < FX.gloveOut) return -0.06 * (a / FX.gloveOut);
  if (a < FX.gloveFull) return (a - FX.gloveOut) / (FX.gloveFull - FX.gloveOut);
  if (a < FX.gloveHold) return 1;
  return 1 - (a - FX.gloveHold) / (FX.gloveBack - FX.gloveHold);
}
/** 0 off, 0..1 warming up, 1 burning. */
export function flameLevel(l: Live, t: number): number {
  const a = wrap(t + l.off, FX.flamePeriod);
  if (a < FX.flameOn) return 1;
  const left = FX.flamePeriod - a;
  return left < FX.flameWarn ? 0.35 * (1 - left / FX.flameWarn) : 0;
}
export function laserLevel(l: Live, t: number): number {
  const a = wrap(t + l.off, FX.laserPeriod);
  if (a < FX.laserOn) return 1;
  const left = FX.laserPeriod - a;
  return left < FX.laserWarn ? 0.35 * (1 - left / FX.laserWarn) : 0;
}
/** arm: 0 down, 1 up. light: r, y or g. */
export function gateState(l: Live, t: number): { arm: number; light: 'r' | 'y' | 'g'; solid: boolean } {
  const a = wrap(t + l.off, FX.gatePeriod);
  if (a < FX.gateDown) return { arm: a < FX.gateSwing ? 1 - a / FX.gateSwing : 0, light: a > FX.gateDown - FX.gateWarn ? 'y' : 'r', solid: true };
  return { arm: Math.min(1, (a - FX.gateDown) / FX.gateSwing), light: 'g', solid: false };
}
/** open: nothing to stand on. turn: 0 closed, 1 hanging down. warn: the lamp blinks. */
export function hatchState(l: Live, t: number): { open: boolean; turn: number; warn: boolean } {
  const a = wrap(t + l.off, FX.hatchPeriod);
  if (a < FX.hatchShut) return { open: false, turn: a < FX.hatchSwing ? 1 - a / FX.hatchSwing : 0, warn: a > FX.hatchShut - FX.hatchWarn };
  return { open: true, turn: Math.min(1, (a - FX.hatchShut) / FX.hatchSwing), warn: false };
}
/** out: 0 pulled in, 1 all the way out. warn: 0..1 shaking before the slam. hot: it can crush somebody. */
export function pressState(l: Live, t: number): { out: number; warn: number; hot: boolean } {
  const a = wrap(t + l.off, FX.pressPeriod), hold = FX.pressDown + FX.pressHold, up = hold + FX.pressUp;
  if (a < FX.pressDown) { const k = (a + 1) / FX.pressDown; return { out: k * k, warn: 0, hot: true }; }
  if (a < hold) return { out: 1, warn: 0, hot: true };
  if (a < up) return { out: 1 - (a - hold) / FX.pressUp, warn: 0, hot: false };
  const left = FX.pressPeriod - a;
  return { out: 0, warn: left < FX.pressWarn ? 1 - left / FX.pressWarn : 0, hot: false };
}
/** How far the press may go, measured from its middle to the face of the head. */
export const pressFace = (l: Live, t: number) => 0.6 + pressState(l, t).out * Math.max(0, reachAt(l, t) - 0.6);
/** 1 while it shocks, 0..0.35 while it hums, 0 when quiet. */
export function teslaLevel(l: Live, t: number): number {
  const a = wrap(t + l.off, FX.teslaPeriod);
  if (a < FX.teslaOn) return 1;
  const left = FX.teslaPeriod - a;
  return left < FX.teslaWarn ? 0.35 * (1 - left / FX.teslaWarn) : 0;
}
export const flailAngle = (l: Live, t: number) => ((l.dx < 0 ? -1 : 1) * TAU * (t + l.off)) / FX.flailPeriod;
/** 0 open, 1 shut. */
export function snapShut(l: Live, t: number): number {
  const a = t - l.trig;
  if (l.trig < 0 || a < FX.snapWait || a >= FX.snapCool) return 0;
  if (a < FX.snapShut) return Math.min(1, (a - FX.snapWait + 1) / 3);
  return 1 - (a - FX.snapShut) / (FX.snapCool - FX.snapShut);
}
/** Distance from the turret of each bolt in the air. Writes into `out`, returns how many. */
export function boltsAt(l: Live, t: number, out: number[]): number {
  const first = t - 40 - l.off;
  let n = 0;
  if (first < 0) return 0;
  for (let a = wrap(first, FX.bowPeriod); a <= first; a += FX.bowPeriod) {
    const d = 0.7 + a * DT * FX.bowSpeed;
    if (d > reachAt(l, t)) break;
    out[n++] = d;
  }
  return n;
}
export function reachAt(l: Live, t: number): number {
  let r = 0;
  for (const s of l.reach) if (s.from <= t) r = s.len;
  return r;
}

export class World {
  readonly level: LevelDef;
  readonly live: Live[] = [];
  readonly byId = new Map<number, Live>();
  /** Which runner holds which coin. */
  readonly coins = new Map<number, number>();
  gadgets: boolean;
  private cols: SolidR[][] = [];
  private fans: Live[] = []; private holes: Live[] = []; private cranes: Live[] = []; private ladders: { r: Rect }[] = [];
  private touch: Live[] = []; private kill: Live[] = []; private tnts: Live[] = [];
  private bolts: number[] = [];

  constructor(level: LevelDef, placed: readonly Placed[], gadgets = true) {
    this.level = level; this.gadgets = gadgets;
    for (let i = 0; i <= level.w + 8; i++) this.cols.push([]);
    for (const s of level.solids) this.addSolid({ x0: s.x, y0: s.y, x1: s.x + s.w, y1: s.y + s.h, live: null, oneway: false });
    let fid = -1;
    const all: Placed[] = [...level.fixed.map((f) => ({ ...f, id: fid--, owner: -1 })), ...placed];
    for (const p of all) {
      const c = center(p), [dx, dy] = turn(p.type, p.o, 1, 0);
      const l: Live = { p, type: p.type, id: p.id, cx: c.x, cy: c.y, dx: Math.round(dx), dy: Math.round(dy), off: hash(p.id + 77) % 97, trig: -1, gone: Infinity, reach: [] };
      this.live.push(l); this.byId.set(l.id, l);
      for (const b of PARTS[p.type].solids) this.addSolid({ ...worldBox(p, b), live: l, oneway: false });
      switch (p.type) {
        case 'gate': this.addSolid({ ...worldBox(p, { x: 0.5, y: 0.28, w: 3, h: 0.44 }), live: l, oneway: true }); break;
        case 'ladder': {
          const r = worldBox(p, { x: 0, y: 0, w: 0.7, h: 3 });
          this.ladders.push({ r });
          this.addSolid({ x0: r.x0 - 0.1, x1: r.x1 + 0.1, y0: r.y1 - 0.12, y1: r.y1, live: l, oneway: true });
          break;
        }
        case 'fan': this.fans.push(l); break;
        case 'hole': this.holes.push(l); this.kill.push(l); break;
        case 'crane': this.cranes.push(l); break;
        case 'hatch': this.addSolid({ ...worldBox(p, { x: 0, y: 0.37, w: 2.6, h: 0.26 }), live: l, oneway: true }); break;
        case 'snap': this.touch.push(l); this.kill.push(l); break;
        case 'dish': case 'coin': case 'terminal': case 'glove': case 'bumper': this.touch.push(l); break;
        case 'tnt': this.tnts.push(l); this.kill.push(l); break;
        case 'spikes': case 'wire': case 'saw': case 'pendulum': case 'crossbow': case 'flame': case 'laser': case 'press': case 'flail': case 'tesla': this.kill.push(l); break;
      }
    }
    this.measure();
  }

  private addSolid(s: SolidR) {
    for (let c = Math.floor(s.x0) + 3; c <= Math.ceil(s.x1) + 2; c++) this.cols[clamp(c, 0, this.cols.length - 1)]!.push(s);
  }
  private solidAt(x: number, y: number, skip: Live, t: number): boolean {
    for (const s of this.cols[clamp(Math.floor(x) + 3, 0, this.cols.length - 1)]!) {
      if (s.live === skip || s.oneway || (s.live && s.live.gone <= t)) continue;
      if (x > s.x0 && x < s.x1 && y > s.y0 && y < s.y1) return true;
    }
    return false;
  }
  /** How far wind, fire and crossbow bolts get before something stops them. */
  private measure() {
    const times = [...new Set([-Infinity, ...this.live.map((l) => l.gone).filter((g) => g < Infinity)])].sort((a, b) => a - b);
    for (const l of this.live) {
      const max = l.type === 'fan' ? FX.fanLen : l.type === 'flame' ? FX.flameLen : l.type === 'crossbow' ? FX.bowMax : l.type === 'press' ? FX.pressLen - 0.5 : 0;
      if (!max) continue;
      // The press works out of its underside, everything else out of its front.
      const press = l.type === 'press', ux = press ? l.dy : l.dx, uy = press ? -l.dx : l.dy, lanes = press || l.type === 'fan' ? [-0.5, 0.5] : [0];
      l.reach = times.map((from) => {
        let len = press ? max + 0.5 : 0.5;
        for (const o of lanes) {
          let d = 0.5;
          while (d < max + 0.5 && !this.solidAt(l.cx + ux * (d + 0.25) - uy * o, l.cy + uy * (d + 0.25) + ux * o, l, from)) d += 0.5;
          len = press ? Math.min(len, d) : Math.max(len, d);
        }
        return { from, len };
      });
    }
  }

  /** Somebody set a part off. Safe to call again with the server's version of the same event. */
  trigger(id: number, tick: number) {
    const l = this.byId.get(id);
    if (!l || l.trig === tick) return;
    l.trig = tick;
    if (l.type !== 'tnt' && l.type !== 'grate') return;
    // Work out every explosion again from the start, so the order of messages does not matter.
    for (const q of this.live) q.gone = q.type === 'grate' && q.trig >= 0 ? q.trig + FX.grateWait : Infinity;
    const todo = this.tnts.filter((q) => q.trig >= 0).sort((a, b) => a.trig - b.trig);
    for (let i = 0; i < todo.length; i++) {
      const b = todo[i]!, boom = b.trig + FX.tntFuse;
      b.gone = Math.min(b.gone, boom);
      for (const q of this.live) {
        if (q === b || q.p.owner < 0 || Math.hypot(q.cx - b.cx, q.cy - b.cy) > FX.tntR) continue;
        if (q.type === 'tnt') { if (q.trig < 0) { q.trig = boom - FX.tntFuse + 9; todo.push(q); } } else if (!TOUGH.has(q.type)) q.gone = Math.min(q.gone, boom);
      }
    }
    this.measure();
  }

  /** Gone for good, not just for this race: a grate that fell is hung up again. */
  broken(id: number) { const l = this.byId.get(id); return !!l && l.gone < Infinity && !(l.type === 'grate' && l.trig >= 0 && l.gone === l.trig + FX.grateWait); }

  /** Put every trap back to how it was at the start. Used by the bots' planner. */
  reset() {
    let blew = false;
    for (const l of this.live) { if (l.gone < Infinity) blew = true; l.trig = -1; l.gone = Infinity; }
    this.coins.clear();
    if (blew) this.measure();
  }
  /** End a run from outside: time is up, or the player gave up. */
  stop(p: Runner, cause: 'quit' | 'time', ev: SimEvent[]) { if (p.st !== ST.DONE) { p.inv = 0; p.shield = 0; p.cpUsed = 1; p.back = 0; if (p.st === ST.RUN) this.die(p, p.tick, cause, null, ev); } }

  spawn(id: number, ch: number, slot: number, of: number): Runner {
    const s = this.level.start;
    const x = s.x + 0.8 + (s.w - 1.6) * (of > 1 ? slot / (of - 1) : 0.5);
    const face = this.level.goal.x >= s.x ? 1 : -1;
    return {
      id, ch, st: ST.RUN, x, y: s.y + HH, vx: 0, vy: 0, face, ground: 1, coy: 0, jb: 0, btn: 0, cut: 0, wall: 0, wcoy: 0, wdir: 0, lock: 0, sv: 0, sticky: 0, climb: 0,
      gt: 0, gc: 0, ga: 0, shield: this.gadgets && CHARACTERS[ch]!.gadget === 'plate' ? 1 : 0, inv: 0, held: 0, cc: 0, tele: 0, snag: 0, wx: 0,
      cp: 0, cpUsed: 0, back: 0, push: 0, pushT: -999, punch: -1, endT: -1, tick: 0,
    };
  }

  private hitX(p: Runner, nx: number, t: number): number {
    const dir = nx > p.x ? 1 : -1;
    const y0 = p.y - HH + 0.02, y1 = p.y + HH - 0.02;
    const a = Math.min(nx, p.x) - HW, b = Math.max(nx, p.x) + HW;
    for (let c = Math.floor(a) + 3; c <= Math.floor(b) + 3; c++) {
      for (const s of this.cols[clamp(c, 0, this.cols.length - 1)]!) {
        if (s.oneway || (s.live && s.live.gone <= t) || s.y0 >= y1 || s.y1 <= y0) continue;
        if (dir > 0 ? s.x0 >= p.x + HW - 0.05 && s.x0 < nx + HW : s.x1 <= p.x - HW + 0.05 && s.x1 > nx - HW) { nx = dir > 0 ? s.x0 - HW : s.x1 + HW; this.hit = s; }
      }
    }
    return nx;
  }
  private hitY(p: Runner, ny: number, t: number, drop: boolean): number {
    const up = ny > p.y;
    const x0 = p.x - HW + 0.02, x1 = p.x + HW - 0.02;
    for (let c = Math.floor(x0) + 3; c <= Math.floor(x1) + 3; c++) {
      for (const s of this.cols[clamp(c, 0, this.cols.length - 1)]!) {
        if ((s.live && s.live.gone <= t) || s.x0 >= x1 || s.x1 <= x0) continue;
        if (s.oneway && (up || drop || (s.live!.type === 'gate' && !gateState(s.live!, t).solid) || (s.live!.type === 'hatch' && hatchState(s.live!, t).open))) continue;
        if (up ? s.y0 >= p.y + HH - 0.05 && s.y0 < ny + HH : s.y1 <= p.y - HH + 0.05 && s.y1 > ny - HH) { ny = up ? s.y0 - HH : s.y1 + HH; this.hit = s; }
      }
    }
    return ny;
  }
  private hit: SolidR | null = null;
  private wallAt(p: Runner, dir: number, gap: number, t: number): SolidR | null {
    const x = p.x + dir * (HW + gap), y0 = p.y - HH * 0.6, y1 = p.y + HH * 0.6;
    for (const s of this.cols[clamp(Math.floor(x) + 3, 0, this.cols.length - 1)]!) {
      if (s.oneway || (s.live && s.live.gone <= t) || s.y0 >= y1 || s.y1 <= y0) continue;
      if (dir > 0 ? s.x0 <= x && s.x0 > p.x : s.x1 >= x && s.x1 < p.x) return s;
    }
    return null;
  }

  private die(p: Runner, t: number, cause: Cause, l: Live | null, ev: SimEvent[]) {
    if (p.inv > t) { if (cause !== 'fall') return; }
    else if (p.shield && cause !== 'fall') {
      p.shield = 0; p.inv = t + 55; p.vy = 13; p.vx = l ? Math.sign(p.x - l.cx || 1) * 7 : -p.face * 7; p.lock = 10; p.cut = 0; p.held = 0; p.snag = 0;
      ev.push({ k: 'plate', pid: p.id, x: p.x, y: p.y });
      return;
    }
    const pushed = t - p.pushT < 150 ? p.push : 0;
    const by = l ? l.p.owner : pushed ? this.byId.get(pushed)?.p.owner ?? -1 : -1;
    ev.push({ k: 'die', pid: p.id, tick: t, cause, part: l ? l.id : pushed, by, x: p.x, y: p.y });
    p.st = ST.DEAD; p.endT = t; p.vx = p.vy = 0; p.held = 0;
    if (p.cp && !p.cpUsed && (this.byId.get(p.cp)?.gone ?? 0) > t) { p.cpUsed = 1; p.back = t + FX.respawn; return; }
    for (const [c, who] of this.coins) if (who === p.id) this.coins.delete(c);
  }

  /** Move one runner by one tick. mx and my are -1..1. */
  step(p: Runner, mx: number, my: number, btn: number, ev: SimEvent[]) {
    const t = p.tick++;
    const pressed = btn & ~p.btn;
    p.btn = btn;
    if (p.st === ST.DEAD) {
      const c = p.back && t >= p.back ? this.byId.get(p.cp) : undefined;
      if (!c) return;
      p.st = ST.RUN; p.back = 0; p.endT = -1; p.x = c.cx; p.y = c.cy - 0.5 + HH; p.vx = p.vy = 0; p.inv = t + 70; p.snag = 0; p.wx = 0; p.lock = 0; p.pushT = -999;
      ev.push({ k: 'back', pid: p.id, x: p.x, y: p.y });
    }
    if (p.st !== ST.RUN) return;

    const G: GadgetId | null = this.gadgets ? CHARACTERS[p.ch]!.gadget : null;
    if (p.coy > 0) p.coy--;
    if (p.jb > 0) p.jb--;
    if (p.wcoy > 0) p.wcoy--;
    if (p.lock > 0) p.lock--;
    if (p.gc > 0) p.gc--;
    if (p.cc > 0) p.cc--;
    if (p.tele > 0) p.tele--;
    if (pressed & BTN.JUMP) p.jb = MOVE.buffer;
    if (Math.abs(mx) < 0.15) mx = 0; else if (Math.abs(mx) > 0.85) mx = Math.sign(mx);
    if (mx && p.lock <= 0) p.face = Math.sign(mx);
    const sprint = !!(btn & BTN.SPRINT), dive = my < -0.7;
    let grav = true;

    // Ladder
    let onLadder = false;
    for (const l of this.ladders) if (p.x > l.r.x0 - 0.15 && p.x < l.r.x1 + 0.15 && p.y - HH < l.r.y1 - 0.02 && p.y + HH * 0.4 > l.r.y0) { onLadder = true; break; }
    if (!onLadder) p.climb = 0; else if (Math.abs(my) > 0.45 && p.vy < 9 && !(p.ground && my < 0)) p.climb = 1;

    // Magnet crane
    if (p.held) {
      const c = this.byId.get(p.held);
      if (!c || c.gone <= t) p.held = 0;
      else {
        const hx = magnetX(c, t), hy = c.cy - FX.craneDrop - 0.3 - HH;
        if (p.jb > 0 || my < -0.6) { if (p.jb > 0) { p.vy = 15; p.cut = 1; ev.push({ k: 'jump', pid: p.id, x: p.x, y: p.y }); } p.jb = 0; p.held = 0; p.cc = FX.craneCool; p.vx = mx * MOVE.run; }
        else if (Math.hypot(hx - p.x, hy - p.y) > 1.3) { p.held = 0; p.cc = FX.craneCool; }
        else { p.vx = clamp((hx - p.x) / DT, -14, 14); p.vy = clamp((hy - p.y) / DT, -14, 14); grav = false; }
      }
    } else if (!p.cc) {
      for (const c of this.cranes) {
        if (c.gone <= t) continue;
        const hx = magnetX(c, t), hy = c.cy - FX.craneDrop - 0.3, d = hy - (p.y + HH);
        if (Math.abs(hx - p.x) > 0.85 || d < -0.4 || d > FX.craneReach) continue;
        if (d < 0.22) { p.held = c.id; p.ground = 0; p.climb = 0; ev.push({ k: 'grab', pid: p.id, x: p.x, y: p.y }); } else { p.vy = Math.min(10, p.vy + 105 * DT); p.vx = toward(p.vx, (hx - p.x) * 8, 60 * DT); }
      }
    }

    if (!p.held) {
      // Walking and steering
      const pace = sprint ? MOVE.sprint : MOVE.run, top = p.snag > 0 ? MOVE.sprint * FX.wireSlow : p.sticky === 1 ? pace * 0.36 : pace, want = mx * top;
      const fast = Math.abs(p.vx) > top + 0.1 && Math.sign(p.vx) === Math.sign(mx || p.vx);
      const grip = p.lock > 0 ? 0.12 : p.ground && p.sticky === 2 ? FX.grip : 1;
      if (p.gt <= 0) {
        if (p.climb) p.vx = toward(p.vx, mx * MOVE.climb * 0.75, 90 * DT);
        else if (p.ground) p.vx = toward(p.vx, want, (!mx ? MOVE.decel : fast && !p.snag && p.sticky !== 1 ? MOVE.ease : MOVE.accel) * grip * DT);
        else p.vx = toward(p.vx, want, (fast || !mx ? MOVE.airDecel : MOVE.airAccel) * grip * DT);
      }

      // Which wall are we against?
      p.wall = 0;
      if (!p.ground && !p.climb) for (const d of [1, -1]) if (this.wallAt(p, d, 0.06, t)) { p.wall = d; p.wdir = d; p.wcoy = MOVE.wallCoyote; if (mx * d > 0.3) break; }

      // Gadgets
      if (p.ground || p.climb) p.ga = G === 'flutter' ? 80 : G === 'magpaw' ? 110 : 1;
      const hold = btn & BTN.GADGET, tap = pressed & BTN.GADGET;
      if (p.gt > 0) { p.gt--; p.vy = 0; grav = false; if (!p.gt) p.vx *= 0.55; }
      if (G === 'piston' && tap && !p.gc && p.ga) { p.gt = 10; p.gc = 66; p.ga = 0; p.vx = p.face * 21; p.vy = 0; grav = false; p.climb = 0; ev.push({ k: 'piston', pid: p.id, x: p.x, y: p.y }); }
      if (G === 'coil' && tap && !p.gc && (p.ground || p.coy)) { p.vy = 24.6; p.cut = 0; p.gc = 100; p.ground = 0; p.coy = 0; ev.push({ k: 'coil', pid: p.id, x: p.x, y: p.y }); }
      if (G === 'burner' && tap && !p.ground && !p.coy && !p.climb && p.ga) { p.vy = 16.4; p.cut = 0; p.ga = 0; ev.push({ k: 'burner', pid: p.id, x: p.x, y: p.y }); }

      // Jumping
      if (p.jb > 0) {
        if (p.ground || p.coy > 0 || p.climb) {
          p.vy = MOVE.jump * (p.sticky === 1 ? 0.66 : p.snag ? 0.72 : 1); p.vx += p.sv; p.sv = 0; p.jb = 0; p.coy = 0; p.ground = 0; p.cut = 1; p.climb = 0; onLadder = false;
          ev.push({ k: 'jump', pid: p.id, x: p.x, y: p.y });
        } else if (p.wcoy > 0) {
          p.vx = -p.wdir * MOVE.wallX; p.vy = MOVE.wallY; p.face = -p.wdir; p.lock = MOVE.wallLock; p.jb = 0; p.wcoy = 0; p.cut = 1; p.wall = 0;
          ev.push({ k: 'wall', pid: p.id, x: p.x, y: p.y });
        }
      }

      if (p.climb) { p.vy = Math.abs(my) > 0.2 ? my * MOVE.climb : 0; grav = false; }

      // Gravity and falling
      if (grav) p.vy -= (p.vy > 0 ? (p.cut && !(btn & BTN.JUMP) ? MOVE.gravCut : MOVE.gravUp) : MOVE.gravDown) * DT;
      let fall: number = MOVE.fallMax;
      if (dive && grav && p.vy < 6 && !p.wall) { p.vy -= MOVE.dive * DT; fall = MOVE.diveMax; }
      if (p.wall && mx * p.wall > 0.3 && p.vy < 0) {
        const w = this.wallAt(p, p.wall, 0.06, t);
        fall = w?.live?.type === 'sticky' ? 0 : MOVE.slide;
        if (w?.live?.type === 'conveyor') { const s = w.live.p.o & 1 ? -1 : 1; p.vy = toward(p.vy, p.wall * s * FX.conveyorSpeed, 200 * DT); fall = 99; }
      }
      if (G === 'flutter' && hold && !p.ground && p.vy < 0 && p.ga > 0) { fall = 2.3; if (p.ga % 14 === 0) ev.push({ k: 'flutter', pid: p.id, x: p.x, y: p.y }); p.ga--; }
      if (G === 'magpaw' && hold && !p.ground && p.ga > 0 && !p.lock) {
        const d = this.wallAt(p, p.face, 0.2, t) ? p.face : this.wallAt(p, -p.face, 0.2, t) ? -p.face : 0;
        if (d) { p.ga--; p.vy = Math.max(p.vy, 0); if (p.vy > 0) p.vy *= 0.8; p.vx = d * 2; p.wall = d; p.wdir = d; p.wcoy = MOVE.wallCoyote; fall = 0; }
      }
      if (p.snag > 0) fall = Math.min(fall, 3.2);
      if (p.vy < -fall) p.vy = fall < 5 ? toward(p.vy, -fall, 150 * DT) : -fall;
      if (fall === 0 && p.vy < 0 && p.vy > -2.6) p.vy = 0;

      // Wind and gravity holes
      let blow = 0;
      for (const f of this.fans) {
        if (f.gone <= t) continue;
        const rx = p.x - f.cx, ry = p.y - f.cy, along = rx * f.dx + ry * f.dy, side = Math.abs(rx * f.dy - ry * f.dx), len = reachAt(f, t);
        if (along < 0.3 || along > len || side > 1.25) continue;
        const k = 1 - 0.55 * (along / (FX.fanLen + 0.5));
        if (f.dx) blow += f.dx * FX.fanSpeed * k;
        else if (f.dy > 0) { p.vy = toward(p.vy, FX.fanLift, 190 * k * DT); p.ground = 0; } else p.vy -= 60 * k * DT;
      }
      p.wx = toward(p.wx, blow, (blow ? 70 : p.ground ? 60 : 9) * DT);
      for (const h of this.holes) {
        if (h.gone <= t) continue;
        const dx = h.cx - p.x, dy = h.cy - p.y, d = Math.hypot(dx, dy);
        if (d > FX.holeR || d < 0.01) continue;
        const a = (FX.holePull * (1 - d / FX.holeR) * DT) / d;
        p.vx += dx * a; p.vy += dy * a * 1.15;
      }
    } else p.wx = 0;

    // Move, left-right first, then up-down
    this.hit = null;
    const wantX = p.x + (p.vx + p.wx + (p.ground ? p.sv : 0)) * DT, dirX = wantX > p.x ? 1 : -1; let nx = this.hitX(p, wantX, t);
    // Feet that just miss an edge still make it.
    if (this.hit && !p.ground && !p.climb && !p.held && mx * dirX > 0.3 && p.vy < 6) {
      const s = this.hit as SolidR, up = s.y1 + HH + 0.002 - p.y;
      if (up > 0 && up < MOVE.ledge && (!s.live || s.live.type !== 'spikes' && s.live.type !== 'saw')) {
        this.hit = null; const y = this.hitY(p, p.y + up, t, false);
        if (!this.hit) { const old = p.y; p.y = y; nx = this.hitX(p, wantX, t); if (this.hit) p.y = old; else p.vy = Math.max(p.vy, 0); }
        if (this.hit) { this.hit = null; nx = this.hitX(p, wantX, t); }
      }
    }
    if (this.hit) { const h = (this.hit as SolidR).live; this.bump(p, h, wantX > p.x ? 1 : -1, 0, t, ev); if (nx !== wantX && !p.lock) p.vx = 0; p.wx = 0; }
    p.x = nx;
    this.hit = null;
    const was = p.ground, fell = p.vy, wantY = p.y + p.vy * DT; let ny = this.hitY(p, wantY, t, my < -0.6);
    // A head that only clips a corner slides past it.
    if (this.hit && fell > 0 && !p.held) {
      const s = this.hit as SolidR, l = p.x + HW - s.x0, r = s.x1 - (p.x - HW), by = l < r ? -l - 0.001 : r + 0.001;
      if (Math.abs(by) < MOVE.nudge && by * mx >= -0.1) {
        const keep = this.hit; this.hit = null; const x = this.hitX(p, p.x + by, t), free = !this.hit; this.hit = null;
        const old = p.x; if (free) { p.x = x; const y = this.hitY(p, wantY, t, false); if (this.hit) p.x = old; else ny = y; }
        if (p.x === old) this.hit = keep;
      }
    }
    const floor = this.hit as SolidR | null;
    p.y = ny;
    if (floor && fell <= 0) {
      p.ground = 1; p.coy = MOVE.coyote; p.vy = 0; p.climb = 0;
      const l = floor.live;
      p.sticky = l?.type === 'sticky' ? 1 : l?.type === 'grease' ? 2 : 0;
      p.sv = l?.type === 'conveyor' ? (l.p.o & 1 ? -1 : 1) * FX.conveyorSpeed : 0;
      if (!was && fell < -6) ev.push({ k: 'land', pid: p.id, x: p.x, y: p.y });
      this.bump(p, l, 0, -1, t, ev);
    } else {
      if (was) { p.vx += p.sv; p.sv = 0; }
      p.ground = 0; p.sticky = 0;
      if (floor) { p.vy = Math.min(p.vy, 0); this.bump(p, floor.live, 0, 1, t, ev); }
    }

    this.touches(p, t, ev);
    this.hazards(p, t, ev);
    if (p.st !== ST.RUN) return;

    if (p.y < this.level.killY || p.x < -6 || p.x > this.level.w + 6) return this.die(p, t, 'fall', null, ev);
    const g = this.level.goal, gx = g.x + g.w / 2;
    if (Math.abs(p.x - gx) < 0.7 + HW && p.y > g.y && p.y < g.y + 3.6) { p.st = ST.DONE; p.endT = t; p.held = 0; ev.push({ k: 'done', pid: p.id, tick: t }); }
  }

  /** The runner ran into a solid. nx, ny point from the runner to the solid. */
  private bump(p: Runner, l: Live | null, nx: number, ny: number, t: number, ev: SimEvent[]) {
    if (!l) return;
    if (l.type === 'tnt') { if (l.trig < 0) { this.trigger(l.id, t); ev.push({ k: 'trig', part: l.id, tick: t, pid: p.id }); } return; }
    if (l.type === 'grate' && ny < 0 && l.trig < 0) { this.trigger(l.id, t); ev.push({ k: 'trig', part: l.id, tick: t, pid: p.id }); return; }
    if (l.type !== 'spring') return;
    // The spring's open end is "up" in its own space, which is its facing turned by a quarter.
    const ux = -l.dy, uy = l.dx;
    if (nx !== -ux || ny !== -uy) return;
    if (uy) { p.vy = uy * FX.springSpeed; p.cut = 0; p.ground = 0; p.coy = 0; } else { p.vx = ux * FX.springSide; p.vy = Math.max(p.vy, 7); p.lock = 14; p.face = ux; }
    p.climb = 0; p.jb = 0; p.ga = Math.max(p.ga, 1);
    ev.push({ k: 'spring', pid: p.id, part: l.id, x: p.x, y: p.y });
  }

  private touches(p: Runner, t: number, ev: SimEvent[]) {
    for (const l of this.touch) {
      if (l.gone <= t) continue;
      const dx = p.x - l.cx, dy = p.y - l.cy;
      if (l.type === 'glove') {
        const along = dx * l.dx + dy * l.dy, side = Math.abs(dx * l.dy - dy * l.dx), reach = 0.5 + FX.gloveReach;
        if (along < 0 || along > reach + 0.3 || side > 0.95) continue;
        if (l.trig < 0 || t - l.trig >= FX.gloveCool) { this.trigger(l.id, t); ev.push({ k: 'trig', part: l.id, tick: t, pid: p.id }); }
        const a = t - l.trig, out = 0.5 + gloveOut(l, t) * FX.gloveReach;
        if (a >= FX.gloveOut && a <= FX.gloveHold && p.punch !== l.trig && along < out + 0.45 && side < 0.9) {
          p.punch = l.trig; p.push = l.id; p.pushT = t; p.held = 0; p.climb = 0; p.gt = 0; p.cut = 0; p.ground = 0;
          p.vx = l.dx * FX.gloveForce + (l.dx ? 0 : p.vx); p.vy = l.dy ? l.dy * FX.gloveForce : 8; p.lock = 22;
        }
        continue;
      }
      if (l.type === 'bumper') {
        const ax = dx - clamp(dx, -HW, HW), ay = dy - clamp(dy, -HH, HH);
        if (ax * ax + ay * ay > FX.bumperR * FX.bumperR) continue;
        const d = Math.hypot(dx, dy * 0.75) || 1, bx = dx / d, by = (dy * 0.75) / d;
        if (p.vx * bx + p.vy * by > 9) continue; // already on the way out
        p.vx = bx * FX.bumperForce; p.vy = by * FX.bumperForce + (Math.abs(by) < 0.7 ? 5 : 1); p.lock = Math.abs(bx) > 0.4 ? 12 : 4; p.cut = 0; p.ground = 0; p.coy = 0; p.climb = 0; p.gt = 0; p.held = 0;
        p.ga = Math.max(p.ga, 1); p.push = l.id; p.pushT = t;
        ev.push({ k: 'spring', pid: p.id, part: l.id, x: p.x, y: p.y });
        continue;
      }
      if (l.type === 'snap') {
        if (l.trig >= 0 && t - l.trig < FX.snapCool && t >= l.trig) continue;
        const [sx, sy] = turn('snap', l.p.o, 0, -0.3), side = l.dy !== 0;
        if (Math.abs(dx - sx) < 0.28 + (side ? HW - 0.1 : HW - 0.08) && Math.abs(dy - sy) < 0.22 + HH) { this.trigger(l.id, t); ev.push({ k: 'trig', part: l.id, tick: t, pid: p.id }); }
        continue;
      }
      if (Math.abs(dx) > 0.38 + HW || Math.abs(dy) > 0.42 + HH) continue;
      if (l.type === 'coin') { if (!this.coins.has(l.id)) { this.coins.set(l.id, p.id); ev.push({ k: 'coin', part: l.id, pid: p.id }); } }
      else if (l.type === 'terminal') { if (p.cp !== l.id && !p.cpUsed) { p.cp = l.id; ev.push({ k: 'terminal', pid: p.id, part: l.id, x: l.cx, y: l.cy }); } }
      else if (l.type === 'dish' && !p.tele) {
        const to = l.p.link ? this.byId.get(l.p.link) : undefined;
        if (!to || to.gone <= t || Math.abs(dx) > 0.55) continue;
        p.tele = FX.dishCool; p.wx = 0; p.x = to.cx; p.y = to.cy - 0.5 + HH + 0.01; p.held = 0; p.ground = 0; p.vy = Math.max(p.vy, 3);
        ev.push({ k: 'dish', pid: p.id, part: l.id, x: to.cx, y: to.cy });
      }
    }
  }

  private hazards(p: Runner, t: number, ev: SimEvent[]) {
    const hw = HW - 0.06, hh = HH - 0.08;
    const inBox = (l: Live, x: number, y: number, w: number, h: number) => {
      const [ox, oy] = turn(l.type, l.p.o, x, y), side = l.dy !== 0;
      return Math.abs(p.x - l.cx - ox) < hw + (side ? h : w) / 2 && Math.abs(p.y - l.cy - oy) < hh + (side ? w : h) / 2;
    };
    const inBall = (x: number, y: number, r: number) => {
      const dx = Math.max(0, Math.abs(p.x - x) - hw), dy = Math.max(0, Math.abs(p.y - y) - hh);
      return dx * dx + dy * dy < r * r;
    };
    let snagged = false;
    for (const l of this.kill) {
      if (l.type === 'tnt') {
        if (l.trig >= 0 && t >= l.gone && t < l.gone + 4 && inBall(l.cx, l.cy, FX.tntR)) return this.die(p, t, 'tnt', l, ev);
        continue;
      }
      if (l.gone <= t || Math.abs(p.x - l.cx) > 5 && l.type !== 'crossbow') continue;
      let hit = false;
      switch (l.type) {
        case 'spikes': hit = inBox(l, 0, 0.14, 1.76, 0.42); break;
        case 'wire':
          if (inBox(l, 0, 0, 1.8, 0.8)) { snagged = true; if (p.snag > FX.wireTime) hit = true; }
          break;
        case 'saw': { const [x, y] = turn('saw', l.p.o, FX.sawX, FX.sawY); hit = inBall(l.cx + x, l.cy + y, FX.sawR - 0.06); break; }
        case 'pendulum': { const a = ballAngle(l, t); hit = inBall(l.cx + Math.sin(a) * FX.ballLen, l.cy - Math.cos(a) * FX.ballLen, FX.ballR); break; }
        case 'crossbow': {
          const n = boltsAt(l, t, this.bolts);
          for (let i = 0; i < n && !hit; i++) { const d = this.bolts[i]!; hit = Math.abs(p.x - l.cx - l.dx * d) < hw + (l.dx ? 0.35 : 0.08) && Math.abs(p.y - l.cy - l.dy * d) < hh + (l.dy ? 0.35 : 0.08); }
          break;
        }
        case 'flame': if (flameLevel(l, t) === 1) { const len = Math.min(FX.flameLen, reachAt(l, t) - 0.5); if (len > 0) hit = inBox(l, 0.5 + len / 2, 0, len, 0.55); } break;
        case 'laser': hit = laserLevel(l, t) === 1 && inBox(l, 0, 0, 2.4, 0.1); break;
        case 'press': {
          const s = pressState(l, t); if (!s.hot) break;
          const face = pressFace(l, t); hit = inBox(l, 0, -0.5 - (face - 0.5) / 2, FX.pressWide - 0.1, face - 0.5);
          break;
        }
        case 'tesla': hit = teslaLevel(l, t) === 1 && inBall(l.cx, l.cy, FX.teslaR - 0.1); break;
        case 'flail': { const a = flailAngle(l, t); hit = inBall(l.cx + Math.cos(a) * FX.flailLen, l.cy + Math.sin(a) * FX.flailLen, FX.flailR - 0.04); break; }
        case 'snap': { const a = t - l.trig; hit = l.trig >= 0 && a >= FX.snapWait && a < FX.snapWait + FX.snapBite && inBox(l, 0, -0.2, 0.8, 0.6); break; }
        case 'hole': hit = Math.hypot(p.x - l.cx, p.y - l.cy) < FX.holeCore + 0.2; break;
      }
      if (hit) { this.die(p, t, l.type, l, ev); if (p.st !== ST.RUN || p.inv > t) return; }
    }
    p.snag = snagged ? p.snag + 1 : Math.max(0, p.snag - 3);
  }
}
