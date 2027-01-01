/** A piece of orange track in front of the blurred room: where a car is shown, in the menu, on the winners' stand and in the lab. */
import * as THREE from 'three';
import type { Look } from './api.ts';
import { solid } from './build.ts';
import { boxShape, join, type Piece } from './geo.ts';
import { backdrop, lin } from './gl.ts';
import { slab } from './road.ts';

/** The light of the menu: a warm lamp in front, a large window behind on the left, a bluish glow from the right. */
export const SHOW: Look = {
  sky: ['#cfe3f2', '#eef2ea', '#a8bf8c'], fog: { color: '#8a94a2', near: 900, far: 2000 }, sun: { dir: [0.5, 0.78, 0.55], color: '#ffe6c2', power: 2.7 }, above: '#a8b6cc', below: '#a8704a', soft: 1.0,
  room: { x: [-60, 60], y: [-26, 60], z: [-60, 60], floor: '#7a5236', wall: '#5f7c96', ceiling: '#cdd3d8', stuff: { color: '#4a3528', height: 6 }, lights: [{ on: '-z', at: [-22, 24], size: [34, 34], color: '#fff6e2', power: 7, soft: 2 }, { on: 'top', at: [4, 12], size: [44, 18], color: '#fff4e0', power: 4, soft: 6 }, { on: '+x', at: [-10, 14], size: [40, 18], color: '#ffd9a0', power: 3, soft: 8 }, { on: '-x', at: [20, 20], size: [26, 30], color: '#bcd8f4', power: 3, soft: 6 }, { on: '+z', at: [0, 20], size: [60, 30], color: '#dfe6ee', power: 1.6, soft: 14 }] },
};
export const sky = (l: Look, room: boolean) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), backdrop([lin(l.sky[0]), lin(l.sky[1]), lin(l.sky[2])], l.leaf ? lin(l.leaf) : null, room)); m.frustumCulled = false; m.renderOrder = -10; m.userData.skip = true; return m; };
/** blocks: steps for the winners, as [x, height]. */
export function stand(length = 46, half = 5, blocks: [number, number][] = []): THREE.Group {
  const g = new THREE.Group(), p: Piece[] = slab(length, half, {}, -7); for (const [x, h] of blocks) p.push({ shape: boxShape('plastic', '#1f5fd0', 3, h, 3.6, 0.12), m: new THREE.Matrix4().makeTranslation(x, 0, 0) }, { shape: boxShape('track', '#e65e2a', 3.16, 0.24, 3.76, 0.08), m: new THREE.Matrix4().makeTranslation(x, h - 0.1, 0) });
  g.add(new THREE.Mesh(join(p, false), solid)); return g;
}
