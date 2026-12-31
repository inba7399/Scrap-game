/** Every sound of Indian Business, worked out from formulas: no audio files. A noise or a line of music is computed once into a buffer,
 *  so that playing it costs a phone almost nothing. It sounds like the table looks: wood, paper, brass, plucked strings and a small tabla.
 *  No browser needed here; audio.ts plays it, noises.worker.ts computes it beside the page. The tune is our own. */
import { Rng } from '../../../shared/rng.ts';
import { lasts } from '../../../shared/business/pace.ts';
import type { GameEvent } from '../../../shared/business/types.ts';
export const SR = 28000;
const TAU = Math.PI * 2;
/** A sound as a function of the time in seconds, asked for one sample after the other. */
export type Wave = (t: number) => number;
type Mode = readonly [ratio: number, decay: number, level: number];

/* ---------- the workshop ---------- */
const noise = () => Math.random() * 2 - 1, dec = (t: number, d: number) => Math.exp(-t / d);
/** Rises for `a` seconds, then dies away. */
const env = (t: number, a: number, d: number) => (t < 0 ? 0 : t < a ? t / a : Math.exp(-(t - a) / d)), glide = (t: number, a: number, b: number, d: number) => b + (a - b) * Math.exp(-t / d);
/** On for `len` seconds with soft ends. */
const gate = (t: number, len: number, a = .008, r = .03) => (t < 0 || t > len + r ? 0 : Math.min(1, t / a) * (t > len ? 1 - (t - len) / r : 1));
const at = (t0: number, f: Wave): Wave => (t) => (t < t0 ? 0 : f(t - t0)), amp = (g: number, f: Wave): Wave => (t) => f(t) * g, mix = (...f: Wave[]): Wave => (t) => { let s = 0; for (const g of f) s += g(t); return s; };
function osc(freq: Wave, shape: 'sin' | 'saw' | 'tri' = 'sin'): Wave { let p = 0; return (t) => { p += freq(t) / SR; p -= Math.floor(p); return shape === 'sin' ? Math.sin(p * TAU) : shape === 'saw' ? p * 2 - 1 : 1 - 4 * Math.abs(p - .5); }; }
/** Filter whose frequency may move. */
function filt(f: Wave, cut: Wave | number, kind: 'low' | 'band' | 'high', q = .8): Wave {
  let l = 0, b = 0; const of = typeof cut === 'number' ? null : cut; let g = of ? 0 : 2 * Math.sin(Math.PI * Math.min(cut as number, 4600) / SR);
  return (t) => { if (of) g = 2 * Math.sin(Math.PI * Math.min(of(t), 4600) / SR); l += g * b; const h = f(t) - l - q * b; b += g * h; return kind === 'low' ? l : kind === 'band' ? b : h; };
}
const hiss = (cut: Wave | number, kind: 'low' | 'band' | 'high', e: Wave, q = .8): Wave => { const f = filt(noise, cut, kind, q); return (t) => { const g = e(t); return g < 1e-4 && t > .02 ? 0 : f(t) * g; }; };
const thump = (a: number, b: number, d: number, d2 = d): Wave => { const o = osc((t) => glide(t, a, b, d2)); return (t) => (t > d * 9 ? 0 : o(t) * dec(t, d)); };
/** Something struck: a few tones, each a ringing filter, which is far cheaper than a sine. */
function hit(f: number, modes: readonly Mode[], stretch = 1): Wave {
  const n = modes.length, c = new Float64Array(n), r2 = new Float64Array(n), y1 = new Float64Array(n), y2 = new Float64Array(n), left = Math.max(...modes.map((m) => m[1])) * 5.5 * stretch;
  modes.forEach(([r, d, a], i) => { const w = (TAU * f * r) / SR, q = Math.exp(-1 / (d * stretch * SR)); if (w > 2.9) return; c[i] = 2 * q * Math.cos(w); r2[i] = q * q; y2[i] = (-a * Math.sin(w)) / q; });
  return (t) => { if (t > left) return 0; let s = 0; for (let i = 0; i < n; i++) { const y = c[i]! * y1[i]! - r2[i]! * y2[i]!; y2[i] = y1[i]!; y1[i] = y; s += y; } return s; };
}
/** Plucked string (Karplus and Strong): the kink of a string pulled aside near its end, with some noise in it, goes round a delay line. */
function string(f: number, ring: number, bright: number): Wave {
  const n = Math.max(4, Math.floor(SR / f - .5)), frac = SR / f - .5 - n, line = Float32Array.from({ length: n + 1 }, (_, j) => { const x = j / (n + 1); return (x < .13 ? .87 : -.13) + noise() * .2; }), loss = Math.pow(.001, 1 / (f * ring)); let i = 0, last = 0;
  for (let r = 0; r < 3; r++) for (let j = 0, p = line[n]!; j <= n; j++) { p = line[j] = p + (line[j]! - p) * bright; }
  // The part of a sample that is left over is mixed in, so that high notes are in tune too.
  const m = n + 1; return (t) => { if (t > ring * 1.6) return 0; const a = line[i]!, b = line[(i + 1) % m]!, v = b + (a - b) * frac; line[i] = (last * .5 + v * .5) * loss; last = v; i = (i + 1) % m; return v; };
}
/** The same thing at several moments, first to last. len: how long each can be heard at most. */
const row = (times: number[], make: (i: number) => Wave, len = Infinity): Wave => { const on: [number, Wave][] = []; let n = 0; return (t) => { while (n < times.length && t >= times[n]!) { on.push([times[n]!, make(n)]); n++; } if (on.length && t - on[0]![0] > len) on.shift(); let s = 0; for (const [t0, f] of on) s += f(t - t0); return s; }; };
const semi = (n: number) => 2 ** (n / 12);
/** Computes a sound, takes the click off both ends and brings it to full level. */
export function bake(dur: number, f: Wave): Float32Array<ArrayBuffer> {
  const n = Math.round(dur * SR), o = new Float32Array(n); let peak = 1e-6;
  for (let i = 0; i < n; i++) { const v = f(i / SR) * Math.min(1, i / 16, (n - i) / 420); o[i] = v; if (Math.abs(v) > peak) peak = Math.abs(v); } for (let i = 0; i < n; i++) o[i]! /= peak; return o;
}

/* ---------- materials and instruments ---------- */
const WOOD: Mode[] = [[1, .045, 1], [2.57, .025, .45], [4.9, .012, .3], [7.3, .007, .15]], BOARD: Mode[] = [[1, .06, 1], [1.7, .04, .6], [2.9, .02, .3]], IRON: Mode[] = [[1, .5, 1], [1.41, .42, .8], [2.09, .3, .6], [2.83, .22, .5], [4.1, .12, .35], [5.6, .06, .25]];
const COIN: Mode[] = [[1, .09, 1], [1.52, .08, .7], [2.31, .06, .5], [3.07, .04, .3]], BRASS: Mode[] = [[1, .5, 1], [2.01, .36, .5], [2.98, .24, .35], [4.17, .14, .2]], DULCIMER: Mode[] = [[1, .55, 1], [2, .34, .45], [3.01, .2, .26], [4.03, .12, .16], [6.1, .05, .1]];
/** Long-necked lute: the bridge makes the string buzz, and the thin strings below it ring along. */
const sitar = (f: number, ring = 1.5): Wave => { const s = string(f, ring, .86), up = filt((t) => { const v = s(t); return v * .7 + .6 * Math.tanh(v * 9) * dec(t, .45); }, Math.min(4400, f * 9), 'low', .7), shine = hit(f * 2.003, [[1, .7, 1], [1.5, .5, .4]]); return (t) => up(t) * dec(t, ring * .5) + shine(t) * .1; };
/** Hammered dulcimer: every note has two strings that are not quite the same. */
const santoor = (f: number, long = 1): Wave => mix(hit(f, DULCIMER, long), amp(.8, hit(f * 1.0022, DULCIMER, long * .94)), amp(.12, hit(2300, WOOD, .3)));
/** Bamboo flute. */
const flute = (f: number): Wave => { const o = osc((t) => f * (1 + (t > .25 ? .006 * Math.sin(TAU * 5 * t) * Math.min(1, (t - .25) * 3) : 0) - .03 * dec(t, .03))), air = filt(noise, Math.min(4000, f * 2), 'band', .35); return (t) => { const s = o(t); return (s + .16 * (2 * s * s - 1) + air(t) * .1) * Math.min(1, t / .06) * (.85 + .15 * dec(t, .3)); }; };
/** The four strings behind everything: each swells slowly while its overtones wander. */
const drone = (f: number): Wave => { const s = string(f, 4.2, .7); let v = 0; const sweep = filt(() => v, (t) => f * (3 + 5 * Math.min(1, t / 1.3)), 'band', .5), low = filt(() => v, f * 2.2, 'low', .8); return (t) => { v = s(t); return (sweep(t) * .8 + low(t) * .5) * Math.min(1, t / .05) * dec(t, 1.7); }; };
/** Tabla: the small wooden drum is tuned to the key note, the big one bends its note under the heel of the hand. */
const NA: Mode[] = [[1, .07, .25], [2, .17, 1], [3, .11, .5], [4, .06, .22], [5.04, .03, .12]], na = (f: number): Wave => mix(hit(f, NA), amp(.18, hiss(2600, 'band', (t) => dec(t, .008))));
const ge = (): Wave => { const o = osc((t) => 78 + 26 * (1 - dec(t, .09)) - 14 * dec(t, .02)); return (t) => o(t) * env(t, .004, .16) + .15 * Math.sin(TAU * 190 * t) * dec(t, .02); };
const pluck = (f: number, d = .3): Wave => { const s = string(f, d * 2.4, .45), b = osc(() => f); return (t) => s(t) * dec(t, d) + b(t) * .22 * env(t, .003, .08); };
/** A short call on a shawm-like horn: bright, a little nasal. */
const horn = (f: number, notes: [step: number, t: number, len: number][]): Wave => { const o = osc((t) => { let p = f; for (const [s, t0] of notes) if (t >= t0) p = f * semi(s); return p * (1 + .005 * Math.sin(TAU * 5.5 * t)); }, 'saw'), body = filt(o, 1500, 'band', .5), low = filt(o, 700, 'low', .7); return (t) => { let g = 0; for (const [, t0, len] of notes) g = Math.max(g, gate(t - t0, len, .018, .06)); return g ? (body(t) * .8 + low(t) * .5) * g : 0; }; };
const paper = (len: number, bright = 2600): Wave => hiss((t) => bright * (.75 + .25 * Math.sin(TAU * 9 * t)), 'band', (t) => gate(t, len, .012, .05) * (.55 + .45 * Math.random()), .6);
const tap = (f: number, g = 1): Wave => mix(amp(g, hit(f, BOARD, .8)), amp(g * .5, thump(f * .55, f * .32, .022)));

/* ---------- noises ---------- */
/** name: length, loudness (0..1), how much every playing differs, sound. */
export const SOUNDS: Record<string, [dur: number, level: number, spread: number, make: () => Wave]> = {
  // screens
  click: [.09, .3, .03, () => mix(hit(880, WOOD, .5), at(.02, amp(.5, hit(620, WOOD, .5))))], back: [.13, .3, .03, () => mix(hit(660, WOOD, .5), at(.045, amp(.7, hit(520, WOOD, .5))))], letter: [.08, .3, .08, () => hit(720, WOOD, .5)], tick: [.07, .34, .01, () => mix(hit(1320, WOOD, .4), amp(.3, hit(2640, WOOD, .3)))],
  pick: [.55, .32, .01, () => row([0, .07], (i) => pluck([440, 587][i]!, .22))], no: [.4, .34, .01, () => row([0, .1], (i) => mix(pluck([208, 175][i]!, .14), amp(.4, tap(260))))], join: [.8, .32, 0, () => row([0, .09, .18], (i) => santoor([587, 740, 880][i]!, .5))],
  ...Object.fromEntries([[0, 4], [7, 12], [4, 2, 0], [0, 0, 7], [12, 9, 12], [7, 3], [0, 7, 4], [2, 5, 2]].map((m, i) => [`emote:${i}`, [.8, .3, .01, () => row(m.map((_, j) => j * .1), (j) => sitar(294 * semi(m[j]!), .5))]])) as Record<string, [number, number, number, () => Wave]>,
  // dice, steps
  dice: [1.35, .62, .03, () => mix(row([.0, .05, .11, .15, .21, .27, .32, .38, .42], (i) => amp(.16 + .1 * ((i * 5) % 3), hit(1500 + ((i * 397) % 700), WOOD, .45)), .3), row([.55, .585, .68, .71, .79, .83, .89, .93, .97, 1.02, 1.08], (i) => amp([1, .85, .62, .5, .42, .36, .28, .24, .18, .15, .12][i]!, mix(hit(560 + ((i * 131) % 260), WOOD, .9), amp(.7, thump(210, 95, .03)))), .4))],
  step: [.22, .4, .08, () => tap(415)],
  slide: [1, .34, .02, () => mix(hiss((t) => 380 + 900 * Math.sin(Math.PI * Math.min(1, t / .85)), 'band', (t) => Math.sin(Math.PI * Math.min(1, t / .9)) ** 2, .5), at(.86, amp(.8, tap(330))))],
  // money, deeds, cards
  coins: [.75, .4, .05, () => row([0, .06, .1, .17, .22, .3], (i) => amp([.9, .6, .8, .5, .6, .35][i]!, hit([3150, 3620, 2870, 3900, 3300, 3050][i]!, COIN)), .4)], notes: [.62, .34, .05, () => row([0, .09, .17, .25, .33], (i) => amp(.7 + .3 * (i % 2), paper(.055, 2300 + i * 160)), .14)],
  deed: [.5, .46, .03, () => mix(paper(.12, 2000), at(.17, mix(thump(150, 70, .05), amp(.6, hit(310, BOARD)))))], flip: [.75, .42, .03, () => mix(paper(.16, 3000), at(.3, amp(.9, hiss(3600, 'band', (t) => dec(t, .012)))), at(.33, amp(.5, tap(520))))],
  good: [1.1, .34, 0, () => row([0, .09, .18], (i) => santoor([587, 740, 1175][i]!, .8))], bad: [1.1, .36, 0, () => row([0, .16], (i) => sitar([294, 233][i]!, .8))],
  go: [1.5, .44, 0, () => mix(horn(294, [[0, 0, .1], [4, .13, .1], [7, .26, .32]]), row([.02, .15, .28, .4], (i) => amp(.7, santoor([587, 740, 880, 1175][i]!))), at(.26, amp(.6, ge())), at(.4, amp(.2, hit(2350, BRASS))))],
  // auction
  hammer: [.75, .6, .02, () => row([0, .24], (i) => amp(i ? .85 : 1, mix(hit(300, WOOD, 1.6), hit(760, WOOD, .8), thump(140, 62, .05))), .45)], sold: [1.1, .66, 0, () => mix(row([0, .2, .4], (i) => amp([.6, .7, 1][i]!, mix(hit(300, WOOD, 1.6), hit(760, WOOD, .8), thump(140, 62, .05))), .5), at(.46, amp(.4, santoor(880))))],
  bid: [.35, .34, .04, () => mix(tap(620), amp(.45, pluck(587, .12)))], fold: [.3, .3, .03, () => mix(tap(300), amp(.3, paper(.05, 1500)))],
  // building
  build: [.72, .5, .03, () => mix(row([0, .15, .29], (i) => amp(.55 + i * .1, hit(1050 + i * 60, WOOD, .8)), .2), at(.42, mix(tap(340), amp(.7, thump(160, 80, .04)))))], hotel: [1.4, .5, 0, () => mix(row([0, .13, .25], (i) => amp(.6, hit(1050 + i * 60, WOOD, .8)), .2), at(.38, mix(tap(290), thump(140, 65, .06))), row([.45, .54, .63], (i) => amp(.6, santoor([587, 880, 1175][i]!))))], unbuild: [.6, .42, .03, () => mix(hit(420, WOOD, 1.3), at(.13, amp(.7, hit(330, WOOD, 1.2))), at(.24, amp(.5, hit(280, BOARD))), at(.3, amp(.3, paper(.1, 900))))],
  stamp: [.45, .5, .02, () => mix(at(.03, thump(170, 75, .06)), at(.03, amp(.7, hit(240, BOARD))), at(.16, amp(.25, paper(.08, 1700))))],
  // jail
  jail: [1.5, .5, .01, () => mix(row([0, .06, .12, .18, .24, .3], () => amp(.12, hit(980, IRON, .12)), .2), at(.38, mix(amp(.55, hit(196, IRON, .8)), thump(110, 48, .1), amp(.4, hiss(900, 'band', (t) => dec(t, .05))))), at(.62, amp(.3, hit(1250, IRON, .1))), at(.68, amp(.35, hit(920, IRON, .12))))],
  free: [1.2, .42, 0, () => mix(row([0, .07], () => amp(.4, hit(1250, IRON, .1)), .2), row([.2, .3, .4], (i) => santoor([587, 880, 1175][i]!, .8)))],
  // trading, turns, trouble
  offer: [.9, .36, 0, () => mix(row([0, .12], (i) => sitar([440, 587][i]!, .6)), amp(.4, paper(.08, 2200)))], deal: [1.3, .42, 0, () => mix(row([0, .1, .2, .32], (i) => santoor([587, 740, 880, 1175][i]!)), at(.32, amp(.5, ge())), at(.32, amp(.5, na(294))))], nodeal: [.7, .34, 0, () => row([0, .14], (i) => sitar([349, 294][i]!, .45))],
  turn: [1.1, .4, 0, () => mix(hit(880, BRASS, .6), at(.11, hit(1175, BRASS, .7)))], debt: [1.2, .46, 0, () => row([0, .22, .44], (i) => mix(sitar([220, 208, 175][i]!, .6), amp(.5, ge())))],
  bankrupt: [2.3, .42, 0, () => mix(horn(294, [[7, 0, .24], [3, .3, .24], [2, .6, .24], [0, .9, .75]]), row([0, .3, .6, .9], (i) => amp(.5, sitar([220, 175, 165, 147][i]!, .9))), at(.9, amp(.7, ge())))],
  win: [3.4, .6, 0, () => mix(horn(294, [[0, 0, .11], [4, .15, .11], [7, .3, .11], [12, .45, .34], [9, .84, .14], [7, 1.02, .14], [12, 1.2, 1.1]]), amp(.55, horn(294, [[7, .45, .34], [4, .84, .3], [4, 1.2, 1.1]])), row([.45, .54, .63, 1.2, 1.29, 1.38, 1.47, 1.56, 1.8], (i) => amp(.5, santoor(587 * semi([0, 4, 7, 0, 4, 7, 12, 16, 12][i]!)))), row([0, .15, .3, .45, .84, 1.02, 1.2, 1.35, 1.5, 1.65], (i) => amp(.6, i % 3 ? na(294) : mix(ge(), na(294))), .6), at(1.2, amp(.25, hit(1960, BRASS, 1.4))))],
};
/** Which noise belongs to an event: name, loudness, seconds until it begins (below 0: so much of its beginning is left out). mine: somebody at this device is in it. */
export function soundOf(e: GameEvent, mine: boolean, speed = 1): [name: string, gain: number, wait: number] | null {
  const g = mine ? 1 : .72;
  switch (e.k) {
    // On the table the dice hit the board after a third of the time, in the noise after 0.55 s.
    case 'dice': return ['dice', mine ? 1 : .85, lasts(e) * .00033 / (speed > 1 ? 2 : 1) - .55]; case 'first': return ['pick', 1, 0]; case 'turn': return mine ? ['turn', 1, 0] : null; case 'move': return e.straight ? ['slide', 1, 0] : null;
    case 'pay': return !e.amount ? null : e.why === 'go' ? ['go', g, 0] : e.why === 'house' || e.why === 'hotel' ? null : [e.amount < 500 ? 'coins' : 'notes', g, 0];
    case 'offer4': return mine ? ['pick', 1, 0] : null; case 'deed': return e.why === 'auction' ? ['sold', 1, 0] : ['deed', g, 0];
    case 'auction': return ['hammer', 1, 0]; case 'bid': return ['bid', g, 0]; case 'fold': return ['fold', g, 0]; case 'unsold': return ['hammer', .7, 0];
    // Odd is good on Chance and bad on Community; n counts from a total of 2.
    case 'card': return ['flip', 1, 0]; case 'jail': return ['jail', 1, 0]; case 'free': return ['free', g, 0];
    case 'build': return [e.houses === 4 ? 'hotel' : 'build', g, 0]; case 'unbuild': return ['unbuild', g, 0]; case 'mortgage': return ['stamp', g, 0];
    case 'offer': return ['offer', g, 0]; case 'answer': return [e.yes ? 'deal' : 'nodeal', g, 0]; case 'debt': return ['debt', g, 0]; case 'bankrupt': return ['bankrupt', 1, 0]; case 'over': return ['win', 1, 0];
  }
}
/** A card is good or bad: a second small sound after it was turned. */
export const cardMood = (deck: 'chance' | 'community', n: number) => ((n % 2 === 1) === (deck === 'chance') ? 'good' : 'bad');

/* ---------- the tune ---------- */
/** Half tones of the seven steps; # raises the fourth. The way up uses five of them, the way down all seven, as in the evening ragas of the Kalyan family. Key note: D. */
const STEPS = [0, 2, 4, 5, 7, 9, 11], KEY = 62;
/** Lines of 16 eighths: 1 to 7 are steps, ' an octave higher, , an octave lower; "." silence, "_" the note goes on. */
const LINES: Record<string, string> = {
  a: '3 . 2 1 6, . 1 . 2 . 3 5 3 _ _ .', b: '3 . 5 6 5 . 3 . 2 . 3 2 1 _ _ .', c: '6, . 1 2 3 . 5 . 6 . 5 3 2 _ _ .', d: '5 . 3 2 3 2 1 6, 1 . 2 . 1 _ _ _',
  e: "5 . 6 . 1' _ _ . 1' . 2' 1' 6 _ 5 .", f: "3 . 5 6 1' . 2' 3' 2' . 1' 6 1' _ _ .", g: "1' . 7 6 5 . #4 3 5 _ . 3 2 _ _ .", h: '3 . 5 3 2 . 3 2 1 . 6, . 1 _ _ _',
  k: '1 _ _ _ 5, _ _ _ 6, _ 1 _ 2 _ _ _', l: '3 _ _ _ 5 _ 3 _ 2 _ _ _ 1 _ _ _', m: "5 _ 3 _ 6 _ 5 _ #4 _ 3 _ 2 _ _ _", n: '6, _ 2 _ 1 _ _ _ 5, _ _ _ 1 _ _ _', '-': '. . . . . . . . . . . . . . . .',
};
/** Lead, line after line. In between only the drone and the drum are heard, so that the ear can rest. */
const FORM = 'abcd-abcd-efgh-klmn-abgh-'.split(''), BPM = 82, CELLS = 16;
/** Drum words for eight eighths; two of them make a line. d: both drums, g: the big one, n: the small one, t: a dry tip, upper case louder. */
const BEATS = ['D g n t n t d n', 'D . n t g . d n', 'd . n . g t n .', 'D g n t n t D n'], ROLL = 'D n t n D n D t';
export interface Line { left: Float32Array<ArrayBuffer>; right: Float32Array<ArrayBuffer>; /** Seconds until the next line begins; the rest is echo. */ time: number }
type Player = [dur: number, level: number, held: boolean, make: (f: number) => Wave];
export const BAND: Record<string, Player> = {
  sitar: [1.9, .62, false, (f) => sitar(f)], santoor: [1.8, .42, false, (f) => santoor(f)], flute: [2.6, .23, true, flute], drone: [4.6, .3, false, drone],
  na: [.5, .3, false, () => na(293.7)], ge: [.6, .5, false, () => ge()], tip: [.12, .22, false, () => mix(hit(520, WOOD, .5), amp(.5, hiss(1500, 'band', (t) => dec(t, .012))))], bells: [.5, .1, false, () => hiss(4300, 'high', (t) => dec(t, .05) * (.6 + .4 * Math.sin(TAU * 31 * t)))],
};
const made = new Map<string, Float32Array<ArrayBuffer>>();
/** Every third half tone of an instrument is worked out once, and played a little faster or slower for the notes between. */
const near = (midi: number) => (midi ? Math.round(midi / 3) * 3 : 60);
function recording(name: string, b: number) { const key = `${name}:${b}`, [dur, , , make] = BAND[name]!; let s = made.get(key); if (!s) made.set(key, (s = bake(dur, make(440 * 2 ** ((b - 69) / 12))))); return s; }
/** Adds one note, 0 for a drum. at and len in seconds; bend: half tones it slides up from, as a finger pulls the string. */
function add(o: Line, name: string, midi: number, at: number, len: number, g: number, pan: number, bend = 0) {
  const b = near(midi), s = recording(name, b), [, level, held] = BAND[name]!, i0 = Math.max(0, Math.round(at * SR)), out = 1800, rate = midi ? 2 ** ((midi - b) / 12) : 1, slide = bend ? .09 * SR : 0, n = Math.min(o.left.length - i0, Math.floor((s.length - 2) / rate), held ? Math.round(len * SR) + out : Infinity), l = g * level * Math.min(1, 1 - pan), r = g * level * Math.min(1, 1 + pan);
  for (let i = 0, p = 0; i < n; i++, p += slide && i < slide ? rate * 2 ** (bend * (i / slide - 1) / 12) : rate) { const j = p | 0, a = s[j]!, v = (a + (s[j + 1]! - a) * (p - j)) * (held && i > n - out ? (n - i) / out : 1); o.left[i0 + i]! += v * l; o.right[i0 + i]! += v * r; }
}
const pitch = (s: string) => KEY + STEPS[Number(/\d/.exec(s)![0]) - 1]! + ((s.match(/'/g)?.length ?? 0) - (s.match(/,/g)?.length ?? 0)) * 12 + (s.includes('#') ? 1 : 0);
/** A small stone room, two echoes for each ear that run round until they are gone. And the tape at the end: what is too loud is bent, not cut. */
function finish(c: Float32Array, gap1: number, gap2: number) {
  const a = new Float32Array(gap1), b = new Float32Array(gap2), n = c.length; let i = 0, j = 0, l1 = 0, l2 = 0;
  for (let k = 0; k < n; k++) { const x = c[k]!, y = a[i]!, z = b[j]!; l1 += (y - l1) * .45; l2 += (z - l2) * .45; a[i] = x + l1 * .68; b[j] = x + l2 * .64; if (++i === gap1) i = 0; if (++j === gap2) j = 0; let v = (x + (y + z) * .2) * .8; v = v > 1.2 ? 1.2 : v < -1.2 ? -1.2 : v; c[k] = (v - v * v * v * .2) * (n - k < 4000 ? (n - k) / 4000 : 1); }
}
/** Line number n of an endless tune. The melody comes round again, but never quite the same: other instruments, ornaments and drum words, now and then a note left out. */
export function line(n: number, seed: number): Line {
  const r = new Rng((seed + Math.imul(n, 0x9e3779b1)) >>> 0), eighth = 30 / BPM, time = CELLS * eighth, len = Math.round((time + 3) * SR), o: Line = { left: new Float32Array(len), right: new Float32Array(len), time }, id = FORM[n % FORM.length]!, pass = Math.floor(n / FORM.length), cells = LINES[id]!.split(' '), slow = 'klmn'.includes(id), rest = id === '-', wild = (g: number) => g * (.88 + r.next() * .2);
  // The drone: fifth, key note twice, key note an octave lower.
  for (const [i, m] of [-5, 0, 0, -12].entries()) add(o, 'drone', KEY - 12 + m, i * 4 * eighth, 0, wild(.8), i % 2 ? .35 : -.35);
  const lead = slow ? (pass % 2 ? 'santoor' : 'flute') : (pass + ('efgh'.includes(id) ? 1 : 0)) % 3 === 1 ? 'santoor' : 'sitar', up = lead === 'santoor' || lead === 'flute' ? 12 : 0;
  for (let i = 0; i < CELLS; i++) {
    const c = cells[i]!; if (c === '.' || c === '_') continue; let l = 1; while (cells[i + l] === '_') l++; const m = pitch(c) + up, when = i * eighth + r.next() * .012; if (pass && i % 4 && l === 1 && r.next() < .14) continue;
    const bend = lead === 'sitar' && (l > 2 || r.next() < .16) ? 2 : 0; add(o, lead, m, when, l * eighth - .04, wild(i % 4 ? .8 : 1), .1, bend);
    // A quick neighbour before a long note, or the note again in the next octave.
    if (l > 2 && lead !== 'flute' && r.next() < .4) add(o, lead, pitch(c) + up + 2, when - .09, .08, wild(.45), .1); if (!slow && l > 1 && r.next() < .5) add(o, 'santoor', pitch(c) + 12, when + eighth * 2, 0, wild(.28), -.45);
  }
  if (rest) for (const [i, s] of (r.next() < .5 ? ['1', '3', '5', "1'"] : ["2'", "1'", '6', '5']).entries()) if (r.next() < .8) add(o, 'santoor', pitch(s) + 12, (4 + i * 2) * eighth, 0, wild(.36), i % 2 ? .4 : -.4);
  if (!slow) for (const half of [0, 1]) for (const [i, w] of (half && (rest || id === 'd' || id === 'h') ? ROLL : r.pick(BEATS)).split(' ').entries()) {
    if (w === '.') continue; const t = (half * 8 + i) * eighth + r.next() * .008, k = w.toLowerCase(), g = wild(w === k ? .55 : .85) * (rest ? .8 : 1); if (k === 'd' || k === 'g') add(o, 'ge', 0, t, 0, g * .8, -.12); if (k === 'd' || k === 'n') add(o, 'na', 0, t, 0, g, .16); if (k === 't') add(o, 'tip', 0, t, 0, g, .2);
  }
  for (const i of slow ? [0, 8] : [0, 4, 8, 12]) add(o, 'bells', 0, i * eighth, 0, wild(i % 8 ? .5 : .9), .5); finish(o.left, 1187, 1601); finish(o.right, 1277, 1493); return o;
}

/** One piece by its name, for the worker: a noise ("dice") or a line of the tune ("line:<n>:<seed>"). */
export interface Piece { key: string; left: Float32Array<ArrayBuffer>; right?: Float32Array<ArrayBuffer>; time: number }
export function piece(key: string): Piece { const [kind, n, seed] = key.split(':'); if (kind === 'line') return { key, ...line(Number(n), Number(seed)) }; const [dur, , , make] = SOUNDS[key]!; return { key, left: bake(dur, make()), time: 0 }; }
