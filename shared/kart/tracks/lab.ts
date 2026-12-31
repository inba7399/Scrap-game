import type { TrackDef } from '../track.ts';
import { branch, evenly, L, lap, R, S } from './turtle.ts';

/** A workbench with too many ideas on it: pipes, bulbs, a crane, tin cans and a ruler for a bridge. */
export const at = lap({ w: 13 }, [
  S('start', 90, { y: 0 }), R('valve', 32, 90, { y: 1 }), S('pipes', 120, { y: 2, w: 12, flex: true }), R('elbow', 34, 90, { y: 5 }), S('bulbs', 90, { y: 11 }), R('crane', 31, 180, { y: 12 }), S('planks', 140, { y: 11, w: 11, flex: true }), L('vice', 32, 90, { y: 10, w: 12, bank: 'middle' }),
  S('cans', 110, { y: 7, flex: true, bank: 0 }), L('lamp', 36, 90, { y: 6 }), S('alley', 40), R('ess1', 30, 50), L('ess2', 30, 100, { y: 3 }), R('ess3', 30, 50), S('gears', 50, { y: 0, flex: true }), L('home', 28, 180, { w: 13, y: 0 }), S('last', 40, { y: 0, flex: true }),
]);
const u = at.at, p = at.place, chute = (n: string, s: number) => evenly([p(n, s, 12, 1.4), p(n, s, -12, 1.4), p(n, s, -12, -3), p(n, s, 12, -3)], 24);
export const lab: TrackDef = {
  id: 'lab', name: "Tinkerer's Lab", place: 'The workshop bench', about: 'Pipes, light bulbs and a crane that never looks down.', laps: 3, floor: -7,
  road: {
    pts: at.pts, edge: 'wall', vergeWidth: 4,
    edges: [{ from: u('planks', 16), to: u('planks', -6), side: 'both', kind: 'open' }, { from: u('cans', 8), to: u('cans', -8), side: 'both', kind: 'open' }, { ...at.span('ess2'), side: 'L', kind: 'verge' }, { ...at.span('home'), side: 'R', kind: 'verge' }],
    ramps: [at.ramp('cans', 38, 8, 2.1), at.ramp('cans', 80, 8, 2.1)], gaps: [at.gap('cans', 38, 7.5), at.gap('cans', 80, 7.5)],
  },
  // A ruler as a bridge cuts the corner of the vice.
  branches: [branch(at, at.knot('planks', -40), at.knot('cans', 16), 6, [[...p('planks', -28, -2), 6], [...p('planks', -4, -9), 5.5], [...p('vice', 25, -13), 5.5], [...p('cans', 1, -5), 6], [...p('cans', 9, -2), 6]], { edge: 'open' })],
  pads: [{ u: u('pipes', 30), d: 0 }, { u: u('bulbs', 16), d: -3 }, { u: u('bulbs', 50), d: 3 }, { u: u('planks', 70), d: 0 }, { path: 1, u: 2.2, d: 0 }, { u: u('gears', 16), d: 0 }],
  boxes: [{ u: u('pipes', 60), n: 4 }, { u: u('planks', 30), n: 4 }, { u: u('alley', 14), n: 4 }, { u: u('last', 10), n: 4 }],
  buttons: [{ u: u('start', 50), n: 5, step: 4, drift: 4 }, { u: u('elbow', 12), n: 5, d: 4, step: 6 }, { u: u('crane', 16), n: 8, d: 4, step: 8 }, { u: u('cans', 52), n: 5, step: 4 }, { u: u('lamp', 12), n: 5, d: -4, step: 7 }, { u: u('ess2', 12), n: 5, d: -4, step: 6 }, { u: u('home', 20), n: 6, d: -4, step: 7 }, { path: 1, u: 1.5, n: 5, step: 9 }],
  hazards: [
    { model: 'lab.magnet', r: 1.8, hit: 'bump', period: 4.6, ...at.swing('planks', 52, { len: 15, amp: 30, up: 1.8 }) },
    { model: 'lab.marble', kind: 'move', r: 1.5, hit: 'spin', period: 6.5, loop: true, pts: chute('gears', 40) }, { model: 'lab.marble', kind: 'move', r: 1.5, hit: 'spin', period: 6.5, phase: 0.5, loop: true, pts: chute('gears', 40) },
  ],
};
