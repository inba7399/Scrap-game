/** What things are made of. The number of a kind is stored with every vertex. Same order as in tools/build-kart-models.mjs. */
export const KINDS = ['card', 'felt', 'knit', 'fur', 'wood', 'paint', 'gloss', 'metal', 'aged', 'leather', 'cloth', 'paper', 'rubber', 'amber', 'glass', 'glow', 'cotton', 'stone', 'quill', 'cork', 'rope', 'floor'] as const;
export type Kind = (typeof KINDS)[number];
