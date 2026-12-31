/** The noises of Patchwork Prix, worked out from formulas: no audio files. Each one is computed once into a short buffer,
 *  so playing it costs a phone almost nothing. Everything sounds like the world looks: wood, tin, string, cardboard, cork.
 *  No browser needed here; audio.ts plays them. */
import type { KartEvent } from '../../../shared/kart/types.ts';
export const SR = 28000;
const TAU = Math.PI * 2;
/** A sound as a function of the time in seconds, asked for one sample after the other. */
export type Wave = (t: number) => number;
type Mode = readonly [ratio: number, decay: number, level: number];
const noise = () => Math.random() * 2 - 1, k = (v: number): Wave => () => v, dec = (t: number, d: number) => Math.exp(-t / d);
/** Rises for `a` seconds, then dies away. */
const env = (t: number, a: number, d: number) => (t < a ? t / a : Math.exp(-(t - a) / d)), glide = (t: number, a: number, b: number, d: number) => b + (a - b) * Math.exp(-t / d);
/** On for `len` seconds with soft ends. */
const gate = (t: number, len: number, a = .008, r = .03) => (t < 0 || t > len + r ? 0 : Math.min(1, t / a) * (t > len ? 1 - (t - len) / r : 1));
const at = (t0: number, f: Wave): Wave => (t) => (t < t0 ? 0 : f(t - t0)), amp = (g: number, f: Wave): Wave => (t) => f(t) * g, mix = (...f: Wave[]): Wave => (t) => { let s = 0; for (const g of f) s += g(t); return s; };
const soft = (g: number, f: Wave): Wave => (t) => Math.tanh(f(t) * g);
type Shape = 'sin' | 'saw' | 'sq' | 'tri';
function osc(freq: Wave, shape: Shape = 'sin'): Wave { let p = 0; return (t) => { p += freq(t) / SR; p -= Math.floor(p); return shape === 'sin' ? Math.sin(p * TAU) : shape === 'saw' ? p * 2 - 1 : shape === 'sq' ? (p < .5 ? 1 : -1) : 1 - 4 * Math.abs(p - .5); }; }
/** Filter whose frequency may move. */
function filt(f: Wave, cut: Wave | number, kind: 'low' | 'band' | 'high', q = .8): Wave {
  let l = 0, b = 0; if (typeof cut === 'number') { const g = 2 * Math.sin(Math.PI * Math.min(cut, 4600) / SR); return (t) => { l += g * b; const h = f(t) - l - q * b; b += g * h; return kind === 'low' ? l : kind === 'band' ? b : h; }; }
  return (t) => { const g = 2 * Math.sin(Math.PI * Math.min(cut(t), 4600) / SR); l += g * b; const h = f(t) - l - q * b; b += g * h; return kind === 'low' ? l : kind === 'band' ? b : h; };
}
const hiss = (cut: Wave | number, kind: 'low' | 'band' | 'high', e: Wave, q = .8): Wave => { const f = filt(noise, cut, kind, q); return (t) => { const g = e(t); return g < 1e-4 && t > .02 ? 0 : f(t) * g; }; };
const thump = (a: number, b: number, d: number, d2 = d): Wave => { const o = osc((t) => glide(t, a, b, d2)); return (t) => (t > d * 9 ? 0 : o(t) * dec(t, d)); };
/** Something struck: a few tones, each a ringing filter, which is far cheaper than a sine. */
function hit(f: number, modes: readonly Mode[], stretch = 1): Wave {
  const n = modes.length, c = new Float64Array(n), r2 = new Float64Array(n), y1 = new Float64Array(n), y2 = new Float64Array(n), left = Math.max(...modes.map((m) => m[1])) * 5.5 * stretch;
  modes.forEach(([r, d, a], i) => { const w = (TAU * f * r) / SR, q = Math.exp(-1 / (d * stretch * SR)); if (w > 2.9) return; c[i] = 2 * q * Math.cos(w); r2[i] = q * q; y2[i] = (-a * Math.sin(w)) / q; });
  return (t) => { if (t > left) return 0; let s = 0; for (let i = 0; i < n; i++) { const y = c[i]! * y1[i]! - r2[i]! * y2[i]!; y2[i] = y1[i]!; y1[i] = y; s += y; } return s; };
}
const WOOD: Mode[] = [[1, .045, 1], [2.57, .025, .45], [4.9, .012, .3], [7.3, .007, .15]], HOLLOW: Mode[] = [[1, .05, 1], [1.62, .03, .5], [3.1, .012, .2]], TIN: Mode[] = [[1, .06, 1], [1.47, .05, .7], [2.09, .045, .6], [2.56, .03, .5], [3.9, .018, .4]];
const BELL: Mode[] = [[1, .3, 1], [2, .24, .4], [2.41, .2, .25], [3, .15, .25], [4.5, .08, .15]], GLASS: Mode[] = [[1, .4, 1], [2.32, .22, .25], [4.25, .1, .15]], TINE: Mode[] = [[1, .42, 1], [2.01, .2, .12], [6.27, .05, .16]], ROD: Mode[] = [[1, .3, 1], [2.02, .16, .25], [5.4, .05, .3], [8.9, .025, .15]];
/** Plucked string (Karplus and Strong): a burst of noise going round a delay line. */
function string(f: number, ring: number, bright: number): Wave {
  const n = Math.max(4, Math.floor(SR / f - .5)), frac = SR / f - .5 - n, line = Float32Array.from({ length: n + 1 }, noise), loss = Math.pow(.001, 1 / (f * ring)); let i = 0, last = 0;
  for (let r = 0; r < 3; r++) for (let j = 0, p = line[n]!; j <= n; j++) { p = line[j] = p + (line[j]! - p) * bright; }
  // The part of a sample that is left over is mixed in, so that high notes are in tune too.
  const m = n + 1; return (t) => { if (t > ring * 1.6) return 0; const a = line[i]!, b = line[(i + 1) % m]!, v = b + (a - b) * frac; line[i] = (last * .5 + v * .5) * loss; last = v; i = (i + 1) % m; return v; };
}
/** Humming into paper on a comb. */
function kazoo(freq: Wave, e: Wave): Wave {
  // Two humps of a mouth over a buzz, written out in one piece: this one is asked for a lot.
  const g1 = 2 * Math.sin(Math.PI * 1150 / SR), g2 = 2 * Math.sin(Math.PI * 2500 / SR); let p = 0, l1 = 0, b1 = 0, l2 = 0, b2 = 0, n = 0, w = 0;
  return (t) => { const g = e(t); if (g <= 0) return 0; if (n++ % 16 === 0) w = freq(t) * (1 + .012 * Math.sin(TAU * 6.1 * t)) / SR; p += w; if (p >= 1) p -= 1; const x = p * 2 - 1, y = x > .45 ? 1 : x < -.45 ? -1 : x * 2.2; l1 += g1 * b1; b1 += g1 * (y - l1 - .55 * b1); l2 += g2 * b2; b2 += g2 * (x - l2 - .5 * b2); return (b1 * .8 + b2 * .5 + Math.sin(p * TAU) * .35) * g; };
}
const whistle = (freq: Wave, e: Wave, breath = .12): Wave => { const a = osc(freq), n = filt(noise, (t) => freq(t), 'band', .3); return (t) => { const g = e(t); return g <= 0 ? 0 : (a(t) + n(t) * breath) * g; }; };
/** Dry cardboard: many small cracks. */
const crackle = (dens: number, cut: number, e: Wave): Wave => { let g = 0; const f = filt(() => noise() * g, cut, 'band', .9); return (t) => { const v = e(t); if (v < .003) return 0; g *= .985; if (Math.random() < (dens * v) / SR) g = .5 + Math.random() * .5; return f(t) * 1.6; }; };
/** A row of the same thing at several moments, first to last. len: how long each can be heard at most. */
const row = (times: number[], make: (i: number) => Wave, len = Infinity): Wave => { const on: [number, Wave][] = []; let n = 0; return (t) => { while (n < times.length && t >= times[n]!) { on.push([times[n]!, make(n)]); n++; } if (on.length && t - on[0]![0] > len) on.shift(); let s = 0; for (const [t0, f] of on) s += f(t - t0); return s; }; };
const semi = (n: number) => 2 ** (n / 12);

/** Computes a sound, takes the click off both ends and brings it to full level. */
export function bake(dur: number, f: Wave): Float32Array<ArrayBuffer> {
  const n = Math.round(dur * SR), o = new Float32Array(n); let peak = 1e-6;
  for (let i = 0; i < n; i++) { const v = f(i / SR) * Math.min(1, i / 16, (n - i) / 420); o[i] = v; if (Math.abs(v) > peak) peak = Math.abs(v); } for (let i = 0; i < n; i++) o[i]! /= peak; return o;
}
/** A piece without an end: blows run over the end into the beginning, the bed is blended with itself. */
function loop(dur: number, blows: [t: number, len: number, f: Wave][], bed?: Wave): Float32Array<ArrayBuffer> {
  const n = Math.round(dur * SR), o = new Float32Array(n), x = Math.round(Math.min(.08, dur / 4) * SR); let peak = 1e-6;
  if (bed) { const b = new Float32Array(n + x); for (let i = 0; i < n + x; i++) b[i] = bed(i / SR); for (let i = 0; i < n; i++) { const g = i < x ? i / x : 1; o[i] = b[i]! * Math.sqrt(g) + (i < x ? b[n + i]! * Math.sqrt(1 - g) : 0); } }
  for (const [t, len, f] of blows) { const i0 = Math.round(t * SR), m = Math.round(len * SR); for (let i = 0; i < m; i++) o[(i0 + i) % n]! += f(i / SR) * Math.min(1, i / 12, (m - i) / 200); }
  for (const v of o) peak = Math.max(peak, Math.abs(v)); for (let i = 0; i < n; i++) o[i]! /= peak; return o;
}

/* ---------- engines, in the order of KARTS: loudness, playing speed standing and flat out, sound ---------- */
const chuff = (g: number): Wave => mix(amp(g, hiss((t) => glide(t, 1500, 520, .05), 'band', (t) => env(t, .014, .05), .9)), amp(g * .8, thump(96, 60, .05)));
export const ENGINES: [level: number, slow: number, fast: number, make: () => Float32Array<ArrayBuffer>][] = [
  // Boiler Baron: steam, one heavy puff and three light ones, a pipe that rings along.
  [.27, .55, 1.85, () => loop(.8, [0, 1, 2, 3].map((i) => [i * .2, .19, chuff([1, .6, .8, .55][i]!)] as [number, number, Wave]).concat([[.02, .12, amp(.12, hit(740, TIN))], [.41, .12, amp(.08, hit(880, TIN))]]))],
  // Acorn Arrow: the spring of a wind-up toy running down through its teeth.
  [.3, .6, 1.95, () => { const h = osc(k(100), 'tri'), h2 = osc(k(150)); return loop(.4, Array.from({ length: 20 }, (_, i) => [i * .02, .018, amp(.3 + .16 * Math.sin(i * TAU / 20) + (i % 5 ? 0 : .2), hit(i % 2 ? 1500 : 1330, WOOD, .3))] as [number, number, Wave]), (t) => (h(t) * .22 + h2(t) * .15) * (.8 + .2 * Math.sin(TAU * 5 * t))); }],
  // Patch Wagon: loose boards.
  [.34, .55, 1.8, () => { const r = filt(noise, 150, 'low', .9); return loop(.9, ([[0, 330, 1], [.11, 470, .45], [.23, 392, .7], [.41, 300, .9], [.5, 523, .4], [.63, 415, .75], [.77, 350, .5]] as const).map(([t, f, g]) => [t, .16, amp(g, hit(f, WOOD, .8))] as [number, number, Wave]), (t) => r(t) * .9); }],
  // Tea Express: water on the boil and a kettle that begins to sing.
  [.21, .72, 1.3, () => { const a = osc((t) => 880 * (1 + .006 * Math.sin(TAU * 5 * t))), b = osc((t) => 1320 * (1 + .006 * Math.sin(TAU * 5 * t))), n = filt(noise, 1100, 'band', .5); return loop(1.2, Array.from({ length: 13 }, (_, i) => { const f = 260 + ((i * 97) % 220), o = osc((t) => f * (1 + 6 * t)); return [(i * .0923 + (i % 3) * .011) % 1.2, .07, (t: number) => o(t) * env(t, .008, .018) * .55] as [number, number, Wave]; }), (t) => a(t) * .34 * (.8 + .2 * Math.sin(TAU * 2.5 * t)) + b(t) * .07 + n(t) * .12); }],
  // Spool Racer: needle down, needle up.
  [.44, .6, 2, () => { const h = filt(osc(k(116.7), 'saw'), 380, 'low', .9); return loop(.6, Array.from({ length: 12 }, (_, i) => [i * .05 + (i % 2 ? -.008 : 0), .04, amp(i % 2 ? .5 : .85, hit(i % 2 ? 1750 : 1180, TIN, .28))] as [number, number, Wave]), (t) => h(t) * .3); }],
  // Clog Hopper: a small horse made of one wooden shoe.
  [.31, .62, 1.75, () => { const r = filt(noise, 120, 'low', .9); return loop(.88, ([[0, 620, 1], [.19, 505, .75], [.44, 640, .9], [.63, 490, .7]] as const).map(([t, f, g]) => [t, .15, amp(g, mix(hit(f, HOLLOW), amp(.3, thump(150, 90, .03))))] as [number, number, Wave]), (t) => r(t) * .5); }],
];
/** Tyres in a drift, and the wind in the ears. */
export const SQUEAL = () => { const a = osc((t) => 620 * (1 + .02 * Math.sin(TAU * 10 * t) + .008 * Math.sin(TAU * 20 * t)), 'tri'), n = filt(noise, 1250, 'band', .35), m = filt(noise, 640, 'band', .25); return loop(.8, [], (t) => a(t) * .22 * (.8 + .2 * Math.sin(TAU * 25 * t)) + n(t) * .3 + m(t) * .4); };
export const WIND = () => { const n = filt(noise, (t) => 420 + 130 * Math.sin(TAU * t / 1.6), 'band', .8), l = filt(noise, 230, 'low', .9); return loop(1.6, [], (t) => n(t) * .7 + l(t) * .5); };

/* ---------- effects: length, loudness, how much the pitch varies, sound ---------- */
const spring = (a: number, b: number, d: number, wob: number, rate: number): Wave => { const w: Wave = (t) => glide(t, a, b, d * .5) + Math.sin(TAU * rate * t) * wob * dec(t, d * 1.2), o = osc(w, 'tri'), o2 = osc((t) => w(t) * 2.01); return (t) => (o(t) + o2(t) * .3) * env(t, .004, d); };
const pluck = (f: number, ring = .35): Wave => { const s = string(f, ring, .4); return (t) => s(t) * Math.min(1, t / .002); }, tine = (f: number, g = 1): Wave => amp(g, mix(hit(f, TINE), amp(.12, hiss(3000, 'band', (t) => dec(t, .003)))));
/** A few notes one after the other on a toy trumpet made of paper: [semitones above, when, how long]. */
const toot = (base: number, notes: [number, number, number][]): Wave => mix(...notes.map(([s, t0, len]) => at(t0, kazoo((t) => base * semi(s) * (1 - .05 * dec(t, .02)), (t) => gate(t, len, .012, .05)))));
const boom = (deep: number, d: number): Wave => soft(1.9, mix(hiss((t) => glide(t, 2200, 110, d * .5), 'low', (t) => env(t, .003, d)), amp(1.1, thump(deep * 3.4, deep, d, d * .4)), amp(.7, crackle(260, 1500, (t) => dec(t, d * 1.4)))));
const VOICES: [number, number, number][][] = [[[0, 0, .1], [4, .12, .1], [7, .24, .2]], [[7, 0, .12], [4, .15, .12], [0, .3, .26]], [[0, 0, .07], [0, .1, .07], [7, .2, .24]], [[5, 0, .3]], [[0, 0, .08], [2, .09, .08], [4, .18, .08], [5, .27, .08], [7, .36, .2]], [[3, 0, .14], [2, .17, .14], [1, .34, .14], [0, .51, .34]], [[12, 0, .06], [7, .08, .06], [12, .16, .16]], [[0, 0, .16], [5, .18, .26]]];
export const SOUNDS: Record<string, [dur: number, level: number, spread: number, make: () => Wave]> = {
  // screens
  click: [.09, .4, .03, () => mix(hit(980, WOOD, .5), at(.022, amp(.6, hit(660, WOOD, .5))))], tick: [.05, .4, .03, () => hit(1500, WOOD, .3)], letter: [.09, .42, .08, () => mix(hit(760, WOOD, .5), amp(.4, hiss(2500, 'band', (t) => dec(t, .006))))], back: [.13, .36, .03, () => mix(hit(660, WOOD, .5), at(.05, amp(.8, hit(440, WOOD, .7))))],
  pick: [.6, .42, .01, () => row([0, .07, .14], (i) => pluck([392, 494, 659][i]!, .3))], no: [.32, .3, .01, () => { const a = filt(osc((t) => (t < .13 ? 165 : 139), 'saw'), 700, 'low', .8); return (t) => a(t) * (gate(t, .1) + gate(t - .13, .14)); }],
  ...Object.fromEntries(VOICES.map((v, i) => [`emote:${i}`, [.95, .32, .02, () => toot(i % 2 ? 330 : 392, v)]])),
  // start
  light: [.55, .5, 0, () => mix(tine(523), amp(.7, hit(520, WOOD)), amp(.3, tine(1046)))], go: [1.3, .62, 0, () => mix(row([0, 0, 0, .02], (i) => tine([1046, 1318, 1568, 2093][i]!, .7)), amp(.6, toot(523, [[0, 0, .5], [4, .01, .5], [7, .02, .5]])), amp(.5, hiss((t) => 3000 + 1500 * t, 'band', (t) => env(t, .01, .16))))],
  perfect: [.8, .4, 0, () => row([0, .05, .1, .15, .2], (i) => tine([1046, 1318, 1568, 2093, 2637][i]!, .8))], stall: [.6, .4, .03, () => { const o = osc((t) => 640 - 380 * t + 60 * Math.sin(TAU * 17 * t), 'tri'), n = filt(noise, 1300, 'band', .3); return (t) => (o(t) * .5 + n(t) * .4) * env(t, .02, .2); }],
  // driving
  hop: [.26, .34, .05, () => spring(210, 420, .07, 40, 24)], land: [.26, .36, .08, () => mix(thump(140, 62, .05), amp(.5, hiss(420, 'low', (t) => dec(t, .03))), at(.014, amp(.22, hit(420, WOOD))), at(.05, amp(.12, hit(610, WOOD))))],
  wall: [.32, .46, .08, () => mix(thump(170, 80, .045), amp(.8, hiss((t) => glide(t, 1500, 420, .03), 'low', (t) => dec(t, .04))), amp(.5, crackle(420, 1700, (t) => dec(t, .06))))], bump: [.28, .44, .08, () => mix(hit(290, WOOD, 1.2), amp(.5, hit(430, HOLLOW)), at(.03, amp(.3, spring(520, 380, .05, 60, 30))))],
  tier1: [.45, .3, 0, () => tine(784)], tier2: [.5, .34, 0, () => mix(tine(988), at(.045, tine(1318, .7)))], tier3: [.7, .38, 0, () => mix(tine(1175), at(.045, tine(1568, .8)), at(.09, tine(2349, .7)))],
  boost: [.62, .5, .04, () => mix(hiss((t) => 500 + 2600 * Math.min(1, t / .16), 'band', (t) => env(t, .05, .15), .5), amp(.35, row([0, .025, .048, .07, .091, .111, .13, .148, .165, .181, .196, .21], (i) => amp(1 - i * .05, hit(900 + i * 70, WOOD, .35)), .1)), amp(.5, thump(150, 70, .1)))],
  pad: [.62, .46, .03, () => { const o = osc((t) => 300 + 1100 * Math.min(1, t / .24), 'tri'); return mix((t) => o(t) * env(t, .02, .13) * .4, hiss((t) => 700 + 2800 * Math.min(1, t / .2), 'band', (t) => env(t, .06, .14), .45)); }],
  draft: [.7, .26, .05, () => hiss((t) => 500 + 1500 * Math.sin(Math.PI * Math.min(1, t / .6)), 'band', (t) => Math.sin(Math.PI * Math.min(1, t / .66)) ** 2, .5)], trick: [.6, .36, .02, () => mix(whistle((t) => 620 + 1300 * Math.min(1, t / .22) ** 1.5, (t) => gate(t, .2, .015, .08)), at(.24, tine(1568, .8)), at(.3, tine(2093, .6)))],
  slip: [.7, .42, .05, () => { const o = osc((t) => 900 - 520 * t + 160 * Math.sin(TAU * 7 * t), 'tri'), n = filt(noise, 1200, 'band', .3); return (t) => (o(t) * .55 + n(t) * .25) * env(t, .03, .24); }],
  fall: [1.1, .32, .02, () => whistle((t) => 1500 * Math.exp(-1.35 * t), (t) => gate(t, .95, .03, .12) * (.9 + .1 * Math.sin(TAU * 7 * t)))], rescue: [1, .5, .03, () => mix(row(Array.from({ length: 14 }, (_, i) => i * .062), (i) => amp(.7 + .3 * (i % 2), hit(560 + i * 18, WOOD, .4)), .11), amp(.25, whistle((t) => 500 + 420 * t, (t) => gate(t, .85, .1, .1))))],
  // boxes and things
  box: [.7, .46, .03, () => mix(crackle(900, 1500, (t) => dec(t, .06)), thump(220, 110, .04), row([.03, .09, .15], (i) => tine([1046, 1318, 1760][i]!, .55)))], roll: [1.36, .3, 0, () => row(Array.from({ length: 17 }, (_, i) => 1.24 * (i / 16) ** 1.35), (i) => mix(hit(880 * semi([0, 4, 7, 12, 7, 4][i % 6]!), WOOD, .4), amp(.35, hit(880 * semi([0, 4, 7, 12, 7, 4][i % 6]!), TINE, .2))), .47)],
  got: [.7, .44, 0, () => mix(tine(1318), at(.085, tine(1976)), amp(.4, hit(660, WOOD)))], button: [.32, .46, 0, () => mix(pluck(880, .22), amp(.35, hit(1760, WOOD, .4)))],
  key: [.5, .56, .04, () => row([0, .06, .11, .155, .195, .23, .26], (i) => mix(hit(740 + i * 60, WOOD, .5), amp(.3, hit(1500 + i * 90, TIN, .3))))],
  rocket: [.7, .5, .06, () => mix(amp(1.1, thump(620, 170, .035, .012)), hiss((t) => glide(t, 3600, 1100, .22), 'band', (t) => env(t, .03, .17), .6), amp(.3, crackle(500, 2600, (t) => dec(t, .2))))],
  seeker: [.85, .46, .04, () => mix(amp(1, thump(620, 170, .035, .012)), hiss((t) => glide(t, 3400, 1300, .25), 'band', (t) => env(t, .03, .17), .6), amp(.4, whistle((t) => 700 + 500 * t + 120 * Math.sin(TAU * 11 * t), (t) => gate(t - .06, .55, .04, .15), .2)))],
  comet: [1.2, .5, .03, () => mix(hiss((t) => 1800 + 1500 * t, 'high', (t) => env(t, .06, .28) * (.7 + .3 * Math.random())), amp(.6, whistle((t) => 520 + 1500 * Math.min(1, t / .9) ** 1.6, (t) => gate(t - .1, .85, .1, .15))))],
  jam: [.5, .5, .08, () => mix(hiss((t) => glide(t, 900, 260, .05), 'low', (t) => env(t, .006, .07)), row([0, .05, .11], (i) => { const o = osc((t) => 170 + i * 60 + 900 * t); return (t) => o(t) * env(t, .01, .035) * .9; }))],
  bomb: [.95, .4, .02, () => { return row(Array.from({ length: 52 }, (_, i) => (i >> 1) * .034 + (i % 2) * .001), (i) => amp(i > 43 ? .4 : .7, hit(i % 2 ? 2090 : 1660, BELL, .15)), .26); }],
  shield: [.75, .42, .02, () => mix(hit(1046, BELL), at(.06, amp(.8, hit(1568, BELL))), amp(.3, whistle((t) => 700 + 1500 * t, (t) => env(t, .12, .12))))], shieldoff: [.75, .5, .05, () => row([0, .07, .13, .21, .27, .32], (i) => amp(.85 ** i, hit(1318 * semi(-i * 2.4), TIN)))],
  gold: [1.3, .46, 0, () => mix(...[0, 4, 7, 12, 16, 19, 24].map((s, i) => at(i * .07, tine(784 * semi(s), .7))), amp(.45, toot(392, [[0, 0, .12], [4, .14, .12], [7, .28, .5]])))],
  zap: [.8, .62, .04, () => { const a = osc((t) => 104 + 10 * Math.sin(TAU * 29 * t), 'saw'), f = filt((t) => a(t) + noise() * .8, (t) => 1500 + 1600 * Math.abs(Math.sin(TAU * 19 * t)), 'band', .7); return mix((t) => f(t) * env(t, .005, .22) * (Math.sin(TAU * 41 * t) > -.3 ? 1 : .2), amp(.5, crackle(700, 3200, (t) => dec(t, .25)))); }],
  ink: [.75, .46, .05, () => mix(hiss((t) => glide(t, 1700, 320, .09), 'low', (t) => env(t, .02, .1)), row([.04, .13, .2, .3, .37, .5], (i) => { const o = osc((t) => 230 + ((i * 83) % 190) + 1500 * t); return (t) => o(t) * env(t, .008, .025) * .7; }))],
  bounce: [.14, .46, .1, () => mix(hit(700, HOLLOW, .7), amp(.6, thump(420, 210, .02)))], hit: [.9, .56, .04, () => { const o = osc((t) => (520 * Math.exp(-1.3 * t)) * (1 + .22 * Math.sin(TAU * 8.5 * t)), 'tri'); return mix(hit(260, WOOD, 1.5), thump(210, 70, .06), (t) => o(t) * env(t, .02, .3) * .45, at(.12, amp(.4, hit(620, TIN))), at(.3, amp(.25, hit(500, TIN)))); }],
  squash: [.8, .52, .03, () => { const a = filt(osc((t) => 340 - 190 * Math.min(1, t / .3), 'saw'), (t) => 1300 - 700 * t, 'low', .6), b = osc((t) => (340 - 190 * Math.min(1, t / .3)) * 1.5, 'saw'); return mix((t) => (a(t) + b(t) * .15) * gate(t, .34, .02, .2) * .6, thump(150, 60, .07), at(.5, amp(.4, hit(500, WOOD)))); }],
  gotcha: [.5, .34, .01, () => toot(523, [[0, 0, .07], [7, .1, .22]])], blast: [.9, .5, .07, () => boom(48, .2)], bigblast: [1.5, .56, .04, () => mix(boom(38, .3), row(Array.from({ length: 12 }, (_, i) => .18 + i * .07), (i) => amp(.16, hit(1500 + ((i * 733) % 1700), TINE, .25)), .6))],
  beep: [.09, .3, 0, () => hit(1318, TINE, .16)],
  // laps
  lap: [.9, .46, 0, () => mix(hit(784, BELL), at(.13, hit(1046, BELL)))], best: [1.1, .46, 0, () => mix(hit(784, BELL), at(.1, hit(988, BELL)), at(.2, hit(1318, BELL)), at(.3, tine(2637, .5)))],
  lastlap: [1.7, .6, 0, () => mix(toot(523, [[0, 0, .09], [0, .13, .09], [0, .26, .09], [4, .39, .24], [0, .68, .09], [4, .81, .09], [7, .94, .5]]), amp(.6, toot(392, [[0, .39, .24], [0, .94, .5]])), row([0, .13, .26, .39, .94], () => amp(.7, hiss(1900, 'band', (t) => dec(t, .035)))))],
  win: [2.9, .62, 0, () => mix(toot(523, [[0, 0, .12], [4, .16, .12], [7, .32, .12], [12, .48, .3], [9, .84, .14], [11, 1.02, .14], [12, 1.2, 1.1]]), amp(.6, toot(392, [[0, .48, .3], [5, .84, .3], [4, 1.2, 1.1]])), ...[0, 4, 7, 12, 16, 19, 24, 28].map((s, i) => at(1.2 + i * .06, tine(1046 * semi(s % 24), .5))), at(1.2, thump(120, 60, .2)))],
  good: [2.2, .55, 0, () => mix(toot(440, [[0, 0, .12], [4, .16, .12], [7, .32, .3], [5, .68, .14], [7, .86, .9]]), ...[0, 4, 7, 12].map((s, i) => at(.86 + i * .07, tine(880 * semi(s), .5))))], home: [1.7, .48, 0, () => mix(toot(392, [[4, 0, .16], [2, .2, .16], [0, .4, .16], [2, .6, .16], [0, .8, .6]]), at(.8, tine(784, .5)))],
};

/* ---------- instruments of the toy orchestra ---------- */
/** length; loudness; can be held; sound at a pitch. The drums have no pitch. */
export const BAND: Record<string, [dur: number, level: number, held: boolean, make: (f: number) => Wave]> = {
  box: [1.3, .5, false, (f) => tine(f)], piano: [1, .5, false, (f) => mix(hit(f, ROD), amp(.25, hit(330, WOOD, .4)))], glock: [1.1, .36, false, (f) => hit(f, BELL)],
  pizz: [.5, .62, false, (f) => { const s = string(f, .42, .36), b = osc(k(f)); return (t) => s(t) * dec(t, .22) + b(t) * .3 * env(t, .003, .06); }], bass: [.9, .8, false, (f) => { const s = string(f, .9, .24), b = osc(k(f)); return filt((t) => s(t) * dec(t, .4) + b(t) * .7 * env(t, .008, .2), 1100, 'low', 1); }],
  clar: [1.4, .46, true, (f) => { const p = osc((t) => f * (1 + (t > .22 ? .0035 * Math.sin(TAU * 5.2 * t) : 0) - .02 * dec(t, .02))), n = filt(noise, k(Math.min(4000, f * 3)), 'band', .4); return (t) => { const s = p(t), s3 = 3 * s - 4 * s * s * s, a = Math.min(1, t / .035); return (s + s3 * .42 * a + Math.tanh(s * 3) * .28 * a + n(t) * .05) * a * (.75 + .25 * dec(t, .5)); }; }],
  kazoo: [1.2, .34, true, (f) => kazoo((t) => f * (1 - .03 * dec(t, .025)), (t) => Math.min(1, t / .02) * (.8 + .2 * dec(t, .3)))], whistle: [1.2, .4, true, (f) => whistle((t) => f * (1 + (t > .15 ? .008 * Math.sin(TAU * 5.6 * t) : 0) - .04 * dec(t, .02)), (t) => Math.min(1, t / .03) * (.85 + .15 * dec(t, .3)))],
  glass: [1.6, .4, true, (f) => { const a = osc(k(f)), b = osc(k(f * 1.004)), c = osc(k(f * 2.0)); return (t) => (a(t) + b(t) * .7 + c(t) * .12) * Math.min(1, t / .05) * dec(t, .9); }], reed: [.8, .3, true, (f) => { const a = osc(k(f * .997), 'saw'), b = osc(k(f * 1.003), 'saw'); return filt((t) => (a(t) + b(t)) * Math.min(1, t / .025), 1500, 'low', .9); }],
  kick: [.26, .8, false, () => mix(thump(130, 56, .07, .025), amp(.12, hit(240, WOOD)))], brush: [.16, .34, false, () => hiss(2700, 'band', (t) => env(t, .02, .04), .9)], snap: [.2, .5, false, () => mix(hiss(2100, 'band', (t) => dec(t, .045), .9), amp(.4, thump(230, 170, .03)))], roll: [.2, .3, false, () => hiss(2400, 'band', (t) => env(t, .05, .05), .9)],
  shake: [.08, .3, false, () => hiss(4400, 'high', (t) => env(t, .008, .016))], hi: [.1, .4, false, () => hit(1150, WOOD, .7)], lo: [.12, .45, false, () => hit(760, WOOD, .8)], tri: [.9, .2, false, () => hit(3950, [[1, .3, 1], [1.49, .2, .6], [2.31, .1, .4]])], spoon: [.12, .34, false, () => mix(hit(1700, TIN, .4), at(.018, amp(.6, hit(1850, TIN, .4))))],
  pan: [.6, .26, false, () => hit(520, [[1, .16, 1], [1.83, .12, .6], [2.7, .08, .5], [4.1, .04, .3]])], tick: [.06, .4, false, () => hit(1650, WOOD, .35)], tock: [.08, .44, false, () => hit(1120, WOOD, .45)], clank: [.3, .3, false, () => hit(640, TIN, 1.2)], cym: [.9, .22, false, () => hiss(4300, 'high', (t) => env(t, .004, .22))],
};

/** Which noise belongs to an event: name, loudness, playing speed. null: none. `score`: the event was our doing to somebody else. */
export function soundOf(e: KartEvent, mine: boolean, score = false): [name: string, gain: number, rate: number] | null {
  switch (e.k) {
    case 'light': return ['light', .9, 1]; case 'go': return ['go', 1, 1];
    case 'start': return !mine ? null : e.q === 2 ? ['perfect', 1, 1] : e.q < 0 ? ['stall', 1, 1] : e.q ? ['pad', .6, 1] : null;
    case 'hop': return ['hop', mine ? .8 : .4, 1]; case 'land': return ['land', mine ? .8 : .4, 1]; case 'trick': case 'rescue': case 'fall': case 'shieldoff': case 'slip': case 'gold': return [e.k, 1, 1]; case 'shieldup': return ['shield', mine ? 1 : .6, 1];
    case 'drift': return null; case 'tier': return mine && e.n > 0 ? [`tier${Math.min(3, e.n)}`, 1, 1] : null;
    case 'boost': return e.by === 'gold' ? null : e.by === 'pad' ? ['pad', 1, 1] : e.by === 'draft' ? (mine ? ['draft', 1, 1] : null) : ['boost', e.by === 'trick' ? .8 : 1, 1];
    case 'box': return ['box', mine ? 1 : .5, 1]; case 'got': return mine ? ['got', 1, 1] : null; case 'button': return mine ? ['button', 1, 1 + Math.min(10, e.n) * .045] : null;
    case 'use': { const n = ['', 'key', 'key', 'rocket', 'rocket', 'seeker', 'comet', 'jam', 'bomb'][e.item]; return n ? [n, 1, 1] : null; }
    case 'wall': return ['wall', .25 + .75 * Math.min(1, e.f), 1]; case 'bump': return ['bump', .3 + .7 * Math.min(1, e.f), 1];
    case 'hit': return score ? ['gotcha', 1, 1] : e.what === 'zap' ? null : e.what === 'jam' ? ['slip', 1, 1] : e.what === 'squash' ? ['squash', 1, 1] : ['hit', 1, 1];
    case 'blast': return e.what === 'comet' ? ['bigblast', 1, 1] : ['blast', e.what === 'bomb' ? 1 : .75, e.what === 'bomb' ? .85 : 1.1]; case 'bounce': return ['bounce', .8, 1]; case 'zap': case 'ink': return [e.k, 1, 1];
    case 'lap': return mine ? ['lap', 1, 1] : null; case 'finish': return mine ? [e.place === 1 ? 'win' : e.place <= 3 ? 'good' : 'home', 1, 1] : null;
  }
}
