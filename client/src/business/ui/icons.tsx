/** Pictures of the screens. The coloured ones are photographs of the same figures that stand on the board (client/public/business/*.webp, made by tools/business-pictures.mjs);
 *  the thin ones are lines drawn here, so that they are sharp at every size. */
import type { ComponentChildren } from 'preact';

/** Name here: picture in public/business/ (view/models/icons.md). Everything else is drawn below. */
const FILES: Record<string, string> = { globe: 'globe', trade: 'handshake', sell: 'shop', mortgage: 'lock', coins: 'coin', hammer: 'hammer', jail: 'jail', bag: 'moneybag', people: 'people', phone: 'phone', gift: 'gift', question: 'question' };
/** Loads them while nobody waits for them. */ export const warm = () => { for (const f of [...Object.values(FILES), 'faces']) new Image().src = `/business/${f}.webp`; };
const NAVY = '#1d3a63', INK = '#33507a';

const LINE: Record<string, string> = {
  cross: 'M8 8l16 16M24 8L8 24', check: 'M6 17l7 7L26 9', back: 'M27 16H6M14 7l-9 9 9 9', plus: 'M16 6v20M6 16h20',
  share: 'M16 20V5M10 10l6-6 6 6M7 16v11h18V16', copy: 'M11 11h15v16H11zM21 7V5H6v16h2', full: 'M4 12V4h8M20 4h8v8M28 20v8h-8M12 28H4v-8', clock: 'M16 4.5a11.5 11.5 0 1 0 .01 0zM16 9v7l5 3', eye: 'M3 16c6-10 20-10 26 0-6 10-20 10-26 0zM16 12a4 4 0 1 0 .01 0z', offline: 'M4 12c7-7 17-7 24 0M9.5 18c4-4 9-4 13 0M16 24.5h.01M6 27L26 4', send: 'M4 15L28 5l-7 23-6-10zM15 18L28 5',
};
/** Small drawings, 32 x 32. */
const ART: Record<string, ComponentChildren> = {
  dice: <><g transform="rotate(-10 10 19)"><rect x="1" y="10" width="18" height="18.5" rx="4" fill="#b9c5da" /><rect x="1" y="9" width="18" height="17.5" rx="4" fill="#fff" /><path d="M6 13.5h.01M14 21.5h.01M14 13.5h.01M6 21.5h.01" stroke="#1b2c5c" stroke-width="3.8" stroke-linecap="round" /></g><g transform="rotate(12 22 12)"><rect x="14" y="4" width="17" height="17.5" rx="4" fill="#9fadc6" /><rect x="14" y="3" width="17" height="16.5" rx="4" fill="#fff" /><path d="M19 7.5h.01M22.5 11.2h.01M26 15h.01" stroke="#e5263a" stroke-width="3.8" stroke-linecap="round" /></g></>,
  house: <><path d="M16 3L30 15.5V19h-4v10H6V19H2v-3.5z" fill="#1fb32f" stroke="#0a6416" stroke-width="2" stroke-linejoin="round" /><path d="M16 5.6L27.6 16H4.4z" fill="#63e06c" /><path d="M13 20h6v8h-6z" fill="#0a5213" /></>,
  hotel: <><path d="M9 3h14v6h4v20H5V9h4z" fill="#ee2b2b" stroke="#8d0c0c" stroke-width="2" stroke-linejoin="round" /><path d="M10 4h12v4H10z" fill="#ff8a7a" /><path d="M8.5 12h4v4h-4zM14 12h4v4h-4zM19.5 12h4v4h-4zM8.5 18.5h4v4h-4zM19.5 18.5h4v4h-4z" fill="#ffe9a0" /><path d="M13.5 20h5v9h-5z" fill="#7a0d0d" /></>,
  cash: <><path d="M3 8.5l24-3.6 2.4 15.4L5.4 24z" fill="#1b8a33" stroke="#0c5a1d" stroke-width="1.4" stroke-linejoin="round" /><path d="M1.5 11.5H30V27H1.5z" fill="#2db548" stroke="#0c5a1d" stroke-width="1.4" stroke-linejoin="round" /><path d="M4 14h23.5v10.5H4z" fill="#9bec9f" /><circle cx="9" cy="19.2" r="3.2" fill="#2db548" /><path d="M14.5 11.5h6V27h-6z" fill="#ffc53a" stroke="#c98206" stroke-width="1" /></>,
  notes: <><path d="M6 6h20v23H6z" fill="#fff" /><path d="M6 6h20v5H6z" fill="#cfe0f5" /><path d="M10 3v6M16 3v6M22 3v6" stroke="#fff" stroke-width="2.6" stroke-linecap="round" /><path d="M10 15.5h12M10 20h9M10 24.5h6" stroke="#17406f" stroke-width="2.2" stroke-linecap="round" /><path d="M18 27l1-4.5 9-9 3.3 3.3-9 9z" fill="#ffc53a" stroke="#17406f" stroke-width="1.4" stroke-linejoin="round" /></>,
  talk: <><path d="M4 6h24v17H15l-7 6v-6H4z" fill="#fff" stroke="#fff" stroke-width="2.5" stroke-linejoin="round" /><path d="M10.5 14.5h.01M16 14.5h.01M21.5 14.5h.01" stroke="#17406f" stroke-width="3.8" stroke-linecap="round" /></>,
  cog: <><path d="M16 3v26M3 16h26M6.8 6.8l18.4 18.4M25.2 6.8L6.8 25.2" stroke="#fff" stroke-width="5.6" stroke-linecap="round" /><circle cx="16" cy="16" r="6.8" fill="none" stroke="#fff" stroke-width="5.4" /></>,
  pages: <><path d="M16 8C12 4.5 7 4.5 3 5.5v20c4-1 9-1 13 2.5 4-3.5 9-3.5 13-2.5v-20C25 4.5 20 4.5 16 8z" fill="#fff" /><path d="M16 8.5V27" stroke="#1d5fd0" stroke-width="2" /><path d="M7 11.5c2-.3 4 0 5.5.8M7 16.5c2-.3 4 0 5.5.8M25 11.5c-2-.3-4 0-5.5.8M25 16.5c-2-.3-4 0-5.5.8" fill="none" stroke="#1d5fd0" stroke-width="2" stroke-linecap="round" /></>,
  pen: <path d="M5 27l1.5-7L21 5.5l5.5 5.5L12 25.5zM18 8.5l5.5 5.5" fill="#fff" stroke="#17406f" stroke-width="2.2" stroke-linejoin="round" />,
  bars: <><path d="M3 3h26v26H3z" fill="#fff" /><path d="M8.5 3v26M16 3v26M23.5 3v26M3 9h26M3 23h26" stroke="#1b2536" stroke-width="3" /></>,
  fortune: <path d="M10 11c0-9 13-8.5 13-.5 0 5.5-6.5 5.5-6.5 11M16.5 27.5h.01" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" />,
  crown: <><path d="M3 10l7 6 6-11 6 11 7-6-3 17H6z" fill="#f7c33c" /><path d="M6 24h20l-.5 3.5h-19z" fill="#d6921b" /><circle cx="16" cy="20" r="2" fill="#d8503f" /></>,
  bot: <><path d="M16 3v5" stroke={INK} stroke-width="2.4" /><circle cx="16" cy="3.5" r="2.2" fill="#e5483d" /><rect x="5" y="8" width="22" height="18" rx="5" fill="#8fb2d3" /><path d="M11.5 16h.01M20.5 16h.01" stroke={NAVY} stroke-width="5" stroke-linecap="round" /><path d="M12 22h8" stroke={NAVY} stroke-width="2" stroke-linecap="round" /></>,
  deed: <><path d="M5 3h22v26H5z" fill="#fff" /><path d="M5 3h22v8H5z" fill="#2f7fd0" /><path d="M9 15h14M9 19h14M9 23h9" stroke="#9fb4c9" stroke-width="2" stroke-linecap="round" /><path d="M5 3h22v26H5z" fill="none" stroke="#8fa9c4" stroke-width="1.5" /></>,
  salary: <><rect x="2" y="8" width="28" height="17" rx="3" fill="#43a45a" /><rect x="4.5" y="10.5" width="23" height="12" rx="2" fill="#8fd6a0" /><circle cx="16" cy="16.5" r="4.5" fill="#43a45a" /></>,
  bill: <><path d="M6 3h20v26l-3.3-2.5-3.3 2.5-3.4-2.5-3.4 2.5-3.3-2.5L6 29z" fill="#fff" stroke="#7fa6cc" stroke-width="1.5" /><path d="M10 9h12M10 14h12M10 19h7" stroke="#7fa6cc" stroke-width="2" stroke-linecap="round" /></>,
  club: <><path d="M4 14h24v14H4z" fill="#e7c48a" /><path d="M2 14L16 4l14 10z" fill="#b9772b" /><path d="M7 16h3v12H7zM14.5 16h3v12h-3zM22 16h3v12h-3z" fill="#fff" /></>,
  rest: <><path d="M6 15h20v13H6z" fill="#e9b887" /><path d="M1 17L16 4l15 13-2.5 2.5L16 9 3.5 19.5z" fill="#a8452f" /><path d="M12 19h8v9h-8z" fill="#7a4526" /></>,
};
export type IconName = string;
/** name: a file, a small drawing or a line. Always for the eye only; the words beside it or the label say the same. */
export function Icon({ n, cls }: { n: IconName; cls?: string }) {
  const c = `ic${cls ? ` ${cls}` : ''}`, f = FILES[n]; if (f) return <img class={c} src={`/business/${f}.webp`} alt="" draggable={false} />;
  const d = LINE[n]; return <svg class={`${c}${d ? ' ln' : ''}`} viewBox="0 0 32 32" aria-hidden="true">{d ? <path d={d} /> : ART[n]}</svg>;
}

/** The figure of a player, head and shoulders, in the clothes of this seat. All of them are on one sheet: six figures across, four seats down. */
export const Token = ({ t, seat = 1 }: { t: number; seat?: number }) => <span class="tok" aria-hidden="true" style={{ backgroundPosition: `${(t % 6) * 20}% ${((((seat - 1) % 4) + 4) % 4) * 100 / 3}%` }} />;
/** Houses on a city, 4 = hotel. */
export const Built = ({ n }: { n: number }) => <span class="built" aria-hidden="true">{n === 4 ? <Icon n="hotel" /> : Array.from({ length: n }, (_, i) => <Icon key={i} n="house" />)}</span>;
const PIPS = [[4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
/** A white die, as the main button carries two of them. */
export const Die = ({ n }: { n: number }) => <svg class="die" viewBox="0 0 30 30" aria-hidden="true"><rect x="1" y="2" width="28" height="27.5" rx="6.5" fill="#b9c5da" /><rect x="1" y=".5" width="28" height="26.5" rx="6.5" fill="#fff" />{PIPS[n - 1]?.map((p) => <circle key={p} cx={7.3 + (p % 3) * 7.7} cy={6 + Math.floor(p / 3) * 7.7} r="2.7" fill={n === 1 ? '#e5263a' : '#1b2c5c'} />)}</svg>;
/** White clouds of the title and of the winner. */
export const Cloud = ({ cls }: { cls: string }) => <svg class={`cloud ${cls}`} viewBox="0 0 120 56" aria-hidden="true"><path d="M20 54C2 54-2 34 15 31 14 16 34 11 41 21 47 2 78 1 81 20 94 10 110 20 105 32 124 33 121 54 102 54Z" fill="#c9defa" /><path d="M20 47C2 47-2 30 15 28 14 14 34 9 41 18 47 0 78-1 81 17 94 8 110 17 105 28 124 29 121 47 102 47Z" fill="#fff" /></svg>;
/** Behind a winner: three horns on each side, mirrored. */
export const Horns = () => <svg class="horns" viewBox="0 0 320 130" aria-hidden="true"><defs><linearGradient id="bz-horn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3a0" /><stop offset=".45" stop-color="#ffc81f" /><stop offset="1" stop-color="#e88a06" /></linearGradient><g id="bz-horns">{([[50, 1], [20, 0.82], [-8, 0.7]] as const).map(([r, k]) => <g key={r} transform={`translate(62 ${74 + (50 - r) * 0.6}) rotate(${r}) scale(-${k} ${k})`}><path d="M0-4H34C46-5 54-12 62-24V24C54 12 46 5 34 4H0Z" fill="url(#bz-horn)" stroke="#b85f02" stroke-width="2.5" stroke-linejoin="round" /><ellipse cx="62" cy="0" rx="9" ry="24" fill="#b85f02" /><ellipse cx="63" cy="0" rx="6" ry="19" fill="#7c3a02" /></g>)}</g></defs><use href="#bz-horns" /><use href="#bz-horns" transform="matrix(-1 0 0 1 320 0)" /></svg>;
