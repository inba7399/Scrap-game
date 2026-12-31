/** What the rest of the game knows about the picture, and what a theme can use to dress a track. */
import type { Track } from '../../../../shared/kart/track.ts';
import type { KartEvent, KartState, Thing } from '../../../../shared/kart/types.ts';
import type { Kind } from './kinds.ts';

/** '#rrggbb' or [r, g, b] 0..1 (sRGB). */
export type Color = string | [number, number, number];
export interface At { x: number; y: number; z: number; /** Degrees, 0 looks along +z, growing turns left. */ yaw?: number; pitch?: number; roll?: number; scale?: number | [number, number, number]; /** Multiplies the model's colours. */ tint?: Color }
export interface Spread { from: number; to: number; side?: 'L' | 'R' | 'both'; /** Units outside the edge of the road (negative: on the road). */ off?: number; /** Units between two. */ step: number; path?: number; /** Turn against the road's direction, degrees. */ yaw?: number; scale?: number | [number, number]; /** Random turn, degrees. */ jitter?: number; tints?: Color[]; dy?: number }
export interface Sweep { from: number; to: number; path?: number; /** Along the edges of the road ... */ side?: 'L' | 'R' | 'both'; off?: number; /** ... or at a fixed distance to the right of the middle. */ d?: number; /** Cross section: [outwards, up] in units, drawn as a closed outline unless open is set. */ profile: [number, number][]; open?: boolean; kind: Kind; color: Color; /** A second colour takes over every `every` units (kerb stripes). */ color2?: Color; every?: number; /** Only where the edge is of this kind. */ only?: 'wall' | 'verge' | 'open' }
export interface Paint {
  /** Control points (u). */ from: number; to: number; kind: Kind;
  /** Like tiles: lanes and `every` units in two colours in turn; the lanes reach `wide` to both sides, the rest is in the first colour. */ colors?: [Color, Color]; lanes?: number; wide?: number; every?: number;
  /** Or strips side by side from left to right, each from d to d; beside them the road and its lines stay as they are. */ strips?: [from: number, to: number, color: Color][];
}
export interface RoadStyle {
  kind: Kind; color: Color; /** Colour of the cut side of the road and of its underside. */ side: Color; thick: number;
  /** card: big sheets with taped joints. plank: boards across. rail: toy railway with two grooves and puzzle joints. sheet: one piece. */ joints: 'card' | 'plank' | 'rail' | 'sheet'; jointEvery: number;
  /** Stretches of the main road with a surface of their own. It is the road itself, so nothing lies on top and nothing can poke through. */ paint?: Paint[] | ((t: Track) => Paint[]);
  line?: Color; kerb?: { a: Color; b: Color; kind: Kind; every: number; where: 'bends' | 'all' };
  /** The ground of verges. */ verge: { kind: Kind; color: Color };
  barrier: { profile: [number, number][]; kind: Kind; color: Color; color2?: Color; every?: number; /** A model standing on the barrier line every `step` units. */ post?: string; step?: number; /** Red and white arrows on the outside of sharp bends. */ arrows?: boolean };
  /** Another barrier where soft ground lies in front of it (a rope fence instead of a wall). Left out: the same as barrier. */ fence?: RoadStyle['barrier'];
  /** Pillars under a road that is higher than `min` above `ground`. */ pillars?: { model?: string; kind: Kind; color: Color; every: number; r: number; ground: number; min: number };
}
export interface Look {
  /** Colours of the far background, top to bottom. */ sky: [Color, Color, Color]; fog: { color: Color; near: number; far: number };
  /** Main light. dir: where it comes from. */ sun: { dir: [number, number, number]; color: Color; power: number };
  /** Soft light from above and from below. */ above: Color; below: Color; soft: number;
  /** Brightness of the whole picture, 1 = as is. */ exposure?: number; /** Specks of dust in the light. */ dust?: { color: Color; n: number };
}
export interface Builder {
  readonly track: Track;
  /** Puts a model 'set.name' somewhere for good (merged with everything else, cheap). */ put(model: string, at: At): void;
  /** A model that moves: fn gets the time in seconds every frame and changes the node. parts: its m_<name> nodes. Keep these below about 12 per track. */
  live(model: string, at: At, fn: (node: import('three').Object3D, t: number, parts: Record<string, import('three').Object3D>) => void): void;
  /** Place on the road, d to the right of the middle. */ on(u: number, d?: number, path?: number): At & { yaw: number };
  /** Place outside the edge of the road, level with it. */ beside(u: number, side: 'L' | 'R', off: number, path?: number): At & { yaw: number };
  along(model: string | string[], s: Spread): void; sweep(s: Sweep): void;
  box(kind: Kind, color: Color, at: At, w: number, h: number, d: number): void; /** Standing on at.y. */ cylinder(kind: Kind, color: Color, at: At, r: number, h: number, sides?: number, r2?: number): void;
  /** A flat ground, w x d around (x, z), top at y. */ ground(kind: Kind, color: Color, at: At, w: number, d: number): void;
  /** True if no road is within r units of (x, z), at any height (or only below / above a height range). */ free(x: number, z: number, r: number, y0?: number, y1?: number): boolean;
  scatter(models: string[], o: { n: number; x: number; z: number; w: number; d: number; y: number; clear: number; scale?: [number, number]; tints?: Color[] }): void;
  /** A lamp that lights things around it. Only the nearest few count, so spread them. */ lamp(o: { x: number; y: number; z: number; color: Color; power: number; range: number }): void;
  /** 0..1, always the same row of numbers. */ rnd(): number;
}
export interface Theme { /** Model sets to load besides common. */ sets: string[]; look: Look; road: RoadStyle; /** Other style for a branch, by path number. */ branch?: Record<number, Partial<RoadStyle>>; build(b: Builder): void; /** Hazard models are looked up in the sets; here they can get extra motion. */ hazard?(model: string, node: import('three').Object3D, tick: number): void }

/** What the picture needs each frame. Kart states are already smoothed between ticks. */
export interface Shot { /** Fractional tick. */ tick: number; dt: number; karts: KartState[]; things: Thing[]; /** Ticks from which boxes and buttons are back. */ boxes: Uint32Array; buttons: Uint32Array; /** Seat the camera follows. */ me: number; /** Look back. */ back: boolean; mode: 'race' | 'intro' | 'after' | 'watch' }
export type Stage = { kind: 'menu'; /** The racer and kart on the turntable. */ racer: number; kart: number } | { kind: 'race' } | { kind: 'podium'; /** First, second, third. */ who: { racer: number; kart: number }[] };
export interface KartView {
  /** Loads the track. Calls progress with 0..1. */ load(trackId: string, progress?: (f: number) => void): Promise<void>;
  stage(s: Stage): void; seats(list: { id: number; racer: number; kart: number; name: string; color: string }[]): void;
  frame(dt: number, shot: Shot | null): void; event(e: KartEvent, mine: boolean): void; emote(pid: number, n: number): void;
  /** 'racer:<n>', 'kart:<n>', 'item:<id>', 'track:<id>' as data addresses, drawn from the real models. */ pictures(): Promise<Record<string, string>>;
}
