import type { TrackDef } from '../track.ts';
import { evenly, L, lap, R, S } from './turtle.ts';

/** Flat out over the keys, around the dancers of the music box, over a sheet of music into the piano and down along its strings. */
export const at = lap({ yaw: 90, w: 14 }, [
  S('start', 160, { y: 0 }), L('cheek', 32, 100, { y: 3, w: 13 }), S('felts', 60), R('hammer1', 38, 36), L('hammer2', 38, 72), R('hammer3', 38, 36), S('rest', 44, { y: 5 }), R('turn', 30, 90, { y: 6 }), L('dancers', 38, 190, { y: 8, w: 14, bank: 3 }), S('sheet', 100, { y: 12, w: 11, flex: true }), S('leap', 46, { y: 10, w: 12 }), L('plate1', 46, 30, { y: 9 }), R('plate2', 34, 100, { y: 8 }), L('forks', 34, 140, { y: 8, w: 13 }),
  S('strings', 120, { y: 2, flex: true }), L('bells1', 28, 60), R('bells2', 28, 60, { y: 0 }), S('rim', 20), L('home', 32, 90, { w: 14 }), S('last', 40, { y: 0, flex: true }),
]);
const u = at.at, p = at.place, ring = evenly(Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * 2 * Math.PI; return p('dancers', 63 + Math.sin(a) * 4.6, 4.4 + Math.cos(a) * 4.6, 1.4); }), 16);
export const piano: TrackDef = {
  id: 'piano', name: 'Piano Parlor', place: 'The grand piano', about: 'Fortissimo over the keys, then in among the strings.', laps: 3, floor: -7,
  road: {
    pts: at.pts, edge: 'wall', vergeWidth: 5,
    edges: [{ from: u('sheet', 14), to: u('leap', 30), side: 'both', kind: 'open' }, { ...at.span('dancers'), side: 'R', kind: 'verge', width: 4 }, { ...at.span('bells1', 'bells2'), side: 'both', kind: 'verge', width: 4 }],
    ramps: [at.ramp('leap', 12, 8, 2.1)], gaps: [at.gap('leap', 12, 8)],
  },
  pads: [{ u: u('start', 100), d: -3 }, { u: u('start', 100), d: 3 }, { u: u('sheet', 30), d: 0 }, { u: u('strings', 24), d: 3 }, { u: u('strings', -12), d: 0 }, { u: u('rim', 8), d: 0 }],
  boxes: [{ u: u('felts', 20), n: 4 }, { u: u('sheet', 12), n: 4 }, { u: u('strings', 42), n: 5 }],
  buttons: [{ u: u('start', 56), n: 8, step: 4, d: -4, drift: 8 }, { u: u('cheek', 12), n: 5, d: -4, step: 6 }, { u: u('hammer2', 10), n: 5, d: -4, step: 7 }, { u: u('turn', 10), n: 4, d: 4, step: 6 }, { u: u('dancers', 20), n: 8, d: -4.6, step: 6 }, { u: u('leap', 24), n: 4, step: 4 }, { u: u('forks', 14), n: 6, d: -4, step: 6 }, { u: u('bells1', 8), n: 3, d: -4, step: 6 }, { u: u('bells2', 8), n: 3, d: 4, step: 6 }],
  hazards: [
    { model: 'piano.dancer', kind: 'move', r: 1.4, hit: 'spin', period: 6, loop: true, pts: ring }, { model: 'piano.dancer', kind: 'move', r: 1.4, hit: 'spin', period: 6, phase: 0.5, loop: true, pts: ring },
    { model: 'piano.bell', r: 1.8, hit: 'bump', period: 4.4, ...at.swing('strings', 92, { len: 14, amp: 34, up: 1.7 }) },
  ],
};
