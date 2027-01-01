/** What the rest of the game knows about the picture, and what a world (a room) can use to furnish itself. */
import type { Moment, Track } from '../../../../shared/kart/track.ts';
import type { KartEvent, KartState, Thing } from '../../../../shared/kart/types.ts';
import type { Kind } from './kinds.ts';

/** '#rrggbb' or [r, g, b] 0..1 (sRGB). */
export type Color = string | [number, number, number];
export interface At { x: number; y: number; z: number; /** Degrees, 0 looks along +z, growing turns left. */ yaw?: number; pitch?: number; roll?: number; scale?: number | [number, number, number]; /** Multiplies the model's colours. */ tint?: Color; /** false: throws no shadow. Use it for ceilings, and for walls between the main light and the track. */ shadow?: boolean }
export interface Spread { from: number; to: number; side?: 'L' | 'R' | 'both'; /** Units outside the rim of the track (negative: on the track). */ off?: number; /** Units between two. */ step: number; path?: number; /** Turn against the track's direction, degrees. */ yaw?: number; scale?: number | [number, number]; /** Random turn, degrees. */ jitter?: number; tints?: Color[]; dy?: number }
export interface Sweep { from: number; to: number; path?: number; /** Along the edges of the track ... */ side?: 'L' | 'R' | 'both'; off?: number; /** ... or at a fixed distance to the right of the middle. */ d?: number; /** Cross section: [outwards, up] in units, drawn as a closed outline unless open is set. */ profile: [number, number][]; open?: boolean; kind: Kind; color: Color; /** A second colour takes over every `every` units. */ color2?: Color; every?: number; /** Only where the edge is of this kind. */ only?: 'wall' | 'verge' | 'open' }

/** The track itself is the same orange plastic everywhere. A world changes only these little things. */
export interface RoadStyle { /** Plastic of the track. */ color?: Color; /** Connectors, supports, frames of signs. */ blue?: Color; /** Feet of the supports; left out: same as the supports. */ foot?: Color; /** Lights in the rims. */ dash?: Color; /** Blue discs pressed into the floor of the track. */ discs?: boolean }
/** A bright surface on a wall of the room: window, open gate, lamp, neon sign, row of screens. It is seen in everything that shines. */
export interface Shine { on: '-x' | '+x' | '-z' | '+z' | 'top'; /** Middle: along the wall (x or z), and height. For 'top': x and z. */ at: [number, number]; size: [number, number]; color: Color; /** 1: like white paper in the room's light. A window by day 5 to 9, neon 3 to 6. */ power: number; /** Softness of the edges in units. */ soft?: number }
/** The room as shiny things mirror it: an empty box with bright surfaces. Also the background of the menu. */
export interface Room { x: [number, number]; y: [number, number]; z: [number, number]; floor: Color; wall: Color; ceiling: Color; /** Things along the walls, as a darker band with lumps up to this height. */ stuff?: { color: Color; height: number }; lights: Shine[] }
export interface Look {
  /** What is seen through windows and gates: colours top to bottom. leaf: out of focus trees in this colour. */ sky: [Color, Color, Color]; leaf?: Color; /** A light haze that makes the room deep. */ fog: { color: Color; near: number; far: number };
  /** Main light. dir: where it comes from. */ sun: { dir: [number, number, number]; color: Color; power: number };
  /** Soft light from above and from below. */ above: Color; below: Color; soft: number;
  /** Brightness of the whole picture, 1 = as is. */ exposure?: number; /** Specks of dust in the light. */ dust?: { color: Color; n: number };
  room: Room;
}
export interface Builder {
  readonly track: Track;
  /** Puts a model 'set.name' somewhere for good (merged with everything else, cheap). */ put(model: string, at: At): void;
  /** A model that moves: fn gets the time in seconds every frame and changes the node. parts: its m_<name> nodes. Keep these below about 12 per track. */
  live(model: string, at: At, fn: (node: import('three').Object3D, t: number, parts: Record<string, import('three').Object3D>) => void): void;
  /** Place on the track, d to the right of the middle. */ on(u: number, d?: number, path?: number): At & { yaw: number };
  /** Place outside the edge of the track, level with it. */ beside(u: number, side: 'L' | 'R', off: number, path?: number): At & { yaw: number };
  along(model: string | string[], s: Spread): void; sweep(s: Sweep): void;
  /** Standing on at.y. */ box(kind: Kind, color: Color, at: At, w: number, h: number, d: number): void; cylinder(kind: Kind, color: Color, at: At, r: number, h: number, sides?: number, r2?: number): void;
  /** A tube through points: neon letters, cables, hoses, rails. */ tube(kind: Kind, color: Color, pts: [number, number, number][], r: number, closed?: boolean): void;
  /** A flat ground, w x d around (x, z), top at y. */ ground(kind: Kind, color: Color, at: At, w: number, d: number): void;
  /** True if no track is within r units of (x, z), at any height (or only below / above a height range). */ free(x: number, z: number, r: number, y0?: number, y1?: number): boolean;
  scatter(models: string[], o: { n: number; x: number; z: number; w: number; d: number; y: number; clear: number; scale?: [number, number]; tints?: Color[] }): void;
  /** A lamp that lights things around it. Only the nearest few count, so spread them. */ lamp(o: { x: number; y: number; z: number; color: Color; power: number; range: number }): void;
  /** A soft halo of light in the air around a lamp or neon sign. Cheap: all of them together are one drawing. */ halo(o: { x: number; y: number; z: number; color: Color; /** Radius. */ r: number; power?: number }): void;
  /** Sun falling through a window as a visible beam. x, y, z: middle of the window; w, h: its size; dir: where the light goes; len: how far. */ beam(o: { x: number; y: number; z: number; w: number; h: number; /** Direction in which the window looks into the room, degrees. */ yaw: number; dir: [number, number, number]; len: number; color: Color; power?: number }): void;
  /** 0..1, always the same row of numbers. */ rnd(): number;
}
/** A room. The supports of the track find by themselves what stands below (floor, table, books): whatever build() puts there. */
export interface World { /** Model sets to load. */ sets: string[]; look: Look; road?: RoadStyle; build(b: Builder): void; /** Hazard models are looked up in the sets; here they move. Place and direction are set already; q: see hazardAt (b: a mouth or gate 1 open .. 0 shut, a head 0 up .. 1 down). Without this a part called door lifts, top or jaw opens. Pins fall by themselves: one node m_<name> for each. */ hazard?(model: string, node: import('three').Object3D, tick: number, parts: Record<string, import('three').Object3D>, q: Moment): void }

/** What the picture needs each frame. Kart states are already smoothed between ticks. */
export interface Shot { /** Fractional tick. */ tick: number; dt: number; karts: KartState[]; things: Thing[]; /** Seed of the race: with the tick it says what is in each bubble. */ seed?: number; /** Ticks from which bubbles and gold wheels are back. */ boxes: Uint32Array; buttons: Uint32Array; /** Seat the camera follows. */ me: number; /** Look back. */ back: boolean; mode: 'race' | 'intro' | 'after' | 'watch' }
export type Stage = { kind: 'menu'; /** The car on the turntable. */ paint: number; car: number; /** Where it stands on the screen: right of the middle and above it, as parts of the width and the height. */ at?: number; up?: number } | { kind: 'race' } | { kind: 'podium'; /** First, second, third. */ who: { paint: number; car: number }[] };
export interface KartView {
  /** Loads the track. Calls progress with 0..1. */ load(trackId: string, progress?: (f: number) => void): Promise<void>;
  stage(s: Stage): void; seats(list: { id: number; paint: number; car: number; name: string; color: string }[]): void;
  frame(dt: number, shot: Shot | null): void; event(e: KartEvent, mine: boolean): void; emote(pid: number, n: number): void;
  /** 'car:<n>', 'item:<id>', 'track:<id>' as addresses, drawn from the real models. */ pictures(): Promise<Record<string, string>>;
}
