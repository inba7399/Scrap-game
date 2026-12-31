/** The race: thin things around the picture. While driving, only transform and opacity change, and a word when it is a new word. */
import { effect } from '@preact/signals';
import { Component, type RefObject } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { trackOf } from '../../../../shared/kart/tracks/index.ts';
import { itemOf, ITEMS, THING } from '../../../../shared/kart/types.ts';
import { settleTilt } from '../input/tilt.ts';
import { colorOf, device, feed, fps, hud, map, me, mySeat, offline, panel, pictures, ping, room, seatOf } from '../store.ts';
import { drawing } from './art.ts';
import { Btn, clock, Clock, cx, FullBtn, nth, openPanel, Pic } from './bits.tsx';
import { Act, Icon } from './icons.tsx';
import { Cut } from './letters.tsx';
import { drawRoad, fitOf, px, py } from './map.ts';
import { TouchPad } from './touch.tsx';

/** Runs f with the element whenever a signal it reads changes. No component is drawn again. */
function useLive<T extends Element>(f: (e: T) => void): RefObject<T | null> { const r = useRef<T>(null); useEffect(() => effect(() => { if (r.current) f(r.current); }), []); return r; }
/** Shows a passing thing for a while whenever `key` changes (not at the start). */
function useFlash(key: unknown, ms: number) { const [on, set] = useState(false), first = useRef(true); useEffect(() => { if (first.current) { first.current = false; return; } set(true); const t = setTimeout(() => set(false), ms); return () => { clearTimeout(t); }; }, [key]); return on; }

function Place() {
  const p = hud.place.value;
  return <div class="k-card place" role="status" aria-label={`Place ${p} of ${hud.of.value}`}><span class="now" key={p}><Cut text={String(p)} cut cls="nr" /><Cut text={nth(p)} cut low cls="th" /></span><Cut text={`/${hud.of.value}`} cls="of" /></div>;
}
/** Finger steering leaves less room and less power: whole seconds there, tenths elsewhere. */
function Time() {
  const e = useLive<HTMLSpanElement>((el) => { const t = hud.time.value, s = clock(device.value === 'touch' ? Math.floor(t / 60) * 60 : t, device.value === 'touch' ? 0 : 1); if (el.textContent !== s) el.textContent = s; });
  return <span class="t" ref={e} />;
}
const Laps = () => <div class="k-paper laps"><p class="lap"><span>Lap</span><b>{Math.max(1, Math.min(hud.lap.value, hud.laps.value))}</b><i>/{hud.laps.value}</i></p><p class="time"><Time />{hud.best.value ? <em>Best {clock(hud.best.value)}</em> : null}</p></div>;

const DOT: Record<number, string> = { [THING.ROCKET]: '#ff7a45', [THING.SEEKER]: '#3fd0c4', [THING.COMET]: '#ffd257', [THING.JAM]: '#d2375c', [THING.BOMB]: '#ff4a3a' };
/** The road is drawn once. The heads move on a small canvas of their own, 24 times a second. */
class MapBox extends Component<{ track: string }> {
  private road: HTMLCanvasElement | null = null; private top: HTMLCanvasElement | null = null; private raf = 0; private faces = new Map<string, HTMLImageElement>();
  override shouldComponentUpdate() { return false; }
  override componentDidMount() {
    const t = trackOf(this.props.track), box = this.road!.parentElement!.clientWidth || 150, big = Math.round(box * Math.min(2, devicePixelRatio)), small = Math.min(200, big), rim = 0.12;
    this.road!.width = this.road!.height = big; drawRoad(this.road!.getContext('2d')!, t, fitOf(t, big, big * rim), big * 0.085);
    this.top!.width = this.top!.height = small; const c = this.top!.getContext('2d')!, f = fitOf(t, small, small * rim), R = small * 0.066; let at = 0, clean = true;
    const step = (now: number) => {
      this.raf = requestAnimationFrame(step); if (now - at < 40) return; at = now; if (!map.karts.length && clean) return;
      c.clearRect(0, 0, small, small); clean = !map.karts.length;
      for (const q of map.things) { c.fillStyle = DOT[q.kind] ?? '#fff'; c.beginPath(); c.arc(px(f, q.x), py(f, q.z), R * 0.42, 0, 7); c.fill(); }
      const own = me.value; for (const last of [false, true]) for (const k of map.karts) { if ((k.id === own) !== last || k.out) continue; this.head(c, px(f, k.x), py(f, k.z), k.yaw, k.id, last ? R * 1.32 : R, last); }
    };
    this.raf = requestAnimationFrame(step);
  }
  private head(c: CanvasRenderingContext2D, x: number, y: number, yaw: number, id: number, r: number, own: boolean) {
    if (own) { c.save(); c.translate(x, y); c.rotate(-yaw); c.fillStyle = '#fff6dc'; c.beginPath(); c.moveTo(0, -r * 1.75); c.lineTo(r * 0.7, -r * 0.9); c.lineTo(-r * 0.7, -r * 0.9); c.fill(); c.restore(); }
    c.fillStyle = own ? '#fff6dc' : '#2b1b10'; c.beginPath(); c.arc(x, y, r * 1.12, 0, 7); c.fill(); c.fillStyle = colorOf(id); c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    const n = `racer:${seatOf(id)?.racer ?? 0}`, src = pictures.value[n] || drawing(n); let i = this.faces.get(src); if (!i) { i = new Image(); i.src = src; this.faces.set(src, i); }
    if (i.complete && i.naturalWidth) c.drawImage(i, x - r * 0.88, y - r * 0.92, r * 1.76, r * 1.76);
  }
  override componentWillUnmount() { cancelAnimationFrame(this.raf); }
  render() { return <div class="mapbox" aria-hidden="true"><canvas ref={(e) => { this.road = e; }} /><canvas ref={(e) => { this.top = e; }} /></div>; }
}

const ROLL = ['key', 'rocket', 'jam', 'shield', 'seeker', 'bomb', 'gold', 'ink', 'key'] as const;
/** What is in the box: spinning, one thing, or nothing. */
export function ItemView() {
  const id = itemOf(hud.item.value), n = hud.uses.value;
  if (hud.rolling.value) return <span class="reel"><span>{ROLL.map((k, i) => <Pic key={i} n={`item:${k}`} />)}</span></span>;
  return id ? <span class="held" key={id}><Pic n={`item:${id}`} alt={ITEMS[hud.item.value - 1]?.name} />{n > 1 ? <em>{Array.from({ length: n }, (_, i) => <i key={i} />)}</em> : null}</span> : null;
}
/** Stopwatch: cream dial, brass ring. The ring glows with the drift boost that is ready. */
export function Gauge() {
  const needle = useLive<HTMLElement>((e) => { const f = Math.min(1.06, Math.abs(hud.speed.value) / (hud.top.value * 1.3 || 1)); e.style.transform = `rotate(${(-128 + 256 * f).toFixed(1)}deg)`; });
  const ring = useLive<HTMLElement>((e) => { e.dataset.tier = String(hud.tier.value); }), glow = useLive<HTMLElement>((e) => { e.style.opacity = hud.boost.value ? '1' : '0'; });
  return (
    <div class="gauge" aria-hidden="true">
      <Dial /><i class="flame" ref={glow} /><span class="tiers" ref={ring}><i /><i /><i /></span><i class="needle" ref={needle}><b /></i><i class="cap2" />
      <span class="count"><Icon n="button" /><b>{hud.buttons.value}</b></span>
    </div>
  );
}
/** Piece of the scale between two angles (0 = up, clockwise). */
const wedge = (a: number, b: number, R: number, r: number) => { const q = (l: number, d: number) => `${(100 + l * Math.sin((d * Math.PI) / 180)).toFixed(1)} ${(110 - l * Math.cos((d * Math.PI) / 180)).toFixed(1)}`; return `M${q(R, a)}A${R} ${R} 0 0 1 ${q(R, b)}L${q(r, b)}A${r} ${r} 0 0 0 ${q(r, a)}z`; };
const Dial = () => (
  <svg viewBox="0 0 200 212" class="dial">
    <defs><linearGradient id="br" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4dc97" /><stop offset=".45" stop-color="#b98a35" /><stop offset="1" stop-color="#6e4b16" /></linearGradient><radialGradient id="fc" cx=".45" cy=".4" r=".65"><stop offset="0" stop-color="#fbf2dc" /><stop offset="1" stop-color="#dcc79c" /></radialGradient></defs>
    <g fill="url(#br)" stroke="#4a3110" stroke-width="2"><path d="M88 0h24v10H88zM92 9h16v14H92z" /><path d="M150 24l12-12 12 12-12 12zM26 36L38 24l10 10-12 12z" /></g>
    <circle cx="100" cy="114" r="97" fill="rgba(20,10,2,.35)" /><circle cx="100" cy="110" r="96" fill="url(#br)" stroke="#4a3110" stroke-width="2.500" /><circle cx="100" cy="110" r="82" fill="#6e4b16" /><circle cx="100" cy="110" r="79" fill="url(#fc)" />
    <path d={wedge(94, 128, 74, 54)} fill="#b8352c" />
    <g stroke="#3a2616" stroke-linecap="round">{Array.from({ length: 33 }, (_, i) => { const a = ((-128 + i * 8 - 90) * Math.PI) / 180, l = i % 4 ? 68 : 60; return <path key={i} stroke-width={i % 4 ? 1.8 : 3.6} d={`M${(100 + 73 * Math.cos(a)).toFixed(1)} ${(110 + 73 * Math.sin(a)).toFixed(1)}L${(100 + l * Math.cos(a)).toFixed(1)} ${(110 + l * Math.sin(a)).toFixed(1)}`} />; })}</g>
    <circle cx="100" cy="110" r="38" fill="none" stroke="#b98a35" stroke-width="4" stroke-dasharray="150 90" transform="rotate(140 100 110)" />
  </svg>
);

const INK = [[8, 14, 30, 0.02, 20], [70, 4, 34, 0.12, -30], [30, 52, 26, 0.3, 75], [80, 58, 30, 0.2, 140], [47, 22, 20, 0.45, 10]] as const;
/** A few solid blots that shrink as the ink dries. */
function Ink() {
  const e = useLive<HTMLDivElement>((box) => { const k = hud.ink.value; box.style.visibility = k > 0 ? 'visible' : 'hidden'; if (k <= 0) return; [...box.children].forEach((b, i) => { const [x, y, , late, t] = INK[i]!, s = Math.max(0, Math.min(1, (k - late) * 2.6)); (b as HTMLElement).style.transform = `translate3d(${x}vw, ${y}vh, 0) translate(-30%, -30%) rotate(${t}deg) scale(${s.toFixed(3)})`; }); });
  return <div class="ink" ref={e} aria-hidden="true">{INK.map(([, , w], i) => <svg key={i} viewBox="0 0 100 100" style={{ width: `${w}vmax` }}><path d="M50 8c10-6 14 8 24 8s18 8 14 20 10 14 6 26-16 8-20 18-18 14-26 8-18 8-28 0-4-18-12-26-4-20 6-24 2-18 14-20 14-6 22-10z" fill="#15172f" /><path d="M36 26q8-8 18-6" stroke="#3b4070" stroke-width="4" fill="none" stroke-linecap="round" /><circle cx="94" cy="14" r="4" fill="#15172f" /><circle cx="6" cy="22" r="3" fill="#15172f" /><circle cx="90" cy="92" r="3.500" fill="#15172f" /></svg>)}</div>;
}
function Alarm() { const e = useLive<HTMLDivElement>((el) => { const d = hud.alarm.value; el.style.opacity = d > 0 ? '1' : '0'; el.style.transform = `scale(${(0.8 + 0.45 * Math.max(0, 1 - d / 70)).toFixed(2)})`; el.dataset.near = String(d > 0 && d < 25); }); return <div class="alarm" ref={e} aria-hidden="true"><Icon n="turnback" /><Pic n="item:seeker" /></div>; }

function Lights() {
  const n = hud.light.value; useEffect(() => { if (n >= 1 && n <= 3) settleTilt(); }, [n]);
  if (n < 0) return null; if (n >= 4) return <div class="go"><Cut text="Go!" cut crook={4} /></div>;
  return <div class="lights k-wood" role="status" aria-label={`Start light ${n}`}>{[1, 2, 3].map((i) => <i key={i} class={i <= n ? 'on' : ''} />)}</div>;
}
function Banner() {
  const l = hud.lap.value, last = l >= hud.laps.value, on = useFlash(l, 2200);
  return on && l > 1 && l <= hud.laps.value && !hud.done.value ? <div class={cx('banner', last ? 'k-red' : 'k-paper')} role="status"><Cut text={last ? 'Last lap!' : `Lap ${l}`} /></div> : null;
}
function Note({ q }: { q: { id: number; text: string; color: string } }) { const [on, set] = useState(true); useEffect(() => { const t = setTimeout(() => set(false), 4500); return () => clearTimeout(t); }, []); return on ? <li class="k-paper" style={{ '--c': q.color }}>{q.text}</li> : null; }
const Feed = () => <ul class="feed" aria-live="polite">{feed.value.slice(0, 3).map((q) => <Note key={q.id} q={q} />)}</ul>;
/** What is on us right now. */
const State = () => <div class="state">{hud.shield.value ? <Pic key="s" n="item:shield" /> : null}{hud.gold.value ? <Pic key="g" n="item:gold" /> : null}{hud.zap.value ? <Pic key="z" n="item:zap" /> : null}</div>;

function Done() {
  const p = hud.place.value, late = mySeat.value?.waiting;
  if (late) return <p class="watch k-paper">You are watching. You drive in the next race.</p>;
  return hud.done.value ? <div class="done k-card"><Cut text="Finish!" cut /><p><b>{p}{nth(p)}</b> in {clock(hud.time.value)}</p><p class="note">The others are still on their way. <Clock /></p></div> : null;
}
export function RaceScreen() {
  const touch = device.value === 'touch', driving = !hud.done.value && !mySeat.value?.waiting;
  return (
    <div class={cx('hud', touch && 'touch')}>
      <Ink />
      <div class="tl"><div class="corner"><Btn icon="menu" bare label="Menu" cls="menubtn" onClick={() => openPanel('pause')} /><FullBtn bare /></div>{mySeat.value?.waiting ? null : <Place />}<Laps /></div>
      <div class="tr"><MapBox key={room.value!.track} track={room.value!.track} /><Feed /></div>
      {touch && driving && panel.value === 'none' ? <TouchPad /> : null}
      <div class="dash"><State />{touch || !driving ? null : <div class="k-leather itembox"><span class="well"><ItemView /></span><Act a="item" /></div>}<Gauge /></div>
      <div class="top"><Lights /><Banner />{hud.wrong.value ? <div class="wrong k-red" role="alert"><Icon n="turnback" /><Cut text="Wrong way" /></div> : null}</div>
      {driving ? <Alarm /> : null}<Done />
      <p class="net" aria-hidden="true">{offline.value ? '' : `${ping.value} ms  `}{fps.value} fps</p>
    </div>
  );
}
