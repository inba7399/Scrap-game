import type { TrackDef } from '../track.ts';
import { C, route, W, way } from './draw.ts';
import { light, pile, PROPS } from './rooms.ts';

/** High up on stacks of books: over the low shelf and the desk, through the bookcase, a jump, and down in a spiral. */
export const at = route({ w: 13 }, [
  W('start', 88, { y: 0 }), C('left1', -112, 106, 34), W('up1'), C('left2', -112, -6, 30, { w: 12 }), W('foot', null, { y: 11 }), C('ess1', 8, -6, 30), W('up2', null, { y: 21 }), C('ess2', 8, -112, 28, { y: 28, bank: 6 }), W('desk', null, { h: [[28, 29.8]], y: 30.5, w: 11.5 }), C('lamp', 125.75, -112, 27, { y: 32 }),
  W('up3', 78, { y: 38.4, w: 11 }), W('case', 23, { y: 38.6 }), W('lip', 3, { y: 38.6 }), W('land', null, { h: [[8.5, 35], [20, 33.6]], y: 32 }), C('down1', 125.75, 84, 30, { w: 12, y: 30 }), W('down', null, { h: [[-14, 12]] }), C('spiral1', -56, 84, 30), C('spiral2', -56, 24, 30), W('in', null, { y: 1 }), C('home1', 72, 24, 30), W('home'), C('home2', 72, 106, 30, { w: 13 }), W('last', null, { y: 0 }),
]);
const u = at.at, p = at.place;
/** From the higher road straight down to the lower one, through a gap in the rim behind a stack of books. */
const slide = way(at, ['down', 75], ['in', 42], { w: 6.5, kind: 'short', hidden: true, edge: 'wall', r: 22 }, [C('a', -12, 84, 22), W('b'), C('c', -12, 24, 22)]);
/** The next opening of the bookcase, behind a flap. No jump there, and it lies further inside. */
const flap = way(at, ['up3', 14], ['down', 55], { w: 7, kind: 'short', edge: 'wall', r: 40, r1: 40 }, [C('a', 104.25, -10, 40, { y: 38.4 }), W('b', null, { y: 38 }), C('c', 104.25, 34, 40)]);
/** Straight on below the bookcase and around the corner of the room: looks like the fast lane. */
const corner = way(at, ['in', 60], ['last', 2], { w: 7.5, kind: 'long', edge: 'wall' }, [C('a', 140, 24, 24), W('b'), C('c', 140, 106, 26)]);
export const ways = { slide, flap, corner };
PROPS.books = [
  light('Small torch, standing on its end', slide.spot(40, -6.4), 'slide'),
  { id: 'hide', name: 'Tall stack of books, higher than the road beside it', x: 18, z: 70.5, w: 15, d: 10, top: 28, use: 'hides the gap in the rim of the slide way from who comes down the road' },
  { id: 'flap', name: 'Cloth in the left opening of the bookcase, third row', x: 104.25, z: 10, w: 20, d: 1, top: 53, base: 36, use: 'one drives through it (flap way)', parts: [] },
  pile('b1', 'Stack of books', p('foot', 12), 15, 15, 0, 1), pile('b2', 'Stack of books', p('ess1', 6), 16, 15, 0, 1.6), pile('b3', 'Stack of books', p('up2', 2), 15, 16, 0, 2.4), pile('b4', 'Stack of books', p('up2', -6), 16, 14, 0, 1), pile('b5', 'Stack of books', p('up3', 20), 15, 16, 0, 1), pile('b6', 'Stack of books', p('up3', -14), 14, 15, 0, 0.7),
  pile('b8', 'Stack of books', p('down1', -6), 15, 15, 0, 1.6), pile('b9', 'Stack of books', p('down', 62), 14, 14, 0, 1.8), pile('b10', 'Stack of books', p('spiral1', 20), 14, 14, 45, 3),
];
export const books: TrackDef = {
  id: 'books', name: 'Bookstack Run', world: 'bedroom', place: 'The bedroom', about: 'High over the floor on stacks of books, and one of them is a ramp.', laps: 3, floor: -7,
  road: { pts: at.pts, loops: at.loops, edge: 'wall', edges: [{ from: u('case', 4), to: u('land', 14), side: 'both', kind: 'open' }], ramps: [at.ramp('land', 0, 9, 1.7)], gaps: [at.gap('land', 0, 8.5)] }, branches: [slide.def, flap.def, corner.def],
  pads: [{ u: u('foot', 30), d: 0 }, { u: u('up3', 46), d: 1.5 }, { path: 2, u: flap.u(70), d: 0 }, { u: u('down', 20), d: 3 }, { u: u('home', 11), d: -3 }, { path: 3, u: corner.u(70), d: 0 }, { path: 3, u: corner.u(140), d: 0 }],
  boxes: [{ u: u('up1', 20), n: 4, gap: 2.5 }, { u: u('desk', 26), n: 4, gap: 2.3 }, { u: u('down', 30), n: 4, gap: 2.4 }, { u: u('in', 8), n: 4, gap: 2.5 }, { path: 3, u: corner.u(100), n: 3 }, { path: 3, u: corner.u(180), n: 3 }],
  buttons: [{ u: u('start', 40), n: 5, step: 5, d: -3.5 }, { u: u('left1', 12), n: 5, d: 4, step: 8 }, { u: u('left2', 6), n: 5, d: 3.5, step: 8 }, { u: u('ess1', 6), n: 5, d: -3.5, step: 8 }, { u: u('ess2', 6), n: 5, d: 3.5, step: 8 }, { u: u('lamp', 6), n: 4, d: 3, step: 8 }, { u: u('down1', 6), n: 5, d: 3.5, step: 8 }, { u: u('spiral1', 8), n: 9, d: 3.5, step: 10 }, { path: 1, u: slide.u(6), n: 4, step: 8 }, { path: 1, u: slide.u(38), n: 5, step: 6 }, { path: 2, u: flap.u(92), n: 6, step: 9 }, { path: 3, u: corner.u(50), n: 12, step: 15 }],
  // The desk lamp swings across the road on its long arm.
  hazards: [{ model: 'bedroom.lamp', r: 1.7, hit: 'bump', period: 4.6, ...at.swing('lamp', 12, { len: 13, amp: 32, up: 1.9 }) }],
};
