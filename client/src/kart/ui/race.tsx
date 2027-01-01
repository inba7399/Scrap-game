/** The race: thin things around the picture. While driving, only transform and opacity change, and a word when it is a new word. */
import { effect } from '@preact/signals';
import { Component, type RefObject } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { trackOf } from '../../../../shared/kart/tracks/index.ts';
import { BUBBLES, itemOf, ITEMS, THING } from '../../../../shared/kart/types.ts';
import { settleTilt } from '../input/tilt.ts';
import { colorOf, device, feed, fps, hud, map, me, mySeat, offline, panel, ping, room, settings } from '../store.ts';
import { Btn, clock, Clock, cx, FullBtn, nth, openPanel, Pic } from './bits.tsx';
import { Act, Arrows, Icon } from './icons.tsx';
import { Cut } from './letters.tsx';
import { drawRoad, fitOf, px, py } from './map.ts';
import { TouchPad } from './touch.tsx';

/** Runs f with the element whenever a signal it reads changes. No component is drawn again. */
function useLive<T extends Element>(f: (e: T) => void): RefObject<T | null> { const r = useRef<T>(null); useEffect(() => effect(() => { if (r.current) f(r.current); }), []); return r; }
/** Shows a passing thing for a while whenever `key` changes (not at the start). */
function useFlash(key: unknown, ms: number) { const [on, set] = useState(false), first = useRef(true); useEffect(() => { if (first.current) { first.current = false; return; } set(true); const t = setTimeout(() => set(false), ms); return () => { clearTimeout(t); }; }, [key]); return on; }

function Place() {
  const p = hud.place.value;
  return <div class="place" role="status" aria-label={`Place ${p} of ${hud.of.value}`}><span class="now" key={p}><Cut text={String(p)} rim cls="nr" /></span><span class="by"><Cut text={nth(p)} rim cls="th" /><Cut text={`/${hud.of.value}`} rim cls="of" /></span></div>;
}
/** Finger steering leaves less room and less power: whole seconds there, tenths elsewhere. */
function Time() {
  const e = useLive<HTMLSpanElement>((el) => { const t = hud.time.value, s = clock(device.value === 'touch' ? Math.floor(t / 60) * 60 : t, device.value === 'touch' ? 0 : 1); if (el.textContent !== s) el.textContent = s === '-' ? '0:00' : s; });
  return <span class="t" ref={e} />;
}
const Laps = () => <div class="laps"><p class="lap"><span>Lap</span><b>{Math.max(1, Math.min(hud.lap.value, hud.laps.value))}</b><i>/{hud.laps.value}</i></p><p class="time"><Icon n="clock" /><Time /></p>{hud.best.value ? <p class="bestlap">Best {clock(hud.best.value)}</p> : null}</div>;

const THINGS: Record<number, string> = { [THING.ROCKET]: '#c45cff', [THING.SEEKER]: '#ff4a3a', [THING.COMET]: '#56c8ff', [THING.SLIME]: '#a4ea1e', [THING.FIRE]: '#ffd23a' };
/** The track is drawn once. The dots move on a small canvas of their own, 24 times a second. */
class MapBox extends Component<{ track: string }> {
  private road: HTMLCanvasElement | null = null; private top: HTMLCanvasElement | null = null; private raf = 0;
  override shouldComponentUpdate() { return false; }
  override componentDidMount() {
    const t = trackOf(this.props.track), box = this.road!.parentElement!, W = box.clientWidth || 150, H = box.clientHeight || 110, k = Math.min(2, devicePixelRatio), rim = 11;
    for (const e of [this.road!, this.top!]) { e.width = Math.round(W * k); e.height = Math.round(H * k); }
    const a = this.road!.getContext('2d')!, c = this.top!.getContext('2d')!, f = fitOf(t, W, H, rim), R = Math.max(4.4, W * 0.034); a.scale(k, k); c.scale(k, k); drawRoad(a, t, f, Math.max(6, W * 0.05)); let at = 0, clean = true;
    const dot = (x: number, y: number, r: number, color: string, rim = '#fff') => { c.fillStyle = '#0a1026'; c.beginPath(); c.arc(x, y, r + 2.2, 0, 7); c.fill(); c.fillStyle = rim; c.beginPath(); c.arc(x, y, r + 1, 0, 7); c.fill(); c.fillStyle = color; c.beginPath(); c.arc(x, y, r - 0.4, 0, 7); c.fill(); };
    const step = (now: number) => {
      this.raf = requestAnimationFrame(step); if (now - at < 40) return; at = now; if (!map.karts.length && clean) return;
      c.clearRect(0, 0, W, H); clean = !map.karts.length;
      for (const q of map.things) { c.fillStyle = THINGS[q.kind] ?? '#fff'; c.beginPath(); c.arc(px(f, q.x), py(f, q.z), R * 0.46, 0, 7); c.fill(); }
      const own = me.value; for (const last of [false, true]) for (const q of map.karts) {
        if ((q.id === own) !== last || q.out) continue; const x = px(f, q.x), y = py(f, q.z), r = last ? R * 1.25 : R * 0.86;
        if (last) { c.save(); c.translate(x, y); c.rotate(-q.yaw); c.fillStyle = '#fff'; c.strokeStyle = '#0a1026'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(0, -r * 2.2); c.lineTo(r * 0.95, -r * 0.5); c.lineTo(-r * 0.95, -r * 0.5); c.closePath(); c.stroke(); c.fill(); c.restore(); }
        dot(x, y, r, colorOf(q.id));
      }
    };
    this.raf = requestAnimationFrame(step);
  }
  override componentWillUnmount() { cancelAnimationFrame(this.raf); }
  render() { return <div class="mapbox" aria-hidden="true"><canvas ref={(e) => { this.road = e; }} /><canvas ref={(e) => { this.top = e; }} /></div>; }
}

const REEL = ['turbo', 'rocket', 'slime', 'shield', 'seeker', 'fire', 'zap', 'comet', 'turbo'] as const;
/** What is in the bubble: still being drawn, one thing, or nothing. */
export function ItemView() {
  const id = itemOf(hud.item.value), n = hud.uses.value, q = ITEMS[hud.item.value - 1];
  if (hud.rolling.value) return <span class="reel"><span>{REEL.map((k, i) => <Pic key={i} n={`item:${k}`} />)}</span></span>;
  return id ? <span class="held" key={id} style={{ '--b': BUBBLES.find((b) => b.id === q?.bubble)?.color }}><Pic n={`item:${id}`} alt={q?.name} />{n > 1 ? <em>{Array.from({ length: n }, (_, i) => <i key={i} />)}</em> : null}</span> : null;
}
/** Piece of the scale between two angles (0 = up, clockwise). */
const wedge = (a: number, b: number, R: number, r: number) => { const q = (l: number, d: number) => `${(100 + l * Math.sin((d * Math.PI) / 180)).toFixed(1)} ${(100 - l * Math.cos((d * Math.PI) / 180)).toFixed(1)}`; return `M${q(R, a)}A${R} ${R} 0 0 1 ${q(R, b)}L${q(r, b)}A${r} ${r} 0 0 0 ${q(r, a)}z`; };
/** Angles of the needle: standing still, and as fast as a boost gets (1.3 times the top speed). */
const A0 = -120, A1 = 120, TOP = A0 + (A1 - A0) / 1.3;
const Dial = () => (
  <svg viewBox="0 0 200 172" class="dial">
    <defs><linearGradient id="d-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" /><stop offset=".3" stop-color="#8d9bb3" /><stop offset=".55" stop-color="#f4f7fb" /><stop offset="1" stop-color="#4d5a73" /></linearGradient><linearGradient id="d-hot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fd0ff" /><stop offset="1" stop-color="#1672f0" /></linearGradient></defs>
    <path d="M35 172A97 97 0 1 1 165 172z" fill="url(#d-rim)" /><path d="M38.800 166A90 90 0 1 1 161.200 166z" fill="#0a1026" /><path d="M42 163A86 86 0 1 1 158 163z" fill="#101a3c" />
    {Array.from({ length: 13 }, (_, i) => { const a = A0 + (i * (A1 - A0)) / 13; return <path key={i} d={wedge(a + 1.6, a + (A1 - A0) / 13 - 1.6, 80, 62)} fill={a + 4 < TOP ? '#f26a1b' : 'url(#d-hot)'} opacity={a + 4 < TOP ? 0.35 + i * 0.065 : 1} />; })}
  </svg>
);
/** Speed in the big numbers of a toy, and how much a boost adds. The lamps show the boost that a drift has earned. */
export function Gauge() {
  const needle = useLive<HTMLElement>((e) => { const f = Math.min(1, hud.speed.value / (hud.top.value * 1.3 || 1)); e.style.transform = `rotate(${(A0 + (A1 - A0) * f).toFixed(1)}deg)`; });
  const num = useLive<HTMLElement>((e) => { const s = String(Math.round(hud.speed.value * 2) * 5); if (e.textContent !== s) e.textContent = s; });
  const lamps = useLive<HTMLElement>((e) => { e.dataset.tier = String(hud.tier.value); }), hot = useLive<HTMLElement>((e) => { e.style.opacity = hud.boost.value ? '1' : '0'; });
  return (
    <div class="gauge" aria-hidden="true">
      <Dial /><i class="needle" ref={needle}><b /></i><span class="kmh"><b ref={num}>0</b><small>km/h</small></span>
      <span class="boost" ref={hot}>Boost</span><span class="tiers" ref={lamps}><i /><i /><i /></span>
      <span class="count"><Icon n="gold" /><b>{hud.wheels.value}</b></span>
    </div>
  );
}
function Alarm() { const e = useLive<HTMLDivElement>((el) => { const d = hud.alarm.value; el.style.opacity = d > 0 ? '1' : '0'; el.style.transform = `scale(${(0.8 + 0.4 * Math.max(0, 1 - d / 70)).toFixed(2)})`; el.dataset.near = String(d > 0 && d < 25); }); return <div class="alarm" ref={e} aria-hidden="true"><Icon n="turnback" /><Pic n="item:seeker" /></div>; }

/** The lamps, and a word that tells when to press for a flying start: with the third lamp. */
function Lights() {
  const n = hud.light.value; useEffect(() => { if (n >= 1 && n <= 3) settleTilt(); }, [n]);
  if (n < 0) return null; if (n >= 4) return <div class="go"><Cut text="Go!" rim /></div>;
  const press = device.value === 'touch' && settings.value.autoGas ? 'Hold Drift!' : 'Gas!';
  return <div class="lights" role="status" aria-label={`Start light ${n}`}><span>{[1, 2, 3].map((i) => <i key={i} class={i <= n ? 'on' : ''} />)}</span><Cut text={n < 2 ? 'Ready' : n < 3 ? 'Set' : press} /></div>;
}
function Banner() {
  const l = hud.lap.value, last = l >= hud.laps.value, on = useFlash(l, 2200);
  return on && l > 1 && l <= hud.laps.value && !hud.done.value ? <div class={cx('sign banner', last && 'last')} role="status">{last ? <Arrows /> : null}<Cut text={last ? 'Final lap' : `Lap ${l}`} />{last ? <Arrows /> : null}</div> : null;
}
function Note({ q }: { q: { id: number; text: string; color: string } }) { const [on, set] = useState(true); useEffect(() => { const t = setTimeout(() => set(false), 4500); return () => clearTimeout(t); }, []); return on ? <li style={{ '--c': q.color }}>{q.text}</li> : null; }
const Feed = () => <ul class="feed" aria-live="polite">{feed.value.slice(0, 3).map((q) => <Note key={q.id} q={q} />)}</ul>;
/** What is on us right now. */
const State = () => <div class="state">{hud.shield.value ? <Pic key="s" n="item:shield" /> : null}{hud.gold.value ? <Pic key="g" n="item:drive" /> : null}{hud.zap.value ? <Pic key="z" n="item:storm" /> : null}</div>;

function Done() {
  const p = hud.place.value;
  if (mySeat.value?.waiting) return <p class="watch chip">You are watching. You drive in the next race.</p>;
  return hud.done.value ? <div class="done pan railed"><Cut text="Finish" /><p><b>{p}{nth(p)}</b><span>{clock(hud.time.value)}</span></p><p class="note">The others are still driving. <Clock /></p></div> : null;
}
export function RaceScreen() {
  const touch = device.value === 'touch', driving = !hud.done.value && !mySeat.value?.waiting;
  return (
    <div class={cx('hud', touch && 'touch')}>
      <div class="tl"><div class="corner"><Btn icon="menu" bare label="Menu" cls="menubtn" onClick={() => openPanel('pause')} /><FullBtn bare /></div>{mySeat.value?.waiting ? null : <Place />}<Laps /></div>
      <div class="tr">{touch ? <Gauge /> : null}<div class="trm"><MapBox key={room.value!.track} track={room.value!.track} /><Feed /></div></div>
      {touch && driving && panel.value === 'none' ? <TouchPad /> : null}
      <div class="dash"><State />{touch || !driving ? null : <div class="itembox"><span class="well"><ItemView /></span><Act a="item" /></div>}{touch ? null : <Gauge />}</div>
      <div class="top"><Lights /><Banner />{hud.wrong.value ? <div class="sign wrong" role="alert"><Icon n="turnback" /><Cut text="Wrong way" /></div> : null}</div>
      {driving ? <Alarm /> : null}<Done />
      <p class="net" aria-hidden="true">{offline.value ? '' : `${ping.value} ms  `}{fps.value} fps</p>
    </div>
  );
}
