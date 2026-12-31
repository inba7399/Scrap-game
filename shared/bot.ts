/** Bots. They look for a way through the course by trying button presses in a copy of the world. */
import { BTN } from './const.ts';
import { isBomb, PARTS, type PartId } from './catalog.ts';
import { CHARACTERS } from './characters.ts';
import { blasted, canPlace, footprint, type Placed } from './geom.ts';
import type { LevelDef } from './levels.ts';
import type { InputFrame } from './protocol.ts';
import type { Rng } from './rng.ts';
import { copyRunner, ST, World, type Runner, type SimEvent } from './sim.ts';

const CHUNK = 6;
const J = BTN.JUMP | BTN.SPRINT, G = BTN.GADGET | BTN.SPRINT, S = BTN.SPRINT;
const MOVES: InputFrame[] = [
  { mx: 127, my: 0, btn: S }, { mx: 127, my: 0, btn: J }, { mx: -127, my: 0, btn: S }, { mx: -127, my: 0, btn: J }, { mx: 0, my: 0, btn: 0 }, { mx: 0, my: 0, btn: J },
  { mx: 0, my: 127, btn: 0 }, { mx: 127, my: 0, btn: G }, { mx: -127, my: 0, btn: G }, { mx: 127, my: 0, btn: G | J }, { mx: 0, my: 0, btn: G },
];
interface Node { r: Runner; up: number; move: number; g: number; h: number }

/** Steps to the goal from every cell, walking around solids. The compass of the search. */
export function goalField(level: LevelDef, placed: readonly Placed[]): (x: number, y: number) => number {
  const X = 6, W = level.w + 12, H = level.h + 16, d = new Float32Array(W * H).fill(1e6), wall = new Uint8Array(W * H);
  const mark = (x0: number, y0: number, x1: number, y1: number, v: number) => { for (let y = Math.max(0, y0 + 4); y < Math.min(H, y1 + 4); y++) for (let x = Math.max(0, x0 + X); x < Math.min(W, x1 + X); x++) wall[y * W + x] = v; };
  for (const s of level.solids) mark(s.x, s.y, s.x + s.w, s.y + s.h, 1);
  for (const p of placed) { const f = footprint(p.type, p.o), g = PARTS[p.type].group; if (PARTS[p.type].solids.length || g === 'hazard') mark(p.gx, p.gy, p.gx + f.w, p.gy + f.h, 1); }
  const gx = Math.floor(level.goal.x + level.goal.w / 2) + X, gy = level.goal.y + 4, q = [gy * W + gx];
  d[q[0]!] = 0;
  for (let i = 0; i < q.length; i++) {
    const c = q[i]!, x = c % W, y = (c / W) | 0;
    for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = x + ax, ny = y + ay, n = ny * W + nx;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H || wall[n] || d[n]! < 1e6) continue;
      d[n] = d[c]! + 1; q.push(n);
    }
  }
  const at = (x: number, y: number) => d[Math.max(0, Math.min(H - 1, y + 4)) * W + Math.max(0, Math.min(W - 1, x + X))]!;
  return (x, y) => { const cx = Math.floor(x), cy = Math.floor(y - 0.3); let v = at(cx, cy); if (v >= 1e6) v = Math.min(at(cx, cy + 1), at(cx + 1, cy), at(cx - 1, cy)) + 1; return Math.min(v, 999) + Math.abs(level.goal.x + level.goal.w / 2 - x) * 0.05; };
}

export class Planner {
  private nodes: Node[] = []; private heap: number[] = []; private seen = new Set<number>(); private ev: SimEvent[] = [];
  private moves: InputFrame[]; best = 0; done = false; solved = false; tried = 0;
  constructor(private world: World, private field: (x: number, y: number) => number, from: Runner, private limit = 26000, private maxTick = 60 * 60) {
    const g = CHARACTERS[from.ch]!.gadget;
    this.moves = MOVES.filter((m) => !(m.btn & BTN.GADGET) || (world.gadgets && g !== 'plate' && (g !== 'coil' || !(m.btn & BTN.JUMP))));
    this.add({ ...from }, -1, 0, 0);
  }
  private f(i: number) { const n = this.nodes[i]!; return n.g * 0.045 + n.h; }
  private add(r: Runner, up: number, move: number, g: number) {
    const key = ((((((Math.round(r.x * 2) + 40) * 331 + Math.round(r.y * 2) + 40) * 13 + Math.round(r.vx / 4) + 6) * 13 + Math.round(r.vy / 5) + 6) * 3 + (r.ground ? 1 : r.ga > 0 ? 2 : 0)) * 2 + (r.btn & 1)) * 31 + (Math.floor(r.tick / 24) % 31);
    if (this.seen.has(key)) return;
    this.seen.add(key);
    const h = this.field(r.x, r.y), i = this.nodes.push({ r, up, move, g, h }) - 1;
    if (h < this.nodes[this.best]!.h && (r.ground || r.climb || r.held)) this.best = i;
    let k = this.heap.push(i) - 1;
    while (k > 0) { const p = (k - 1) >> 1; if (this.f(this.heap[p]!) <= this.f(i)) break; this.heap[k] = this.heap[p]!; k = p; }
    this.heap[k] = i;
  }
  private pop(): number {
    const top = this.heap[0]!, last = this.heap.pop()!, n = this.heap.length;
    if (n) {
      let k = 0;
      for (;;) { let c = k * 2 + 1; if (c >= n) break; if (c + 1 < n && this.f(this.heap[c + 1]!) < this.f(this.heap[c]!)) c++; if (this.f(this.heap[c]!) >= this.f(last)) break; this.heap[k] = this.heap[c]!; k = c; }
      this.heap[k] = last;
    }
    return top;
  }
  /** Search for up to `ms` milliseconds. Call again until `done`. */
  think(ms: number, clock: () => number = () => performance.now()) {
    const stop = clock() + ms;
    while (!this.done) {
      for (let burst = 0; burst < 12 && !this.done; burst++) {
        if (!this.heap.length || this.nodes.length > this.limit) { this.done = true; return; }
        const i = this.pop(), n = this.nodes[i]!;
        this.tried++;
        for (let m = 0; m < this.moves.length; m++) {
          const q = this.moves[m]!;
          if (q.my && !(n.r.climb || n.r.ground || n.r.vy < 4)) continue;
          const r = copyRunner({} as Runner, n.r); let trig = false, bad = false;
          for (let k = 0; k < CHUNK && r.st === ST.RUN; k++) { this.ev.length = 0; this.world.step(r, q.mx / 127, q.my / 127, q.btn, this.ev); for (const e of this.ev) if (e.k === 'trig' || e.k === 'coin') { trig = true; if (e.k === 'trig' && this.world.byId.get(e.part)?.type === 'snap') bad = true; } }
          if (trig) this.world.reset();
          if (bad || r.st === ST.DEAD || r.tick > this.maxTick) continue;
          if (r.st === ST.DONE) { this.nodes.push({ r, up: i, move: m, g: 0, h: 0 }); this.best = this.nodes.length - 1; this.solved = this.done = true; return; }
          this.add(r, i, m, n.g + CHUNK);
        }
      }
      if (clock() >= stop) return;
    }
  }
  /** The buttons that lead to the best place found. */
  path(): InputFrame[] {
    const out: InputFrame[] = [];
    for (let i = this.best; this.nodes[i]!.up >= 0; i = this.nodes[i]!.up) for (let k = 0; k < CHUNK; k++) out.push(this.moves[this.nodes[i]!.move]!);
    return out.reverse();
  }
}

/** Where a bot puts its part. Platforms go where the way is broken, traps go where others walk. */
export function botPlace(level: LevelDef, placed: readonly Placed[], type: PartId, rng: Rng): { gx: number; gy: number; o: number } | null {
  const d = PARTS[type], a = level.start, b = level.goal;
  const ax = a.x + a.w, ay = a.y, bx = b.x, by = b.y;
  let best: { gx: number; gy: number; o: number } | null = null, score = -1e9;
  if (isBomb(type)) {
    // Where it takes away the most trouble and the fewest places to stand on.
    for (const q of placed) for (let k = 0; k < 6; k++) {
      const f = footprint(type, 0), g = footprint(q.type, q.o), p = { type, o: 0, gx: q.gx + rng.int(g.w + f.w - 1) - f.w + 1, gy: q.gy + rng.int(g.h + f.h - 1) - f.h + 1 };
      if (!canPlace(level, placed, p)) continue;
      const v = blasted(placed, p).reduce((n, b) => n + (PARTS[b.type].group === 'platform' ? -1.5 : b.type === 'coin' || b.type === 'terminal' ? -1 : 2), 0) + rng.next();
      if (v > score) { score = v; best = p; }
    }
    return best ?? { gx: Math.floor(level.w / 2), gy: Math.floor(level.h / 2), o: 0 };
  }
  for (let i = 0; i < 160; i++) {
    const k = rng.next(), o = d.orients.length === 1 ? 0 : d.group === 'platform' && type !== 'spring' && type !== 'conveyor' && type !== 'stairs' ? (rng.next() < 0.85 ? 0 : 1) : type === 'spring' ? 0 : rng.int(d.orients.length);
    const p = { type, gx: Math.round(ax + (bx - ax) * k + (rng.next() - 0.5) * 7), gy: Math.round(ay + (by - ay) * k + (rng.next() - 0.6) * 7), o };
    if (!canPlace(level, placed, p)) continue;
    const f = footprint(type, o), cx = p.gx + f.w / 2;
    let near = 99, under = 99;
    for (const s of [...level.solids.map((s) => ({ x: s.x, y: s.y, w: s.w, h: s.h })), ...placed.filter((q) => PARTS[q.type].group === 'platform').map((q) => ({ x: q.gx, y: q.gy, ...footprint(q.type, q.o) }))]) {
      const gapX = Math.max(0, s.x - (p.gx + f.w), p.gx - (s.x + s.w)), top = p.gy + (d.group === 'platform' ? f.h : 0) - (s.y + s.h);
      near = Math.min(near, gapX + Math.abs(top));
      if (cx > s.x && cx < s.x + s.w && top >= 0) under = Math.min(under, top);
    }
    const v = d.group === 'platform' ? -Math.abs(near - 4) - (under < 4 ? 5 : 0) + rng.next() * 2 : -Math.abs(under - (type === 'pendulum' ? 4 : type === 'crane' ? 5 : type === 'press' || type === 'flail' ? 3 : type === 'bumper' ? 1 : 0)) + rng.next() * 3;
    if (v > score) { score = v; best = p; }
  }
  return best;
}
