/** For the lab: a small lap with a loop, a spiral, wheels and pads, and any track straight from its file, also those that are not in the menu yet. */
import type { TrackDef } from '../../../shared/kart/track.ts';
import { C, O, route, W } from '../../../shared/kart/tracks/draw.ts';

function test(world: string): TrackDef {
  const at = route({ w: 13 }, [W('start', 70, { y: 0 }), C('a', 120, 60, 34), W('loopway', 30), O('loop', 12, -11, { w: 9 }), W('on', null, { w: 12 }), C('b', 109, -90, 30, { y: 6 }), W('back', null, { y: 20 }), C('c', -60, -90, 30), C('d', -60, -30, 28, { y: 12 }), C('e', 0, -30, 28, { y: 8 }), W('jump', null, { y: 4 }), C('f', 0, 28, 20), C('g', -90, 28, 16), C('h', -90, 60, 16, { y: 0 }), W('last', null, { y: 0 })]);
  return { id: 'test', name: 'Test', world: world as 'garage', place: '', about: '', laps: 1, floor: -7, road: { pts: at.pts, loops: at.loops, edge: 'wall' }, branches: [], pads: [{ u: at.at('start', 20), d: 0 }, { u: at.at('loopway', 12), d: 0, w: 5 }, { u: at.at('back', 40), d: 0, kind: 'wheels', w: 3.4 }], boxes: [{ u: at.at('start', 40), n: 4 }], buttons: [], hazards: [] } as TrackDef;
}
export async function trackFile(id: string, world = 'garage'): Promise<TrackDef> {
  if (id === 'test') return test(world); const files = import.meta.glob<Record<string, unknown>>('../../../shared/kart/tracks/*.ts'), mod = await files[`../../../shared/kart/tracks/${id}.ts`]?.(), def = Object.values(mod ?? {}).find((d) => (d as TrackDef)?.id === id) as TrackDef | undefined; if (!def) throw new Error(`no track ${id}`); return def;
}
