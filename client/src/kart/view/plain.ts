/** A simple dress for tracks whose theme is not made yet. */
import type { Theme } from './api.ts';
export const plain: Theme = {
  sets: [], look: { sky: ['#2f3350', '#55506e', '#8a7a78'], fog: { color: '#6a6078', near: 90, far: 520 }, sun: { dir: [0.45, 0.75, 0.4], color: '#ffe2b8', power: 2.6 }, above: '#8f9ac0', below: '#7a5a3c', soft: 0.75 },
  road: { kind: 'card', color: '#c49a6c', side: '#a87c4f', thick: 0.9, joints: 'card', jointEvery: 17, line: '#e8dcc4', kerb: { a: '#b3352b', b: '#ece2d0', kind: 'paint', every: 2.4, where: 'bends' }, verge: { kind: 'felt', color: '#5d7f3a' }, barrier: { profile: [[0, -0.9], [0.35, -0.9], [0.35, 1.7], [0, 1.7]], kind: 'card', color: '#b98d5e', arrows: true }, pillars: { kind: 'wood', color: '#8a5f38', every: 16, r: 0.7, ground: -8, min: 3 } },
  build(b) { b.ground('felt', '#56763a', { x: 60, y: -8, z: 30 }, 700, 700); },
};
