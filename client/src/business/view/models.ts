/** Every figure of the 3D picture, built by code: people, buildings, the jail, small things, dice and coins. All share one material (`toy`), without textures, so still ones can be melted together. */
import * as THREE from 'three';
import type { Avatar, Jail, Models } from './api.ts';
import { Clay, toy } from './models/clay.ts';
import { AUTO, auto, autoMoves, ELEPHANT, elephant, elephantMoves } from './models/creatures.ts';
import { building, CAGE, jailBody, jailDoor } from './models/houses.ts';
import { boy, cap, girl, glasses } from './models/people.ts';
import { figure, people, PERSON, type Joint, type Moves } from './models/rig.ts';
import { coin, die, THINGS } from './models/things.ts';
export { toy } from './models/clay.ts';
export { ground, light, SUN, type Light } from './models/light.ts';

/** How many corners round things get: 0.75 is enough on phones, 2 is for big pictures (only the lab needs them). */ export const FINE = 0.88; let fine = FINE; export const setFine = (k: number) => { if (k !== fine) { fine = k; made.clear(); } };
const made = new Map<string, THREE.BufferGeometry>();
/** Built once, shared by all that look the same. */
export const shape = (key: string, f: (c: Clay) => void, bones = false) => { let g = made.get(key); if (!g) { const c = new Clay(fine); f(c); g = c.build(bones); made.set(key, g); } return g; };
const mesh = (g: THREE.BufferGeometry) => { const m = new THREE.Mesh(g, toy); m.castShadow = m.receiveShadow = true; return m; };

/** Places of one, two and three houses: x and z. */ const YARD: readonly (readonly (readonly [number, number])[])[] = [[[0, 0]], [[-0.3, 0], [0.3, 0]], [[0, -0.52], [-0.31, 0.06], [0.31, 0.06]]];

const AVATARS: Record<string, { make: (c: Clay, color: string) => void; joints: readonly Joint[]; moves: Moves; height: number }> = {
  boy: { make: boy, joints: PERSON, moves: people(0), height: 1.16 }, cap: { make: cap, joints: PERSON, moves: people(0), height: 1.17 }, girl: { make: girl, joints: PERSON, moves: people(1), height: 1.14 }, glasses: { make: glasses, joints: PERSON, moves: people(0), height: 1.14 },
  auto: { make: auto, joints: AUTO, moves: autoMoves, height: 1 }, elephant: { make: elephant, joints: ELEPHANT, moves: elephantMoves, height: 1 },
};
export const models: Models = {
  avatar(kind, color): Avatar { const k = kind in AVATARS ? kind : 'boy', a = AVATARS[k]!; return figure(shape(k + color, (c) => a.make(c, color), true), a.joints, a.height, a.moves); },
  building(level, tint) {
    // One, two or three equal houses, so that one can count them; 4 is the hotel. They come up one after the other, shoot up a little too high, then settle; while one is low it is wide.
    const node = new THREE.Group(), all = (level > 3 ? [[0, 0]] : YARD[level - 1]!).map(([x, z]) => { const m = mesh(shape(`house${level > 3 ? 4 : 1}${tint}`, (c) => building(c, level > 3 ? 4 : 1, tint))); m.position.set(x!, 0, z!); node.add(m); return m; });
    const rise = (p: number) => all.forEach((m, i) => { const t = Math.min(1, Math.max(0, p * (1 + 0.35 * (all.length - 1)) - i * 0.35)), y = t >= 1 ? 1 : 1 - Math.cos(t * Math.PI * 2) * (1 - t) ** 2, w = t >= 1 ? 1 : Math.min(1, 0.3 + t * 3.5) * (1 + (1 - y) * 0.16); m.scale.set(w, Math.max(0.001, y), w); m.visible = t > 0; }); rise(1); return { node, rise };
  },
  jail(): Jail {
    const node = new THREE.Group(), door = mesh(shape('jailDoor', jailDoor)); node.add(mesh(shape('jail', jailBody)), door); door.position.set(-CAGE.gap * 2, 0, CAGE.d);
    const at = [[0, 0.05], [-0.42, 0.03], [0.42, 0.03], [0.21, -0.18]] as const; return { node, scale: CAGE.scale, door(open) { door.rotation.y = -open * 2.4; }, place(k) { const p = at[k % 4]!; return { x: p[0], z: p[1] }; } };
  },
  thing(kind) { return mesh(shape(kind, THINGS[kind])); },
  die() { return mesh(shape('die', die)); },
  coin() { return mesh(shape('coin', coin)); },
};
