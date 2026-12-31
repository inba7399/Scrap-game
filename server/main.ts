/** The server of all games: hosts the rooms and, after a build, the files too. One process, one port.
 *  Scrapyard Stampede talks on /ws, Patchwork Prix on /ws/kart, Indian Business on /ws/business; a room code belongs to one of them, GET /find/<CODE> says to which. */
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { gzipSync } from 'node:zlib';
import { WebSocketServer, type WebSocket } from 'ws';
import { PROTOCOL } from '../shared/const.ts';
import type { ClientMsg, ServerMsg } from '../shared/protocol.ts';
import { Room } from '../shared/room.ts';
import { KART_PROTOCOL, type KartClientMsg, type KartServerMsg } from '../shared/kart/protocol.ts';
import { KartRoom } from '../shared/kart/room.ts';
import { TRACKS, trackOf } from '../shared/kart/tracks/index.ts';
import { BUSINESS_PROTOCOL, type BusinessClientMsg, type BusinessServerMsg } from '../shared/business/protocol.ts';
import { TableRoom } from '../shared/business/room.ts';

const PORT = Number(process.env.PORT ?? 8787), ROOT = resolve(process.env.STATIC_DIR ?? 'dist/web');
const MAX_ROOMS = Number(process.env.MAX_ROOMS ?? 200);
const TYPES: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.glb': 'model/gltf-binary', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };

/** Files stay in memory, packed once. */
const files = new Map<string, { at: number; raw: Buffer; gz: Buffer | null }>();
function load(file: string) {
  const at = statSync(file).mtimeMs, old = files.get(file); if (old?.at === at) return old;
  const raw = readFileSync(file), pack = /\.(html|js|css|glb|svg|json|webmanifest)$/.test(file) ? gzipSync(raw) : null, f = { at, raw, gz: pack && pack.length < raw.length * 0.95 ? pack : null }; files.set(file, f); return f;
}

const http = createServer((req, res) => {
  let path = '/'; try { path = decodeURIComponent((req.url ?? '/').split('?')[0]!); } catch { res.writeHead(400).end('Bad address'); return; }
  if (path.includes('\0')) { res.writeHead(400).end('Bad address'); return; }
  if (path === '/health') { res.end(JSON.stringify({ ok: true, rooms: rooms.size, kart: karts.size, business: tables.size })); return; }
  if (path.startsWith('/find/')) {
    const code = path.slice(6).toUpperCase(), game = karts.has(code) ? 'kart' : rooms.has(code) ? 'stampede' : tables.has(code) ? 'business' : null;
    res.writeHead(game ? 200 : 404, { 'content-type': TYPES['.json'], 'cache-control': 'no-store', 'access-control-allow-origin': '*' }).end(JSON.stringify(game ? { game } : { error: 'no such room' })); return;
  }
  let file = normalize(join(ROOT, path));
  if (file !== ROOT && !file.startsWith(ROOT + sep)) { res.writeHead(403).end(); return; }
  if (!existsSync(file) || statSync(file).isDirectory()) file = extname(path) ? '' : join(ROOT, 'index.html');
  if (!file || !existsSync(file)) { res.writeHead(404).end('Not found'); return; }
  const f = load(file), zip = f.gz && /\bgzip\b/.test(String(req.headers['accept-encoding'] ?? ''));
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache', vary: 'accept-encoding', ...(zip ? { 'content-encoding': 'gzip' } : {}) });
  res.end(req.method === 'HEAD' ? undefined : zip ? f.gz : f.raw);
});

const rooms = new Map<string, Room>(), karts = new Map<string, KartRoom>(), tables = new Map<string, TableRoom>(), empty = new Map<string, number>();
const socks = new Map<number, WebSocket>();
let nextConn = 1;
const send = (conn: number, data: string | Uint8Array) => { const w = socks.get(conn); if (w && w.readyState === w.OPEN && w.bufferedAmount < 1_000_000) w.send(data); };
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const newCode = () => { let c = ''; do c = Array.from({ length: 4 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join(''); while (rooms.has(c) || karts.has(c) || tables.has(c)); return c; };
const full = () => rooms.size + karts.size + tables.size >= MAX_ROOMS;

const wss = new WebSocketServer({ noServer: true, path: '/ws', maxPayload: 4096, perMessageDeflate: false }), kartWss = new WebSocketServer({ noServer: true, path: '/ws/kart', maxPayload: 4096, perMessageDeflate: false }), tableWss = new WebSocketServer({ noServer: true, path: '/ws/business', maxPayload: 2048, perMessageDeflate: false });
http.on('upgrade', (req, socket, head) => { const p = (req.url ?? '').split('?')[0], w = p === '/ws/kart' ? kartWss : p === '/ws/business' ? tableWss : wss; w.handleUpgrade(req, socket, head, (ws) => w.emit('connection', ws, req)); });
wss.on('connection', (ws) => {
  const id = nextConn++;
  let room: Room | null = null, budget = 240, alive = true;
  socks.set(id, ws);
  ws.on('pong', () => { alive = true; });
  // Refill the message budget every second; a client that floods is cut off.
  const timer = setInterval(() => { budget = 240; }, 1000), beat = setInterval(() => { if (!alive) { ws.terminate(); return; } alive = false; ws.ping(); }, 15_000);
  const fail = (code: Extract<ServerMsg, { t: 'error' }>['code'], msg: string) => ws.send(JSON.stringify({ t: 'error', code, msg } satisfies ServerMsg));
  ws.on('message', (raw, isBinary) => {
    if (--budget < 0) { ws.close(1008, 'too many messages'); return; }
    try {
      if (isBinary) { room?.binary(id, raw as Buffer); return; }
      const m = JSON.parse(String(raw)) as ClientMsg;
      if (m.t === 'create' || m.t === 'join') {
        if (m.v !== PROTOCOL) return fail('version', 'The game was updated. Reload the page.');
        room?.leave(id); room = null;
        const code = m.t === 'create' ? newCode() : String(m.code ?? '').toUpperCase();
        let r = rooms.get(code);
        if (m.t === 'create') { if (full()) return fail('full', 'The server is full. Try again later.'); r = new Room(code, send); rooms.set(code, r); }
        if (!r) return fail('nocode', `There is no room ${code.slice(0, 4)}.`);
        if (!r.join(id, String(m.token).slice(0, 64), m.name, m.ch, Date.now())) return fail('full', 'That room is full.');
        room = r;
      } else if (m.t === 'leave') { room?.leave(id); room = null; } else room?.message(id, m, Date.now());
    } catch { /* a broken message is ignored */ }
  });
  ws.on('close', () => { clearInterval(timer); clearInterval(beat); socks.delete(id); room?.drop(id, Date.now()); });
  ws.on('error', () => {});
});

/** Kart rooms run on a clock that is never set back or forward from outside. */
const steady = () => performance.now();
/** Snapshots wait when a line is stuck: the next one that fits tells everything. */
const kartSend = (conn: number, data: string | Uint8Array): boolean => { const w = socks.get(conn); if (!w || w.readyState !== w.OPEN || w.bufferedAmount > (typeof data === 'string' ? 1_000_000 : 24_000)) return false; w.send(data); return true; };
kartWss.on('connection', (ws) => {
  const id = nextConn++; let room: KartRoom | null = null, budget = 240, alive = true; socks.set(id, ws); ws.on('pong', () => { alive = true; });
  const timer = setInterval(() => { budget = 240; }, 1000), beat = setInterval(() => { if (!alive) { ws.terminate(); return; } alive = false; ws.ping(); }, 10_000);
  const fail = (code: Extract<KartServerMsg, { t: 'error' }>['code'], msg: string) => ws.send(JSON.stringify({ t: 'error', code, msg } satisfies KartServerMsg));
  ws.on('message', (raw, isBinary) => {
    if (--budget < 0) { ws.close(1008, 'too many messages'); return; }
    try {
      if (isBinary) { room?.binary(id, raw as Buffer, steady()); return; }
      const m = JSON.parse(String(raw)) as KartClientMsg; if (!m || typeof m !== 'object') return;
      if (m.t === 'create' || m.t === 'join') {
        if (m.v !== KART_PROTOCOL) return fail('version', 'The game was updated. Reload the page.');
        if (typeof m.token !== 'string' || m.token.length < 8) return; room?.leave(id); room = null;
        const code = m.t === 'create' ? newCode() : String(m.code ?? '').trim().toUpperCase(); let r = karts.get(code);
        if (m.t === 'create') { if (full()) return fail('full', 'The server is full. Try again later.'); r = new KartRoom(code, kartSend); karts.set(code, r); }
        if (!r) return rooms.has(code) ? fail('nocode', `${code} is a room of Scrapyard Stampede.`) : fail('nocode', `There is no room ${code.slice(0, 4)}.`);
        if (!r.join(id, m.token.slice(0, 64), m.name, m.racer, m.kart, steady())) return fail('full', 'That room is full.'); room = r;
      } else if (m.t === 'leave') { room?.leave(id); room = null; } else room?.message(id, m, steady());
    } catch { /* a broken message is ignored */ }
  });
  ws.on('close', () => { clearInterval(timer); clearInterval(beat); socks.delete(id); room?.drop(id, steady()); }); ws.on('error', () => {});
});

// A board game needs few messages, all of them text. A page that is far behind gets the whole game anew when it comes back.
tableWss.on('connection', (ws) => {
  const id = nextConn++; let room: TableRoom | null = null, budget = 40, alive = true; socks.set(id, ws); ws.on('pong', () => { alive = true; });
  const timer = setInterval(() => { budget = 40; }, 1000), beat = setInterval(() => { if (!alive) { ws.terminate(); return; } alive = false; ws.ping(); }, 10_000);
  const fail = (code: Extract<BusinessServerMsg, { t: 'error' }>['code'], msg: string) => ws.send(JSON.stringify({ t: 'error', code, msg } satisfies BusinessServerMsg));
  ws.on('message', (raw, isBinary) => {
    if (--budget < 0) { ws.close(1008, 'too many messages'); return; } if (isBinary) return;
    try {
      const m = JSON.parse(String(raw)) as BusinessClientMsg; if (!m || typeof m !== 'object') return;
      if (m.t === 'create' || m.t === 'join') {
        if (m.v !== BUSINESS_PROTOCOL) return fail('version', 'The game was updated. Reload the page.');
        if (typeof m.token !== 'string' || m.token.length < 8) return; room?.leave(id); room = null;
        const code = m.t === 'create' ? newCode() : String(m.code ?? '').trim().toUpperCase(); let r = tables.get(code);
        if (m.t === 'create') { if (full()) return fail('full', 'The server is full. Try again later.'); r = new TableRoom(code, send); tables.set(code, r); }
        if (!r) return fail('nocode', rooms.has(code) ? `${code} is a room of Scrapyard Stampede.` : karts.has(code) ? `${code} is a room of Patchwork Prix.` : `There is no room ${code.slice(0, 4)}.`);
        const no = r.join(id, m.token.slice(0, 64), m.name, m.piece, steady()); if (no) return fail(no.code, no.msg); room = r;
      } else if (m.t === 'leave') { room?.leave(id); room = null; } else room?.message(id, m, steady());
    } catch { /* a broken message is ignored */ }
  });
  ws.on('close', () => { clearInterval(timer); clearInterval(beat); socks.delete(id); room?.drop(id, steady()); }); ws.on('error', () => {});
});

function turn<R extends { readonly humans: number; tick(now: number): void }>(all: Map<string, R>, clock: number, now: number) {
  for (const [code, r] of all) {
    try { r.tick(clock); } catch (e) { console.error('room', code, e); }
    if (r.humans) empty.delete(code); else if (!empty.has(code)) empty.set(code, now); else if (now - empty.get(code)! > 120_000) { all.delete(code); empty.delete(code); }
  }
}
setInterval(() => { const now = Date.now(); turn(rooms, now, now); turn(karts, steady(), now); turn(tables, steady(), now); }, 1000 / 60);

http.listen(PORT, process.env.HOST, () => {
  const ips = Object.values(networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal).map((i) => `http://${i!.address}:${PORT}`);
  // The tracks are worked out now, one at a time, so that no race has to wait for it on a slow machine.
  TRACKS.forEach((t, i) => setTimeout(() => trackOf(t.id), 2000 + i * 700).unref());
  console.log(`Game server on http://localhost:${PORT}${ips.length ? '  |  same Wi-Fi: ' + ips.join('  ') : ''}`);
});
