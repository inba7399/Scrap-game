import type { TrackDef } from '../track.ts';
import { C, O, route, W, way } from './draw.ts';
import { light, pile, PROPS, tunnel } from './rooms.ts';

/** Down one bowling lane and back on another, a loop on the way out, down a hill into a double one, and home under the hockey table. */
export const at = route({ w: 14 }, [
  W('start', 92, { y: 0 }), C('bar', 204, 155, 38, { y: 1, w: 12 }), W('lane3'), W('lead1', 18, { y: 1, w: 9 }), O('loop1', 12, -12.6), W('run1', 27, { n: 3 }), W('strike', 40, { w: 11, y: 1.5 }), C('pins1', 191.4, -138, 27.7, { y: 2 }), C('pins2', 136, -138, 27.7, { y: 2 }), W('lane1', null, { w: 12, y: 12 }), C('turn', 136, 30, 34, { y: 13 }),
  W('hill', 55, { y: 1 }), W('lead2', 18, { w: 9, y: 1 }), O('loop2', 12, 12.6), W('mid', 26, { n: 2 }), O('loop3', 12, 12.6), W('run2', 27, { n: 3 }), W('after', null, { w: 12 }), C('left1', -118, 4.8, 34), W('side'), C('left2', -118, 122, 34, { w: 12 }), W('front', null, { y: 0 }), C('ess1', -24, 122, 42), W('ess'), C('ess2', 16, 155, 42, { w: 14 }), W('last', null, { y: 0 }),
]);
const u = at.at, p = at.place;
/** The tunnel in which the balls come back: from one lane straight across to the other. */
const balls = way(at, ['strike', 4], ['lane1', 42], { w: 6.5, kind: 'short', hidden: true, edge: 'wall' }, [C('a', 191.4, -93, 16), W('b'), C('c', 136, -93, 16)]);
/** Through the foot of the claw machine. */
const claw = way(at, ['after', 14], ['front', 42], { w: 7, kind: 'short', edge: 'wall' }, [C('a', -66, 4.8, 22), W('b'), C('c', -66, 122, 22)]);
/** Right through the pins, and through the pit behind them. */
const pit = way(at, ['strike', -2], ['lane1', 2], { w: 8, kind: 'long', edge: 'wall' }, [C('a', 191.4, -192, 24), W('b'), C('c', 136, -192, 24)]);
export const ways = { balls, claw, pit };
const pins = pit.spot(46);
PROPS.neon = [
  light('Small neon arrow on a post', balls.spot(26, 6.4), 'balls'),
  tunnel('return', 'Long hood of the ball return, open at both ends', 163.7, -93, 26, 11, 1.8, 8, 90, 'the balls way goes through it'),
  { id: 'rack', name: 'Rack with bowling balls', x: 179, z: -75, w: 8, d: 13, top: 13, use: 'hides the turn-off of the balls way from who comes out of the loop' },
  { id: 'curtain', name: 'Black rubber strips in front of the pit, behind the pins', x: 191.4, z: -172, w: 14, d: 1, top: 16, base: 2, use: 'one drives through them (pit way)', parts: [] },
  { id: 'curtain2', name: 'Black rubber strips, the way out of the pit', x: 136, z: -172, w: 14, d: 1, top: 16, base: 2, use: 'one drives through them (pit way)', parts: [] },
  pile('k1', 'Crates of drinks, one on the other', p('lane1', 74), 13, 13, 0, 1.2), pile('k2', 'Crates of drinks, one on the other', p('turn', 27), 13, 13, 45, 3), pile('k3', 'Crates of drinks, one on the other', p('hill', 8), 13, 13, 0, 1.6),
];
/** A bowling ball that comes down the hill on one side of the lane, against the cars, and rolls on into the pit. */
const bowl = (d: number): [number, number, number][] => { const x = 136 - d, on = [96, 80, 64, 48, 32, 16, 1].map((q) => p('lane1', q, d)); return [[x, 24, 46], [x, 16, 26], [x, p('lane1', 104)[1] + 1, 6], ...on, [x, 2.2, -150], [x, 2.2, -182], [x, 3.4, -187], [x, 3.4, -198], [x, -3, -214]]; };
export const neon: TrackDef = {
  id: 'neon', name: 'Neon Loop', world: 'arcade', place: 'The arcade', about: 'Three loops under the neon signs, and a strike in between.', laps: 3, floor: -7,
  road: { pts: at.pts, loops: at.loops, edge: 'wall' }, branches: [balls.def, claw.def, pit.def],
  pads: [{ u: u('lane3', -18), d: 0, w: 3.6, kind: 'wheels' }, { u: u('lane1', 50), d: -3 }, { u: u('hill', 38), d: 0, w: 3.6, kind: 'wheels' }, { u: u('side', 24), d: 0 }, { u: u('last', 12), d: -3.5 }, { path: 2, u: claw.u(76), d: 0 }, { path: 3, u: pit.u(20), d: 0 }, { path: 3, u: pit.u(100), d: 0 }],
  boxes: [{ u: u('lane3', 40), n: 4, gap: 2.4 }, { u: u('strike', 22), n: 4, gap: 2.3 }, { u: u('lane1', 84), n: 4, gap: 2.4 }, { u: u('after', 38), n: 4, gap: 2.4 }, { u: u('front', 24), n: 4, gap: 2.4 }, { path: 3, u: pit.u(80), n: 3 }, { path: 3, u: pit.u(126), n: 3 }],
  buttons: [{ u: u('start', 40), n: 5, step: 5, d: 3.5 }, { u: u('bar', 8), n: 6, d: -3.8, step: 8 }, { u: u('lane3', 70), n: 5, d: -2, drift: 4, step: 7 }, { u: u('pins1', 6), n: 10, d: -3.2, step: 8 }, { u: u('turn', 6), n: 6, d: 3.6, step: 8 }, { u: u('mid', 5), n: 4, step: 5 }, { u: u('left1', 6), n: 5, d: -3.6, step: 8 }, { u: u('left2', 6), n: 5, d: -3.6, step: 8 }, { u: u('ess1', 2), n: 8, d: 3, drift: -6, step: 10 }, { path: 1, u: balls.u(6), n: 4, step: 8 }, { path: 1, u: balls.u(28), n: 5, step: 8 }, { path: 2, u: claw.u(44), n: 7, step: 9 }, { path: 3, u: pit.u(62), n: 9, step: 10 }],
  hazards: [{ model: 'arcade.bowl', kind: 'roll', r: 1.9, hit: 'spin', period: 12, part: 0.8, pts: bowl(-3) }, { model: 'arcade.bowl', kind: 'roll', r: 1.9, hit: 'spin', period: 12, part: 0.8, phase: 0.5, pts: bowl(3) },
    { model: 'arcade.disco', r: 1.8, hit: 'bump', period: 4.4, ...at.swing('front', 10, { len: 26, amp: 15, up: 2 }) }, { model: 'arcade.pins', kind: 'pins', r: 3, hit: 'bump', period: 1, x: pins[0], y: pins[1], z: pins[2], yaw: 180 }],
};
