/** All tracks, in the order of the menu, easiest first. Owner: level design. */
import { Track, type TrackDef } from '../track.ts';
import { attic, at as atAttic } from './attic.ts';
import { clock, at as atClock } from './clock.ts';
import { kitchen, at as atKitchen } from './kitchen.ts';
import { lab, at as atLab } from './lab.ts';
import { meadow, at as atMeadow } from './meadow.ts';
import { piano, at as atPiano } from './piano.ts';
import { play, at as atPlay } from './play.ts';
import type { Lap } from './turtle.ts';
export const TRACKS: TrackDef[] = [meadow, play, piano, kitchen, clock, lab, attic];
/** Named places of each lap, for scenery: LAPS.piano.at('strings', 20) is the u of the place 20 units into the strings. */
export const LAPS: Record<string, Lap> = { meadow: atMeadow, play: atPlay, piano: atPiano, kitchen: atKitchen, clock: atClock, lab: atLab, attic: atAttic };
export const trackDef = (id: string): TrackDef => TRACKS.find((t) => t.id === id) ?? TRACKS[0]!;
const made = new Map<string, Track>();
/** Built once and kept: it never changes. */
export const trackOf = (id: string): Track => { const d = trackDef(id); let t = made.get(d.id); if (!t) made.set(d.id, (t = new Track(d))); return t; };
