/** Small building blocks of the screens. */
import type { ComponentChildren, RefObject } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { CARS, PAINTS } from '../../../../shared/kart/types.ts';
import { act, colorOf, device, left, panel, pictures, room, seatOf, toast, type Panel } from '../store.ts';
import { drawing } from './art.ts';
import { Arrows, Icon, type IconName } from './icons.tsx';
import { Big, Cut } from './letters.tsx';

export const cx = (...a: (string | number | boolean | null | undefined)[]) => a.filter(Boolean).join(' ');
/** Sounds of the menus: click, tick (focus moved), no (not possible), pick (car, lacquer, vote), letter (code typed). */
export const snd = (name: 'click' | 'tick' | 'no' | 'pick' | 'letter' | 'back') => act.sound?.(name);

/** go: the one thing to do next. */
type Skin = 'go' | 'blue' | 'dark' | 'red' | 'green';
interface BtnProps { skin?: Skin; icon?: IconName; label: string; sub?: string; onClick: () => void; first?: boolean; back?: boolean; off?: boolean; bare?: boolean; on?: boolean; cls?: string; cut?: boolean; children?: ComponentChildren }
/** bare: only the icon is shown, the label is for screen readers and the tooltip. cut: our own letters, and arrows behind them. */
export function Btn({ skin = 'dark', icon, label, sub, onClick, first, back, off, bare, on, cls, cut, children }: BtnProps) {
  return (
    <button type="button" class={cx('btn', `s-${skin}`, bare && 'bare', on && 'on', cls)} disabled={off} data-ui data-nav data-first={first ? '' : undefined} data-back={back ? '' : undefined}
      aria-label={bare || cut ? label : undefined} title={bare ? label : undefined} aria-pressed={on === undefined ? undefined : on} onClick={() => { snd(back ? 'back' : 'click'); onClick(); }}>
      {icon ? <Icon n={icon} /> : null}
      {bare ? null : <span class="lbl">{cut ? <Cut text={label} /> : <b>{label}</b>}{sub ? <small>{sub}</small> : null}</span>}{children}{cut ? <Arrows /> : null}
    </button>
  );
}
/** Left and right on a controller or the arrow keys, for the control that has the focus. */
export function useLR(ref: RefObject<HTMLElement | null>, f: (by: number) => void) {
  const now = useRef(f); now.current = f;
  useEffect(() => { const e = ref.current, h = (ev: Event) => now.current((ev as CustomEvent<number>).detail); e?.addEventListener('lr', h); return () => e?.removeEventListener('lr', h); }, []);
}
interface ChoiceProps<T> { label: string; value: T; options: { v: T; t: string }[]; set: (v: T) => void; first?: boolean; fixed?: boolean; wrap?: boolean }
/** One value out of a list: < value >. */
export function Choice<T>({ label, value, options, set, first, fixed, wrap = true }: ChoiceProps<T>) {
  const ref = useRef<HTMLDivElement>(null), i = Math.max(0, options.findIndex((o) => o.v === value));
  const step = (by: number) => { const n = options.length, k = wrap ? (i + by + n) % n : Math.min(n - 1, Math.max(0, i + by)); if (k !== i && !fixed) { snd('click'); set(options[k]!.v); } };
  useLR(ref, step);
  const lab = <span class="rowlab">{label}</span>, text = <span class="val">{options[i]?.t ?? ''}</span>;
  if (fixed) return <div class="row fixed" ref={ref}>{lab}{text}</div>;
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
/** A few values side by side, all of them visible. */
export function Seg<T>({ label, value, options, set, fixed }: { label: string; value: T; options: { v: T; t: string }[]; set: (v: T) => void; fixed?: boolean }) {
  return <div class="seg" role="radiogroup" aria-label={label} data-ui>{options.map((o) => <button key={o.t} type="button" role="radio" aria-checked={o.v === value} class={o.v === value ? 'on' : ''} disabled={fixed && o.v !== value} data-nav onClick={() => { if (o.v !== value && !fixed) { snd('click'); set(o.v); } }}>{o.t}</button>)}</div>;
}
export function Toggle({ label, value, set, first, fixed }: { label: string; value: boolean; set: (v: boolean) => void; first?: boolean; fixed?: boolean }) {
  const ref = useRef<HTMLDivElement>(null), flip = () => { snd('click'); set(!value); };
  useLR(ref, (by) => { if (!fixed && by > 0 !== value) flip(); });
  if (fixed) return <div class="row fixed" ref={ref}><span class="rowlab">{label}</span><span class="val">{value ? 'On' : 'Off'}</span></div>;
  return <div class="row" ref={ref} tabIndex={0} role="switch" aria-checked={value} aria-label={label} data-ui data-nav data-lr data-first={first ? '' : undefined} onClick={flip}><span class="rowlab">{label}</span><span class={cx('switch', value && 'on')}><b>{value ? 'On' : 'Off'}</b><i /></span></div>;
}
/** Ten pieces of a bar; more of them lit, more of it. */
export function Slider({ label, value, set, first, min = 0, max = 1, show }: { label: string; value: number; set: (v: number) => void; first?: boolean; min?: number; max?: number; show?: (v: number) => string }) {
  const ref = useRef<HTMLDivElement>(null), bar = useRef<HTMLSpanElement>(null), step = (max - min) / 10, n = Math.round((value - min) / step);
  const put = (k: number) => { const v = Math.min(10, Math.max(0, k)); if (v !== n) { set(Math.round((min + v * step) * 100) / 100); snd('tick'); } };
  useLR(ref, (by) => put(n + by));
  const at = (e: PointerEvent) => { const r = bar.current!.getBoundingClientRect(); put(Math.round(((e.clientX - r.left) / r.width) * 10 + 0.15)); };
  return (
    <div class="row" ref={ref} tabIndex={0} role="slider" aria-label={label} aria-valuemin={0} aria-valuemax={10} aria-valuenow={n} data-ui data-nav data-lr data-first={first ? '' : undefined}>
      <span class="rowlab">{label}</span>
      <span class="slide" onPointerDown={(e) => { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); at(e); }} onPointerMove={(e) => { if (e.buttons) at(e); }}>
        <span class="bars" ref={bar}>{Array.from({ length: 10 }, (_, i) => <i key={i} class={i < n ? 'on' : ''} />)}</span><span class="num">{show ? show(value) : n}</span>
      </span>
    </div>
  );
}

/** The photo of the real model as soon as there is one, before that our drawing. */
export const Pic = ({ n, cls, alt = '' }: { n: string; cls?: string; alt?: string }) => { const src = pictures.value[n] || drawing(n); return src ? <img class={cls} src={src} alt={alt} draggable={false} /> : null; };
/** A car from the side in the lacquer it really has. Always the drawing: the photos show each car in one colour only. */
export const Car = ({ car, paint, cls, gone }: { car: number; paint: number; cls?: string; gone?: boolean }) => <span class={cx('car', cls, gone && 'gone')}><img src={drawing(`car:${CARS[car] ? car : 0}:${PAINTS[paint] ? paint : 0}`)} alt="" draggable={false} /></span>;
export const Dot = ({ id }: { id: number }) => <i class="dot" style={{ '--c': colorOf(id) }} title={seatOf(id)?.name} />;
export const Head = ({ text, cls }: { text: string; cls?: string }) => <h2 class={cx('head', cls)}><Big text={text} /></h2>;

/** Seconds left. */
export function Clock({ cls }: { cls?: string }) { const n = Math.ceil(left.value); return n > 0 ? <span class={cx('clock', n <= 5 && 'hot', cls)} role="timer" aria-label={`${n} seconds left`}><Icon n="clock" /><Cut text={String(n)} /></span> : null; }
/** Ticks (60 a second) as 1:23.45 */
export const clock = (ticks: number, digits = 2) => { if (!ticks) return '-'; const t = Math.floor((ticks / 60) * 10 ** digits) / 10 ** digits, m = Math.floor(t / 60), s = (t - m * 60).toFixed(digits); return `${m}:${s.padStart(digits ? 3 + digits : 2, '0')}`; };
export const nth = (n: number) => (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th');

/** With a controller or keys something should have the focus as soon as a screen opens. */
export function useFocus(ref: RefObject<HTMLElement | null>, key: unknown = 0) { useEffect(() => { if (device.value !== 'touch') ref.current?.querySelector<HTMLElement>('[data-first]:not(:disabled)')?.focus({ preventScroll: true }); }, [key]); }

/* ---------- things of the browser ---------- */
type Lock = ScreenOrientation & { lock?: (o: string) => Promise<void> };
export const canFull = () => !!document.documentElement.requestFullscreen && document.fullscreenEnabled !== false;
const isFull = () => !!document.fullscreenElement || !!(navigator as { standalone?: boolean }).standalone || matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
export const phoneLike = () => matchMedia('(pointer: coarse)').matches;
export async function goFull(on = !document.fullscreenElement) { try { if (on) { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); if (phoneLike()) await (screen.orientation as Lock).lock?.('landscape'); } else await document.exitFullscreen(); } catch { /* not every browser can do it */ } }
export function useFull(): boolean { const [f, set] = useState(isFull()); useEffect(() => { const h = () => set(isFull()); document.addEventListener('fullscreenchange', h); return () => document.removeEventListener('fullscreenchange', h); }, []); return f; }
/** Fills the screen. Gone as soon as it is full, and where the browser cannot do it (iPhone: from the home screen only). */
export function FullBtn({ bare }: { bare?: boolean }) { const full = useFull(); return full || !canFull() ? null : <Btn icon="full" label="Full screen" bare={bare} onClick={() => void goFull(true)} />; }

export async function shareRoom() {
  const code = room.value?.code; if (!code) return;
  const url = `${location.origin}/kart#${code}`;
  if (phoneLike() && navigator.share) { try { await navigator.share({ title: 'Die-Cast Dash', text: `Race me in Die-Cast Dash. Room ${code}`, url }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); toast('Link copied. Send it to your friends.'); } catch {
    const t = document.createElement('textarea'); t.value = url; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select();
    const ok = document.execCommand('copy'); t.remove(); toast(ok ? 'Link copied. Send it to your friends.' : url);
  }
}
/** Where "Back" in settings and help leads to. */
let from: Panel = 'none';
export const openPanel = (p: Exclude<Panel, 'none'>) => { from = panel.value === 'pause' ? 'pause' : 'none'; panel.value = p; if (p === 'pause') act.pause?.(true); };
export const closePanel = () => { panel.value = panel.value === 'pause' ? 'none' : from; from = 'none'; if (panel.value === 'none') act.pause?.(false); };

const A = ['Turbo', 'Chrome', 'Nitro', 'Rusty', 'Lucky', 'Speedy', 'Flash', 'Tiny', 'Loud', 'Dusty', 'Swift', 'Wild'], B = ['Piston', 'Spoiler', 'Hubcap', 'Gasket', 'Bumper', 'Axle', 'Ratchet', 'Fender', 'Blower', 'Wrench', 'Skid', 'Gear'];
export const randomName = () => { const p = (l: string[]) => l[Math.floor(Math.random() * l.length)]!; return `${p(A)} ${p(B)}`.slice(0, 14); };
