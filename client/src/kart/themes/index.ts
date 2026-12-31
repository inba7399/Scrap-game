/** Loads the dress of a track only when it is needed. */
import type { Theme } from '../view/api.ts';
export const THEMES: Record<string, () => Promise<{ theme: Theme }>> = {
  meadow: () => import('./meadow.ts'), clock: () => import('./clock.ts'), kitchen: () => import('./kitchen.ts'), play: () => import('./play.ts'),
  piano: () => import('./piano.ts'),
  attic: () => import('./attic.ts'), lab: () => import('./lab.ts'),
};
