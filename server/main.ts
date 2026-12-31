/** The game server: hosts the rooms and, after a build, the game's files too. One process, one port. */
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { gzipSync } from 'node:zlib';
import { WebSocketServer, type WebSocket } from 'ws';
import { PROTOCOL } from '../shared/const.ts';
import type { ClientMsg, ServerMsg } from '../shared/protocol.ts';
import { Room } from '../shared/room.ts';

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
  if (path === '/health') { res.end(JSON.stringify({ ok: true, rooms: rooms.size })); return; }
  let file = normalize(join(ROOT, path));
  if (file !== ROOT && !file.startsWith(ROOT + sep)) { res.writeHead(403).end(); return; }
  if (!existsSync(file) || statSync(file).isDirectory()) file = extname(path) ? '' : join(ROOT, 'index.html');
  if (!file || !existsSync(file)) { res.writeHead(404).end('Not found'); return; }
  const f = load(file), zip = f.gz && /\bgzip\b/.test(String(req.headers['accept-encoding'] ?? ''));
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache', vary: 'accept-encoding', ...(zip ? { 'content-encoding': 'gzip' } : {}) });
  res.end(req.method === 'HEAD' ? undefined : zip ? f.gz : f.raw);
});

const rooms = new Map<string, Room>(), empty = new Map<string, number>();
const socks = new Map<number, WebSocket>();
let nextConn = 1;
const send = (conn: number, data: string | Uint8Array) => { const w = socks.get(conn); if (w && w.readyState === w.OPEN && w.bufferedAmount < 1_000_000) w.send(data); };
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const newCode = () => { let c = ''; do c = Array.from({ length: 4 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join(''); while (rooms.has(c)); return c; };

const wss = new WebSocketServer({ server: http, path: '/ws', maxPayload: 4096, perMessageDeflate: false });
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
        if (m.t === 'create') { if (rooms.size >= MAX_ROOMS) return fail('full', 'The server is full. Try again later.'); r = new Room(code, send); rooms.set(code, r); }
        if (!r) return fail('nocode', `There is no room ${code.slice(0, 4)}.`);
        if (!r.join(id, String(m.token).slice(0, 64), m.name, m.ch, Date.now())) return fail('full', 'That room is full.');
        room = r;
      } else if (m.t === 'leave') { room?.leave(id); room = null; } else room?.message(id, m, Date.now());
    } catch { /* a broken message is ignored */ }
  });
  ws.on('close', () => { clearInterval(timer); clearInterval(beat); socks.delete(id); room?.drop(id, Date.now()); });
  ws.on('error', () => {});
});

setInterval(() => {
  const now = Date.now();
  for (const [code, r] of rooms) {
    try { r.tick(now); } catch (e) { console.error('room', code, e); }
    if (r.humans) empty.delete(code); else if (!empty.has(code)) empty.set(code, now); else if (now - empty.get(code)! > 120_000) { rooms.delete(code); empty.delete(code); }
  }
}, 1000 / 60);

http.listen(PORT, process.env.HOST, () => {
  const ips = Object.values(networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal).map((i) => `http://${i!.address}:${PORT}`);
  console.log(`Scrapyard Stampede server on http://localhost:${PORT}${ips.length ? '  |  same Wi-Fi: ' + ips.join('  ') : ''}`);
});
