/** Works out one piece of sound by its name: a noise ("rocket"), a loop ("loop:roll", "loop:engine:3:1") or a bar of music ("bar:race:bunk:12", "bar:race:bunk:v1" before the start). */
import type { Samples } from './dsp.ts';
import { loop } from './motors.ts';
import { noise1 } from './sounds.ts';
import { type Scene, Song } from './tunes.ts';

export interface Piece { key: string; left: Samples; right?: Samples; /** Music: seconds until the next bar begins. */ time: number }
let song: Song | null = null, was = '';
export function piece(key: string): Piece {
  if (key.startsWith('loop:')) return { key, left: loop(key.slice(5)), time: 0 }; if (!key.startsWith('bar:')) return { key, left: noise1(key), time: 0 };
  const [, name, track, bar] = key.split(':') as [string, Scene, string, string], id = `${name}:${track}`; if (!song || was !== id) { song = new Song(name, track); was = id; } return { key, ...song.render(Number(bar.replace('v', '')), bar[0] === 'v') };
}
