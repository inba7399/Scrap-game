/** Icons, the drawings of keys and controller buttons, and the logo. */
import { signal } from '@preact/signals';
import { Fragment, type ComponentChildren } from 'preact';
import { brandOf, lastPad, onDevice, PAD, pads, type Action, type Brand } from '../input/input.ts';
import { device, settings } from '../store.ts';
import { letters } from './letters.tsx';

const ICONS = {
  gear: <><path d="M13.500 2h5l.8 4 3 1.200 3.500-2.200 3.500 3.500-2.200 3.500 1.200 3 4 .800v4.800l-4 .8-1.200 3 2.200 3.500-3.500 3.500-3.500-2.200-3 1.200-.8 3.800h-5l-.8-3.800-3-1.200-3.500 2.200L2.700 28l2.200-3.500-1.200-3-3.700-.8v-4.800l3.700-.8 1.200-3L2.700 8.500 6.200 5l3.500 2.200 3-1.200z" /><circle class="hole" cx="16" cy="18" r="4.800" /></>,
  help: <path class="line fat" d="M10 11c0-9 13-8 12 0-.5 4-6 4-6 9M16 26.500v.1" />,
  copy: <><path d="M11 3h16v20H11z" opacity=".55" /><path d="M5 9h16v20H5z" /><path class="cut" d="M9 15h8M9 19h8M9 23h5" /></>,
  share: <path class="line fat" d="M16 20V4M9 10l7-7 7 7M6 17v11h20V17" />,
  back: <path class="line fat" d="M27 16H6M14 7l-9 9 9 9" />,
  check: <path class="line fat" d="M5 17l8 8L27 7" />,
  cross: <path class="line fat" d="M7 7l18 18M25 7L7 25" />,
  dice: <><rect x="4" y="4" width="24" height="24" rx="5" /><path class="cut dots" d="M11 11v.1M21 21v.1M21 11v.1M11 21v.1M16 16v.1" /></>,
  full: <path class="line fat" d="M4 12V4h8M20 4h8v8M28 20v8h-8M12 28H4v-8" />,
  menu: <path class="line fat" d="M5 8h22M5 16h22M5 24h22" />,
  left: <path class="line fat" d="M20 6L10 16l10 10" />, right: <path class="line fat" d="M12 6l10 10-10 10" />,
  plus: <path class="line fat" d="M16 5v22M5 16h22" />, minus: <path class="line fat" d="M5 16h22" />,
  flag: <><path d="M5 2h3.500v28H5z" /><path d="M8 4h20v15H8z" opacity=".35" /><path d="M8 4h5v5H8zM18 4h5v5h-5zM13 9h5v5h-5zM23 9h5v5h-5zM8 14h5v5H8zM18 14h5v5h-5z" /></>,
  crown: <path d="M3 9l7 6 6-11 6 11 7-6-3 17H6z" />,
  bot: <><path d="M15 3h2v6h-2z" /><circle cx="16" cy="4" r="2.500" /><rect x="6" y="9" width="20" height="17" rx="4" /><path d="M2 14h3v7H2zM27 14h3v7h-3z" /><path class="cut" d="M12 15v2M20 15v2M11 22h10" /></>,
  plug: <><path d="M10 11h12v6c0 5-3 6-4 7v6h-4v-6c-1-1-4-2-4-7zM12 4h2.500v6H12zM17.500 4H20v6h-2.500z" /><path class="cut" d="M4 28L28 4" /></>,
  pad: <><path d="M9 8h14c5 0 7 9 7 14 0 5-4 5-6 1l-2-3H10l-2 3c-2 4-6 4-6-1C2 17 4 8 9 8z" /><path class="cut" d="M10 11v5M7.500 13.500h5M20 15v.1M23.500 12v.1" /></>,
  hand: <path d="M12 3c2 0 3 1 3 3v8l9 2c3 1 4 2 4 5l-1 9H13L5 20c-1-2 1-4 3-3l2 1V6c0-2 0-3 2-3z" />,
  sound: <><path d="M4 11h6l8-7v24l-8-7H4z" /><path class="line" d="M22 11c2 3 2 7 0 10M26 7c4 6 4 12 0 18" /></>,
  screen: <><rect x="3" y="4" width="26" height="19" rx="2" /><path d="M10 26h12v3H10z" /><path class="cut" d="M8 18l5-6 4 4 3-4 4 6" /></>,
  phone: <><g transform="rotate(-18 16 16)"><rect x="3" y="8" width="26" height="16" rx="3" /><path class="cut" d="M8 12h13v8H8z" /></g><path class="line" d="M4 27c4 3 9 4 13 3M15 27l3 3-3 2" /></>,
  wheel: <><circle class="line fat" cx="16" cy="16" r="12" /><path class="line" d="M16 16L6 12M16 16l10-4M16 16v11" /><circle cx="16" cy="16" r="4" /></>,
  drift: <path class="line fat" d="M5 26C18 27 26 20 25 6M18 11l7-7 5 9M4 19c6 0 10-2 12-6" />,
  brake: <><rect x="8" y="3" width="16" height="22" rx="4" /><path class="cut" d="M12 9h8M12 14h8M12 19h8" /><path d="M13 25h6v5h-6z" /></>,
  gas: <><path d="M11 3h11l3 22H8z" /><path class="cut" d="M12 9h9M11.500 14h10.500M11 19h12" /><path d="M7 27h19v3H7z" /></>,
  eye: <><path d="M2 16C7 9 11 6 16 6s9 3 14 10c-5 7-9 10-14 10S7 23 2 16z" /><circle class="hole" cx="16" cy="16" r="4.800" /></>,
  clock: <><circle cx="16" cy="18" r="12" /><path d="M12 2h8v4h-8z" /><path class="cut" d="M16 11v7l4 3" /></>,
  button: <><circle cx="16" cy="16" r="13" /><circle class="line cut" cx="16" cy="16" r="9.500" /><path class="cut dots" d="M12.500 12.500v.1M19.500 12.500v.1M12.500 19.500v.1M19.500 19.500v.1" /></>,
  games: <><rect x="3" y="4" width="12" height="11" rx="2" /><rect x="18" y="4" width="11" height="11" rx="2" /><rect x="3" y="18" width="12" height="11" rx="2" /><rect x="18" y="18" width="11" height="11" rx="2" /></>,
  door: <><path d="M6 3h14v26H6z" /><circle class="hole" cx="16" cy="17" r="1.800" /><path class="line" d="M23 10l5 6-5 6M28 16h-6" /></>,
  spark: <path d="M18 2L6 18h8l-2 12 14-17h-9z" />,
  turnback: <path class="line fat" d="M23 28V13c0-10-14-10-14 0v7M3 14l6 7 6-7" />,
};
export type IconName = keyof typeof ICONS;
export const Icon = ({ n, cls = '' }: { n: IconName; cls?: string }) => <svg class={`ico ${cls}`} viewBox="0 0 32 32" aria-hidden="true">{ICONS[n]}</svg>;

/* ---------- controller buttons and keys ---------- */
/** Which controller was used last, and how many there are. */
export const padNow = signal(lastPad); export const padCount = signal(0);
export const watchPads = () => { const f = () => { padNow.value = lastPad; padCount.value = pads().length; }; f(); return onDevice(f); };
const FACES: Record<Brand, [string, string][]> = {
  xbox: [['A', '#7ed957'], ['B', '#ff6a5a'], ['X', '#5cb8ff'], ['Y', '#ffcb3d']], ps: [['cross', '#8fb8ff'], ['circle', '#ff7a7a'], ['square', '#ff9fd6'], ['triangle', '#6fe0b0']],
  switch: [['B', '#f1e6cf'], ['A', '#f1e6cf'], ['Y', '#f1e6cf'], ['X', '#f1e6cf']], other: [],
};
const SHOULDER: Record<Brand, string[]> = { xbox: ['LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'LS', 'RS'], ps: ['L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3'], switch: ['L', 'R', 'ZL', 'ZR', '-', '+', 'LS', 'RS'], other: ['L1', 'R1', 'L2', 'R2', 'Select', 'Start', 'L3', 'R3'] };
const SHAPE: Record<string, string> = { cross: 'M11 11l10 10M21 11L11 21', square: 'M11 11h10v10H11z', triangle: 'M16 9.500l7 11.500H9z' };
export function PadGlyph({ i, brand }: { i: number; brand: Brand }) {
  if (i < 4) {
    const q = FACES[brand][i];
    // A controller we do not know: show where the button sits.
    if (!q) return <svg class="glyph" viewBox="0 0 32 32" role="img" aria-label={`button ${i + 1}`}><circle cx="16" cy="16" r="15" fill="#241710" />{[[16, 24], [24, 16], [8, 16], [16, 8]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r={k === i ? 5 : 3} fill={k === i ? '#ffae2e' : '#7d6550'} />)}</svg>;
    return <svg class="glyph" viewBox="0 0 32 32" role="img" aria-label={q[0]}><circle cx="16" cy="16" r="15" fill="#241710" /><circle cx="16" cy="16" r="12.500" fill="none" stroke={q[1]} stroke-width="1.600" />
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
  return device.value === 'touch' ? null : <span class="keys">{KEYS[a].map((c) => <Fragment key={c}><span class="cap">{c}</span></Fragment>)}</span>;
}

/* ---------- logo ---------- */
/** PATCHWORK: letters cut from cardboard on sewn patches. PRIX: big, yellow, on a racing flag of wood. */
const PATCH = ['#a93a31', '#d9a326', '#2f8f89', '#5d7f3a', '#c8622c', '#4f6f9c', '#7a5a96', '#b86b3a', '#3f6233'];
function Row({ text, x, y, size, gap, crook, fill, rim, low, w, patches }: { text: string; x: number; y: number; size: number; gap: number; crook: number; fill: string; rim: string; low: string; w: number; patches?: boolean }) {
  const { list } = letters(text, crook, gap), k = size / 100;
  const run = (attrs: Record<string, string | number>, dy = 0): ComponentChildren => <g transform={`translate(${x} ${y + dy}) scale(${k})`} {...attrs}>{list.map((q, i) => <path key={i} d={q.d} transform={`translate(${q.x} ${q.dy}) rotate(${q.turn} ${q.w / 2} 50)`} />)}</g>;
  return <>
    {patches ? <g transform={`translate(${x} ${y}) scale(${k})`}>{list.map((q, i) => <g key={i} transform={`translate(${q.x + q.w / 2} ${50 + q.dy * 2}) rotate(${q.turn * 2.4 + (i % 2 ? 3 : -3)})`}><rect x={-q.w / 2 - 15} y={-72} width={q.w + 30} height={146} rx="7" fill="rgba(30,12,2,.4)" transform="translate(2 7)" /><rect x={-q.w / 2 - 15} y={-72} width={q.w + 30} height={146} rx="7" fill={PATCH[i % PATCH.length]} /><rect x={-q.w / 2 - 8} y={-65} width={q.w + 16} height={132} rx="4" fill="none" stroke="#f3e0b8" stroke-width="3.400" stroke-dasharray="11 7" stroke-linecap="round" /></g>)}</g> : null}
    {run({ fill: low, stroke: low, 'stroke-width': w, 'stroke-linejoin': 'round' }, size * 0.075)}{run({ fill: rim, stroke: rim, 'stroke-width': w * 0.92, 'stroke-linejoin': 'round' })}{run({ fill })}
  </>;
}
export function Logo() {
  return (
    <svg class="logo" viewBox="0 0 640 286" role="img" aria-label="Patchwork Prix">
      <defs>
        <linearGradient id="lg-y" x1="0" y1="0" x2="0" y2="100" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffd978" /><stop offset="1" stop-color="#e9a625" /></linearGradient>
        <pattern id="lg-c" width="16" height="16" patternUnits="userSpaceOnUse"><path fill="#f1e2c4" d="M0 0h16v16H0z" /><path fill="#e3cfa9" d="M0 0h5v16H0z" /></pattern>
      </defs>
      <path d="M36 -300V60M602 -300V52" stroke="#3a2416" stroke-width="7" /><path d="M36 -300V60M602 -300V52" stroke="#d9b27a" stroke-width="4" stroke-dasharray="9 4" />
      <Row text="Patchwork" x={36} y={36} size={62} gap={26} crook={2.4} fill="url(#lg-c)" rim="#6b4226" low="#3a2114" w={13} patches />
      <g transform="translate(6 0) rotate(-2.400 320 200)">
        <path d="M96 150l440-6 14 112-466 8z" fill="rgba(30,12,2,.45)" transform="translate(3 9)" /><path d="M96 150l440-6 14 112-466 8z" fill="#7d4f2b" /><path d="M96 150l440-6 3 22-446 7zM86 246l462-8 2 18-466 8z" fill="#96623a" />
        {Array.from({ length: 10 }, (_, i) => <Fragment key={i}><path d={`M${(i < 5 ? 97 : 497) + (i % 5) * 9} ${i % 2 ? 178 : 160}h9v18h-9z`} fill="#f1e2c4" /><path d={`M${(i < 5 ? 93 : 501) + (i % 5) * 9} ${i % 2 ? 236 : 218}h9v18h-9z`} fill="#f1e2c4" /></Fragment>)}
        <circle cx="112" cy="207" r="8" fill="#c89b3c" /><circle cx="528" cy="201" r="8" fill="#c89b3c" /><path d="M107 207h10M523 201h10" stroke="#6a4a14" stroke-width="3" />
        <Row text="Prix" x={158} y={136} size={122} gap={9} crook={2} fill="url(#lg-y)" rim="#8a4a12" low="#4a2408" w={17} />
      </g>
    </svg>
  );
}
