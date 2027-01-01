/** What the game asks of the sound. audio.ts does it; until it has loaded (or if a browser has no sound) nothing is heard and nothing breaks. */
import type { KartEvent } from '../../../shared/kart/types.ts';
import type { Shot } from './view/api.ts';

/** results: the table of points between two races. podium: the winners' stand. */
export type Mood = { at: 'menu' } | { at: 'race'; track: string } | { at: 'results' } | { at: 'podium' };
export interface KartSound {
  /** 0..1 each. */ volume(music: number, sfx: number): void;
  /** Which tune. Called when it changes. */ mood(m: Mood): void; /** The last lap has begun: the tune gets quicker. */ hurry(on: boolean): void;
  /** Every picture: engines, wind, tyres. null outside a race or while paused. top: top speed of this race. */ frame(dt: number, shot: Shot | null, top: number): void;
  /** mine: our kart is in it. shot: where everybody is, for loudness and side. */ event(e: KartEvent, mine: boolean, shot: Shot | null): void;
  /** click tick no pick letter back, and emote:<n> */ ui(name: string): void;
}
