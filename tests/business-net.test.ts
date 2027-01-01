import { type ChildProcess, spawn } from 'node:child_process';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { WebSocketServer } from 'ws';
import { OnlineLink } from '../client/src/business/net/link.ts';
import { think } from '../shared/business/bot.ts';
import { BUSINESS_PROTOCOL, CHAT, type BusinessClientMsg, type BusinessRoom, type BusinessServerMsg } from '../shared/business/protocol.ts';
import { TableRoom } from '../shared/business/room.ts';
import type { GameState, Step } from '../shared/business/types.ts';
import { PROTOCOL } from '../shared/const.ts';
import { KART_PROTOCOL } from '../shared/kart/protocol.ts';

/** What a page of the kart game says about its car. */ const KART = { paint: 0, car: 0 };
const PORT = 8793, WS = `ws://localhost:${PORT}/ws`, HTTP = `http://localhost:${PORT}`, sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function until(ok: () => boolean, ms = 8000) { const t = Date.now(); while (!ok()) { if (Date.now() - t > ms) return false; await sleep(10); } return true; }

/** A browser without a screen: it knows what the server told it and nothing else. */
class Page {
  s: BusinessRoom | null = null; g: GameState | null = null; me = 0; n = 0; steps: Step[] = []; no: string[] = []; said: string[] = []; error = ''; code = ''; lines: string[] = []; games = 0; auto = false; private sent = ''; readonly link: OnlineLink;
  constructor(first: { t: 'create' | 'join'; code?: string }, name: string, readonly key = 'token-of-' + name, url = WS + '/business') {
    this.link = new OnlineLink({ ...first, name, piece: 0 }, url, key);
    this.link.start({ status: (s) => this.lines.push(s), msg: (m: BusinessServerMsg) => {
      if (m.t === 'welcome') { this.me = m.me; this.code = m.code; } else if (m.t === 'state') this.s = m.s; else if (m.t === 'game') { this.g = m.s; this.n = m.n; this.games++; } else if (m.t === 'steps') { if (m.n !== this.n + m.steps.length) this.error = 'gap'; this.n = m.n; this.steps.push(...m.steps); this.g = m.steps.at(-1)!.s; } else if (m.t === 'no') this.no.push(m.why); else if (m.t === 'chat') this.said.push(`${m.id}:${m.text}`); else if (m.t === 'error') this.error = m.code;
      if (this.auto) this.move();
    } });
  }
  say(m: BusinessClientMsg) { this.link.send(m); }
  /** Plays by itself, at once. */
  move() { const g = this.g; if (!g || this.s?.phase !== 'play' || g.asked !== this.me || g.phase === 'over') return; const key = `${this.n}`; if (key === this.sent) return; this.sent = key; this.say({ t: 'play', n: this.n, a: think(g, this.me, 1, Math.random) }); }
}

describe('the real server with three games', () => {
  let server: ChildProcess; const pages: Page[] = [], raw: WebSocket[] = []; const page = (first: { t: 'create' | 'join'; code?: string }, name: string, key?: string) => { const p = new Page(first, name, key); pages.push(p); return p; };
  beforeAll(async () => {
    server = spawn(process.execPath, ['node_modules/tsx/dist/cli.mjs', 'server/main.ts'], { env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1', STATIC_DIR: 'client', MAX_ROOMS: '8' }, stdio: ['ignore', 'pipe', 'inherit'] });
    await new Promise<void>((ok, no) => { server.stdout!.on('data', (d) => { if (String(d).includes(String(PORT))) ok(); }); server.on('exit', () => no(new Error('the server stopped'))); });
  }, 30_000);
  afterAll(async () => { pages.forEach((p) => p.link.close()); raw.forEach((w) => w.close()); await sleep(100); server.kill(); });
  const talk = async (url: string, first?: object) => { const w = new WebSocket(url), got: Record<string, unknown>[] = []; raw.push(w); w.onmessage = (e) => { if (typeof e.data === 'string') got.push(JSON.parse(e.data)); }; await new Promise((r) => { w.onopen = r; }); if (first) w.send(JSON.stringify(first)); return { w, got, first: async () => { await until(() => got.length > 0); return got[0]!; } }; };
  const find = async (code: string) => { const r = await fetch(`${HTTP}/find/${code}`); return r.status === 404 ? null : ((await r.json()) as { game: string }).game; };

  it('all three games side by side: every code belongs to one, and says so', async () => {
    const a = await talk(WS, { t: 'create', v: PROTOCOL, token: 'abcdefgh1', name: 'Old', ch: 1 }), b = await talk(WS + '/kart', { t: 'create', v: KART_PROTOCOL, token: 'abcdefgh2', name: 'Kart', ...KART }), c = page({ t: 'create' }, 'New'); await until(() => !!c.s);
    const codes = [String((await a.first()).code), String((await b.first()).code), c.code]; for (const q of codes) expect(q).toMatch(/^[A-Z]{4}$/); expect(new Set(codes).size).toBe(3); expect(await Promise.all(codes.map((q) => find(q.toLowerCase())))).toEqual(['stampede', 'kart', 'business']); expect(await find('QQQQQ')).toBeNull();
    expect(await (await fetch(`${HTTP}/health`)).json()).toEqual({ ok: true, rooms: 1, kart: 1, business: 1 });
    const wrong = async (code: string, v = BUSINESS_PROTOCOL) => (await talk(WS + '/business', { t: 'join', code, v, token: 'abcdefgh3', name: 'x', piece: 0 })).first(); expect(await wrong(codes[0]!)).toMatchObject({ t: 'error', code: 'nocode', msg: expect.stringContaining('Stampede') }); expect(await wrong(codes[1]!)).toMatchObject({ code: 'nocode', msg: expect.stringContaining('Prix') }); expect(await wrong('ZZZZ')).toMatchObject({ code: 'nocode' }); expect(await wrong(codes[2]!, 0)).toMatchObject({ code: 'version' });
    // And the other way round: the other games do not open our rooms.
    expect(await (await talk(WS + '/kart', { t: 'join', code: codes[2], v: KART_PROTOCOL, token: 'abcdefgh4', name: 'x', ...KART })).first()).toMatchObject({ t: 'error', code: 'nocode' }); expect(await (await talk(WS, { t: 'join', code: codes[2], v: PROTOCOL, token: 'abcdefgh5', name: 'x', ch: 0 })).first()).toMatchObject({ t: 'error', code: 'nocode' });
  });

  it('two people and two bots play a real game; one loses the line, one loads the page again', async () => {
    const a = page({ t: 'create' }, 'Ann'); await until(() => !!a.s); const b = page({ t: 'join', code: a.code }, 'Bob'); expect(await until(() => a.s!.seats.length === 2)).toBe(true); expect(a.s!.seats.map((q) => q.token)).toEqual([0, 1]);
    a.say({ t: 'set', s: { minutes: 30, clock: 60 } }); b.say({ t: 'ready', on: true }); await until(() => !!a.s!.seats[1]?.ready && a.s!.settings.minutes === 30); a.say({ t: 'start' }); expect(await until(() => a.s!.phase === 'play' && b.g !== null)).toBe(true); a.auto = b.auto = true; a.move(); b.move();
    expect(await until(() => (a.g?.round ?? 0) >= 1, 25_000)).toBe(true); expect(a.s!.seats.length).toBe(4); const same = Math.min(a.steps.length, b.steps.length); expect(b.steps.slice(0, same)).toEqual(a.steps.slice(0, same)); expect(a.error + b.error).toBe('');
    a.say({ t: 'chat', text: 'नमस्ते\nBob! 🛺' }); b.say({ t: 'chat', text: 'x'.repeat(500) }); expect(await until(() => a.said.length === 2 && b.said.length === 2)).toBe(true); expect(a.said).toContain('1:नमस्ते Bob! 🛺'); expect(b.said).toContain('2:' + 'x'.repeat(CHAT)); expect(a.said.slice().sort()).toEqual(b.said.slice().sort());
    // The line breaks: the others see it, the page comes back by itself with the whole game.
    const games = b.games; (b.link as unknown as { ws: WebSocket }).ws.close(); expect(await until(() => !a.s!.seats.find((q) => q.id === b.me)!.online)).toBe(true); expect(await until(() => a.s!.seats.find((q) => q.id === b.me)!.online && b.games > games)).toBe(true); expect(b.lines).toEqual(['open', 'lost', 'open']); expect(b.n).toBe(a.n);
    // The page is loaded again: a new line with the same token gets the same seat.
    b.link.close(true); const c = page({ t: 'join', code: a.code }, 'Bob again', b.key); expect(await until(() => !!c.g)).toBe(true); expect(c.me).toBe(b.me); expect(c.s!.seats.find((q) => q.id === c.me)).toMatchObject({ name: 'Bob', bot: false, online: true }); c.auto = true; c.move();
    // A second window with the same token: the first one is told to stop.
    const d = page({ t: 'join', code: a.code }, 'Bob twice', b.key); expect(await until(() => c.error === 'moved')).toBe(true); d.auto = true; d.move(); const seen = d.steps.length; expect(await until(() => d.steps.length > seen + 3, 25_000)).toBe(true); expect(a.no).toEqual([]);
  }, 60_000);

  it('survives rubbish, floods and moves for others', async () => {
    const a = page({ t: 'create' }, 'Eve'); await until(() => !!a.s); const { w, got } = await talk(WS + '/business', { t: 'join', code: a.code, v: BUSINESS_PROTOCOL, token: 'rubbish-1', name: '<b>\u0007'.repeat(60), piece: 'x' }); expect(await until(() => got.some((m) => m.t === 'state'))).toBe(true);
    for (const m of ['', '{', 'null', '5', '[]', '"x"', '{"t":"set","s":null}', '{"t":"set","s":{"cash":1e99}}', '{"t":"kick","id":1}', '{"t":"start"}', '{"t":"play"}', '{"t":"play","n":0,"a":{"a":"throw"}}', '{"t":"seat","piece":1e9,"name":{}}', '{"t":"emote","n":"a"}', '{"t":"chat"}', '{"t":"chat","text":{"a":1}}', '{"t":"chat","text":"\\u0000\\n"}', '{"t":"chat","text":["x"]}', '{"t":"constructor"}', '{"t":"again"}', '{"t":"__proto__"}']) w.send(m);
    w.send(new Uint8Array(1500)); await sleep(150); expect(a.s!.seats).toHaveLength(2); expect(a.s!.phase).toBe('lobby'); expect(a.s!.settings.cash).toBe(35_000); expect(a.s!.seats[1]!.name.length).toBeLessThanOrEqual(14);
    expect(a.said).toEqual([]); w.send('{"t":"chat","text":"<img src=x onerror=alert(1)>"}'); for (let i = 0; i < 8; i++) w.send('{"t":"chat","text":"again and again"}'); expect(await until(() => a.said.length > 0)).toBe(true); await sleep(100); expect(a.said).toEqual(['2:<img src=x onerror=alert(1)>']);
    a.say({ t: 'start' }); await until(() => a.no.length > 0); expect(a.s!.phase).toBe('lobby'); w.send('{"t":"ready","on":true}'); await until(() => !!a.s!.seats[1]!.ready); a.say({ t: 'start' }); expect(await until(() => a.g !== null)).toBe(true); const n = a.n; w.send(`{"t":"play","n":${n},"a":{"a":"throw"}}`); w.send(`{"t":"play","n":${n},"a":{"a":"offer","offer":{"from":1,"to":1,"give":[5],"get":[],"cash":-99999}}}`); await sleep(120); expect(a.n).toBe(n); expect(got.filter((m) => m.t === 'no').length).toBeGreaterThanOrEqual(2);
    // Too large, then too many: that line is cut, and nobody else notices.
    let shut = false; w.onclose = () => { shut = true; }; w.send(JSON.stringify({ t: 'play', n, a: { a: 'offer', offer: { give: Array(5000).fill(1) } } })); expect(await until(() => shut)).toBe(true); const f = await talk(WS + '/business'); let cut = false; f.w.onclose = () => { cut = true; }; for (let i = 0; i < 200; i++) f.w.send('{"t":"ping","c":1}'); expect(await until(() => cut)).toBe(true);
    a.say({ t: 'play', n: a.n, a: { a: 'throw' } }); expect(await until(() => a.n > n)).toBe(true); expect((await fetch(`${HTTP}/health`)).ok).toBe(true);
  }, 20_000);

  it('the number of rooms counts all games together', async () => {
    const more = []; for (let i = 0; i < 8; i++) { const q = await talk(WS + '/business', { t: 'create', v: BUSINESS_PROTOCOL, token: 'many-rooms-' + i, name: 'x', piece: 0 }); more.push(await q.first()); } expect(more.some((m) => m.t === 'welcome')).toBe(true); expect(more.at(-1)).toMatchObject({ t: 'error', code: 'full' });
    expect(await (await talk(WS + '/kart', { t: 'create', v: KART_PROTOCOL, token: 'one-more-kart', name: 'x', ...KART })).first()).toMatchObject({ t: 'error', code: 'full' });
  });
});

describe('a whole game over real sockets, on a clock that runs two hundred times as fast', () => {
  it('both pages see the same game from the first throw to the winner, and then sit in the lobby again', async () => {
    const socks = new Map<number, import('ws').WebSocket>(), room = new TableRoom('FAST', (c, d) => socks.get(c)?.send(d)), wss = new WebSocketServer({ port: PORT + 1, host: '127.0.0.1' }); let next = 1, now = 0, on = true;
    wss.on('connection', (w) => { const id = next++; socks.set(id, w); w.on('message', (d) => { const m = JSON.parse(String(d)); if (m.t === 'create' || m.t === 'join') room.join(id, m.token, m.name, m.piece, now); else room.message(id, m, now); }); w.on('close', () => { socks.delete(id); room.drop(id, now); }); }); await new Promise((r) => wss.on('listening', r));
    const loop = () => { if (!on) return; now += 60; room.tick(now); setImmediate(loop); }; loop(); const url = `ws://127.0.0.1:${PORT + 1}`, a = new Page({ t: 'create' }, 'Ann', 'ann-ann-ann', url); await until(() => !!a.s); const b = new Page({ t: 'join', code: 'FAST' }, 'Bob', 'bob-bob-bob', url); await until(() => a.s!.seats.length === 2);
    a.say({ t: 'set', s: { minutes: 30, clock: 300, bots: 2 } }); b.say({ t: 'ready', on: true }); await until(() => !!a.s!.seats[1]!.ready); a.auto = b.auto = true; a.say({ t: 'start' }); expect(await until(() => a.s!.phase === 'over' && b.s!.phase === 'over', 25_000)).toBe(true);
    expect(a.error + b.error).toBe(''); expect(a.no.concat(b.no)).toEqual([]); expect(b.steps).toEqual(a.steps); expect(a.steps.length).toBeGreaterThan(300); expect(a.steps.at(-1)!.e.k).toBe('over'); expect(a.g).toEqual(b.g); const best = a.g!.result[0]!; expect(a.s!.seats.find((q) => q.id === best.id)!.wins).toBe(1); expect(new Set(a.steps.flatMap((q) => (q.e.k === 'dice' ? [q.e.id] : []))).size).toBe(4);
    a.auto = b.auto = false; a.say({ t: 'again' }); expect(await until(() => a.s!.phase === 'lobby' && a.s!.seats.length === 2)).toBe(true); on = false; a.link.close(); b.link.close(); wss.close();
  }, 40_000);
});
