import type { HazardDef, TrackDef } from '../track.ts';
import { branch, evenly, L, lap, R, S, straight } from './turtle.ts';

/** Afternoon sun through the round window, dust and a toy train: up over the suitcases, across the trunks, down a staircase of books and through a dollhouse. */
export const at = lap({ w: 13 }, [
  S('start', 66, { y: 0 }), L('horse', 40, 126), S('toys', 60, { y: 0, flex: true }), R('web', 32, 126, { y: 1 }), S('cases', 84, { y: 10, flex: true }), L('trunk1', 28, 90, { w: 12 }), S('trunks', 94, { y: 11 }), L('window', 38, 140, { y: 13 }),
  S('stairs', 130, { y: 6, flex: true }), R('hats', 30, 70, { y: 3 }), S('dollhouse', 116, { y: 0 }), L('ess', 28, 110), S('rails', 100, { w: 13, flex: true }), L('home', 34, 90, { w: 13 }), S('beam', 16, { n: 2, bank: 0 }), L('trunk2', 26, 56, { bank: 0 }), R('trunk3', 26, 112), L('trunk4', 26, 56, { bank: 0 }), S('last', 58, { y: 0, flex: true }),
]);
const u = at.at, p = at.place, round = evenly(Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * 2 * Math.PI, q = p('rails', 52 + Math.cos(a) * 23, Math.sin(a) * 23, 1.6); return q; }), 40);
const train = (model: string, k: number): HazardDef => ({ model, kind: 'move', r: 1.7, hit: 'spin', period: 9.5, loop: true, phase: 1 - k * 0.028, pts: round });
export const attic: TrackDef = {
  id: 'attic', name: 'Attic Express', place: 'Under the roof', about: 'Golden dust, old trunks and a toy train that has right of way.', laps: 3, floor: -7,
  road: {
    pts: at.pts, edge: 'wall', vergeWidth: 4,
    edges: [{ from: u('trunks', 6), to: u('trunks', -6), side: 'both', kind: 'open' }, { ...at.span('window'), side: 'L', kind: 'open' }, { ...at.span('horse'), side: 'L', kind: 'verge', width: 6 }, { ...at.span('ess'), side: 'R', kind: 'verge' }, { ...at.span('trunk3'), side: 'L', kind: 'verge' }],
    ramps: [at.ramp('trunks', 24, 8, 2.1), at.ramp('trunks', 64, 8, 2.1), at.ramp('stairs', 34, 20, 1.3), at.ramp('stairs', 58, 20, 1.3), at.ramp('stairs', 82, 20, 1.3), at.ramp('stairs', 106, 20, 1.3)], gaps: [at.gap('trunks', 24, 7), at.gap('trunks', 64, 7.5)],
  },
  // Straight through the open trunk instead of around it.
  branches: [branch(at, at.knot('beam', 8), at.knot('last', 0), 6.5, straight(p('trunk2', 5, -1), p('trunk4', -4, -1), 5), { edge: 'wall' })],
  pads: [{ u: u('toys', 30), d: 0 }, { u: u('cases', 30), d: 0 }, { u: u('window', 60), d: 4 }, { u: u('dollhouse', 20), d: 0 }, { path: 1, u: 2.5, d: 0 }],
  boxes: [{ u: u('toys', 12), n: 4 }, { u: u('trunk1', 22), n: 4 }, { u: u('hats', 26), n: 4 }, { u: u('rails', -8), n: 5 }],
  buttons: [{ u: u('start', 44), n: 5, step: 4, drift: -4 }, { u: u('horse', 20), n: 7, d: -4, step: 8 }, { u: u('web', 14), n: 6, d: 4, step: 8 }, { u: u('trunks', 40), n: 4, step: 4 }, { u: u('window', 14), n: 9, d: -3.5, step: 9 }, { u: u('ess', 10), n: 5, d: -4, step: 8 }, { u: u('rails', 46), n: 4, step: 4 }, { path: 1, u: 1.4, n: 6, step: 8 }],
  hazards: [train('attic.engine', 0), train('attic.wagon', 1), { model: 'attic.lamp', r: 1.6, hit: 'spin', period: 4, ...at.swing('cases', 50, { len: 14, amp: 34, up: 1.6 }) }],
};
