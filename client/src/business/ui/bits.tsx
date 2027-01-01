/** Small building blocks of the screens. */
import { signal } from '@preact/signals';
import type { ComponentChildren, RefObject } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Action } from '../../../../shared/business/types.ts';
import { act, colorOf, device, panel, room, rupees, seatOf, toast } from '../store.ts';
import { Icon, type IconName, Token } from './icons.tsx';
import { type Key, raw, t } from './text.ts';
import { who } from './words.ts';

export const cx = (...a: (string | number | boolean | null | undefined)[]) => a.filter(Boolean).join(' ');
/** Sounds of the menus: click, tick (focus moved), no (not possible), pick (figure, deed), letter (code typed), back. */
export const snd = (name: 'click' | 'tick' | 'no' | 'pick' | 'letter' | 'back') => act.sound?.(name);

/** tall: a phone held upright, everything under the board. wide: a PC, the rest beside the board. flat: a phone held sideways. */
export type Form = 'tall' | 'wide' | 'flat';
const WIDE = '(min-aspect-ratio: 11/10)', media = globalThis.matchMedia?.bind(globalThis), shape = (): Form => (!media?.(WIDE).matches ? 'tall' : media('(max-height: 520px)').matches ? 'flat' : 'wide');
export const form = signal<Form>(shape()); media?.(WIDE).addEventListener('change', () => { form.value = shape(); }); media?.('(max-height: 520px)').addEventListener('change', () => { form.value = shape(); });

/** A move. Two quick taps must not decide two things, so for a moment after a move or a new question nothing is taken. */
let quietTill = 0;
export const hush = (ms = 260) => { quietTill = Math.max(quietTill, performance.now() + ms); };
export function play(a: Action) { if (performance.now() < quietTill) return; hush(); act.play(a); }

/** Thick toy buttons. orange: the one thing to do now, only one on a screen. green: yes, go on. red: the other way, no. blue: everything else. dark: the small squares on the page. */
export type Skin = 'orange' | 'green' | 'red' | 'blue' | 'dark';
interface BtnProps { skin?: Skin; icon?: IconName; label: string; sub?: string; onClick: () => void; first?: boolean; back?: boolean; main?: boolean; off?: boolean; bare?: boolean; on?: boolean; cls?: string; hot?: string; children?: ComponentChildren }
/** bare: only the picture, the label is for screen readers and the tooltip. main: what the space bar presses. hot: its letter on the keyboard. */
export function Btn({ skin = 'blue', icon, label, sub, onClick, first, back, main, off, bare, on, cls, hot, children }: BtnProps) {
  return (
    <button type="button" class={cx('btn', `s-${skin}`, bare && 'bare', on && 'on', cls)} disabled={off} data-nav data-main={main ? '' : undefined} data-hot={hot?.toLowerCase()} data-first={first || main ? '' : undefined} data-back={back ? '' : undefined}
      aria-label={bare ? label : undefined} title={bare ? (hot ? `${label} (${hot})` : label) : undefined} aria-pressed={on === undefined ? undefined : on} onClick={() => { snd(back ? 'back' : 'click'); onClick(); }}>
      {icon ? <Icon n={icon} /> : null}{bare ? null : <span class="lbl"><b>{label}</b>{sub ? <small>{sub}</small> : null}</span>}{children}
    </button>
  );
}
/** Left and right on a controller or the arrow keys, for the control that has the focus. */
export function useLR(ref: RefObject<HTMLElement | null>, f: (by: number) => void) {
  const now = useRef(f); now.current = f;
  useEffect(() => { const e = ref.current, h = (ev: Event) => now.current((ev as CustomEvent<number>).detail); e?.addEventListener('lr', h); return () => e?.removeEventListener('lr', h); }, []);
}
interface ChoiceProps<T> { label: string; value: T; options: { v: T; t: string }[]; set: (v: T) => void; fixed?: boolean; note?: string }
/** One value out of a few, all of them on show: better to see than to click through. */
export function Choice<T extends string | number>({ label, value, options, set, fixed, note }: ChoiceProps<T>) {
  return (
    <div class={cx('opt', fixed && 'fixed')}><span class="optlab">{label}{note ? <small>{note}</small> : null}</span>
      {fixed ? <b class="optval">{options.find((o) => o.v === value)?.t}</b> : <span class="seg" role="radiogroup" aria-label={label}>{options.map((o) => <button key={o.v} type="button" role="radio" aria-checked={o.v === value} class={o.v === value ? 'on' : ''} data-nav onClick={() => { if (o.v !== value) { snd('click'); set(o.v); } }}>{o.t}</button>)}</span>}
    </div>
  );
}
export function Toggle({ label, value, set, fixed, note }: { label: string; value: boolean; set: (v: boolean) => void; fixed?: boolean; note?: string }) {
  const ref = useRef<HTMLButtonElement>(null), flip = () => { snd('click'); set(!value); };
  useLR(ref, (by) => { if (by > 0 !== value) flip(); });
  const lab = <span class="optlab">{label}{note ? <small>{note}</small> : null}</span>;
  if (fixed) return <div class="opt fixed line">{lab}<b class="optval">{t(value ? 'on' : 'off')}</b></div>;
  return <button type="button" class="opt line" ref={ref} role="switch" aria-checked={value} data-nav data-lr onClick={flip}>{lab}<span class={cx('switch', value && 'on')}><i /></span></button>;
}
/** 0..1 in ten steps, or whole rupees between min and max. quiet: only the bar. */
export function Slider({ label, value, set, min = 0, max = 1, step = 0.1, show, quiet }: { label: string; value: number; set: (v: number) => void; min?: number; max?: number; step?: number; show?: (v: number) => string; quiet?: boolean }) {
  const ref = useRef<HTMLDivElement>(null), bar = useRef<HTMLSpanElement>(null), f = max > min ? Math.max(0, Math.min(1, (value - min) / (max - min))) : 0;
  const put = (v: number) => { const n = Math.min(max, Math.max(min, Math.round((min + Math.round((v - min) / step) * step) * 100) / 100)); if (n !== value) { set(n); if (!quiet) snd('tick'); } };
  useLR(ref, (by) => put(value + by * step));
  const at = (e: PointerEvent) => { const r = bar.current!.getBoundingClientRect(); put(min + ((e.clientX - r.left) / r.width) * (max - min)); };
  return (
    <div class={cx('opt', 'slidr', quiet && 'only')} ref={ref} tabIndex={0} role="slider" aria-label={label} aria-valuemin={min} aria-valuemax={max} aria-valuenow={value} aria-valuetext={show?.(value)} data-nav data-lr>
      {quiet ? null : <span class="optlab">{label}</span>}
      <span class="slide" onPointerDown={(e) => { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); at(e); }} onPointerMove={(e) => { if (e.buttons) at(e); }}><span class="bar" ref={bar}><i style={{ transform: `scaleX(${f})` }} /><b style={{ left: `${f * 100}%` }} /></span></span>
      {show && !quiet ? <span class="num">{show(value)}</span> : null}
    </div>
  );
}
/** Rupees to type in. */
export function Amount({ label, value, set, off, onEnter, onBlur }: { label: string; value: number | null; set: (v: number) => void; off?: boolean; onEnter?: () => void; onBlur?: () => void }) {
  return <label class="amount"><span>₹</span><input type="text" inputMode="numeric" aria-label={label} value={value ? value.toLocaleString('en-IN') : ''} placeholder="0" disabled={off} data-nav onFocus={(e) => e.currentTarget.select()} onInput={(e) => set(Number(e.currentTarget.value.replace(/\D/g, '').slice(0, 9)) || 0)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); e.currentTarget.blur(); onEnter?.(); } }} onBlur={() => { scrollTo(0, 0); onBlur?.(); }} /></label>;
}

/** Rupees that count up or down to their new value. */
export function Money({ v, cls }: { v: number; cls?: string }) {
  const ref = useRef<HTMLSpanElement>(null), was = useRef(v);
  useEffect(() => {
    const from = was.current, el = ref.current; if (from === v || !el) return; was.current = v; el.classList.remove('more', 'less'); el.classList.add(v > from ? 'more' : 'less');
    let raf = 0; const t0 = performance.now(), step = (n: number) => { const f = Math.min(1, (n - t0) / 600), e = 1 - (1 - f) ** 3; el.textContent = rupees(from + (v - from) * e); if (f < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step); const off = setTimeout(() => el.classList.remove('more', 'less'), 1200); return () => { cancelAnimationFrame(raf); clearTimeout(off); el.textContent = rupees(v); el.classList.remove('more', 'less'); };
  }, [v]);
  return <span class={cx('money', cls)} ref={ref}>{rupees(was.current)}</span>;
}

/** Writing on the colour of a player: white, only on yellow dark. */
export const inkOf = (id: number) => ((id - 1) % 4 === 2 ? '#4a3405' : '#fff');
/** A name on a ribbon in the colour of the player. */
export const Ribbon = ({ id, text, cls }: { id: number; text?: string; cls?: string }) => { const n = text ?? who(id); return <b class={cx('ribbon', n.length > 9 && 'tight', inkOf(id) !== '#fff' && 'dark', cls)} style={{ '--c': colorOf(id), '--o': inkOf(id) }}><span>{n}</span></b>; };
/** The figure of a player on a round tray in their colour. */
export const Face = ({ id, tok, cls }: { id: number; tok?: number; cls?: string }) => <span class={cx('face', cls)} style={{ '--c': colorOf(id) }}><Token t={tok ?? seatOf(id)?.token ?? 0} seat={id} /></span>;
export const Who = ({ id }: { id: number }) => <b class="who" style={{ '--c': id ? colorOf(id) : '#2c4468' }}>{who(id)}</b>;
/** A sentence with a coloured name (or anything else) in one of its holes. */
export function Rich({ k, v }: { k: Key; v: Record<string, ComponentChildren> }) { return <>{raw(k).split(/(\{\w+\})/).map((p, i) => (p[0] === '{' ? <span key={i}>{v[p.slice(1, -1)]}</span> : p))}</>; }

/** With a controller or keys something should have the focus as soon as a screen opens. What the screen does not name itself (data-first) is only proposed (data-auto):
 *  it takes an arrow key before Enter or Space press it, so that nobody accepts an offer by accident. */
export function useFocus(ref: RefObject<HTMLElement | null>, key: unknown = 0) { useEffect(() => { if (device.value === 'touch') return; const e = ref.current; (e?.querySelector<HTMLElement>('[data-first]:not(:disabled)') ?? propose(e))?.focus({ preventScroll: true }); }, [key]); }
function propose(e: HTMLElement | null) { const b = e?.querySelector<HTMLElement>('[data-nav]:not(:disabled):not(.bare)') ?? e?.querySelector<HTMLElement>('[data-nav]:not(:disabled)'); if (b) b.dataset.auto = ''; return b; }
interface WinProps { title: ComponentChildren; label?: string; /** orange: something to decide. purple: the menu, and who has won. teal: a trade. */ tone?: 'orange' | 'purple' | 'teal'; cls?: string; box?: RefObject<HTMLDivElement | null>; onClose?: () => void; /** Left and right of the title. */ left?: ComponentChildren; right?: ComponentChildren; /** Keys and focus stay inside. */ scope?: boolean; /** The letter that opened it closes it too. */ shut?: string; top?: ComponentChildren; foot?: ComponentChildren; children?: ComponentChildren }
/** Every window: a thick coloured frame with a bow on top, the title in it, and cream inside. foot stays in view when the inside is longer than the screen. */
export function Win({ title, label, tone = 'orange', cls, box, onClose, left, right, scope, shut, top, foot, children }: WinProps) {
  return (
    <div class={cx('win', `t-${tone}`, cls)} ref={box} role={scope ? 'dialog' : 'region'} aria-label={label ?? (typeof title === 'string' ? title : undefined)} data-scope={scope ? '' : undefined} data-shut={shut}>
      {top}<header class="wtop"><span class="wl">{left}</span><h2>{title}</h2><span class="wr">{right}{onClose ? <Btn icon="cross" label={t('close')} bare back onClick={onClose} /> : null}</span></header>
      <div class="wbody"><div class="wscroll scroll">{children}</div>{foot ? <footer class="wfoot">{foot}</footer> : null}</div>
    </div>
  );
}

/* ---------- things of the browser ---------- */
export const canFull = () => !!document.documentElement.requestFullscreen && document.fullscreenEnabled !== false;
const isFull = () => !!document.fullscreenElement || !!(navigator as { standalone?: boolean }).standalone || matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
export async function goFull(on = !document.fullscreenElement) { try { if (on) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); else await document.exitFullscreen(); } catch { /* not every browser can do it */ } }
export function useFull(): boolean { const [f, set] = useState(isFull()); useEffect(() => { const h = () => set(isFull()); document.addEventListener('fullscreenchange', h); return () => document.removeEventListener('fullscreenchange', h); }, []); return f; }
export const phoneLike = () => matchMedia('(pointer: coarse)').matches;

export async function shareRoom() {
  const code = room.value?.code; if (!code) return;
  const url = `${location.origin}/business#${code}`;
  if (phoneLike() && navigator.share) { try { await navigator.share({ title: 'Business Game', text: t('shareText', { code }), url }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); toast(t('copied')); } catch {
    const f = document.createElement('textarea'); f.value = url; f.style.cssText = 'position:fixed;opacity:0'; document.body.append(f); f.select();
    const ok = document.execCommand('copy'); f.remove(); toast(ok ? t('copied') : url);
  }
}
/** Panels open on top of each other: "Back" leads to the one before. */
type Panel = typeof panel.value;
let trail: Panel[] = [];
export function openPanel(p: Panel) { if (panel.value === p) return; trail = panel.value === 'none' ? [] : [...trail, panel.value]; panel.value = p; }
export function closePanel(all = false) { panel.value = all ? 'none' : trail.pop() ?? 'none'; if (panel.value === 'none') trail = []; }

const A = ['Lucky', 'Royal', 'Golden', 'Clever', 'Merry', 'Bold', 'Happy', 'Swift', 'Sunny', 'Grand'], B = ['Mango', 'Peacock', 'Lotus', 'Tiger', 'Rupee', 'Jasmine', 'Kite', 'Monsoon', 'Chai', 'Rickshaw'];
export const randomName = () => { const p = (l: string[]) => l[Math.floor(Math.random() * l.length)]!; return `${p(A)} ${p(B)}`.slice(0, 14); };
