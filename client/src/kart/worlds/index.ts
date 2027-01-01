/** The three rooms. Each is its own file, loaded when a track in it is opened. */
import type { World } from '../view/api.ts';
import type { TrackDef } from '../../../../shared/kart/track.ts';

export const WORLDS: Record<TrackDef['world'], () => Promise<{ world: World }>> = { bedroom: () => import('./bedroom.ts'), garage: () => import('./garage.ts'), arcade: () => import('./arcade.ts') };
