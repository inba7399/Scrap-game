/** Everything drawn flat for the table (`Painter` in view/api.ts). Only canvas commands: sharp at every size, nothing to download. */
import type { Painter } from '../api.ts';
import { board } from './board.ts';
import { card, deed } from './cards.ts';
import { canvas } from './pen.ts';
import { drawPlate, PLATE } from './plate.ts';
import { mat, note, wood } from './table.ts';
function plate(w: number): HTMLCanvasElement { const [e, c] = canvas(w, (w * PLATE.h) / PLATE.w), k = e.width / PLATE.w; c.setTransform(k, 0, 0, k, e.width / 2, e.height / 2); drawPlate(c); return e; }
export const painter: Painter = { board, deed, card, note, mat, wood, plate };
export { board, card, deed, mat, note, plate, wood };
