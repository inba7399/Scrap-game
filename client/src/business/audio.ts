/** Plays the sound of Indian Business. Everything is computed (noises.ts), there are no files, and it is computed in a worker.
 *  A phone must not get warm from it: noises and whole lines of the tune arrive ready mixed, never more than 24 nodes are alive,
 *  and nothing at all runs before the first touch, while the page is hidden or while everything is turned down. */
import type { GameEvent } from '../../../shared/business/types.ts';
import { handheld } from '../device.ts';
import { cardMood, type Piece, soundOf, SOUNDS, SR } from './noises.ts';

export interface BusinessSound {
  /** 0..1 each. */ volume(music: number, sfx: number): void;
  /** The table shows this now. mine: somebody at this device is in it. speed as the table shows it: 1 normal, 2 quick, 3 at once. */ event(e: GameEvent, mine: boolean, speed: number): void;
  /** click tick no pick letter back join step, and emote:<n> */ ui(name: string): void;
}
const NODES = handheld ? 24 : 40, ALWAYS = 3;
let ctx: AudioContext | null = null, out: GainNode, band: GainNode, vol = { music: .5, sfx: .8 }, waking = -1e9, timer = 0;
const now = () => ctx!.currentTime, live = () => !!ctx && (ctx.state === 'running' || performance.now() - waking < 400);

/* ---------- the worker ---------- */
const bufs = new Map<string, AudioBuffer>(), lines = new Map<string, { b: AudioBuffer; time: number }>();
/** Noises nobody has asked for yet, in the order in which they will be needed. */
const todo = [...new Set([...['click', 'pick', 'back', 'tick', 'no', 'dice', 'turn', 'step', 'deed', 'notes', 'coins', 'bid', 'fold', 'hammer', 'sold', 'flip', 'good', 'bad'], ...Object.keys(SOUNDS)])];
/** Asked for before it was ready: still played if it comes at once. */
const late = new Map<string, { gain: number; wait: number; until: number }>(); let busy = '', post: ((key: string) => void) | null = null;
function hire() {
  // A browser that cannot start the worker does the work in the page.
  const alone = () => { post = null; void import('./noises.ts').then((m) => { post = (key) => void setTimeout(() => arrived(m.piece(key))); busy = ''; }); };
  try { const w = new Worker(new URL('./noises.worker.ts', import.meta.url), { type: 'module' }); w.onmessage = (e: MessageEvent<Piece>) => arrived(e.data); w.onerror = () => { w.terminate(); alone(); }; post = (key) => w.postMessage(key); } catch { alone(); }
}
function arrived(p: Piece) {
  busy = ''; const b = ctx!.createBuffer(p.right ? 2 : 1, p.left.length, SR); b.copyToChannel(p.left, 0); if (p.right) b.copyToChannel(p.right, 1); if (p.time) lines.set(p.key, { b, time: p.time }); else bufs.set(p.key, b);
  const l = late.get(p.key); late.delete(p.key); if (l && performance.now() < l.until) play(p.key, l.gain, l.wait); order();
}
/** One order at a time, so that the most urgent thing is always next: the line of the tune that is about to be played, then noises, then the line after it. */
function order() {
  if (busy || !post || !ctx || ctx.state !== 'running') return; const want = vol.music > 0 ? [key(index), key(index + 1)].filter((q) => !lines.has(q)) : []; let k = nextAt - now() < 4 ? want[0] : undefined;
  while (!k && vol.sfx > 0 && todo.length) { const q = todo.shift()!; if (!bufs.has(q)) k = q; } k ??= want[0]; if (k) post((busy = k));
}
/** The noise if it is there; otherwise it moves to the front. */
function ready(name: string) { const b = bufs.get(name); if (!b && busy !== name && todo[0] !== name) { const i = todo.indexOf(name); if (i > 0) todo.splice(i, 1); todo.unshift(name); } return b; }

/* ---------- noises ---------- */
const lastAt = new Map<string, number>(); /** Sounding nodes. */ let nodes = ALWAYS;
function play(name: string, gain = 1, wait = 0) {
  const def = SOUNDS[name]; if (!def || !live() || vol.sfx <= 0) return; const t = now(), was = lastAt.get(name);
  // The same noise twice in a moment is mud, and so are too many at once.
  if ((was !== undefined && t - was < .04 && t > 0) || nodes + 2 > NODES - 1) return; const b = ready(name); if (!b) { late.set(name, { gain, wait, until: performance.now() + 180 }); return; } lastAt.set(name, t);
  const s = ctx!.createBufferSource(), g = ctx!.createGain(); s.buffer = b; s.playbackRate.value = 1 + (Math.random() * 2 - 1) * def[2]; g.gain.value = Math.min(1.2, def[1] * gain); s.connect(g).connect(out); nodes += 2;
  s.onended = () => { nodes -= 2; s.disconnect(); g.disconnect(); }; s.start(wait > 0 ? t + wait : 0, Math.max(0, -wait));
}
function event(e: GameEvent, mine: boolean, speed: number) {
  const q = soundOf(e, mine, speed); if (!q || !live()) return; let [name, gain] = q; const [, , wait] = q;
  if (speed > 2 && (e.k === 'dice' || e.k === 'turn' || e.k === 'pay')) gain *= .6; if (e.k === 'over' || e.k === 'bankrupt') duck(e.k === 'over' ? 3.4 : 2.2); if (e.k === 'pay' && e.why === 'go') duck(1.2);
  play(name, gain, wait); if (e.k === 'card') play(cardMood(e.deck, e.n), mine ? .9 : .5, speed > 1 ? .25 : .6);
}
function ui(name: string) { play(SOUNDS[name] ? name : 'click'); }

/* ---------- the tune ---------- */
const seed = (Math.random() * 2 ** 31) | 0; let index = 0, nextAt = 0, ran = false, asked = -1e9; const key = (n: number) => `line:${n}:${seed}`;
/** A few times a second: hands the next line to the audio clock, in time. */
function pump() {
  if (!ctx) return;
  // Sometimes the sound does not come back by itself after the page was hidden or the phone rang: ask again, once a second.
  if (ctx.state !== 'running') { if (ran && !document.hidden && vol.music + vol.sfx > 0 && performance.now() - asked > 1000) { asked = performance.now(); void ctx.resume().catch(() => {}); } return; }
  ran = true; order(); if (vol.music <= 0) return; const t = now(), l = lines.get(key(index)); if (!l || nextAt > t + .8) return;
  const s = ctx.createBufferSource(), at = Math.max(nextAt, t + .05); s.buffer = l.b; s.connect(band); s.start(at); nodes++; s.onended = () => { s.disconnect(); nodes--; }; nextAt = at + l.time; lines.delete(key(index)); index++;
}
function duck(seconds: number) { if (!ctx) return; const t = now(), v = loud(); band.gain.cancelScheduledValues(t); band.gain.setTargetAtTime(v * .25, t, .08); band.gain.setTargetAtTime(v, t + seconds, .6); }

/* ---------- on and off ---------- */
/** The tune stays behind the noises, also when both are turned up. */
const loud = () => vol.music ** 2 * .8;
function volume(music: number, sfx: number) { vol = { music, sfx }; if (!ctx) return; const t = now(); out.gain.setTargetAtTime(sfx * sfx * 1.1, t, .02); band.gain.cancelScheduledValues(t); band.gain.setTargetAtTime(loud(), t, .05); if (music + sfx <= 0) void ctx.suspend(); else if (ctx.state === 'suspended' && !document.hidden) void ctx.resume().catch(() => {}); }
/** Browsers allow sound only after a touch, a click or a key; an iPhone also wants it again after a phone call. */
function wake() {
  if (document.hidden) return;
  if (!ctx) {
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (!C) return;
    try { ctx = new C({ latencyHint: handheld ? 'balanced' : 'interactive' }); } catch { return; }
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -8; lim.knee.value = 8; lim.ratio.value = 9; lim.attack.value = .003; lim.release.value = .15; lim.connect(ctx.destination); out = ctx.createGain(); band = ctx.createGain(); out.gain.value = band.gain.value = 0; out.connect(lim); band.connect(lim);
    // A moment of nothing, started inside the touch, opens the sound on older iPhones.
    const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, SR); s.connect(ctx.destination); s.start(0); nextAt = ctx.currentTime + 1.2; volume(vol.music, vol.sfx); hire(); timer ||= window.setInterval(pump, 200); ctx.onstatechange = pump;
  }
  if (ctx.state !== 'running' && vol.music + vol.sfx > 0) { waking = performance.now(); void ctx.resume().catch(() => {}); }
}
for (const e of ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click']) addEventListener(e, wake, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) void ctx.suspend(); else if (vol.music + vol.sfx > 0) void ctx.resume().catch(() => {}); });

export const sound: BusinessSound = { volume, event, ui };
/** For tests and for looking under the bonnet. */
export const inspect = () => ({ state: ctx?.state ?? 'none', nodes, lines: lines.size, index, todo: todo.length, bufs: bufs.size, time: ctx?.currentTime ?? 0 });
