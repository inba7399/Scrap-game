import type { TrackDef } from '../track.ts';
import { C, route, W, way } from './draw.ts';
import { light, pile, PROPS } from './rooms.ts';

/** One turn to the right around the tyres. */
const X = 48, Z = -62, Q = 28, ring = (n: string, y: number[]) => ([[Q, -Q], [Q, Q], [-Q, Q], [-Q, -Q]] as const).slice(0, y.length).map(([a, b], i) => C(`${n}${i + 1}`, X + a, Z + b, Q, { y: y[i] }));
/** Up along the wall and over the workbench to just under the ceiling, and down again in a great spiral around the tyres. */
export const at = route({ w: 13 }, [
  W('start', 72, { y: 0 }), C('left', -88, 112, 32), W('climb1', null, { w: 12 }), C('ess1', -88, 30, 40), W('climb2'), C('ess2', -112, -28, 40), W('climb3', null, { h: [[36, 33]], y: 36.4 }), C('bench', -112, -138, 28, { y: 37.4, bank: 8 }), W('tools'), C('ess3', -26, -138, 30), W('bridge'), C('ess4', 14, Z - Q, 30), W('top', null, { y: 60 }),
  ...ring('one', [56, 51, 46, 41]), ...ring('two', [36, 31.5, 27, 22.5]), ...ring('three', [18, 13.5]), W('out', null, { y: 8 }), C('left3', -48, Z + Q, 32), W('floor'), C('left4', -48, 44, 32, { y: 5.4 }), W('wheels', 34, { y: 5.5 }), W('lip', 3, { y: 5.5 }), W('land', null, { h: [[9, 2]], y: 0 }), C('home1', 110, 44, 34), C('home2', 110, 112, 34, { w: 13 }), W('last', null, { y: 0 }),
]);
const u = at.at, p = at.place;
/** A ladder that leads from the climb straight to the top of the spiral: past the workbench. A dust sheet hangs in front of the turn-off. */
const ladder = way(at, ['climb3', 14], ['top', 12], { w: 7, kind: 'short', hidden: true, edge: 'wall', r1: 60 }, [C('a', -112, -88, 27), W('b')]);
/** Under the stepladder: the last hairpin is not for everybody. */
const steps = way(at, ['land', 32], ['last', 30], { w: 7, kind: 'short', edge: 'wall' }, [C('a', 79, 44, 25), W('b'), C('c', 79, 112, 25)]);
/** Straight on over the end of the workbench and along under the rail of the gate: a fine view, and a long way round to the same spiral. */
const rail = way(at, ['tools', -4], ['one2', 0], { w: 7.5, kind: 'long', edge: 'wall', r1: 22 }, [C('a', 128, -138, 25, { y: 54 }), C('b', 128, -84, 25, { y: 58 }), C('c', 76, -84, 22)]);
export const ways = { ladder, steps, rail };
PROPS.spiral = [
  light('Work lamp that hangs on a cable', ladder.spot(52, -6.6), 'ladder', 34),
  { id: 'sheet', name: 'Dust sheet that hangs from a beam beside the road, down to the rim', x: -97, z: -82, w: 1, d: 26, top: 92, base: 32, use: 'hides the turn-off of the ladder way; one drives through it', parts: [] },
  { id: 'steps', name: 'Stepladder, its feet wide apart', x: 79, z: 78, w: 19, d: 24, top: 52, use: 'the steps way goes between its feet, below the lowest step', parts: [[-8.5, -11, 2, 2, -3, 10], [8.5, -11, 2, 2, -3, 10], [-8.5, 11, 2, 2, -3, 10], [8.5, 11, 2, 2, -3, 10], [0, 0, 19, 24, 10, 52]] },
  pile('t1', 'Paint tins, one on the other', p('climb1', 30), 12, 12, 0, 1.4), pile('t2', 'Paint tins, one on the other', p('climb2', 24), 12, 12, 0, 1.6), pile('t3', 'Wooden crates, one on the other', p('climb3', 8), 14, 14, 0, 1.6), pile('t4', 'Paint tins, one on the other', p('out', 50), 12, 12, 0, 0.6), pile('t5', 'Tool box', p('floor', 7), 15, 18, 0, 0.6), pile('t6', 'Wooden block', p('wheels', 24), 12, 14, 0, 0.3),
];
/** A tyre that rolls down the whole spiral, in everybody's way, and hops over the rim below. */
const down: [number, number, number][] = [p('top', 3, -12, 8), p('top', 10, -2), ...['one1', 'one2', 'one3', 'one4', 'two1', 'two2', 'two3', 'two4', 'three1', 'three2'].flatMap((n, i) => [0, 7, 14, 21, 28, 35].map((q, k) => p(n, q + 3, Math.sin(i * 2.1 + k * 0.35)))), p('out', 6), p('out', 18, -5, 0.5), p('out', 24, -9, 3), p('out', 34, -16, -p('out', 34)[1] - 3)];
export const spiral: TrackDef = {
  id: 'spiral', name: 'Garage Spiral', world: 'garage', place: 'The garage', about: 'Up to the ceiling, round and round down again, and off between two turning wheels.', laps: 2, floor: -7,
  road: { pts: at.pts, loops: at.loops, edge: 'wall', ramps: [at.ramp('land', 0, 9, 1.9)], gaps: [at.gap('land', 0, 9)] }, branches: [ladder.def, steps.def, rail.def],
  pads: [{ u: u('climb1', 12), d: 0 }, { u: u('climb3', 4), d: 2.5 }, { u: u('bridge', 6), d: 0 }, { u: u('wheels', 8), d: 0, w: 3.6, kind: 'wheels' }, { u: u('last', 26), d: -3.5 }, { path: 2, u: steps.u(54), d: 0 }, { path: 3, u: rail.u(74), d: 0 }, { path: 3, u: rail.u(190), d: 0 }],
  boxes: [{ u: u('climb2', 14), n: 4, gap: 2.4 }, { u: u('tools', 14), n: 4, gap: 2.4 }, { u: u('one3', 12), n: 4, gap: 2.4 }, { u: u('two4', 12), n: 4, gap: 2.4 }, { u: u('floor', 7), n: 5, gap: 2.3 }, { u: u('home1', 27), n: 4, gap: 2.5 }, { path: 3, u: rail.u(110), n: 3 }, { path: 3, u: rail.u(150), n: 3 }],
  buttons: [{ u: u('start', 40), n: 5, step: 5, d: 3.5 }, { u: u('left', 8), n: 5, d: 4, step: 8 }, { u: u('bench', 6), n: 5, d: 3.5, step: 8 }, { u: u('top', 8), n: 26, d: 3.6, step: 16 }, { u: u('left3', 6), n: 5, d: -3.5, step: 8 }, { u: u('left4', 6), n: 5, d: -3.5, step: 8 }, { u: u('home1', 38), n: 6, d: -4, step: 8 }, { path: 1, u: ladder.u(6), n: 4, step: 8 }, { path: 1, u: ladder.u(50), n: 9, step: 12 }, { path: 2, u: steps.u(34), n: 3, step: 6 }, { path: 3, u: rail.u(50), n: 15, step: 12 }],
  hazards: [{ model: 'garage.hook', r: 1.7, hit: 'bump', period: 4.8, ...at.swing('climb1', 32, { len: 24, amp: 17, up: 1.9 }) }, { model: 'garage.tyre', kind: 'roll', r: 1.7, hit: 'spin', period: 30, pts: down }, { model: 'garage.tyre', kind: 'roll', r: 1.7, hit: 'spin', period: 30, phase: 0.5, pts: down }],
};
