/** Indian Business: the words everybody uses. The game itself is in game.ts, the board in board.ts. No browser and no Node here. */

/** Colour groups in the order of the board, three cities each. */
export const GROUPS = [
  { id: 'brown', name: 'Brown', color: '#8a4b2a' }, { id: 'sky', name: 'Sky blue', color: '#8ec9ee' }, { id: 'magenta', name: 'Magenta', color: '#b23a94' }, { id: 'orange', name: 'Orange', color: '#ee8a22' },
  { id: 'red', name: 'Red', color: '#d4282c' }, { id: 'yellow', name: 'Yellow', color: '#f2d21f' }, { id: 'green', name: 'Green', color: '#1f8a45' }, { id: 'blue', name: 'Blue', color: '#1f5fae' },
] as const;
export type SquareKind = 'go' | 'city' | 'company' | 'chance' | 'community' | 'income' | 'wealth' | 'jail' | 'club' | 'police';
/** One of the 40 spaces, 0 = GO, then clockwise as the tokens walk. What can be bought has a deed with the same number. */
export interface Square { i: number; kind: SquareKind; name: string }
/** Title deed. rent of a city: bare site, 1, 2, 3 houses, hotel. rent of a company: alone, together with its partner. */
export interface Deed {
  i: number; kind: 'city' | 'company'; name: string; /** Second line on the card. */ line: string; /** Index in GROUPS, -1 for a company. */ group: number; price: number; rent: number[];
  /** Price of one house. */ house: number; /** Price of the hotel on top of three houses. */ hotel: number; /** Companies: square of the partner. */ partner: number; /** Half the price. */ mortgage: number;
}

export interface PlayerState {
  /** Seat number 1..4, also the colour. */ id: number; /** Index in TOKENS. */ token: number; cash: number; /** Square. */ at: number;
  jailed: boolean; /** Turns begun in jail. */ jailTurns: number;
  /** 0: plays. Otherwise the place it finished in (4 = first one out). */ out: number;
}
/** houses: 0..3, 4 = hotel. paid: number of the turn in which a mortgaged deed changed hands and its interest was paid; until the new owner's next own turn is over it can be lifted without interest. Otherwise 0. */
export interface DeedState { owner: number; houses: number; mortgaged: boolean; paid: number }
/** give and get are deeds (squares) from the view of `from`; cash above 0: `from` pays it, below 0: `from` receives it. */
export interface Offer { from: number; to: number; give: number[]; get: number[]; cash: number }
/** order: everybody throws, the highest begins. roll: the player on turn throws (or, in jail, pays). buy: takes the deed or lets the bank auction it. debt: must raise money. end: may still trade and build, then ends the turn. over: finished. */
export type Phase = 'order' | 'roll' | 'buy' | 'auction' | 'debt' | 'end' | 'over';
export interface GameState {
  phase: Phase; /** Whose turn it is. */ turn: number; /** Who has to do something now: the bidder in an auction, the debtor, the one who was made an offer. */ asked: number; /** Counts the turns, from 1. */ round: number;
  dice: [number, number]; /** Doubles in a row this turn. */ doubles: number; /** Throws again after this move. */ again: boolean; /** Throws left in jail this turn. */ tries: number;
  players: PlayerState[]; /** By square, null where nothing can be bought. */ deeds: (DeedState | null)[];
  /** What the bank has left to build with. */ houses: number; hotels: number;
  /** Totals of the first throw, by player id; 0: no longer in the running after an equal highest throw. */ order: Record<number, number>;
  auction: { deed: number; bid: number; /** Highest bidder, 0: nobody. */ by: number; /** Who is still in, in the order in which they are asked: in[0] now. */ in: number[] } | null;
  /** to 0: the bank. */ debt: { from: number; to: number; amount: number; why: Why; deed?: number } | null;
  offer: Offer | null;
  /** Shorter game: milliseconds left, -1: no time limit. */ left: number;
  /** Place, id and total worth, best first. Only when over. */ result: { id: number; worth: number }[];
  /** For the rules and the bots, nothing to show. todo: what comes next as soon as nobody is asked. begun: by colour, who has built there and may go on without all three (bit 1 << id). offers: made in this turn. refused: the last offers that were turned down. */
  todo?: Todo[]; begun?: number[]; offers?: number; refused?: string[];
}
/** stop: do what the space says. rest: the move is done, throw again or end the turn. */
export type Todo = { t: 'pay'; from: number; to: number; amount: number; why: Why; deed?: number } | { t: 'auction'; deed: number } | { t: 'stop'; /** Brought here by a card, not by the dice: the bank does not sell then (rule 6). */ carried?: boolean } | { t: 'rest' };
export type Why = 'rent' | 'price' | 'auction' | 'income' | 'wealth' | 'chance' | 'community' | 'club' | 'rest' | 'fine' | 'go' | 'house' | 'hotel' | 'sell' | 'mortgage' | 'lift' | 'interest' | 'trade' | 'bankrupt' | 'deal';

export type Action =
  | { a: 'throw' } | { a: 'fine' } | { a: 'buy' } | { a: 'pass' } | { a: 'bid'; to: number } | { a: 'fold' }
  | { a: 'build'; deed: number } | { a: 'sell'; deed: number } | { a: 'mortgage'; deed: number } | { a: 'lift'; deed: number }
  | { a: 'offer'; offer: Offer } | { a: 'answer'; yes: boolean } | { a: 'withdraw' }
  /** The player on turn cannot or will not go on: all goes to the creditor. */ | { a: 'giveup' } | { a: 'end' };

/** What happened, for pictures and sound. Each one goes out together with the state right after it, so a screen never has to work anything out. */
export type GameEvent =
  | { k: 'dice'; id: number; a: number; b: number; why: 'order' | 'move' | 'jail' }
  | { k: 'first'; id: number } | { k: 'turn'; id: number }
  /** steps below 0: backwards. straight: carried there (jail, a card), not walked. */ | { k: 'move'; id: number; from: number; to: number; steps: number; straight: boolean }
  /** from or to 0: the bank. */ | { k: 'pay'; from: number; to: number; amount: number; why: Why; deed?: number }
  | { k: 'offer4'; id: number; deed: number }
  | { k: 'deed'; deed: number; from: number; to: number; why: Why }
  | { k: 'auction'; deed: number } | { k: 'bid'; id: number; to: number } | { k: 'fold'; id: number } | { k: 'unsold'; deed: number }
  /** n: 0..10, total - 2. */ | { k: 'card'; id: number; deck: 'chance' | 'community'; n: number }
  | { k: 'jail'; id: number } | { k: 'free'; id: number; how: 'doubles' | 'fine' | 'time' }
  /** houses: how many stand there now. */ | { k: 'build'; id: number; deed: number; houses: number } | { k: 'unbuild'; id: number; deed: number; houses: number }
  | { k: 'mortgage'; id: number; deed: number; on: boolean }
  | { k: 'offer'; offer: Offer } /** back: taken back by the one who made it. */ | { k: 'answer'; offer: Offer; yes: boolean; back?: boolean }
  | { k: 'debt'; id: number; to: number; amount: number } | { k: 'bankrupt'; id: number; to: number } | { k: 'over'; id: number };
export interface Step { e: GameEvent; s: GameState }

export interface Setup {
  /** In the order in which they sit, 2 to 4. */ players: { id: number; token: number }[];
  /** 30 000, 40 000 or 50 000 for everybody. */ cash: number;
  /** Shorter game: minutes; two deeds are dealt to everybody and paid. 0: until one is left. */ minutes: number;
}
export const TOKENS = [
  { id: 'car', name: 'Taxi' }, { id: 'auto', name: 'Auto rickshaw' }, { id: 'elephant', name: 'Elephant' }, { id: 'bat', name: 'Cricket bat' }, { id: 'ring', name: 'Royal ring' }, { id: 'kettle', name: 'Chai kettle' },
] as const;
/** By seat number - 1, like the mats in the picture. */
export const PLAYER_COLORS = ['#2f6fb2', '#c4343a', '#2f8f4e', '#e0ab2b'] as const;
export const MAX_PLAYERS = 4;
