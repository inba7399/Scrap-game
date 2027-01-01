/** Icons, the drawings of keys and controller buttons, and the logo. */
import { signal } from '@preact/signals';
import type { ComponentChildren } from 'preact';
import { brandOf, lastPad, onDevice, PAD, pads, type Action, type Brand } from '../input/input.ts';
import { device, settings } from '../store.ts';
import { LEAN, letters } from './letters.tsx';

const ICONS = {
  gear: <><path d="M13.500 2h5l.8 4 3 1.200 3.500-2.200 3.500 3.500-2.200 3.500 1.200 3 4 .800v4.800l-4 .8-1.200 3 2.200 3.500-3.500 3.500-3.500-2.200-3 1.200-.8 3.800h-5l-.8-3.800-3-1.200-3.500 2.200L2.700 28l2.200-3.500-1.200-3-3.700-.8v-4.800l3.700-.8 1.200-3L2.700 8.500 6.200 5l3.500 2.200 3-1.200z" /><circle class="hole" cx="16" cy="18" r="4.800" /></>,
  help: <path class="line fat" d="M9 11V8l3-3h8l3 3v4l-7 5v4M16 25v4" />,
  copy: <><path d="M11 3h16v20H11z" opacity=".55" /><path d="M5 9h16v20H5z" /><path class="etch" d="M9 15h8M9 19h8M9 23h5" /></>,
  share: <path class="line fat" d="M16 21V5M9 11l7-7 7 7M6 17v11h20V17" />,
  back: <path class="line fat" d="M28 16H7M15 6L5 16l10 10" />,
  check: <path class="line fat" d="M4 17l8 8L28 7" />,
  cross: <path class="line fat" d="M6 6l20 20M26 6L6 26" />,
  dice: <><path d="M6 4h20l2 2v20l-2 2H6l-2-2V6z" /><path class="etch dots" d="M11 9v4M21 19v4M21 9v4M11 19v4M16 14v4" /></>,
  full: <path class="line fat" d="M5 13V5h8M19 5h8v8M27 19v8h-8M13 27H5v-8" />,
  menu: <path class="line fat" d="M5 8h22M5 16h22M5 24h22" />,
  left: <path class="line fat" d="M21 5L10 16l11 11" />, right: <path class="line fat" d="M11 5l11 11-11 11" />,
  plus: <path class="line fat" d="M16 5v22M5 16h22" />, erase: <><path d="M11 6h19v20H11L2 16z" /><path class="etch" d="M15 11l9 10M24 11l-9 10" /></>,
  pen: <><path d="M4 28l2-8L21 5l6 6-15 15z" /><path class="etch" d="M18 8l6 6" /></>,
  flag: <><path d="M4 2h4v28H4z" /><path d="M8 4h21l-3 8 3 8H8z" opacity=".35" /><path d="M8 4h5v5H8zM18 4h5v5h-5zM13 9h5v5h-5zM23 9h4l-1 5h-3zM8 14h5v6H8zM18 14h5v6h-5z" /></>,
  cup: <><path d="M8 3h16v8c0 6-3 9-8 9s-8-3-8-9zM13 20h6v4h-6zM9 24h14v5H9z" /><path class="line" d="M8 6H3c0 6 2 9 6 9M24 6h5c0 6-2 9-6 9" /></>,
  bot: <><path d="M15 3h2v6h-2z" /><path d="M13 1h6v5h-6zM7 9h18l2 2v13l-2 2H7l-2-2V11z" /><path d="M1 14h3v7H1zM28 14h3v7h-3z" /><path class="etch" d="M12 14v4M20 14v4M11 22h10" /></>,
  pad: <><path d="M9 8h14c5 0 7 9 7 14 0 5-4 5-6 1l-2-3H10l-2 3c-2 4-6 4-6-1C2 17 4 8 9 8z" /><path class="etch" d="M10 11v5M7.500 13.500h5M20 14v3M23.500 11v3" /></>,
  sound: <><path d="M4 11h6l8-7v24l-8-7H4z" /><path class="line" d="M22 11c2 3 2 7 0 10M26 7c4 6 4 12 0 18" /></>,
  screen: <><path d="M5 4h22l2 2v15l-2 2H5l-2-2V6z" /><path d="M10 26h12v3H10z" /><path class="etch" d="M8 18l5-6 4 4 3-4 4 6" /></>,
  phone: <><g transform="rotate(-18 16 14)"><path d="M5 6h22l2 2v12l-2 2H5l-2-2V8z" /><path class="etch" d="M8 10h13v8H8z" /></g><path class="line" d="M4 26c4 3 9 4 13 3M15 26l3 3-3 3" /></>,
  wheel: <><circle class="line fat" cx="16" cy="16" r="12" /><path class="line" d="M16 16L6 12M16 16l10-4M16 16v11" /><circle cx="16" cy="16" r="4" /></>,
  drift: <path class="line fat" d="M5 27C18 27 25 20 25 7M17 13l8-8 6 9M3 19c6 0 10-2 12-6" />,
  brake: <><path d="M10 3h12l2 2v18l-2 2H10l-2-2V5z" /><path class="etch" d="M12 9h8M12 14h8M12 19h8" /><path d="M13 25h6v5h-6z" /></>,
  gas: <><path d="M11 3h11l3 22H8z" /><path class="etch" d="M12 9h9M11.500 14h10.500M11 19h12" /><path d="M7 27h19v3H7z" /></>,
  clock: <><circle cx="16" cy="18" r="12" /><path d="M12 1h8v4h-8z" /><path class="etch" d="M16 11v7l4 3" /></>,
  games: <><path d="M3 4h12v11H3zM18 4h11v11H18zM3 18h12v11H3zM18 18h11v11H18z" /></>,
  door: <><path d="M5 3h15v26H5z" /><circle class="hole" cx="16" cy="17" r="1.800" /><path class="line" d="M24 10l5 6-5 6M29 16h-7" /></>,
  bolt: <path d="M19 1L5 18h8l-2 13 16-18h-9z" />,
  turnback: <path class="line fat" d="M24 29V13l-4-6h-8L8 13v8M2 15l6 8 6-8" />,
  car: <><path d="M1 21l2-6 6-2 5-6h9l5 6 3 2v7H1z" /><path class="etch" d="M12 13l3-3.500h3V13z" /><circle cx="8" cy="23" r="4.600" /><circle cx="25" cy="23" r="4.600" /><circle class="hole" cx="8" cy="23" r="1.600" /><circle class="hole" cx="25" cy="23" r="1.600" /></>,
  track: <path class="line fat" d="M5 27V12l6-7h6l4 5v8l3 4h4" />,
  gold: <><circle cx="16" cy="16" r="14" /><circle class="hole" cx="16" cy="16" r="9.500" /><path class="line" d="M16 16V6M16 16l9.500-3M16 16l6 8M16 16l-6 8M16 16L6.500 13" /><circle cx="16" cy="16" r="3.600" /></>,
  secret: <><path d="M2 29V13L8 5h16l6 8v16h-6V15l-3-4H11l-3 4v14z" /><path class="line fat" d="M16 15v7M16 25v4" /></>,
};
export type IconName = keyof typeof ICONS;
export const Icon = ({ n, cls = '' }: { n: IconName; cls?: string }) => <svg class={`ico ${cls}`} viewBox="0 0 32 32" aria-hidden="true">{ICONS[n]}</svg>;
/** The yellow arrows from the signs beside the track. */
export const Arrows = ({ n = 3, cls = '' }: { n?: number; cls?: string }) => <svg class={`arrows ${cls}`} viewBox={`0 0 ${n * 17 + 9} 30`} style={{ width: `${((n * 17 + 9) / 30).toFixed(2)}em` }} aria-hidden="true">{Array.from({ length: n }, (_, i) => <path key={i} d={`M${i * 17} 0h11l14 15-14 15H${i * 17}l12-15z`} />)}</svg>;

/* ---------- controller buttons and keys ---------- */
/** Which controller was used last, and how many there are. */
export const padNow = signal(lastPad); export const padCount = signal(0);
export const watchPads = () => { const f = () => { padNow.value = lastPad; padCount.value = pads().length; }; f(); return onDevice(f); };
const FACES: Record<Brand, [string, string][]> = {
  xbox: [['A', '#7ed957'], ['B', '#ff6a5a'], ['X', '#5cb8ff'], ['Y', '#ffcb3d']], ps: [['cross', '#8fb8ff'], ['circle', '#ff7a7a'], ['square', '#ff9fd6'], ['triangle', '#6fe0b0']],
  switch: [['B', '#fff'], ['A', '#fff'], ['Y', '#fff'], ['X', '#fff']], other: [],
};
const SHOULDER: Record<Brand, string[]> = { xbox: ['LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'LS', 'RS'], ps: ['L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3'], switch: ['L', 'R', 'ZL', 'ZR', '-', '+', 'LS', 'RS'], other: ['L1', 'R1', 'L2', 'R2', 'Select', 'Start', 'L3', 'R3'] };
const SHAPE: Record<string, string> = { cross: 'M11 11l10 10M21 11L11 21', square: 'M11 11h10v10H11z', triangle: 'M16 9.500l7 11.500H9z' };
export function PadGlyph({ i, brand }: { i: number; brand: Brand }) {
  if (i < 4) {
    const q = FACES[brand][i];
    // A controller we do not know: show where the button sits.
    if (!q) return <svg class="glyph" viewBox="0 0 32 32" role="img" aria-label={`button ${i + 1}`}><circle cx="16" cy="16" r="15" fill="#05091a" />{[[16, 24], [24, 16], [8, 16], [16, 8]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r={k === i ? 5 : 3} fill={k === i ? '#ffc21a' : '#5f6f92'} />)}</svg>;
    return <svg class="glyph" viewBox="0 0 32 32" role="img" aria-label={q[0]}><circle cx="16" cy="16" r="15" fill="#05091a" /><circle cx="16" cy="16" r="12.500" fill="none" stroke={q[1]} stroke-width="1.600" />
      {q[0] === 'circle' ? <circle cx="16" cy="16" r="5.800" fill="none" stroke={q[1]} stroke-width="2.600" /> : SHAPE[q[0]] ? <path d={SHAPE[q[0]]} fill="none" stroke={q[1]} stroke-width="2.600" stroke-linejoin="round" /> : <text x="16" y="21.500" text-anchor="middle" font-size="15.500" font-weight="800" fill={q[1]}>{q[0]}</text>}</svg>;
  }
  if (i >= 12 && i <= 15) return <span class="cap pill">{['Up', 'Down', 'Left', 'Right'][i - 12]}</span>;
  return <span class="cap pill">{SHOULDER[brand][i - 4] ?? `Button ${i + 1}`}</span>;
}
export const buttonOf = (p: Gamepad | undefined, a: Action) => (p && settings.value.pads[p.id]?.[a]) ?? PAD[a][0]!;
const KEYS: Record<Action | 'move', string[]> = { move: ['A', 'D'], gas: ['W'], brake: ['S'], drift: ['Space'], item: ['E'], look: ['Q'], menu: ['Esc'] };
/** The button for an action on the device in use. */
export function Act({ a }: { a: Action | 'move' }) {
  void padCount.value;
  if (device.value === 'pad') { const p = pads().find((q) => q.index === padNow.value) ?? pads()[0]; return a === 'move' ? <span class="cap pill">Stick</span> : <PadGlyph i={buttonOf(p, a)} brand={brandOf(p?.id ?? '')} />; }
  return device.value === 'touch' ? null : <span class="keys">{KEYS[a].map((c) => <span key={c} class="cap">{c}</span>)}</span>;
}

/* ---------- logo ---------- */
/** One word in our letters with several edges, the widest first: [colour, how far out, how far down]. */
function Word({ text, x, y, size, top, edges }: { text: string; x: number; y: number; size: number; top: string; edges: [string, number, number][] }) {
  const { list } = letters(text, 11), run = (stroke: string, w: number, dy: number): ComponentChildren => <g key={stroke + w} transform={`translate(0 ${dy})`} stroke={stroke} stroke-width={w}>{list.map((q, i) => <path key={i} d={q.d} transform={`translate(${q.x} 0)`} />)}</g>;
  return <g transform={`matrix(${size / 100} 0 ${(-LEAN / 100) * (size / 100)} ${size / 100} ${x} ${y})`} fill="none" stroke-linejoin="round" stroke-miterlimit="3">{edges.map(([c, w, dy]) => run(c, 24 + w * 2, dy))}<g stroke-linejoin="miter">{run(top, 24, 0)}</g></g>;
}
/** A flame out of an exhaust pipe, tip to the left. */
const Jet = ({ x, y, k }: { x: number; y: number; k: number }) => <g transform={`translate(${x} ${y}) scale(${k})`}><path d="M0-15C-26-20-44-9-60-13-52-7-66-3-96-1-68 3-54 6-62 13-44 9-26 20 0 15z" fill="#1672f0" /><path d="M0-10C-22-13-36-6-46-8-42-3-56-1-72 0-54 2-42 4-46 9-34 6-22 13 0 10z" fill="#5fd0ff" /><path d="M0-5C-16-7-26-2-42 0-26 2-16 7 0 5z" fill="#fff" /></g>;
/** DIE-CAST on a blue connector, DASH big and hot on a piece of track, and two exhaust flames behind it. public/hub/kart-logo.svg is the same drawing as a file: after a change here, save the element from the title screen there (with xmlns). */
export function Logo() {
  return (
    <svg class="logo" viewBox="0 0 640 262" role="img" aria-label="Die-Cast Dash">
      <defs>
        <linearGradient id="lg-hot" x1="0" y1="0" x2="0" y2="100" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff37a" /><stop offset=".42" stop-color="#ffc21a" /><stop offset=".52" stop-color="#ff8c10" /><stop offset="1" stop-color="#ff5a0a" /></linearGradient>
        <linearGradient id="lg-steel" x1="0" y1="0" x2="0" y2="100" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" /><stop offset=".46" stop-color="#dfe8f4" /><stop offset=".54" stop-color="#9fb0c8" /><stop offset="1" stop-color="#eef4fb" /></linearGradient>
        <linearGradient id="lg-blue" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4d94ff" /><stop offset=".5" stop-color="#1f5fd0" /><stop offset="1" stop-color="#123c8e" /></linearGradient>
      </defs>
      <g fill="none"><path d="M26 226C170 250 400 246 618 176" stroke="#0a1026" stroke-width="48" /><path d="M26 226C170 250 400 246 618 176" stroke="#b8430a" stroke-width="38" /><path d="M26 226C170 250 400 246 618 176" stroke="#ff9148" stroke-width="32" /><path d="M26 228C170 252 400 248 618 178" stroke="#f26a1b" stroke-width="26" /><path d="M26 226C170 250 400 246 618 176" stroke="#fff" stroke-width="6" stroke-dasharray="42 34" stroke-dashoffset="-14" /></g>
      <path d="M118 26H474L462 84H106z" fill="#0a1026" /><path d="M123 31H467L457 79H113z" fill="url(#lg-blue)" /><path d="M124 32H466L464.500 39H122.500z" fill="#9cc6ff" opacity=".7" />
      <Jet x={112} y={126} k={1.02} /><Jet x={98} y={184} k={0.9} />
      <Word text="Die-Cast" x={146} y={39} size={32} top="url(#lg-steel)" edges={[['#0a1026', 9, 4]]} />
      <Word text="Dash" x={128} y={88} size={126} top="url(#lg-hot)" edges={[['#0a1026', 20, 7], ['#fff', 11, 0], ['#0a1026', 6.5, 0]]} />
    </svg>
  );
}
/** Colours that our letters use. Once on the page. */
export const Paints = () => (
  <svg width="0" height="0" class="defs" aria-hidden="true"><defs>
    <linearGradient id="c-hot" x1="0" y1="0" x2="0" y2="100" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff37a" /><stop offset=".42" stop-color="#ffc21a" /><stop offset=".52" stop-color="#ff8c10" /><stop offset="1" stop-color="#ff5a0a" /></linearGradient>
    <linearGradient id="c-steel" x1="0" y1="0" x2="0" y2="100" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" /><stop offset=".46" stop-color="#e6edf7" /><stop offset=".54" stop-color="#a9b8ce" /><stop offset="1" stop-color="#f2f6fc" /></linearGradient>
  </defs></svg>
);
