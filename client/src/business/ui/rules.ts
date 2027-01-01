/** The only door from the screens to the rules (shared/business/game.ts): the screens ask here, they never decide anything themselves. */
import { computed } from '@preact/signals';
import { can as canNow, type Can } from '../../../../shared/business/game.ts';
import { type Deed, type GameState, GROUPS, NAVY } from '../../../../shared/business/types.ts';
import { game, me } from '../store.ts';

export { checkOffer, complete, deedsOf, deedWorth, type Do, holds, liftCost, raise, rentOf, sellGain, worth } from '../../../../shared/business/game.ts';
export const NONE: Can = { throw: false, fine: false, buy: false, pass: false, fold: false, end: false, giveup: false, answer: false, withdraw: false, trade: false, bid: null, build: [], sell: [], mortgage: [], lift: [], why: '' };
/** What we may do right now. Everything the buttons know comes from here. */
export const can = computed<Can>(() => (game.value && me.value ? canNow(game.value, me.value) : NONE));
export const playerOf = (s: GameState, id: number) => s.players.find((p) => p.id === id);
/** Colour of a city or company, with the colour of the writing on it. */
export const groupColor = (group: number) => (group < 0 ? NAVY : GROUPS[group]!.color);
export const headStyle = (d: Deed) => ({ '--g': groupColor(d.group), '--on': d.group < 0 ? '#fff' : GROUPS[d.group]!.on });
