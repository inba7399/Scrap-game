/** Everything that goes on sounding in Die-Cast Dash: the eight toy V8s, wheels on plastic, wind, sparks, flames, and things that roll through the room.
 *  Each is a short piece without an end (dsp.ts: ring); audio.ts plays it slower or faster. */
import { CARS } from '../../../shared/kart/types.ts';
import { type Samples, type Wave, amp, filt, hit, HOLLOW, k, type Mode, noise, osc, PLASTIC, reseed, ring, rnd, SR, STEEL, STONE, tape, TAU, TIN } from './dsp.ts';

/* ---------- engines ---------- */
/** hz: how high it revs (1: middle). lump: how unevenly it fires, 0..0.5. rasp: how hard. pipe: what its exhausts and its tin body ring at. whine: blower or gears. rattle: loose parts. */
interface Motor { hz: number; lump: number; rasp: number; pipe: readonly (readonly [f: number, q: number, g: number])[]; whine: number; rattle: number; twin?: number }
const heavy = (id: string) => CARS.find((c) => c.id === id)!.weight;
/** Light cars rev higher: an eighth of the pitch for each point of weight. */
const M = (id: string, hz: number, o: Omit<Motor, 'hz'>): [string, Motor] => [id, { hz: hz * (1 - heavy(id) * .09), ...o }];
const MOTORS: Record<string, Motor> = Object.fromEntries([
  M('blaze', .96, { lump: .26, rasp: 2.2, pipe: [[190, .25, 1], [520, .3, .7], [1350, .35, .4]], whine: .2, rattle: .05 }),
  M('twin', 1, { lump: .1, rasp: 2, pipe: [[240, .25, 1], [680, .3, .7], [1750, .35, .45]], whine: .06, rattle: .04, twin: 1 }),
  M('hauler', .94, { lump: .42, rasp: 2.8, pipe: [[150, .22, 1], [430, .3, .8], [1100, .35, .4]], whine: .16, rattle: .09 }),
  M('arrow', 1.12, { lump: .02, rasp: 1.7, pipe: [[300, .25, 1], [900, .28, .8], [2300, .3, .6]], whine: .08, rattle: .02 }),
  M('gecko', 1.14, { lump: .16, rasp: 1.8, pipe: [[330, .22, 1], [760, .25, .9], [1900, .3, .4]], whine: .03, rattle: .06 }),
  M('ratty', .98, { lump: .36, rasp: 3, pipe: [[170, .25, 1], [610, .25, .7], [1500, .25, .5]], whine: .04, rattle: .2 }),
  M('wasp', 1.2, { lump: .07, rasp: 2.6, pipe: [[280, .2, .8], [1050, .22, 1], [2600, .3, .5]], whine: .12, rattle: .03 }),
  M('fin', .95, { lump: .18, rasp: 1.6, pipe: [[200, .3, 1], [470, .3, .8], [1200, .4, .25]], whine: .1, rattle: .02 }),
]);
/** Shots a second in the two recordings of each engine: one for slow, one for fast. Between them one goes over into the other. */
const SHOTS = [64, 176] as const, TURNS = [5, 12] as const, SWAP = [124, 100] as const;
/** When the eight cylinders fire, in shares of a whole turn of the cam: a real V8 is not even on each side, that is its bubbling. */
const LATE = [0, .3, -.2, .5, .1, -.4, .25, -.3], LOUD = [1, .7, .95, .6, 1, .8, .62, .9];
export function engine(car: number, fast: number): Samples {
  const m = MOTORS[CARS[car]!.id]!, f = SHOTS[fast]! * m.hz, turns = TURNS[fast]!, dur = Math.round((turns * 8 / f) * SR) / SR, n = Math.round(dur * SR), x = new Float32Array(n), hiss = tape(dur);
  // The shots: a sharp knock and a puff of noise behind it. No turn is quite like the one before.
  const len = Math.round((fast ? .006 : .011) * SR); for (let c = 0; c < (m.twin ? 2 : 1); c++) for (let i = 0; i < turns * 8; i++) { const j = i % 8, t = ((i + LATE[j]! * m.lump + (c ? .47 : 0) + (rnd() - .5) * .05) / (turns * 8)) * n, g = (1 - m.lump + m.lump * LOUD[j]! * 1.2) * (.88 + rnd() * .24) * (c ? .7 : 1); for (let q = 0; q < len * 4; q++) { const at = ((Math.round(t) + q) % n + n) % n; x[at]! += g * (Math.exp(-q / (len * .18)) + noise() * .32 * Math.exp(-q / (len * .8))) * Math.min(1, q / 3); } }
  const raw: Wave = (t) => x[Math.round(t * SR) % n]!, pipes = m.pipe.map(([a, q, g]) => [filt(raw, a * (fast ? 1.12 : 1) * m.hz ** .5, 'band', q), g] as const), body = filt(raw, 130 * m.hz, 'low', .7), W = Math.round(dur * f * 5.5) / dur, wh = osc(k(W), 'saw'), w2 = osc(k(Math.round(W * 1.5 * dur) / dur)), cam = f / 8, clink = m.rattle ? filt((t) => hiss(t) * (Math.sin(TAU * Math.round(cam * dur) / dur * t) > .55 ? 1 : .12), 3100, 'band', .25) : k(0), end = filt((t) => {
    let s = body(t) * .55, w = 1.3; for (const [p, g] of pipes) { s += p(t) * g * w; w *= 1.5; } return Math.tanh(s * m.rasp) + (wh(t) * .5 + w2(t)) * m.whine * (.8 + .2 * Math.sin(TAU * Math.round(cam * dur) / dur * t)) * (fast ? .5 : .28) + clink(t) * m.rattle * 3;
  }, 52, 'high', 1.2);
  return ring(dur, -17, end);
}
/** Which recording, and how fast to play it, for a number of shots a second. was: the one that plays now; it is only changed when it must be. */
export const gearing = (car: number, shots: number, was = -1): [fast: number, rate: number] => { const hzs = MOTORS[CARS[car]!.id]!.hz, fast = was === 1 ? +(shots > SWAP[1]) : was === 0 ? +(shots > SWAP[0]) : +(shots > 112); return [fast, (shots * hzs) / (SHOTS[fast]! * hzs)]; };

/** Top of each gear, as a share of the top speed. */
const GEARS = [.27, .5, .77, 1.16] as const, IDLE = 46, RED = 262;
/** Revs, as a share of the red line, and when to change gear: that is what makes speed audible. */
export class Box {
  gear = 0; /** Seconds of no gas, while changing. */ shift = 0; revs = 0;
  /** v: speed as a share of the top speed. gas: foot on it. free: wheels turn in the air. Returns shots a second (for an engine of middle weight). */
  step(dt: number, v: number, gas: boolean, free: boolean, boost: boolean): number {
    const was = this.gear; while (this.gear < 3 && v > GEARS[this.gear]!) this.gear++; while (this.gear > 0 && v < GEARS[this.gear - 1]! * .8) this.gear--; if (this.gear > was && !free) this.shift = .09; else this.shift = Math.max(0, this.shift - dt);
    const aim = Math.max(gas && v < .06 ? .5 : .0, v / GEARS[this.gear]!) * (this.shift > 0 ? .9 : 1) + (free ? .16 : 0) + (boost ? .1 : 0), q = 1 - Math.exp(-dt * (aim > this.revs ? 14 : 20)); this.revs += (aim - this.revs) * q; return IDLE + (RED - IDLE) * Math.min(1.25, this.revs);
  }
}

/* ---------- the other loops ---------- */
/** Knocks at fixed moments of a loop of n samples, ringing over its end. */
const knocks = (dur: number, list: readonly (readonly [t: number, f: number, modes: readonly Mode[], g: number])[], stretch = 1): Wave => { const n = Math.round(dur * SR), x = new Float32Array(n); for (const [t, f, m, g] of list) { const w = hit(f, m, stretch), a = Math.round(t * SR); for (let i = 0; i < Math.min(n, SR * .5); i++) x[(a + i) % n]! += w(i / SR) * g; } return (t) => x[Math.round(t * SR) % n]!; };
const some = (n: number, dur: number, make: (i: number) => readonly [f: number, modes: readonly Mode[], g: number]) => Array.from({ length: n }, (_, i) => [((i + rnd() * .7) / n) * dur, ...make(i)] as const);
export const LOOPS: Record<string, () => Samples> = {
  /** Four hard little wheels on hollow plastic: a hum with two bumps in it, and grit. */
  roll: () => { const d = .8, n = tape(d), a = filt(n, 310, 'band', .35), b = filt(n, 840, 'band', .3), c = filt(n, 2300, 'band', .5), r = knocks(d, some(26, d, (i) => [i % 2 ? 620 : 480, PLASTIC, .1 + rnd() * .16]), .5); return ring(d, -20, (t) => a(t) * 1.5 * (.8 + .2 * Math.sin(TAU * 20 * t)) + b(t) * 1.2 + c(t) * .35 + r(t)); },
  /** The same off the plastic: dull. */
  rough: () => { const d = .7, n = tape(d), a = filt(n, 240, 'low', .8), b = filt(n, 700, 'band', .8); return ring(d, -20, (t) => a(t) * 2 * (.7 + .3 * Math.sin(TAU * (20 / .7) * t)) + b(t) * .7); },
  wind: () => { const d = 1.6, n = tape(d), a = filt(n, (t) => 620 + 190 * Math.sin(TAU * t / d), 'band', .7), b = filt(n, 1900, 'band', .8); return ring(d, -20, (t) => a(t) + b(t) * .35 * (.8 + .2 * Math.sin(TAU * 2 * t / d))); },
  /** Hard tyres sliding over plastic: two tones that rub against each other, and hiss. */
  slide: () => { const d = .5, n = tape(d), a = filt(n, 1450, 'band', .09), b = filt(n, 980, 'band', .12), c = filt(n, 3600, 'band', .6), o = osc((t) => 1180 * (1 + .012 * Math.sin(TAU * 12 * t)), 'tri'); return ring(d, -19, (t) => (a(t) * 2.2 + b(t) * 1.6 + o(t) * .16) * (.75 + .25 * Math.sin(TAU * 26 * t)) + c(t) * .3); },
  /** Sparks of a charged drift. */
  sparks: () => { const d = .9, n = Math.round(d * SR), x = new Float32Array(n); for (let i = 0; i < 90; i++) { const a = Math.floor(rnd() * n), g = .2 + rnd() * .8, l = 20 + rnd() * 90; for (let q = 0; q < l * 5; q++) x[(a + q) % n]! += noise() * g * Math.exp(-q / l); } const f = filt((t) => x[Math.round(t * SR) % n]!, 4300, 'band', .7), h = osc(k(120), 'saw'), z = filt((t) => h(t) * (.5 + .5 * Math.sin(TAU * 20 * t)), 2600, 'band', .5); return ring(d, -22, (t) => f(t) * 1.6 + z(t) * .25); },
  /** Metal body along a plastic rim. */
  scrape: () => { const d = .6, n = tape(d), g = tape(d), a = filt(n, 2100, 'band', .12), b = filt(n, 3350, 'band', .1), c = filt(n, 900, 'band', .4); let e = 0; return ring(d, -15, (t) => { e += (Math.abs(g(t)) - e) * .02; return (a(t) * 1.4 + b(t) + c(t) * .7) * (.35 + e * 1.3) * (.7 + .3 * Math.sin(TAU * 35 * t)); }); },
  /** Blue flames out of the pipes. */
  flame: () => { const d = .7, n = tape(d), a = filt(n, 240, 'low', .7), b = filt(n, 900, 'band', .5), c = filt(n, 2800, 'band', .8), o = osc(k(70), 'saw'); return ring(d, -17, (t) => (a(t) * 2 + b(t) * 1.2 + c(t) * .4) * (.75 + .25 * Math.sin(TAU * 30 * t)) + o(t) * .12); },
  /** Overdrive: a bright chord that runs in a circle. */
  hyper: () => { const d = .8, N = [0, 7, 12, 16, 19, 16, 12, 7], o = N.map((s) => osc(k(Math.round(440 * 2 ** (s / 12) * d) / d), 'saw')), f = filt((t) => { const q = (t / d) * 8, i = Math.floor(q) % 8, e = q % 1; return o[i]!(t) * Math.min(1, e * 20) * Math.exp(-e * 2.2) * Math.min(1, (1 - e) * 20); }, 2600, 'low', .7), h = osc(k(110), 'saw'), g = filt(h, 500, 'low', .6); return ring(d, -17, (t) => f(t) + g(t) * .35); },
  /** A rocket close by. */
  rush: () => { const d = .6, n = tape(d), a = filt(n, 1700, 'band', .35), b = filt(n, 420, 'band', .5), o = osc((t) => 760 * (1 + .03 * Math.sin(TAU * 15 * t)), 'tri'); return ring(d, -15, (t) => (a(t) + b(t) * .8) * (.7 + .3 * Math.sin(TAU * 40 * t)) + o(t) * .12); },
  /** A burning ball. */
  burn: () => { const d = .9, n = tape(d), x = knocks(d, some(30, d, () => [900 + rnd() * 1900, STONE, .2 + rnd() * .5]), .5), a = filt(n, 300, 'low', .8), b = filt(n, 1100, 'band', .7); return ring(d, -15, (t) => a(t) * 2.2 * (.6 + .4 * Math.sin(TAU * 10 * t)) + b(t) * .7 + x(t) * .5); },
  // Things that roll about: ball, tyre, tin, bowl.
  ball: () => { const d = .8, n = tape(d), a = filt(n, 260, 'band', .4), x = knocks(d, some(8, d, (i) => [i % 2 ? 300 : 360, HOLLOW, .6])); return ring(d, -15, (t) => a(t) * 1.4 + x(t)); },
  tyre: () => { const d = .8, n = tape(d), a = filt(n, 170, 'low', .7), b = filt(n, 520, 'band', .5); return ring(d, -15, (t) => (a(t) * 1.8 + b(t) * .9) * (.6 + .4 * Math.sin(TAU * 5 * t)) + b(t) * .5 * Math.max(0, Math.sin(TAU * 55 * t))); },
  tin: () => { const d = .8, n = tape(d), a = filt(n, 1250, 'band', .2), x = knocks(d, some(13, d, (i) => [520 + (i * 137) % 260, TIN, .5 + rnd() * .5])); return ring(d, -15, (t) => a(t) * .5 + x(t)); },
  bowl: () => { const d = .9, n = tape(d), a = filt(n, 210, 'band', .5), b = filt(n, 480, 'band', .35), x = knocks(d, some(7, d, () => [250, STONE, .5])); return ring(d, -14, (t) => (a(t) * 1.8 + b(t) * 1.2) * (.75 + .25 * Math.sin(TAU * (4 / .9) * t)) + x(t)); },
  /** The motor of the crane arm. */
  servo: () => { const d = .5, a = osc(k(330), 'saw'), b = osc(k(496), 'sq'), f = filt((t) => a(t) + b(t) * .4, 1500, 'band', .5), s = filt(tape(d), 2500, 'band', .4); return ring(d, -17, (t) => f(t) * (.8 + .2 * Math.sin(TAU * 24 * t)) + s(t) * .2); },
};
export const loopKeys = Object.keys(LOOPS);
/** Any loop by its name: "engine:3:1", "roll". */
export function loop(key: string): Samples { reseed(key); const [name, car, fast] = key.split(':'); return name === 'engine' ? engine(Number(car), Number(fast)) : LOOPS[name!]!(); }
