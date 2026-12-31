/** The line to a Patchwork Prix room. Online it is a WebSocket; alone, the same KartRoom runs inside the browser. */
import { KART_PROTOCOL, type KartClientMsg, type KartServerMsg } from '../../../../shared/kart/protocol.ts';
import { KartRoom } from '../../../../shared/kart/room.ts';
import { wsBase } from './find.ts';

export interface LinkEvents { msg(m: KartServerMsg): void; bin(b: Uint8Array): void; status(s: 'open' | 'lost' | 'closed'): void }
export interface Link {
  readonly local: boolean; /** Called once, by the Session. */ start(on: LinkEvents): void;
  send(m: KartClientMsg): void; bin(b: Uint8Array<ArrayBuffer>): void; close(): void;
  /** Only when local: the room itself, its clock, and a push to its clock. */ readonly room?: KartRoom; now?(): number; pump?(now: number): void; pause?(on: boolean): void;
}
export interface Who { name: string; racer: number; kart: number }

function token(): string {
  try { let t = sessionStorage.getItem('pp-token'); if (!t) { t = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join(''); sessionStorage.setItem('pp-token', t); } return t; } catch { return 'x' + Math.random().toString(36).slice(2) + Date.now(); }
}

export class OnlineLink implements Link {
  readonly local = false; private ws: WebSocket | null = null; private on!: LinkEvents; private dead = false; private code = ''; private lostAt = 0; private tries = 0; private timer = 0; private readonly me = token();
  constructor(private readonly first: { t: 'create' | 'join'; code?: string } & Who, private readonly url = wsBase() + '/kart') {}
  start(on: LinkEvents) { this.on = on; this.open(); }
  private open() {
    const ws = (this.ws = new WebSocket(this.url)); ws.binaryType = 'arraybuffer';
    ws.onopen = () => { const { name, racer, kart } = this.first; ws.send(JSON.stringify(this.code ? { t: 'join', code: this.code, v: KART_PROTOCOL, token: this.me, name, racer, kart } : { ...this.first, v: KART_PROTOCOL, token: this.me })); };
    ws.onmessage = (e) => {
      if (this.dead || ws !== this.ws) return; if (typeof e.data !== 'string') { this.on.bin(new Uint8Array(e.data as ArrayBuffer)); return; }
      const m = JSON.parse(e.data) as KartServerMsg; if (m.t === 'error') { this.dead = true; ws.close(); }
      if (m.t === 'welcome') { this.code = m.code; if (this.lostAt || !this.tries) this.on.status('open'); this.tries = 1; this.lostAt = 0; } this.on.msg(m);
    };
    ws.onclose = () => {
      if (this.dead || ws !== this.ws) return; const now = Date.now(); this.lostAt ||= now; this.tries++;
      // The server keeps the seat for a minute: a phone drops the line whenever its screen goes dark.
      if (this.code ? now - this.lostAt < 62_000 : this.tries < 4) { this.on.status('lost'); this.timer = setTimeout(() => this.open(), Math.min(2500, 250 * this.tries)) as unknown as number; } else { this.dead = true; this.on.status('closed'); }
    };
  }
  send(m: KartClientMsg) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); }
  /** Old inputs are worth nothing: when the line is stuck they are left out. */
  bin(b: Uint8Array<ArrayBuffer>) { const w = this.ws; if (w?.readyState === 1 && w.bufferedAmount < 4000) w.send(b); }
  close() { this.send({ t: 'leave' }); this.dead = true; clearTimeout(this.timer); this.ws?.close(); }
}

export class LocalLink implements Link {
  readonly local = true; readonly room: KartRoom; private on!: LinkEvents; private queue: (() => void)[] = []; private t = 1000; private last = performance.now(); private still = false; private timer = 0;
  constructor(private readonly who: Who, seed?: number) {
    this.room = new KartRoom('SOLO', (_c, d) => { if (typeof d === 'string') { const m = JSON.parse(d) as KartServerMsg; this.queue.push(() => this.on.msg(m)); } else this.queue.push(() => this.on.bin(d)); }, seed);
  }
  start(on: LinkEvents) {
    this.on = on; this.queue.push(() => on.status('open')); this.room.join(1, 'local', this.who.name, this.who.racer, this.who.kart, this.t);
    // The session pushes the clock with every picture; this is for screens that draw nothing.
    this.timer = setInterval(() => { const now = performance.now(); if (now - this.last > 90) this.pump(now); }, 50) as unknown as number;
  }
  now() { return this.t; }
  pause(on: boolean) { this.still = on; }
  /** A long gap (page in the background) counts as a pause. */
  pump(now: number) { const d = Math.max(0, now - this.last); this.last = now; if (!this.still) { this.t += d > 400 ? 17 : Math.min(d, 100); this.room.tick(this.t); } while (this.queue.length) this.queue.shift()!(); }
  send(m: KartClientMsg) { this.room.message(1, JSON.parse(JSON.stringify(m)) as KartClientMsg, this.t); }
  bin(b: Uint8Array<ArrayBuffer>) { this.room.binary(1, b, this.t); }
  close() { clearInterval(this.timer); }
}
