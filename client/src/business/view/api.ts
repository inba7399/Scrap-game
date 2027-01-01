/** Where the parts of the picture meet: session.ts uses the stage, the stage uses the models. */
import type { Group, Object3D } from 'three';
import type { BusinessSeat } from '../../../../shared/business/protocol.ts';
import type { GameState, Step } from '../../../../shared/business/types.ts';

/** view/stage.ts exports `class Stage implements TableApi`: the board with its figures. */
export interface TableApi {
  /** The board. The screens put it into their place (signal `stage`); it fills that place and follows its size. */ readonly element: HTMLElement;
  /** Loads and paints; f: 0..1. */ start(progress: (f: number) => void): Promise<void>;
  /** Puts everything where this state says, at once. null: no game, nothing is drawn. */ set(s: GameState | null, seats: readonly BusinessSeat[]): void;
  /** Shows one thing that happened and ends when it has been seen. Never rejects. speed as in the settings: 1 normal, 2 quick, 3 at once. */ play(step: Step, seats: readonly BusinessSeat[], speed: number): Promise<void>;
  /** Marks spaces, for example what belongs to an offer or can be built on. */ mark(squares: readonly number[], color?: string): void;
  /** A finger or the mouse on a space. */ onPick: ((square: number) => void) | null;
  /** At every step of a figure but the last one. */ onHop?: (() => void) | null;
  /** For tests. pictures: how many were drawn so far; a board on which nothing moves draws none. */ debug(): { draws: number; triangles: number; pictures: number; size: [number, number]; tier: string };
}

/* ---------- view/models.ts: every figure is built by code, no files ----------
 * 1 unit = width of a normal space of the lower row. y is up, +z looks at the viewer, a figure stands on y = 0 with its middle at x = z = 0. */
export type Mood = 'stand' | 'happy' | 'sad' | 'jail';
/** One player's figure. */
export interface Avatar {
  readonly node: Group; /** Top of the head. */ readonly height: number;
  /** phase: steps taken so far (1 = one foot forward), on: 0 stands ... 1 walks at full swing. Legs, arms, body; wheels of the rickshaw. */ walk(phase: number, on: number): void;
  /** t: seconds since it began. Small and friendly: breathing is not needed when nothing happens. */ mood(m: Mood, t: number): void;
}
export interface Jail { readonly node: Group; /** Figures inside are this much smaller, so that four fit and their faces are seen below the roof. */ readonly scale: number; /** 0 shut ... 1 open: the barred front swings to the side. */ door(open: number): void; /** Where prisoner 0..3 stands inside. */ place(k: number): { x: number; z: number } }
export interface Models {
  avatar(kind: string, color: string): Avatar;
  /** 1: a small house, 2: house with a shop, 3: house, shop and town house, 4: the hotel, clearly the biggest. Stands on 0.95 x 0.6. rise: 0..1 grows out of the ground with a little bounce (1 = finished). */ building(level: 1 | 2 | 3 | 4, tint: string): { readonly node: Group; rise(p: number): void };
  jail(): Jail;
  /** Small things that stand on spaces and corners. */ thing(kind: 'club' | 'rest' | 'salary' | 'gift' | 'moneybag' | 'bill' | 'question'): Object3D;
  /** 1 on +y, 2 on +z, 3 on +x, opposite sides add up to 7. Edge 1. */ die(): Object3D;
  /** Thickness along z, a rupee sign on both sides, diameter 1. */ coin(): Object3D;
}
