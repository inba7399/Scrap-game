/** Works out one piece of sound by its name: a noise ("rocket"), a loop ("engine:3", "tyres", "wind") or a bar of music ("bar:race:attic:v1"). */
import { bake, ENGINES, SOUNDS, SQUEAL, WIND } from './sounds.ts';
import { Song } from './tunes.ts';

export interface Piece { key: string; left: Float32Array<ArrayBuffer>; right?: Float32Array<ArrayBuffer>; /** Seconds until the next bar begins. */ time: number }
const songs = new Map<string, Song>();
export function piece(key: string): Piece {
  const [kind, name, track, bar] = key.split(':') as [string, 'menu' | 'race' | 'podium', string, string];
  if (kind === 'bar') { const id = `${name}:${track}`; let s = songs.get(id); if (!s) songs.set(id, (s = new Song(name, track))); return { key, ...s.render(Number(bar.replace('v', '')), bar[0] === 'v') }; }
  const left = kind === 'engine' ? ENGINES[Number(name)]![3]() : key === 'tyres' ? SQUEAL() : key === 'wind' ? WIND() : bake(SOUNDS[key]![0], SOUNDS[key]![3]()); return { key, left, time: 0 };
}
