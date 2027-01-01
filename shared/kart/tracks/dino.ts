import type { TrackDef } from '../track.ts';
import { C, route, W, way } from './draw.ts';
import { light, pile, PROPS } from './rooms.ts';

/** Up the ramp onto the air hockey table, through the claw machine, down beside the dinosaur and around it, and out past the bowling lanes. */
export const at = route({ w: 13 }, [
  W('start', 56, { y: 0 }), C('ess1', -20, 155, 44, { w: 12 }), W('ess'), C('ess2', -70, 131, 44, { y: 5 }), W('climb', null, { w: 11, y: 29 }), C('hair1', -222, 131, 25.5, { y: 31.5, bank: 8 }), C('hair2', -222, 80, 25.5, { y: 33, bank: 8 }), W('hockey', null, { y: 33 }), C('east', 1, 80, 30, { y: 33 }), W('top', 6, { y: 33 }), W('lip', 3, { y: 33 }), W('fall', null, { h: [[7, 28.5], [18, 26.5]], y: 20 }), C('tail1', 1, -38, 28, { y: 13 }),
  W('tail', null, { y: 9 }), C('tail2', -100, -38, 28, { y: 5 }), W('leg'), C('head1', -100, -136, 30, { y: 2 }), W('jaw'), C('head2', 118, -136, 30), W('pins'), C('bulge1', 118, -58, 26, { bank: 0 }), W('cross'), C('bulge2', 174, -58, 26), W('lane'), C('bulge3', 174, 34, 26), W('back'), C('bulge4', 118, 34, 26, { y: 2, bank: 0 }), W('home1'), C('home', 118, 155, 36, { y: 0, w: 13 }), W('last', null, { y: 0 }),
]);
const u = at.at, p = at.place;
/** Between the legs of the dinosaur, under its belly. */
const legs = way(at, ['tail', 2], ['jaw', 56], { w: 6.5, kind: 'short', hidden: true, edge: 'wall' }, [C('a', -45, -38, 18), W('b', null, { h: [[22, 4.5]] }), C('c', -45, -136, 18)]);
/** Straight on over the big hole, where the road goes the long way around. Only a boost carries one across, and the arrows in the middle of the way in give it to who hits them. */
const leap = way(at, ['pins', 22], ['home1', 20], { w: 7.5, kind: 'short', boost: true, edge: 'wall' }, []);
const HOLE = 46; Object.assign(leap.def, { ramps: [{ ...leap.ramp(leap.names[0]!, 0, 9, 2.2), u: leap.u(HOLE) }], gaps: [{ from: leap.u(HOLE + 0.3), to: leap.u(HOLE + 17) }] });
/** Away from the dinosaur: straight on and around the old machines in the corner. */
const flee = way(at, ['tail2', 0], ['jaw', 6], { w: 8, kind: 'long', edge: 'wall' }, [C('a', -160, -38, 30), W('b'), C('c', -160, -136, 30)]);
export const ways = { legs, leap, flee };
const [nx, ny, nz] = p('leg', 22), [bx, by, bz] = p('lane', 20), strike = leap.spot(76);
PROPS.dino = [
  light('Small neon arrow on a post', legs.spot(34, -6.4), 'legs'),
  { id: 'fern', name: 'Big plastic ferns beside the pedestal', x: -36, z: -52, w: 12, d: 9, top: 22, use: 'hides the way between the legs; it goes past on the left of them', parts: [] },
  { id: 'old', name: 'Old machines with a sheet over them, in the middle of the long way', x: -131, z: -87, w: 26, d: 46, top: 60, use: 'hides how far the long way goes' },
  pile('d1', 'Crates of drinks, one on the other', p('climb', 30), 13, 13, 0, 1.6), pile('d2', 'Crates of drinks, one on the other', p('climb', 84), 13, 13, 0, 1.6), pile('d3', 'Crates of drinks, one on the other', p('hair1', 20), 12, 12, 45, 2.6), pile('d4', 'Crates of drinks, one on the other', p('hair2', 20), 12, 12, 45, 2.6), pile('d5', 'Crates of drinks, one on the other', p('east', 24), 13, 13, 45, 2.8), pile('d6', 'Crates of drinks, one on the other', p('fall', 30), 13, 13, 0, 2.6), pile('d7', 'Crates of drinks, one on the other', p('tail', 4), 10, 10, 0, 1),
];
export const dino: TrackDef = {
  id: 'dino', name: 'Dino Strike', world: 'arcade', place: 'The arcade', about: 'Something big and hungry stands beside the track.', laps: 2, floor: -7,
  road: { pts: at.pts, loops: at.loops, edge: 'wall', edges: [{ from: u('top', 0), to: u('fall', 24), side: 'both', kind: 'open' }, { from: u('jaw', 92), to: u('jaw', 128), side: 'both', kind: 'open' }], ramps: [at.ramp('fall', 0, 9, 1.7)], gaps: [at.gap('fall', 0, 7)] }, branches: [legs.def, leap.def, flee.def],
  pads: [{ u: u('climb', 20), d: 0 }, { u: u('hockey', 40), d: 2.5 }, { u: u('jaw', 72), d: -2.5 }, { path: 2, u: leap.u(30), d: 0 }, { u: u('lane', 6), d: 3 }, { u: u('last', 8), d: -3.5 }, { path: 1, u: legs.u(66), d: 0 }, { path: 3, u: flee.u(40), d: 0 }, { path: 3, u: flee.u(150), d: 0 }],
  boxes: [{ u: u('climb', 60), n: 4, gap: 2.3 }, { u: u('hockey', 82), n: 4, gap: 2.2 }, { u: u('tail', 26), n: 4, gap: 2.3 }, { u: u('jaw', 64), n: 4, gap: 2.3 }, { u: u('bulge2', 20), n: 4, gap: 2.3 }, { u: u('home1', 30), n: 4, gap: 2.3 }, { path: 3, u: flee.u(96), n: 3 }, { path: 3, u: flee.u(126), n: 3 }],
  buttons: [{ u: u('ess1', 2), n: 7, d: -3, drift: 6, step: 10 }, { u: u('hair1', 4), n: 10, d: 3.3, step: 8 }, { u: u('hockey', 52), n: 4, step: 6 }, { u: u('east', 6), n: 5, d: -3.3, step: 8 }, { u: u('leg', 4), n: 5, d: 3.3, step: 8 }, { u: u('jaw', 92), n: 7, d: -2, drift: 4, step: 6 }, { u: u('head2', 6), n: 5, d: 3.3, step: 8 }, { u: u('bulge3', 4), n: 5, d: 3.3, step: 8 }, { u: u('home', 6), n: 6, d: 3.6, step: 8 }, { path: 1, u: legs.u(6), n: 4, step: 8 }, { path: 1, u: legs.u(40), n: 8, step: 8 }, { path: 2, u: leap.u(68), n: 6, step: 8 }, { path: 3, u: flee.u(48), n: 14, step: 11 }],
  // The dinosaur snaps at the road beside it, the claw swings in its glass cabin, and a ball as big as a car rolls over the lanes.
  hazards: [{ model: 'arcade.rex', kind: 'head', r: 2.4, hit: 'squash', period: 5.2, x: nx + 1.5, y: ny, z: nz, from: [-64, 50, nz + 4] }, { model: 'arcade.claw', r: 1.8, hit: 'bump', period: 4.6, ...at.swing('hockey', 136, { len: 27, amp: 11, up: 2 }) },
    { model: 'arcade.bowl', kind: 'roll', r: 2.2, hit: 'spin', period: 5.6, part: 0.66, pts: [[bx + 44, -2, bz], [bx + 7.4, -2, bz], [bx + 6.2, by + 1.1, bz], [bx + 4.6, by + 0.1, bz], [bx - 4.6, by + 0.1, bz], [bx - 6.2, by + 1.1, bz], [bx - 7.4, -2, bz], [bx - 34, -2, bz]] }, { model: 'arcade.pins', kind: 'pins', r: 3, hit: 'bump', period: 1, x: strike[0], y: strike[1], z: strike[2], yaw: 0 }],
};
