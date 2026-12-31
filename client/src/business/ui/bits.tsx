/** Small building blocks of the screens. */
import type { ComponentChildren, RefObject } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Action } from '../../../../shared/business/types.ts';
import { act, colorOf, device, left, panel, room, rupees, seatOf, toast } from '../store.ts';
import { Icon, Token, type IconName } from './icons.tsx';
import { nameOf } from './words.ts';

export const cx = (...a: (string | number | boolean | null | undefined)[]) => a.filter(Boolean).join(' ');
/** Sounds of the menus: click, tick (focus moved), no (not possible), pick (token, deed), letter (code typed), back. */
export const snd = (name: 'click' | 'tick' | 'no' | 'pick' | 'letter' | 'back') => act.sound?.(name);

/** A move. Two quick taps must not decide two things, so for a moment after a move or a new question nothing is taken. */
let quietTill = 0;
export const hush = (ms = 260) => { quietTill = Math.max(quietTill, performance.now() + ms); };
export function play(a: Action) { if (performance.now() < quietTill) return; hush(); act.play(a); }

type Skin = 'gold' | 'paper' | 'navy' | 'green' | 'red' | 'maroon' | 'bare';
interface BtnProps { skin?: Skin; icon?: IconName; label: string; sub?: string; onClick: () => void; first?: boolean; back?: boolean; main?: boolean; off?: boolean; bare?: boolean; on?: boolean; cls?: string; hot?: string; children?: ComponentChildren }
/** bare: only the icon, the label is for screen readers and the tooltip. main: what the space bar presses. hot: its letter on the keyboard. */
export function Btn({ skin = 'paper', icon, label, sub, onClick, first, back, main, off, bare, on, cls, hot, children }: BtnProps) {
  const cap = device.value === 'keys' && !bare ? (main ? 'Space' : hot) : undefined;
  return (
    <button type="button" class={cx('btn', `s-${skin}`, bare && 'bare', on && 'on', cls)} disabled={off} data-nav data-main={main ? '' : undefined} data-hot={hot?.toLowerCase()} data-first={first || main ? '' : undefined} data-back={back ? '' : undefined}
      aria-label={bare ? label : undefined} title={bare ? (hot ? `${label} (${hot})` : label) : undefined} aria-pressed={on === undefined ? undefined : on} onClick={() => { snd(back ? 'back' : 'click'); onClick(); }}>
      {icon ? <Icon n={icon} /> : null}{bare ? null : <span class="lbl"><b>{label}</b>{sub ? <small>{sub}</small> : null}</span>}{children}{cap ? <kbd class={main ? 'wide' : ''}>{cap}</kbd> : null}
    </button>
  );
}
/** Left and right on a controller or the arrow keys, for the control that has the focus. */
export function useLR(ref: RefObject<HTMLElement | null>, f: (by: number) => void) {
  const now = useRef(f); now.current = f;
  useEffect(() => { const e = ref.current, h = (ev: Event) => now.current((ev as CustomEvent<number>).detail); e?.addEventListener('lr', h); return () => e?.removeEventListener('lr', h); }, []);
}
interface ChoiceProps<T> { label: string; value: T; options: { v: T; t: string }[]; set: (v: T) => void; first?: boolean; fixed?: boolean; note?: string }
/** One value out of a few, all of them on show: better to see than to click through. */
export function Choice<T extends string | number>({ label, value, options, set, first, fixed, note }: ChoiceProps<T>) {
  return (
    <div class={cx('opt', fixed && 'fixed')}><span class="optlab">{label}{note ? <small>{note}</small> : null}</span>
      {fixed ? <b class="optval">{options.find((o) => o.v === value)?.t}</b> : <span class="seg" role="radiogroup" aria-label={label}>{options.map((o, i) => <button key={o.v} type="button" role="radio" aria-checked={o.v === value} class={o.v === value ? 'on' : ''} data-nav data-first={first && i === 0 ? '' : undefined} onClick={() => { if (o.v !== value) { snd('click'); set(o.v); } }}>{o.t}</button>)}</span>}
    </div>
  );
}
export function Toggle({ label, value, set, fixed, note }: { label: string; value: boolean; set: (v: boolean) => void; fixed?: boolean; note?: string }) {
  const ref = useRef<HTMLButtonElement>(null), flip = () => { snd('click'); set(!value); };
  useLR(ref, (by) => { if (by > 0 !== value) flip(); });
  const lab = <span class="optlab">{label}{note ? <small>{note}</small> : null}</span>;
  if (fixed) return <div class="opt fixed">{lab}<b class="optval">{value ? 'On' : 'Off'}</b></div>;
  return <button type="button" class="opt" ref={ref} role="switch" aria-checked={value} data-nav data-lr onClick={flip}>{lab}<span class={cx('switch', value && 'on')}><i /></span></button>;
}
/** 0..1 in ten steps, or whole rupees between min and max. */
export function Slider({ label, value, set, min = 0, max = 1, step = 0.1, show, quiet }: { label: string; value: number; set: (v: number) => void; min?: number; max?: number; step?: number; show?: (v: number) => string; quiet?: boolean }) {
  const ref = useRef<HTMLDivElement>(null), bar = useRef<HTMLSpanElement>(null), f = max > min ? Math.max(0, Math.min(1, (value - min) / (max - min))) : 0;
  const put = (v: number) => { const n = Math.min(max, Math.max(min, Math.round((min + Math.round((v - min) / step) * step) * 100) / 100)); if (n !== value) { set(n); if (!quiet) snd('tick'); } };
  useLR(ref, (by) => put(value + by * step));
  const at = (e: PointerEvent) => { const r = bar.current!.getBoundingClientRect(); put(min + ((e.clientX - r.left) / r.width) * (max - min)); };
  return (
    <div class="opt slidr" ref={ref} tabIndex={0} role="slider" aria-label={label} aria-valuemin={min} aria-valuemax={max} aria-valuenow={value} aria-valuetext={show?.(value)} data-nav data-lr>
      {quiet ? null : <span class="optlab">{label}</span>}
      <span class="slide" onPointerDown={(e) => { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); at(e); }} onPointerMove={(e) => { if (e.buttons) at(e); }}><span class="bar" ref={bar}><i style={{ transform: `scaleX(${f})` }} /><b style={{ left: `${f * 100}%` }} /></span></span>
      {show && !quiet ? <span class="num">{show(value)}</span> : null}
    </div>
  );
}

/** Rupees that count up or down to their new value, with the difference rising out of them once. */
export function Money({ v, cls, diff }: { v: number; cls?: string; diff?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null), was = useRef(v), [d, setD] = useState<{ n: number; by: number } | null>(null);
  useEffect(() => {
    const from = was.current, el = ref.current; if (from === v || !el) return; was.current = v; if (diff) setD((q) => ({ n: (q?.n ?? 0) + 1, by: v - from }));
    let raf = 0; const t0 = performance.now(), step = (t: number) => { const f = Math.min(1, (t - t0) / 600), e = 1 - (1 - f) ** 3; el.textContent = rupees(from + (v - from) * e); if (f < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step); const off = setTimeout(() => setD(null), 1700); return () => { cancelAnimationFrame(raf); clearTimeout(off); el.textContent = rupees(v); };
  }, [v]);
  return <span class={cx('money', cls)}><span ref={ref}>{rupees(was.current)}</span>{d ? <em key={d.n} class={d.by > 0 ? 'more' : 'less'} aria-hidden="true">{d.by > 0 ? '+' : '−'}{rupees(Math.abs(d.by))}</em> : null}</span>;
}

/** A token on a round tray in the colour of its player. */
export const Face = ({ id, t, cls }: { id: number; t?: number; cls?: string }) => <span class={cx('face', cls)} style={{ '--c': colorOf(id) }}><Token t={t ?? seatOf(id)?.token ?? 0} /></span>;
export const Who = ({ id }: { id: number }) => <b class="who" style={{ '--c': colorOf(id) }}>{nameOf(id)}</b>;
/** A name in narrow places: every word on its own line, and each may be shortened. */
export const Words = ({ t }: { t: string }) => <>{t.split(' ').map((w, i) => <span key={i} class="word">{w} </span>)}</>;
export const Head = ({ text, cls }: { text: string; cls?: string }) => <h2 class={cx('head', cls)}>{text}</h2>;
/** Seconds left to decide. Quiet until it gets short. */
export function Clock({ cls }: { cls?: string }) { const n = Math.ceil(left.value); return n >= 0 ? <span class={cx('clock', n <= 10 && 'hot', cls)} role="timer" aria-label={`${n} seconds left`}><Icon n="clock" />{n}</span> : null; }

/** With a controller or keys something should have the focus as soon as a screen opens. */
export function useFocus(ref: RefObject<HTMLElement | null>, key: unknown = 0) { useEffect(() => { if (device.value === 'touch') return; const e = ref.current; (e?.querySelector<HTMLElement>('[data-first]:not(:disabled)') ?? e?.querySelector<HTMLElement>('[data-nav]:not(:disabled)'))?.focus({ preventScroll: true }); }, [key]); }

/* ---------- things of the browser ---------- */
export const canFull = () => !!document.documentElement.requestFullscreen && document.fullscreenEnabled !== false;
const isFull = () => !!document.fullscreenElement || !!(navigator as { standalone?: boolean }).standalone || matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
export async function goFull(on = !document.fullscreenElement) { try { if (on) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); else await document.exitFullscreen(); } catch { /* not every browser can do it */ } }
export function useFull(): boolean { const [f, set] = useState(isFull()); useEffect(() => { const h = () => set(isFull()); document.addEventListener('fullscreenchange', h); return () => document.removeEventListener('fullscreenchange', h); }, []); return f; }
export const phoneLike = () => matchMedia('(pointer: coarse)').matches;
/** Fills the screen of a phone or tablet. Gone as soon as the screen is full, and where the browser cannot do it (iPhone: from the home screen only). */
export function FullBtn({ bare, cls }: { bare?: boolean; cls?: string }) { const full = useFull(); return full || !phoneLike() || !canFull() ? null : <Btn icon="full" label="Full screen" bare={bare} cls={cls} onClick={() => void goFull(true)} />; }

export async function shareRoom() {
  const code = room.value?.code; if (!code) return;
  const url = `${location.origin}/business#${code}`;
  if (phoneLike() && navigator.share) { try { await navigator.share({ title: 'Indian Business', text: `Play Indian Business with me. Room ${code}`, url }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); toast('Link copied. Send it to your friends.'); } catch {
    const t = document.createElement('textarea'); t.value = url; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select();
    const ok = document.execCommand('copy'); t.remove(); toast(ok ? 'Link copied. Send it to your friends.' : url);
  }
}
/** Panels open on top of each other: "Back" leads to the one before. */
type Panel = typeof panel.value;
let trail: Panel[] = [];
export function openPanel(p: Panel) { if (panel.value === p) return; trail = panel.value === 'none' ? [] : [...trail, panel.value]; panel.value = p; }
export function closePanel(all = false) { panel.value = all ? 'none' : trail.pop() ?? 'none'; if (panel.value === 'none') trail = []; }

const A = ['Lucky', 'Royal', 'Golden', 'Clever', 'Merry', 'Bold', 'Happy', 'Swift', 'Sunny', 'Grand'], B = ['Mango', 'Peacock', 'Lotus', 'Tiger', 'Rupee', 'Jasmine', 'Kite', 'Monsoon', 'Chai', 'Rickshaw'];
export const randomName = () => { const p = (l: string[]) => l[Math.floor(Math.random() * l.length)]!; return `${p(A)} ${p(B)}`.slice(0, 14); };
