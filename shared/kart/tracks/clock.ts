import type { TrackDef } from '../track.ts';
import { branch, L, lap, R, S, straight } from './turtle.ts';

/** An open tool chest full of clockwork: past a pendulum, up a watch spring, out over it on a bridge, down through the gears. */
export const at = lap({ x: 18, yaw: 90, w: 13 }, [
  S('start', 72, { y: 0 }), L('corner', 34, 76), S('pendulum', 78, { y: 0 }), L('coil1', 46, 90, { w: 12.5, y: 1 }), L('coil2', 40, 90), L('coil3', 34, 90), L('coil4', 28, 90, { y: 9 }), S('bridge', 92, { y: 11, w: 11, flex: true }),
  L('lid', 34, 124, { y: 10, w: 12 }), S('shelf', 170, { y: 7, flex: true }), R('tweezer', 40, 50, { y: 6 }), L('drop', 32, 120, { y: 4 }), S('tray', 16, { bank: 0 }), R('gear1', 27, 64, { y: 3, bank: 0 }), L('gear2', 27, 128), R('gear3', 27, 64, { y: 0, bank: 0 }), S('jewels', 24, { flex: true, bank: 0 }), L('home', 32, 90, { w: 13 }), S('rim', 8), R('key1', 27, 46), L('key2', 27, 92), R('key3', 27, 46), S('last', 50, { y: 0, flex: true }),
]);
const u = at.at, p = at.place;
export const clock: TrackDef = {
  id: 'clock', name: "Clockmaker's Workbench", place: 'The old tool chest', about: 'Round and round the watch spring, and mind the pendulum.', laps: 3, floor: -7,
  road: {
    pts: at.pts, edge: 'wall', vergeWidth: 4,
    edges: [{ from: u('bridge', 16), to: u('bridge', -10), side: 'both', kind: 'open' }, { from: u('shelf', 20), to: u('shelf', -8), side: 'both', kind: 'open' }, { ...at.span('gear2'), side: 'R', kind: 'verge' }],
    ramps: [at.ramp('shelf', 50, 8, 2.1)], gaps: [at.gap('shelf', 50, 7.5)],
  },
  // The hand of a big clock lies over the gears: straight on, but no wider than it looks. A rim on its first half: who only missed the bend does not fall at once.
  branches: [branch(at, at.knot('tray', 2), at.knot('jewels', 14), 6, straight(p('tray', 13, -0.5), p('jewels', 3, -0.5), 6, [0, 0.4, 0.2, -0.2, -0.45, 0]), { edge: 'open', edges: [{ from: 0, to: 4.2, side: 'both', kind: 'wall' }] })],
  pads: [{ u: u('pendulum', 20), d: 3.5 }, { u: u('coil2', 20), d: -3 }, { u: u('coil3', 20), d: -3 }, { u: u('bridge', 24), d: 0 }, { u: u('shelf', 24), d: 0 }, { path: 1, u: 2.6, d: 0 }, { u: u('key2', 22), d: -3 }],
  boxes: [{ u: u('pendulum', 34), n: 4 }, { u: u('bridge', 56), n: 4 }, { u: u('drop', 34), n: 4 }, { u: u('jewels', -4), n: 4 }],
  buttons: [{ u: u('start', 46), n: 5, step: 4, d: 0, drift: -4 }, { u: u('coil1', 14), n: 4, d: -4, step: 7 }, { u: u('coil2', 36), n: 3, d: -4, step: 7 }, { u: u('coil4', 10), n: 5, d: -3.5, step: 6 }, { u: u('lid', 14), n: 7, d: -4, step: 6 }, { u: u('shelf', 64), n: 5, step: 4 }, { u: u('gear2', 14), n: 5, d: -4, step: 7 }, { u: u('key2', 10), n: 4, d: -4, step: 6 }, { path: 1, u: 1.2, n: 6, step: 12 }],
  hazards: [
    { model: 'clock.pendulum', r: 2.1, hit: 'bump', period: 4.4, ...at.swing('pendulum', 58, { len: 18, amp: 28, up: 2 }) },
    { model: 'clock.plumb', r: 1.4, hit: 'spin', period: 3.4, ...at.swing('shelf', 112, { len: 12, amp: 34, up: 1.4 }) },
  ],
};
