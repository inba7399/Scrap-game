import { describe, expect, it } from 'vitest';
import { BAND, bake, cardMood, line, piece, SOUNDS, soundOf, SR } from '../client/src/business/noises.ts';
import { CHANCE, COMMUNITY } from '../shared/business/cards.ts';
import type { GameEvent } from '../shared/business/types.ts';

const rms = (a: Float32Array, i0 = 0, i1 = a.length) => { let s = 0; for (let i = i0; i < i1; i++) s += a[i]! * a[i]!; return Math.sqrt(s / Math.max(1, i1 - i0)); };
/** Strength of one frequency. */
const tone = (a: Float32Array, f: number, i0: number, n: number) => { let c = 0, s = 0; for (let i = 0; i < n; i++) { const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n), p = (2 * Math.PI * f * i) / SR; c += a[i0 + i]! * w * Math.cos(p); s += a[i0 + i]! * w * Math.sin(p); } return Math.hypot(c, s) / n; };

describe('business sound', () => {
  it('every noise can be heard, is short, clean and ends quietly', () => { for (const [n, [dur, level, , make]] of Object.entries(SOUNDS)) { const a = bake(dur, make()); expect(a.every((v) => Number.isFinite(v) && Math.abs(v) <= 1), n).toBe(true); expect(rms(a), n).toBeGreaterThan(0.03); expect(dur, n).toBeLessThan(3.5); expect(level, n).toBeLessThan(0.7); expect(Math.abs(a[0]!), n).toBeLessThan(0.05); expect(rms(a, a.length - 60), n).toBeLessThan(0.03); } });
  it('every event leads to a noise that exists', () => {
    const o = { from: 1, to: 2, give: [], get: [], cash: 1 }, ev: GameEvent[] = [{ k: 'dice', id: 1, a: 1, b: 2, why: 'move' }, { k: 'dice', id: 1, a: 1, b: 2, why: 'order' }, { k: 'first', id: 1 }, { k: 'turn', id: 1 }, { k: 'move', id: 1, from: 0, to: 3, steps: 3, straight: false }, { k: 'move', id: 1, from: 0, to: 10, steps: 10, straight: true }, { k: 'pay', from: 1, to: 2, amount: 100, why: 'club' }, { k: 'pay', from: 1, to: 2, amount: 5000, why: 'rent' }, { k: 'pay', from: 0, to: 1, amount: 2000, why: 'go' }, { k: 'offer4', id: 1, deed: 1 }, { k: 'deed', deed: 1, from: 0, to: 1, why: 'price' }, { k: 'deed', deed: 1, from: 0, to: 1, why: 'auction' }, { k: 'auction', deed: 1 }, { k: 'bid', id: 1, to: 100 }, { k: 'fold', id: 1 }, { k: 'unsold', deed: 1 }, { k: 'card', id: 1, deck: 'chance', n: 3 }, { k: 'jail', id: 1 }, { k: 'free', id: 1, how: 'fine' }, { k: 'build', id: 1, deed: 1, houses: 1 }, { k: 'build', id: 1, deed: 1, houses: 4 }, { k: 'unbuild', id: 1, deed: 1, houses: 0 }, { k: 'mortgage', id: 1, deed: 1, on: true }, { k: 'offer', offer: o }, { k: 'answer', offer: o, yes: true }, { k: 'answer', offer: o, yes: false }, { k: 'debt', id: 1, to: 2, amount: 100 }, { k: 'bankrupt', id: 1, to: 2 }, { k: 'over', id: 1 }];
    const silent: string[] = []; for (const e of ev) for (const mine of [true, false]) { const q = soundOf(e, mine); if (!q) { if (mine) silent.push(e.k); continue; } expect(SOUNDS[q[0]], JSON.stringify(e)).toBeDefined(); expect(q[1]).toBeGreaterThan(0); expect(q[1]).toBeLessThanOrEqual(1); expect(-q[2]).toBeLessThan(SOUNDS[q[0]]![0]); } expect(silent).toEqual(['move']); // the table itself asks for every hop
    for (const n of ['click', 'tick', 'no', 'pick', 'letter', 'back', 'step', 'join', ...Array.from({ length: 8 }, (_, i) => 'emote:' + i)]) expect(SOUNDS[n], n).toBeDefined();
  });
  it('a good card sounds good, a bad one bad', () => { for (const [deck, list] of [['chance', CHANCE], ['community', COMMUNITY]] as const) list.forEach((c, n) => { if (c.cash) expect(cardMood(deck, n), `${deck} ${n}`).toBe(c.cash > 0 ? 'good' : 'bad'); if (c.jail) expect(cardMood(deck, n)).toBe('bad'); }); });
  it('the strings are in tune with each other', () => {
    for (const n of ['sitar', 'santoor', 'flute', 'drone']) for (const midi of n === 'drone' ? [39, 45, 51] : [57, 63, 69, 75]) { const f = 440 * 2 ** ((midi - 69) / 12), a = bake(BAND[n]![0], BAND[n]![3](f)); let top = 0, cents = 0; for (let c = -60; c <= 60; c += 4) { const v = tone(a, f * 2 ** (c / 1200), 2800, 12_000); if (v > top) { top = v; cents = c; } } expect(Math.abs(cents), `${n} at ${midi}`).toBeLessThanOrEqual(8); }
  });
  it('the tune goes on without an end, never too loud or silent, and is not the same the second time', () => {
    const time = line(0, 7).time; for (const n of [0, 1, 2, 3, 4, 5, 8, 10, 13, 15, 16, 18, 20, 24, 25, 65, 1000]) { const b = line(n, 7), l = rms(b.left, 0, Math.round(time * SR)); expect(b.time).toBe(time); expect(b.left.every((v) => Number.isFinite(v) && Math.abs(v) < 1) && b.right.every((v) => Number.isFinite(v) && Math.abs(v) < 1)).toBe(true); expect(l, 'line ' + n).toBeGreaterThan(0.02); expect(l, 'line ' + n).toBeLessThan(0.3); expect(rms(b.left, b.left.length - 200)).toBeLessThan(0.01); }
    const p = piece('line:3:7'), q = line(28, 7); expect(p.right!.length).toBe(p.left.length); let d = 0; for (let i = 0; i < p.left.length; i++) d += Math.abs(p.left[i]! - q.left[i]!); expect(d / p.left.length).toBeGreaterThan(0.005);
  });
});
