import type { TrackDef } from '../track.ts';
import { C, route, W, way } from './draw.ts';
import { light, pile, PROPS } from './rooms.ts';

/** Out into the garden and back in through the jaws, around the tyres, along the workbench and through the drawer. */
export const at = route({ w: 13 }, [
  W('start', 78, { y: 0 }), C('right', 110, 118, 38), W('gate', null, { w: 12 }), C('out', 110, -6, 24), W('sill'), C('garden1', 228, -6, 34, { bank: 'middle' }), W('lawn'), C('garden2', 228, -92, 34, { bank: 'middle' }), W('jaws'), C('tyre1', 18, -92, 30), C('tyre2', 18, -32, 30, { y: 4 }), C('tyre3', 78, -32, 30, { y: 9 }), W('up', null, { w: 11 }), C('ramp', 78, -138, 34, { y: 24 }),
  W('bench', null, { h: [[62, 37.6]], y: 37.4 }), C('edge', -138, -138, 34, { y: 36.5 }), W('drop', null, { h: [[-50, 6.2], [-4, 6]], w: 10 }), C('chest', -138, 118, 42, { y: 0, w: 13 }), W('last', null, { y: 0 }),
]);
const u = at.at, p = at.place;
/** Does not go out into the garden at all: behind a blanket on a line, along inside the wall, and past the shark. */
const blanket = way(at, ['sill', 0], ['jaws', 88], { w: 6.5, kind: 'short', hidden: true, edge: 'wall' }, [C('a', 156, -6, 19), W('b'), C('c', 156, -92, 19)]);
/** Off the front of the workbench and down onto the road below. */
const leap = way(at, ['bench', 50], ['drop', 100], { w: 7, kind: 'short', edge: 'wall', r: 40, r1: 50 }, [C('a', -72, -104, 40, { y: 37.4 }), W('b', 6, { y: 37.4 }), W('lip', 3, { y: 37.4 }), W('fall', null, { n: 12, h: [[7, 30], [26, 27]] })]);
Object.assign(leap.def, { ramps: [leap.ramp('fall', 0, 9, 1.9)], gaps: [leap.gap('fall', 0, 7)] });
/** Straight on around the flower bed: wide, fast and with a boost, but twice as far. */
const bed = way(at, ['garden1', 0], ['garden2', -0.01], { w: 8, kind: 'long', edge: 'wall' }, [C('a', 284, -6, 30), W('b'), C('c', 284, -92, 30)]);
export const ways = { blanket, leap, bed };
PROPS.shark = [
  light('Garden lantern', blanket.spot(36, 6.6), 'blanket'),
  { id: 'blanket', name: 'Old blanket over a washing line, down to the road', x: 156, z: -24, w: 15, d: 1, top: 34, base: 0, use: 'hides the blanket way from who comes out of the bend; one drives through it', parts: [] },
  { id: 'bags', name: 'Garden chairs, folded, and a bag of soil', x: 166, z: -48, w: 6, d: 34, top: 26, use: 'stands between the blanket way and the gate: from the garden one does not see the way' },
  { id: 'flowers', name: 'Flower bed with sunflowers', x: 256, z: -49, w: 26, d: 44, top: 26, use: 'hides how far the long way goes' },
  pile('c1', 'Wooden crates, one on the other', p('up', 10), 13, 13, 0, 1.5), pile('c2', 'Wooden crates, one on the other', p('ramp', 24), 13, 13, 45, 2.4), pile('c3', 'Paint tins, one on the other', p('bench', 14), 12, 12, 0, 1.5), pile('c4', 'Paint tins, one on the other', p('drop', 20), 11, 11, 0, 2), pile('c5', 'Paint tins, one on the other', p('drop', 66), 11, 11, 0, 2),
  pile('c6', 'Paint tins, one on the other', leap.spot(118), 10, 10, 0, 1.6),
];
const [tx, ty, tz] = p('bench', 136);
export const shark: TrackDef = {
  id: 'shark', name: 'Shark Bite Alley', world: 'garage', place: 'The garage', about: 'Through the jaws, along the workbench and out of the drawer.', laps: 3, floor: -7,
  road: { pts: at.pts, loops: at.loops, edge: 'wall' }, branches: [blanket.def, leap.def, bed.def],
  pads: [{ u: u('gate', 20), d: -2.5 }, { u: u('lawn', 9), d: 3 }, { u: u('jaws', 46), d: 0, w: 3.6, kind: 'wheels' }, { u: u('up', 24), d: 0 }, { u: u('drop', 54), d: 2 }, { u: u('last', 30), d: -3.5 }, { path: 2, u: leap.u(40), d: 0 }, { path: 3, u: bed.u(36), d: 0 }, { path: 3, u: bed.u(150), d: 0 }],
  boxes: [{ u: u('gate', 46), n: 4, gap: 2.4 }, { u: u('jaws', 104), n: 4, gap: 2.4 }, { u: u('ramp', 20), n: 4, gap: 2.3 }, { u: u('bench', 104), n: 4, gap: 2.3 }, { u: u('drop', 138), n: 4, gap: 2.2 }, { u: u('last', 52), n: 5, gap: 2.4 }, { path: 3, u: bed.u(90), n: 3 }, { path: 3, u: bed.u(122), n: 3 }],
  buttons: [{ u: u('start', 40), n: 5, step: 5, d: 3.5 }, { u: u('right', 8), n: 5, d: -4, step: 8 }, { u: u('garden1', 8), n: 5, d: -3.5, step: 8 }, { u: u('garden2', 8), n: 5, d: -3.5, step: 8 }, { u: u('tyre1', 6), n: 16, d: -3.5, step: 9 }, { u: u('edge', 4), n: 5, d: -3, step: 8 }, { u: u('drop', 84), n: 7, drift: 4, d: -2, step: 7 }, { u: u('chest', 8), n: 5, d: -3.8, step: 8 }, { path: 1, u: blanket.u(6), n: 4, step: 8 }, { path: 1, u: blanket.u(34), n: 8, step: 8 }, { path: 2, u: leap.u(62), n: 3, step: 6 }, { path: 2, u: leap.u(126), n: 4, step: 8 }, { path: 3, u: bed.u(50), n: 12, step: 12 }],
  // The shark lies in the gate, and its mouth is the way back in. On the workbench a tin rolls from the tools to the front edge.
  hazards: [{ model: 'garage.shark', kind: 'bite', r: 1, hit: 'squash', period: 5.5, x: p('jaws', 16)[0], y: p('jaws', 16)[1], z: p('jaws', 16)[2], yaw: at.yaw('jaws'), w: 11, len: 9 }, { model: 'garage.tin', kind: 'roll', r: 1.8, hit: 'spin', period: 6, part: 0.6, pts: [[tx, 34, tz - 17], [tx, ty + 1.1, tz - 6.6], [tx, ty + 0.1, tz - 4.8], [tx, ty + 0.1, tz + 4.8], [tx, ty + 1.1, tz + 6.6], [tx, 34, tz + 14], [tx, 34, tz + 16.5], [tx, -3, tz + 24]] }],
};
