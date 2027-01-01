import { describe, expect, it } from 'vitest';
import { address, type KartPhase, type KartServerMsg, MS, packInput, packSnap, readInput, readSnap, type Told } from '../shared/kart/protocol.ts';
import { KartRoom, TIME } from '../shared/kart/room.ts';
import { TRACKS } from '../shared/kart/tracks/index.ts';
import { GO_TICK, KEY, POINTS } from '../shared/kart/types.ts';
const TRACK = TRACKS[0]!.id;

/** A room with a clock of its own. People are connection numbers; load: they report the track as loaded by themselves. */
function table(seed = 1) {
  const got: Record<number, KartServerMsg[]> = {}, snaps: Record<number, Uint8Array[]> = {}, room = new KartRoom('TEST', (c, d) => { if (typeof d === 'string') (got[c] ??= []).push(JSON.parse(d)); else (snaps[c] ??= []).push(d.slice()); }, seed); let t = 1000, load = true;
  const o = {
    room, got, snaps, now: () => t, auto: (on: boolean) => { load = on; },
    join: (c: number, token = 'token-' + c, paint = c - 1) => room.join(c, token, 'P' + c, paint, 0, t), say: (c: number, m: Parameters<KartRoom['message']>[1]) => room.message(c, m, t),
    go(ms: number, stop?: () => boolean) { for (const end = t + ms; t < end;) { t += 1000 / 60; if (load && room.s.phase === 'load') for (const c of room.conns.values()) if (c.online) room.message(c.id, { t: 'loaded', race: room.s.race }, t); room.tick(t); if (stop?.()) return true; } return false; },
    until: (p: KartPhase, ms: number) => o.go(ms, () => room.s.phase === p), start() { for (const c of room.conns.values()) o.say(c.id, { t: 'ready', on: true }); o.say([...room.conns.values()].find((c) => c.seat === room.s.host)!.id, { t: 'start' }); },
    ids: () => room.s.seats.map((q) => q.id), seat: (c: number) => room.seat(room.conns.get(c)?.seat ?? -1), errors: (c: number) => (got[c] ?? []).flatMap((m) => (m.t === 'error' ? [m.code] : [])),
  }; return o;
}
/** The race is cut short: everybody is put just before the last finish line. */
function shorten(room: KartRoom, but: number[] = []) { const w = room.world!; for (const k of w.karts) if (!but.includes(k.id)) k.lap = w.setup.laps - 1; }

describe('kart room: lobby', () => {
  it('six people fit, the seventh does not, colours stay different', () => { const g = table(); for (let i = 1; i <= 6; i++) expect(g.join(i, 'token-' + i, 0)).toBe(true); expect(g.join(7)).toBe(false); expect(new Set(g.room.s.seats.map((q) => q.paint)).size).toBe(6); expect(g.ids()).toEqual([1, 2, 3, 4, 5, 6]); });
  it('bots give way to people and swap colours with them; the colour of a person is taken', () => {
    const g = table(); g.join(1); g.say(1, { t: 'set', s: { fill: false } }); for (let i = 0; i < 7; i++) g.say(1, { t: 'bot', add: true }); expect(g.room.s.seats.length).toBe(6); expect(g.join(2, 'token-2', 0)).toBe(true); expect(g.room.s.seats.filter((q) => q.bot).length).toBe(4); expect(new Set(g.room.s.seats.map((q) => q.paint)).size).toBe(6);
    const b = g.room.s.seats.find((q) => q.bot)!; g.say(2, { t: 'seat', paint: b.paint, car: 4, name: '  Zoë<> ' }); expect(g.seat(2)).toMatchObject({ car: 4, name: 'Zoë' }); expect(new Set(g.room.s.seats.map((q) => q.paint)).size).toBe(6);
    g.say(2, { t: 'seat', paint: 0 }); expect(g.seat(2)!.paint).not.toBe(0); expect(g.got[2]!.some((m) => m.t === 'no')).toBe(true);
  });
  it('only the host decides, and only when everybody is ready', () => {
    const g = table(); g.join(1); g.join(2); g.say(2, { t: 'set', s: { races: 5 } }); g.say(2, { t: 'start' }); g.say(2, { t: 'kick', id: 1 }); expect(g.room.s).toMatchObject({ phase: 'lobby', settings: { races: 3 } }); expect(g.ids()).toEqual([1, 2]);
    g.say(1, { t: 'start' }); expect(g.room.s.phase).toBe('lobby'); expect(g.got[1]!.some((m) => m.t === 'no')).toBe(true); g.say(2, { t: 'ready', on: true }); g.say(1, { t: 'start' }); expect(g.room.s.phase).toBe('vote'); expect(g.room.s.seats.length).toBe(6);
  });
  it('the host moves on, a kicked person is out, a seat is kept for a minute', () => {
    const g = table(); g.join(1); g.join(2); g.join(3); g.go(50); g.room.drop(1, g.now()); expect(g.room.s.host).toBe(2); g.go(50_000); expect(g.ids()).toEqual([1, 2, 3]); g.join(9, 'token-1'); expect(g.seat(9)!.id).toBe(1); expect(g.room.s.host).toBe(2);
    g.say(2, { t: 'kick', id: 3 }); expect(g.errors(3)).toEqual(['kicked']); expect(g.ids()).toEqual([1, 2]); g.room.drop(9, g.now()); g.go(TIME.keep * 1000 + 200); expect(g.ids()).toEqual([2]); g.room.leave(2); expect(g.room.humans).toBe(0);
  });
  it('the same person in a second window takes the seat, the first window is told', () => { const g = table(); g.join(1); g.join(5, 'token-1'); expect(g.errors(1)).toEqual(['moved']); expect(g.ids()).toEqual([1]); g.room.drop(1, g.now()); expect(g.seat(5)!.online).toBe(true); });
});

describe('kart room: a cup', () => {
  it('three races with bots: votes, grids, points, results, lobby', () => {
    const g = table(4), { room } = g; g.join(1); g.join(2); g.start(); const total = new Map<number, number>(), tracks: string[] = [];
    for (let race = 1; race <= 3; race++) {
      expect(room.s).toMatchObject({ phase: 'vote', race }); if (race === 1) { g.say(1, { t: 'vote', track: TRACKS[1]!.id }); g.say(2, { t: 'vote', track: TRACKS[1]!.id }); expect(room.s.ends - g.now()).toBeLessThan(1500); }
      expect(g.until('load', 16_000)).toBe(true); tracks.push(room.s.track); expect([...room.s.grid].sort()).toEqual([1, 2, 3, 4, 5, 6]);
      if (race > 1) { const p = room.s.grid.map((id) => total.get(id)!); expect(p).toEqual([...p].sort((a, b) => a - b)); }
      expect(g.until('race', 2000)).toBe(true); expect(room.s.startAt).toBeGreaterThan(g.now()); g.go(9000); expect(room.world!.karts.some((k) => k.speed > 10)).toBe(true); shorten(room);
      expect(g.until('score', 120_000)).toBe(true); const r = room.s.results; expect(r.map((q) => q.place)).toEqual([1, 2, 3, 4, 5, 6]); expect(r.map((q) => q.points)).toEqual([...POINTS]); for (let i = 1; i < 6; i++) if (r[i]!.time && r[i - 1]!.time) expect(r[i]!.time).toBeGreaterThanOrEqual(r[i - 1]!.time); for (const q of r) total.set(q.id, (total.get(q.id) ?? 0) + q.points);
      expect(room.s.seats.every((q) => q.points === total.get(q.id))).toBe(true); g.go(TIME.score * 1000 + 100);
    }
    expect(tracks[0]).toBe(TRACKS[1]!.id); expect(room.s.phase).toBe('results'); const end = room.s.results; expect(end[0]!.points).toBe(Math.max(...total.values())); expect(end.map((q) => q.points)).toEqual([...total.values()].sort((a, b) => b - a)); expect(room.seat(end[0]!.id)!.wins).toBe(1);
    g.say(1, { t: 'next' }); g.go(50); expect(room.s).toMatchObject({ phase: 'lobby', race: 0 }); expect(g.ids()).toEqual([1, 2]);
  });
  it('a real race alone against bots, start to finish, with the limit after the first person', () => {
    const g = table(7), { room } = g; g.join(1); g.say(1, { t: 'set', s: { races: 1, track: TRACK } }); g.start(); expect(g.until('race', 3000)).toBe(true); expect(g.until('score', 400_000)).toBe(true);
    // Nobody drives, so a bot does. It gets a real time and the race ends without waiting for a person.
    const r = room.s.results; expect(r.every((q) => q.time > 0)).toBe(true); expect(r[0]!.best).toBeGreaterThan(600); expect(r[0]!.time).toBeLessThan(60 * 240); g.go(9200); expect(room.s.phase).toBe('results'); g.go(41_000); expect(room.s.phase).toBe('lobby');
  });
  it('when the first person is home, the others have half a minute; then bots get a time and people do not', () => {
    const g = table(3), { room } = g; g.join(1); g.join(2); g.say(1, { t: 'set', s: { races: 1, track: TRACK, bots: 0 } }); g.start(); g.until('race', 3000); let t = 0; const one = new Int8Array(128), gas = new Uint8Array(128);
    // Person 2 is there, but stands still. Person 1 is put before the line.
    const keep = () => { t = room.world!.tick + 5; if (t > 8) for (const c of [1, 2]) room.binary(c, packInput(t, 8, one, gas), g.now()); return false; };
    g.go(8000, keep); gas.fill(KEY.GAS); const k = room.world!.byId(1)!; k.done = room.world!.tick; g.go(600, keep); const left = room.s.ends - g.now(); expect(left).toBeGreaterThan(28_000); expect(left).toBeLessThanOrEqual(30_000); gas.fill(0);
    const was = room.s.ends; g.go(40_000, () => { keep(); return room.s.phase !== 'race'; }); expect(room.s.phase).toBe('score'); expect(Math.abs(g.now() - was)).toBeLessThan(40); for (const q of room.s.results) if (q.id === 2) expect(q.time).toBe(0); else expect(q.time).toBeGreaterThan(0);
  }, 30_000);
  it('loading waits for everybody, but not for ever', () => {
    const g = table(); g.auto(false); g.join(1); g.join(2); g.say(1, { t: 'set', s: { track: TRACK } }); g.start(); expect(g.room.s.phase).toBe('load'); g.say(1, { t: 'loaded', race: 1 }); g.go(5000); expect(g.room.s.phase).toBe('load'); expect(g.seat(1)!.ready).toBe(true); expect(g.seat(2)!.ready).toBe(false); g.go(15_200); expect(g.room.s.phase).toBe('race');
  });
});

describe('kart room: coming and going', () => {
  const phases: KartPhase[] = ['lobby', 'vote', 'load', 'race', 'score', 'results'];
  const at = (p: KartPhase) => { const g = table(11); g.join(1); g.join(2); g.go(30); if (p === 'lobby') return g; g.say(1, { t: 'set', s: { races: 1 } }); g.start(); if (p === 'load') g.auto(false); g.until(p === 'vote' || p === 'load' ? p : 'race', 30_000); if (p === 'race' || p === 'score' || p === 'results') { g.go(6000); if (p !== 'race') { shorten(g.room); g.until(p, 160_000); } } return g; };
  for (const p of phases) it(`${p}: a line breaks and comes back, a person leaves, another one joins`, () => {
    const g = at(p), { room } = g; expect(room.s.phase).toBe(p); const seat = g.seat(2)!.id; g.auto(true); room.drop(2, g.now()); g.go(200); expect(room.seat(seat)!.online).toBe(false); expect(g.join(22, 'token-2')).toBe(true); expect(g.seat(22)!.id).toBe(seat); expect(room.seat(seat)!.online).toBe(true); g.go(50);
    expect(g.got[22]!.map((m) => m.t).slice(0, 2)).toEqual(['welcome', 'state']); expect(g.join(3)).toBe(true); const late = p === 'load' || p === 'race' || p === 'score'; expect(g.seat(3)!.waiting).toBe(late && room.s.phase !== 'vote'); expect(room.s.seats.filter((q) => !q.bot).length).toBe(3);
    room.leave(1); expect(room.s.host).toBe(seat); g.go(100); expect(new Set(g.ids()).size).toBe(g.ids().length); if (late) expect(room.s.seats.length).toBeGreaterThanOrEqual(6);
    // Everything goes on, and in the end the two who stayed are in the lobby.
    if (room.s.phase === 'lobby') g.start(); g.go(500_000, () => { if (room.s.phase === 'race' && room.world!.tick === 900) shorten(room); return room.s.phase === 'results'; }); expect(room.s.phase).toBe('results'); expect(g.ids().every((id) => id <= 6 || room.seat(id)!.waiting)).toBe(true); g.go(41_000); expect(room.s.phase).toBe('lobby'); expect(room.s.seats.filter((q) => q.bot).length).toBe(0); expect(room.s.seats.length).toBe(2);
    expect([g.seat(22)!.id, g.seat(3)!.id].every((id) => id >= 1 && id <= 6)).toBe(true);
  }, 60_000);
  it('who leaves in the middle of a race and comes back drives the same kart again; who was thrown out does not', () => {
    const g = table(3), { room } = g; g.join(1); g.join(2); g.say(1, { t: 'set', s: { races: 3, track: TRACK } }); g.start(); g.until('race', 5000); g.go(9000); const id = g.seat(2)!.id, name = g.seat(2)!.name; room.leave(2); g.go(2000); expect(room.seat(id)!.bot).toBe(true);
    expect(g.join(22, 'token-2')).toBe(true); expect(g.seat(22)).toMatchObject({ id, name, bot: false, online: true, waiting: false }); expect(room.s.seats.length).toBe(6); const k = room.world!.byId(id)!; g.go(3000); expect(k.speed).toBeGreaterThan(8);
    const steer = new Int8Array(128).fill(-100), btn = new Uint8Array(128).fill(KEY.GAS); let n = 0; g.go(200, () => { room.binary(22, packInput(room.world!.tick + 4, 6, steer, btn), g.now()); return ++n > 10; }); expect(k.in).toBe(-100);
    g.say(1, { t: 'kick', id }); g.go(500); expect(room.seat(id)!.bot).toBe(true); g.join(23, 'token-2'); expect(g.seat(23)).toMatchObject({ waiting: true });
  }, 30_000);
  it('a watcher sees the race, gets a kart in the next one, and everybody has a number from 1 to 6', () => {
    const g = table(5), { room } = g; g.join(1); g.say(1, { t: 'set', s: { races: 3, track: TRACK } }); g.start(); g.until('race', 5000); g.go(3000); g.join(2); expect(g.seat(2)).toMatchObject({ waiting: true, id: 7 }); g.go(1000); expect(g.snaps[2]!.length).toBeGreaterThan(7); expect(g.snaps[2]!.length).toBeLessThan(13);
    shorten(room); g.until('load', 200_000); expect(room.s.race).toBe(2); expect(g.ids()).toEqual([1, 2, 3, 4, 5, 6]); expect(room.s.grid).toContain(g.seat(2)!.id); const w = g.got[2]!.filter((m) => m.t === 'welcome'); expect(w.at(-1)).toMatchObject({ me: g.seat(2)!.id });
  }, 30_000);
  it('a bot drives for whoever is gone and hands the wheel back with the first input', () => {
    const g = table(2), { room } = g; g.join(1); g.say(1, { t: 'set', s: { track: TRACK, fill: false, races: 1 } }); g.start(); g.until('race', 5000); g.go(11_000); const k = room.world!.byId(1)!; expect(k.speed).toBeGreaterThan(8);
    const steer = new Int8Array(128).fill(-100), btn = new Uint8Array(128).fill(KEY.BRAKE); let n = 0; g.go(200, () => { room.binary(1, packInput(room.world!.tick + 4, 6, steer, btn), g.now()); return ++n > 10; }); expect(k.in).toBe(-100); expect(k.btn).toBe(KEY.BRAKE); g.go(4000); expect(k.btn & KEY.BRAKE && k.in === -100).toBeFalsy();
  });
});

describe('kart room: clock and wire', () => {
  it('makes exactly 60 ticks a second, however uneven the timer is', () => {
    const { room } = table(); let t = 0; room.join(1, 'token-1', 'A', 0, 0, t); room.message(1, { t: 'set', s: { track: TRACK } }, t); room.message(1, { t: 'start' }, t); room.message(1, { t: 'loaded', race: 1 }, t); room.tick(t); const start = room.s.startAt; let seed = 5;
    while (t < start + 30_000) { seed = (seed * 16807) % 2147483647; t += 1 + (seed % 45); room.tick(t); if (t > start) { const due = Math.floor((t - start) / MS); expect(due - room.world!.tick).toBeGreaterThanOrEqual(0); expect(due - room.world!.tick).toBeLessThanOrEqual(1); } } expect(room.s.startAt).toBe(start);
    // A machine that slept for ten seconds moves the clock and does not race after it.
    const w = room.world!.tick; t += 10_000; room.tick(t); expect(room.world!.tick - w).toBeLessThan(10); expect(room.s.startAt).toBeGreaterThan(start + 9000);
  });
  it('inputs count at their tick; late presses are not lost; nobody writes into the far future or the past', () => {
    const g = table(9), { room } = g; g.join(1); g.say(1, { t: 'set', s: { track: TRACK, items: false } }); g.start(); g.until('race', 5000); const steer = new Int8Array(128), btn = new Uint8Array(128), k = () => room.world!.byId(1)!, tick = () => room.world!.tick;
    g.go(2000); const t = tick(); for (let i = 1; i <= 5; i++) { steer[(t + i) & 127] = 10 * i; btn[(t + i) & 127] = KEY.GAS; } room.binary(1, packInput(t + 5, 5, steer, btn), g.now()); for (let i = 1; i <= 5; i++) { g.go(17, () => tick() === t + i); expect(k().in).toBe(10 * i); } g.go(200); expect(k().in).toBe(50);
    const u = tick(); btn.fill(0); btn[(u - 3) & 127] = KEY.DRIFT; steer.fill(7); room.binary(1, packInput(u - 1, 4, steer, btn), g.now()); let pressed = 0; g.go(60, () => { if (k().btn & KEY.DRIFT) pressed++; return false; }); expect(pressed).toBe(1); expect(k().in).toBe(7);
    steer.fill(99); room.binary(1, packInput(tick() + 4000, 4, steer, btn), g.now()); room.binary(1, new Uint8Array(3), g.now()); g.go(300); expect(k().in).toBe(7);
  });
  it('packs inputs, events and the head without losing anything', () => {
    const steer = new Int8Array(64), btn = new Uint8Array(64); for (let i = 0; i < 64; i++) { steer[i] = i * 4 - 127; btn[i] = i & 31; } const out: number[][] = []; expect(readInput(packInput(70, 9, steer, btn), (...a) => out.push(a))).toBe(true); expect(out).toEqual(Array.from({ length: 9 }, (_, i) => [62 + i, steer[(62 + i) & 63], btn[(62 + i) & 63]])); expect(readInput(new Uint8Array([1, 0, 0, 0, 0, 1, 5, 5]), () => {})).toBe(false);
    const ev: Told[] = [{ tick: 498, e: { k: 'light', n: 2 } }, { tick: 499, e: { k: 'start', pid: 3, q: -1 } }, { tick: 499, e: { k: 'boost', pid: 2, by: 'draft' } }, { tick: 500, e: { k: 'hit', pid: 1, by: 6, what: 'comet' } }, { tick: 500, e: { k: 'blast', x: 1.5, y: -2, z: 300, r: 4, what: 'fire' } }, { tick: 500, e: { k: 'zap', pid: 2, to: 5 } }, { tick: 500, e: { k: 'boost', pid: 1, by: 'wheels' } }, { tick: 500, e: { k: 'scrape', pid: 2, side: -1, f: 0.5 } }, { tick: 500, e: { k: 'pins', pid: 6, n: 3, vx: -12.5, vz: 4 } }, { tick: 500, e: { k: 'loop', pid: 4 } }, { tick: 500, e: { k: 'go' } }, { tick: 500, e: { k: 'finish', pid: 5, place: 2, time: 70_000 } }, { tick: 490, e: { k: 'wall', pid: 4, x: 1, y: 2, z: 3, f: 0.5 } }];
    const b = packSnap(500, ev, new Uint8Array([1, 2, 3])); address(b, 300_000, -2.25); const s = readSnap(b)!; expect(s).toMatchObject({ tick: 500, used: 300_000, early: -2.25 }); expect(s.events).toEqual(ev); expect([...s.world]).toEqual([1, 2, 3]); address(b, 1, null); expect(readSnap(b)!.early).toBeNull(); expect(readSnap(new Uint8Array(5))).toBeNull();
  });
  it('sends a driver about 20 snapshots a second and tells each event once', () => {
    const g = table(6), { room } = g; g.join(1); g.say(1, { t: 'set', s: { track: TRACK } }); g.start(); g.until('race', 5000); g.go(1200); g.snaps[1] = []; g.go(9000); const s = g.snaps[1]!.map((b) => readSnap(b)!); expect(s.length).toBeGreaterThan(170); expect(s.length).toBeLessThan(185); const lights = s.flatMap((q) => q.events).filter((q) => q.e.k === 'light' || q.e.k === 'go'); expect(lights.map((q) => q.tick)).toEqual([60, 120, 180, GO_TICK]);
    expect(Math.max(...g.snaps[1]!.map((b) => b.length))).toBeLessThan(2000);
  });
});
