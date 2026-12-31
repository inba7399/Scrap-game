/** All icons, the logo and the drawings of controller buttons. */
import { signal } from '@preact/signals';
import { Fragment, type ComponentChildren } from 'preact';
import type { Group } from '../../../shared/catalog.ts';
import type { GadgetId } from '../../../shared/characters.ts';
import { brandOf, lastPad, onDevice, padOf, pads, type Action, type Brand, type Source } from '../input/input.ts';
import { device, settings } from '../store.ts';
import { letters } from './stencil.tsx';

const I = ({ children, cls = '' }: { children: ComponentChildren; cls?: string }) => <svg class={`ico ${cls}`} viewBox="0 0 32 32" aria-hidden="true">{children}</svg>;
const ICONS = {
  gear: <><path d="M13 2h6l1 4 3 2 4-2 3 5-3 3v4l3 3-3 5-4-2-3 2-1 4h-6l-1-4-3-2-4 2-3-5 3-3v-4l-3-3 3-5 4 2 3-2z" /><circle cx="16" cy="16" r="4.5" class="hole" /></>,
  help: <><path d="M9 3h14l6 6v14l-6 6H9l-6-6V9z" /><path class="cut" d="M12 12.5c0-5 8-5 8 0 0 3-4 3-4 6.5M16 23.3v.2" /></>,
  copy: <><path d="M11 3h16v19H11z" /><path d="M5 10h15v19H5z" /><path class="cut" d="M9 16h7M9 20h7M9 24h4" /></>,
  share: <><path d="M7 13h18v16H7z" /><path class="line thick" d="M16 21V4M10 9l6-6 6 6" /></>,
  back: <path d="M14 4v7h14v10H14v7L3 16z" />,
  check: <path d="M3 17l5-5 5 5L25 5l5 5-17 18z" />,
  cross: <path d="M8 3l8 8 8-8 5 5-8 8 8 8-5 5-8-8-8 8-5-5 8-8-8-8z" />,
  helmet: <path d="M3 25v-4h2C5 13 9 8 13 7V4h6v3c4 1 8 6 8 14h2v4z" />,
  bot: <><path d="M7 11h18v16H7zM14 5h4v6h-4zM2 16h5v6H2zM25 16h5v6h-5z" /><path class="cut" d="M12 17v2M20 17v2M12 23h8" /></>,
  plug: <><path d="M9 10h14v7l-4 5v7h-6v-7l-4-5zM11 3h3v7h-3zM18 3h3v7h-3z" /><path class="cut" d="M4 28L28 4" /></>,
  dice: <><path d="M5 5h22v22H5z" /><path class="cut dots" d="M11 11v.1M21 21v.1M21 11v.1M11 21v.1M16 16v.1" /></>,
  full: <path d="M3 3h11v5H8v6H3zM29 3v11h-5V8h-6V3zM3 29V18h5v6h6v5zM29 29H18v-5h6v-6h5z" />,
  menu: <path d="M4 5h24v5H4zM4 13.5h24v5H4zM4 22h24v5H4z" />,
  chat: <><path d="M4 4h24v17H16l-7 7v-7H4z" /><path class="cut dots" d="M11 12.5v.1M16 12.5v.1M21 12.5v.1" /></>,
  white: <><path d="M7 2h4v28H7z" /><path d="M11 4c5-3 8 3 16 0v13c-8 3-11-3-16 0z" /></>,
  flag: <><path d="M5 2h4v28H5z" /><path d="M9 4h20v15H9z" /><path class="dark" d="M9 4h5v5H9zM19 4h5v5h-5zM14 9h5v5h-5zM24 9h5v5h-5zM9 14h5v5H9zM19 14h5v5h-5z" /></>,
  bolt: <><path d="M9 3h14l7 13-7 13H9L2 16z" /><circle cx="16" cy="16" r="5.5" class="hole" /></>,
  left: <path d="M22 3v26L6 16z" />, right: <path d="M10 3v26l16-13z" />,
  plus: <path d="M12 4h8v8h8v8h-8v8h-8v-8H4v-8h8z" />, minus: <path d="M4 12h24v8H4z" />,
  keyboard: <><path d="M2 8h28v17H2z" /><path class="cut" d="M7 13h1M12 13h1M17 13h1M22 13h2M7 17h1M12 17h1M17 17h1M23 17h1M10 21h12" /></>,
  pad: <><path d="M9 8h14c4 0 7 9 7 15 0 4-4 4-6 1l-3-4H11l-3 4c-2 3-6 3-6-1C2 17 5 8 9 8z" /><path class="cut" d="M10 11v5M7.5 13.5h5M20 14v.1M23.5 12v.1" /></>,
  hand: <path d="M12 3c2 0 3 1 3 3v8l9 2c3 1 4 2 4 5l-1 9H13L5 20c-1-2 1-4 3-3l2 1V6c0-2 0-3 2-3z" />,
  sound: <><path d="M3 11h6l8-7v24l-8-7H3z" /><path class="line thick" d="M22 11c2 3 2 7 0 10M26 7c4 6 4 12 0 18" /></>,
  turn: <path d="M17 4c7 0 12 5 12 12s-5 12-12 12c-4 0-7-2-9-4l4-4c1 1 3 2 5 2 4 0 6-3 6-6s-2-6-6-6c-2 0-3 1-4 2l4 4H4V3l5 5c2-2 5-4 8-4z" />,
  place: <path d="M12 2h8v10h7L16 23 5 12h7zM3 25h26v5H3z" />,
  jump: <path d="M16 2l11 12h-7v6h-8v-6H5zM6 23h20v3H6zM9 28h14v3H9z" />,
  screen: <><path d="M3 4h26v19H3zM10 26h12v4H10z" /><path class="cut" d="M8 18l5-6 4 4 3-4 4 6" /></>,
  coin: <><path d="M13 2h6l1 3 4 2 3-1 3 5-2 3v4l2 3-3 5-3-1-4 2-1 3h-6l-1-3-4-2-3 1-3-5 2-3v-4l-2-3 3-5 3 1 4-2z" /><path class="dark" d="M16 9l2 5h5l-4 3 2 5-5-3-5 3 2-5-4-3h5z" /></>,
  skull: <><path d="M5 14C5 7 10 3 16 3s11 4 11 11c0 4-2 6-4 7v7H9v-7c-2-1-4-3-4-7z" /><path class="dark" d="M10 13h4v4h-4zM18 13h4v4h-4z" /></>,
  phone: <><path d="M3 8h26v16H3z" /><path class="cut" d="M7 12h14v8H7zM25 16v.1" /></>,
  eye: <><path d="M2 16C7 9 11 6 16 6s9 3 14 10c-5 7-9 10-14 10S7 23 2 16z" /><circle cx="16" cy="16" r="4.5" class="hole" /></>,
  clock: <><circle cx="16" cy="18" r="12" /><path d="M12 2h8v4h-8z" /><path class="cut" d="M16 11v7l4 3" /></>,
};
export type IconName = keyof typeof ICONS;
export const Icon = ({ n, cls }: { n: IconName; cls?: string }) => <I cls={cls}>{ICONS[n]}</I>;

const GADGETS: Record<GadgetId, ComponentChildren> = {
  flutter: <><path d="M14 6h4v22h-4z" /><path d="M14 8C9 3 4 4 1 7c2 6 7 8 13 6zM18 8c5-5 10-4 13-1-2 6-7 8-13 6zM14 16c-4-2-8-1-10 2 2 4 6 5 10 3zM18 16c4-2 8-1 10 2-2 4-6 5-10 3z" /></>,
  piston: <><path d="M2 9h12v14H2zM14 13h8v6h-8z" /><path d="M22 7l9 9-9 9z" /><path class="cut" d="M6 9v14M10 9v14" /></>,
  magpaw: <><path d="M5 3h7v14c0 5 8 5 8 0V3h7v14c0 16-22 16-22 0z" /><path class="cut" d="M5 9h7M20 9h7" /></>,
  coil: <><path class="line fat" d="M8 28l16-3-16-4 16-3-16-4" /><path class="line thick" d="M8 28l16-3-16-4 16-3-16-4" /><path d="M16 1l9 9H7z" /></>,
  plate: <><path d="M4 5l12-3 12 3v11c0 7-5 11-12 14C9 27 4 23 4 16z" /><path class="cut" d="M11 15l4 4 7-7" /></>,
  burner: <><path d="M9 2h9v9l9 3v6H7V9z" /><path d="M8 22h5l-1 8-5-5zM15 22h5l-2 9-4-5zM22 22h5l-1 7-4-3z" /></>,
};
export const GadgetIcon = ({ g, cls }: { g: GadgetId; cls?: string }) => <I cls={cls}>{GADGETS[g]}</I>;
export const GROUPS: Record<Group, { name: string; color: string }> = {
  platform: { name: 'Platform', color: '#4fae9e' }, hazard: { name: 'Hazard', color: '#e2533a' }, machine: { name: 'Machine', color: '#86a3bf' }, special: { name: 'Special', color: '#e9bd45' }, bomb: { name: 'Bomb', color: '#b58cff' },
};

/* ---------- controller buttons and keys ---------- */
/** Which controller was used last. Changes also when somebody switches from one controller to another. */
export const padNow = signal(lastPad);
export const padCount = signal(0);
export const watchPads = () => { const f = () => { padNow.value = lastPad; padCount.value = pads().length; }; f(); return onDevice(f); };
const FACE: Record<Brand, [string, string][]> = {
  xbox: [['A', '#7ed957'], ['B', '#ff6a5a'], ['X', '#5cb8ff'], ['Y', '#ffcb3d']],
  ps: [['cross', '#8fb8ff'], ['circle', '#ff7a7a'], ['square', '#ff9fd6'], ['triangle', '#6fe0b0']],
  switch: [['B', '#f1e6cf'], ['A', '#f1e6cf'], ['Y', '#f1e6cf'], ['X', '#f1e6cf']], other: [],
};
const SHOULDER: Record<Brand, string[]> = { xbox: ['LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'LS', 'RS'], ps: ['L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3'], switch: ['L', 'R', 'ZL', 'ZR', '-', '+', 'LS', 'RS'], other: ['L1', 'R1', 'L2', 'R2', 'Select', 'Start', 'L3', 'R3'] };
const SHAPE: Record<string, string> = { cross: 'M11 11l10 10M21 11L11 21', square: 'M11 11h10v10H11z', triangle: 'M16 9.5l7 11.5H9z' };
const DPAD = ['M13 9l3-4 3 4z', 'M13 23l3 4 3-4z', 'M9 13l-4 3 4 3z', 'M23 13l4 3-4 3z'];
export function PadGlyph({ i, brand }: { i: number; brand: Brand }) {
  if (i < 4) {
    const f = FACE[brand][i];
    // A controller we do not know: show where the button sits.
    if (!f) return <svg class="glyph" viewBox="0 0 32 32" role="img" aria-label={`button ${i + 1}`}><circle cx="16" cy="16" r="15" fill="#141722" />{[[16, 24], [24, 16], [8, 16], [16, 8]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r={k === i ? 5 : 3} fill={k === i ? '#ffb52e' : '#59647a'} />)}</svg>;
    return (
      <svg class="glyph" viewBox="0 0 32 32" role="img" aria-label={f[0]}><circle cx="16" cy="16" r="15" fill="#141722" /><circle cx="16" cy="16" r="12.5" fill="none" stroke={f[1]} stroke-width="1.6" />
        {f[0] === 'circle' ? <circle cx="16" cy="16" r="5.8" fill="none" stroke={f[1]} stroke-width="2.6" /> : SHAPE[f[0]] ? <path d={SHAPE[f[0]]} fill="none" stroke={f[1]} stroke-width="2.6" stroke-linejoin="round" /> : <text x="16" y="21.5" text-anchor="middle" font-size="15.5" font-weight="800" fill={f[1]}>{f[0]}</text>}
      </svg>
    );
  }
  if (i >= 12 && i <= 15) return <svg class="glyph" viewBox="0 0 32 32" role="img" aria-label="cross"><path d="M11 3h10v8h8v10h-8v8H11v-8H3V11h8z" fill="#141722" stroke="#8f9aa6" stroke-width="1.5" /><path d={DPAD[i - 12]} fill="#ffb52e" /></svg>;
  return <span class="cap pill">{SHOULDER[brand][i - 4] ?? `Button ${i + 1}`}</span>;
}
const DEFAULT_BUTTON: Record<Action, number> = { jump: 0, sprint: 7, gadget: 2, turn: 2, back: 1, menu: 9, emote: 3 };
export const buttonOf = (p: Gamepad | undefined, a: Action) => (p && settings.value.pads[p.id]?.[a]) ?? DEFAULT_BUTTON[a];
const KEY: Record<Action | 'move', string[]> = { jump: ['Space'], sprint: ['Shift'], gadget: ['E'], turn: ['R'], back: ['Esc'], menu: ['Esc'], emote: ['1', '4'], move: ['W', 'A', 'S', 'D'] };
const ARROW: Record<Action | 'move', string[]> = { jump: ['Enter'], sprint: ['Right Shift'], gadget: ['.'], turn: [','], back: [], menu: [], emote: [], move: ['←', '↑', '↓', '→'] };
const Keys = ({ k, range }: { k: string[]; range?: boolean }) => <span class="keys">{k.map((c, i) => <Fragment key={c}>{range && i ? '-' : null}<span class="cap">{c}</span></Fragment>)}</span>;
/** The button for an action on the device in use, or on the one that moves a given racer. */
export function Act({ a, src }: { a: Action | 'move'; src?: Source }) {
  const own = src && src !== 'any' ? src : undefined; void padCount.value;
  if (own === 'arrows') return <Keys k={ARROW[a]} />;
  if (own || device.value === 'pad') {
    const p = own ? padOf(own) : pads().find((q) => q.index === padNow.value) ?? pads()[0];
    if (a === 'move') return <span class="cap pill">Stick</span>;
    return <PadGlyph i={buttonOf(p, a)} brand={brandOf(p?.id ?? '')} />;
  }
  return device.value === 'touch' ? null : <Keys k={KEY[a]} range={a === 'emote'} />;
}

/* ---------- logo ---------- */
function Row({ text, x, y, size, crook, fill, ink, drop, gap = 7 }: { text: string; x: number; y: number; size: number; crook: number; fill: string; ink: number; drop?: string; gap?: number }) {
  const { list } = letters(text, crook, gap), k = size / 100;
  const run = (fill: string, line: boolean) => <g transform={`translate(${x} ${y}) scale(${k})`} fill={fill} stroke={line ? '#0d0f17' : 'none'} stroke-width={ink} stroke-linejoin="round">{list.map((l, i) => <path key={i} d={l.d} transform={`translate(${l.x} ${l.dy * 1.4}) rotate(${l.turn} ${l.w / 2} 50)`} />)}</g>;
  return <>{drop ? <g transform="translate(5 9)">{run(drop, true)}{run(drop, false)}</g> : null}{run('#0d0f17', true)}{run(fill, false)}</>;
}
export function Logo() {
  return (
    <svg class="logo" viewBox="0 0 660 272" role="img" aria-label="Scrapyard Stampede">
      <defs>
        <pattern id="hz" width="28" height="28" patternUnits="userSpaceOnUse" patternTransform="skewX(-35)"><path fill="#171513" d="M0 0h28v28H0z" /><path fill="#f5b829" d="M0 0h14v28H0z" /></pattern>
        <linearGradient id="amb" x1="0" y1="0" x2="0" y2="100" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffd25e" /><stop offset=".5" stop-color="#ffd25e" /><stop offset=".5" stop-color="#fba61f" /><stop offset="1" stop-color="#fba61f" /></linearGradient>
      </defs>
      <g fill="none" stroke="#0d0f17" stroke-width="10"><path d="M96 -400V44M455 -400V38" /></g>
      <g fill="none" stroke="#7d8894" stroke-width="5" stroke-dasharray="11 5"><path d="M96 -400V44M455 -400V38" /></g>
      <g stroke="#0d0f17" stroke-width="5" stroke-linejoin="round">
        <path fill="#7d3f22" d="M22 34l500-9 3 77-505 8z" /><path fill="#b0603a" d="M22 34l500-9 .5 12-501 9z" /><path fill="#59301d" d="M20.5 98l504-8 .5 12-505 8z" />
      </g>
      <g fill="#c9d0d5" stroke="#0d0f17" stroke-width="2.5"><circle cx="39" cy="57" r="5" /><circle cx="39" cy="87" r="5" /><circle cx="505" cy="49" r="5" /><circle cx="506" cy="78" r="5" /></g>
      <g transform="rotate(-1 280 70)"><Row text="SCRAPYARD" x={62} y={45} size={52} gap={24} crook={2} fill="#f3e8d0" ink={15} /></g>
      <g transform="translate(-190 2)"><g stroke="#0d0f17" stroke-width="4" stroke-linejoin="round"><circle cx="585" cy="-4" r="44" fill="#ffb52e" opacity=".18" stroke="none" /><circle cx="585" cy="-4" r="30" fill="#ffc650" opacity=".26" stroke="none" /><path fill="#ffc650" d="M568 16V-6c0-24 34-24 34 0v22z" /><path fill="#fff1c0" stroke="none" d="M573 11V-4c0-8 4-12 9-13v28z" /><path fill="#4a5566" d="M560 15h50v12h-50z" /></g></g>
      <g transform="translate(26 -18) skewX(-7) rotate(-2.5 320 190)">
        <path fill="#1c2231" stroke="#0d0f17" stroke-width="5" stroke-linejoin="round" d="M30 222l584-4 12 36-608 4z" /><path fill="url(#hz)" d="M37 226l572-4 8 27-588 4z" />
        <g fill="none" stroke="#0d0f17" stroke-width="15" stroke-linecap="round"><path d="M6 150h28M14 176h30M-2 200h34" /></g><g fill="none" stroke="#f3e8d0" stroke-width="6" stroke-linecap="round"><path d="M6 150h28M14 176h30M-2 200h34" /></g>
        <Row text="STAMPEDE" x={58} y={118} size={108} crook={2.4} fill="url(#amb)" ink={17} drop="#a4431c" />
      </g>
    </svg>
  );
}
