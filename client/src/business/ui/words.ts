/** What happened, in both languages: for the log and for the line while it is being shown. Hindi uses forms that fit every player, whoever it is. */
import { cardText } from '../../../../shared/business/cards.ts';
import type { GameEvent, Why } from '../../../../shared/business/types.ts';
import { rupees, seatOf, settings } from '../store.ts';
import { hindi, place, t } from './text.ts';

/** Name of a player, 0: the bank. */
export const who = (id: number) => (id === 0 ? t('bank') : seatOf(id)?.name || t('player', { n: id }));
/** { a b }: { en, hi } without writing every sentence twice in a switch. */
const two = (en: string, hi: string) => (hindi() ? hi : en);

function paid(from: number, to: number, amount: number, reason: Why, deed?: number): string {
  const a = who(from), b = who(to), m = rupees(amount), d = deed === undefined ? '' : place(deed), en = d && ` for ${d}`, hi = d && `${d} के `;
  if (from === 0) return reason === 'go' ? two(`${b} gets the salary: ${m}.`, `${b} को वेतन मिला: ${m}।`) : reason === 'sell' ? two(`${b} sells a building and gets ${m}.`, `${b} ने इमारत बेची, ${m} मिले।`) : reason === 'mortgage' ? two(`${b} gets ${m} for the mortgage${d && ` on ${d}`}.`, `${b} को ${hi}गिरवी के ${m} मिले।`) : two(`${b} gets ${m} from the bank.`, `${b} को बैंक से ${m} मिले।`);
  switch (reason) {
    case 'rent': return two(`${a} pays ${b} ${m} rent${en}.`, `${a} ने ${b} को ${hi}किराये के ${m} दिए।`);
    case 'price': case 'deal': return two(`${a} pays ${m}${en}.`, `${a} ने ${hi}${m} दिए।`); case 'auction': return two(`${a} pays ${m}${en} in the auction.`, `${a} ने नीलामी में ${hi}${m} दिए।`);
    case 'income': return two(`${a} pays ${m} income tax.`, `${a} ने ${m} आयकर दिया।`); case 'wealth': return two(`${a} pays ${m} wealth tax.`, `${a} ने ${m} संपत्ति कर दिया।`); case 'fine': return two(`${a} pays ${m} to leave jail.`, `${a} ने जेल से निकलने के ${m} दिए।`);
    case 'club': return two(`Club: ${a} pays ${b} ${m}.`, `क्लब: ${a} ने ${b} को ${m} दिए।`); case 'rest': return two(`Rest House: ${a} pays ${b} ${m}.`, `विश्राम गृह: ${a} ने ${b} को ${m} दिए।`);
    case 'house': return two(`${a} pays ${m} for a house${d && ` in ${d}`}.`, `${a} ने मकान के ${m} दिए।`); case 'hotel': return two(`${a} pays ${m} for a hotel${d && ` in ${d}`}.`, `${a} ने होटल के ${m} दिए।`);
    case 'lift': return two(`${a} pays ${m} to redeem ${d || 'a deed'}.`, `${a} ने ${d ? `${d} को ` : ''}छुड़ाने के ${m} दिए।`); case 'interest': return two(`${a} pays ${m} interest${en}.`, `${a} ने ${hi}ब्याज के ${m} दिए।`);
    default: return two(`${a} pays ${b} ${m}.`, `${a} ने ${b} को ${m} दिए।`);
  }
}
/** '': nothing worth a line. */
export function words(e: GameEvent): string {
  const a = 'id' in e ? who(e.id) : '', d = 'deed' in e && e.deed !== undefined ? place(e.deed) : '';
  switch (e.k) {
    case 'dice': { const same = e.a === e.b; return e.why === 'order' ? two(`${a} rolls ${e.a + e.b} for the start.`, `${a} ने शुरुआत के लिए ${e.a + e.b} फेंका।`) : two(`${a} rolls ${e.a} and ${e.b}${same ? ', a double' : ''}.`, `${a} ने ${e.a} और ${e.b} फेंका${same ? ', डबल' : ''}।`); }
    case 'first': return two(`${a} begins.`, `पहली बारी ${a} की।`); case 'turn': return two(`${a}'s turn.`, `${a} की बारी।`);
    case 'move': return e.straight ? two(`${a} goes straight to ${place(e.to)}.`, `${a} सीधे ${place(e.to)} पर।`) : two(`${a} walks to ${place(e.to)}.`, `${a} अब ${place(e.to)} पर।`);
    case 'pay': return e.amount ? paid(e.from, e.to, e.amount, e.why, e.deed) : '';
    case 'offer4': return two(`${a} can buy ${d}.`, `${a} के लिए ${d} बिकाऊ है।`);
    case 'deed': return e.to === 0 ? two(`${d} goes back to the bank.`, `${d} वापस बैंक के पास।`) : two(`${who(e.to)} now owns ${d}.`, `${d} के मालिक अब ${who(e.to)}।`);
    case 'auction': return two(`Auction: ${d}.`, `नीलामी: ${d}।`); case 'bid': return two(`${a} bids ${rupees(e.to)}.`, `${a} की बोली ${rupees(e.to)}।`); case 'fold': return two(`${a} is out of the auction.`, `${a} नीलामी से बाहर।`); case 'unsold': return two(`Nobody wants ${d}. The bank keeps it.`, `${d} किसी ने नहीं लिया। बैंक के पास रहेगा।`);
    case 'card': return `${a}: ${cardText(e.deck, e.n, settings.value.lang)}`;
    case 'jail': return two(`${a} goes to jail.`, `${a} जेल में।`);
    case 'free': return e.how === 'doubles' ? two(`A double: ${a} is free.`, `डबल! ${a} जेल से बाहर।`) : e.how === 'fine' ? two(`${a} is free again.`, `${a} जेल से बाहर।`) : two(`Three turns are over: ${a} is free.`, `तीन बारी पूरी: ${a} जेल से बाहर।`);
    case 'build': return e.houses === 4 ? two(`${a} builds a hotel in ${d}.`, `${a} ने ${d} में होटल बनाया।`) : two(`${a} builds house ${e.houses} in ${d}.`, `${a} ने ${d} में मकान ${e.houses} बनाया।`);
    case 'unbuild': return two(`${a} gives back a building in ${d}.`, `${a} ने ${d} की इमारत लौटाई।`);
    case 'mortgage': return e.on ? two(`${a} mortgages ${d}.`, `${a} ने ${d} को गिरवी रखा।`) : two(`${a} redeems ${d}.`, `${a} ने ${d} को छुड़ाया।`);
    case 'offer': return two(`${who(e.offer.from)} offers ${who(e.offer.to)} a deal.`, `${who(e.offer.from)} ने ${who(e.offer.to)} को सौदा दिया।`);
    case 'answer': return e.back ? two(`${who(e.offer.from)} takes the offer back.`, `${who(e.offer.from)} ने सौदा वापस लिया।`) : e.yes ? two(`${who(e.offer.to)} takes the offer.`, `${who(e.offer.to)} को सौदा मंज़ूर।`) : two(`${who(e.offer.to)} says no to the offer.`, `${who(e.offer.to)} को सौदा मंज़ूर नहीं।`);
    case 'debt': return two(`${a} must raise ${rupees(e.amount)} for ${who(e.to)}.`, `${a} को ${who(e.to)} के लिए ${rupees(e.amount)} जुटाने हैं।`); case 'bankrupt': return two(`${a} is bankrupt.`, `${a} दिवालिया।`); case 'over': return two(`${a} wins the game.`, `${a} की जीत!`);
  }
}
/** Whom a line is about, for its colour; 0: nobody. */
export const about = (e: GameEvent): number => ('id' in e ? e.id : e.k === 'pay' ? e.from || e.to : e.k === 'deed' ? e.to || e.from : e.k === 'offer' ? e.offer.from : e.k === 'answer' ? (e.back ? e.offer.from : e.offer.to) : 0);
