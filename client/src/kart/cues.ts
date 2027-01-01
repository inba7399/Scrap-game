/** What the moving things on a track sound like, and when. They go by the clock (track.ts: hazardAt), so their sounds do too: the roar comes before the bite, in time to get away. */
import { BITE, type HazardDef, STRIKE } from '../../../shared/kart/track.ts';

/** t: second of the period. r: the distance at which half of it is left. warn: a warning, never to be missed. */
export interface Cue { t: number; name: string; r: number; warn?: boolean }
export const nameOf = (h: HazardDef) => h.model.slice(h.model.indexOf('.') + 1);
const ROLL: Record<string, string> = { ball: 'ball', tyre: 'tyre', tin: 'tin', bowl: 'bowl' };
/** What is heard all the time near it: rolling, or the motor of the crane arm. */
export const hums = (h: HazardDef): string | null => (h.kind === 'roll' ? ROLL[nameOf(h)] ?? 'ball' : nameOf(h) === 'claw' ? 'servo' : null);
/** A swinging thing is loudest when it passes the middle; its sound begins this long before. */ const SWOOSH = .2;
export function cues(h: HazardDef): Cue[] {
  const T = h.period, n = nameOf(h), L: Cue[] = [], put = (t: number, name: string, r: number, warn = false) => L.push({ t: ((t % T) + T) % T, name, r, warn });
  if (h.kind === 'swing') { const s = ({ lamp: 'swing:lamp', hook: 'swing:hook', disco: 'swing:disco', claw: 'swing:claw' } as Record<string, string>)[n] ?? 'swing:hook'; put(-SWOOSH, s, 15); put(T / 2 - SWOOSH, s, 15); }
  else if (h.kind === 'bite') { const e = T - BITE.open - BITE.shut; put(e - BITE.snap - BITE.warn, 'bite:warn', 30, true); put(e - .06, 'bite:snap', 26); }
  else if (h.kind === 'head') { const e = T - STRIKE.up - STRIKE.lie; put(e - STRIKE.down - STRIKE.back, 'rex:roar', 34, true); put(e, 'rex:snap', 24); }
  else if (h.kind === 'roll') {
    // Where it comes down steeply, over a rim or from a table, it knocks.
    const P = h.pts, far = (i: number) => Math.hypot(P[i]![0] - P[i - 1]![0], P[i]![1] - P[i - 1]![1], P[i]![2] - P[i - 1]![2]); let all = 0, s = 0; for (let i = 1; i < P.length; i++) all += far(i);
    for (let i = 1; i < P.length; i++) { const d = far(i), down = P[i - 1]![1] - P[i]![1]; s += d; if (down > .6 && down > d * .35) put(Math.min(T * (h.part ?? 1) - .03, (s / all) * T * (h.part ?? 1)), `drop:${hums(h)}`, 15); }
  }
  return L;
}
/** Did the moment of a cue come between two ticks? How many ticks ago, or -1. */
export function due(h: HazardDef, c: Cue, from: number, tick: number): number { const T = h.period * 60, o = (h.phase ?? 0) - c.t / h.period, x = tick / T + o; return Math.floor(x) > Math.floor(from / T + o) ? (x - Math.floor(x)) * T : -1; }
/** What it sounds like when a car runs into it. */
export const crash = (h: HazardDef) => `crash:${nameOf(h)}`;
/** All names used here, for the tests and for working them out in advance. */
export const CUE_SOUNDS = ['swing:lamp', 'swing:hook', 'swing:disco', 'swing:claw', 'bite:warn', 'bite:snap', 'rex:roar', 'rex:snap', 'drop:ball', 'drop:tyre', 'drop:tin', 'drop:bowl', 'crash:ball', 'crash:lamp', 'crash:hook', 'crash:tyre', 'crash:tin', 'crash:bowl', 'crash:disco', 'crash:claw', 'crash:shark', 'crash:rex'];
