import type { TrackDef } from '../track.ts';
import { branch, evenly, L, lap, R, S } from './turtle.ts';

/** A wooden toy railway on the playroom rug: a figure of eight with a bridge, a castle of blocks and a cardboard tunnel. */
export const at = lap({ w: 14 }, [
  S('start', 92, { y: 0 }), L('jack', 40, 180, { y: 0 }), S('castle', 90, { y: 2, flex: true }), L('climb', 36, 58, { y: 7 }), S('bridge', 168, { y: 8, w: 13 }), R('domino', 44, 58, { y: 6 }), S('wedge', 30), L('robot1', 32, 70, { y: 3 }), S('robot', 66), R('robot2', 32, 70, { y: 1 }), S('drum', 20),
  R('marbles', 40, 112, { y: 0 }), L('blocks1', 30, 40), R('blocks2', 30, 80), L('blocks3', 30, 40), S('tunnel', 104, { flex: true }), R('home', 38, 68, { w: 14 }), L('swing1', 42, 42), R('swing2', 42, 42), S('last', 110, { y: 0, flex: true }),
]);
const u = at.at, p = at.place;
export const play: TrackDef = {
  id: 'play', name: 'Playroom Railway', place: 'The playroom rug', about: 'All aboard: over the bridge, through the castle, out of the tunnel.', laps: 3, floor: -7,
  road: {
    pts: at.pts, edge: 'wall', vergeWidth: 5,
    edges: [{ ...at.span('jack'), side: 'R', kind: 'verge' }, { ...at.span('robot', 'drum'), side: 'both', kind: 'verge' }, { ...at.span('marbles'), side: 'L', kind: 'verge' }, { ...at.span('swing1', 'swing2'), side: 'both', kind: 'verge' }],
    ramps: [at.ramp('bridge', -6, 9, 1.5)],
  },
  pads: [{ u: u('castle', 46), d: 0 }, { u: u('bridge', 40), d: 0 }, { u: u('drum', 10), d: 3 }, { u: u('tunnel', 20), d: -2 }, { u: u('last', 30), d: -3 }],
  boxes: [{ u: u('castle', 14), n: 5 }, { u: u('wedge', 12), n: 4 }, { u: u('tunnel', 12), n: 4 }, { u: u('last', 50), n: 5 }],
  buttons: [{ u: u('start', 50), n: 5, step: 4, d: -1, drift: -3 }, { u: u('jack', 24), n: 6, d: -4.5, step: 6 }, { u: u('climb', 8), n: 4, d: -4, step: 6 }, { u: u('bridge', 60), n: 6, d: 0, step: 5 }, { u: u('domino', 10), n: 5, d: 4, step: 6 }, { u: u('robot1', 8), n: 4, d: -4, step: 6 }, { u: u('marbles', 14), n: 7, d: 4, step: 7 }, { u: u('blocks2', 8), n: 4, d: 4, step: 6 }, { u: u('swing1', 6), n: 7, d: 3, drift: -6, step: 6 }],
  hazards: [
    // Pops up out of its hole on the short way round.
    { model: 'play.jack', kind: 'move', r: 1.8, hit: 'bump', period: 6, rest: 0.3, pts: [p('jack', 63, -4, -4.5), p('jack', 63, -4, 0.7)] },
    { model: 'play.robot', kind: 'move', r: 1.8, hit: 'bump', period: 9, rest: 0.1, pts: [p('robot', 26, -5.5, 1.8), p('robot', 26, 5.5, 1.8)] },
    // Rolls over the road and comes back below it.
    { model: 'play.ball', kind: 'move', r: 1.7, hit: 'spin', period: 7, loop: true, pts: evenly([p('last', 86, -13, 1.6), p('last', 86, 13, 1.6), p('last', 86, 13, -5.5), p('last', 86, -13, -5.5)], 24) },
  ],
};
