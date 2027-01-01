/** Every sentence the rules, the room and the server say to a player, in one place, so that the screens can translate all of them: `Can.why`, `Do.why`, `checkOffer`, {t:'no'} and {t:'error'}.
 *  They always travel in English. A screen asks `understand` which one it is and what stands in the holes, and fills its own version of it with `fill`. */
export const SENTENCES = {
  // not the moment for it
  wait: 'Wait for your turn.', over: 'The game is over.', notNow: 'Not now.', debtFirst: 'Pay your debt first.', answerFirst: 'Answer the offer first.', waitAnswer: 'Wait for the answer, or take your offer back.', decideFirst: 'Decide about this deed first.', throwFirst: 'Throw the dice first.',
  noSeat: 'You do not sit at this table.', out: 'You are out of this game.', noMove: 'That is not a move.',
  // money
  more: 'You need {amount} more.', moreToBuy: 'You need {amount} more to buy {deed}.', owe: 'You owe {amount} and still need {missing}.', wayOut: 'The way out costs {amount}.', poor: 'You do not have enough money.', notThatMuch: 'You do not have that much money.',
  // building and selling
  notYours: 'This deed is not yours.', company: 'Nothing is built on a company.', hotelThere: 'There is a hotel already.', three: 'You need all three {color} cities.', hotelThree: 'A hotel needs all three {color} cities.', pawned: 'Lift the mortgage on {deed} first.', buildEvenly: 'Build evenly: {deed} is next.',
  noHouse: 'The bank has no house left. Wait until one comes back.', noHotel: 'The bank has no hotel left. Wait until one comes back.', bare: 'There is no building here.', sellEvenly: 'Give back evenly: {deed} is next.',
  // mortgages
  mortgaged: 'It is mortgaged already.', notMortgaged: 'It is not mortgaged.', buildingsFirst: 'Give back the buildings first.',
  // buying, auction, jail
  nothingToBuy: 'There is nothing to buy now.', noAuction: 'There is no auction now.', noBid: 'That is not a bid.', bidLeast: 'Bid at least {amount}.', notJailed: 'You are not in jail.', payBefore: 'You can only pay before you throw.',
  // trading
  noSense: 'This offer makes no sense.', otherPlayer: 'Choose another player.', oneDeed: 'Choose at least one deed.', giveYours: 'You can only give what is yours.', notTheirs: 'The other player does not own that.', theyPoor: 'The other player does not have that much money.', enoughOffers: 'That is enough offers for one turn.',
  tenPercent: 'You could not pay the bank 10% for the mortgaged deeds.', theirTenPercent: 'The other player could not pay the bank 10% for the mortgaged deeds.', noOffer: 'You have made no offer.', noOfferToYou: 'Nobody has made you an offer.',
  // the room
  taken: '{token} is taken.', notReady: 'Someone is not ready yet.', twoPlayers: 'You need at least two players.', notRunning: 'The game is not running.', tooLate: 'Too late, the game has moved on.', failed: 'That did not work.',
  tableFull: 'That table is full.', begun: 'That game has already begun, and there is no free seat.', otherWindow: 'You opened this game in another window.', kicked: 'The host took you out of the room.', kickedGame: 'The host took you out of this game.',
  // the server
  updated: 'The game was updated. Reload the page.', serverFull: 'The server is full. Try again later.', noRoom: 'There is no room {code}.', stampede: '{code} is a room of Scrapyard Stampede.', kart: '{code} is a room of Patchwork Prix.',
} as const;
export type Sentence = keyof typeof SENTENCES;
type Holes<T extends string> = T extends `${string}{${infer H}}${infer R}` ? H | Holes<R> : never;
/** What can stand in a hole. amount, missing: money, already written as ₹1,200. deed: a name in DEEDS. color: a name in GROUPS in small letters. token: a name in TOKENS. code: of a room. */
export type Hole = Holes<(typeof SENTENCES)[Sentence]>;
export const fill = (template: string, values: Partial<Record<string, string>>) => template.replace(/\{(\w+)\}/g, (all, h: string) => values[h] ?? all);
export const say = <K extends Sentence>(key: K, ...[values]: [Holes<(typeof SENTENCES)[K]>] extends [never] ? [] : [Record<Holes<(typeof SENTENCES)[K]>, string>]): string => (values ? fill(SENTENCES[key], values) : SENTENCES[key]);

const SHAPE: Partial<Record<string, string>> = { amount: '₹[\\d,]+', missing: '₹[\\d,]+', code: '.{0,4}' };
let forms: [Sentence, RegExp][] | null = null;
/** Which sentence this is, and what stands in its holes. null: none of them (a page that is older than the server); then it is shown as it is. */
export function understand(text: string): { key: Sentence; values: Partial<Record<Hole, string>> } | null {
  forms ??= (Object.keys(SENTENCES) as Sentence[]).map((k) => [k, new RegExp('^' + SENTENCES[k].replace(/[.?]/g, '\\$&').replace(/\{(\w+)\}/g, (_, h: string) => `(?<${h}>${SHAPE[h] ?? '.+'})`) + '$', 'u')]);
  for (const [key, form] of forms) { const m = form.exec(text); if (m) return { key, values: { ...m.groups } }; }
  return null;
}
