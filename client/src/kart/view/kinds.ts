/** What things are made of. The number of a kind is stored with every vertex. Same order as in tools/build-kart-models.mjs. At most 31.
 *  The last two are only used by the code: run = lights that run along the track, jelly = slime. */
export const KINDS = ['track', 'plastic', 'lacquer', 'gloss', 'chrome', 'metal', 'dark', 'rubber', 'glass', 'glow', 'screen', 'wood', 'floor', 'carpet', 'concrete', 'wall', 'card', 'paper', 'cloth', 'plush', 'leaf', 'stone', 'run', 'jelly'] as const;
export type Kind = (typeof KINDS)[number];
