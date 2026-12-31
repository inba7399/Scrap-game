/** The line to a table of Indian Business. Online it is a WebSocket; on one device the same TableRoom runs inside the browser. */
import { BUSINESS_PROTOCOL, type BusinessClientMsg, type BusinessServerMsg } from '../../../../shared/business/protocol.ts';
import { type Kept, TableRoom } from '../../../../shared/business/room.ts';
import { wsBase } from '../../kart/net/find.ts';

export interface LinkEvents { msg(m: BusinessServerMsg): void; status(s: 'open' | 'lost' | 'closed'): void }
export interface Link {
  readonly local: boolean; start(on: LinkEvents): void; /** seat: who says it, when several people share this device. */ send(m: BusinessClientMsg, seat?: number): void;
  /** quiet: without telling the room, so that the chair is kept for a while. */ close(quiet?: boolean): void; /** The page is seen again. */ wake?(): void;
  /** Only on this device. */ readonly room?: TableRoom; now?(): number; pump?(now: number): void;
}
export interface Who { name: string; piece: number }

const fresh = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
type Box = 'sessionStorage' | 'localStorage';
const get = (s: Box, k: string) => { try { return globalThis[s].getItem(k); } catch { return null; } }, put = (s: Box, k: string, v: string) => { try { globalThis[s].setItem(k, v); } catch { /* private mode */ } };
/** Every window is a person of its own, also after it was loaded again. A window that was closed (or that the phone threw away) and is opened
 *  again with the same link is the same person too: it asks the other windows whether somebody still sits on that chair. */
let own = '', chairs: BroadcastChannel | null = null;
export async function token(code = ''): Promise<string> {
  if (own) return own; own = get('sessionStorage', 'ib-token') ?? '';
  try { chairs = new BroadcastChannel('ib-chairs'); } catch { /* old browser */ }
  if (!own && code && chairs) {
    const [at, was] = (get('localStorage', 'ib-chair') ?? '').split(' ');
    if (at === code && was) { const taken = await new Promise<boolean>((ok) => { chairs!.onmessage = (e) => { if (e.data === 'here ' + was) ok(true); }; chairs!.postMessage('who ' + was); setTimeout(ok, 250, false); }); if (!taken) own = was; }
  }
  own ||= fresh(); put('sessionStorage', 'ib-token', own); if (chairs) chairs.onmessage = (e) => { if (e.data === 'who ' + own) chairs!.postMessage('here ' + own); }; return own;
}

export class OnlineLink implements Link {
  readonly local = false; private ws: WebSocket | null = null; private on!: LinkEvents; private dead = false; private code = ''; private lostAt = 0; private tries = 0; private timer = 0; private me = ''; private heard = 0;
  constructor(private readonly first: { t: 'create' | 'join'; code?: string } & Who, private readonly url = wsBase() + '/business', private readonly key?: string) {}
  start(on: LinkEvents) { this.on = on; void (this.key ? Promise.resolve(this.key) : token(this.first.code)).then((t) => { this.me = t; if (!this.dead) this.open(); }); }
  private open() {
    const ws = (this.ws = new WebSocket(this.url));
    ws.onopen = () => { const { name, piece } = this.first; ws.send(JSON.stringify({ ...(this.code ? { t: 'join', code: this.code, name, piece } : this.first), v: BUSINESS_PROTOCOL, token: this.me })); };
    ws.onmessage = (e) => {
      if (this.dead || ws !== this.ws || typeof e.data !== 'string') return; this.heard = Date.now(); const m = JSON.parse(e.data) as BusinessServerMsg; if (m.t === 'error') { this.dead = true; ws.close(); }
      if (m.t === 'welcome') { this.code = m.code; if (!this.key) put('localStorage', 'ib-chair', `${m.code} ${this.me}`); if (this.lostAt || !this.tries) this.on.status('open'); this.tries = 1; this.lostAt = 0; } this.on.msg(m);
    };
    ws.onclose = () => {
      if (this.dead || ws !== this.ws) return; const now = Date.now(); this.lostAt ||= now; this.tries++;
      // A phone drops the line whenever its screen goes dark. The chair can be taken again as long as the room is there, so it tries for a long time.
      if (this.code ? now - this.lostAt < 150_000 : this.tries < 4) { this.on.status('lost'); this.timer = setTimeout(() => this.open(), Math.min(2500, 250 * this.tries)) as unknown as number; } else { this.dead = true; this.on.status('closed'); }
    };
  }
  /** After a dark screen: do not wait for the next try, and find out soon whether a line that looks open still is. */
  wake() { if (this.dead || !this.code) return; const s = this.ws?.readyState; if (s !== 0 && s !== 1) this.again(); else { this.heard = Date.now() - 6500; this.send({ t: 'ping', c: performance.now() }); } }
  private again() { const old = this.ws; clearTimeout(this.timer); this.lostAt = Date.now(); this.on.status('lost'); this.open(); old?.close(); }
  send(m: BusinessClientMsg) {
    if (this.ws?.readyState !== 1) return; this.ws.send(JSON.stringify(m));
    // Every ping is answered. Nothing for this long: the line is dead, only nobody has told us (a phone that changed from Wi-Fi to mobile).
    if (m.t === 'ping' && this.code && Date.now() - this.heard > 9500) this.again();
  }
  close(quiet = false) { if (!quiet) this.send({ t: 'leave' }); this.dead = true; clearTimeout(this.timer); this.ws?.close(); }
}

/** The game that is going on here is kept, so that closing the page does not lose it. */
const KEY = 'ib-game';
export function kept(): Kept | null {
  try { const q = JSON.parse(get('localStorage', KEY) ?? 'null') as Kept | null; return q && q.v === BUSINESS_PROTOCOL && q.s?.phase === 'play' && q.game?.players?.length > 1 && q.people?.length ? q : null; } catch { return null; }
}
export const forget = () => { try { localStorage.removeItem(KEY); } catch { /* private mode */ } };

/** One to four people at one device: each has a line of their own to the room, so that the room needs no special rules for them. */
export class LocalLink implements Link {
  readonly local = true; readonly room: TableRoom; private on!: LinkEvents; private readonly queue: (() => void)[] = []; private t = 1000; private last = performance.now(); private timer = 0; private written = -1;
  constructor(private readonly people: Who[], watch?: { busy(): boolean; speed(): number }, private readonly old: Kept | null = null, random?: () => number) {
    this.room = new TableRoom('HOME', (c, d) => {
      const m = JSON.parse(d) as BusinessServerMsg; // everybody is told the same: once is enough. What only one of them is told counts too.
      if (c === 1 || m.t === 'no') this.queue.push(() => this.on.msg(m));
    }, { watch, kept: old, random });
  }
  start(on: LinkEvents) {
    this.on = on; this.queue.push(() => on.status('open')); const chairs = this.old ? this.old.people.filter(([t]) => t.startsWith('home-')).sort((a, b) => a[1] - b[1]).map(([t]) => t) : this.people.map((_, i) => 'home-' + i);
    chairs.forEach((t, i) => { const p = this.people[i] ?? this.people[0]!; this.room.join(i + 1, t, p.name, p.piece, this.t); if (i) this.room.message(i + 1, { t: 'ready', on: true }, this.t); });
    if (!this.old) this.room.message(1, { t: 'set', s: { clock: 0 } }, this.t); // who sits together does not need a clock
    this.timer = setInterval(() => this.pump(performance.now()), 50) as unknown as number;
  }
  now() { return this.t; }
  /** A long gap, or a page nobody sees, counts as a pause. */
  pump(now: number) {
    const d = Math.max(0, now - this.last); this.last = now; if (!globalThis.document?.hidden) { this.t += d > 400 ? 17 : d; this.room.tick(this.t); } while (this.queue.length) this.queue.shift()!();
    if (this.written !== this.room.n) this.write();
  }
  /** After everything that happened, and once more when the page is closed. */
  write() { const r = this.room, q = r.save(Date.now()); this.written = r.n; if (q) put('localStorage', KEY, JSON.stringify(q)); else if (r.s.phase === 'over') forget(); }
  send(m: BusinessClientMsg, seat = 0) { const c = [...this.room.conns.values()].find((q) => q.seat === seat)?.id ?? 1; this.room.message(c, JSON.parse(JSON.stringify(m)) as BusinessClientMsg, this.t); }
  close() { clearInterval(this.timer); this.write(); }
}
