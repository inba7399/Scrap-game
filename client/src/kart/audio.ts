/** Plays the sound of Die-Cast Dash. Everything is computed (sounds.ts, motors.ts, tunes.ts), there are no files, and it is computed in a worker.
 *  A phone must not get warm from it: noises and whole bars of music arrive ready mixed, at most 20 things sound at once, only the nearest cars have an engine, and nothing at all runs while the page is hidden or everything is turned down. */
import { hazardAt, type HazardDef, newMoment, SURF_ROUGH, type Track } from '../../../shared/kart/track.ts';
import { trackOf } from '../../../shared/kart/tracks/index.ts';
import { GO_TICK, KEY, type KartEvent, type KartState, THING } from '../../../shared/kart/types.ts';
import { handheld } from '../device.ts';
import { crash, type Cue, cues, due, hums } from './cues.ts';
import { SR } from './dsp.ts';
import { Box, gearing } from './motors.ts';
import type { KartSound, Mood } from './sound.ts';
import { FIRST, type Heard, type Rank, SOON, soundOf, SOUNDS } from './sounds.ts';
import type { Piece } from './synth.ts';
import { barsOf } from './tunes.ts';
import type { Shot } from './view/api.ts';

/** Things that may sound at once; places kept free for warnings; engines of other cars; bars of music kept. */
const MAX = 20, SPARE = 3, OTHERS = handheld ? 2 : 3, BARS = 6;
let ctx: AudioContext | null = null, out: GainNode, band: GainNode, dip: GainNode, vol = { music: .6, sfx: .8 }, waking = -1e9, timer = 0;
const now = () => ctx!.currentTime, clamp = (n: number, a: number, b: number) => (n < a ? a : n > b ? b : n), live = () => !!ctx && (ctx.state === 'running' || performance.now() - waking < 400), sides = () => 'createStereoPanner' in ctx!;

/* ---------- the worker ---------- */
const bufs = new Map<string, AudioBuffer>(), bars = new Map<string, { b: AudioBuffer; time: number }>();
/** Noises nobody has asked for yet, in the order in which they will be needed. Horns and things that stand on other tracks are only made when somebody wants them. */
const todo = [...FIRST, ...SOON, 'loop:roll', 'loop:wind', 'loop:slide', 'loop:sparks', 'loop:flame', 'loop:scrape', 'lastlap', 'lap', ...Object.keys(SOUNDS).filter((n) => !n.includes(':'))];
/** Asked for before it was ready: still played if it comes at once. */
const late = new Map<string, { h: Heard; pan: number; until: number }>(); let busy = '', post: ((key: string) => void) | null = null, hired = false;
function hire() {
  if (hired) return; hired = true;
  // A browser that cannot start the worker does the work in the page.
  const alone = () => { post = null; void import('./synth.ts').then((m) => { post = (key) => void setTimeout(() => arrived(m.piece(key))); busy = ''; order1(); }); };
  try { const w = new Worker(new URL('./synth.worker.ts', import.meta.url), { type: 'module' }); w.onmessage = (e: MessageEvent<Piece>) => arrived(e.data); w.onerror = () => { w.terminate(); alone(); }; post = (key) => w.postMessage(key); order1(); } catch { alone(); }
}
function arrived(p: Piece) {
  busy = ''; const b = new AudioBuffer({ length: p.left.length, numberOfChannels: p.right ? 2 : 1, sampleRate: SR }); b.copyToChannel(p.left, 0); if (p.right) { b.copyToChannel(p.right, 1); if (p.key.startsWith(song)) bars.set(p.key, { b, time: p.time }); } else bufs.set(p.key, b);
  const l = late.get(p.key); late.delete(p.key); if (l && performance.now() < l.until) play(l.h, l.pan); order1();
}
/** One order at a time, so that the most urgent thing is always next: music about to be played, then noises. Before the first tap only what is heard first is made ready. */
function order1() {
  if (busy || !post || document.hidden) return; const early = !ctx; if (ctx && ctx.state !== 'running') return;
  let k = vol.sfx > 0 ? todo.find((q, i) => i < 1 && !bufs.has(q) && FIRST.includes(q)) : undefined; k ??= vol.music > 0 ? wanted().find((q) => !bars.has(q)) : undefined;
  while (!k && vol.sfx > 0 && todo.length && !(early && !FIRST.includes(todo[0]!))) { const q = todo.shift()!; if (!bufs.has(q)) k = q; } if (k) post((busy = k));
}
/** The noise if it is there; otherwise it moves to the front. */
function ready(key: string) { const b = bufs.get(key); if (!b && busy !== key && todo[0] !== key) { const i = todo.indexOf(key); if (i > 0) todo.splice(i, 1); todo.unshift(key); order1(); } return b; }

/* ---------- noises ---------- */
interface Voice { s: AudioBufferSourceNode; g: GainNode; rank: Rank; name: string }
const voices: Voice[] = [], lastAt = new Map<string, number>(), count = () => voices.length + loops.size + sounding.size; let most = 0;
/** One thing less: the least important, and among those the oldest. It fades in a moment, so nothing clicks. */
function drop(below: Rank) { let j = -1; for (let i = 0; i < voices.length; i++) if (voices[i]!.rank < below && (j < 0 || voices[i]!.rank < voices[j]!.rank)) j = i; if (j < 0) return false; const [v] = voices.splice(j, 1), t = now(); v!.g.gain.setTargetAtTime(0, t, .008); v!.s.stop(t + .05); return true; }
function play(h: Heard, pan = 0, delay = 0): Voice | null {
  const def = SOUNDS[h.name]; if (!def || !live() || vol.sfx <= 0 || h.gain < .05) return null; const t = now(), was = lastAt.get(h.name);
  // The same noise twice in a moment is mud, and so are too many at once.
  if (was !== undefined && t - was < .045 && t > 0) return null; const b = ready(h.name); if (!b) { late.set(h.name, { h, pan, until: performance.now() + 180 }); return null; }
  while (count() >= MAX - (h.rank > 2 ? 0 : h.rank ? SPARE : SPARE * 2)) if (!drop(h.rank)) return null; lastAt.set(h.name, t);
  const s = ctx!.createBufferSource(), g = ctx!.createGain(); s.buffer = b; s.playbackRate.value = h.rate * (1 + (Math.random() * 2 - 1) * def[2]); g.gain.value = Math.min(1.2, h.gain); s.connect(g);
  const p = Math.abs(pan) > .08 && sides() ? ctx!.createStereoPanner() : null; if (p) { p.pan.value = clamp(pan, -1, 1); g.connect(p).connect(out); } else g.connect(out);
  const v: Voice = { s, g, rank: h.rank, name: h.name }; voices.push(v); most = Math.max(most, count()); s.onended = () => { const i = voices.indexOf(v); if (i >= 0) voices.splice(i, 1); s.disconnect(); g.disconnect(); p?.disconnect(); }; s.start(delay ? t + delay : 0); if (h.duck) duck(...h.duck); return v;
}
const say = (name: string, gain = 1, rate = 1, rank: Rank = 2, pan = 0, delay = 0) => play({ name, gain, rate, rank }, pan, delay);

/* ---------- noises that go on ---------- */
class Loop {
  readonly s: AudioBufferSourceNode; private readonly g: GainNode; private readonly p: StereoPannerNode | null; private readonly f: BiquadFilterNode | null; private last = [-1, -1, -9, -1]; /** When it was last heard and last asked for. */ heard = now(); stamp = 0;
  constructor(readonly key: string, b: AudioBuffer, side: boolean, dull: boolean) {
    this.s = ctx!.createBufferSource(); this.g = ctx!.createGain(); this.g.gain.value = 0; this.s.buffer = b; this.s.loop = true; this.p = side && sides() ? ctx!.createStereoPanner() : null; this.f = dull ? ctx!.createBiquadFilter() : null; if (this.f) { this.f.type = 'lowpass'; this.f.Q.value = .5; this.s.connect(this.f).connect(this.g); } else this.s.connect(this.g); if (this.p) this.g.connect(this.p).connect(out); else this.g.connect(out); this.s.start(0, Math.random() * b.duration);
  }
  set(gain: number, rate: number, pan: number, bright: number) {
    const t = now(), l = this.last; if (Math.abs(gain - l[0]!) > .006) { this.g.gain.setTargetAtTime(gain, t, .04); l[0] = gain; } if (Math.abs(rate - l[1]!) > .004) { if (l[1]! < 0) this.s.playbackRate.value = rate; else this.s.playbackRate.setTargetAtTime(rate, t, .03); l[1] = rate; }
    if (this.p && Math.abs(pan - l[2]!) > .03) { this.p.pan.setTargetAtTime(clamp(pan, -1, 1), t, .06); l[2] = pan; } if (this.f && Math.abs(bright - l[3]!) > 60) { if (l[3]! < 0) this.f.frequency.value = bright; else this.f.frequency.setTargetAtTime(bright, t, .04); l[3] = bright; }
  }
  end() { const t = now(); this.g.gain.setTargetAtTime(0, t, .05); this.s.stop(t + .35); this.s.onended = () => { this.s.disconnect(); this.f?.disconnect(); this.g.disconnect(); this.p?.disconnect(); }; }
}
const loops = new Map<string, Loop>(); let stamp = 0;
/** Keeps a loop going under the name `id`. Called for every one of them each time; what is no longer asked for, or silent for a while, ends. */
function keep(id: string, key: string, gain: number, rate: number, pan = NaN, bright = 0) {
  let q = loops.get(id); if (gain < .012) { if (q && q.key === key) { q.set(0, rate, pan || 0, bright); q.stamp = now() - q.heard < .7 ? stamp : -1; } return; }
  if (q && q.key !== key) { const b = ready(key); if (!b) key = q.key; else { q.end(); loops.delete(id); q = undefined; } }
  if (!q) { const b = ready(key); if (!b || (count() >= MAX - SPARE && !drop(2))) return; loops.set(id, (q = new Loop(key, b, pan === pan, bright > 0))); most = Math.max(most, count()); } q.heard = now(); q.stamp = stamp; q.set(gain, rate, pan || 0, bright);
}
const sweep = () => { for (const [id, q] of loops) if (q.stamp !== stamp) { q.end(); loops.delete(id); } };
function quiet() { stamp++; sweep(); }

/* ---------- a race ---------- */
/** Loudness and side of a place, heard from our car: put into near and side. r: where half of it is left. */
let near = 0, side = 0; function hear(me: KartState | undefined, x: number, y: number, z: number, r: number) { if (!me) { near = .5; side = 0; return; } const dx = x - me.x, dy = (y - me.y) * 1.4, dz = z - me.z, d = Math.hypot(dx, dy, dz); near = 1 / (1 + (d / r) ** 2); side = clamp((dx * -Math.cos(me.yaw) + dz * Math.sin(me.yaw)) / (d + 5), -.8, .8); }
/** How much higher something sounds that comes closer. */
const closer = (me: KartState, x: number, z: number, vx: number, vz: number) => { const dx = x - me.x, dz = z - me.z, d = Math.hypot(dx, dz) || 1; return 1 - clamp(((vx - me.vx) * dx + (vz - me.vz) * dz) / d / 340, -.1, .1); };
interface Danger { h: HazardDef; cues: Cue[]; hum: string | null }
let track: Track | null = null, dangers: Danger[] = [], since = 0, beepAt = 0, tick0 = -1, seam = -1, place = 0, placeAt = 0, rub = { until: -1, f: 0, side: 0 };
const gears = new Map<number, Box>(), order = Array.from({ length: 12 }, () => ({ k: null as KartState | null, g: 0, pan: 0 })), at = newMoment(), at0 = newMoment();
function race(id: string) { track = trackOf(id); dangers = (track.def.hazards ?? []).map((h) => ({ h, cues: cues(h), hum: hums(h) })); tick0 = seam = -1; place = 0; gears.clear(); for (const d of dangers) for (const n of [...d.cues.map((c) => c.name), ...(d.hum ? [`loop:${d.hum}`] : []), crash(d.h)]) if (!bufs.has(n) && !todo.includes(n) && (SOUNDS[n] || n.startsWith('loop:'))) todo.splice(Math.min(todo.length, 24), 0, n); }
function engine(k: KartState, me: KartState, dt: number, gain: number, pan: number, top: number) {
  let box = gears.get(k.id); const fresh = !box; if (!box) gears.set(k.id, (box = new Box())); const mine = k === me, gas = !!(k.btn & KEY.GAS) || k.boost > 0, v = Math.abs(k.speed) / top; if (fresh) box.revs = .6 * v;
  const id = `engine${k.id}`, was = loops.get(id)?.key; let [fast, rate] = gearing(k.car, box.step(dt, v, gas, !k.ground, k.boost > 0 || k.gold > 0), was ? Number(was.slice(-1)) : -1); if (k.zap) rate *= 1.22; if (k.spin || k.squash) rate *= .72; if (!mine) rate *= closer(me, k.x, k.z, k.vx, k.vz);
  const load = box.shift > 0 ? .25 : gas && !k.spin && !k.squash ? 1 : .35; keep(id, `loop:engine:${k.car}:${fast}`, gain * (.5 + .5 * load) * (.75 + .25 * Math.min(1, box.revs)), rate, mine ? NaN : pan, mine ? 1300 + 6200 * load * (.5 + .5 * Math.min(1, box.revs)) : 0);
}
function frame(dt: number, shot: Shot | null, top: number) {
  if (!ctx) return; since += dt; if (!shot || vol.sfx <= 0) { if (loops.size) quiet(); tick0 = -1; if (!shot) return; }
  if (song && waiting && shot.tick >= GO_TICK) begin(); else if (song && !waiting && mood?.at === 'race' && shot.tick < 40) change(); // the next race on the same track
  if (since < .033 || !live() || vol.sfx <= 0) return; const step = Math.min(.1, since), t = now(); since = 0; stamp++;
  let me: KartState | undefined; for (const k of shot.karts) if (k.id === shot.me) me = k; if (!me) { sweep(); return; }
  const v = Math.abs(me.speed) / top, road = me.ground && !me.rescue ? 1 : 0, held = me.spin > 0 || me.squash > 0;
  // Engines: ours, and the nearest ones. Who is already heard stays a little longer, so that two cars side by side do not take turns.
  let n = 0; for (const k of shot.karts) { if (k === me || n >= order.length || k.rescue) continue; hear(me, k.x, k.y, k.z, 7); const g = near * (loops.has(`engine${k.id}`) ? 1.35 : 1); if (g < .05) continue; const o = order[n++]!; o.k = k; o.g = g; o.pan = side; } for (let i = n; i < order.length; i++) { order[i]!.k = null; order[i]!.g = 0; } order.sort((a, b) => b.g - a.g);
  engine(me, me, step, .64, 0, top); for (let i = 0; i < OTHERS; i++) { const o = order[i]!; if (o.k) engine(o.k, me, step, Math.min(.5, o.g * .58), o.pan, top); }
  // Wheels, and the gaps between the pieces of track (road.ts: one about every 24 units).
  const p = track?.paths[me.path]; if (p) { const rough = p.surf[me.i] === SURF_ROUGH || Math.abs(me.d) > p.half[me.i]! + .3, e = p.length / Math.max(1, Math.round(p.length / 24)), q = me.path * 1000 + Math.floor((me.loop ? me.s : me.i * p.step) / e); keep('roll', rough ? 'loop:rough' : 'loop:roll', road * .5 * Math.min(1.1, v) ** .8, (me.loop ? .85 : .62) + .6 * v); if (q !== seam) { if (seam >= 0 && road && !rough && v > .2) say('seam', .45 + .5 * Math.min(1, v), .88 + .25 * v, 0); seam = q; } }
  keep('wind', 'loop:wind', clamp((v - .5) * .7, 0, .45) + (v > .3 ? (road ? 0 : .22) + (me.loop ? .25 : 0) + (me.boost ? .12 : 0) : 0), .7 + .5 * v + (me.loop ? .25 : 0));
  keep('slide', 'loop:slide', me.drift && road && !held ? .5 : held && road && v > .15 ? .4 : 0, held ? .8 : [.9, 1, 1.12, 1.26][me.tier] ?? 1); keep('sparks', 'loop:sparks', me.drift && me.tier && road ? .4 + me.tier * .18 : 0, .8 + .16 * me.tier);
  keep('scrape', 'loop:scrape', t < rub.until ? .25 + .4 * rub.f : 0, .75 + .4 * rub.f, rub.side * .5); keep('flame', 'loop:flame', me.boost && !held ? .35 + .3 * me.push : 0, .9 + .25 * me.push);
  // Overdrive: ours, or the nearest one that comes along.
  let gold = me.gold ? .6 : 0, gp = 0; for (const k of shot.karts) if (k !== me && k.gold) { hear(me, k.x, k.y, k.z, 9); if (near * .7 > gold) { gold = near * .7; gp = side; } } keep('hyper', 'loop:hyper', gold, 1, gp);
  // Rockets and burning balls: the nearest one is heard flying. What comes for us beeps, faster the closer it is.
  let best = 0, bk = '', br = 1, bp = 0, d0 = 0; for (const q of shot.things) { if (q.kind === THING.SLIME) continue; hear(me, q.x, q.y, q.z, q.kind === THING.COMET ? 16 : 10); if (near > best) { best = near; bp = side; bk = q.kind === THING.FIRE ? 'loop:burn' : 'loop:rush'; br = (q.kind === THING.COMET ? .7 : q.kind === THING.FIRE ? 1 : q.kind === THING.SEEKER ? 1.12 : 1) * closer(me, q.x, q.z, q.vx, q.vz); } const mine = q.target === me.id; if (q.owner === me.id || q.kind === THING.FIRE || (!mine && q.kind !== THING.ROCKET)) continue; const x = me.x - q.x, z = me.z - q.z, d = Math.hypot(x, z); if (d < (mine ? 90 : 40) && (mine || x * q.vx + z * q.vz > d * Math.hypot(q.vx, q.vz) * .9) && (!d0 || d < d0)) d0 = d; }
  keep('thing', bk || loops.get('thing')?.key || 'loop:rush', best < .06 ? 0 : best * .8, br, bp); if (d0 && t > beepAt) { play({ name: 'beep', gain: .7 + .3 * clamp(1 - d0 / 60, 0, 1), rate: d0 < 18 ? 1.26 : 1, rank: 3, duck: [.12, .5] }); beepAt = t + clamp(d0 / 110, .11, .6); }
  hazards(shot.tick, me);
  // A place gained or lost, once it has settled.
  if (shot.tick < GO_TICK + 180 || me.done) place = 0; else if (!place) place = me.place; else if (me.place === place) placeAt = t; else if (t - placeAt > .35) { say(me.place < place ? 'up' : 'down', 1, 1, 2); place = me.place; placeAt = t; }
  sweep();
}
/** What moves on the track. Its sounds go by the same clock as its place, so they fit what one sees on every machine. */
function hazards(tick: number, me: KartState) {
  const from = tick0; if (tick > tick0 || tick < tick0 - 30) tick0 = tick; let hums = 0;
  for (let i = 0; i < dangers.length; i++) {
    const { h, cues: L, hum } = dangers[i]!; hazardAt(h, tick, at); if (hum && hums < 2 && at.y > -900) { hear(me, at.x, at.y, at.z, 9); if (near > .1) { hazardAt(h, tick - 6, at0); const v = at0.y < -900 ? 10 : Math.hypot(at.x - at0.x, at.y - at0.y, at.z - at0.z) * 10; hums++; keep(`hum${i}`, `loop:${hum}`, near * (hum === 'servo' ? .5 : .95), hum === 'servo' ? .8 + v * .02 : clamp(.55 + v / 32, .6, 1.5), side); } }
    if (from < 0 || tick <= from || tick - from > 30) continue;
    for (const q of L) { const ago = due(h, q, from, tick); if (ago < 0) continue; hazardAt(h, tick - ago - .01, at0); if (at0.y < -900) continue; hear(me, at0.x, at0.y, at0.z, q.r); if (near > .12) play({ name: q.name, gain: Math.min(1, near * (q.warn ? 1.35 : 1.15)), rate: 1, rank: q.warn && near > .4 ? 3 : 1, duck: q.warn && near > .45 ? [.55, .5] : undefined }, side); }
  }
}

/* ---------- events ---------- */
let rolling: Voice | null = null, best = 0;
/** The thing on the track that a car has just run into: the nearest one. */
function culprit(k: KartState, tick: number): string | undefined { let d0 = 9, name: string | undefined; for (const { h } of dangers) { if (h.kind === 'pins' || h.kind === 'gate') continue; hazardAt(h, tick, at); const d = Math.hypot(at.x - k.x, at.y - k.y, at.z - k.z); if (d < d0) { d0 = d; const n = crash(h); name = SOUNDS[n] ? n : undefined; } } return name; }
function event(e: KartEvent, mine: boolean, shot: Shot | null) {
  if (e.k === 'go' && song && waiting) begin(); if (!live()) return; const me = shot?.karts.find((k) => k.id === shot.me), score = e.k === 'hit' && !mine && !!me && e.by === me.id && e.by !== e.pid, who = 'pid' in e && shot ? shot.karts.find((k) => k.id === e.pid) : undefined;
  if (e.k === 'scrape') { if (mine) rub = { until: now() + .17, f: e.f, side: e.side }; return; }
  const byTrack = who && ((e.k === 'hit' && !e.by) || (e.k === 'bump' && !e.other)), h = soundOf(e, mine, score, byTrack ? culprit(who, shot!.tick) : undefined); if (!h) return; let pan = 0;
  if (e.k === 'blast' || e.k === 'bounce') { hear(me, e.x, e.y, e.z, e.k === 'blast' ? (e.what === 'comet' ? 40 : 20) : 11); h.gain *= near; pan = side; } else if (!mine && !score && e.k !== 'storm' && 'pid' in e) { if (!who) return; hear(me, who.x, who.y, who.z, 11); h.gain *= near * .85; pan = side; }
  if (e.k === 'lap' && mine) { if (best && e.time < best) h.name = 'best'; best = best ? Math.min(best, e.time) : e.time; }
  play(h, pan); if (mine && e.k === 'box' && me && !me.item) rolling = say('roll', .9, 1, 1, 0, .05); if (mine && e.k === 'got') { const v = rolling; rolling = null; if (v && voices.includes(v)) { v.g.gain.setTargetAtTime(0, now(), .01); v.s.stop(now() + .06); } }
}
function ui(name: string) { say(SOUNDS[name] ? name : 'click', 1, 1, 2); }

/* ---------- music ---------- */
let mood: Mood | null = null, song = '', bar = 0, gain: GainNode | null = null, waiting = false, quick = false, index = 0, nextAt = 0, total = 1; const sounding = new Set<AudioBufferSourceNode>();
function silence(fade: number) { if (!gain) return; const g = gain, t = now(), old = [...sounding]; sounding.clear(); g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, fade / 4); for (const s of old) s.stop(t + fade + .05); setTimeout(() => g.disconnect(), fade * 1000 + 300); gain = null; }
function stage() { gain = ctx!.createGain(); gain.connect(dip); }
function change() {
  if (!mood) return; song = `bar:${mood.at}:${mood.at === 'race' ? mood.track : ''}:`; total = barsOf(mood.at, mood.at === 'race' ? mood.track : ''); waiting = mood.at === 'race'; quick = false; index = bar = 0; best = 0; if (mood.at === 'race') race(mood.track); else { dangers = []; track = null; }
  for (const k of [...bars.keys()]) if (!k.startsWith(song)) bars.delete(k); if (ctx) { silence(.5); stage(); nextAt = now() + .15; } order1();
}
/** The lights are out: the waiting bars stop and the tune begins with the first beat. */
function begin() { waiting = false; if (!ctx || !song) return; silence(.1); stage(); index = 0; nextAt = now() + .02; }
/** The next bars. Before the start that is the waiting bars, and the beginning of the tune, which has to be there when the lights go out. */
const wanted = () => { const at = (i: number) => song + (i % total), w = (i: number) => song + 'v' + (i % 2); return !song ? [] : waiting ? [w(index), w(index + 1), at(0), at(1), at(2)] : [at(index), at(index + 1), at(index + 2)]; };
let ran = false, asked = -1e9, clock = -1, still = 0, tries = 0;
/** Ten times a second: hands the next bar to the audio clock, in time. */
function pump() {
  if (!ctx) return;
  // Sometimes the sound does not come back by itself after the page was hidden or the phone rang: ask again, once a second.
  if (ctx.state !== 'running') { still = 0; if (ran && !document.hidden && vol.music + vol.sfx > 0 && performance.now() - asked > 1000) { asked = performance.now(); void ctx.resume().catch(() => {}); } return; }
  // An iPhone may say that it plays while its clock stands still. Stop and go helps; if not, the next tap builds everything anew.
  if (ctx.currentTime !== clock) still = tries = 0; else if (++still >= 10) { still = 0; if (++tries < 3) void ctx.suspend().then(() => ctx?.resume()).catch(() => {}); } clock = ctx.currentTime;
  ran = true; order1(); if (!song || vol.music <= 0 || !gain) return; const t = now(), want = wanted(), b = bars.get(want[0]!); if (!b || nextAt > t + .8) return;
  const s = ctx.createBufferSource(), rate = quick ? 1.122 : 1, at = Math.max(nextAt, t + .01); s.buffer = b.b; s.playbackRate.value = rate; s.connect(gain); s.start(at); sounding.add(s); most = Math.max(most, count()); s.onended = () => { s.disconnect(); sounding.delete(s); }; nextAt = at + b.time / rate; index++; bar++;
  for (const k of bars.keys()) if (bars.size > BARS && !want.includes(k)) bars.delete(k);
}
/** The music steps back for a moment, so that something else can be heard. */
let low = 1, until = 0; function duck(seconds: number, to: number) { if (!ctx) return; const t = now(); if (t < until) { to = Math.min(to, low); seconds = Math.max(seconds, until - t); } low = to; until = t + seconds; dip.gain.cancelScheduledValues(t); dip.gain.setTargetAtTime(to, t, .025); dip.gain.setTargetAtTime(1, until, .22); }

/* ---------- on and off ---------- */
function volume(music: number, sfx: number) { vol = { music, sfx }; if (!hired && music + sfx > 0) setTimeout(hire, 300); if (!ctx) return; const t = now(); out.gain.setTargetAtTime(sfx * sfx * 1.1, t, .02); band.gain.setTargetAtTime(music * music * 1.35, t, .05); if (music + sfx <= 0) void ctx.suspend(); else if (ctx.state !== 'running' && !document.hidden) void ctx.resume().catch(() => {}); }
/** Everything louder than full scale is bent round instead of cut: the last guard behind the limiter. */
const curve = () => Float32Array.from({ length: 1025 }, (_, i) => { const x = (i / 512 - 1) * 2, a = Math.abs(x); return Math.sign(x) * (a < .7 ? a : .7 + .28 * Math.tanh((a - .7) / .28)); });
/** Browsers allow sound only after a touch, a click or a key; an iPhone also wants it again after a phone call. */
function wake() {
  if (document.hidden) return; if (ctx && tries > 1) { const old = ctx; for (const v of voices.splice(0)) v.s.onended = null; loops.clear(); sounding.clear(); gain = null; ctx = null; ran = false; still = tries = 0; void old.close().catch(() => {}); }
  if (!ctx) {
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (!C) return; try { ctx = new C({ latencyHint: handheld ? 'balanced' : 'interactive' }); } catch { return; }
    const lim = ctx.createDynamicsCompressor(), half = ctx.createGain(), guard = ctx.createWaveShaper(); lim.threshold.value = -9; lim.knee.value = 9; lim.ratio.value = 10; lim.attack.value = .002; lim.release.value = .14; half.gain.value = .36; guard.curve = curve(); lim.connect(half).connect(guard).connect(ctx.destination);
    out = ctx.createGain(); band = ctx.createGain(); dip = ctx.createGain(); out.gain.value = band.gain.value = 0; out.connect(lim); dip.connect(band).connect(lim);
    // A moment of nothing, started inside the touch, opens the sound on older iPhones.
    const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, SR); s.connect(ctx.destination); s.start(0); volume(vol.music, vol.sfx); hire(); if (mood) change(); timer ||= window.setInterval(pump, 100); ctx.onstatechange = pump;
  }
  if (ctx.state !== 'running' && vol.music + vol.sfx > 0) { waking = performance.now(); void ctx.resume().catch(() => {}); }
}
for (const e of ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click']) addEventListener(e, wake, { capture: true, passive: true });
const back = () => { if (!ctx) { if (!document.hidden) order1(); return; } if (document.hidden) void ctx.suspend(); else if (vol.music + vol.sfx > 0) void ctx.resume().catch(() => {}); };
document.addEventListener('visibilitychange', back); addEventListener('pageshow', back); addEventListener('focus', back);

export const sound: KartSound = {
  volume, frame, event, ui, mood(m) { mood = m; change(); },
  hurry(on) { if (on === quick) return; quick = on; if (on && ctx) play({ name: 'lastlap', gain: 1, rate: 1, rank: 3, duck: [1.5, .35] }, 0, .25); },
};
/** For tests and for looking under the bonnet. */
export const inspect = () => ({ state: ctx?.state ?? 'none', voices: count(), most, loops: [...loops.values()].map((q) => q.key), names: voices.map((v) => v.name), sounding: sounding.size, bars: bars.size, waiting, index, bar, todo: todo.length, noises: bufs.size, MB: Math.round([...bufs.values(), ...[...bars.values()].map((b) => b.b)].reduce((n, b) => n + b.length * b.numberOfChannels * 4, 0) / 1e4) / 100, time: ctx?.currentTime ?? 0 });
