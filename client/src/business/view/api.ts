/** How the table is used by the rest of the game (session.ts) and what the painter draws for it. */
import type { BusinessSeat } from '../../../../shared/business/protocol.ts';
import type { GameState, Step } from '../../../../shared/business/types.ts';

/** view/table.ts exports `class Table implements TableApi`. */
export interface TableApi {
  /** Loads models and paints the board; f: 0..1. */ start(canvas: HTMLCanvasElement, progress: (f: number) => void): Promise<void>;
  /** Puts everything where this state says, at once. null: the empty table behind the title and the lobby. */ set(s: GameState | null, seats: readonly BusinessSeat[]): void;
  /** Shows one thing that happened and ends when it has been seen. Never rejects. speed as in the settings: 1 normal, 2 quick, 3 at once. */ play(step: Step, seats: readonly BusinessSeat[], speed: number): Promise<void>;
  look(square: number): void; overview(on: boolean): void;
  /** Marks spaces, for example what can be built on or belongs to an offer. */ mark(squares: readonly number[], color?: string): void;
  /** A finger or the mouse on a space: called with its number. */ onPick: ((square: number) => void) | null;
  /** Called at every hop of a token, for the sound. */ onHop?: (() => void) | null; /** true: no slow swaying behind the title and the lobby. */ calm?(on: boolean): void;
  /** For tests and the frame rate. */ debug(): { draws: number; triangles: number; pictures: number; size: [number, number]; tier: string };
}
/** view/paint/index.ts exports these. All sizes in pixels, everything drawn with canvas commands, text in fonts that are on the device. */
export interface Painter {
  /** The whole top of the board, frame included: side = (12.4 + 0.5) units. */ board(px: number): Promise<HTMLCanvasElement>;
  /** One title deed, w : h = 5 : 7. back: the same for all. */ deed(square: number, h: number, back?: boolean): HTMLCanvasElement;
  /** A card of a deck, w : h = 7 : 5. n: 0..10 shows its text, -1 the back. deeds: only a back. */ card(deck: 'chance' | 'community' | 'deeds', n: number, w: number): HTMLCanvasElement;
  /** One side of a note, w : h = 2.2 : 1. */ note(value: 50 | 100 | 200 | 500 | 2000, w: number): HTMLCanvasElement;
  /** A player's mat (1..4) or the tray of the bank (0). */ mat(seat: number, name: string, w: number): HTMLCanvasElement;
  /** The table top, tileable or one large piece. */ wood(px: number): HTMLCanvasElement;
  /** Name plate for the title screen, transparent around it. */ plate(w: number): HTMLCanvasElement;
}
