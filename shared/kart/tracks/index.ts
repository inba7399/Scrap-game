/** All tracks, in the order of the menu, easiest first. Owner: level design. */
import { Track, type TrackDef } from '../track.ts';
import { books, at as atBooks, ways as viaBooks } from './books.ts';
import { bunk, at as atBunk, ways as viaBunk } from './bunk.ts';
import { dino, at as atDino, ways as viaDino } from './dino.ts';
import type { Lap, Way } from './draw.ts';
import { neon, at as atNeon, ways as viaNeon } from './neon.ts';
import { shark, at as atShark, ways as viaShark } from './shark.ts';
import { spiral, at as atSpiral, ways as viaSpiral } from './spiral.ts';
export const TRACKS: TrackDef[] = [bunk, books, spiral, shark, neon, dino];
/** Named places of each lap, for scenery: LAPS.bunk.at('below', 20) is the u of the place 20 units into the piece below the bed. */
export const LAPS: Record<string, Lap> = { bunk: atBunk, books: atBooks, spiral: atSpiral, shark: atShark, neon: atNeon, dino: atDino };
/** The ways by name, in the order of TrackDef.branches: WAYS.bunk.box.spot(40) is the place 40 units behind the turn-off. */
export const WAYS: Record<string, Record<string, Way>> = { bunk: viaBunk, books: viaBooks, spiral: viaSpiral, shark: viaShark, neon: viaNeon, dino: viaDino };
export const trackDef = (id: string): TrackDef => TRACKS.find((t) => t.id === id) ?? TRACKS[0]!;
const made = new Map<string, Track>();
/** Built once and kept: it never changes. */
export const trackOf = (id: string): Track => { const d = trackDef(id); let t = made.get(d.id); if (!t) made.set(d.id, (t = new Track(d))); return t; };
