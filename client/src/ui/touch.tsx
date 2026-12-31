/** Controls on the glass: a stick that appears under the thumb, a big JUMP and a smaller gadget button. */
import { useEffect, useRef, useState } from 'preact/hooks';
import { CHARACTERS } from '../../../shared/characters.ts';
import { touch } from '../input/input.ts';
import { mine, room, seatOf, settings, sources } from '../store.ts';
import { cx } from './bits.tsx';
import { GadgetIcon, Icon } from './icons.tsx';

type Key = 'jump' | 'gadget';
const buzz = () => { if (settings.value.rumble) try { navigator.vibrate?.(8); } catch { /* not allowed */ } };

function Stick({ size }: { size: number }) {
  const base = useRef<HTMLSpanElement>(null), knob = useRef<HTMLElement>(null), zone = useRef<HTMLDivElement>(null), id = useRef(-1), at = useRef({ x: 0, y: 0 }), R = 52 * size;
  const rest = () => { id.current = -1; touch.x = touch.y = 0; touch.sprint = false; base.current?.classList.remove('held', 'fast'); if (base.current) base.current.style.transform = ''; if (knob.current) knob.current.style.transform = ''; };
  useEffect(() => { touch.on = true; return () => { touch.on = false; touch.x = touch.y = 0; touch.sprint = false; }; }, []);
  const show = () => {
    const z = zone.current!.getBoundingClientRect(), b = base.current!;
    b.style.transform = `translate(${at.current.x - z.left - b.offsetLeft - b.offsetWidth / 2}px, ${at.current.y - z.top - b.offsetTop - b.offsetHeight / 2}px)`;
  };
  const move = (e: PointerEvent) => {
    if (e.pointerId !== id.current) return;
    let dx = e.clientX - at.current.x, dy = e.clientY - at.current.y; const d = Math.hypot(dx, dy);
    // The ring follows a thumb that wanders off.
    if (d > R) { at.current.x += dx * (1 - R / d); at.current.y += dy * (1 - R / d); dx *= R / d; dy *= R / d; show(); }
    knob.current!.style.transform = `translate(${dx}px, ${dy}px)`;
    const f = (v: number) => { const a = Math.abs(v) / R; return a < 0.16 ? 0 : Math.sign(v) * Math.min(1, (a - 0.16) / 0.42); };
    // At the edge of the ring the runner sprints. Once fast, a small slip of the thumb does not slow it down.
    const fast = Math.abs(dx) > R * (touch.sprint ? 0.74 : 0.9); if (fast !== touch.sprint) { touch.sprint = fast; base.current!.classList.toggle('fast', fast); if (fast) buzz(); }
    touch.x = f(dx); touch.y = Math.abs(dy) > Math.abs(dx) * 0.6 ? -f(dy) : 0;
  };
  return (
    <div class="zone stickzone" ref={zone} data-ui onPointerDown={(e) => { if (id.current !== -1) return; e.preventDefault(); id.current = e.pointerId; zone.current!.setPointerCapture(e.pointerId); at.current = { x: e.clientX, y: e.clientY }; base.current!.classList.add('held'); show(); }}
      onPointerMove={move} onPointerUp={(e) => { if (e.pointerId === id.current) rest(); }} onPointerCancel={(e) => { if (e.pointerId === id.current) rest(); }} onLostPointerCapture={(e) => { if (e.pointerId === id.current) rest(); }}>
      <span class="stick" ref={base} style={{ width: `${R * 2 + 20}px`, height: `${R * 2 + 20}px` }}><Icon n="left" cls="l" /><Icon n="right" cls="r" /><i ref={knob} style={{ width: `${R}px`, height: `${R}px` }} /></span>
    </div>
  );
}

/** A thumb may roll from one button to the other, and the area around a button counts too. */
function Buttons({ size, gadget }: { size: number; gadget: number | null }) {
  const [down, set] = useState<Record<Key, boolean>>({ jump: false, gadget: false }), held = useRef(new Map<number, Key | null>()), jb = useRef<HTMLSpanElement>(null), gb = useRef<HTMLSpanElement>(null), since = useRef({ jump: 0, gadget: 0 }), late = useRef(0);
  const apply = () => {
    const v = [...held.current.values()], n = { jump: v.includes('jump'), gadget: v.includes('gadget') }, t = performance.now();
    // A tap shorter than a frame of a slow phone must still count: let go a moment later.
    for (const k of ['jump', 'gadget'] as const) { if (n[k] && !touch[k]) since.current[k] = t; else if (!n[k] && touch[k] && t - since.current[k] < 45) { n[k] = true; clearTimeout(late.current); late.current = window.setTimeout(apply, 50); } }
    if ((n.jump && !touch.jump) || (n.gadget && !touch.gadget)) buzz();
    touch.jump = n.jump; touch.gadget = n.gadget; set((o) => (o.jump === n.jump && o.gadget === n.gadget ? o : n));
  };
  useEffect(() => () => { clearTimeout(late.current); touch.jump = touch.gadget = false; }, []);
  const hit = (e: PointerEvent): Key | null => {
    let best: Key | null = null, score = 1.75;
    for (const [k, r] of [['jump', jb], ['gadget', gb]] as const) { const q = r.current?.getBoundingClientRect(); if (!q) continue; const d = Math.hypot(e.clientX - q.left - q.width / 2, e.clientY - q.top - q.height / 2) / (q.width / 2); if (d < score) { score = d; best = k; } }
    return best;
  };
  const end = (e: PointerEvent) => { held.current.delete(e.pointerId); apply(); };
  const c = gadget === null ? null : CHARACTERS[gadget]!;
  return (
    <div class="zone keyzone" data-ui onPointerDown={(e) => { e.preventDefault(); (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); held.current.set(e.pointerId, hit(e)); apply(); }}
      onPointerMove={(e) => { if (!held.current.has(e.pointerId)) return; const k = hit(e); if (k && k !== held.current.get(e.pointerId)) { held.current.set(e.pointerId, k); apply(); } }} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}>
      <span class={cx('tkey jump', down.jump && 'down')} ref={jb} style={{ '--s': `${Math.round(104 * size)}px` }}><Icon n="jump" /><b>Jump</b></span>
      {c ? <span class={cx('tkey gadget', down.gadget && 'down')} ref={gb} style={{ '--s': `${Math.round(78 * size)}px`, '--j': `${Math.round(104 * size)}px` }}><GadgetIcon g={c.gadget} /></span> : null}
    </div>
  );
}

export function TouchPad() {
  const { touchSize, touchFlip } = settings.value, id = mine.value.find((m) => (sources.value[m] ?? 'any') === 'any') ?? mine.value[0], q = id ? seatOf(id) : undefined;
  const gadget = q && room.value?.settings.gadgets && CHARACTERS[q.ch]?.gadget !== 'plate' ? q.ch : null;
  return <div class={cx('touchpad', touchFlip && 'flip')}><Stick size={touchSize} /><Buttons size={touchSize} gadget={gadget} /></div>;
}
