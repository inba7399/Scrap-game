/** Flat pictures: each one in a box from -50 to 50, middle at 0 0, thin dark line round it, two steps of shading. No people, no hands. */
import { plainLetters } from './letters.ts';
import { at, box, circle, fill, glow, grad, hole, inked, line, ORANGE, petal, poly, type C } from './pen.ts';
const K = '#1b2b3a', STEEL = '#c9d3da';
type Icon = (c: C) => void;
/** The sign of the rupee as lines, 40 high. */ export const RUPEE = 'M-13 -18H13M-13 -7H13M-13 -18H-5C11 -18 11 4 -6 4H-12L8 21';
export function coin(c: C, x: number, y: number, r: number, flat = 1) { at(c, x, y, 0, r / 30, () => { inked(c, circle(0, 4, 30), '#a8681c', 2.6); fill(c, circle(0, 0, 30), '#f3c24e'); line(c, circle(0, 0, 23), '#c98d28', 2.6); line(c, 'M-20 -14A25 25 0 0 1 8 -23', '#fff0b8', 3); at(c, 0, 0, 0, 0.72, () => line(c, RUPEE, '#8a5212', 6)); }, (r / 30) * flat); }
/** A question mark in one colour. */ export const mark = (color: string, dark: string): Icon => (c) => at(c, -28, -47, 0, 0.92, () => { const d = plainLetters('?').d; c.save(); c.translate(0, 3); line(c, d, K, 9); c.restore(); line(c, d, K, 8); fill(c, d, grad(c, 0, 100, [0, color], [0.55, color], [1, dark])); });
const wheel = (c: C, x: number, y: number, r: number) => { inked(c, circle(x, y, r), '#33404c', 2.5, K); fill(c, circle(x, y, r * 0.5), STEEL); };

export const ICONS: Record<string, Icon> = {
  railways(c) { // front of a train on its rails
    line(c, 'M-20 34L-34 50M20 34L34 50M-27 42H27', K, 6); inked(c, 'M-32 -30C-32 -46 -18 -49 0 -49C18 -49 32 -46 32 -30V24C32 32 27 35 21 35H-21C-27 35 -32 32 -32 24z', grad(c, -49, 35, [0, '#35608e'], [0.5, '#274a70'], [1, '#1f3a59']), 3, K);
    fill(c, 'M-32 6H32V16H-32z', '#f0b43a'); inked(c, 'M-24 -28C-24 -36 -16 -38 0 -38C16 -38 24 -36 24 -28V-6H-24z', '#bfe3f2', 2, K); fill(c, poly(-20, -8, -6, -36, 4, -37, -10, -8), 'rgba(255,255,255,.6)'); line(c, 'M0 -38V-6', K, 3);
    for (const s of [-1, 1]) inked(c, circle(s * 19, 25, 5.5), '#fff2b0', 2, K); fill(c, box(-8, 21, 16, 7, 3), K);
  },
  bus(c) { // red town bus from the side
    fill(c, circle(0, 40, 46, 5), 'rgba(20,60,50,.2)'); inked(c, 'M-47 -22C-47 -32 -42 -35 -34 -35H36C44 -35 47 -30 48 -20L50 8V26C50 30 48 31 45 31H-42C-46 31 -47 29 -47 25z', grad(c, -35, 31, [0, '#e2453a'], [0.55, '#cf2f2c'], [1, '#a92026']), 3, K); fill(c, box(-46, 5, 95, 6), '#ffe2a4');
    for (let i = 0; i < 4; i++) inked(c, box(-40 + i * 19, -26, 15, 20, 2.5), '#c5e8f4', 2, K); inked(c, 'M37 -26H41C44 -26 45 -24 45.500 -20L47 -2H37z', '#c5e8f4', 2, K); line(c, 'M-20 13V31M-34 13V31M-34 13H-20', K, 2); fill(c, circle(47, 17, 3), '#fff2b0'); wheel(c, -14 + 2, 31, 10); wheel(c, 31, 31, 10);
  },
  airways(c) { // aeroplane from above, climbing to the right
    at(c, 0, 0, 38, 1, () => {
      const wing = 'M-6 -10L-47 16V24L-6 12zM6 -10L47 16V24L6 12z', tail = 'M-4 32L-19 43V49L-4 45zM4 32L19 43V49L4 45z'; line(c, wing + tail, K, 6); fill(c, wing + tail, '#5d9fd0'); fill(c, 'M-6 2L-47 20V24L-6 12zM6 2L47 20V24L6 12zM-4 39L-19 46V49L-4 45zM4 39L19 46V49L4 45z', '#3c7cb0');
      for (const s of [-1, 1]) inked(c, box(s * 23 - 3.5, -2, 7, 14, 3.5), '#e8eef2', 2, K); inked(c, 'M0 -50C6 -44 8 -34 8 -24V30C8 42 4 50 0 50C-4 50 -8 42 -8 30V-24C-8 -34 -6 -44 0 -50z', '#f6fafb', 3, K); fill(c, 'M2 -46C6 -40 8 -34 8 -24V30C8 42 4 50 1 50z', '#cfdde6'); fill(c, 'M-5.500 -32C-4 -38 4 -38 5.500 -32L4 -28H-4z', '#2f5f86');
    });
  },
  boat(c) { // motor boat on two waves
    fill(c, 'M-18 -34H8L30 -6H-24z', K); fill(c, 'M-13 -29H-1V-10H-18zM4 -29L21 -10H4z', '#c5e8f4'); line(c, 'M-34 -36V-6', K, 3.5); fill(c, poly(-34, -38, -50, -31, -34, -24), '#e2453a');
    inked(c, 'M-46 -8H46C50 -8 51 -6 49 -2C44 12 36 24 28 28H-34C-42 24 -46 6 -46 -8z', '#f7f3e8', 3, K); fill(c, 'M-45 2H48C44 13 36 24 28 28H-34C-41 24 -44 12 -45 2z', '#d8402f'); fill(c, 'M-41 16H40C36 22 32 26 28 28H-34C-38 26 -40 22 -41 16z', '#ab2a24');
    for (const y of [28, 39]) { const d = `M-50 ${y}C-42 ${y - 9} -33 ${y - 9} -25 ${y}S-8 ${y + 9} 0 ${y}S17 ${y - 9} 25 ${y}S42 ${y + 9} 50 ${y}`; line(c, d, K, 10); line(c, d, y === 28 ? '#5fb6dc' : '#3b8fc4', 6); }
  },
  electric(c) { // lamp with a flash in it
    fill(c, circle(0, -12, 50), glow(c, 0, -12, 50, [0, 'rgba(255,214,70,.75)'], [0.6, 'rgba(255,214,70,.35)'], [1, 'rgba(255,214,70,0)'])); for (let i = 0; i < 7; i++) at(c, 0, -14, -108 + i * 36, 1, () => line(c, 'M0 -38V-46', '#e09a1c', 4.5));
    inked(c, 'M0 -46C20 -46 33 -32 33 -14C33 2 19 8 16 24H-16C-19 8 -33 2 -33 -14C-33 -32 -20 -46 0 -46z', glow(c, -8, -20, 46, [0, '#fff6c0'], [0.6, '#ffd84e'], [1, '#f0a92c']), 3, K); inked(c, poly(6, -36, -15, -8, -1, -8, -6, 16, 15, -14, 2, -14), '#e8701c', 1.5, K);
    inked(c, box(-15, 24, 30, 18, 3), '#93a3ae', 2.5, K); line(c, 'M-15 30H15M-15 36H15', K, 2); inked(c, 'M-8 42H8L4 49H-4z', K, 1);
  },
  water(c) { // tap with a drop
    inked(c, 'M-48 -20H-6V-26H10V-20C32 -20 42 -8 42 12V18H22V10C22 2 18 0 8 0H-48z', grad(c, -26, 18, [0, '#eef4f7'], [0.45, '#b7c6cf'], [1, '#7f929e']), 3, K); inked(c, box(-50, -26, 9, 32, 2), '#93a3ae', 2.5, K); fill(c, box(-3, -38, 10, 14), K); inked(c, 'M-20 -48C-14 -50 -6 -46 2 -46C10 -46 18 -50 24 -48C28 -46 28 -38 24 -36C18 -34 10 -38 2 -38C-6 -38 -14 -34 -20 -36C-24 -38 -24 -46 -20 -48z', '#2f86c4', 2.5, K); inked(c, box(19, 16, 26, 7, 2), '#93a3ae', 2.5, K);
    inked(c, 'M32 27C38 34 41 38 41 42.500C41 47 37 50 32 50C27 50 23 47 23 42.500C23 38 26 34 32 27z', '#4fb0e4', 2.5, K); fill(c, circle(29, 42, 2.4), '#fff');
  },
  community(c) { // open chest with coins
    inked(c, 'M-40 -8C-46 -40 -34 -48 -22 -48H22C34 -48 46 -40 40 -8z', grad(c, -48, -8, [0, '#5db3e6'], [1, '#2f7fb8']), 3, K); fill(c, 'M-32 -8C-36 -32 -28 -39 -20 -39H20C28 -39 36 -32 32 -8z', '#173a5a'); line(c, 'M-20 -47C-27 -40 -28 -20 -26 -8M20 -47C27 -40 28 -20 26 -8', '#f0b93f', 5);
    for (const [x, y, r] of [[-20, -8, 11], [18, -9, 12], [-2, -14, 13], [8, -4, 10], [-10, -3, 9]] as const) coin(c, x, y, r); inked(c, 'M-43 -4H43L39 40C39 44 36 46 33 46H-33C-36 46 -39 44 -39 40z', grad(c, -4, 46, [0, '#4aa3da'], [0.6, '#2f86c4'], [1, '#226a9f']), 3, K);
    fill(c, 'M-43 -4H43L42.200 5H-42.200z', '#f0b93f'); line(c, 'M-27 -3L-25 45M27 -3L25 45', '#f0b93f', 7); inked(c, box(-9, 0, 18, 20, 3), '#ffd564', 2.5, K); fill(c, circle(0, 8, 3.2) + poly(-2, 9, 2, 9, 3, 16, -3, 16), K);
  },
  income(c) { // treasury with columns
    fill(c, circle(0, 44, 50, 6), 'rgba(20,60,50,.18)'); inked(c, poly(-48, -16, 0, -47, 48, -16, 48, -9, -48, -9), grad(c, -47, -9, [0, '#e9e4d8'], [1, '#bdb7a8']), 3, K); inked(c, circle(0, -24, 9), '#f3c24e', 2, K); at(c, 0, -24, 0, 0.3, () => line(c, RUPEE, '#7a4a10', 7));
    fill(c, box(-41, -8, 82, 40), '#5c6670'); for (let i = 0; i < 5; i++) { const x = -38 + i * 16.3; inked(c, box(x, -5, 10.500, 36), grad(c, -5, 31, [0, '#f4f0e6'], [1, '#cdc7b8']), 2, K); fill(c, box(x + 7, -4, 3.500, 34), 'rgba(90,80,60,.28)'); } inked(c, box(-45, 30, 90, 7, 1), '#e2dccd', 2.5, K); inked(c, box(-50, 37, 100, 8, 1), '#c6bfae', 2.5, K);
  },
  wealth(c) { // ring with a big stone
    const ring = circle(0, 20, 33, 29) + hole(0, 20, 21.500, 18.500); line(c, ring, K, 6); fill(c, ring, grad(c, -10, 50, [0, '#ffe594'], [0.5, '#f0bb42'], [1, '#c4842a'])); line(c, 'M-27 14C-24 0 -12 -5 -4 -5', '#fff6cf', 3);
    inked(c, 'M-19 -10L-13 -2H13L19 -10z', '#e0a433', 2.5, K); inked(c, poly(-27, -31, -15, -45, 15, -45, 27, -31, 0, -4), '#8fdcf0', 3, K); fill(c, poly(-27, -31, -10, -31, 0, -4), '#5cbbe0'); fill(c, poly(10, -31, 27, -31, 0, -4), '#3f9ccb'); fill(c, poly(-15, -45, 0, -45, -10, -31, -27, -31), '#d8f6fc'); line(c, 'M-27 -31H27M-15 -45L-10 -31L0 -4L10 -31L15 -45M-10 -31L0 -45L10 -31', K, 1.6);
    for (const [x, y, s] of [[-38, -40, 9], [38, -20, 7]] as const) fill(c, poly(x, y - s, x + s * 0.25, y - s * 0.25, x + s, y, x + s * 0.25, y + s * 0.25, x, y + s, x - s * 0.25, y + s * 0.25, x - s, y, x - s * 0.25, y - s * 0.25), '#f5b52e');
  },
  club(c) { // red armchair of the club, with buttons and golden feet
    fill(c, circle(0, 44, 46, 6), 'rgba(20,60,50,.2)'); for (const x of [-32, 26]) inked(c, poly(x, 34, x + 7, 34, x + 6, 46, x + 1, 46), '#d9a441', 2, K);
    inked(c, 'M-32 6C-40 -34 -30 -48 0 -48C30 -48 40 -34 32 6z', grad(c, -48, 6, [0, '#d93b41'], [1, '#a8242f']), 3, K); line(c, 'M-26 4C-32 -30 -24 -40 0 -40C24 -40 32 -30 26 4', '#ec6a66', 2.4); for (const [x, y] of [[-14, -26], [0, -29], [14, -26], [-7, -14], [7, -14]] as const) { fill(c, circle(x, y, 2.6), '#7d1522'); line(c, `M${x - 6} ${y - 5}L${x} ${y}L${x + 6} ${y - 5}`, 'rgba(110,16,30,.45)', 1.6); }
    inked(c, box(-28, 4, 56, 16, 7), '#e4555a', 2.6, K); inked(c, 'M-28 18H28V36H-28z', '#a8242f', 2.6, K); for (const s of [-1, 1]) { inked(c, s < 0 ? 'M-46 -4C-46 -13 -26 -13 -26 -3V36H-42C-45 36 -46 34 -46 31z' : 'M46 -4C46 -13 26 -13 26 -3V36H42C45 36 46 34 46 31z', '#c62f38', 2.8, K); inked(c, circle(s * 36, -3, 7), '#e4555a', 2, K); fill(c, circle(s * 36, -3, 2.2), '#ffd564'); }
  },
  police(c) { // cap with a star, whistle on a cord
    inked(c, 'M-47 -14C-46 -34 -24 -46 0 -46C24 -46 46 -34 47 -14C47 -6 38 -2 30 0H-30C-38 -2 -47 -6 -47 -14z', grad(c, -46, 0, [0, '#3c6ba6'], [1, '#254a7c']), 3, K); line(c, 'M-40 -17C-34 -30 -18 -38 0 -38', '#7ea6d6', 2.6); inked(c, 'M-31 -3C-12 3 12 3 31 -3L32 10C12 16 -12 16 -32 10z', '#1d2f4a', 2.6, K); line(c, 'M-31 4C-12 10 12 10 31 4', '#f0b93f', 3.4);
    inked(c, 'M-33 11C-12 16 12 16 33 11C38 19 24 28 0 28C-24 28 -38 19 -33 11z', '#141d2b', 2.6, K); line(c, 'M-25 18C-14 22 0 23 10 22', '#5d7086', 2.4); inked(c, 'M0 -34L4 -25L13 -24L6.500 -17L8.500 -8L0 -13L-8.500 -8L-6.500 -17L-13 -24L-4 -25z', '#ffd564', 2, K);
    line(c, 'M-44 24C-54 44 -20 52 -2 42', K, 5); line(c, 'M-44 24C-54 44 -20 52 -2 42', '#e2453a', 2.6); const w = 'M-2 32H34V41H25C28 49 20 53 12 52C2 51 -4 42 -2 32z'; line(c, w, K, 5.500); fill(c, w, '#f0b93f'); fill(c, 'M-2 32H34V35.500H-2z', '#fff0b8'); fill(c, circle(12, 42, 4), K);
  },
  rest(c) { // glass of tea with steam
    for (const [x, s] of [[-12, 1], [2, -1], [16, 1]] as const) line(c, `M${x} -18C${x + 7 * s} -26 ${x - 7 * s} -34 ${x} -44`, '#8fa9a2', 4); inked(c, 'M-28 -10H30L23 40C22 45 19 46 15 46H-13C-17 46 -20 45 -21 40z', '#e9f6f8', 3, K); fill(c, 'M-24.500 4H26.500L21.500 39C21 42 18 43 15 43H-13C-16 43 -19 42 -19.500 39z', grad(c, 4, 43, [0, '#d8894a'], [1, '#a5572a'])); line(c, 'M-15 -5L-10 38M1 -5V38M17 -5L12 38', 'rgba(255,255,255,.55)', 3);
  },
};
/** The long arrow on GO: 100 long, its point to the left. */
export function arrow(c: C) { const d = 'M-50 0L-28 -15L-25 -6H27L32 -14H50L43 0L50 14H32L27 6H-25L-28 15z'; c.save(); c.translate(0, 1.500); line(c, d, K, 5); c.restore(); line(c, d, K, 4.500); fill(c, d, '#2f9e52'); fill(c, 'M-50 0H43L50 14H32L27 6H-25L-28 15z', '#24823f'); line(c, 'M-24 -3.500H28', '#7fd39a', 1.600); }
/** Lotus of five or seven leaves, foot at 0 0, about 100 wide. */
export function lotus(c: C, a: string, b: string, ink?: string, w = 2.5) { for (const [t, h] of [[-72, 46], [72, 46], [-46, 54], [46, 54], [-22, 60], [22, 60], [0, 64]] as const) at(c, 0, 0, t, 1, () => { const p = petal(30, h); if (ink) line(c, p, ink, w * 2); fill(c, p, t % 4 ? b : a); }); }
export const chance = mark(ORANGE, '#d9701a'), chanceBlue = mark('#3a94d4', '#2675b4');
