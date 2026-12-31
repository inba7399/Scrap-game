/** Colours and scenery of each course. Same ink, same scrapyard, another hour of the night. */
import type { Palette } from './gl.ts';
/** [model, x, y, z, turn, scale] */
export type Prop = [string, number, number, number, number?, (number | [number, number, number])?];
export interface Lamp { x: number; y: number; z: number; r: number; c: string; k?: number }
export interface Theme { p: Palette; ground: number; props: Prop[]; lamps: Lamp[]; heaps: number; far: number }

const WARM = '#ffb347', TEAL = '#49e6dd', RED = '#ff4a38', GREEN = '#58ff7a';
const base: Palette = { skyTop: '#28386b', skyLow: '#6d5a94', cloud: '#5a6a9c', fog: '#3a4775', mist: '#3f6aa0', key: '#f3e6cf', shade: '#4d5580', liquid: '#1d3550', liquid2: '#2f6a86', moon: 0 };

export const THEMES: Record<string, Theme> = {
  rustworks: {
    p: base, ground: -3, heaps: 7, far: 1,
    props: [
      ['startgate', 2.2, 7, 0.3], ['goalgate', 51, 13, 0], ['railing', 6.6, 7, 2.3], ['sheet', 0.3, 7, 1.2, 0.2], ['shack_a', 17.3, 11, 0.3], ['shack_b', 18.8, 4, 0.3], ['crt', 14.8, 11, 1.7, 0.3], ['railing', 39, 14, 2.3], ['railing', 42, 8, 2.3], ['barrels3', 53.2, 13, 2, 0.4], ['vent', 45, 8, 2],
      ['crane_mast', 22.5, -3, 5.5], ['crane_mast', 22.5, 3, 5.5], ['crane_mast', 22.5, 9, 5.5], ['crane_mast', 22.5, 15, 5.5], ['crane_head', 22.5, 21, 5.5, Math.PI], ['crane_jib', 21.5, 22.1, 5.5, Math.PI], ['container', 48, 1, 5, 0.12], ['pipe_mouth', 12, -1, 4, 0.4], ['pipe_4', 13, 0.4, 5.4], ['pipe_elbow', 10, -1, 3.5],
      ['cable_a', 9, 5.2, 0.8], ['cable_b', 14, 10, 1.1], ['cable_a', 41.6, 7, 1], ['cable_b', 47.5, 12, 1], ['carwreck', 43, -2, 5, 0.6], ['crts', -3, -2.4, 5, 0.3], ['junk_a', 6, -2.6, 4.5], ['junk_b', 39, -2.6, 6],
      ['railing', 26.4, 9, 2.3], ['barrel', 29.4, 9, 1.8], ['shack_b', 31, 3, 0.4], ['crate', 34.2, 3, 1.8], ['cable_b', 25.6, 8, 1], ['cable_a', 32.4, 11, 0.9], ['tyres', 27, -2.6, 4], ['junk_a', 33, -2.6, 5], ['chimney', 31, -3, 10],
    ],
    lamps: [{ x: 2.2, y: 11.4, z: 3, r: 7, c: WARM, k: 1.1 }, { x: 51, y: 18, z: 3, r: 8, c: WARM, k: 1.2 }, { x: 15, y: 12, z: 3, r: 5.5, c: TEAL, k: 1 }, { x: 20, y: 5, z: 4, r: 6, c: WARM, k: 0.6 }, { x: 12, y: 0, z: 3, r: 8, c: TEAL, k: 0.5 }, { x: 27.5, y: 11, z: 3, r: 6.5, c: WARM, k: 0.9 }, { x: 32, y: 5, z: 4, r: 6, c: TEAL, k: 0.7 }],
  },
  smelter: {
    p: { ...base, skyTop: '#2b2447', skyLow: '#a4503f', cloud: '#6b3f55', fog: '#5a3550', mist: '#b3492a', key: '#ffe0bd', shade: '#5b4364', liquid: '#8e2410', liquid2: '#ffa02e' }, ground: -2, heaps: 3, far: 1,
    props: [
      ['startgate', 2.2, 8, 0.3], ['goalgate', 53, 8, 0], ['chimney', 10.5, -2, 9], ['chimney', 41, -2, 11, 0.4, 1.2], ['chimney', 48, -2, 8, 1, 0.9], ['crane_mast', 17.5, -2, 6], ['crane_mast', 17.5, 4, 6], ['crane_mast', 17.5, 10, 6], ['crane_head', 17.5, 16, 6], ['crane_jib', 18.5, 17.1, 6], ['crane_jib', 16.5, 17.1, 6, Math.PI], ['ladle', 26.5, 11.7, 6], ['ladle', 8.5, 11.7, 6], ['railing', 5.2, 8, 2.3], ['railing', 50.3, 8, 2.3], ['pipe_4', 7, 3, 4], ['pipe_4', 3, 3, 4], ['pipe_4', 50, 2.5, 4], ['pipe_elbow', 11, 3, 4], ['cable_b', 1.5, 7, 1], ['cable_a', 51, 7, 1], ['shack_b', 23, 12, 0.4], ['barrel', 55, 8, 1.8], ['vent', 15.5, 4, 1.8],
      ['chimney', 29, -2, 10, 0.7], ['vent', 33.6, 7, 1.8], ['barrel', 31.8, 7, 1.8], ['pipe_4', 36, 2.5, 4.4], ['ladle', 38.5, 17, 6],
    ],
    lamps: [{ x: 2.2, y: 12.4, z: 3, r: 7, c: WARM, k: 1 }, { x: 53, y: 13, z: 3, r: 8, c: WARM, k: 1.1 }, { x: 11, y: -2, z: 1, r: 11, c: '#ff7a2a', k: 1.2 }, { x: 20, y: -2, z: 2, r: 10, c: '#ff7a2a', k: 1 }, { x: 47, y: -2, z: 1, r: 11, c: '#ff7a2a', k: 1.2 }, { x: 26.5, y: 14, z: 3, r: 6, c: '#ff9a3a', k: 0.9 }, { x: 36, y: 5, z: 3, r: 7, c: '#ff7a2a', k: 0.9 }],
  },
  shaft: {
    p: { ...base, skyTop: '#1f3f5c', skyLow: '#4c7f8c', cloud: '#3f7186', fog: '#2f5468', mist: '#2f7f83', key: '#eef0dc', shade: '#425e78' }, ground: -3, heaps: 4, far: 1,
    props: [
      ['startgate', 3.6, 2, 0.3], ['goalgate', 21, 40, 0], ['crane_mast', 13, -3, 6], ['crane_mast', 13, 3, 6], ['crane_mast', 13, 9, 6], ['crane_mast', 13, 15, 6], ['crane_mast', 13, 33, 6], ['crane_head', 13, 39, 6], ['crane_jib', 14, 40.1, 6], ['shack_b', 7, 35, 0.4], ['container', 8, 10, 3.8], ['crt', 1.5, 15, 1.6], ['railing', 21, 18, 2.3], ['cable_a', 0.5, 13.8, 1], ['cable_b', 18, 39, 1], ['cable_a', 9, 9, 1], ['barrels3', 24.4, 18, 1.8], ['lamp', 23.5, 40, 1.7], ['junk_a', 18, -2.8, 4], ['vent', 10, 2, 1.8], ['antenna', 24.5, 40, 2],
      ['crane_mast', 13, 21, 6], ['crane_mast', 13, 27, 6], ['crts', 8, 22, 1.7], ['railing', 19, 31, 2.3], ['barrel', 22.2, 31, 1.8], ['cable_a', 1.6, 24, 1], ['cable_b', 7, 26, 1], ['vent', 8.8, 27, 1.7],
    ],
    lamps: [{ x: 3.6, y: 6.4, z: 3, r: 7, c: WARM, k: 1.1 }, { x: 21, y: 45, z: 3, r: 8, c: WARM, k: 1.2 }, { x: 2, y: 16, z: 3, r: 6, c: TEAL, k: 1 }, { x: 22, y: 19, z: 3, r: 7, c: WARM, k: 0.8 }, { x: 7, y: 37, z: 3, r: 7, c: WARM, k: 0.8 }, { x: 19, y: 7, z: 3, r: 6, c: TEAL, k: 0.6 }, { x: 8, y: 24, z: 3, r: 6.5, c: TEAL, k: 0.8 }, { x: 20, y: 32.5, z: 3, r: 7, c: WARM, k: 0.8 }],
  },
  freight: {
    p: { ...base, skyTop: '#1c2450', skyLow: '#46508c', cloud: '#4a5590', fog: '#2f3a6b', mist: '#46609c', key: '#e6e9f2', shade: '#454f82', moon: 1, liquid: '#262a45', liquid2: '#323858' }, ground: -1.4, heaps: 4, far: 1,
    props: [
      ['startgate', 2.2, 5, 0.3], ['goalgate', 61, 6, 0], ['loco', 60.6, -1.4, 6.5], ['signalmast', 12, -1.4, 2.6], ['signalmast', 25, -1.4, 3], ['signalmast', 54.5, -1.4, 2.6], ['shack_b', 24, -1.4, 6], ['shack_a', 10.5, -1.4, 8], ['crane_mast', 31, -1.4, 7], ['crane_mast', 31, 4.6, 7], ['crane_mast', 31, 10.6, 7], ['crane_head', 31, 16.6, 7, Math.PI], ['crane_jib', 30, 17.7, 7, Math.PI], ['tyres', 14, -1.4, 3], ['crate', 18.5, 4, 1.8], ['barrel', 30, 5, 1.8], ['cable_b', 22, 10, 0.8], ['cable_b', 9, -0.5, 3], ['carwreck', 53, -1.4, 5, 0.5],
      ...Array.from({ length: 19 }, (_, i): Prop => ['rail_4', -4 + i * 4, -1.05, 0.4]), ...Array.from({ length: 19 }, (_, i): Prop => ['rail_4', -4 + i * 4, -1.05, 6.5]),
      ['signalmast', 37.4, -1.4, 2.8], ['tyres', 48, -1.4, 3], ['shack_a', 47, -1.4, 8], ['crate', 44, 4, 1.8], ['cable_b', 47.6, 9, 0.8], ['junk_b', 42, -1.4, 6],
    ],
    lamps: [{ x: 2.2, y: 9.4, z: 3, r: 7, c: WARM, k: 1.1 }, { x: 61, y: 11, z: 3, r: 8, c: WARM, k: 1.1 }, { x: 12, y: 3, z: 3, r: 5, c: RED, k: 0.9 }, { x: 25, y: 3, z: 3, r: 5, c: GREEN, k: 0.8 }, { x: 24, y: 1, z: 5, r: 7, c: WARM, k: 0.7 }, { x: 54, y: 3, z: 3, r: 5, c: RED, k: 0.8 }, { x: 38, y: 3, z: 3, r: 5, c: GREEN, k: 0.8 }, { x: 48, y: 1.5, z: 5, r: 7, c: WARM, k: 0.8 }],
  },
  drydock: {
    p: { ...base, skyTop: '#234a63', skyLow: '#8aa3a8', cloud: '#6d92a0', fog: '#4a7388', mist: '#5b98a8', key: '#f1efe2', shade: '#4a6480', liquid: '#15465c', liquid2: '#3d93a3' }, ground: -2, heaps: 0, far: 0.7,
    props: [
      ['startgate', 2.2, 11, 0.3], ['goalgate', 54, 13, 0], ['shipbow', 63, -2, 6, 0], ['crane_mast', 14, -2, 6], ['crane_mast', 14, 4, 6], ['crane_mast', 14, 10, 6], ['crane_head', 14, 16, 6], ['crane_jib', 15, 17.1, 6], ['crane_mast', 31, -2, 8], ['crane_mast', 31, 4, 8], ['crane_mast', 31, 10, 8], ['crane_mast', 31, 16, 8], ['crane_head', 31, 22, 8, Math.PI], ['buoy', 15, -1.3, 2], ['buoy', 25, -1.3, 3.4, 0.4, 0.8], ['shack_b', 5, 11, 0.6], ['radar', 56.6, 13, 4, 0.4, 0.8], ['railing', 6, 11, 2.3], ['railing', 50.4, 13, 2.3], ['cable_b', 21, 5, 1], ['container', 24, -1.2, 7, 0.3], ['barrels3', 9.4, 6, 1.8], ['lamp', 28.5, 11, 1.7],
      ['buoy', 32.4, -1.3, 2.4], ['buoy', 44, -1.3, 3, 0.5, 0.9], ['container', 37.5, -1.2, 7, -0.2], ['railing', 35.6, 8, 2.3], ['lamp', 43.8, 11, 1.7], ['cable_a', 34.4, 7, 1],
    ],
    lamps: [{ x: 2.2, y: 15.4, z: 3, r: 7, c: WARM, k: 1.1 }, { x: 54, y: 18, z: 3, r: 8, c: WARM, k: 1.1 }, { x: 19.5, y: 7, z: 3, r: 6, c: TEAL, k: 0.7 }, { x: 28.5, y: 12.5, z: 3, r: 6, c: WARM, k: 0.9 }, { x: 15, y: 0, z: 3, r: 6, c: RED, k: 0.6 }, { x: 36, y: 9.6, z: 3, r: 6, c: TEAL, k: 0.8 }, { x: 43.5, y: 13, z: 3, r: 6, c: WARM, k: 0.8 }],
  },
  signal: {
    p: { ...base, skyTop: '#3a2f63', skyLow: '#b0688a', cloud: '#8a5a8c', fog: '#5b4a7d', mist: '#7a5fa0', key: '#ffe6d2', shade: '#5a4f82' }, ground: -3, heaps: 6, far: 1,
    props: [
      ['startgate', 2.2, 5, 0.3], ['goalgate', 51, 5, 0], ['radar', 20, 19, 3.6, 0.3, 1.1], ['antenna', 17, 19, 2], ['antenna', 23, 19, 2.2, 0.5, 1.3], ['shack_a', 28, -3, 7], ['shack_b', 13, 8, 0.4], ['crts', 10, 12, 1.7], ['signalmast', 9.5, -2.6, 4], ['radar', 48, -1, 9, -0.6, 1.4], ['cable_b', 12, 7, 1], ['cable_b', 9, 11, 1], ['cable_a', 26, 10, 1], ['railing', 27, 11, 2.3], ['railing', 6, 5, 2.3], ['vent', 29, 11, 1.8], ['barrel', 53.3, 5, 1.8], ['lamp', 22.8, 19, 1.7], ['carwreck', 15, -2.6, 4, 0.4], ['tyres', 26, -2.8, 3],
      ['antenna', 36.6, 16, 2], ['crts', 34.2, 16, 1.7], ['cable_b', 40.4, 6, 1], ['barrels3', 42.8, 7, 1.8, 0.4], ['signalmast', 39, -2.6, 4], ['shack_b', 41, -3, 7], ['junk_a', 32, -2.8, 4],
    ],
    lamps: [{ x: 2.2, y: 9.4, z: 3, r: 7, c: WARM, k: 1.1 }, { x: 51, y: 10, z: 3, r: 8, c: WARM, k: 1.1 }, { x: 10, y: 13.5, z: 3, r: 6, c: TEAL, k: 1 }, { x: 22, y: 21, z: 3, r: 7, c: RED, k: 0.8 }, { x: 28, y: 13, z: 3, r: 6, c: WARM, k: 0.7 }, { x: 35.5, y: 17.5, z: 3, r: 6.5, c: TEAL, k: 0.9 }, { x: 42, y: 9, z: 3, r: 6, c: WARM, k: 0.7 }],
  },
  /** Where everybody waits. */
  lobby: {
    p: base, ground: -3, heaps: 6, far: 1,
    props: [['startgate', 2, 1, 0.3], ['shack_a', 11.6, 1, 0.9], ['crt', 7, 1, 2, 0.3], ['barrels3', 14.6, 1, 2.2, 0.4], ['lamp', 5, 1, 2.2], ['railing', 13, 1, 2.3], ['crane_mast', 18, -3, 6], ['crane_mast', 18, 3, 6], ['crane_mast', 18, 9, 6], ['crane_head', 18, 15, 6, Math.PI], ['crane_jib', 17, 16.1, 6, Math.PI], ['cable_b', 1, 0, 1], ['cable_b', 8, 0, 1], ['junk_a', -4, -2.4, 4], ['junk_b', 21, -2.4, 5], ['container', -4, -1, 7, 0.2]],
    lamps: [{ x: 2, y: 5.6, z: 3.6, r: 8, c: WARM, k: 1.1 }, { x: 7, y: 2.4, z: 3, r: 5, c: TEAL, k: 0.9 }, { x: 11, y: 4, z: 5, r: 9, c: WARM, k: 0.8 }],
  },
};
