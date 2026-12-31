import { describe, expect, it } from 'vitest';
import { MS_PER_TICK } from '../shared/const.ts';
import { levelById } from '../shared/levels.ts';
import { packInput, readInput, readSnap, type ClientMsg } from '../shared/protocol.ts';
import type { Room } from '../shared/room.ts';
import { make } from './match.ts';

describe('room', () => {
  it('six people fit, the seventh does not, and characters stay different', () => {
    const { room } = make();
    for (let i = 1; i <= 6; i++) expect(room.join(i, 't' + i, 'P' + i, 0, 0)).toBe(true);
    expect(room.join(7, 't7', 'P7', 0, 0)).toBe(false); expect(new Set(room.s.seats.map((q) => q.ch)).size).toBe(6);
  });
  it('two controllers can share one device', () => { const { room } = make(); room.join(1, 'a', 'A', 0, 0); room.message(1, { t: 'seat', name: 'B', ch: 0 }, 0); expect(room.conns.get(1)!.mine).toEqual([1, 2]); });
  it('a player cannot act for someone else', () => { const { room } = make(); room.join(1, 'a', 'A', 0, 0); room.join(2, 'b', 'B', 1, 0); room.message(2, { t: 'who', id: 1, name: 'Hacked' }, 0); room.message(2, { t: 'start' }, 0); expect(room.s.seats[0]!.name).toBe('A'); expect(room.s.phase).toBe('lobby'); });
  it('keeps the seat of a phone that lost its connection', () => {
    const { room, go, now } = make(); room.join(1, 'a', 'A', 0, 0); room.join(2, 'b', 'B', 1, 0); go(100); room.drop(1, now()); expect(room.s.host).toBe(2);
    go(5000); room.join(9, 'a', 'A', 0, now()); expect(room.s.seats.length).toBe(2); expect(room.conns.get(9)!.mine).toEqual([1]); expect(room.s.seats[0]!.online).toBe(true);
    room.drop(9, now()); go(31_000); expect(room.s.seats.length).toBe(1);
  });
  it('plays a round: draft, build, race with real input, score', () => {
    const { room, go, until, now, snaps, got } = make(); room.join(1, 'a', 'A', 1, 0); room.join(2, 'b', 'B', 2, 0);
    room.message(1, { t: 'set', s: { level: 'freight', length: 'short' } }, 0); room.message(2, { t: 'ready', id: 2, on: true }, 0); room.message(1, { t: 'start' }, now());
    expect(room.s.phase).toBe('draft'); expect(room.s.draft.length).toBe(4);
    go(1500); room.message(1, { t: 'draft', id: 1, slot: 0 }, now()); room.message(2, { t: 'draft', id: 2, slot: 0 }, now()); expect(room.s.hands[2]).toBeUndefined();
    room.message(2, { t: 'draft', id: 2, slot: 1 }, now()); expect(until((s) => s.phase === 'build', 2000)).toBe(true);
    const lv = levelById('freight'); room.message(1, { t: 'place', id: 1, gx: lv.start.x, gy: lv.start.y, o: 0 }, now()); expect(room.s.placed.length).toBe(0); expect(got[1]!.some((m) => m.t === 'no')).toBe(true);
    for (const id of [1, 2]) while (room.s.hands[id]?.left) for (let x = 9; x < 40 && room.s.hands[id]!.left; x++) room.message(id, { t: 'place', id, gx: x, gy: 13 + id * 2, o: 0 }, now());
    expect(until((s) => s.phase === 'run', 6000)).toBe(true);
    let t = 0; go(3000, () => { if (room.s.phase !== 'run') return; const b = packInput(1, t, [{ mx: 127, my: 0, btn: 0 }]); expect(readInput(b)!.tick).toBe(t); room.binary(1, b); room.binary(2, packInput(1, t, [{ mx: -127, my: 0, btn: 0 }])); t++; });
    const last = readSnap(snaps.at(-1)!); expect(last.all.length).toBe(2); expect(got[2]!.some((m) => m.t === 'ev' && m.e.some((e) => e.k === 'die' && e.pid === 1 && e.cause === 'fall'))).toBe(true);
    room.message(2, { t: 'giveup', id: 2 }, now()); expect(until((s) => s.phase === 'score', 3000)).toBe(true); expect(room.s.awards.map((a) => a.kind)).toEqual(['brave']);
    expect(until((s) => s.phase === 'draft', 12_000)).toBe(true); expect(room.s.round).toBe(2);
  });
  it('a late input still counts at the time it was pressed', () => {
    const { room, go, until } = make(); room.join(1, 'a', 'A', 1, 0); room.message(1, { t: 'set', s: { level: 'rustworks' } }, 0); room.message(1, { t: 'start' }, 1000); until((s) => s.phase === 'run', 90_000);
    go(600); const frames = Array.from({ length: 30 }, () => ({ mx: 127, my: 0, btn: 0 })); room.binary(1, packInput(1, 0, frames)); go(20);
    const own = readSnap(packed(room)).own[0]!; expect(own.tick).toBe(30); expect(own.x).toBeGreaterThan(5);
    function packed(r: Room) { let b!: Uint8Array; (r as unknown as { send: (c: number, d: unknown) => void }).send = (_c, d) => { if (typeof d !== 'string') b = d as Uint8Array; }; go(60); return b; }
  });
});

describe('bombs', () => {
  it('turn up when nobody finished, blow a part up and tell everybody', () => {
    const { room, until, now, got } = make(3); room.join(1, 'a', 'A', 1, 0); room.message(1, { t: 'set', s: { level: 'freight', length: 'long' } }, 0); room.message(1, { t: 'start' }, now());
    let seen = false;
    for (let round = 1; round <= 5 && !seen; round++) {
      expect(until((s) => s.phase === 'draft' && s.round === round, 200_000)).toBe(true); until((s) => now() > s.opens[1]! + 50, 5000);
      const slot = room.s.draft.findIndex((d) => d.type === 'bomb' || d.type === 'bigbomb'); if (round === 1) expect(slot).toBe(-1); if (room.s.placed.length > 2) expect(slot).toBeGreaterThanOrEqual(0);
      const solid = room.s.draft.findIndex((d) => d.type !== 'coin' && d.type !== 'grate' && d.type !== 'dish'); room.message(1, { t: 'draft', id: 1, slot: slot >= 0 ? slot : Math.max(0, solid) }, now()); expect(until((s) => s.phase === 'build', 20_000)).toBe(true);
      if (slot >= 0) {
        const n = room.s.placed.length, q = room.s.placed[0]!, f = room.s.hands[1]!.type; room.message(1, { t: 'place', id: 1, gx: f === 'bomb' ? q.gx : Math.max(0, q.gx - 1), gy: f === 'bomb' ? q.gy : Math.max(0, q.gy - 1), o: 0 }, now());
        expect(room.s.placed.length).toBeLessThan(n); expect(room.s.placed.some((p) => p.id === q.id)).toBe(false); expect(room.s.hands[1]!.left).toBe(0); const m = got[1]!.find((x) => x.t === 'boom'); expect(m && m.t === 'boom' && m.gone.includes(q.id)).toBe(true); seen = true; break;
      }
      for (let y = 8; y < 20 && room.s.hands[1]!.left; y++) for (let x = 9; x < 50 && room.s.hands[1]!.left; x += 3) room.message(1, { t: 'place', id: 1, gx: x, gy: y, o: 0 }, now());
      expect(until((s) => s.phase === 'run', 60_000)).toBe(true); room.message(1, { t: 'giveup', id: 1 }, now());
    }
    expect(seen).toBe(true);
  });
});

describe('strangers', () => {
  it('nonsense settings, names and messages change nothing', () => {
    const { room } = make(); room.join(1, 'a', '<b>'.repeat(20), 999, 0); const send = (m: unknown) => { try { room.message(1, m as ClientMsg, 0); } catch { /* the server ignores a broken message */ } };
    for (const v of ['__proto__', 'constructor', '', 7, null]) send({ t: 'set', s: { length: v, level: v } });
    send({ t: 'place', id: 1, gx: 1e99, gy: null, o: 'x' }); send({ t: 'draft', id: 1, slot: -5 }); send({ t: 'set', s: null }); send(null);
    expect(room.s.settings).toMatchObject({ length: 'normal', level: 'vote' }); expect(room.s.phase).toBe('lobby'); expect(room.s.seats[0]!.name).not.toMatch(/[<>]/); expect(room.s.seats[0]!.name.length).toBeLessThanOrEqual(14);
  });
});
