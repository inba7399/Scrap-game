/** What happened, in plain English. For the line under the board and for the history. */
import { DEEDS, SQUARES } from '../../../../shared/business/board.ts';
import type { GameEvent, Why } from '../../../../shared/business/types.ts';
import { colorOf, rupees, seatOf } from '../store.ts';
import { cardText } from './rules.ts';

export const nameOf = (id: number) => (id === 0 ? 'the bank' : seatOf(id)?.name || `Player ${id}`);
export const deedName = (i: number) => DEEDS[i]?.name ?? SQUARES[i]?.name ?? '?';
export const nth = (n: number) => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`;
/** Railways, Electric Company: no plural or article trouble with "a deed". */
export const list = (names: string[]) => (names.length < 2 ? names[0] ?? 'nothing' : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);

function paid(from: number, to: number, amount: number, why: Why, deed?: number): string {
  const a = nameOf(from), b = nameOf(to), m = rupees(amount), d = deed === undefined ? '' : deedName(deed);
  if (from === 0) return why === 'go' ? `${b} passes GO and gets ${m}.` : why === 'sell' ? `${b} gives buildings back and gets ${m}.` : why === 'mortgage' ? `${b} gets ${m} for the mortgage${d ? ` on ${d}` : ''}.` : `${b} gets ${m} from the bank.`;
  switch (why) {
    case 'rent': return `${a} pays ${m} rent to ${b}${d ? ` for ${d}` : ''}.`;
    case 'price': case 'deal': return `${a} pays ${m}${d ? ` for ${d}` : ''}.`; case 'auction': return `${a} pays ${m}${d ? ` for ${d}` : ''} in the auction.`;
    case 'income': return `${a} pays ${m} income tax.`; case 'wealth': return `${a} pays ${m} wealth tax.`; case 'fine': return `${a} pays ${m} to leave jail.`;
    case 'club': return `Club: ${a} pays ${m} to ${b}.`; case 'rest': return `Rest House: ${a} pays ${m} to ${b}.`;
    case 'house': return `${a} pays ${m} for a house${d ? ` in ${d}` : ''}.`; case 'hotel': return `${a} pays ${m} for a hotel${d ? ` in ${d}` : ''}.`;
    case 'lift': return `${a} pays ${m} to lift the mortgage${d ? ` on ${d}` : ''}.`; case 'interest': return `${a} pays ${m} interest${d ? ` for ${d}` : ''}.`;
    default: return to === 0 ? `${a} pays ${m} to the bank.` : `${a} pays ${m} to ${b}.`;
  }
}
const say = (e: GameEvent): [id: number, text: string] | null => {
  switch (e.k) {
    case 'dice': return [e.id, e.why === 'order' ? `${nameOf(e.id)} throws ${e.a + e.b} for the start.` : `${nameOf(e.id)} throws ${e.a} and ${e.b}${e.a === e.b ? ', a double' : ''}.`];
    case 'first': return [e.id, `${nameOf(e.id)} begins.`]; case 'turn': return [e.id, `${nameOf(e.id)}'s turn.`];
    case 'move': return [e.id, e.straight ? `${nameOf(e.id)} goes straight to ${deedName(e.to)}.` : `${nameOf(e.id)} walks to ${deedName(e.to)}.`];
    case 'pay': return e.amount ? [e.from || e.to, paid(e.from, e.to, e.amount, e.why, e.deed)] : null;
    case 'offer4': return [e.id, `${nameOf(e.id)} can buy ${deedName(e.deed)}.`];
    case 'deed': return [e.to || e.from, e.to === 0 ? `${deedName(e.deed)} goes back to the bank.` : `${nameOf(e.to)} now owns ${deedName(e.deed)}.`];
    case 'auction': return [0, `Auction: ${deedName(e.deed)}.`]; case 'bid': return [e.id, `${nameOf(e.id)} bids ${rupees(e.to)}.`]; case 'fold': return [e.id, `${nameOf(e.id)} is out of the auction.`]; case 'unsold': return [0, `Nobody wants ${deedName(e.deed)}. The bank keeps it.`];
    case 'card': return [e.id, `${nameOf(e.id)}: ${cardText(e.deck, e.n)}`];
    case 'jail': return [e.id, `${nameOf(e.id)} goes to jail.`]; case 'free': return [e.id, e.how === 'doubles' ? `A double: ${nameOf(e.id)} is free.` : e.how === 'fine' ? `${nameOf(e.id)} is free again.` : `Three turns are over: ${nameOf(e.id)} is free.`];
    case 'build': return [e.id, e.houses === 4 ? `${nameOf(e.id)} builds a hotel in ${deedName(e.deed)}.` : `${nameOf(e.id)} builds in ${deedName(e.deed)}: ${e.houses} ${e.houses === 1 ? 'house' : 'houses'}.`];
    case 'unbuild': return [e.id, `${nameOf(e.id)} gives back a building in ${deedName(e.deed)}.`];
    case 'mortgage': return [e.id, e.on ? `${nameOf(e.id)} mortgages ${deedName(e.deed)}.` : `${nameOf(e.id)} lifts the mortgage on ${deedName(e.deed)}.`];
    case 'offer': return [e.offer.from, `${nameOf(e.offer.from)} makes ${nameOf(e.offer.to)} an offer.`]; case 'answer': return e.back ? [e.offer.from, `${nameOf(e.offer.from)} takes the offer back.`] : [e.offer.to, e.yes ? `${nameOf(e.offer.to)} takes the offer of ${nameOf(e.offer.from)}.` : `No deal between ${nameOf(e.offer.from)} and ${nameOf(e.offer.to)}.`];
    case 'debt': return [e.id, `${nameOf(e.id)} must raise money: ${rupees(e.amount)} for ${nameOf(e.to)}.`]; case 'bankrupt': return [e.id, `${nameOf(e.id)} is bankrupt.`]; case 'over': return [e.id, `${nameOf(e.id)} wins the game.`];
  }
};
export function words(e: GameEvent): { text: string; color: string } | null { const q = say(e); return q ? { text: q[1], color: q[0] ? colorOf(q[0]) : '#22384f' } : null; }
