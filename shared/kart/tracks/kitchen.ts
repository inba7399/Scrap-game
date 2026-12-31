import type { TrackDef } from '../track.ts';
import { branch, L, lap, R, S, straight } from './turtle.ts';

/** From the counter past the sink, down a cutting board to the kitchen table, round the plates and up the cookbooks again. */
export const at = lap({ yaw: 90, y: 20, w: 13 }, [
  S('start', 76, { y: 20 }), R('sink1', 30, 75, { bank: 0 }), L('sink2', 30, 150), R('sink3', 30, 75, { y: 20, bank: 0 }), S('drain', 24), R('edge', 32, 90, { y: 20 }), S('board', 100, { y: 2, w: 14, flex: true }), L('plates1', 34, 100, { y: 0, w: 13 }), S('jug', 12), R('plates2', 34, 190), S('crumbs', 50, { flex: true }),
  L('bowl1', 36, 64), R('bowl2', 36, 128), L('bowl3', 36, 64), S('fruit', 100, { y: 0, w: 14, flex: true }), R('flour', 32, 110, { y: 2, w: 13 }), S('books', 70, { y: 11, flex: true }), L('spice1', 30, 60, { y: 15 }), R('spice2', 30, 60, { y: 18 }), S('stove', 20), R('home', 36, 70, { y: 20 }), S('last', 100, { y: 20, flex: true }),
]);
const u = at.at, p = at.place;
export const kitchen: TrackDef = {
  id: 'kitchen', name: 'Kitchen Counter', place: 'Counter and table', about: 'Down the cutting board, round the plates, up the cookbooks.', laps: 3, floor: -7,
  road: {
    pts: at.pts, edge: 'wall', vergeWidth: 6,
    edges: [{ ...at.span('plates2'), side: 'L', kind: 'verge' }, { ...at.span('bowl1', 'bowl3'), side: 'both', kind: 'verge', width: 4 }, { ...at.span('flour'), side: 'both', kind: 'verge', width: 7 }, { ...at.span('sink2'), side: 'R', kind: 'verge', width: 5 }],
    ramps: [at.ramp('board', 14, 9, 1.6), at.ramp('fruit', 30, 7, 1.2, -3.5, 6)], gaps: [at.gap('board', 14, 7)], surfaces: [{ from: u('drain', 2), to: u('drain', 20), kind: 'slick' }],
  },
  // The wooden spoon over the sink: straight and narrow.
  branches: [branch(at, at.knot('start', -16), at.knot('drain', 14), 6.5, straight(p('start', -3, -0.5), p('drain', 3, -0.5), 5, [0, 0, 0.7]), { edge: 'open' })],
  pads: [{ u: u('start', 56), d: 0 }, { u: u('board', 50), d: 0 }, { u: u('jug', 10), d: -3 }, { u: u('fruit', 104), d: 0 }, { u: u('books', 20), d: 0 }],
  boxes: [{ u: u('edge', 25), n: 4 }, { u: u('crumbs', 14), n: 5 }, { u: u('books', 44), n: 4 }],
  buttons: [{ u: u('sink2', 14), n: 6, d: -3.5, step: 9 }, { path: 1, u: 1.4, n: 6, step: 14 }, { u: u('board', 30), n: 6, step: 5 }, { u: u('plates1', 12), n: 5, d: -4, step: 6 }, { u: u('plates2', 20), n: 8, d: 4.5, step: 6 }, { u: u('bowl1', 10), n: 3, d: -4, step: 6 }, { u: u('bowl2', 14), n: 6, d: 4, step: 7 }, { u: u('flour', 14), n: 5, d: 4, step: 6 }, { u: u('spice1', 6), n: 3, d: -4, step: 6 }, { u: u('spice2', 6), n: 3, d: 4, step: 6 }],
  hazards: [
    { model: 'kitchen.tomato', kind: 'move', r: 1.9, hit: 'bump', period: 6, rest: 0.05, pts: [p('fruit', 54, -9, 1.8), p('fruit', 54, 9, 1.8)] }, { model: 'kitchen.tomato', kind: 'move', r: 1.9, hit: 'bump', period: 6, rest: 0.05, phase: 0.33, pts: [p('fruit', 76, -9, 1.8), p('fruit', 76, 9, 1.8)] },
    { model: 'kitchen.ladle', r: 1.7, hit: 'spin', period: 4.2, ...at.swing('last', 20, { len: 14, amp: 34, up: 1.6 }) },
  ],
};
