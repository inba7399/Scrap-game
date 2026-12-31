import { describe, expect, it } from 'vitest';
import { BAND, bake, ENGINES, soundOf, SOUNDS, SQUEAL, SR, WIND } from '../client/src/kart/sounds.ts';
import { type Bar, Song, STYLES } from '../client/src/kart/tunes.ts';
import { TRACKS } from '../shared/kart/tracks/index.ts';
import { KARTS, type KartEvent } from '../shared/kart/types.ts';

const rms = (a: Float32Array, i0 = 0, i1 = a.length) => { let s = 0; for (let i = i0; i < i1; i++) s += a[i]! * a[i]!; return Math.sqrt(s / Math.max(1, i1 - i0)); }, sound = (a: Float32Array) => a.every((v) => Number.isFinite(v) && Math.abs(v) <= 1);
/** Strength of one frequency. */
const tone = (a: Float32Array, f: number, i0: number, n: number) => { let c = 0, s = 0; for (let i = 0; i < n; i++) { const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n), p = (2 * Math.PI * f * i) / SR; c += a[i0 + i]! * w * Math.cos(p); s += a[i0 + i]! * w * Math.sin(p); } return Math.hypot(c, s) / n; };

describe('kart sound', () => {
  it('every noise can be heard, is short, clean and ends quietly', () => { for (const [n, [dur, level, , make]] of Object.entries(SOUNDS)) { const a = bake(dur, make()); expect(sound(a), n).toBe(true); expect(rms(a), n).toBeGreaterThan(0.015); expect(dur, n).toBeLessThan(3); expect(level, n).toBeLessThan(0.8); expect(Math.abs(a[0]!), n).toBeLessThan(0.05); expect(rms(a, a.length - 60), n).toBeLessThan(0.05); } });
  it('there is an engine for each kart, and engines, tyres and wind have no seam', () => {
    expect(ENGINES.length).toBe(KARTS.length); for (const [i, a] of [...ENGINES.map((e) => e[3]()), SQUEAL(), WIND()].entries()) { expect(sound(a), 'loop ' + i).toBe(true); let step = 0; for (let j = 1; j < a.length; j++) step = Math.max(step, Math.abs(a[j]! - a[j - 1]!)); expect(Math.abs(a[0]! - a[a.length - 1]!), 'loop ' + i).toBeLessThanOrEqual(step); expect(rms(a), 'loop ' + i).toBeGreaterThan(0.04); }
  });
  it('every event leads to a noise that exists', () => {
    const at = { x: 0, y: 0, z: 0 }, ev: KartEvent[] = [{ k: 'light', n: 1 }, { k: 'go' }, ...[-1, 0, 1, 2].map((q) => ({ k: 'start' as const, pid: 1, q })), ...(['hop', 'land', 'trick', 'drift', 'rescue', 'fall', 'shieldup', 'shieldoff', 'gold', 'slip'] as const).map((k) => ({ k, pid: 1 })), ...[0, 1, 2, 3].map((n) => ({ k: 'tier' as const, pid: 1, n })), ...(['drift', 'pad', 'key', 'trick', 'start', 'draft', 'gold'] as const).map((by) => ({ k: 'boost' as const, pid: 1, by })), { k: 'box', pid: 1, box: 0 }, ...Array.from({ length: 13 }, (_, item) => ({ k: 'use' as const, pid: 1, item })), { k: 'got', pid: 1, item: 2 }, { k: 'button', pid: 1, n: 10 }, { k: 'wall', pid: 1, ...at, f: 1 }, { k: 'bump', pid: 1, other: 2, f: 0.2 }, ...(['rocket', 'seeker', 'comet', 'jam', 'bomb', 'zap', 'gold', 'hazard', 'squash'] as const).map((what) => ({ k: 'hit' as const, pid: 1, by: 2, what })), ...(['rocket', 'comet', 'bomb'] as const).map((what) => ({ k: 'blast' as const, ...at, r: 3, what })), { k: 'bounce', ...at }, { k: 'zap', pid: 1 }, { k: 'ink', pid: 1 }, { k: 'lap', pid: 1, lap: 1, time: 9 }, ...[1, 2, 6].map((place) => ({ k: 'finish' as const, pid: 1, place, time: 9 }))];
    for (const e of ev) for (const mine of [true, false]) for (const score of [true, false]) { const q = soundOf(e, mine, score); if (q) { expect(SOUNDS[q[0]], JSON.stringify(e)).toBeDefined(); expect(q[1]).toBeGreaterThan(0); expect(q[1]).toBeLessThanOrEqual(1); } }
    for (const n of ['click', 'tick', 'no', 'pick', 'letter', 'back', ...Array.from({ length: 8 }, (_, i) => 'emote:' + i)]) expect(SOUNDS[n], n).toBeDefined();
  });
});
describe('kart music', () => {
  it('the instruments are in tune with each other', () => {
    for (const [n, [dur, , , make]] of Object.entries(BAND)) { if (['kick', 'brush', 'snap', 'roll', 'shake', 'hi', 'lo', 'tri', 'spoon', 'pan', 'tick', 'tock', 'clank', 'cym'].includes(n)) continue; for (const midi of n === 'bass' ? [36, 42, 48] : [60, 66, 72, 78, 84]) { const f = 440 * 2 ** ((midi - 69) / 12), a = bake(dur, make(f)), len = Math.min(a.length - 1500, Math.round(SR * 0.3)); let top = 0, cents = 0; for (let c = -60; c <= 60; c += 4) { const v = tone(a, f * 2 ** (c / 1200), 1400, len); if (v > top) { top = v; cents = c; } } expect(Math.abs(cents), `${n} at ${midi}`).toBeLessThanOrEqual(12); } }
  });
  it('every track has a band, every bar comes out whole, and nothing is too loud or silent', () => {
    for (const t of TRACKS) expect(STYLES[t.id], t.id).toBeDefined();
    for (const s of [new Song('menu'), new Song('podium'), ...TRACKS.map((t) => new Song('race', t.id))]) {
      const cells = s.name === 'menu' ? 6 : 8; expect(s.bars.length % 4).toBe(0);
      for (let i = 0; i < s.bars.length; i++) { const b: Bar = s.render(i); expect(b.time).toBeCloseTo((cells * 30) / s.style.bpm); expect(b.left.every(Number.isFinite) && b.right.every(Number.isFinite)).toBe(true); const l = rms(b.left, 0, Math.round(b.time * SR)); expect(l, `${s.name} ${i}`).toBeGreaterThan(0.03); expect(l, `${s.name} ${i}`).toBeLessThan(0.45); }
    }
  }, 60_000);
});
