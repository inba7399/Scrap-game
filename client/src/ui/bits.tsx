/** Small building blocks of the screens. */
import type { ComponentChildren, RefObject } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Seat } from '../../../shared/protocol.ts';
import { sfx } from '../audio.ts';
import { colorOf, type Game } from '../game.ts';
import { device, left, panel, pictures, room, seatOf, toast } from '../store.ts';
import { Icon, type IconName } from './icons.tsx';
import { Big, Stencil } from './stencil.tsx';

/** Set once by mountUI. There is only one game. */
export let game: Game;
export const setGame = (g: Game) => { game = g; };
export const cx = (...a: (string | number | boolean | null | undefined)[]) => a.filter(Boolean).join(' ');

type Kind = 'go' | 'btn' | 'teal' | 'bad' | 'flat';
interface BtnProps { kind?: Kind; icon?: IconName; label: string; sub?: string; onClick: () => void; first?: boolean; back?: boolean; off?: boolean; bare?: boolean; on?: boolean; cls?: string; quiet?: boolean; stencil?: boolean }
/** `bare`: only the icon is shown, the label is for screen readers and the tooltip. */
export function Btn({ kind = 'btn', icon, label, sub, onClick, first, back, off, bare, on, cls, quiet, stencil }: BtnProps) {
  return (
    <button type="button" class={cx('btn', kind, bare && 'bare', on && 'on', cls)} disabled={off} data-ui data-nav data-first={first ? '' : undefined} data-back={back ? '' : undefined}
      aria-label={bare ? label : undefined} title={bare ? label : undefined} aria-pressed={on === undefined ? undefined : on} onClick={() => { if (!quiet) sfx('click'); onClick(); }}>
      {icon ? <Icon n={icon} /> : null}
      {bare ? null : <span class="lbl">{stencil ? <Stencil text={label} /> : <b>{label}</b>}{sub ? <small>{sub}</small> : null}</span>}
    </button>
  );
}

/** Left and right on a controller or the arrow keys, for the control that has the focus. */
export function useLR(ref: RefObject<HTMLElement | null>, f: (by: number) => void) {
  const now = useRef(f); now.current = f;
  useEffect(() => { const e = ref.current, h = (ev: Event) => now.current((ev as CustomEvent<number>).detail); e?.addEventListener('lr', h); return () => e?.removeEventListener('lr', h); }, []);
}
interface ChoiceProps<T> { label: string; value: T; options: { v: T; t: string }[]; set: (v: T) => void; first?: boolean; fixed?: boolean; wrap?: boolean; icon?: IconName }
/** One value out of a list: < value >. */
export function Choice<T>({ label, value, options, set, first, fixed, wrap = true, icon }: ChoiceProps<T>) {
  const ref = useRef<HTMLDivElement>(null), i = Math.max(0, options.findIndex((o) => o.v === value));
  const step = (by: number) => { const n = options.length, k = wrap ? (i + by + n) % n : Math.min(n - 1, Math.max(0, i + by)); if (k !== i && !fixed) { sfx('click'); set(options[k]!.v); } };
  useLR(ref, step);
  const lab = <span class="rowlab">{icon ? <Icon n={icon} /> : null}{label}</span>, text = <span class="val">{options[i]?.t ?? ''}</span>;
  if (fixed) return <div class="row fixed">{lab}{text}</div>;
  return (
    <div class="row" ref={ref} tabIndex={0} role="spinbutton" aria-label={label} aria-valuetext={options[i]?.t} data-ui data-nav data-lr data-first={first ? '' : undefined} onClick={() => step(1)}>
      {lab}
      <span class="choose">
        <button type="button" class="arr" tabIndex={-1} aria-label={`${label}: previous`} disabled={!wrap && i === 0} onClick={(e) => { e.stopPropagation(); step(-1); }}><Icon n="left" /></button>
        {text}
        <button type="button" class="arr" tabIndex={-1} aria-label={`${label}: next`} disabled={!wrap && i === options.length - 1} onClick={(e) => { e.stopPropagation(); step(1); }}><Icon n="right" /></button>
      </span>
    </div>
  );
}
export function Toggle({ label, value, set, first, fixed, icon }: { label: string; value: boolean; set: (v: boolean) => void; first?: boolean; fixed?: boolean; icon?: IconName }) {
  const ref = useRef<HTMLDivElement>(null), flip = () => { sfx('click'); set(!value); };
  useLR(ref, (by) => { if (by > 0 !== value) flip(); });
  const lab = <span class="rowlab">{icon ? <Icon n={icon} /> : null}{label}</span>;
  if (fixed) return <div class="row fixed">{lab}<span class="val">{value ? 'On' : 'Off'}</span></div>;
  return <div class="row" ref={ref} tabIndex={0} role="switch" aria-checked={value} aria-label={label} data-ui data-nav data-lr data-first={first ? '' : undefined} onClick={flip}>{lab}<span class={cx('switch', value && 'on')}><i /><b>{value ? 'On' : 'Off'}</b></span></div>;
}
/** Ten lamps; more lamps, more of it. */
export function Slider({ label, value, set, first, min = 0, max = 1, icon, show }: { label: string; value: number; set: (v: number) => void; first?: boolean; min?: number; max?: number; icon?: IconName; show?: (v: number) => string }) {
  const ref = useRef<HTMLDivElement>(null), bar = useRef<HTMLSpanElement>(null), step = (max - min) / 10, n = Math.round((value - min) / step);
  const put = (k: number) => { const v = Math.min(10, Math.max(0, k)); if (v !== n) { set(Math.round((min + v * step) * 100) / 100); sfx('tick'); } };
  useLR(ref, (by) => put(n + by));
  const at = (e: PointerEvent) => { const r = bar.current!.getBoundingClientRect(); put(Math.round(((e.clientX - r.left) / r.width) * 10 + 0.15)); };
  return (
    <div class="row" ref={ref} tabIndex={0} role="slider" aria-label={label} aria-valuemin={0} aria-valuemax={10} aria-valuenow={n} data-ui data-nav data-lr data-first={first ? '' : undefined}>
      <span class="rowlab">{icon ? <Icon n={icon} /> : null}{label}</span>
      <span class="slide" onPointerDown={(e) => { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); at(e); }} onPointerMove={(e) => { if (e.buttons) at(e); }}>
        <span class="lamps" ref={bar}>{Array.from({ length: 10 }, (_, i) => <i key={i} class={i < n ? 'on' : ''} />)}</span>
        <span class="num">{show ? show(value) : n}</span>
      </span>
    </div>
  );
}

/** Picture of a character. Before the pictures are ready it shows the seat number. */
export function Face({ ch, id, cls = '', style }: { ch: number; id?: number; cls?: string; style?: Record<string, string> }) {
  const src = pictures.value[`char:${ch}`];
  return <span class={cx('face', cls)} style={{ '--c': id ? colorOf(id) : '#59647a', ...style }}>{src ? <img src={src} alt="" draggable={false} /> : <b>{id ?? '?'}</b>}</span>;
}
export const SeatFace = ({ q, cls, style }: { q: Seat; cls?: string; style?: Record<string, string> }) => <Face ch={q.ch} id={q.id} cls={cx(cls, !q.online && 'gone')} style={style} />;
/** Name of a player in the player's colour. Always plain text. */
export const Who = ({ id }: { id: number }) => <b class="who" style={{ '--c': colorOf(id) }}>{seatOf(id)?.name ?? '?'}</b>;
export const Title = ({ text, cls }: { text: string; cls?: string }) => <h2 class={cx('head', cls)}><Big text={text} /></h2>;

/** Seconds left. The last five tick. */
export function Clock({ tick = true, cls }: { tick?: boolean; cls?: string }) {
  const n = left.value, hot = n > 0 && n <= 5;
  useEffect(() => { if (tick && hot) sfx('tick', 1.4); }, [n]);
  return <span class={cx('clock', hot && 'hot', cls)} role="timer" aria-label={`${n} seconds left`}><Icon n="clock" /><Stencil text={String(n)} /></span>;
}
/** Redraws the component ten times a second while `on`. */
export function useTicker(on: boolean, ms = 100) { const [, set] = useState(0); useEffect(() => { if (!on) return; const t = setInterval(() => set((v) => v + 1), ms); return () => clearInterval(t); }, [on, ms]); }

/** With a controller or keys something should have the focus as soon as a screen opens. */
export function useFocus(ref: RefObject<HTMLElement | null>, key: unknown = 0) {
  useEffect(() => { if (device.value !== 'touch') ref.current?.querySelector<HTMLElement>('[data-first]:not(:disabled)')?.focus({ preventScroll: true }); }, [key]);
}

/* ---------- things of the browser ---------- */
type Lock = ScreenOrientation & { lock?: (o: string) => Promise<void> };
export const canFull = () => !!document.documentElement.requestFullscreen && document.fullscreenEnabled !== false;
export const isFull = () => !!document.fullscreenElement || !!(navigator as { standalone?: boolean }).standalone || matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
export async function goFull(on = !document.fullscreenElement) {
  try { if (on) { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await (screen.orientation as Lock).lock?.('landscape'); } else await document.exitFullscreen(); } catch { /* not every browser can do it */ }
}
export function useFull(): boolean { const [f, set] = useState(isFull()); useEffect(() => { const h = () => set(isFull()); document.addEventListener('fullscreenchange', h); return () => document.removeEventListener('fullscreenchange', h); }, []); return f; }
export const phoneLike = () => matchMedia('(pointer: coarse)').matches;
/** An iPhone only lets videos fill the screen. A page can do it when it is started from the home screen, so there we show how. */
export const homeOnly = () => /iPhone|iPod/.test(navigator.userAgent) && !canFull();
/** Fills the screen of a phone or tablet. Gone as soon as the screen is full. */
export function FullBtn({ bare, race }: { bare?: boolean; race?: boolean }) {
  const full = useFull(); if (full || !phoneLike() || !(canFull() || (homeOnly() && !race))) return null;
  return <Btn icon="full" label="Full screen" bare={bare} cls="fullbtn" onClick={() => { if (canFull()) void goFull(true); else openPanel('full'); }} />;
}

export async function shareRoom() {
  const code = room.value?.code; if (!code) return;
  const url = `${location.origin}${location.pathname}#${code}`;
  if (phoneLike() && navigator.share) { try { await navigator.share({ title: 'Scrapyard Stampede', text: `Race me in Scrapyard Stampede. Room ${code}`, url }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); toast('Link copied. Send it to your friends.'); } catch {
    const t = document.createElement('textarea'); t.value = url; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select();
    const ok = document.execCommand('copy'); t.remove(); toast(ok ? 'Link copied. Send it to your friends.' : url);
  }
}

/** Where "Back" in settings and help leads to. */
let from: 'none' | 'pause' = 'none';
export const openPanel = (p: 'settings' | 'help' | 'pause' | 'full') => { from = panel.value === 'pause' ? 'pause' : 'none'; panel.value = p; };
export const closePanel = () => { panel.value = panel.value === 'pause' ? 'none' : from; from = 'none'; };

const A = ['Rusty', 'Greasy', 'Bent', 'Loose', 'Turbo', 'Squeaky', 'Dusty', 'Lucky', 'Wild', 'Iron', 'Smoky', 'Crooked'], B = ['Nut', 'Bolt', 'Cog', 'Pipe', 'Axle', 'Spring', 'Wrench', 'Piston', 'Rivet', 'Gasket', 'Hubcap', 'Lever'];
export const randomName = () => { const p = (l: string[]) => l[Math.floor(Math.random() * l.length)]!; return `${p(A)} ${p(B)}`.slice(0, 14); };
