import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { PART_IDS } from '../shared/catalog.ts';
import { CHARACTERS } from '../shared/characters.ts';
import { LEVELS } from '../shared/levels.ts';

/** If this fails: run the game, then `node tools/build-pictures.mjs`. */
it('phones have a ready-made picture of every part, character and course', () => {
  const pics = JSON.parse(readFileSync('client/public/pics.json', 'utf8')) as Record<string, string>, want = [...PART_IDS.map((p) => `part:${p}`), ...CHARACTERS.map((_, i) => `char:${i}`), ...LEVELS.map((l) => `level:${l.id}`)];
  expect(want.filter((k) => !pics[k]?.startsWith('data:image/') || pics[k]!.length < 900)).toEqual([]);
});
