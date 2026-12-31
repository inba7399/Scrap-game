/** The line to a room. Online it is a WebSocket; offline the same Room runs inside the browser. */
import { PROTOCOL } from '../../../shared/const.ts';
import type { ClientMsg, ServerMsg } from '../../../shared/protocol.ts';
import { Room } from '../../../shared/room.ts';

export interface LinkEvents { msg(m: ServerMsg): void; bin(b: Uint8Array): void; status(s: 'open' | 'lost' | 'closed'): void }
export interface Link { send(m: ClientMsg): void; bin(b: Uint8Array<ArrayBuffer>): void; close(): void; readonly local: boolean }

export function token(): string {
  let t = sessionStorage.getItem('ss-token');
  if (!t) { t = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join(''); sessionStorage.setItem('ss-token', t); }
  return t;
}
export const serverUrl = () => (import.meta.env.VITE_SERVER_URL as string | undefined) ?? `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`;

export class OnlineLink implements Link {
  readonly local = false;
  private ws: WebSocket | null = null; private dead = false; private code = ''; private tries = 0; private timer = 0;
  constructor(private first: { t: 'create' | 'join'; code?: string; name: string; ch: number }, private on: LinkEvents) { this.open(); }
  private open() {
    const ws = (this.ws = new WebSocket(serverUrl()));
    ws.binaryType = 'arraybuffer';
    ws.onopen = () => {
      const { name, ch } = this.first;
      ws.send(JSON.stringify(this.code ? { t: 'join', code: this.code, v: PROTOCOL, token: token(), name, ch } : { ...this.first, v: PROTOCOL, token: token() }));
    };
    ws.onmessage = (e) => {
      if (typeof e.data !== 'string') { this.on.bin(new Uint8Array(e.data as ArrayBuffer)); return; }
      const m = JSON.parse(e.data) as ServerMsg;
      if (m.t === 'welcome') { this.code = m.code; this.tries = 0; this.on.status('open'); }
      if (m.t === 'error') { this.dead = true; ws.close(); }
      this.on.msg(m);
    };
    ws.onclose = () => {
      if (this.dead) return;
      // Keep trying for about a minute: phones drop the line when the screen turns off.
      if (this.code ? this.tries++ < 30 : this.tries++ < 2) { this.on.status('lost'); this.timer = window.setTimeout(() => this.open(), Math.min(2500, 300 * this.tries)); } else { this.dead = true; this.on.status('closed'); }
    };
  }
  send(m: ClientMsg) { if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(m)); }
  bin(b: Uint8Array<ArrayBuffer>) { if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(b); }
  close() { this.send({ t: 'leave' }); this.dead = true; clearTimeout(this.timer); this.ws?.close(); }
}

export class LocalLink implements Link {
  readonly local = true;
  private room: Room; private timer = 0; private queue: (() => void)[] = [];
  constructor(first: { name: string; ch: number }, on: LinkEvents) {
    this.room = new Room('SOLO', (_c, d) => { if (typeof d === 'string') { const m = JSON.parse(d) as ServerMsg; this.queue.push(() => on.msg(m)); } else this.queue.push(() => on.bin(d)); });
    this.room.botBudget = 4;
    this.room.join(1, 'local', first.name, first.ch, performance.now());
    this.timer = window.setInterval(() => this.pump(), 1000 / 60);
    this.queue.push(() => on.status('open'));
  }
  private pump() { this.room.tick(performance.now()); const q = this.queue; this.queue = []; q.forEach((f) => f()); }
  send(m: ClientMsg) { this.room.message(1, JSON.parse(JSON.stringify(m)) as ClientMsg, performance.now()); }
  bin(b: Uint8Array<ArrayBuffer>) { this.room.binary(1, b); }
  close() { clearInterval(this.timer); }
}
