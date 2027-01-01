/** Our own alphabet: heavy slanted racing letters, as if bent from flat bar. Every letter is one line along its middle on a grid 100 high,
 *  drawn 24 thick, so an outline is the same line drawn thicker. */
import type { ComponentChildren } from 'preact';

/** Width and line. The line stays 12 away from the edges of the letter. */
const RAW: Record<string, [number, string]> = {
  A: [74, 'M12 100V32L30 12H44L62 32V100M12 64H62'], B: [72, 'M12 0V100M12 12H46L58 23V38L46 49H12M44 49L60 62V76L48 88H12'], C: [72, 'M60 36V26L48 12H26L12 26V74L26 88H48L60 74V64'],
  D: [74, 'M12 0V100M12 12H44L62 30V70L44 88H12'], E: [64, 'M62 12H12V88H62M12 50H54'], F: [62, 'M62 12H12V100M12 52H52'], G: [74, 'M62 34V26L48 12H26L12 26V74L26 88H48L62 74V54H38'],
  H: [74, 'M12 0V100M62 0V100M12 50H62'], I: [24, 'M12 0V100'], J: [64, 'M52 0V74L38 88H24L10 74V64'], K: [72, 'M12 0V100M12 50H30M60 0V20L30 50L60 80V100'], L: [60, 'M12 0V88H60'],
  M: [98, 'M12 100V28L28 12H70L86 28V100M49 12V76'], N: [76, 'M12 0V100M64 0V100M13 15L63 85'], O: [74, 'M26 12H48L62 26V74L48 88H26L12 74V26Z'], P: [72, 'M12 100V12H46L60 26V44L46 58H12'],
  Q: [76, 'M26 12H48L62 26V74L48 88H26L12 74V26ZM42 62L70 98'], R: [74, 'M12 100V12H46L60 26V41L46 54H12M40 54L62 78V100'], S: [72, 'M60 34V26L48 12H24L12 24V38L24 50H48L60 62V76L48 88H24L12 74V66'],
  T: [70, 'M0 12H70M35 12V100'], U: [74, 'M12 0V74L26 88H48L62 74V0'], V: [74, 'M12 0V46L37 81L62 46V0'], W: [98, 'M12 0V72L28 88H70L86 72V0M49 88V24'], X: [74, 'M12 0V20L62 80V100M62 0V20L12 80V100'],
  Y: [74, 'M12 0V32L30 54H44L62 32V0M37 54V100'], Z: [68, 'M4 12H56V26L12 74V88H64'],
  '0': [72, 'M25 12H47L60 25V75L47 88H25L12 75V25Z'], '1': [44, 'M30 100V12H6'], '2': [72, 'M12 36V25L25 12H47L60 25V42L13 77V88H66'], '3': [70, 'M8 12H46L58 24V38L46 49H24M44 49L58 62V76L46 88H8'],
  '4': [74, 'M26 0V22L12 44V66H72M52 34V100'], '5': [70, 'M62 12H13V47H46L58 59V76L46 88H8'], '6': [72, 'M58 12H27L12 27V75L25 88H47L60 75V61L47 49H12'], '7': [66, 'M4 12H54V28L30 66V100'],
  '8': [72, 'M26 50L13 38V24L25 12H47L59 24V38L46 50L60 62V76L48 88H24L12 76V62L26 50H46'], '9': [72, 'M14 88H45L60 73V25L47 12H25L12 25V39L25 51H60'],
  '!': [26, 'M13 0V62M13 76V100'], '?': [66, 'M12 36V25L25 12H43L55 24V40L32 56V66M32 77V100'], '.': [24, 'M12 76V100'], ',': [24, 'M12 76V112'], ':': [24, 'M12 24V48M12 76V100'], '-': [46, 'M4 52H42'], '+': [60, 'M4 52H56M30 26V78'], "'": [24, 'M12 0V34'],
  '/': [56, 'M46 -4L10 104'], '&': [78, 'M76 100L24 36V22L34 12H44L54 22V34L12 62V76L24 88H46L66 68V54'],
};
const pick = (c: string) => RAW[c];
/** Can this text be written with our alphabet? Names of players may hold anything. */
export const canCut = (t: string) => t.length > 0 && [...t.toUpperCase()].every((c) => c === ' ' || pick(c));

export interface Letter { d: string; x: number; w: number }
export function letters(text: string, gap = 9): { list: Letter[]; width: number } {
  let x = 0; const list: Letter[] = [];
  for (const c of text.toUpperCase()) { if (c === ' ') { x += 34; continue; } const g = pick(c); if (!g) continue; list.push({ d: g[1], x, w: g[0] }); x += g[0] + gap; }
  return { list, width: Math.max(1, x - gap) };
}
/** How far the top of a letter leans to the right, for a height of 100. */ export const LEAN = 20;
/** Font size = height of the letters. rim: thick, with a dark edge, as the big numbers in the race. fill: see .cut in the stylesheet. */
export function Cut({ text, rim, cls = '', children }: { text: string; rim?: boolean; cls?: string; children?: ComponentChildren }) {
  const { list, width } = letters(text), b = rim ? 13 : 0, run = list.map((q, i) => <path key={i} d={q.d} transform={`translate(${q.x} 0)`} />);
  return (
    <svg class={`cut ${rim ? 'rimmed' : ''} ${cls}`} viewBox={`${-b} ${-b} ${width + LEAN + b * 2} ${100 + b * 2 + (rim ? 6 : 0)}`} style={{ width: `${((width + LEAN + b * 2) / 100).toFixed(3)}em` }} role="img" aria-label={text}>
      {children}<g transform={`matrix(1 0 ${-LEAN / 100} 1 ${LEAN} 0)`}>{rim ? <><g class="low" transform="translate(0 6)">{run}</g><g class="rim">{run}</g></> : null}<g class="top">{run}</g></g>
    </svg>
  );
}
/** Our letters when the alphabet has them, otherwise plain text. */
export const Big = ({ text, cls = '', rim }: { text: string; cls?: string; rim?: boolean }) => (canCut(text) ? <Cut text={text} cls={cls} rim={rim} /> : <span class={`bigtext ${cls}`}>{text}</span>);
