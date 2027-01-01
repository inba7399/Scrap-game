/** The board of the Business Game: 36 spaces as in the owner's picture, 21 cities in seven colours of three, six companies in three pairs. Numbers are in rupees.
 *  0 = Collect Salary (lower right corner), then clockwise: 9 = Jail (lower left), 18 = Club (upper left), 27 = Rest House (upper right). */
import { GROUPS, type Deed, type Square, type SquareKind } from './types.ts';

type City = [name: string, line: string, group: number, price: number, rent: number[], house: number];
type Company = [name: string, line: string, partner: number, price: number, rent: number[]];
const S = (kind: SquareKind, name: string) => ({ kind, name });
// Three neighbours on the way round share a colour (the owner's video): 21 cities, seven colours.
const BROWN = 0, BLUE = 1, PINK = 2, ORANGE = 3, RED = 4, YELLOW = 5, GREEN = 6;
// Prices: the owner's picture. Rents and houses were found with tests/business-numbers: four players need about an hour until one is left.
const RAW: (ReturnType<typeof S> | { city: City } | { company: Company })[] = [
  S('go', 'Collect Salary'),
  { city: ['Cochin', 'Marine Drive', BROWN, 3000, [300, 1600, 3900, 7000, 9500], 2000] }, { company: ['Internet', 'Fast and far', 12, 6000, [900, 2000]] }, { company: ['Railways', 'All lines', 13, 9500, [1300, 2800]] }, { city: ['Chandigarh', 'Rose Garden', BROWN, 4000, [400, 2200, 5000, 9000, 13000], 2500] },
  S('income', 'Income Tax'), { city: ['Indore', 'Sarafa Bazaar', BROWN, 1500, [150, 700, 1700, 3000, 4200], 1000] }, S('chance', 'Fortune'), { city: ['Jaipur', 'Hawa Mahal Road', BLUE, 3000, [300, 1400, 3500, 6000, 8500], 2000] },
  S('jail', 'Jail'),
  { city: ['Delhi', 'Connaught Place', BLUE, 6000, [600, 3500, 8500, 15000, 21500], 3500] }, { city: ['Ahmedabad', 'Riverfront', BLUE, 4000, [400, 2300, 5500, 10000, 14000], 2500] }, { company: ['Electricity', 'Light for all', 2, 3500, [500, 1300]] }, { company: ['Roadways', 'Every five minutes', 3, 3500, [500, 1300]] },
  { city: ['Amritsar', 'Hall Bazaar', PINK, 4500, [450, 2400, 6000, 10000, 14500], 2500] }, { city: ['Goa', 'Calangute Beach', PINK, 4000, [400, 2100, 5000, 9000, 13000], 2500] }, S('community', 'City Fund'), { city: ['Hyderabad', 'Banjara Hills', PINK, 3500, [350, 1800, 4500, 8000, 11000], 2000] },
  S('club', 'Club'),
  { city: ['Agra', 'Taj Ganj', ORANGE, 6500, [700, 3200, 8000, 13500, 19500], 3500] }, { city: ['Lucknow', 'Hazratganj', ORANGE, 3000, [300, 1700, 4200, 7500, 10500], 2000] }, { city: ['Kanpur', 'Mall Road', ORANGE, 4000, [400, 1900, 4700, 8000, 12000], 2500] }, { city: ['Patna', 'Ganga Ghat', RED, 2000, [200, 950, 2300, 4000, 5500], 1500] },
  { city: ['Darjeeling', 'Toy Train Road', RED, 2500, [250, 1300, 3200, 5500, 8000], 1500] }, { company: ['Airways', 'Coast to coast', 33, 11000, [1500, 3200]] }, { city: ['Ladakh', 'Leh Market', RED, 6500, [700, 3600, 8500, 15000, 21500], 3500] }, { city: ['Shimla', 'The Ridge', YELLOW, 3500, [350, 1900, 4500, 8000, 11500], 2000] },
  S('rest', 'Rest House'),
  { city: ['Chennai', 'Marina Beach', YELLOW, 7000, [750, 3800, 9000, 16000, 23000], 4000] }, { city: ['Ooty', 'Tea Gardens', YELLOW, 2500, [250, 1300, 3100, 5500, 8000], 1500] }, { city: ['Bengaluru', 'MG Road', GREEN, 5000, [500, 2700, 6500, 11500, 16000], 3000] }, S('wealth', 'Wealth Tax'),
  { city: ['Mumbai', 'Nariman Point', GREEN, 9000, [950, 5500, 13000, 23000, 32500], 5000] }, { company: ['Waterways', 'Harbour to harbour', 24, 3000, [450, 1200]] }, { city: ['Kolkata', 'Park Street', GREEN, 4000, [400, 2300, 5500, 10000, 14000], 2500] }, S('chance', 'Fortune'),
];
export const SIZE = RAW.length, SALARY = 0, JAIL = 9, CLUB = 18, REST = 27;
export const DEEDS: (Deed | null)[] = RAW.map((q, i) => {
  if ('city' in q) { const [name, line, group, price, rent, house] = q.city; return { i, kind: 'city', name, line, group, price, rent, house, hotel: house, partner: -1, mortgage: price / 2 }; }
  if ('company' in q) { const [name, line, partner, price, rent] = q.company; return { i, kind: 'company', name, line, group: -1, price, rent, house: 0, hotel: 0, partner, mortgage: price / 2 }; }
  return null;
});
export const SQUARES: Square[] = RAW.map((q, i) => ('kind' in q ? { i, kind: q.kind, name: q.name } : { i, kind: 'city' in q ? 'city' : 'company', name: DEEDS[i]!.name }));
const BY_GROUP = GROUPS.map((_, g) => DEEDS.filter((d): d is Deed => d?.group === g));
/** The cities of a colour, in the order of the board. */ export const cities = (group: number): readonly Deed[] => BY_GROUP[group] ?? [];
/** Every colour has so many cities. Who owns all of them gets double rent and may build. */ export const ENOUGH = 3;
/** Amounts of the rule book and the picture. */
export const RULES = { go: 2000, fine: 500, perSite: 100, perBuilding: 100, taxMost: 500, club: 100, rest: 100, interest: 0.1, houses: 32, hotels: 12, jailTurns: 3, tries: 3, minBid: 100 } as const;
