import { spawn, type ChildProcess } from 'node:child_process';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { LocalLink, OnlineLink } from '../client/src/kart/net/link.ts';
import { Session } from '../client/src/kart/net/session.ts';
import { PROTOCOL } from '../shared/const.ts';
import { KART_PROTOCOL, type KartServerMsg } from '../shared/kart/protocol.ts';
import { type Drive, GO_TICK, KEY, type KartEvent, NO_DRIVE } from '../shared/kart/types.ts';
import { type Client, Wire } from './kart-wire.ts';
import { TRACKS } from '../shared/kart/tracks/index.ts';
const TRACK = TRACKS[0]!.id;

const PORT = 8790, WS = `ws://localhost:${PORT}/ws`, HTTP = `http://localhost:${PORT}`, sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function until(ok: () => boolean, ms = 8000) { const t = Date.now(); while (!ok()) { if (Date.now() - t > ms) return false; await sleep(20); } return true; }

describe('the real server with both games', () => {
  let server: ChildProcess; const open: Session[] = [], raw: WebSocket[] = [];
  beforeAll(async () => {
    server = spawn(process.execPath, ['node_modules/tsx/dist/cli.mjs', 'server/main.ts'], { env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1', STATIC_DIR: 'client' }, stdio: ['ignore', 'pipe', 'inherit'] });
    await new Promise<void>((ok, no) => { server.stdout!.on('data', (d) => { if (String(d).includes(String(PORT))) ok(); }); server.on('exit', () => no(new Error('the server stopped'))); });
  }, 30_000);
  afterAll(async () => { open.forEach((s) => s.close()); raw.forEach((w) => w.close()); await sleep(100); server.kill(); });
  const talk = async (url: string, first: object) => { const w = new WebSocket(url), got: Record<string, unknown>[] = []; raw.push(w); w.onmessage = (e) => { if (typeof e.data === 'string') got.push(JSON.parse(e.data)); }; await new Promise((r) => { w.onopen = r; }); w.send(JSON.stringify(first)); return { w, got }; };
  const player = (first: { t: 'create' | 'join'; code?: string }, name: string, on = {}) => { const s = new Session(new OnlineLink({ ...first, name, paint: 0, car: 0 }, WS + '/kart'), on); open.push(s); return s; };

  it('the first game answers on /ws as before, and codes say which game they belong to', async () => {
    const a = await talk(WS, { t: 'create', v: PROTOCOL, token: 'abcdefgh1', name: 'Old', ch: 1 }); expect(await until(() => a.got.length > 1)).toBe(true); expect(a.got[0]).toMatchObject({ t: 'welcome', mine: [1] }); const code = String(a.got[0]!.code);
    const s = player({ t: 'create' }, 'New'); expect(await until(() => !!s.s)).toBe(true); expect(s.code).toMatch(/^[A-Z]{4}$/);
    expect(await (await fetch(`${HTTP}/find/${code.toLowerCase()}`)).json()).toEqual({ game: 'stampede' }); expect(await (await fetch(`${HTTP}/find/${s.code}`)).json()).toEqual({ game: 'kart' }); expect((await fetch(`${HTTP}/find/QQQQQ`)).status).toBe(404);
    expect(await (await fetch(`${HTTP}/health`)).json()).toMatchObject({ ok: true, rooms: 1, kart: 1 });
    const wrong = await talk(WS + '/kart', { t: 'join', code, v: KART_PROTOCOL, token: 'abcdefgh2', name: 'x', paint: 0, car: 0 }); await until(() => wrong.got.length > 0); expect(wrong.got[0]).toMatchObject({ t: 'error', code: 'nocode', msg: expect.stringContaining('Stampede') });
    const old = await talk(WS + '/kart', { t: 'create', v: 0, token: 'abcdefgh3', name: 'x', paint: 0, car: 0 }); await until(() => old.got.length > 0); expect(old.got[0]).toMatchObject({ t: 'error', code: 'version' });
  });
  it('survives rubbish', async () => {
    const { w, got } = await talk(WS + '/kart', { t: 'create', v: KART_PROTOCOL, token: 'rubbish-1', name: '<b>\u0007', paint: 'x', car: -4 }); expect(await until(() => got.some((m) => m.t === 'state'))).toBe(true);
    for (const m of ['', '{', 'null', '5', '[]', '{"t":"set","s":null}', '{"t":"set","s":{"races":99,"speed":-1,"bots":1.5,"track":"nowhere"}}', '{"t":"kick","id":"x"}', '{"t":"vote"}', '{"t":"seat","paint":77,"car":1e9,"name":{}}', '{"t":"emote","n":"a"}', '{"t":"constructor"}']) w.send(m);
    w.send(new Uint8Array([1])); w.send(new Uint8Array(4000)); await sleep(150); w.send(JSON.stringify({ t: 'ready', on: true })); await sleep(150);
    const s = (got.filter((m) => m.t === 'state').at(-1) as Extract<KartServerMsg, { t: 'state' }>).s; expect(s.settings).toEqual({ races: 3, speed: 1, items: true, fill: true, bots: 1, track: 'vote' }); expect(s.seats).toHaveLength(1); expect(s.seats[0]!.paint).toBe(0); expect((await fetch(`${HTTP}/health`)).ok).toBe(true);
  });
  it('two people start a race, one loses the line and comes back', async () => {
    const seen: string[] = [], a = player({ t: 'create' }, 'Ann', { event: (e: { k: string }) => seen.push(e.k) }); await until(() => !!a.s); const b = player({ t: 'join', code: a.code }, 'Bob'); expect(await until(() => a.s!.seats.length === 2)).toBe(true); expect(a.s!.seats.map((q) => q.paint)).toEqual([0, 1]);
    const timer = setInterval(() => { for (const s of open) { s.update(performance.now(), () => NO_DRIVE); if (s.s?.phase === 'load') s.loaded(); } }, 16);
    a.send({ t: 'set', s: { track: TRACK, races: 1 } }); b.send({ t: 'ready', on: true }); await until(() => !!a.s!.seats.find((q) => q.id === 2)?.ready); a.send({ t: 'start' });
    expect(await until(() => a.s!.phase === 'race' && (a.world?.tick ?? 0) > 90, 9000)).toBe(true); expect(seen).toContain('light'); expect(Math.abs(a.world!.tick - b.world!.tick)).toBeLessThan(12);
    (b.link as unknown as { ws: WebSocket }).ws.close(); expect(await until(() => !a.s!.seats.find((q) => q.id === b.me)!.online)).toBe(true); expect(await until(() => !!a.s!.seats.find((q) => q.id === b.me)?.online)).toBe(true); const snaps = b.stats.snaps; await sleep(600); expect(b.stats.snaps).toBeGreaterThan(snaps + 5); expect(Math.abs(a.world!.tick - b.world!.tick)).toBeLessThan(12);
    clearInterval(timer);
  });
});

const name = (e: KartEvent) => e.k + ('pid' in e ? e.pid : '') + ('n' in e ? '/' + e.n : '');
const NETS = [{ delay: 5, jitter: 2, loss: 0 }, { delay: 20, jitter: 10, loss: 0 }, { delay: 40, jitter: 15, loss: 0.01 }, { delay: 60, jitter: 25, loss: 0.01 }, { delay: 100, jitter: 30, loss: 0.03 }, { delay: 100, jitter: 0, loss: 0 }], FPS = [60, 144, 30, 60, 60, 90];
const crowd = (seed: number, nets = NETS) => { const w = new Wire(seed); nets.forEach((n, i) => w.add('P' + i, n, FPS[i % 6])); return w; };
describe('six browsers on six bad lines', () => {
  it.each([['PCs', 0.05], ['slow phones', 0.4]])('%s: everybody drives without being pulled about, sees each event once and ends with the same places', (_, cost) => {
    const w = crowd(3); w.cost = cost; expect(w.start({ races: 1, track: TRACK, items: true })).toBe(true); const server: string[] = [];
    w.room.direct = { conn: -1, drive: () => NO_DRIVE, before: () => {}, after: (x) => { for (const e of x.events) if (e.k !== 'wall' && e.k !== 'bump' && e.k !== 'bounce') server.push(name(e)); if (x.tick === 1800) for (const k of x.karts) k.lap = x.setup.laps - 1; } };
    const free = w.clients.map(() => [] as number[]), old = w.clients.map(() => ({ own: 0, ev: 0, touch: -1e9 }));
    w.go(400_000, () => {
      w.clients.forEach((c, i) => { const o = old[i]!; for (; o.ev < c.events.length; o.ev++) { const e = c.events[o.ev]!; if (e.mine && ['bump', 'hit', 'zap', 'slip', 'rescue', 'box', 'button', 'storm', 'loop'].includes(e.e.k)) o.touch = w.now; } const d = c.ses.stats.ownSum - o.own; o.own = c.ses.stats.ownSum; if (d > 0.005 && w.now - o.touch > 800 && w.now - w.room.s.startAt < 28_000) free[i]!.push(d); });
      return w.room.s.phase === 'score';
    });
    expect(w.room.s.phase).toBe('score'); w.go(500); const places = JSON.stringify(w.room.s.results); for (const c of w.clients) { expect(c.errors).toEqual([]); expect(JSON.stringify(c.ses.s!.results)).toBe(places); expect(c.ses.stats.jumps).toBe(0); }
    free.forEach((a, i) => { a.sort((p, q) => p - q); const bad = NETS[i]!.loss > 0.02; expect(a.length, 'corrections of P' + i).toBeLessThan(bad ? 90 : 40); expect(a[Math.floor(a.length * 0.9)] ?? 0, 'size for P' + i).toBeLessThan(bad ? 1.2 : 0.35); });
    // What each browser told is what happened. A few of its own guesses may be wrong, but nothing is told twice.
    const truth = new Map<string, number>(); for (const q of server) truth.set(q, (truth.get(q) ?? 0) + 1);
    for (const c of w.clients) {
      const told = new Map<string, number>(); for (const { e } of c.events) if (e.k !== 'wall' && e.k !== 'bump' && e.k !== 'bounce') told.set(name(e), (told.get(name(e)) ?? 0) + 1); let off = 0, all = 0; const me = String(c.ses.me);
      for (const k of new Set([...truth.keys(), ...told.keys()])) { const a = truth.get(k) ?? 0, b = told.get(k) ?? 0; all += a; if (k.startsWith('light') || k === 'go' || k.startsWith('finish') || k.startsWith('lap')) expect(b, c.name + ' ' + k).toBe(a); else if (k.replace(/\/.*/, '').endsWith(me)) off += Math.abs(a - b); else if (!k.startsWith('blast')) expect(b, c.name + ' ' + k).toBe(a); }
      expect(off, c.name + ' wrong guesses about itself out of ' + all).toBeLessThan(Math.max(6, all * 0.04));
    }
  }, 120_000);

  it('runs just far enough ahead: nearly all inputs come in time, and the lead follows the line', () => {
    const w = crowd(8); w.start({ races: 1, track: TRACK }); w.go(12_000); const before = w.clients.map((c) => ({ l: c.ses.stats.late, s: c.ses.stats.snaps })); w.go(20_000);
    w.clients.forEach((c, i) => { const n = NETS[i]!, way = n.delay * 60 / 1000, s = c.ses.stats; expect(c.ses.lead, c.name).toBeGreaterThan(way + 0.8); expect(c.ses.lead, c.name).toBeLessThan(way + 3.5 + n.jitter * 60 / 1000 + (n.loss ? 9 : 0)); expect((s.late - before[i]!.l) / (s.snaps - before[i]!.s), c.name).toBeLessThan(n.loss > 0.02 ? 0.2 : 0.08); expect(c.ses.rtt).toBeGreaterThan(n.delay * 2 - 5); });
  }, 60_000);

  it('our own kart answers in the next picture, whatever the delay', () => {
    const w = new Wire(4), q: Drive = { steer: 0, btn: KEY.GAS }, c = w.add('P0', { delay: 100, jitter: 30, loss: 0.03 }, 60, 5, () => q); w.start({ races: 1, track: TRACK, fill: false, items: false }); w.go(1200 + 4000 + 2500);
    const k = () => c.shot!.karts[0]!; expect(k().speed).toBeGreaterThan(8); const yaw = k().yaw; q.steer = 127; w.go(120); expect(k().steer).toBeGreaterThan(0.3); expect(k().yaw).toBeLessThan(yaw - 0.02); q.btn |= KEY.DRIFT; const n = c.events.length; w.go(40); expect(c.events.slice(n).map((e) => e.e.k)).toContain('hop'); w.go(1500); expect(c.events.filter((e) => e.e.k === 'hop').length).toBe(1);
  }, 30_000);

  it('a phone that slept, and one whose line broke, are back in the race within a second', () => {
    const w = crowd(6, NETS.slice(0, 4)); w.start({ races: 1, track: TRACK }); w.go(9000); const [a, b] = [w.clients[1]!, w.clients[2]!]; a.asleep = true; w.go(300); b.drop(); w.go(3500); expect(w.room.seat(b.ses.me)!.online).toBe(false); const moved = w.room.world!.byId(b.ses.me)!; expect(moved.speed).toBeGreaterThan(5);
    a.asleep = false; b.connect(); const n = a.events.length; w.go(1000); const now = w.room.world!.tick; for (const c of [a, b]) { expect(Math.abs(c.ses.world!.tick - now), c.name).toBeLessThan(14); const k = c.ses.world!.byId(c.ses.me)!, r = w.room.world!.byId(c.ses.me)!; expect(Math.hypot(k.x - r.x, k.z - r.z), c.name).toBeLessThan(10); }
    expect(a.events.length - n).toBeLessThan(60); const s = a.ses.stats, rep = s.own; w.go(4000); expect(s.jumps).toBeGreaterThan(0); expect(rep).toBeDefined(); expect(w.room.seat(b.ses.me)!.online).toBe(true); expect(w.room.world!.byId(b.ses.me)!.speed).toBeGreaterThan(5);
  }, 60_000);

  it('a watcher sees an even picture, a little behind, and gets fewer snapshots', () => {
    const w = crowd(5, NETS.slice(0, 3)); w.start({ races: 1, track: TRACK }); w.go(6000); const c = w.add('P9', NETS[3]!, 60); w.go(2500); expect(c.shot!.mode).toBe('watch'); expect(c.shot!.me).toBeGreaterThan(0); const snaps = c.ses.stats.snaps, up = c.ses.stats.up; let worst = 0, at = c.shot!.tick, x = 0, z = 0, id = 0;
    w.go(5000, () => { const s = c.shot!; if (s.tick === at) return false; const k = s.karts.find((q) => q.id === s.me)!; if (id === s.me && !k.rescue && k.speed > 5) worst = Math.max(worst, Math.abs(Math.hypot(k.x - x, k.z - z) - Math.hypot(k.vx, k.vz) * (s.tick - at) / 60)); x = k.x; z = k.z; id = s.me; at = s.tick; return false; });
    expect(worst).toBeLessThan(0.4); expect(c.ses.stats.up).toBe(up); expect(c.ses.stats.snaps - snaps).toBeLessThan(56); expect(c.ses.stats.snaps - snaps).toBeGreaterThan(40); expect(w.room.world!.tick - c.shot!.tick).toBeGreaterThan(2); expect(w.room.world!.tick - c.shot!.tick).toBeLessThan(16);
  }, 60_000);

  it('at 30 and at 144 pictures a second the kart moves evenly', () => {
    const w = new Wire(12); for (const [i, fps] of [30, 45, 144].entries()) w.add('P' + i, NETS[1]!, fps); w.start({ races: 1, track: TRACK, items: false, fill: false }); w.go(20_000);
    for (const c of w.clients) { const j = [...c.jerks].sort((p, q) => p - q); expect(j.length, c.name).toBeGreaterThan(300); expect(j[Math.floor(j.length * 0.99)], c.name).toBeLessThan(0.08); }
  }, 60_000);
});

describe('playing alone', () => {
  it('the room and the picture share one world, nothing is sent, and pausing stops the clock', () => {
    const events: string[] = [], states: string[] = [], link = new LocalLink({ name: 'Solo', paint: 2, car: 1 }, 4), ses = new Session(link, { event: (e) => events.push(name(e)), state: (s) => { if (states.at(-1) !== s.phase) states.push(s.phase); } }); let t = performance.now(); const q: Drive = { steer: 0, btn: KEY.GAS };
    const go = (ms: number, stop?: () => boolean) => { for (const end = t + ms; t < end;) { t += 1000 / 60; ses.update(t, () => q); if (ses.s?.phase === 'load') ses.loaded(); if (stop?.()) return true; } return false; };
    go(100); expect(ses.me).toBe(1); ses.send({ t: 'set', s: { track: TRACK, races: 1 } }); ses.send({ t: 'start' }); expect(go(3000, () => ses.s?.phase === 'race')).toBe(true); go(7000); expect(ses.world).toBe(link.room.world); expect(ses.car!.speed).toBeGreaterThan(5); expect(events.filter((e) => e === 'go').length).toBe(1); expect(ses.stats.down + ses.stats.up).toBe(0); expect(ses.world!.tick).toBeGreaterThan(GO_TICK + 100);
    link.pause(true); const tick = ses.world!.tick; go(5000); expect(ses.world!.tick).toBe(tick); link.pause(false); go(1000); expect(ses.world!.tick - tick).toBeGreaterThan(55); expect(ses.world!.tick - tick).toBeLessThan(65); t += 60_000; const u = ses.world!.tick; go(200); expect(ses.world!.tick - u).toBeLessThan(20);
    for (const k of ses.world!.karts) k.lap = ses.world!.setup.laps - 1; expect(go(200_000, () => ses.s?.phase === 'results')).toBe(true); expect(states).toEqual(['lobby', 'load', 'race', 'score', 'results']); ses.close();
  }, 60_000);
});
