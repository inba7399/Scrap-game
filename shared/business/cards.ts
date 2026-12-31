/** Chance and Community: no lucky draw, the total of the dice that brought you there decides. Index 0 = total 2 ... 10 = total 12.
 *  Chance: odd is good, even is bad. Community: the other way round. How the effects are carried out: `card` in game.ts. */
export interface Card {
  text: string;
  /** From the bank; below 0: to the bank. */ cash?: number;
  /** From every other player; below 0: to every other player. */ each?: number;
  /** To the bank for every house and every hotel you own. */ build?: [house: number, hotel: number];
  /** You are carried to this space (with the money for passing GO), and it counts as if you had walked there, but what is free there cannot be bought: the bank sells only to those the dice brought. */ go?: number;
  jail?: true;
}
export const CHANCE: Card[] = [
  { text: 'The monsoon floods your shop. New stock costs you ₹3,000.', cash: -3000 },
  { text: 'Your mango pickle wins first prize at the food fair. The bank pays you ₹2,500.', cash: 2500 },
  { text: 'Your scooter gives up in the middle of the market. The mechanic wants ₹1,000.', cash: -1000 },
  { text: 'You catch the early train, and with a window seat! Go to GO and collect ₹2,000.', go: 0 },
  { text: 'New paint before the festival: pay ₹300 for each house and ₹1,000 for each hotel you own.', build: [300, 1000] },
  { text: 'Cricket final on the big screen: your tea stall sells out. Collect ₹1,500.', cash: 1500 },
  { text: 'Your cousin gets married and you bring the sweets. Give ₹500 to every player.', each: -500 },
  { text: 'You win a free flight. Go to Airways; if you pass GO, collect ₹2,000. You fly along, you cannot buy it this time.', go: 17 },
  { text: 'On the night train without a ticket, again! Go to Jail. No money for GO.', jail: true },
  { text: 'The old coins in the attic are worth a fortune. A museum pays you ₹3,000.', cash: 3000 },
  { text: 'Your phone falls into the temple tank. A new one costs you ₹2,000.', cash: -2000 },
];
export const COMMUNITY: Card[] = [
  { text: 'Your street wins the prize for the cleanest lane in town. Collect ₹3,000.', cash: 3000 },
  { text: 'A bad tooth, and the best dentist in town. Pay ₹2,000.', cash: -2000 },
  { text: 'The electricity bill was wrong all year. You get ₹1,000 back.', cash: 1000 },
  { text: 'New school books and uniforms for the children. Pay ₹1,000.', cash: -1000 },
  { text: 'It is your birthday, and everybody comes. Every player gives you ₹500.', each: 500 },
  { text: 'This year the festival lights for the whole street are on you. Pay ₹1,500.', cash: -1500 },
  { text: 'The doctor says: you need mountain air. Go to Shimla, to rest and not to buy.', go: 36 },
  { text: 'Your kite was the first one down, and you had a bet on it. Give ₹500 to every player.', each: -500 },
  { text: 'You have earned a break. Go to the Rest House, where every player gives you ₹100.', go: 10 },
  { text: 'The water tanks on the roofs are leaking: pay ₹200 for each house and ₹800 for each hotel you own.', build: [200, 800] },
  { text: 'Your savings book was full of interest. Collect ₹2,500.', cash: 2500 },
];
