/** Sound. Everything is made in the browser; there are no audio files.
 *  Every noise is computed once into a short buffer, so playing one costs a phone almost nothing.
 *  The three tunes are written below as notes and played by a small sequencer on the same junk instruments. */
import { effect } from '@preact/signals';
import { settings } from './store.ts';

export type Sfx = 'jump' | 'wall' | 'land' | 'flutter' | 'piston' | 'coil' | 'burner' | 'plate' | 'back' | 'grab' | 'spring' | 'terminal' | 'dish' | 'coin' | 'die' | 'done' | 'fuse' | 'boom' | 'zap' | 'slam' | 'snap' | 'creak' | 'punch' | 'shot' | 'place' | 'turn' | 'pick' | 'open' | 'no' | 'tick' | 'count' | 'go' | 'board' | 'win' | 'emote' | 'click';
export type Tune = 'menu' | 'build' | 'race' | 'off';

/* ---------- building blocks: functions of the time in seconds ---------- */
export const SR = 32000;
const TAU = Math.PI * 2;
type Wave = (t: number) => number;
type Mode = readonly [ratio: number, decay: number, level: number];
const noise = () => Math.random() * 2 - 1;
const dec = (t: number, d: number) => Math.exp(-t / d);
/** Rises for `a` seconds, then dies away. */
const env = (t: number, a: number, d: number) => (t < a ? t / a : Math.exp(-(t - a) / d));
const glide = (t: number, a: number, b: number, d: number) => b + (a - b) * Math.exp(-t / d);
const at = (t0: number, f: Wave): Wave => (t) => (t < t0 ? 0 : f(t - t0));
const mix = (...f: Wave[]): Wave => (t) => { let s = 0; for (const g of f) s += g(t); return s; };
const amp = (k: number, f: Wave): Wave => (t) => f(t) * k;
const soft = (k: number, f: Wave): Wave => (t) => Math.tanh(f(t) * k);
/** Struck metal: a few tones that do not fit together. Each one is a ringing filter, which is far cheaper than a sine. */
function hit(f: number, modes: readonly Mode[]): Wave {
  const n = modes.length, c = new Float64Array(n), r2 = new Float64Array(n), y1 = new Float64Array(n), y2 = new Float64Array(n), left = Math.max(...modes.map((m) => m[1])) * 7;
  modes.forEach(([r, d, a], i) => { const w = (TAU * f * r) / SR, q = Math.exp(-1 / (d * SR)); if (w > 3) return; c[i] = 2 * q * Math.cos(w); r2[i] = q * q; y1[i] = 0; y2[i] = (-a * Math.sin(w)) / q; });
  return (t) => { if (t > left) return 0; let s = 0; for (let i = 0; i < n; i++) { const y = c[i]! * y1[i]! - r2[i]! * y2[i]!; y2[i] = y1[i]!; y1[i] = y; s += y; } return s; };
}
const BAR: Mode[] = [[1, .16, 1], [1.51, .12, .4], [2.76, .1, .7], [5.4, .06, .5], [8.9, .03, .3]], TIN: Mode[] = [[1, .05, 1], [1.47, .045, .8], [2.09, .04, .7], [2.56, .03, .6], [3.9, .018, .5]], BELL: Mode[] = [[1, .27, 1], [2, .22, .45], [2.41, .2, .4], [3, .16, .3], [4.5, .09, .2]];
type Shape = 'sin' | 'saw' | 'sq' | 'tri';
/** An oscillator whose pitch may change all the time. */
function osc(freq: Wave, shape: Shape = 'sin'): Wave {
  let p = 0;
  return (t) => { p += freq(t) / SR; p -= Math.floor(p); return shape === 'sin' ? Math.sin(p * TAU) : shape === 'saw' ? p * 2 - 1 : shape === 'sq' ? (p < .5 ? 1 : -1) : 1 - 4 * Math.abs(p - .5); };
}
/** Filter with a moving frequency. */
function filt(f: Wave, cut: Wave, kind: 'low' | 'band' | 'high', q = .8): Wave {
  let l = 0, b = 0;
  return (t) => { const g = 2 * Math.sin(Math.PI * Math.min(cut(t), 5200) / SR); l += g * b; const h = f(t) - l - q * b; b += g * h; return kind === 'low' ? l : kind === 'band' ? b : h; };
}
const k = (v: number): Wave => () => v;
const hiss = (cut: Wave, kind: 'low' | 'band' | 'high', e: Wave, q = .8): Wave => { const f = filt(noise, cut, kind, q); return (t) => f(t) * e(t); };
const thump = (a: number, b: number, d: number, d2 = d): Wave => { const o = osc((t) => glide(t, a, b, d2)); return (t) => o(t) * dec(t, d); };
/** Plucked string (Karplus and Strong): a burst of noise going round a delay line. */
function string(f: number, ring: number, bright: number): Wave {
  const n = Math.round(SR / f - .5), line = Float32Array.from({ length: n }, noise), loss = Math.pow(.001, 1 / (f * ring)); let i = 0, last = 0;
  for (let r = 0; r < 3; r++) for (let j = 0, p = line[n - 1]!; j < n; j++) { p = line[j] = p + (line[j]! - p) * bright; }
  return (t) => { if (t > ring * 1.7) return 0; const v = line[i]!, nx = line[(i + 1) % n]!; line[i] = (v * .5 + nx * .5) * loss; i = (i + 1) % n; last += (v - last) * .9; return last; };
}
/** Computes a sound, takes the click off both ends and brings it to full level. */
export function bake(dur: number, f: Wave): Float32Array<ArrayBuffer> {
  const n = Math.round(dur * SR), o = new Float32Array(n); let peak = 1e-6;
  for (let i = 0; i < n; i++) { const v = f(i / SR) * Math.min(1, i / 24, (n - i) / 480); o[i] = v; if (Math.abs(v) > peak) peak = Math.abs(v); }
  for (let i = 0; i < n; i++) o[i]! /= peak;
  return o;
}

/* ---------- effects: length, level, how much the pitch varies, sound ---------- */
const boing = (a: number, b: number, rise: number, wob: number, rate: number, d: number): Wave => { const o = osc((t) => glide(t, a, b, rise) + Math.sin(TAU * rate * t) * wob * dec(t, d * 1.3), 'tri'), o2 = osc((t) => (glide(t, a, b, rise) + Math.sin(TAU * rate * t) * wob * dec(t, d * 1.3)) * 2.01); return (t) => (o(t) + o2(t) * .35) * env(t, .004, d); };
const clicks = (f: number, times: number[], fall = .85): Wave => mix(...times.map((t, i) => at(t, amp(fall ** i, hit(f * (1 + (i % 2) * .12), TIN)))));
const beep = (f: number, len: number): Wave => { const o = filt(osc(k(f), 'sq'), k(2400), 'low'); return (t) => (t > len ? 0 : o(t) * Math.min(1, t / .004, (len - t) / .01)); };
const horn = (notes: number[], len: number): Wave => { const v = notes.flatMap((f) => [osc(k(f), 'saw'), osc(k(f * 1.007), 'saw')]), f = filt((t) => v.reduce((s, o) => s + o(t), 0) / v.length, (t) => 500 + 1700 * Math.min(1, t / .06), 'low', .9); return (t) => (t > len + .35 ? 0 : f(t) * Math.min(1, t / .02) * (t > len ? dec(t - len, .05) : 1)); };
export const SOUNDS: Record<Sfx, [dur: number, level: number, spread: number, make: () => Wave]> = {
  jump: [.17, .3, .06, () => { const o = osc((t) => 230 + 560 * Math.min(1, t / .13) + 24 * Math.sin(TAU * 60 * t), 'tri'); return mix((t) => o(t) * env(t, .004, .06), amp(.5, hiss(k(900), 'band', (t) => dec(t, .02)))); }],
  wall: [.2, .4, .07, () => { const o = osc((t) => 280 + 1900 * t, 'tri'); return mix(hiss((t) => glide(t, 2400, 700, .04), 'band', (t) => env(t, .003, .035)), thump(190, 80, .045), (t) => o(t) * env(t, .02, .04) * .4); }],
  land: [.22, .34, .08, () => mix(thump(135, 55, .05), amp(.7, hiss(k(480), 'low', (t) => dec(t, .03))), amp(.12, at(.012, hit(640, TIN))))],
  flutter: [.13, .3, .1, () => hiss((t) => 500 + 900 * Math.abs(Math.sin(TAU * 11 * t)), 'band', (t) => Math.sin(TAU * 11 * t) ** 2 * dec(t, .08))],
  piston: [.45, .5, .05, () => mix(amp(.55, hiss((t) => glide(t, 5000, 1800, .12), 'high', (t) => env(t, .006, .08))), thump(150, 52, .07), amp(.3, hit(330, BAR)), amp(.2, at(.22, hit(520, TIN))))],
  coil: [.55, .5, .05, () => mix(boing(150, 620, .13, 75, 27, .17), amp(.2, hit(900, TIN)))],
  burner: [.5, .5, .06, () => mix(hiss((t) => 260 + 1700 * Math.sin(Math.PI * Math.min(1, t / .5)), 'low', (t) => env(t, .05, .13)), (t) => (Math.random() < .012 ? noise() : 0) * dec(t, .2), amp(.5, thump(90, 60, .16)))],
  plate: [.75, .6, .04, () => mix(hit(392, BAR), at(.018, amp(.8, hit(631, BAR))), amp(.5, hiss(k(3000), 'band', (t) => dec(t, .02))), clicks(1240, [.18, .27, .34, .39], .7))],
  back: [.52, .32, .02, () => mix(at(0, beep(294, .07)), at(.085, beep(440, .07)), at(.17, beep(587, .16)), amp(.3, hiss((t) => 400 + 5000 * t, 'band', (t) => env(t, .3, .06), .3)))],
  grab: [.42, .45, .03, () => { const a = osc(k(58), 'saw'), b = osc(k(116.6), 'sq'); return mix(hit(240, TIN), (t) => (a(t) + b(t) * .5) * .3 * env(t, .03, .13) * (.7 + .3 * Math.sin(TAU * 15 * t))); }],
  spring: [.55, .46, .05, () => mix(boing(80, 250, .1, 42, 17, .18), thump(140, 60, .05), amp(.35, hiss(k(700), 'low', (t) => dec(t, .03))))],
  terminal: [.4, .4, .02, () => mix(beep(660, .07), at(.1, beep(880, .07)), at(.2, beep(1175, .16)), amp(.25, hit(1500, TIN)))],
  dish: [.55, .34, .04, () => { const m = osc((t) => 70 + 160 * t), c = osc((t) => (t < .22 ? glide(t, 1700, 180, .08) : 180 + 3600 * (t - .22)) * (1 + .35 * m(t))); return mix((t) => c(t) * env(t, .004, .2), amp(.35, hiss((t) => 1000 + 6000 * Math.abs(t - .22), 'band', (t) => dec(Math.abs(t - .22), .08), .3))); }],
  coin: [.95, .45, .02, () => mix(hit(1109, BELL), at(.075, hit(1661, BELL)), amp(.3, hit(2600, TIN)))],
  die: [.85, .6, .06, () => { const s = osc((t) => glide(t, 760, 150, .22) + 26 * Math.sin(TAU * 13 * t), 'tri'); return mix((t) => s(t) * env(t, .01, .2) * .5, ...[0, .06, .13, .24, .33, .46, .55].map((t0, i) => at(t0, amp(.8 * .82 ** i, hit(300 + ((i * 377) % 640), i % 3 ? TIN : BAR)))), thump(170, 50, .06)); }],
  done: [1.35, .5, 0, () => mix(hit(740, BELL), at(.11, hit(932, BELL)), at(.22, hit(1109, BELL)), at(.33, hit(1480, BELL)), amp(.3, clicks(1900, [0, .11, .22, .33], .9)))],
  fuse: [.84, .32, .05, () => { let g = 0; return hiss((t) => 2600 + 1800 * t, 'high', (t) => { if (Math.random() < .006) g = 1; g *= .9985; return (.35 + g) * (.5 + t * .6); }); }],
  boom: [1.25, .62, .08, () => soft(2.2, mix(hiss((t) => glide(t, 2600, 90, .16), 'low', (t) => env(t, .003, .26)), amp(1.1, thump(105, 27, .24, .12)), ...[.2, .3, .37, .5, .62, .78].map((t0, i) => at(t0, amp(.2 * .85 ** i, hit(420 + ((i * 531) % 900), TIN))))))],
  zap: [.62, .4, .06, () => { const a = osc((t) => 118 + 16 * Math.sin(TAU * 31 * t), 'saw'), f = filt((t) => a(t) + noise() * .7, (t) => 1500 + 1900 * Math.abs(Math.sin(TAU * 23 * t)), 'band', .8); return mix((t) => f(t) * env(t, .004, .2) * (Math.sin(TAU * 47 * t) > -.4 ? 1 : .25), amp(.5, hiss(k(5200), 'high', (t) => dec(t, .05)))); }],
  slam: [.6, .55, .06, () => soft(1.6, mix(thump(150, 38, .1, .05), amp(.6, hit(196, BAR)), at(.05, amp(.35, hit(330, TIN))), amp(.4, hiss((t) => glide(t, 1800, 300, .05), 'low', (t) => dec(t, .06)))))],
  snap: [.4, .55, .05, () => mix(amp(.5, clicks(1500, [0, .03], .8)), at(.17, mix(hit(620, BAR), hit(1180, TIN), thump(210, 80, .04))))],
  creak: [.6, .42, .06, () => { const a = osc((t) => 190 + 90 * Math.sin(TAU * 3.1 * t) + 40 * t, 'saw'), f = filt(a, (t) => 700 + 900 * Math.abs(Math.sin(TAU * 2.2 * t)), 'band', .7); return mix((t) => f(t) * env(t, .05, .22) * (Math.sin(TAU * 38 * t) > 0 ? 1 : .35), amp(.35, clicks(900, [.12, .27, .4], .8))); }],
  punch: [.32, .6, .07, () => mix(thump(240, 55, .06, .03), hiss((t) => glide(t, 2600, 500, .02), 'low', (t) => dec(t, .026)), amp(.35, boing(300, 210, .05, 70, 31, .09)))],
  shot: [.3, .42, .07, () => { const o = osc((t) => glide(t, 330, 170, .04), 'saw'); return mix((t) => o(t) * dec(t, .035) * .8, hiss((t) => glide(t, 4600, 900, .07), 'band', (t) => env(t, .012, .06), .5), amp(.4, hit(800, TIN))); }],
  place: [.45, .5, .04, () => mix(hit(262, BAR), thump(160, 70, .04), amp(.45, clicks(1450, [.09, .145, .2], .8)))],
  turn: [.17, .34, .05, () => clicks(1650, [0, .042, .084], .9)],
  pick: [.24, .42, .05, () => mix(hit(980, TIN), at(.045, amp(.7, hit(1470, TIN))), amp(.35, hiss(k(3200), 'band', (t) => env(t, .01, .025))))],
  open: [.95, .45, .04, () => mix(...Array.from({ length: 11 }, (_, i) => at(i * .042 + Math.random() * .012, amp(.4 + .3 * Math.random(), hit(1300 + 900 * Math.random(), TIN)))), at(.48, mix(hit(208, BAR), thump(120, 60, .05))))],
  no: [.28, .28, .02, () => { const a = osc(k(112), 'sq'), b = osc(k(119), 'sq'), f = filt((t) => a(t) + b(t), k(1100), 'low'); return (t) => f(t) * Math.min(1, t / .004) * (t > .2 ? dec(t - .2, .02) : 1); }],
  tick: [.05, .2, .05, () => amp(1, hit(1900, [[1, .009, 1], [1.7, .007, .6]]))],
  count: [.34, .5, 0, () => mix(amp(.7, hit(460, TIN)), beep(392, .16))],
  go: [.8, .62, 0, () => mix(amp(.4, hit(460, TIN)), amp(1.6, horn([233, 294, 349], .42)))],
  board: [.34, .5, .07, () => mix(hit(760, TIN), at(.075, amp(.45, hit(840, TIN))), at(.125, amp(.25, hit(900, TIN))), amp(.7, thump(230, 190, .05)))],
  win: [2.1, .6, 0, () => mix(...[294, 370, 440, 587, 440, 587, 740].map((f, i) => at([0, .13, .26, .39, .56, .69, .82][i]!, mix(amp(.8, string(f, .5, .5)), amp(.35, hit(f * 2, BELL))))), at(.95, amp(1.1, horn([294, 370, 440, 587], .55))), at(.95, amp(.6, hit(392, BAR))))],
  emote: [.27, .4, .08, () => { const o = osc((t) => 620 + 520 * Math.sin(Math.PI * Math.min(1, t / .2)), 'saw'), f = filt(o, k(1500), 'band', .35); return (t) => f(t) * env(t, .012, .07); }],
  click: [.07, .3, .04, () => mix(hit(1250, [[1, .012, 1], [1.6, .01, .7]]), at(.018, amp(.6, hit(820, [[1, .012, 1], [2.2, .008, .5]]))))],
};

/* ---------- instruments ---------- */
type Inst = 'bass' | 'pluck' | 'can' | 'reed' | 'kick' | 'snare' | 'shake' | 'tick' | 'tock' | 'anvil';
const A4 = 440;
/** Length, pitch of the recording, sound. */
export const BAND: Record<Inst, [dur: number, base: number, make: () => Wave]> = {
  bass: [1.1, 82.41, () => { const s = string(82.41, 1.3, .42), body = osc(k(82.41)); return soft(1.3, filt((t) => s(t) * 1.5 + body(t) * .32 * env(t, .012, .3) + noise() * .3 * dec(t, .006), k(1500), 'low', 1)); }],
  pluck: [.42, 220, () => { const s = string(220, .5, .5), f = filt(s, (t) => glide(t, 3600, 1100, .08), 'low', .7); return soft(2.6, (t) => f(t) * env(t, .002, .16)); }],
  can: [.6, A4, () => hit(A4, [[1, .16, 1], [2.02, .05, .25], [2.92, .06, .4], [5.7, .02, .3]])],
  reed: [.5, A4, () => { const o = osc((t) => A4 * (1 + .006 * Math.sin(TAU * 6 * t)), 'saw'), p = osc(k(A4 * 1.006), 'sq'), f = filt((t) => o(t) + p(t) * .4, (t) => 900 + 1500 * Math.min(1, t / .05), 'low', .8); return (t) => f(t) * Math.min(1, t / .018) * (t > .2 ? dec(t - .2, .08) : 1); }],
  kick: [.32, 0, () => mix(thump(150, 46, .1, .03), amp(.16, hit(190, TIN)), amp(.3, hiss(k(900), 'low', (t) => dec(t, .008))))],
  snare: [.24, 0, () => mix(hiss(k(2100), 'band', (t) => dec(t, .055), .9), amp(.4, hit(340, TIN)), amp(.4, thump(210, 150, .04)))],
  shake: [.09, 0, () => hiss(k(5200), 'high', (t) => env(t, .006, .017))],
  tick: [.06, 0, () => hit(1480, [[1, .012, 1], [2.7, .006, .4]])], tock: [.07, 0, () => hit(1010, [[1, .015, 1], [2.7, .007, .4]])],
  anvil: [.7, 0, () => hit(830, BAR)],
};

/* ---------- the tunes ---------- */
/** `per`: notes in one beat. Melodies are note names, "." is a pause, "+" plays together. Drums: x loud, o normal, - soft. */
interface Track { i: Inst; v: number; per: number; n: string; pan?: number }
export const TUNES: Record<Exclude<Tune, 'off'>, { bpm: number; swing: number; tracks: Track[] }> = {
  // A slow walk between the wrecks after closing time.
  menu: { bpm: 94, swing: .64, tracks: [
    { i: 'bass', v: .36, per: 1, n: 'd2 f2 a2 c3 bb2 a2 g2 d2 d2 e2 f2 a2 a1 b1 c2 c#2 g1 bb1 d2 f2 e2 d2 c2 bb1 a1 d2 f2 d2 bb1 d2 f2 ab2 g2 e2 bb1 e2 a1 c#2 e2 g2 f2 e2 d2 a1 a1 b1 c#2 a1' },
    { i: 'pluck', v: .42, per: 2, pan: -.35, n: 'f3+a3+c4 . . f3+a3+c4 . . . . . . . f3+bb3+d4 . . f3+bb3+d4 . f3+a3+c4 . . f3+a3+c4 . . . . . . . f#3+a3+c4 . . f#3+c4 . f3+bb3+d4 . . f3+bb3+d4 . . . . . . . e3+bb3+c4 . . e3+c4 . f3+a3+c4 . . f3+a3+c4 . . . . . . . f3+ab3+d4 . . f3+d4 . g3+bb3+d4 . . g3+bb3+d4 . . . . . . . g3+c#4+e4 . . g3+e4 . f3+a3+d4 . . f3+a3+d4 . . . . . . . g3+c#4+e4 . g3+c#4 . .' },
    { i: 'can', v: .34, per: 2, pan: .3, n: 'a4 . . f4 . . d4 . . . g4 . bb4 . a4 g4 f4 . . . . . . . . . . . a4 c5 d5 . d5 . . bb4 . . g4 . . . c5 . bb4 . g4 e4 f4 . . a4 . . d4 . . . . . ab4 . f4 . g4 . . e4 . . bb4 . a4 . g4 . e4 . c#4 . d4 . . . . . . . . . . . . . . . '
      + '. . . . . . d5 . . . . . . . . . . . a4 . f4 a4 . . . . . . . . . . . . bb4 d5 . . f5 . . . e5 . c5 . . . . . . . . . a4 . d4 . . . . . . . . . bb4 . g4 . e4 g4 a4 . . . . . . . f4 e4 d4 . . . . . . . a4 . g4 . e4 .' },
    { i: 'kick', v: .42, per: 2, n: 'o . . . o . . -' }, { i: 'snare', v: .34, per: 2, pan: .1, n: '. . o . . . o .' }, { i: 'shake', v: .26, per: 2, pan: -.2, n: 'o . x - o . x -' }, { i: 'anvil', v: .05, per: 1, pan: .5, n: '. . . . . . . . . . . . . . . o' },
  ] },
  // Tick, tock: thirty seconds to find a good spot.
  build: { bpm: 114, swing: .5, tracks: [
    { i: 'tick', v: .24, per: 2, pan: -.25, n: 'x .' }, { i: 'tock', v: .24, per: 2, pan: .25, n: '. o' },
    { i: 'pluck', v: .46, per: 4, pan: -.1, n: 'e3 . b3 . g3 . b3 e4 . b3 . g3 . . . . d3 . b3 . g3 . b3 d4 . b3 . g3 . . f#3 . c3 . g3 . e3 . g3 c4 . g3 . e3 . . . . b2 . f#3 . d#3 . f#3 b3 . a3 . f#3 . d#3 . . e3 . b3 . g3 . b3 e4 . g4 . e4 . b3 . . d3 . b3 . g3 . b3 d4 . b3 . g3 . . . . a2 . e3 . c3 . e3 a3 . e3 . c3 . . e3 . b2 . d#3 . f#3 . a3 b3 . . . . b2 . . .' },
    { i: 'bass', v: .4, per: 2, n: 'e2 . . . . . b1 . d2 . . . . . . . c2 . . . . . g1 . b1 . . . . . f#1 . e2 . . . g2 . . . d2 . . . . . . . a1 . . . c2 . . . b1 . . . b1 . d#2 .' },
    { i: 'can', v: .4, per: 2, pan: .35, n: '. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . '
      + 'b4 . . g4 . . e4 . . . . . f#4 . . . g4 . . e4 . . c4 . . . . . d#4 . f#4 . b4 . . g4 . . e5 . . . d5 . b4 . . . c5 . . a4 . . e4 . f#4 . a4 . b4 . . .' },
    { i: 'kick', v: .4, per: 4, n: 'o . . . . . . . . . - . o . . .' }, { i: 'shake', v: .24, per: 4, pan: .15, n: '- . - . x . - .' }, { i: 'snare', v: .35, per: 2, n: '. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . o o' },
  ] },
  // Run.
  race: { bpm: 152, swing: .5, tracks: [
    { i: 'bass', v: .38, per: 2, n: 'a1 . a1 a2 . a1 g1 a1 a1 . a1 a2 . a1 c2 b1 f1 . f1 f2 . f1 e1 f1 g1 . g1 g2 . g1 b1 g1 a1 . a1 a2 . a1 g1 a1 a1 . a1 a2 . a1 c2 c#2 d2 . d2 d2 . a1 c2 d2 e2 . e2 e2 . b1 g#1 e1 '
      + 'c2 . c2 g1 . c2 d2 e2 g1 . g1 d2 . g1 a1 b1 f1 . f1 c2 . f1 g1 a1 e1 . e1 b1 . e1 g#1 b1 a1 . a1 e2 . a1 b1 c2 f1 . f1 c2 . f1 g1 a1 d2 . d2 a1 . d2 c2 b1 e2 e2 . e2 e2 . g#1 b1' },
    { i: 'pluck', v: .46, per: 2, pan: -.3, n: 'a3 c4 e4 c4 a3 e4 . c4 a3 c4 e4 g4 . e4 c4 . a3 c4 f4 c4 a3 f4 . c4 b3 d4 g4 d4 b3 . d4 b3 a3 c4 e4 c4 a3 e4 . c4 a4 g4 e4 c4 . a3 c4 . d4 f4 a4 f4 d4 . f4 a4 g#4 . e4 . b3 . g#3 . '
      + '. e3+g3+c4 . e3+g3+c4 . e3+g3+c4 . e3+g3+c4 . d3+g3+b3 . d3+g3+b3 . d3+g3+b3 . d3+g3+b3 . f3+a3+c4 . f3+a3+c4 . f3+a3+c4 . f3+a3+c4 . e3+g#3+b3 . e3+g#3+b3 . e3+g#3+b3 . e3+g#3+b3 . e3+a3+c4 . e3+a3+c4 . e3+a3+c4 . e3+a3+c4 . f3+a3+c4 . f3+a3+c4 . f3+a3+c4 . f3+a3+c4 . f3+a3+d4 . f3+a3+d4 . f3+a3+d4 . f3+a3+d4 . e3+g#3+b3 . e3+g#3+b3 e3+g#3+b3 . g#3+b3+e4 .' },
    { i: 'reed', v: .3, per: 2, pan: .3, n: '. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . '
      + 'e4 . . g4 . . c5 . b4 . a4 . g4 . d4 . a4 . . c5 . . a4 . g#4 . . . b4 . . . c5 . . b4 . . a4 . a4 . f4 . a4 . c5 . d5 . . c5 . . a4 . b4 . . . e5 . . .' },
    { i: 'kick', v: .62, per: 2, n: 'x . . o x . . . x . . o x . o .' }, { i: 'snare', v: .62, per: 2, pan: .08, n: '. . x . . . x . . . x . . . x - . . x . . . x . . . x . . - x o' },
    { i: 'shake', v: .3, per: 4, pan: -.15, n: 'x - o - x - o -' }, { i: 'anvil', v: .1, per: 1, pan: .45, n: 'x . . . . . . . . . . . . . . . . . . . . . . . . . . . . . o .' },
  ] },
};
const SEMI: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
export const pitch = (s: string) => { const m = /^([a-g])([#b]?)(\d)$/.exec(s); return m ? A4 * 2 ** ((SEMI[m[1]!]! + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) + 1) * 12 - 69) / 12) : 0; };

/* ---------- playing ---------- */
let ctx: AudioContext | null = null, out: GainNode, song: GainNode, waking = 0;
const bufs = new Map<string, AudioBuffer>(), lastAt: Partial<Record<Sfx, number>> = {};
let voices = 0;
const sound = (key: string, dur: number, make: () => Wave): AudioBuffer => {
  let b = bufs.get(key);
  if (!b) { const d = bake(dur, make()); b = ctx!.createBuffer(1, d.length, SR); b.copyToChannel(d, 0); bufs.set(key, b); }
  return b;
};
const fx = (n: Sfx) => sound(n, SOUNDS[n][0], SOUNDS[n][3]), inst = (n: Inst) => sound('i:' + n, BAND[n][0], BAND[n][2]);

/** `volume` 1 is our own racer, less is somebody else. */
export function sfx(name: Sfx, volume = 1) {
  if (!ctx || (ctx.state !== 'running' && performance.now() - waking > 400) || settings.peek().sfx <= 0) return;
  const now = ctx.currentTime, was = lastAt[name];
  // The same noise twice in one moment only gets louder, and too many at once turn into mud.
  if (was !== undefined && now - was < .03 && now > 0) return;
  if (voices >= (volume >= .9 ? 18 : 11)) return;
  lastAt[name] = now; voices++;
  const [, level, spread] = SOUNDS[name], s = ctx.createBufferSource(), g = ctx.createGain();
  s.buffer = fx(name); s.playbackRate.value = 1 + (Math.random() * 2 - 1) * spread; g.gain.value = Math.min(1.5, level * volume);
  s.connect(g).connect(out); s.onended = () => { voices--; s.disconnect(); g.disconnect(); }; s.start();
}

interface Playing { name: Exclude<Tune, 'off'>; gain: GainNode; t0: number; beat: number; end: number; tracks: { t: Track; notes: string[]; to: AudioNode }[] }
let want: Tune = 'off', list: Playing[] = [], timer = 0;
export function music(tune: Tune) { if (tune === want) return; want = tune; if (ctx) change(); }
function change() {
  const c = ctx!, t = c.currentTime;
  for (const p of list) if (p.end === Infinity) { p.gain.gain.cancelScheduledValues(t); p.gain.gain.setTargetAtTime(0, t, .28); p.end = t + 1.3; }
  if (want === 'off') return;
  const gain = c.createGain(); gain.gain.value = 0; gain.gain.setTargetAtTime(1, t + .15, .22); gain.connect(song);
  const name = want;
  list.push({ name, gain, t0: t + .2, beat: 0, end: Infinity, tracks: TUNES[name].tracks.map((q) => { let to: AudioNode = gain; if (q.pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = q.pan; p.connect(gain); to = p; } return { t: q, notes: q.n.trim().split(/\s+/), to }; }) });
  timer ||= window.setInterval(pump, 70);
}
/** Writes the notes of the next quarter second into the audio clock. */
function pump() {
  const c = ctx; if (!c || c.state !== 'running') return;
  const now = c.currentTime;
  list = list.filter((p) => { if (now < p.end) return true; p.gain.disconnect(); return false; });
  if (!list.length) { clearInterval(timer); timer = 0; return; }
  for (const p of list) {
    const { bpm, swing } = TUNES[p.name], beat = 60 / bpm;
    // After a long pause (a sleeping phone) carry on from here instead of hurrying after the lost notes.
    if (p.t0 + p.beat * beat < now - .3) p.t0 = now - p.beat * beat + .05;
    while (p.t0 + p.beat * beat < now + .26 && p.end === Infinity) {
      const t = p.t0 + p.beat * beat;
      for (const { t: q, notes, to } of p.tracks) for (let s = 0; s < q.per; s++) {
        const n = notes[(p.beat * q.per + s) % notes.length]!; if (n === '.') continue;
        note(q, n, t + (q.per === 2 && s ? swing : s / q.per) * beat, to);
      }
      p.beat++;
    }
  }
}
function note(q: Track, n: string, t: number, to: AudioNode) {
  const c = ctx!, base = BAND[q.i][1], many = base ? n.split('+') : [n];
  many.forEach((m, i) => {
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = inst(q.i);
    // A strum is never perfectly together, and no two strokes are equally strong.
    s.playbackRate.value = base ? pitch(m) / base : 1 + (Math.random() - .5) * .03;
    g.gain.value = q.v * (base ? (many.length > 1 ? .62 : 1) : m === 'x' ? 1 : m === 'o' ? .7 : .35) * (.9 + Math.random() * .2);
    s.connect(g).connect(to); s.onended = () => { s.disconnect(); g.disconnect(); }; s.start(Math.max(c.currentTime, t + i * .009));
  });
}

/** Browsers only allow sound after the first touch, click or key. */
function wake() {
  if (document.hidden) return;
  if (!ctx) {
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (!C) return;
    try { ctx = new C({ latencyHint: 'interactive' }); } catch { return; }
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 8; lim.ratio.value = 8; lim.attack.value = .003; lim.release.value = .16; lim.connect(ctx.destination);
    out = ctx.createGain(); song = ctx.createGain(); out.connect(lim); song.connect(lim); out.gain.value = song.gain.value = 0;
    effect(() => { const { sfx: s, music: m } = settings.value, t = ctx!.currentTime; out.gain.setTargetAtTime(s * s * 1.1, t, .02); song.gain.setTargetAtTime(m * m * .85, t, .05); });
    // Compute the rest of the sounds in small bites, so that the first explosion does not cost a frame.
    const todo: (() => void)[] = [...(Object.keys(BAND) as Inst[]).map((n) => () => void inst(n)), ...(Object.keys(SOUNDS) as Sfx[]).map((n) => () => void fx(n))];
    const bite = () => { todo.shift()?.(); if (todo.length) setTimeout(bite, 45); }; setTimeout(bite, 120);
    if (want !== 'off') change();
  }
  if (ctx.state !== 'running') { waking = performance.now(); void ctx.resume().catch(() => {}); }
}
if (typeof window !== 'undefined') {
  for (const e of ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click']) addEventListener(e, wake, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) void ctx.suspend(); else void ctx.resume().catch(() => {}); });
}
