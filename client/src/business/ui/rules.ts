/** The only door from the screens to the rules (shared/business/game.ts): the screens ask here, they never decide anything themselves. */
import { computed } from '@preact/signals';
import { CHANCE, COMMUNITY } from '../../../../shared/business/cards.ts';
import { can as canNow, type Can } from '../../../../shared/business/game.ts';
import type { GameState } from '../../../../shared/business/types.ts';
import { game, me } from '../store.ts';

export { checkOffer, deedsOf, deedWorth, type Do, liftCost, raise, rentOf, sellGain, worth } from '../../../../shared/business/game.ts';
export const NONE: Can = { throw: false, fine: false, buy: false, pass: false, fold: false, end: false, giveup: false, answer: false, withdraw: false, trade: false, bid: null, build: [], sell: [], mortgage: [], lift: [], why: '' };
/** What we may do right now. Everything the buttons know comes from here. */
export const can = computed<Can>(() => (game.value && me.value ? canNow(game.value, me.value) : NONE));
export const playerOf = (s: GameState, id: number) => s.players.find((p) => p.id === id);
export const cardText = (deck: 'chance' | 'community', n: number) => (deck === 'chance' ? CHANCE : COMMUNITY)[n]?.text ?? '';
