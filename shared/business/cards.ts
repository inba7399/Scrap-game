/** Fortune and City Fund: no lucky draw, the total of the dice that brought you there decides. Index 0 = total 2 ... 10 = total 12.
 *  Fortune: odd is good, even is bad. City Fund: the other way round. How the effects are carried out: `card` in game.ts. */
export interface Card {
  text: { en: string; hi: string };
  /** From the bank; below 0: to the bank. */ cash?: number;
  /** From every other player; below 0: to every other player. */ each?: number;
  /** To the bank for every house and every hotel you own. */ build?: [house: number, hotel: number];
  /** You are carried to this space (with the salary if the way leads over it), and it counts as if you had walked there, but what is free there cannot be bought: the bank sells only to those the dice brought. */ go?: number;
  jail?: true;
}
/** Kind 'chance' on the board, called Fortune. */
export const CHANCE: Card[] = [
  { text: { en: 'The monsoon floods your shop. New stock costs you ₹3,000.', hi: 'बारिश का पानी दुकान में भर गया। नए माल के लिए ₹3,000 दीजिए।' }, cash: -3000 },
  { text: { en: 'Your mango pickle wins first prize at the food fair. The bank pays you ₹2,500.', hi: 'मेले में आपके आम के अचार को पहला इनाम! बैंक से ₹2,500 लीजिए।' }, cash: 2500 },
  { text: { en: 'Your scooter gives up in the middle of the market. The mechanic wants ₹1,000.', hi: 'बीच बाज़ार में स्कूटर बंद पड़ गया। मिस्त्री को ₹1,000 दीजिए।' }, cash: -1000 },
  { text: { en: 'You catch the early train, and with a window seat! Go to Collect Salary and take ₹2,000.', hi: 'सुबह की ट्रेन मिल गई, वह भी खिड़की वाली सीट! वेतन पर जाइए और ₹2,000 लीजिए।' }, go: 0 },
  { text: { en: 'New paint before the festival: pay ₹300 for each house and ₹1,000 for each hotel you own.', hi: 'त्योहार से पहले रंग-रोगन: हर मकान के ₹300 और हर होटल के ₹1,000 दीजिए।' }, build: [300, 1000] },
  { text: { en: 'Cricket final on the big screen: your tea stall sells out. Collect ₹1,500.', hi: 'बड़े पर्दे पर क्रिकेट का फ़ाइनल, और आपकी सारी चाय बिक गई! ₹1,500 लीजिए।' }, cash: 1500 },
  { text: { en: 'Your cousin gets married and you bring the sweets. Give ₹500 to every player.', hi: 'घर में शादी है और मिठाई आपकी तरफ़ से। हर खिलाड़ी को ₹500 दीजिए।' }, each: -500 },
  { text: { en: 'You win a free flight. Go to Airways; if you pass Collect Salary, take ₹2,000. You fly along, you cannot buy it this time.', hi: 'मुफ़्त हवाई टिकट मिला! एयरवेज़ पर जाइए। रास्ते में वेतन आए तो ₹2,000 लीजिए। इस बार बस सफ़र, ख़रीद नहीं सकते।' }, go: 24 },
  { text: { en: 'On the night train without a ticket, again! Go to Jail. No salary on the way.', hi: 'रात की ट्रेन में फिर बिना टिकट! सीधे जेल जाइए। रास्ते में वेतन नहीं मिलेगा।' }, jail: true },
  { text: { en: 'The old coins in the attic are worth a fortune. A museum pays you ₹3,000.', hi: 'घर में मिले पुराने सिक्के बहुत क़ीमती निकले। म्यूज़ियम से ₹3,000 लीजिए।' }, cash: 3000 },
  { text: { en: 'Your phone falls into the temple tank. A new one costs you ₹2,000.', hi: 'आपका फ़ोन मंदिर के तालाब में गिर गया। नए फ़ोन के ₹2,000 दीजिए।' }, cash: -2000 },
];
/** Kind 'community' on the board, called City Fund. */
export const COMMUNITY: Card[] = [
  { text: { en: 'Your street wins the prize for the cleanest lane in town. Collect ₹3,000.', hi: 'शहर की सबसे साफ़ गली आपकी! इनाम के ₹3,000 लीजिए।' }, cash: 3000 },
  { text: { en: 'A bad tooth, and the best dentist in town. Pay ₹2,000.', hi: 'दाँत में दर्द, और डॉक्टर शहर का सबसे अच्छा। ₹2,000 दीजिए।' }, cash: -2000 },
  { text: { en: 'The electricity bill was wrong all year. You get ₹1,000 back.', hi: 'साल भर बिजली का बिल ग़लत आया। ₹1,000 वापस लीजिए।' }, cash: 1000 },
  { text: { en: 'New school books and uniforms for the children. Pay ₹1,000.', hi: 'बच्चों की नई किताबें और स्कूल की ड्रेस। ₹1,000 दीजिए।' }, cash: -1000 },
  { text: { en: 'It is your birthday, and everybody comes. Every player gives you ₹500.', hi: 'आज आपका जन्मदिन है! हर खिलाड़ी आपको ₹500 देगा।' }, each: 500 },
  { text: { en: 'This year the festival lights for the whole street are on you. Pay ₹1,500.', hi: 'इस बार पूरी गली की त्योहार वाली लाइटें आपकी तरफ़ से। ₹1,500 दीजिए।' }, cash: -1500 },
  { text: { en: 'The doctor says: you need mountain air. Go to Shimla, to rest and not to buy.', hi: 'डॉक्टर ने कहा: पहाड़ की हवा खाइए। शिमला जाइए, आराम के लिए, ख़रीदने के लिए नहीं।' }, go: 26 },
  { text: { en: 'Your kite was the first one down, and you had a bet on it. Give ₹500 to every player.', hi: 'सबसे पहले आपकी पतंग कटी, और शर्त भी लगी थी। हर खिलाड़ी को ₹500 दीजिए।' }, each: -500 },
  { text: { en: 'You have earned a break. Go to the Rest House, where every player gives you ₹100.', hi: 'अब थोड़ा आराम कीजिए। विश्राम गृह जाइए, वहाँ हर खिलाड़ी आपको ₹100 देगा।' }, go: 27 },
  { text: { en: 'The water tanks on the roofs are leaking: pay ₹200 for each house and ₹800 for each hotel you own.', hi: 'छत की पानी की टंकियाँ टपक रही हैं। हर मकान के ₹200 और हर होटल के ₹800 दीजिए।' }, build: [200, 800] },
  { text: { en: 'Your savings book was full of interest. Collect ₹2,500.', hi: 'बचत खाते में अच्छा ब्याज जमा हो गया। ₹2,500 लीजिए।' }, cash: 2500 },
];
/** The card of an event `{ k: 'card', deck, n }`. */
export const cardOf = (deck: 'chance' | 'community', n: number): Card | undefined => (deck === 'chance' ? CHANCE : COMMUNITY)[n];
export const cardText = (deck: 'chance' | 'community', n: number, lang: 'en' | 'hi'): string => cardOf(deck, n)?.text[lang] ?? '';
