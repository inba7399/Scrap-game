/** What lies where for a state of the game: deeds, notes, houses. Only numbers, nothing is drawn here. */
import { DEEDS, SQUARES } from '../../../../shared/business/board.ts';
import type { GameState } from '../../../../shared/business/types.ts';
import { BANK, CARD, corner, DECKS, isCorner, isNear, JAIL, lane, MAT, matSpot, SHOWN, spot, TRAY, type Spot } from './place.ts';
import { NOTES } from './sheet.ts';

/** Top of the table and of the mats. */ export const LOW = -0.22, ON_MAT = LOW + 0.045, ON_TRAY = LOW + 0.012;
/** size: width; tilt: leant back towards the eye. */
export interface Pose { x: number; y: number; z: number; yaw: number; size: number; tilt: number }
/** A point of a mat (or the tray): u along it, v towards its lower edge. */
export const onMat = (m: Spot, u: number, v: number) => ({ x: m.x + u * Math.cos(m.yaw) + v * Math.sin(m.yaw), z: m.z - u * Math.sin(m.yaw) + v * Math.cos(m.yaw) });
/** A little disorder, always the same for the same thing. */
export const fuzz = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };

export const alive = (s: GameState, id: number) => s.players.some((p) => p.id === id && !p.out);
/** Deeds the bank shows beside the board: at first four as in the picture, later the next ones that are still free. */
const FIRST = [9, 34, 26, 13];
export function shown(s: GameState): number[] { const free = DEEDS.filter((d) => d && s.deeds[d.i]?.owner === 0 && s.auction?.deed !== d.i).map((d) => d!.i); return [...FIRST.filter((i) => free.includes(i)), ...free.filter((i) => !FIRST.includes(i))].slice(0, 4); }
export const STAGE: Pose = { x: 0.25, y: 0.75, z: 0.25, yaw: Math.PI / 4, size: 2.3, tilt: 0.42 };
/** Where every deed lies. Those in the deck in the middle all get the place on top of it. */
export function deedPoses(s: GameState): Map<number, Pose> {
  const out = new Map<number, Pose>(), show = shown(s); let deck = 0; for (const d of DEEDS) if (d && s.deeds[d.i]?.owner === 0 && !show.includes(d.i)) deck++;
  for (const d of DEEDS) if (d && (s.deeds[d.i]?.owner ?? 0) === 0) out.set(d.i, { x: DECKS.deeds.x, y: deckHigh(deck), z: DECKS.deeds.z, yaw: DECKS.deeds.yaw + Math.PI / 2, size: CARD.d, tilt: 0 });
  // Along the edge of the board, each one a step further out, as if put down by hand.
  show.forEach((i, k) => out.set(i, { x: SHOWN.x + (k - 1.5) * 1.78, y: LOW + 0.004, z: SHOWN.z + fuzz(k + 3) * 0.08, yaw: fuzz(k) * 0.05, size: 1.46, tilt: 0 })); if (s.auction) out.set(s.auction.deed, STAGE);
  for (const p of s.players) {
    const own = DEEDS.filter((d) => d && s.deeds[d.i]?.owner === p.id).map((d) => d!).sort((a, b) => (a.group < 0 ? 9 : a.group) - (b.group < 0 ? 9 : b.group) || a.i - b.i), m = matSpot(p.id), n = own.length, w = 0.8, step = n > 1 ? Math.min(0.3, (1.72 - w) / (n - 1)) : 0;
    own.forEach((d, k) => { const q = onMat(m, -2.12 + w / 2 + (n > 1 ? k * step : 0.35), -0.2 + fuzz(d.i) * 0.03); out.set(d.i, { ...q, y: ON_MAT + 0.004 + k * 0.012, yaw: m.yaw + (n > 1 ? (0.5 - k / (n - 1)) * 0.16 : 0.05), size: w, tilt: 0 }); });
  }
  return out;
}
export const deckHigh = (n: number) => (n ? 0.05 + n * 0.012 : 0);

/** Notes of 2000, 500, 200, 100, 50 for a sum: always some small change, the rest in large ones. */
export function change(cash: number): number[] { let c = Math.max(0, Math.round(cash / 50) * 50); const out = [0, 0, 0, 0, 0], keep = [0, 6, 5, 5, 0]; for (let k = 1; k < 5; k++) { const n = Math.min(keep[k]!, Math.floor((c * [0, 0.5, 0.35, 0.3, 0][k]!) / NOTES[k]!)); out[k] = n; c -= n * NOTES[k]!; } for (let k = 0; k < 5; k++) { const n = Math.floor(c / NOTES[k]!); out[k]! += n; c -= n * NOTES[k]!; } return out; }
/** The few notes that fly for a sum: the largest first. */
export function notesFor(amount: number, most: number): number[] { let c = amount; const out: number[] = []; for (let k = 0; k < 5 && out.length < most; k++) while (c >= NOTES[k]! && out.length < most) { out.push(k); c -= NOTES[k]!; } if (out.length < 2) out.push(out[0] ?? 4); return out; }
/** Width of a note lying on a mat and on the tray. */ export const NOTE = { mat: 1.02, tray: 1.86 };
/** Place of the stack of note k: of a player, or of the bank (0; it has no stack of 50, those lie with the 100). */
export function stack(id: number, k: number): Pose {
  if (!id) { const q = onMat(BANK, (1.5 - Math.min(3, k)) * -1.16, -0.2); return { ...q, y: ON_TRAY, yaw: Math.PI / 2 - BANK.yaw, size: NOTE.tray, tilt: 0 }; }
  const m = matSpot(id), q = onMat(m, 0.03 + k * 0.48, -0.2 + fuzz(id * 5 + k) * 0.03); return { ...q, y: ON_MAT, yaw: Math.PI / 2 - m.yaw + fuzz(id * 9 + k) * 0.05, size: NOTE.mat, tilt: 0 };
}
export { MAT, TRAY };

/** Houses on a space: 1 green, 2 red, 3 red and green, 4 hotel. On the far sides they stand between the eye and the name: there at the innermost edge, and lower (see bricks). */
export const houseLine = (i: number) => (isNear(i) ? 1.54 : 1.66);
export function houses(i: number, n: number): { id: string; at: Spot }[] { if (n <= 0) return []; const one = (id: string, a: number) => ({ id, at: spot(i, a, houseLine(i)) }); return n >= 4 ? [one('hotel', 0)] : n === 3 ? [one('house_red', 0.2), one('house_green', -0.2)] : [one(n === 2 ? 'house_red' : 'house_green', 0)]; }
/** The owner's marker lies on the side of the space that is turned to the eye: on the frame in front of the near sides, on the ornament in front of the far ones. */
export const flagSpot = (i: number) => spot(i, 0, isNear(i) ? -0.135 : 1.88);

/** Model that stands on a space, and where. Corners are seen from their point. */
const WORKS: Record<number, string> = { 5: 'railways', 12: 'electric', 15: 'bus', 17: 'airways', 25: 'water', 35: 'boat' };
export const figureId = (i: number) => { const q = SQUARES[i]!; return q.kind === 'city' ? `places.${q.name.toLowerCase()}` : `works.${WORKS[i] ?? q.kind}`; };
export const figureSpot = (i: number): Spot => (i === 10 ? corner(10, JAIL, -0.18) : isCorner(i) ? spot(i) : lane(i, 'figure'));
