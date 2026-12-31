/** Simple stand-ins for models whose file is missing: the game stays playable without any of them. */
import { at, box, only, put, turned, type Model } from './geo.ts';

/** A model of the same size for one that is missing. */
export function dummy(id: string): Model {
  if (id.startsWith('pieces.token')) return only(turned('gloss', '#d9a441', [[0, 0], [0.15, 0], [0.15, 0.05], [0.07, 0.12], [0.05, 0.27], [0.11, 0.3], [0.13, 0.38], [0.1, 0.46], [0, 0.5]]));
  if (id === 'pieces.die') return only(box('gloss', '#c4242b', 0.42, 0.42, 0.42)); if (id === 'pieces.house_green') return only(box('paint', '#2f9a55', 0.2, 0.18, 0.16)); if (id === 'pieces.house_red') return only(box('paint', '#d2383a', 0.2, 0.18, 0.16)); if (id === 'pieces.hotel') return only(box('paint', '#2f7fc0', 0.32, 0.3, 0.24));
  if (id === 'pieces.coin') return only(turned('metal', '#e0ab2b', [[0, 0], [0.16, 0], [0.16, 0.04], [0, 0.04]])); if (id === 'pieces.trophy') return only(turned('metal', '#e0ab2b', [[0, 0], [0.3, 0], [0.3, 0.2], [0.06, 0.3], [0.06, 0.55], [0.34, 0.8], [0.36, 1.2], [0, 1.2]]));
  return [...put(only(box('stone', '#d8c3a0', 0.6, 0.3, 0.4)), at(0, 0, 0)), ...put(only(turned('stone', '#c9a67a', [[0.16, 0], [0.16, 0.08], [0.12, 0.2], [0, 0.26]], 14)), at(0, 0.3, 0))];
}
