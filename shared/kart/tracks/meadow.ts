import type { TrackDef } from '../track.ts';
import { branch, L, lap, R, S } from './turtle.ts';

/** A craft table diorama: felt hills, a button pond, a roll of tape to drive through. Wide, soft verges, no way to fall off. */
export const at = lap({ w: 14 }, [
  S('start', 90, { y: 0 }), L('pond', 46, 132, { y: 1 }), S('brook', 64, { flex: true, y: 2 }), R('ess1', 34, 84, { y: 6 }), L('ess2', 34, 88, { y: 9 }), S('hill', 78, { y: 9, w: 13 }),
  L('drift', 31, 152, { y: 4, w: 14, bank: 'middle' }), S('hedge', 60, { y: 3, flex: true, bank: 0 }), R('patch1', 36, 44), L('patch2', 36, 44), R('fold', 42, 110, { y: 0, w: 13 }), S('tape', 56), R('ess3', 40, 46, { y: 1 }), L('wool', 30, 132, { w: 14, y: 3 }), S('camp', 90, { y: 0, flex: true }), L('home', 40, 96), L('wave1', 70, 22), R('wave2', 70, 22), S('last', 60, { y: 0, flex: true }),
]);
const u = at.at, p = at.place;
export const meadow: TrackDef = {
  id: 'meadow', name: 'Cardboard Meadow', place: 'The craft table', about: 'Felt hills, a button pond and one big roll of tape.', laps: 3, floor: -7,
  road: {
    pts: at.pts, edge: 'verge', vergeWidth: 5,
    edges: [
      { from: u('last', 14), to: u('start', 60), side: 'both', kind: 'wall' }, { ...at.span('pond'), side: 'R', kind: 'wall' }, { ...at.span('pond'), side: 'L', kind: 'verge', width: 7 }, { ...at.span('ess1', 'ess2'), side: 'both', kind: 'wall' },
      { ...at.span('drift'), side: 'R', kind: 'wall' }, { from: u('fold', 30), to: u('ess3', 6), side: 'both', kind: 'wall' }, { ...at.span('wool'), side: 'R', kind: 'wall' },
    ],
    ramps: [at.ramp('brook', 34, 8, 1.3)],
  },
  // Through the felt hedge on the inside of the big bend: short and soft, worth it with a burst of speed.
  branches: [branch(at, at.knot('hill', -26), at.knot('hedge', 26), 7, [[...p('hill', -10, -4), 7], [...p('drift', 12, -13), 7], [...p('drift', 41, -15), 7], [...p('drift', 70, -13), 7], [...p('hedge', 10, -4), 7]], { edge: 'wall', surfaces: [{ from: 2, to: 4.3, kind: 'rough' }] })],
  pads: [{ u: u('hill', 14), d: 0 }, { u: u('hedge', 34), d: 3 }, { u: u('tape', 26), d: 0 }, { u: u('camp', -10), d: -3 }, { u: u('wave2', 14), d: 0 }],
  boxes: [{ u: u('brook', 10), n: 5 }, { u: u('hedge', -12), n: 4 }, { u: u('camp', 14), n: 5 }],
  buttons: [{ u: u('start', 40), n: 5, d: -2, drift: -2, step: 4 }, { u: u('pond', 20), n: 7, d: -4.5, step: 6 }, { u: u('ess1', 12), n: 4, d: 4, step: 5 }, { u: u('ess2', 14), n: 4, d: -4, step: 5 }, { u: u('drift', 16), n: 7, d: -4, step: 7 }, { u: u('fold', 16), n: 6, d: 4, step: 6 }, { u: u('wool', 16), n: 6, d: -4, step: 6 }, { path: 1, u: 2, n: 5, step: 7 }],
  hazards: [{ model: 'meadow.woolball', kind: 'move', r: 1.9, hit: 'bump', period: 6.4, rest: 0.08, pts: [p('camp', 38, -9, 1.8), p('camp', 38, 9, 1.8)] }],
};
