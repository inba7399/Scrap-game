/** A server and several browsers in one process, on a clock of their own, with a bad network between them. */
import { Session, type Handlers } from '../client/src/kart/net/session.ts';
import type { Link, LinkEvents } from '../client/src/kart/net/link.ts';
import type { Shot } from '../client/src/kart/view/api.ts';
import { Bot } from '../shared/kart/bot.ts';
import type { KartClientMsg, KartServerMsg, RoomSettings } from '../shared/kart/protocol.ts';
import { KartRoom } from '../shared/kart/room.ts';
import { type Drive, type KartEvent, NO_DRIVE } from '../shared/kart/types.ts';
import { Rng } from '../shared/rng.ts';

/** delay: one way in ms. jitter: up to so much more. loss: share of messages that have to be sent again, which holds up everything behind them. */
export interface Net { delay: number; jitter: number; loss: number }
/** Messages arrive in order, like on a WebSocket. */
class Pipe {
  private q: { at: number; f: () => void }[] = []; private last = 0; constructor(readonly net: Net, readonly rng: Rng) {}
  put(now: number, f: () => void) { const n = this.net, late = this.rng.next() < n.loss ? Math.max(60, n.delay * 3) : 0; this.last = Math.max(this.last, now + n.delay + this.rng.next() * n.jitter + late); this.q.push({ at: this.last, f }); }
  run(now: number) { while (this.q.length && this.q[0]!.at <= now) this.q.shift()!.f(); }
  cut() { this.q = []; }
}
export class Client {
  readonly up: Pipe; readonly down: Pipe; readonly ses: Session; on!: LinkEvents; conn = 0; next = 0; shot: Shot | null = null; events: { e: KartEvent; mine: boolean; at: number }[] = []; errors: string[] = []; frames = 0; bot: Bot; token: string; asleep = false;
  /** The same course of our kart as it was drawn: how much a picture differs from an even movement. */ jerk = 0; jerks: number[] = []; private old: { x: number; z: number; vx: number; vz: number }[] = [];
  constructor(readonly wire: Wire, readonly name: string, net: Net, readonly fps: number, readonly offset: number, public drive: ((c: Client) => Drive) | null = null, more: Handlers = {}, light = false) {
    const r = wire.rng; this.up = new Pipe(net, r); this.down = new Pipe(net, r); this.token = 'tok-' + name; this.bot = new Bot(0.8, 5 + wire.clients.length);
    const link: Link = { local: false, start: (on) => { this.on = on; }, send: (m) => this.say(m), bin: (b) => { const id = this.conn, c = b.slice(); this.up.put(wire.now, () => { if (id === this.conn) wire.room.binary(id, c, wire.now); }); }, close: () => { this.say({ t: 'leave' }); } };
    this.ses = new Session(link, { ...more, event: (e, mine) => { this.events.push({ e, mine, at: wire.now }); more.event?.(e, mine); }, error: (c) => this.errors.push(c) }, { clock: () => this.time, light, cost: wire.cost });
    this.connect();
  }
  /** Every device has its own idea of the time. */ get time() { return this.wire.now + this.offset; }
  say(m: KartClientMsg) { const id = this.conn, d = JSON.stringify(m); this.up.put(this.wire.now, () => { if (id === this.conn) this.wire.room.message(id, JSON.parse(d) as KartClientMsg, this.wire.now); }); }
  connect() { const id = (this.conn = this.wire.nextConn++), n = Number(this.name.replace(/\D/g, '')) || 0; this.up.put(this.wire.now, () => { if (!this.wire.room.join(id, this.token, this.name, n % 6, n % 6, this.wire.now)) this.errors.push('full'); }); this.up.put(this.wire.now, () => {}); this.on.status('open'); }
  drop() { this.up.cut(); this.down.cut(); this.wire.room.drop(this.conn, this.wire.now); this.conn = -1; }
  get(d: string | Uint8Array) { this.down.put(this.wire.now, () => { if (typeof d === 'string') this.on.msg(JSON.parse(d) as KartServerMsg); else this.on.bin(d); }); }
  frame() {
    this.frames++; const s = this.ses; this.shot = s.update(this.time, () => { if (this.drive) return this.drive(this); const w = s.world!, k = s.kart; return k ? this.bot.think(w, k, w.karts.indexOf(k)) : NO_DRIVE; });
    if (s.s?.phase === 'load' && this.loaded !== s.s.race) { this.loaded = s.s.race; s.loaded(); } if (this.shot?.mode === 'race' && this.shot.tick > 300) this.measure(this.shot); else this.old = [];
  }
  private loaded = 0;
  private measure(q: Shot) {
    q.karts.forEach((k, n) => { const o = this.old[n], v = { x: k.x, z: k.z, vx: k.vx, vz: k.vz }; if (o && k.id === q.me) { const want = Math.hypot(o.vx + k.vx, o.vz + k.vz) / 2 * q.dt, got = Math.hypot(k.x - o.x, k.z - o.z), j = Math.abs(got - want); this.jerks.push(j); if (j > this.jerk) this.jerk = j; } this.old[n] = v; });
  }
}
export class Wire {
  now = 5000; readonly rng: Rng; readonly room: KartRoom; readonly clients: Client[] = []; nextConn = 1; sent = 0; private nextServer = 0;
  /** ms a device needs for one tick: 0.05 is a PC, 0.3 a slow phone. */ cost = 0.05;
  constructor(seed = 1) { this.rng = new Rng(seed); this.room = new KartRoom('TEST', (c, d) => { this.sent += d.length; this.clients.find((q) => q.conn === c)?.get(typeof d === 'string' ? d : d.slice()); }, seed); }
  add(name: string, net: Net, fps = 60, offset = this.rng.next() * 1e6, drive: ((c: Client) => Drive) | null = null, more: Handlers = {}, light = false) { const c = new Client(this, name, net, fps, offset, drive, more, light); this.clients.push(c); return c; }
  /** Runs for so many ms, or until the test says stop. */
  go(ms: number, stop?: () => boolean): boolean {
    const end = this.now + ms;
    while (this.now < end) {
      this.now += 1; for (const c of this.clients) { c.up.run(this.now); c.down.run(this.now); }
      // The timer of a server is not exact.
      if (this.now >= this.nextServer) { this.room.tick(this.now); this.nextServer = this.now + 14 + this.rng.next() * 6; }
      for (const c of this.clients) if (!c.asleep && this.now >= c.next) { c.next = this.now + 1000 / c.fps * (0.9 + this.rng.next() * 0.2); c.frame(); }
      if (stop?.()) return true;
    }
    return false;
  }
  get host() { return this.clients.find((c) => c.ses.me === this.room.s.host)!; }
  /** From the lobby into the race. */
  start(set: Partial<RoomSettings>): boolean { this.go(700); this.host.say({ t: 'set', s: set }); this.clients.forEach((c) => c.say({ t: 'ready', on: true })); this.go(900); this.host.say({ t: 'start' }); return this.phase('race', 40_000); }
  phase(p: string, ms: number) { return this.go(ms, () => this.room.s.phase === p); }
}
