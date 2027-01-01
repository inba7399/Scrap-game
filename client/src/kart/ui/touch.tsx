/** Controls on the glass for two thumbs. Tilt: brake under the left thumb. Stick or arrows: steering under the left thumb.
 *  Every finger is followed on its own, may roll from one button to the next, and the area around a button counts too. */
import { useEffect, useRef } from 'preact/hooks';
import { KEY } from '../../../../shared/kart/types.ts';
import { latchTouch, touch } from '../input/input.ts';
import { steering, tilt } from '../input/tilt.ts';
import { hud, settings } from '../store.ts';
import { cx } from './bits.tsx';
import { Icon } from './icons.tsx';
import { ItemView } from './race.tsx';

const LEFT = 1024, RIGHT = 2048;
const buzz = () => { if (settings.value.rumble) try { navigator.vibrate?.(8); } catch { /* not allowed */ } };
/** All buttons of both sides. A button is any element with data-bit inside. */
function useKeys() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const e = box.current!, fingers = new Map<number, number>(); let keys: { el: HTMLElement; bit: number; x: number; y: number; r: number }[] = [], was = 0;
    // Measured when a finger comes down and nothing else is held, never while driving.
    const measure = () => { keys = [...e.querySelectorAll<HTMLElement>('[data-bit]')].map((el) => { const q = el.getBoundingClientRect(); return { el, bit: Number(el.dataset.bit), x: q.left + q.width / 2, y: q.top + q.height / 2, r: q.width / 2 }; }); };
    const under = (x: number, y: number) => {
      let bits = 0, best = 0, score = 1.8;
      for (const k of keys) { const d = Math.hypot(x - k.x, y - k.y) / k.r; if (d < score) { score = d; best = k.bit; } if (d < 1.22 && (k.bit === KEY.GAS || k.bit === KEY.DRIFT)) bits |= k.bit; }
      // A thumb between gas and drift holds both.
      return bits & best ? bits : best;
    };
    const apply = () => {
      let all = 0; for (const b of fingers.values()) all |= b; if (all === was) return; const fresh = all & ~was; if (fresh) { buzz(); latchTouch(fresh & 31); } was = all;
      touch.btn = all & 31; touch.dir = (all & RIGHT ? 1 : 0) - (all & LEFT ? 1 : 0); for (const k of keys) k.el.classList.toggle('down', !!(all & k.bit));
    };
    const down = (p: PointerEvent) => { if ((p.target as HTMLElement).closest('.stickzone')) return; p.preventDefault(); if (!fingers.size) measure(); fingers.set(p.pointerId, under(p.clientX, p.clientY)); apply(); };
    const move = (p: PointerEvent) => { if (!fingers.has(p.pointerId)) return; const b = under(p.clientX, p.clientY); if (b && b !== fingers.get(p.pointerId)) { fingers.set(p.pointerId, b); apply(); } };
    const up = (p: PointerEvent) => { if (fingers.delete(p.pointerId)) apply(); };
    e.addEventListener('pointerdown', down); addEventListener('pointermove', move, { passive: true }); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    return () => { e.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); touch.btn = touch.dir = 0; };
  }, []);
  return box;
}
/** Appears where the thumb lands. Only left and right count; the steering is as fine as the thumb. */
function Stick({ size }: { size: number }) {
  const zone = useRef<HTMLDivElement>(null), base = useRef<HTMLSpanElement>(null), knob = useRef<HTMLElement>(null), id = useRef(-1), at = useRef({ x: 0, y: 0, ox: 0, oy: 0 }), R = 58 * size;
  const rest = () => { id.current = -1; touch.steer = 0; base.current?.classList.remove('held'); if (base.current) base.current.style.transform = ''; if (knob.current) knob.current.style.transform = ''; };
  useEffect(() => rest, []);
  const show = () => { const a = at.current; base.current!.style.transform = `translate3d(${a.x - a.ox}px, ${a.y - a.oy}px, 0)`; };
  return (
    <div class="stickzone" ref={zone} data-ui
      onPointerDown={(e) => { if (id.current !== -1) return; e.preventDefault(); id.current = e.pointerId; zone.current!.setPointerCapture(e.pointerId); base.current!.style.transform = ''; const q = base.current!.getBoundingClientRect(); at.current = { x: e.clientX, y: e.clientY, ox: q.left + q.width / 2, oy: q.top + q.height / 2 }; base.current!.classList.add('held'); show(); }}
      onPointerMove={(e) => {
        if (e.pointerId !== id.current) return; const a = at.current; let dx = e.clientX - a.x;
        // The ring follows a thumb that wanders off.
        if (Math.abs(dx) > R) { a.x += dx - Math.sign(dx) * R; dx = Math.sign(dx) * R; show(); }
        knob.current!.style.transform = `translate3d(${dx}px, 0, 0)`; const f = Math.abs(dx) / R; touch.steer = f < 0.07 ? 0 : Math.sign(dx) * Math.min(1, (f - 0.07) / 0.83) ** 1.15;
      }}
      onPointerUp={(e) => { if (e.pointerId === id.current) rest(); }} onPointerCancel={(e) => { if (e.pointerId === id.current) rest(); }}>
      <span class="stick" ref={base} style={{ width: `${R * 2 + 22}px`, height: `${R * 2 + 22}px` }}><Icon n="left" /><i ref={knob} style={{ width: `${R}px`, height: `${R}px` }} /><Icon n="right" /></span>
    </div>
  );
}
/** How far the phone is turned, as a light that runs along a piece of track. */
function TiltGauge() {
  const dot = useRef<HTMLElement>(null);
  useEffect(() => { let id = 0, last = 9; const f = () => { id = requestAnimationFrame(f); if (Math.abs(tilt.value - last) < 0.01) return; last = tilt.value; if (dot.current) dot.current.style.transform = `translate3d(${(last * 50).toFixed(1)}%, 0, 0)`; }; f(); return () => cancelAnimationFrame(id); }, []);
  return <span class="tiltbar" aria-hidden="true"><i ref={dot}><b /></i></span>;
}
const TierRing = () => <span class="tiers" data-tier={hud.tier.value}><i /><i /><i /></span>;
export function TouchPad() {
  const box = useKeys(), { touchSize, touchFlip, autoGas } = settings.value, by = steering.value;
  return (
    <div class={cx('pad', touchFlip && 'flip', `by-${by}`, !autoGas && 'gas')} ref={box} data-ui style={{ '--s': String(touchSize) }}>
      {by === 'stick' ? <Stick size={touchSize} /> : by === 'tilt' ? <TiltGauge /> : null}
      {by === 'buttons' ? <><span class="tkey arrow a1" data-bit={LEFT}><Icon n="left" /></span><span class="tkey arrow a2" data-bit={RIGHT}><Icon n="right" /></span></> : null}
      <span class="tkey brake" data-bit={KEY.BRAKE}><Icon n="brake" /><b>Brake</b></span>
      <span class="tkey look" data-bit={KEY.BACK}><Icon n="turnback" /></span>
      <span class="tkey item" data-bit={KEY.ITEM}><span class="well"><ItemView /></span></span>
      <span class="tkey drift" data-bit={KEY.DRIFT}><TierRing /><Icon n="drift" /><b>Drift</b></span>
      {autoGas ? null : <span class="tkey gaskey" data-bit={KEY.GAS}><Icon n="gas" /><b>Gas</b></span>}
    </div>
  );
}
