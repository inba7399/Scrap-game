import type { TrackDef } from '../track.ts';
import { C, O, route, W, way } from './draw.ts';
import { light, pile, PROPS, tunnel } from './rooms.ts';

/** The child's first big track: once around the bedroom, through the bookcase, a loop, over the bed, down behind it and out below. */
export const at = route({ w: 14 }, [
  W('start', 78, { y: 0 }), C('door', 125.75, 100, 34, { y: 2, w: 13, bank: 'middle' }), W('case', 62), W('lead', 18, { y: 2, w: 9 }), O('loop', 12, -12.6), W('run', 27, { n: 3 }), W('fork', null, { y: 2, w: 11 }), C('desk', 113.15, -90, 32, { w: 12 }), W('shelf', null, { y: 5 }), C('ess1', 30, -64, 50), W('books'), C('ess2', -18, -86, 50, { y: 17 }),
  W('bed', null, { h: [[10, 18.3], [-14, 18.3]] }), C('wall1', -144, -86, 21.5, { y: 9 }), C('wall2', -144, -43, 21.5, { y: 0.3 }), W('below', null, { y: 0, w: 13 }), C('peek', -34, -43, 60), W('toys'), C('toys1', 50, -36, 34.8), C('toys2', 50, 27, 31), W('mid'), C('rug1', -106, 27, 36.5), C('rug2', -106, 100, 36.5, { w: 14 }), W('last', null, { y: 0 }),
]);
const u = at.at, p = at.place;
/** Turns off behind a book that stands in the bend, goes through the next opening of the bookcase, behind a curtain, and past the loop. */
const curtain = way(at, ['start', 62], ['shelf', 20], { w: 6.5, kind: 'short', hidden: true, edge: 'wall' }, [C('a', 101.5, 100, 24, { y: 2 }), W('b', null, { y: 1.5 }), C('c', 101.5, -40, 60, { y: 2 })]);
/** A long cardboard box without ends: straight across instead of around. */
const box = way(at, ['mid', 42], ['last', 40], { w: 7, kind: 'short', edge: 'wall' }, [C('a', -62, 27, 24), W('b'), C('c', -62, 100, 24)]);
/** Straight on behind the loop and under the desk, where it is dark and full of bubbles: nice, but no short cut. */
const under = way(at, ['fork', 0], ['shelf', 0], { w: 7.5, kind: 'long', edge: 'wall', r: 30, r1: 22 }, [C('a', 133, -113, 14.5), C('b', 104, -113, 14.5)]);
export const ways = { curtain, box, under };
PROPS.bunk = [
  light('Small torch, standing on its end', curtain.spot(44, 6.4), 'curtain'),
  { id: 'hide', name: 'Big open book on its edge', x: 73, z: 88, w: 15, d: 2, top: 15, use: 'hides the turn-off of the curtain way from the start straight' },
  { id: 'curtain', name: 'Cloth in the left opening of the bookcase, lowest row', x: 104.25, z: 10, w: 20, d: 1, top: 15, use: 'one drives through it (curtain way)', parts: [] },
  tunnel('box', 'Long cardboard box without ends', -62, 63.5, 28, 13, 0, 9, 0, 'the box way goes through it'),
  pile('books1', 'Stack of books', p('books', 6), 17, 13, at.yaw('books'), 1.4), pile('books2', 'Stack of books', p('bed', 20), 16, 14), pile('books3', 'Stack of books', p('wall1', 18), 14, 14, 20, 2.9),
];
export const bunk: TrackDef = {
  id: 'bunk', name: 'Bunk Bed Bolt', world: 'bedroom', place: 'The bedroom', about: 'Through the bookcase, over the bed and out from under it.', laps: 3, floor: -7,
  road: { pts: at.pts, loops: at.loops, edge: 'wall', ramps: [at.ramp('mid', 30, 9, 1.4)] }, branches: [curtain.def, box.def, under.def],
  pads: [{ u: u('case', 36), d: 0, w: 3.6, kind: 'wheels' }, { u: u('shelf', 20), d: -2 }, { u: u('below', 40), d: 2.5 }, { u: u('last', 34), d: -3.5 }, { u: u('last', 34), d: 3.5 }, { path: 2, u: box.u(62), d: 0 }],
  boxes: [{ u: u('case', 16), n: 4, gap: 2.5 }, { u: u('bed', -34), n: 4, gap: 2.4 }, { u: u('toys', 14), n: 5, gap: 2.3 }, { u: u('last', 12), n: 5, gap: 2.4 }, { path: 3, u: under.u(54), n: 3 }, { path: 3, u: under.u(88), n: 3 }],
  buttons: [{ u: u('start', 40), n: 5, step: 5, d: 3.5 }, { u: u('door', 16), n: 4, d: -4, step: 7 }, { u: u('run', 4), n: 4, step: 5 }, { u: u('books', 2), n: 5, d: -3, drift: 6, step: 7 }, { u: u('wall1', 4), n: 8, d: -3.5, step: 8 }, { u: u('toys1', 6), n: 8, d: 4, step: 10 }, { u: u('mid', 34), n: 4, step: 4 }, { u: u('rug1', 10), n: 8, d: -4.5, step: 12 }, { path: 1, u: curtain.u(6), n: 4, step: 8 }, { path: 1, u: curtain.u(60), n: 7, step: 14 }, { path: 2, u: box.u(30), n: 4, step: 7 }, { path: 3, u: under.u(36), n: 7, step: 12 }],
  // Rolls out between bed and bricks and back to where it came from, over two little planks.
  hazards: [{ model: 'bedroom.ball', kind: 'roll', r: 1.9, hit: 'spin', period: 6, part: 0.62, pts: [[-44, -3, -72], [-44, 1.1, -50.4], [-44, 0.1, -48.5], [-44, 0.1, -37.5], [-44, 1.1, -35.6], [-44, -3, -14]] }],
};
