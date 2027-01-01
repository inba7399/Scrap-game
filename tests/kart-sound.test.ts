import { describe, expect, it } from 'vitest';
import { BAND } from '../client/src/kart/band.ts';
import { crash, cues, CUE_SOUNDS, due, hums } from '../client/src/kart/cues.ts';
import { average, bake, dB, hz, loudest, SR } from '../client/src/kart/dsp.ts';
import { Box, gearing, loop, LOOPS } from '../client/src/kart/motors.ts';
import { noise1, soundOf, SOUNDS } from '../client/src/kart/sounds.ts';
import { piece } from '../client/src/kart/synth.ts';
import { type Bar, barsOf, type Scene, Song, TAIL, TUNES } from '../client/src/kart/tunes.ts';
import { biting, hazardAt } from '../shared/kart/track.ts';
import { TRACKS } from '../shared/kart/tracks/index.ts';
import { CARS, ITEMS, type KartEvent } from '../shared/kart/types.ts';

// Nobody listens while the tests run, so they measure: loudness as an ear weighs it, peaks, clicks, pitch, and what is left of a sound on a small loudspeaker.
const peak = (a: Float32Array) => { let m = 0; for (const v of a) { if (!Number.isFinite(v)) return NaN; m = Math.max(m, Math.abs(v)); } return m; };
const jump = (a: Float32Array) => { let m = 0; for (let i = 1; i < a.length; i++) m = Math.max(m, Math.abs(a[i]! - a[i - 1]!)); return m; };
/** The same without everything below f, steeply: what a phone plays (f about 450), or a band around a warning. */
const over = (a: Float32Array, f: number) => { let o = a; for (let n = 0; n < 2; n++) { const q = Math.exp((-2 * Math.PI * f) / SR), b = new Float32Array(o.length); let y = 0, x0 = 0; for (let i = 0; i < o.length; i++) { y = q * (y + o[i]! - x0); x0 = o[i]!; b[i] = y; } o = b; } return o; };
/** Strength of one frequency. */
const tone = (a: Float32Array, f: number, i0: number, n: number) => { let c = 0, s = 0; for (let i = 0; i < n; i++) { const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n), p = (2 * Math.PI * f * i) / SR; c += a[i0 + i]! * w * Math.cos(p); s += a[i0 + i]! * w * Math.sin(p); } return Math.hypot(c, s) / n; };
const songs = () => [...(['menu', 'results', 'podium'] as Scene[]).map((n) => new Song(n)), ...TRACKS.map((t) => new Song('race', t.id))];

describe('kart sound', () => {
  const made = Object.fromEntries(Object.keys(SOUNDS).map((n) => [n, noise1(n)]));
  it('every noise is as loud as it was meant to be, short, and neither begins nor ends with a click', () => {
    for (const [n, a] of Object.entries(made)) { const [dur, loud] = SOUNDS[n]!, p = peak(a); expect(p, n).toBeLessThan(0.96); expect(dB(loudest(a)), n).toBeGreaterThan(loud - 0.8); expect(dB(loudest(a)), n).toBeLessThan(loud + 0.3); expect(dur, n).toBeLessThanOrEqual(3); expect(Math.abs(a[0]!), n).toBeLessThan(0.01); expect(Math.abs(a[a.length - 1]!), n).toBeLessThan(0.002); expect(peak(a.subarray(0, 8)), n).toBeLessThan(0.35 * p); }
  });
  it('a phone can play them: enough is left above 450 Hz', () => { for (const [n, a] of Object.entries(made)) expect(dB(loudest(over(a, 450))), n).toBeGreaterThan(dB(loudest(a)) - 13); });
  it('the same noise comes out the same each time', () => { for (const n of ['rocket', 'pins', 'rex:roar']) expect(noise1(n)).toEqual(made[n]); });
  it('the loops have no seam: the step over the end is not larger than the steps inside', () => {
    for (const key of [...CARS.flatMap((_, i) => [`engine:${i}:0`, `engine:${i}:1`]), ...Object.keys(LOOPS)]) { const a = loop(key); expect(peak(a), key).toBeLessThan(0.96); expect(Math.abs(a[0]! - a[a.length - 1]!), key).toBeLessThan(jump(a)); expect(dB(average(a)), key).toBeGreaterThan(-24); expect(dB(average(a)), key).toBeLessThan(-13); }
  });
  it('light cars rev higher than heavy ones, and all eight sound different', () => {
    // Each recording holds the same number of shots: a shorter one is a higher one.
    const len = CARS.map((_, i) => loop(`engine:${i}:1`).length), by = (w: (n: number) => boolean) => { const L = CARS.flatMap((c, i) => (w(c.weight) ? [len[i]!] : [])); return L.reduce((a, b) => a + b) / L.length; };
    expect(by((w) => w < 0)).toBeLessThan(by((w) => w > 0) * 0.8); expect(new Set(len).size).toBe(8);
  });
  it('the gearbox goes up through four gears and back, never beyond what the recordings can do', () => {
    const b = new Box(), seen = new Set<number>(); let was = -1, swaps = 0, last = 0, drops = 0; const go = (v: number, gas = true, free = false, boost = false) => { const shots = b.step(1 / 30, v, gas, free, boost), [fast, rate] = gearing(0, shots, was); if (fast !== was) swaps++; was = fast; seen.add(b.gear); if (shots < last - 6) drops++; last = shots; expect(rate).toBeGreaterThan(0.4); expect(rate).toBeLessThan(2.1); return shots; };
    for (let i = 0; i < 240; i++) go(i / 240); expect([...seen]).toEqual([0, 1, 2, 3]); expect(drops).toBeGreaterThan(3); expect(swaps).toBeLessThan(8); const high = go(1); for (let i = 0; i < 30; i++) go(1.25, true, false, true); expect(last).toBeGreaterThan(high); for (let i = 240; i >= 0; i--) go(i / 240, false); expect(b.gear).toBe(0);
    // At an even speed it does not hunt between two gears.
    for (const v of [0.27, 0.5, 0.77]) { for (let i = 0; i < 40; i++) go(v); const g = b.gear; for (let i = 0; i < 60; i++) { go(v + Math.sin(i) * 0.02); } const h = b.gear; for (let i = 0; i < 60; i++) { go(v + Math.sin(i) * 0.02); expect(b.gear).toBe(h); } expect(Math.abs(h - g)).toBeLessThanOrEqual(1); }
  });
  it('every event leads to a noise that exists, and what must be heard has the highest rank', () => {
    const at = { x: 0, y: 0, z: 0 }, ev: KartEvent[] = [{ k: 'light', n: 1 }, { k: 'go' }, ...[-1, 0, 1, 2].map((q) => ({ k: 'start' as const, pid: 1, q })), ...(['hop', 'land', 'trick', 'drift', 'rescue', 'fall', 'shieldup', 'shieldoff', 'gold', 'slip', 'loop'] as const).map((k) => ({ k, pid: 1 })), ...[0, 1, 2, 3].map((n) => ({ k: 'tier' as const, pid: 1, n })), ...(['drift', 'pad', 'wheels', 'turbo', 'trick', 'start', 'draft', 'gold'] as const).map((by) => ({ k: 'boost' as const, pid: 1, by })), { k: 'scrape', pid: 1, side: 1, f: 1 }, { k: 'pins', pid: 1, n: 0, vx: 1, vz: 1 }, { k: 'box', pid: 1, box: 0 }, ...Array.from({ length: ITEMS.length + 1 }, (_, item) => ({ k: 'use' as const, pid: 1, item })), { k: 'got', pid: 1, item: 2 }, { k: 'button', pid: 1, n: 10 }, { k: 'wall', pid: 1, ...at, f: 1 }, { k: 'bump', pid: 1, other: 2, f: 0.2 }, { k: 'bump', pid: 1, other: 0, f: 0.2 }, ...(['rocket', 'seeker', 'comet', 'slime', 'fire', 'zap', 'storm', 'gold', 'hazard', 'squash'] as const).map((what) => ({ k: 'hit' as const, pid: 1, by: 2, what })), ...(['rocket', 'comet', 'fire'] as const).map((what) => ({ k: 'blast' as const, ...at, r: 3, what })), { k: 'bounce', ...at }, { k: 'zap', pid: 1, to: 2 }, { k: 'zap', pid: 1, to: 0 }, { k: 'storm', pid: 1 }, { k: 'lap', pid: 1, lap: 1, time: 9 }, ...[1, 2, 6].map((place) => ({ k: 'finish' as const, pid: 1, place, time: 9 }))];
    const used = new Set<string>(['roll', 'beep', 'seam', 'up', 'down', 'best', 'lastlap', 'click', 'tick', 'no', 'pick', 'letter', 'back', ...CUE_SOUNDS, ...Array.from({ length: 8 }, (_, i) => 'emote:' + i)]);
    for (const e of ev) for (const mine of [true, false]) for (const score of [true, false]) { const q = soundOf(e, mine, score); if (q) { used.add(q.name); expect(SOUNDS[q.name], JSON.stringify(e)).toBeDefined(); expect(q.gain).toBeGreaterThan(0); expect(q.gain).toBeLessThanOrEqual(1); expect(q.rate).toBeGreaterThan(0.5); if (mine && !score && e.k === 'hit') expect(q.rank).toBe(3); } }
    expect(soundOf({ k: 'hit', pid: 1, by: 0, what: 'squash' }, true, false, 'crash:rex')!.name).toBe('crash:rex'); for (const n of used) expect(SOUNDS[n], n).toBeDefined(); expect(Object.keys(SOUNDS).filter((n) => !used.has(n))).toEqual([]);
    for (const n of ['light', 'go', 'beep', 'lastlap', 'bite:warn', 'rex:roar', 'storm', 'hit']) expect(SOUNDS[n]![1], n).toBeGreaterThanOrEqual(-11);
  });
});

describe('sounds of the moving things', () => {
  it('each one on every track has its sounds', () => { for (const t of TRACKS) for (const h of t.hazards ?? []) { const L = cues(h); for (const c of L) { expect(SOUNDS[c.name], c.name).toBeDefined(); expect(c.t).toBeGreaterThanOrEqual(0); expect(c.t).toBeLessThan(h.period); } if (h.kind !== 'pins') { expect(L.length, `${t.id} ${h.model}`).toBeGreaterThan(0); expect(SOUNDS[crash(h)], crash(h)).toBeDefined(); } const r = hums(h); if (r) expect(LOOPS[r]).toBeDefined(); } });
  it('each moment is met exactly once in a round, whatever the steps between two pictures', () => { for (const t of TRACKS) for (const h of t.hazards ?? []) for (const c of cues(h)) for (const step of [1, 2.3, 7.7]) { let n = 0, was = 1000; for (let k = was + step; k <= 1000 + h.period * 60 * 3; k += step) { const ago = due(h, c, was, k); if (ago >= 0) { n++; const s = (((k - ago) / 60 / h.period + (h.phase ?? 0)) % 1) * h.period; expect(Math.min(Math.abs(s - c.t), h.period - Math.abs(s - c.t))).toBeLessThan(0.001); } was = k; } expect(n, `${h.model} ${c.name} ${step}`).toBeGreaterThanOrEqual(2); expect(n).toBeLessThanOrEqual(3); } });
  it('the warning comes at least half a second before the bite, and the bite is heard when it bites', () => {
    let n = 0; for (const t of TRACKS) for (const h of t.hazards ?? []) { if (h.kind !== 'bite' && h.kind !== 'head') continue; n++; const L = cues(h), warn = L.find((c) => c.warn)!, snap = L.find((c) => !c.warn)!, tick = (s: number) => (s / h.period - (h.phase ?? 0)) * h.period * 60; let hurts = -1; for (let i = 0; i < h.period * 60; i++) { const k = tick(0) + i, on = h.kind === 'bite' ? biting(h, k) : hazardAt(h, k).b > 0.6; if (on) { hurts = i / 60; break; } } expect(hurts - warn.t).toBeGreaterThan(0.5); expect(Math.abs(snap.t + 0.05 - hurts), h.model).toBeLessThan(0.2); } expect(n).toBe(2);
  });
});

describe('kart music', () => {
  it('the instruments are in tune with each other', () => { for (const [n, v] of Object.entries(BAND)) { if (v.drum) continue; const low = ['bass', 'sbass', 'growl', 'chug', 'crunch'].includes(n); for (const midi of low ? [36, 42, 48] : [54, 60, 66, 72, 78]) { const f = hz(midi), a = bake(v.dur, v.loud, v.make(f)), from = 1400, len = Math.min(a.length - from - 200, Math.round(SR * 0.22)); let top = 0, cents = 0; for (let c = -60; c <= 60; c += 4) { let s = 0; for (const h of [1, 2, 3]) s += tone(a, h * f * 2 ** (c / 1200), from, len); if (s > top) { top = s; cents = c; } } expect(Math.abs(cents), `${n} at ${midi}`).toBeLessThanOrEqual(14); } } }, 30_000);
  it('what is written down can be played: signs, lengths and instruments', () => {
    for (const t of TRACKS) expect(TUNES[t.id], t.id).toBeDefined(); for (const [id, t] of Object.entries(TUNES)) { for (const g of Object.values(t.grooves)) { for (const p of [g.bass, ...(g.comp ?? []).map((c) => c[1])]) if (p) { expect([8, 12, 16], `${id} ${p}`).toContain(p.length); expect(p, id).toMatch(/^[r3456780axo_.-]+$/); } for (const c of g.comp ?? []) expect(BAND[c[0]], c[0]).toBeDefined(); } for (const d of [...Object.values(t.grooves).map((g) => g.drums), t.fill]) for (const [n, p] of Object.entries(d)) { expect(BAND[n]?.drum, n).toBe(true); expect([8, 12, 16], `${id} ${n}`).toContain(p.length); } expect(Object.keys(t.parts).sort().join('')).toBe([...new Set(t.form)].sort().join('')); for (const p of Object.values(t.parts)) { expect(t.grooves[p.g], p.g).toBeDefined(); expect(BAND[p.who!.split('+')[0]!], p.who).toBeDefined(); expect(p.tune!.split('|').length, `${id} ${p.tune}`).toBe(p.chords.split(' ').length); } }
  });
  it('the tunes fit their chords, can be sung, and no two are alike', () => {
    const heads = new Set<string>(); for (const s of songs()) { let fit = 0, n = 0, lo = 99, hi = -99, leaps = 0, was: number | null = null; for (let i = 0; i < s.bars.length; i++) { const { chords, notes } = s.score(i); for (const q of notes) { const c = chords[Math.min(chords.length - 1, Math.floor(q.at * chords.length + 1e-6))]!, own = [c.root, c.third, c.fifth, c.root + 10].map((v) => ((v % 12) + 12) % 12); if (q.beat) { n++; if (own.includes(((q.n % 12) + 12) % 12)) fit++; } lo = Math.min(lo, q.n); hi = Math.max(hi, q.n); if (was !== null && Math.abs(q.n - was) > 12) leaps++; was = q.n; } } expect(fit / n, s.id).toBeGreaterThan(0.8); expect(hi - lo, s.id).toBeLessThanOrEqual(29); expect(leaps, s.id).toBeLessThanOrEqual(4); heads.add(JSON.stringify(s.score(0).notes.map((q) => [q.n, q.at]))); } expect(heads.size).toBe(9);
  });
  it('every bar comes out whole, equally loud, without clipping, and its echo has died away at the end', () => {
    for (const s of songs()) { const L: number[] = []; for (let i = 0; i < s.bars.length; i += s.bars.length > 20 ? 3 : 1) { const b: Bar = s.render(i), n = Math.round(b.time * SR); expect(b.time).toBeCloseTo(240 / s.tune.bpm); expect(b.left.length).toBe(Math.round((b.time + TAIL) * SR)); for (const a of [b.left, b.right]) { expect(peak(a), `${s.id} ${i}`).toBeLessThan(0.98); expect(Math.abs(a[a.length - 1]!)).toBeLessThan(0.001); } L.push(dB((average(b.left, n) + average(b.right, n)) / 2)); } const mid = L.reduce((a, b) => a + b) / L.length; expect(mid, s.id).toBeGreaterThan(-21.5); expect(mid, s.id).toBeLessThan(-14.5); for (const l of L) expect(Math.abs(l - mid), s.id).toBeLessThan(5.5); }
  }, 60_000);
  it('the end runs into the beginning without a gap: laid end to end there is no silence and no click', () => {
    for (const s of songs()) { const N = barsOf(s.id in { menu: 1, results: 1, podium: 1 } ? (s.id as Scene) : 'race', s.id), step = Math.round(s.time * SR), o = new Float32Array(step * 2 + Math.round(TAIL * SR) + 8); expect(N).toBe(s.bars.length); [N - 2, N - 1, N].forEach((i, q) => { const b = s.render(i); b.left.forEach((v, j) => { const k = j + (q - 1) * step; if (k >= 0 && k < o.length) o[k]! += v; }); }); const seam = o.subarray(step - 1600, step + 1600), all = o.subarray(0, 2 * step); expect(average(seam), s.id).toBeGreaterThan(average(all) * 0.15); expect(Math.abs(o[step]! - o[step - 1]!), s.id).toBeLessThanOrEqual(jump(all)); }
  }, 60_000);
  it('music does not cover a warning, even at full music and half noises', () => {
    // Out of the player: music counts 1.35 * slider², noises 1.1 * slider², and a warning pushes the music down to half or less.
    const m = 1.35 * 1, n = 1.1 * 0.5; for (const s of songs().filter((q) => q.tune.key && TRACKS.some((t) => t.id === q.id))) { let top = 0; for (let i = 0; i < s.bars.length; i += 4) { const b = s.render(i); top = Math.max(top, average(over(b.left, 900))); } for (const w of ['beep', 'light', 'go', 'lastlap', 'bite:warn', 'rex:roar']) expect(dB(loudest(over(noise1(w), 900)) * n) - dB(top * m * 0.5), `${w} over ${s.id}`).toBeGreaterThan(3); }
  }, 60_000);
  it('pieces are found by their names, and a bar fits into a phone', () => { const b = piece('bar:race:bunk:3'), w = piece('bar:race:bunk:v1'), l = piece('loop:engine:2:1'), n = piece('rocket'); for (const q of [b, w]) { expect(q.time).toBeGreaterThan(1); expect(q.right!.length).toBe(q.left.length); expect(q.left.byteLength * 2).toBeLessThan(900_000); } expect(l.time + n.time).toBe(0); expect(l.right ?? n.right).toBeUndefined(); });
});
