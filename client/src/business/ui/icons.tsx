/** Small drawings: icons, the six tokens until the pictures of the models are there, buildings, dice. No hands and no faces. */
import type { ComponentChildren } from 'preact';
import { TOKENS } from '../../../../shared/business/types.ts';
import { pictures } from '../store.ts';

const L = (d: string) => <path class="li" d={d} />;
const ICONS = {
  gear: <><path d="M13.500 2h5l.8 4 3 1.200 3.500-2.200 3.500 3.500-2.200 3.500 1.200 3 4 .800v4.800l-4 .8-1.200 3 2.200 3.500-3.500 3.500-3.500-2.200-3 1.200-.8 3.800h-5l-.8-3.800-3-1.200-3.500 2.200L2.700 28l2.200-3.500-1.200-3-3.700-.8v-4.800l3.700-.8 1.200-3L2.700 8.500 6.200 5l3.500 2.200 3-1.200z" /><circle class="ho" cx="16" cy="18" r="4.800" /></>,
  help: L('M10 11c0-9 13-8 12 0-.5 4-6 4-6 9M16 26.500v.1'),
  copy: <><path d="M11 3h16v20H11z" opacity=".5" /><path d="M5 9h16v20H5z" /><path class="cu" d="M9 15h8M9 19h8M9 23h5" /></>,
  share: L('M16 20V4M9 10l7-7 7 7M6 17v11h20V17'), back: L('M27 16H6M14 7l-9 9 9 9'), check: L('M5 17l8 8L27 7'), cross: L('M7 7l18 18M25 7L7 25'),
  full: L('M4 12V4h8M20 4h8v8M28 20v8h-8M12 28H4v-8'), menu: L('M5 8h22M5 16h22M5 24h22'), left: L('M20 6L10 16l10 10'), right: L('M12 6l10 10-10 10'), plus: L('M16 5v22M5 16h22'), minus: L('M5 16h22'), up: L('M16 27V6M7 14l9-9 9 9'), down: L('M16 5v21M7 18l9 9 9-9'),
  dice: <><rect x="3" y="3" width="26" height="26" rx="6" /><path class="cu dot" d="M10 10v.1M22 22v.1M22 10v.1M10 22v.1M16 16v.1" /></>,
  deeds: <><path d="M4 8l12-3 5 20-12 3z" opacity=".5" /><path d="M13 5h15v23H13z" /><path class="cu" d="M16.500 16h8M16.500 20h8M16.500 24h5M13 10h15" /></>,
  trade: L('M4 11h20M18 4l7 7-7 7M28 22H8M14 15l-7 7 7 7'),
  log: <><path d="M6 3h20v26H6z" /><path class="cu" d="M10 10h12M10 15h12M10 20h7" /></>,
  board: <><path d="M16 3l14 13-14 13L2 16z" /><path class="cu" d="M16 9l7.500 7-7.500 7-7.500-7z" /></>,
  crown: <path d="M3 9l7 6 6-11 6 11 7-6-3 17H6z" />,
  bot: <><path d="M15 3h2v6h-2z" /><circle cx="16" cy="4" r="2.500" /><rect x="6" y="9" width="20" height="17" rx="4" /><path d="M2 14h3v7H2zM27 14h3v7h-3z" /><path class="cu" d="M12 15v2M20 15v2M11 22h10" /></>,
  plug: <><path d="M10 11h12v6c0 5-3 6-4 7v6h-4v-6c-1-1-4-2-4-7zM12 4h2.500v6H12zM17.500 4H20v6h-2.500z" /><path class="cu" d="M4 28L28 4" /></>,
  sound: <><path d="M4 11h6l8-7v24l-8-7H4z" />{L('M22 11c2 3 2 7 0 10M26 7c4 6 4 12 0 18')}</>,
  screen: <><rect x="3" y="4" width="26" height="19" rx="2" /><path d="M10 26h12v3H10z" /><path class="cu" d="M8 18l5-6 4 4 3-4 4 6" /></>,
  clock: <><circle cx="16" cy="18" r="12" /><path d="M12 2h8v4h-8z" /><path class="cu" d="M16 11v7l4 3" /></>,
  games: <><rect x="3" y="4" width="12" height="11" rx="2" /><rect x="18" y="4" width="11" height="11" rx="2" /><rect x="3" y="18" width="12" height="11" rx="2" /><rect x="18" y="18" width="11" height="11" rx="2" /></>,
  door: <><path d="M6 3h14v26H6z" /><circle class="ho" cx="16" cy="17" r="1.800" />{L('M23 10l5 6-5 6M28 16h-6')}</>,
  net: <><circle cx="16" cy="16" r="13" /><path class="cu" d="M3 16h26M16 3c-8 8-8 18 0 26M16 3c8 8 8 18 0 26" /></>,
  phone: <><rect x="8" y="2" width="16" height="28" rx="3" /><path class="cu" d="M12 6h8M15 26h2" /></>,
  people: <><circle cx="11" cy="9" r="5" /><path d="M2 28c0-14 18-14 18 0z" /><circle cx="23" cy="11" r="4" opacity=".6" /><path d="M22 17c6 0 8 5 8 11h-7c0-5-1-8-3-10z" opacity=".6" /></>,
  bars: <><rect x="3" y="3" width="26" height="4" rx="1" /><rect x="3" y="25" width="26" height="4" rx="1" /><path d="M6 6h3.500v20H6zM14.200 6h3.500v20h-3.500zM22.500 6H26v20h-3.500z" /></>,
  hammer: <><path d="M15 3l12 9-4.500 6-12-9z" /><path d="M14.500 14l3 2.200L7 29l-4-3z" /><path d="M17 26h13v3.500H17z" /></>,
  house: <path d="M2 15L16 4l14 11-2.500 3L26 16.800V28H6V16.800L4.500 18z" />,
  bank: <path d="M16 3l14 8v3H2v-3zM5 16h4v9H5zM14 16h4v9h-4zM23 16h4v9h-4zM2 26h28v3H2z" />,
  coins: <><ellipse cx="12" cy="24" rx="9.500" ry="4.500" /><ellipse cx="12" cy="18" rx="9.500" ry="4.500" /><ellipse class="edge" cx="12" cy="12" rx="9.500" ry="4.500" /><circle class="edge" cx="22" cy="20" r="7.500" /><path class="cu" d="M19 17.500h6M19 20h6M21 17.500c4 0 3 4.600-.5 4.600l3 2.900" /></>,
  skip: <path d="M4 5l11 11L4 27zM15 5l11 11-11 11zM26 5h3v22h-3z" />,
  star: <path d="M16 2l4 9.500 10 .8-7.700 6.600 2.500 10L16 23.500 7.200 28.900l2.500-10L2 12.300l10-.8z" />,
  eye: <><path d="M2 16C7 9 11 6 16 6s9 3 14 10c-5 7-9 10-14 10S7 23 2 16z" /><circle class="ho" cx="16" cy="16" r="4.800" /></>,
  pad: <><path d="M9 8h14c5 0 7 9 7 14 0 5-4 5-6 1l-2-3H10l-2 3c-2 4-6 4-6-1C2 17 4 8 9 8z" /><path class="cu" d="M10 11v5M7.500 13.500h5M20 15v.1M23.500 12v.1" /></>,
};
export type IconName = keyof typeof ICONS;
export const Icon = ({ n, cls = '' }: { n: IconName; cls?: string }) => <svg class={`ico ${cls}`} viewBox="0 0 32 32" aria-hidden="true">{ICONS[n]}</svg>;

/* ---------- tokens, drawn like toys with an ink line ---------- */
const TOKEN: ComponentChildren[] = [
  <><path d="M4 31c0-5 3-6 9-7l5-8c1-1 2-2 4-2h9c2 0 3 1 4 2l5 8c3 1 5 3 5 7v5H4z" fill="#e9b93a" /><path d="M17 23l4-6h4v6zM28 23v-6h4l4 6z" fill="#cfe6f2" /><path d="M20 10h9v4h-9z" fill="#fbf1d8" /><path d="M4 30h41v3H4z" fill="#2c1a12" stroke="none" /><circle cx="13" cy="36" r="5" fill="#4a3a30" /><circle cx="36" cy="36" r="5" fill="#4a3a30" /><path d="M13 36v.1M36 36v.1" stroke="#e8d8b8" stroke-width="3.500" /></>,
  <><path d="M7 20c1-8 5-11 14-11h10c6 0 7 4 8 11z" fill="#f0c63c" /><path d="M7 20h32l4 6v9H5z" fill="#2f8f4e" /><path d="M12 19h10v9H12zM27 19h8l3 9H27z" fill="#fbf1d8" /><circle cx="13" cy="37" r="4.500" fill="#4a3a30" /><circle cx="37" cy="37" r="4.500" fill="#4a3a30" /><path d="M13 37v.1M37 37v.1" stroke="#e8d8b8" stroke-width="3" /></>,
  <><path d="M9 24c0-9 6-13 14-13h6c8 0 13 5 13 12v15h-6v-8H20v8h-6v-9c-3 0-5 2-5 5 0 4-5 4-5 0z" fill="#9a9288" /><path d="M23 11h12v11c-4 3-8 3-12 0z" fill="#c4343a" /><path d="M23 19c4 3 8 3 12 0" fill="none" stroke="#e8b83c" /><path d="M15 15c5-1 8 3 6 9-5 1-8-2-8-5z" fill="#b5ada2" /><path d="M11 21v.1" stroke-width="3" /><path d="M9 26l-3-2" stroke="#fbf1d8" stroke-width="3" /></>,
  <><path d="M30 4l5 3-7 11-5-3z" fill="#c4343a" /><path d="M23 14l7 4-11 22c-2 4-11-1-9-5z" fill="#e2b56c" /><path d="M22 20L14 36" fill="none" stroke="#b07f3a" /><circle cx="35" cy="34" r="6" fill="#c4343a" /><path d="M31 30c3 2 5 5 5 9" fill="none" stroke="#fbf1d8" stroke-width="1.600" /></>,
  <><circle cx="24" cy="30" r="13" fill="#e8b83c" /><circle cx="24" cy="30" r="8" fill="#fbf1d8" /><path d="M16 12l4-6h8l4 6-8 9z" fill="#c4343a" /><path d="M16 12h16M20 6l4 6 4-6M24 12v9" fill="none" stroke-width="1.500" /></>,
  <><path d="M12 22c-6-8 24-15 22-1" fill="none" stroke-width="3" /><path d="M10 24h27l3 6c1 6-3 11-8 11H16c-5 0-8-5-7-10z" fill="#d79a3a" /><path d="M38 28l8-6-2 10-5 4z" fill="#d79a3a" /><path d="M15 20h17l3 5H12z" fill="#b87a28" /><circle cx="23.500" cy="18" r="2.500" fill="#c4343a" /><path d="M14 31c3 2 16 2 20 0" fill="none" stroke="#fbe3a8" /></>,
];
/** Picture of the model when it is there, our drawing until then. */
export function Token({ t, cls = '' }: { t: number; cls?: string }) {
  const src = pictures.value[`token:${TOKENS[t]?.id}`];
  return src ? <img class={`tok ${cls}`} src={src} alt={TOKENS[t]?.name ?? ''} draggable={false} /> : <svg class={`tok ${cls}`} viewBox="0 0 48 48" role="img" aria-label={TOKENS[t]?.name}><g stroke="#2c1a12" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">{TOKEN[t] ?? TOKEN[0]}</g></svg>;
}
/** One, two (red), three (green and red) houses, 4: hotel. As on the board. */
const HOUSE = (x: number, body: string, roof: string, w = 18) => <g key={x} transform={`translate(${x} 0)`} stroke="#2c1a12" stroke-width="1.600" stroke-linejoin="round"><path d={`M2 13h${w - 4}v12H2z`} fill={body} /><path d={`M0 13L${w / 2} 4l${w / 2} 9z`} fill={roof} /><path d={`M${w / 2 - 2} 25v-6h4v6`} fill="#fbf1d8" /></g>;
export function Built({ n }: { n: number }) {
  if (n <= 0) return null; const text = n === 4 ? 'Hotel' : `${n} ${n === 1 ? 'house' : 'houses'}`;
  return <svg class="built" viewBox={`-1 2 ${n === 3 ? 40 : n === 4 ? 28 : 20} 25`} role="img" aria-label={text}>{n === 4 ? <g stroke="#2c1a12" stroke-width="1.600" stroke-linejoin="round"><path d="M2 11h22v14H2z" fill="#2f7fc4" /><path d="M0 11l4-7h18l4 7z" fill="#1f5a94" /><path d="M11 25v-5h4v5M5 14h3v3H5zM11.500 14h3v3h-3zM18 14h3v3h-3z" fill="#fbf1d8" stroke-width="1" /></g> : <>{n !== 2 ? HOUSE(0, '#2f9a55', '#1f7a40') : null}{n >= 2 ? HOUSE(n === 3 ? 20 : 0, '#cf3b36', '#a32626') : null}</>}</svg>;
}
const PIPS: Record<number, [number, number][]> = { 1: [[2, 2]], 2: [[1, 1], [3, 3]], 3: [[1, 1], [2, 2], [3, 3]], 4: [[1, 1], [1, 3], [3, 1], [3, 3]], 5: [[1, 1], [1, 3], [2, 2], [3, 1], [3, 3]], 6: [[1, 1], [1, 2], [1, 3], [3, 1], [3, 2], [3, 3]] };
export const Die = ({ n }: { n: number }) => <svg class="die" viewBox="0 0 40 40" role="img" aria-label={String(n)}><rect x="2" y="2" width="36" height="36" rx="8" fill="#c9302c" stroke="#2c1a12" stroke-width="2.200" /><path d="M6 12c0-4 2-6 6-6h16" stroke="#ef8a7c" stroke-width="2" fill="none" stroke-linecap="round" />{PIPS[n]?.map(([y, x], i) => <circle key={i} cx={x * 10} cy={y * 10} r="3.600" fill="#fff8ea" />)}</svg>;
