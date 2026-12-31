/** Client side of a match: keeps the clock, runs our own racers ahead of the server and corrects them,
 *  and smooths everybody else. */
import { MS_PER_TICK } from '../../../shared/const.ts';
import { levelById } from '../../../shared/levels.ts';
import { FLAG, packInput, readSnap, type ClientMsg, type Ghost, type InputFrame, type RoomState, type ServerMsg } from '../../../shared/protocol.ts';
import { ST, World, copyRunner, type Runner, type SimEvent } from '../../../shared/sim.ts';
import type { Link } from './link.ts';

/** What the renderer needs to draw one racer. */
export interface RacerView { id: number; ch: number; mine: boolean; st: number; x: number; y: number; vx: number; vy: number; face: number; ground: boolean; climb: boolean; held: boolean; snag: boolean; safe: boolean; plate: boolean; coin: boolean; wall: number; gt: number }
interface Own { r: Runner; prev: { x: number; y: number }; log: Map<number, { f: InputFrame; after: Runner }>; out: InputFrame[]; from: number; ex: number; ey: number }

export class Session {
  s: RoomState | null = null; mine: number[] = []; world: World | null = null; worldKey = '';
  own = new Map<number, Own>();
  private ghosts = new Map<number, Ghost[]>(); private offset = 0; private best = Infinity; private synced = false; private delay = 8; private pingAt = 0; private views = new Map<number, RacerView>();
  rtt = 0; corrections = 0;
  /** Things that happened, for sounds and effects. Own events come at once, others from the server. */
  onEvent: (e: SimEvent, own: boolean) => void = () => {};
  onState: (s: RoomState, old: RoomState | null) => void = () => {};
  constructor(public link: Link) {}

  now() { return performance.now() + this.offset; }
  /** The current moment of the race in ticks, with a fraction. Negative before the start. */
  tick() { return this.s ? (this.now() - this.s.runAt) / MS_PER_TICK : 0; }
  send(m: ClientMsg) { this.link.send(m); }

  message(m: ServerMsg) {
    switch (m.t) {
      case 'welcome': case 'mine': this.mine = m.mine; break;
      case 'pong': {
        const rtt = performance.now() - m.c, off = m.s + rtt / 2 - performance.now();
        this.rtt = this.rtt ? this.rtt * 0.8 + rtt * 0.2 : rtt;
        // Trust the quickest answers most: they carry the least waiting in them.
        if (!this.synced || rtt < this.best) { this.best = rtt; this.offset = this.synced && Math.abs(off - this.offset) < 80 ? this.offset + (off - this.offset) * 0.5 : off; this.synced = true; } else this.best += 0.8;
        break;
      }
      case 'state': {
        const old = this.s;
        if (!this.synced) this.offset = m.now - performance.now();
        this.s = m.s; this.follow(old); this.onState(m.s, old);
        break;
      }
      case 'ev': for (const e of m.e) {
        const w = this.world, mine = 'pid' in e && this.mine.includes(e.pid);
        if (e.k === 'trig') w?.trigger(e.part, e.tick);
        if (e.k === 'coin') w?.coins.set(e.part, e.pid);
        if (e.k === 'die' && !mine && w) for (const [c, who] of w.coins) if (who === e.pid) w.coins.delete(c);
        if (!mine || (e.k === 'die' && (e.cause === 'quit' || e.cause === 'time'))) this.onEvent(e, mine);
      }
    }
  }
  private follow(old: RoomState | null) {
    const s = this.s!, racing = s.phase === 'ready' || s.phase === 'run', key = `${s.code}:${s.round}:${s.runAt}`;
    if (racing && key !== this.worldKey) {
      this.worldKey = key; this.world = new World(levelById(s.level), s.placed, s.settings.gadgets); this.own.clear(); this.ghosts.clear(); this.views.clear();
      s.seats.forEach((q, i) => { if (q.waiting) return; const r = this.world!.spawn(q.id, q.ch, i, s.seats.length); if (this.mine.includes(q.id)) this.own.set(q.id, { r, prev: { x: r.x, y: r.y }, log: new Map(), out: [], from: 0, ex: 0, ey: 0 }); this.ghosts.set(q.id, [{ id: q.id, st: 0, tick: 0, x: r.x, y: r.y, vx: 0, vy: 0, flags: FLAG.GROUND | (r.face > 0 ? FLAG.RIGHT : 0) | (r.shield ? FLAG.PLATE : 0), wall: 0, gt: 0 }]); });
    }
    if (!racing && s.phase !== 'score' && old?.phase !== s.phase) { this.world = null; this.worldKey = ''; this.own.clear(); this.ghosts.clear(); }
  }

  snap(b: Uint8Array) {
    if (!this.world) return;
    const n = readSnap(b);
    for (const g of n.all) { const q = this.ghosts.get(g.id); if (!q) continue; if (g.tick > q.at(-1)!.tick || g.st !== q.at(-1)!.st) q.push(g); if (q.length > 40) q.splice(0, q.length - 40); }
    const late = this.tick() - Math.min(...n.all.filter((g) => !this.mine.includes(g.id)).map((g) => g.tick), n.tick);
    this.delay += (Math.min(40, Math.max(4, late + 3)) - this.delay) * (late + 3 > this.delay ? 0.3 : 0.02);
    for (const r of n.own) {
      const o = this.own.get(r.id);
      if (!o) continue;
      const h = o.log.get(r.tick), near = h && Math.abs(h.after.x - r.x) < 1e-3 && Math.abs(h.after.y - r.y) < 1e-3 && h.after.st === r.st && h.after.shield === r.shield && h.after.back === r.back;
      for (const t of o.log.keys()) if (t < r.tick) o.log.delete(t);
      if (near || (r.tick === 0 && o.r.tick === 0)) continue;
      // We guessed wrong. Go back to what the server says and replay our own buttons from there.
      if (!h && r.tick < o.r.tick) continue;
      this.corrections++;
      const bx = o.r.x, by = o.r.y, end = o.r.tick, was = o.r.st, mute: SimEvent[] = [];
      copyRunner(o.r, r);
      for (let t = r.tick; t < end; t++) { const l = o.log.get(t + 1); if (!l) break; this.world.step(o.r, l.f.mx / 127, l.f.my / 127, l.f.btn, mute); copyRunner(l.after, o.r); }
      if (Math.hypot(bx - o.r.x, by - o.r.y) < 3) { o.ex += bx - o.r.x; o.ey += by - o.r.y; }
      if (o.r.st === ST.DEAD && was === ST.RUN) { const d = mute.find((e) => e.k === 'die'); this.onEvent(d ?? { k: 'die', pid: r.id, tick: r.tick, cause: 'fall', part: 0, by: -1, x: o.r.x, y: o.r.y }, true); }
      o.prev.x = o.r.x; o.prev.y = o.r.y;
    }
  }

  /** Once per frame. `read` gives the buttons of one of our racers. */
  update(read: (pid: number) => InputFrame, dt: number) {
    const now = performance.now();
    if (now > this.pingAt) { this.pingAt = now + (this.synced && this.s?.phase !== 'ready' ? 2000 : 350); this.send({ t: 'ping', c: now }); }
    if (!this.world || this.s?.phase !== 'run') return;
    const target = Math.min(Math.floor(this.tick()), this.s.endTick), ev: SimEvent[] = [];
    for (const [pid, o] of this.own) {
      const f = read(pid);
      if (target - o.r.tick > 110) { o.r.tick = target - 100; o.out = []; o.from = o.r.tick; } // we were away for a while
      while (o.r.tick < target) {
        if (!o.out.length) o.from = o.r.tick;
        o.prev.x = o.r.x; o.prev.y = o.r.y; ev.length = 0;
        this.world.step(o.r, f.mx / 127, f.my / 127, f.btn, ev);
        if (Math.hypot(o.r.x - o.prev.x, o.r.y - o.prev.y) > 1.5) { o.prev.x = o.r.x; o.prev.y = o.r.y; }
        o.log.set(o.r.tick, { f: { ...f }, after: copyRunner({} as Runner, o.r) }); o.out.push({ ...f });
        for (const e of ev) this.onEvent(e, true);
        if (o.out.length >= 60) this.flush(pid, o);
      }
      if (o.out.length >= 2) this.flush(pid, o);
      const k = Math.exp(-dt * 14); o.ex *= k; o.ey *= k;
    }
  }
  private flush(pid: number, o: Own) { this.link.bin(packInput(pid, o.from, o.out)); o.out = []; }

  /** Where everybody is right now, for drawing. */
  racers(): RacerView[] {
    if (!this.world || !this.s) return [];
    const t = this.tick(), out: RacerView[] = [];
    for (const q of this.s.seats) {
      const o = this.own.get(q.id), list = this.ghosts.get(q.id);
      if (!o && !list) continue;
      let v = this.views.get(q.id); if (!v) this.views.set(q.id, (v = { id: q.id, ch: q.ch, mine: !!o } as RacerView));
      if (o) {
        const a = this.s.phase === 'run' && o.r.st === ST.RUN ? Math.min(1, Math.max(0, t - o.r.tick)) : 1, r = o.r;
        Object.assign(v, { st: r.st, x: o.prev.x + (r.x - o.prev.x) * a + o.ex, y: o.prev.y + (r.y - o.prev.y) * a + o.ey, vx: r.vx + r.wx + (r.ground ? r.sv : 0), vy: r.vy, face: r.face, ground: !!r.ground, climb: !!r.climb, held: !!r.held, snag: r.snag > 0, safe: r.inv > r.tick, plate: !!r.shield, coin: [...this.world.coins.values()].includes(r.id), wall: r.wall, gt: r.gt });
      } else {
        const at = t - this.delay; let i = list!.length - 1;
        while (i > 0 && list![i]!.tick > at) i--;
        const a = list![i]!, b = list![i + 1] ?? a, k = b.tick > a.tick ? Math.min(1, Math.max(0, (at - a.tick) / (b.tick - a.tick))) : 0, jump = Math.hypot(b.x - a.x, b.y - a.y) > 4;
        const run = b === a && a.st === ST.RUN ? Math.min(6, Math.max(0, at - a.tick)) / 60 : 0, f = k > 0.5 ? b : a;
        Object.assign(v, { st: f.st, x: jump ? f.x : a.x + (b.x - a.x) * k + a.vx * run, y: jump ? f.y : a.y + (b.y - a.y) * k + (a.flags & FLAG.GROUND ? 0 : a.vy * run), vx: a.vx + (b.vx - a.vx) * k, vy: a.vy + (b.vy - a.vy) * k, face: f.flags & FLAG.RIGHT ? 1 : -1, ground: !!(f.flags & FLAG.GROUND), climb: !!(f.flags & FLAG.CLIMB), held: !!(f.flags & FLAG.HELD), snag: !!(f.flags & FLAG.SNAG), safe: !!(f.flags & FLAG.SAFE), plate: !!(f.flags & FLAG.PLATE), coin: !!(f.flags & FLAG.COIN), wall: f.wall, gt: f.gt });
      }
      out.push(v);
    }
    return out;
  }
}
