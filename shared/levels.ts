/** The courses. (0,0) is the lower left corner of the build grid; one unit is one cell. */
import type { PartId } from './catalog.ts';

/** How the renderer dresses a solid. The physics only sees the rectangle. */
export type Skin = 'deck' | 'beam' | 'tower' | 'shack' | 'container' | 'concrete' | 'boxcar' | 'hull' | 'furnace' | 'pipe';
export interface Solid { x: number; y: number; w: number; h: number; skin: Skin }
export interface FixedPart { type: PartId; gx: number; gy: number; o: number }
export interface LevelDef {
  id: string; name: string; blurb: string;
  w: number; h: number;
  /** Falling below this height ends the run. */ killY: number;
  liquid: 'sludge' | 'slag' | 'water' | 'track';
  /** Lower left corner of the start and goal areas. Nothing can be placed in them. */
  start: { x: number; y: number; w: number; h: number };
  goal: { x: number; y: number; w: number; h: number };
  solids: Solid[]; fixed: FixedPart[];
}

export const LEVELS: LevelDef[] = [
  {
    id: 'rustworks', name: 'Rustworks Yard', blurb: 'Decks, beams and a crooked shack over the sludge.',
    w: 54, h: 26, killY: -3, liquid: 'sludge',
    start: { x: 1, y: 7, w: 5, h: 4 }, goal: { x: 49, y: 13, w: 4, h: 4 },
    solids: [
      { x: 0, y: 6, w: 9, h: 1, skin: 'deck' }, { x: 9, y: 5, w: 3, h: 1, skin: 'beam' },
      { x: 14, y: 10, w: 7, h: 1, skin: 'deck' }, { x: 16, y: 3, w: 5, h: 1, skin: 'deck' },
      { x: 17, y: 17, w: 6, h: 1, skin: 'beam' }, { x: 38, y: 13, w: 3, h: 1, skin: 'deck' },
      { x: 41, y: 7, w: 5, h: 1, skin: 'deck' }, { x: 47, y: 12, w: 7, h: 1, skin: 'deck' },
      // the middle section
      { x: 25, y: 8, w: 5, h: 1, skin: 'deck' }, { x: 32, y: 11, w: 3, h: 1, skin: 'beam' }, { x: 29, y: 2, w: 6, h: 1, skin: 'deck' }, { x: 28, y: 16, w: 4, h: 1, skin: 'beam' },
    ],
    fixed: [{ type: 'ladder', gx: 21, gy: 8, o: 0 }],
  },
  {
    id: 'smelter', name: 'Smelter Row', blurb: 'Cold furnaces, hot slag. Do not look down.',
    w: 56, h: 24, killY: -2, liquid: 'slag',
    start: { x: 1, y: 8, w: 5, h: 4 }, goal: { x: 51, y: 8, w: 4, h: 4 },
    solids: [
      { x: 0, y: 7, w: 7, h: 1, skin: 'deck' }, { x: 14, y: 0, w: 4, h: 4, skin: 'furnace' },
      { x: 21, y: 0, w: 4, h: 12, skin: 'furnace' }, { x: 43, y: 0, w: 3, h: 3, skin: 'furnace' },
      { x: 12, y: 16, w: 5, h: 1, skin: 'beam' }, { x: 50, y: 7, w: 6, h: 1, skin: 'deck' },
      // the middle section
      { x: 31, y: 0, w: 4, h: 7, skin: 'furnace' }, { x: 36, y: 13, w: 5, h: 1, skin: 'beam' }, { x: 38, y: 0, w: 3, h: 4, skin: 'furnace' },
    ],
    fixed: [],
  },
  {
    id: 'shaft', name: 'Crane Shaft', blurb: 'The only way out is up.',
    w: 26, h: 46, killY: -3, liquid: 'sludge',
    start: { x: 2, y: 2, w: 5, h: 4 }, goal: { x: 19, y: 40, w: 4, h: 4 },
    solids: [
      { x: 0, y: 1, w: 12, h: 1, skin: 'deck' }, { x: -1, y: 0, w: 1, h: 46, skin: 'tower' }, { x: 26, y: 0, w: 1, h: 46, skin: 'tower' },
      { x: 17, y: 5, w: 6, h: 1, skin: 'beam' }, { x: 8, y: 9, w: 5, h: 1, skin: 'deck' }, { x: 0, y: 14, w: 4, h: 1, skin: 'beam' },
      { x: 14, y: 13, w: 1, h: 7, skin: 'tower' }, { x: 20, y: 17, w: 6, h: 1, skin: 'deck' }, { x: 4, y: 34, w: 6, h: 1, skin: 'deck' },
      { x: 17, y: 39, w: 9, h: 1, skin: 'deck' },
      // the middle section
      { x: 6, y: 21, w: 5, h: 1, skin: 'deck' }, { x: 1, y: 24, w: 3, h: 1, skin: 'beam' }, { x: 6, y: 26, w: 4, h: 1, skin: 'deck' }, { x: 12, y: 28, w: 2, h: 1, skin: 'beam' }, { x: 17, y: 30, w: 6, h: 1, skin: 'deck' }, { x: 12, y: 32, w: 2, h: 1, skin: 'beam' },
    ],
    fixed: [],
  },
  {
    id: 'freight', name: 'Night Freight', blurb: 'A long train that is not going anywhere.',
    w: 64, h: 22, killY: -1.5, liquid: 'track',
    start: { x: 1, y: 5, w: 5, h: 4 }, goal: { x: 59, y: 6, w: 4, h: 4 },
    solids: [
      { x: 0, y: 1, w: 8, h: 4, skin: 'boxcar' }, { x: 15, y: 1, w: 6, h: 3, skin: 'container' },
      { x: 28, y: 1, w: 6, h: 4, skin: 'boxcar' }, { x: 22, y: 10, w: 4, h: 1, skin: 'beam' }, { x: 17, y: 11, w: 1, h: 11, skin: 'tower' },
      { x: 57, y: 1, w: 7, h: 5, skin: 'boxcar' },
      // the middle section
      { x: 40, y: 1, w: 6, h: 3, skin: 'container' }, { x: 50, y: 2, w: 3, h: 1, skin: 'concrete' }, { x: 47, y: 9, w: 4, h: 1, skin: 'beam' },
    ],
    fixed: [],
  },
  {
    id: 'drydock', name: 'Drydock Nine', blurb: 'One ship, two halves, a lot of cold water.',
    w: 58, h: 26, killY: -2, liquid: 'water',
    start: { x: 1, y: 11, w: 5, h: 4 }, goal: { x: 52, y: 13, w: 4, h: 4 },
    solids: [
      { x: 0, y: 2, w: 8, h: 9, skin: 'hull' }, { x: 8, y: 2, w: 3, h: 4, skin: 'hull' },
      { x: 18, y: 5, w: 3, h: 1, skin: 'deck' }, { x: 22, y: 13, w: 1, h: 13, skin: 'tower' }, { x: 27, y: 10, w: 3, h: 1, skin: 'deck' },
      { x: 47, y: 2, w: 3, h: 4, skin: 'hull' }, { x: 50, y: 2, w: 8, h: 11, skin: 'hull' },
      // the middle section
      { x: 34, y: 7, w: 4, h: 1, skin: 'deck' }, { x: 42, y: 10, w: 3, h: 1, skin: 'deck' }, { x: 38, y: 15, w: 5, h: 1, skin: 'beam' },
    ],
    fixed: [],
  },
  {
    id: 'signal', name: 'Signal Hill', blurb: 'Climb the old mast and come down the other side.',
    w: 54, h: 30, killY: -3, liquid: 'sludge',
    start: { x: 1, y: 5, w: 5, h: 4 }, goal: { x: 49, y: 5, w: 4, h: 4 },
    solids: [
      { x: 0, y: 4, w: 8, h: 1, skin: 'concrete' }, { x: 18, y: 0, w: 4, h: 12, skin: 'tower' },
      { x: 11, y: 7, w: 4, h: 1, skin: 'deck' }, { x: 9, y: 11, w: 4, h: 1, skin: 'beam' }, { x: 16, y: 18, w: 8, h: 1, skin: 'deck' },
      { x: 26, y: 10, w: 4, h: 1, skin: 'deck' }, { x: 46, y: 4, w: 8, h: 1, skin: 'concrete' },
      // the middle section
      { x: 34, y: 0, w: 3, h: 9, skin: 'tower' }, { x: 33, y: 15, w: 5, h: 1, skin: 'deck' }, { x: 40, y: 6, w: 4, h: 1, skin: 'deck' },
    ],
    fixed: [],
  },
];
export const levelById = (id: string) => LEVELS.find((l) => l.id === id) ?? LEVELS[0]!;
