/** Plays the sound of Patchwork Prix. Everything is computed (sounds.ts, tunes.ts), there are no files, and it is computed in a worker.
 *  A phone must not get warm from it: noises and whole bars of music arrive ready mixed, fewer than 40 nodes are alive,
 *  only the nearest engines run, and nothing at all runs while the page is hidden or everything is turned down. */
import { type KartEvent, GO_TICK, KEY, type KartState, THING } from '../../../shared/kart/types.ts';
import { handheld } from '../device.ts';
import type { KartSound, Mood } from './sound.ts';
import { ENGINES, soundOf, SOUNDS, SR } from './sounds.ts';
import type { Piece } from './synth.ts';
import { barsOf } from './tunes.ts';
import type { Shot } from './view/api.ts';

const NODES = handheld ? 38 : 64, ENGINES_MAX = handheld ? 3 : 6, BARS = handheld ? 6 : 44;
let ctx: AudioContext | null = null, out: GainNode, band: GainNode, vol = { music: .6, sfx: .8 }, waking = -1e9, timer = 0;
const now = () => ctx!.currentTime, clamp = (n: number, a: number, b: number) => (n < a ? a : n > b ? b : n), live = () => !!ctx && (ctx.state === 'running' || performance.now() - waking < 400);

/* ---------- the worker ---------- */
const bufs = new Map<string, AudioBuffer>(), lengths = new Map<string, number>();
/** Noises nobody has asked for yet, in the order in which they will be needed. */
const todo = [...['click', 'pick', 'back', 'letter', 'tick', 'no', 'light', 'go'], ...ENGINES.map((_, i) => `engine:${i}`), 'tyres', 'wind', ...['hop', 'land', 'wall', 'bump', 'tier1', 'tier2', 'boost', 'pad', 'box', 'roll', 'got'], ...Object.keys(SOUNDS)];
/** Asked for before it was ready: still played if it comes at once. */
const late = new Map<string, { gain: number; pan: number; rate: number; until: number }>(); let busy = '', post: ((key: string) => void) | null = null;
function hire() {
  // A browser that cannot start the worker does the work in the page.
  const alone = () => { post = null; void import('./synth.ts').then((m) => { post = (key) => void setTimeout(() => arrived(m.piece(key))); busy = ''; }); };
  try { const w = new Worker(new URL('./synth.worker.ts', import.meta.url), { type: 'module' }); w.onmessage = (e: MessageEvent<Piece>) => arrived(e.data); w.onerror = () => { w.terminate(); alone(); }; post = (key) => w.postMessage(key); } catch { alone(); }
}
function arrived(p: Piece) {
  busy = ''; const b = ctx!.createBuffer(p.right ? 2 : 1, p.left.length, SR); b.copyToChannel(p.left, 0); if (p.right) b.copyToChannel(p.right, 1); if (p.time) { lengths.set(p.key, p.time); bars.set(p.key, b); } else bufs.set(p.key, b);
  const l = late.get(p.key); late.delete(p.key); if (l && performance.now() < l.until) play(p.key, l.gain, l.pan, l.rate); order1();
}
/** One order at a time, so that the most urgent thing is always next: music about to be played, then noises. */
function order1() {
  if (busy || !post || !ctx || ctx.state !== 'running') return; let k = vol.music > 0 ? wanted().find((q) => !bars.has(q)) : undefined;
  while (!k && vol.sfx > 0 && todo.length) { const q = todo.shift()!; if (!bufs.has(q)) k = q; } if (k) post((busy = k));
}
/** The noise if it is there; otherwise it moves to the front. */
function ready(key: string) { const b = bufs.get(key); if (!b && busy !== key && todo[0] !== key) { const i = todo.indexOf(key); if (i > 0) todo.splice(i, 1); todo.unshift(key); } return b; }

/* ---------- noises ---------- */
const lastAt = new Map<string, number>(); /** Sounding nodes; three are always there. */ let nodes = 3;
function play(name: string, gain = 1, pan = 0, rate = 1, delay = 0): AudioBufferSourceNode | null {
  const def = SOUNDS[name]; if (!def || !live() || vol.sfx <= 0 || gain < .04) return null; const t = now(), was = lastAt.get(name);
  // The same noise twice in a moment is mud, and so are too many at once. Our own come first.
  if ((was !== undefined && t - was < .035 && t > 0) || nodes + 3 > (gain >= .8 ? NODES : NODES - 8)) return null; const b = ready(name); if (!b) { late.set(name, { gain, pan, rate, until: performance.now() + 160 }); return null; } lastAt.set(name, t);
  const s = ctx!.createBufferSource(), g = ctx!.createGain(); s.buffer = b; s.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * def[2]); g.gain.value = Math.min(1.4, def[1] * gain); s.connect(g);
  const p = Math.abs(pan) > .08 && 'createStereoPanner' in ctx! ? ctx!.createStereoPanner() : null; if (p) { p.pan.value = clamp(pan, -1, 1); g.connect(p).connect(out); } else g.connect(out); const n = p ? 3 : 2; nodes += n;
  s.onended = () => { nodes -= n; s.disconnect(); g.disconnect(); p?.disconnect(); }; s.start(delay ? t + delay : 0); return s;
}

/* ---------- noises that go on: engines, tyres, wind ---------- */
class Loop {
  private readonly s: AudioBufferSourceNode; private readonly g: GainNode; private readonly p: StereoPannerNode | null; private last = [-1, -1, -9];
  constructor(b: AudioBuffer, side: boolean) { this.s = ctx!.createBufferSource(); this.g = ctx!.createGain(); this.g.gain.value = 0; this.s.buffer = b; this.s.loop = true; this.s.connect(this.g); this.p = side && 'createStereoPanner' in ctx! ? ctx!.createStereoPanner() : null; if (this.p) this.g.connect(this.p).connect(out); else this.g.connect(out); nodes += this.p ? 3 : 2; this.s.start(0, Math.random() * b.duration); }
  set(gain: number, rate: number, pan = 0) {
    const t = now(), l = this.last; if (Math.abs(gain - l[0]!) > .006) { this.g.gain.setTargetAtTime(gain, t, .05); l[0] = gain; } if (Math.abs(rate - l[1]!) > .006) { this.s.playbackRate.setTargetAtTime(rate, t, .06); l[1] = rate; } if (this.p && Math.abs(pan - l[2]!) > .03) { this.p.pan.setTargetAtTime(pan, t, .06); l[2] = pan; }
  }
  end() { const t = now(); this.g.gain.cancelScheduledValues(t); this.g.gain.setTargetAtTime(0, t, .06); this.s.stop(t + .4); this.s.onended = () => { nodes -= this.p ? 3 : 2; this.s.disconnect(); this.g.disconnect(); this.p?.disconnect(); }; }
}
const engines = new Map<number, { loop: Loop; kart: number }>(); let tyres: Loop | null = null, wind: Loop | null = null, since = 0, beepAt = 0;
function quiet() { for (const q of engines.values()) q.loop.end(); engines.clear(); tyres?.end(); wind?.end(); tyres = wind = null; }
/** Loudness and side of a place, heard from a kart: put into near and side. */
let near = 0, side = 0; function hear(me: KartState | undefined, x: number, z: number, r: number) { if (!me) { near = .5; side = 0; return; } const dx = x - me.x, dz = z - me.z, d = Math.hypot(dx, dz); near = 1 / (1 + (d / r) ** 2); side = clamp((dx * -Math.cos(me.yaw) + dz * Math.sin(me.yaw)) / (d + 5), -.8, .8); }
const order = Array.from({ length: 12 }, () => ({ id: -1, k: null as KartState | null, g: 0, pan: 0 }));
function engine(k: KartState, me: KartState, gain: number, pan: number, top: number) {
  const [level, slow, fast] = ENGINES[k.kart] ?? ENGINES[2]!; let q = engines.get(k.id); if (q && q.kart !== k.kart) { q.loop.end(); q = undefined; }
  if (!q) { const b = ready(`engine:${k.kart}`); if (!b) return; q = { loop: new Loop(b, k !== me), kart: k.kart }; engines.set(k.id, q); }
  // Pulling hard is louder than rolling; in the air the wheels run free; what comes closer sounds higher.
  const pull = k.btn & KEY.GAS || k.boost ? 1 : .62, f = Math.min(1.3, Math.abs(k.speed) / top) ** .85; let rate = slow + (fast - slow) * f + (k.boost ? .12 : 0) + (k.ground ? 0 : .1); if (k.zap) rate *= 1.18; if (k.spin || k.squash) rate *= .7;
  if (k !== me) { const dx = k.x - me.x, dz = k.z - me.z, d = Math.hypot(dx, dz) || 1; rate *= 1 - clamp(((k.vx - me.vx) * dx + (k.vz - me.vz) * dz) / d / 340, -.09, .09); }
  q.loop.set(level * gain * pull * (.72 + .28 * f), rate, pan);
}
function frame(dt: number, shot: Shot | null, top: number) {
  if (!ctx) return; since += dt; if (!shot || vol.sfx <= 0) { if (engines.size || tyres) quiet(); if (!shot) return; }
  if (song && waiting && shot.tick >= GO_TICK) begin(); else if (song && !waiting && mood?.at === 'race' && shot.tick < 40) change(); // the next race on the same track
  if (since < .04 || !live() || vol.sfx <= 0) return; since = 0;
  let me: KartState | undefined; for (const k of shot.karts) if (k.id === shot.me) me = k; if (!me) return; for (const o of order) { o.id = -1; o.g = 0; }
  // The nearest ones. Who is already heard stays a little longer, so that two karts side by side do not take turns.
  let n = 0; for (const k of shot.karts) { if (n >= order.length) break; if (k === me) { near = 9; side = 0; } else hear(me, k.x, k.z, 8); const g = near * (engines.has(k.id) ? 1.35 : 1); if (g < .045) continue; const o = order[n++]!; o.id = k.id; o.k = k; o.g = g; o.pan = side; }
  order.sort((a, b) => b.g - a.g); for (const [id, q] of engines) { let on = false; for (let i = 0; i < ENGINES_MAX; i++) if (order[i]!.id === id) on = true; if (!on) { q.loop.end(); engines.delete(id); } } for (let i = 0; i < ENGINES_MAX; i++) { const o = order[i]!; if (o.id < 0) break; if (o.k !== me) hear(me, o.k!.x, o.k!.z, 8); engine(o.k!, me, o.k === me ? .8 : near * .75, o.pan, top); }
  const f = Math.abs(me.speed) / top, w = wind ? null : ready('wind'), y = tyres ? null : ready('tyres'); if (w) wind = new Loop(w, false); if (y) tyres = new Loop(y, false);
  wind?.set(.2 * clamp((f - .55) * 1.6, 0, 1) + (me.boost ? .07 : 0), .75 + .5 * f); tyres?.set(me.drift && me.ground && !me.spin ? .16 + me.tier * .02 : 0, [.94, 1.06, 1.19, 1.34][me.tier] ?? 1);
  // Something hunts us: it ticks faster the closer it is.
  let d0 = 0; for (const q of shot.things) if ((q.kind === THING.SEEKER || q.kind === THING.COMET) && q.target === me.id) { const d = Math.hypot(q.x - me.x, q.z - me.z); if (d < 80 && (!d0 || d < d0)) d0 = d; } if (d0 && now() > beepAt) { play('beep', 1, 0, d0 < 20 ? 1.3 : 1); beepAt = now() + clamp(d0 / 110, .1, .6); }
}

/* ---------- events ---------- */
let rolling: AudioBufferSourceNode | null = null, best = 0;
function event(e: KartEvent, mine: boolean, shot: Shot | null) {
  if (e.k === 'go' && song && waiting) begin(); if (!live()) return; const me = shot?.karts.find((k) => k.id === shot.me), score = e.k === 'hit' && !mine && !!me && e.by === me.id && e.by !== e.pid, q = soundOf(e, mine, score); if (!q) return; let [name, gain, rate] = q, pan = 0;
  if (e.k === 'blast' || e.k === 'bounce') { hear(me, e.x, e.z, e.k === 'blast' ? 26 : 12); gain *= near; pan = side; } else if (!mine && !score && 'pid' in e && e.k !== 'zap' && e.k !== 'ink') { const k = shot?.karts.find((r) => r.id === e.pid); if (!k) return; hear(me, k.x, k.z, 13); gain *= near * .8; pan = side; }
  if (e.k === 'lap' && mine) { if (best && e.time < best) name = 'best'; best = best ? Math.min(best, e.time) : e.time; } if (e.k === 'finish' && mine) duck(name === 'win' ? 2.6 : 1.8);
  play(name, gain, pan, rate); if (mine && e.k === 'box' && me && !me.item) rolling = play('roll', .9, 0, 1, .06); if (mine && e.k === 'got') { try { rolling?.stop(); } catch { /* over already */ } rolling = null; }
}
function ui(name: string) { play(SOUNDS[name] ? name : 'click', 1); }

/* ---------- music ---------- */
let mood: Mood | null = null, song = '', count = 0, gain: GainNode | null = null, waiting = false, quick = false, index = 0, nextAt = 0; const bars = new Map<string, AudioBuffer>(), sounding = new Set<AudioBufferSourceNode>();
function silence(fade: number) { if (!gain) return; const g = gain, t = now(), old = [...sounding]; sounding.clear(); g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, fade / 3); for (const s of old) s.stop(t + fade + .05); setTimeout(() => { g.disconnect(); nodes--; }, fade * 1000 + 300); gain = null; }
function stage() { gain = ctx!.createGain(); gain.gain.value = 1; gain.connect(band); nodes++; }
function change() {
  if (!ctx || !mood) return; silence(.5); stage(); song = `bar:${mood.at}:${mood.at === 'race' ? mood.track : ''}:`; count = barsOf(mood.at); waiting = mood.at === 'race'; quick = false; index = 0; nextAt = now() + .3; best = 0;
  for (const k of [...bars.keys()]) if (!k.startsWith(song)) { bars.delete(k); lengths.delete(k); } order1();
}
/** The lights are out: the waiting bars stop and the tune begins with the first beat. */
function begin() { waiting = false; if (!ctx || !song) return; silence(.12); stage(); index = 0; nextAt = now() + .02; }
/** The next bars. Before the start that is the waiting bars, and the beginning of the tune, which has to be there when the lights go out. */
const wanted = () => { const at = (i: number) => song + (i % count), w = (i: number) => song + 'v' + (i % 2); return !song ? [] : waiting ? [w(index), w(index + 1), at(0), at(1), at(2)] : [at(index), at(index + 1), at(index + 2)]; };
let ran = false, asked = -1e9;
/** Ten times a second: hands the next bar to the audio clock, in time. */
function pump() {
  if (!ctx) return;
  // Sometimes the sound does not come back by itself after the page was hidden or the phone rang: ask again, once a second.
  if (ctx.state !== 'running') { if (ran && !document.hidden && vol.music + vol.sfx > 0 && performance.now() - asked > 1000) { asked = performance.now(); void ctx.resume().catch(() => {}); } return; }
  ran = true; order1(); if (!song || vol.music <= 0 || !gain) return; const t = now(), want = wanted(), b = bars.get(want[0]!); if (!b || nextAt > t + .35) return;
  const s = ctx.createBufferSource(), rate = quick ? 1.122 : 1, at = Math.max(nextAt, t + .01); s.buffer = b; s.playbackRate.value = rate; s.connect(gain); s.start(at); sounding.add(s); nodes++; s.onended = () => { s.disconnect(); sounding.delete(s); nodes--; }; nextAt = at + lengths.get(want[0]!)! / rate; index++;
  for (const k of bars.keys()) if (bars.size > BARS && !want.includes(k)) { bars.delete(k); lengths.delete(k); }
}
function duck(seconds: number) { if (!ctx) return; const t = now(), v = loud(); band.gain.cancelScheduledValues(t); band.gain.setTargetAtTime(v * .3, t, .06); band.gain.setTargetAtTime(v, t + seconds, .5); }

/* ---------- on and off ---------- */
const loud = () => vol.music ** 2 * .62;
function volume(music: number, sfx: number) { vol = { music, sfx }; if (!ctx) return; const t = now(); out.gain.setTargetAtTime(sfx * sfx * 1.1, t, .02); band.gain.cancelScheduledValues(t); band.gain.setTargetAtTime(loud(), t, .05); if (music + sfx <= 0) void ctx.suspend(); else if (ctx.state === 'suspended' && !document.hidden) void ctx.resume().catch(() => {}); }
/** Browsers allow sound only after a touch, a click or a key; an iPhone also wants it again after a phone call. */
function wake() {
  if (document.hidden) return;
  if (!ctx) {
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (!C) return;
    try { ctx = new C({ latencyHint: handheld ? 'balanced' : 'interactive' }); } catch { return; }
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -8; lim.knee.value = 8; lim.ratio.value = 9; lim.attack.value = .003; lim.release.value = .15; lim.connect(ctx.destination); out = ctx.createGain(); band = ctx.createGain(); out.gain.value = band.gain.value = 0; out.connect(lim); band.connect(lim);
    // A moment of nothing, started inside the touch, opens the sound on older iPhones.
    const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, SR); s.connect(ctx.destination); s.start(0); volume(vol.music, vol.sfx); hire(); change(); timer ||= window.setInterval(pump, 100); ctx.onstatechange = pump;
  }
  if (ctx.state !== 'running' && vol.music + vol.sfx > 0) { waking = performance.now(); void ctx.resume().catch(() => {}); }
}
for (const e of ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click']) addEventListener(e, wake, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) void ctx.suspend(); else if (vol.music + vol.sfx > 0) void ctx.resume().catch(() => {}); });

export const sound: KartSound = {
  volume, frame, event, ui, mood(m) { mood = m; change(); },
  hurry(on) { if (on === quick) return; quick = on; if (on && ctx) { duck(1.4); play('lastlap', 1, 0, 1, .3); } },
};
/** For tests and for looking under the bonnet. */
export const inspect = () => ({ state: ctx?.state ?? 'none', nodes, engines: engines.size, sounding: sounding.size, bars: bars.size, waiting, index, todo: todo.length, time: ctx?.currentTime ?? 0 });
