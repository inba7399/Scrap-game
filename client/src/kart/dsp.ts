/** The little workshop that every sound of Die-Cast Dash is made in: oscillators, filters, strings, things that are struck, and how a sound is finished.
 *  Plain arithmetic, no browser needed. Random numbers are our own, so the same piece comes out the same on every machine and in every test. */
export const SR = 32000;
export const TAU = Math.PI * 2;
/** A sound as a function of the time in seconds, asked for one sample after the other. */
export type Wave = (t: number) => number;
export type Samples = Float32Array<ArrayBuffer>;
let dice = 1;
export const reseed = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); dice = h >>> 0; };
/** Works something out with its own row of random numbers, without disturbing the one that is running. */
export const apart = <T>(name: string, f: () => T): T => { const was = dice; reseed(name); const v = f(); dice = was; return v; };
export const rnd = () => (dice = (Math.imul(dice, 1664525) + 1013904223) >>> 0) / 4294967296;
export const noise = () => rnd() * 2 - 1, k = (v: number): Wave => () => v, dec = (t: number, d: number) => Math.exp(-t / d), semi = (n: number) => 2 ** (n / 12), hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
/** Rises for `a` seconds, then dies away. */
export const env = (t: number, a: number, d: number) => (t < a ? t / a : Math.exp(-(t - a) / d)), glide = (t: number, a: number, b: number, d: number) => b + (a - b) * Math.exp(-t / d);
/** On for `len` seconds with soft ends. */
export const gate = (t: number, len: number, a = .008, r = .03) => (t < 0 || t > len + r ? 0 : Math.min(1, t / a) * (t > len ? 1 - (t - len) / r : 1));
export const at = (t0: number, f: Wave): Wave => (t) => (t < t0 ? 0 : f(t - t0)), amp = (g: number, f: Wave): Wave => (t) => f(t) * g, mix = (...f: Wave[]): Wave => (t) => { let s = 0; for (const g of f) s += g(t); return s; };
export type Shape = 'sin' | 'saw' | 'sq' | 'tri';
/** Saw and square have their corners rounded off (PolyBLEP), otherwise high notes would whistle. */
const blep = (p: number, d: number) => (p < d ? (p /= d, p + p - p * p - 1) : p > 1 - d ? (p = (p - 1) / d, p * p + p + p + 1) : 0);
export function osc(freq: Wave, shape: Shape = 'sin', start = 0): Wave {
  let p = start; return (t) => {
    const d = Math.abs(freq(t)) / SR; p += d; p -= Math.floor(p);
    return shape === 'sin' ? Math.sin(p * TAU) : shape === 'saw' ? p * 2 - 1 - blep(p, d) : shape === 'sq' ? (p < .5 ? 1 : -1) + blep(p, d) - blep((p + .5) % 1, d) : 1 - 4 * Math.abs(p - .5);
  };
}
/** Filter whose frequency may move. q: damping, small is sharp; the top of a band stays at 1. Steady at any frequency. */
export function filt(f: Wave, cut: Wave | number, kind: 'low' | 'band' | 'high', q = .8): Wave {
  let a = 0, b = 0, a1 = 0, a2 = 0, a3 = 0, n = 0; const set = (c: number) => { const g = Math.tan(Math.PI * Math.min(c, SR * .46) / SR); a1 = 1 / (1 + g * (g + q)); a2 = g * a1; a3 = g * a2; }, moves = typeof cut !== 'number'; if (!moves) set(cut);
  return (t) => { if (moves && n++ % 12 === 0) set(cut(t)); const x = f(t), v3 = x - b, v1 = a1 * a + a2 * v3, v2 = b + a2 * a + a3 * v3; a = 2 * v1 - a; b = 2 * v2 - b; return kind === 'low' ? v2 : kind === 'band' ? v1 * q : x - q * v1 - v2; };
}
export const hiss = (cut: Wave | number, kind: 'low' | 'band' | 'high', e: Wave, q = .8): Wave => { const f = filt(noise, cut, kind, q); return (t) => { const g = e(t); return g < 1e-4 && t > .02 ? 0 : f(t) * g; }; };
export const thump = (a: number, b: number, d: number, d2 = d): Wave => { const o = osc((t) => glide(t, a, b, d2)); return (t) => (t > d * 9 ? 0 : o(t) * dec(t, d)); };
/** Overdrive without the sour tones that bending a wave usually adds (the bend is averaged over the step between two samples). */
export function drive(f: Wave, g: number, lean = 0): Wave { let x0 = 0, F0 = 0; const F = (x: number) => { const a = Math.abs(x); return a + Math.log1p(Math.exp(-2 * a)) - Math.LN2; }, off = Math.tanh(lean); return (t) => { const x = f(t) * g + lean, F1 = F(x), d = x - x0, y = Math.abs(d) < 1e-4 ? Math.tanh((x + x0) / 2) : (F1 - F0) / d; x0 = x; F0 = F1; return y - off; }; }
export type Mode = readonly [ratio: number, decay: number, level: number];
/** Something struck: a few tones, each a ringing filter, which is far cheaper than a sine. */
export function hit(f: number, modes: readonly Mode[], stretch = 1): Wave {
  const n = modes.length, c = new Float64Array(n), r2 = new Float64Array(n), y1 = new Float64Array(n), y2 = new Float64Array(n), left = Math.max(...modes.map((m) => m[1])) * 6.5 * stretch;
  modes.forEach(([r, d, a], i) => { const w = (TAU * f * r) / SR, q = Math.exp(-1 / (d * stretch * SR)); if (w > 2.9) return; c[i] = 2 * q * Math.cos(w); r2[i] = q * q; y2[i] = (-a * Math.sin(w)) / q; });
  return (t) => { if (t > left) return 0; let s = 0; for (let i = 0; i < n; i++) { const y = c[i]! * y1[i]! - r2[i]! * y2[i]!; y2[i] = y1[i]!; y1[i] = y; s += y; } return s; };
}
/** What the toys are made of. */
export const PLASTIC: Mode[] = [[1, .03, 1], [1.83, .02, .6], [2.9, .012, .4], [4.7, .006, .25]], HOLLOW: Mode[] = [[1, .05, 1], [1.62, .035, .55], [2.71, .016, .3], [4.3, .008, .15]], STEEL: Mode[] = [[1, .11, 1], [1.51, .09, .75], [2.32, .07, .6], [3.17, .05, .5], [4.43, .035, .4], [6.1, .02, .25]], TIN: Mode[] = [[1, .06, 1], [1.47, .05, .7], [2.09, .045, .6], [2.56, .03, .5], [3.9, .018, .4]], STONE: Mode[] = [[1, .028, 1], [2.31, .018, .7], [3.87, .01, .45], [5.9, .006, .3]], WOOD: Mode[] = [[1, .045, 1], [2.57, .025, .45], [4.9, .012, .3]];
export const BELL: Mode[] = [[1, .34, 1], [2, .26, .4], [2.41, .2, .22], [3, .16, .25], [4.5, .08, .15]], GLASS: Mode[] = [[1, .22, 1], [2.32, .15, .45], [4.25, .09, .3], [6.1, .05, .2]], TINE: Mode[] = [[1, .42, 1], [2.01, .2, .12], [6.27, .05, .16]];
/** Dry cracks: sparks, gravel, splinters. dens: how many a second. */
export const crackle = (dens: number, cut: number, e: Wave, fall = .985): Wave => { let g = 0; const f = filt(() => noise() * g, cut, 'band', .9); return (t) => { const v = e(t); if (v < .003) return 0; g *= fall; if (rnd() < (dens * v) / SR) g = .5 + rnd() * .5; return f(t) * 1.6; }; };
/** A row of things at several moments, first to last. len: how long each can be heard at most. */
export const row = (times: number[], make: (i: number) => Wave, len = Infinity): Wave => { const on: [number, Wave][] = []; let n = 0; return (t) => { while (n < times.length && t >= times[n]!) { on.push([times[n]!, make(n)]); n++; } if (on.length && t - on[0]![0] > len) on.shift(); let s = 0; for (const [t0, f] of on) s += f(t - t0); return s; }; };
/** Plucked string (Karplus and Strong): what the pick does to it goes round a delay line and gets duller. pick: where it is plucked, 0..0.5 (small: thin and bright). damp: how fast the high tones go, 0.02..0.5. */
export function string(f: number, ring: number, pick = .2, damp = .2, edge = .15): Wave {
  const len = SR / f - damp, n = Math.max(4, Math.floor(len)), frac = len - n, m = n + 1, line = new Float64Array(m), g = Math.pow(.001, 1 / (f * ring)), p = Math.max(1, Math.round(n * pick)); let i = 0, last = 0;
  for (let j = 0; j < n; j++) line[j] = (j < p ? n / p : -n / (n - p)) * Math.sqrt(pick) + noise() * edge; for (let j = 1, v = line[0]!; j < m; j++) v = line[j] = v + (line[j]! - v) * .75;
  return () => { const a = line[i]!, b = line[(i + 1) % m]!, v = b + (a - b) * frac; line[i] = (last * damp + v * (1 - damp)) * g; last = v; i = (i + 1) % m; return v; };
}
/** The hand on the string: pitch swings by `cents` after `from` seconds. */
export function shake(f: Wave, cents: number, rate: number, from: number): Wave { const A = ((2 ** (cents / 1200) - 1) * SR) / (TAU * rate), B = new Float64Array(256); let n = 0; return (t) => { B[n & 255] = f(t); const d = A * Math.min(1, Math.max(0, (t - from) / .25)) * (1 - Math.cos(TAU * rate * Math.max(0, t - from))), i = Math.floor(d), e = d - i, y = B[(n - i) & 255]! * (1 - e) + B[(n - i - 1) & 255]! * e; n++; return y; }; }

/* ---------- how loud something is ---------- */
/** Ears hear a bright sound louder than a deep one. Like the K curve of television: bass away, a little more above 1500 Hz. */
function ear(a: Float32Array): Float32Array { const o = new Float32Array(a.length), g = Math.tan(Math.PI * 1500 / SR), q = Math.exp(-TAU * 60 / SR); let l = 0, h = 0, x0 = 0; for (let i = 0; i < a.length; i++) { const x = a[i]!; h = q * (h + x - x0); x0 = x; const v = (h - l) * (g / (1 + g)), low = v + l; l = low + v; o[i] = h + (h - low) * .58; } return o; }
/** Loudness of the loudest 60 ms. 20 * log10 of it is in decibels below full scale. */
export function loudest(a: Float32Array, win = .06): number { const e = ear(a), w = Math.min(a.length, Math.round(win * SR)), hop = w >> 2; let top = 0; for (let i = 0; i + w <= a.length; i += hop || 1) { let s = 0; for (let j = i; j < i + w; j++) s += e[j]! * e[j]!; if (s > top) top = s; } return Math.sqrt(top / w); }
/** Loudness of all of it. */
export function average(a: Float32Array, n = a.length): number { const e = ear(a); let s = 0; for (let i = 0; i < n; i++) s += e[i]! * e[i]!; return Math.sqrt(s / n); }
export const dB = (v: number) => 20 * Math.log10(v + 1e-9);

/* ---------- finishing ---------- */
/** Works out a sound: no click at the ends, silence at the end cut off, and exactly as loud as asked for (decibels below full scale). Single sharp peaks are rounded rather than cut. */
export function bake(dur: number, loud: number, f: Wave): Samples {
  const n = Math.round(dur * SR), o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = f(i / SR) * Math.min(1, i / 24);
  let end = n, peak = 0; for (const v of o) peak = Math.max(peak, Math.abs(v)); while (end > 400 && Math.abs(o[end - 1]!) < peak * .0012) end--; const a = o.slice(0, end), fade = Math.min(480, end >> 1); for (let i = 0; i < fade; i++) a[end - 1 - i]! *= i / fade;
  return level(a, 10 ** (loud / 20) / (loudest(a) || 1));
}
/** Times g; what would stick out above 0.7 is bent towards 0.95. */
function level(a: Samples, g: number): Samples { for (let i = 0; i < a.length; i++) { const v = a[i]! * g, b = Math.abs(v); a[i] = b < .7 ? v : Math.sign(v) * (.7 + .25 * Math.tanh((b - .7) / .25)); } return a; }
/** Noise that begins again after `dur` seconds, for pieces without an end. */
export function tape(dur: number): Wave { const n = Math.round(dur * SR), a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = noise(); return (t) => a[Math.round(t * SR) % n]!; }
/** A piece without an end. f must repeat itself after `dur` seconds (tones: whole turns in that time; noise: tape). It runs twice, and the second round is kept: by then every filter rings as if it had always been going, so there is no seam at all. */
export function ring(dur: number, loud: number, f: Wave): Samples { const n = Math.round(dur * SR), o = new Float32Array(n); for (let i = 0; i < n; i++) f(i / SR); for (let i = 0; i < n; i++) o[i] = f((i + n) / SR); return level(o, 10 ** (loud / 20) / (average(o) || 1)); }
