/** The board: 40 spaces, 24 cities in eight colours, six companies in three pairs. Numbers are in rupees. */
import { GROUPS, type Deed, type Square, type SquareKind } from './types.ts';

type City = [name: string, line: string, group: number, price: number, rent: number[], house: number];
type Company = [name: string, line: string, partner: number, price: number, rent: number[]];
const S = (kind: SquareKind, name: string) => ({ kind, name });
// Found by hand with tests/business-numbers: with them four players need about an hour until only one is left.
const RAW: (ReturnType<typeof S> | { city: City } | { company: Company })[] = [
  S('go', 'GO'),
  { city: ['Goa', 'Calangute Beach', 0, 2400, [200, 1300, 3700, 6800, 9600], 1200] }, S('community', 'Community'), { city: ['Ahmedabad', 'Teen Darwaza', 0, 2800, [300, 1500, 4100, 7400, 10500], 1200] }, { city: ['Jaipur', 'Hawa Mahal', 0, 3000, [300, 1700, 4400, 8000, 11000], 1200] },
  { company: ['Railways', 'All lines', 15, 9600, [1200, 2600]] }, { city: ['Pune', 'Shaniwar Wada', 1, 3200, [300, 1800, 4600, 8400, 11500], 1600] }, S('chance', 'Chance'), { city: ['Nagpur', 'Orange City', 1, 2800, [300, 1500, 4100, 7600, 11000], 1600] }, { city: ['Mumbai', 'Nariman Point', 1, 8600, [1000, 4800, 11000, 18000, 24000], 3200] },
  S('jail', 'Jail'),
  { city: ['Hyderabad', 'Charminar', 2, 4000, [400, 2200, 5800, 10500, 14000], 2000] }, { company: ['Electric Company', 'Light for all', 25, 3000, [400, 1100]] }, { city: ['Bengaluru', 'MG Road', 2, 5600, [600, 3100, 7600, 13000, 18000], 2400] }, { city: ['Mysuru', 'Palace Road', 2, 3400, [300, 1900, 4900, 8800, 12500], 2000] },
  { company: ['City Bus', 'Every five minutes', 5, 3600, [600, 1400]] }, { city: ['Chennai', 'Marina Beach', 3, 6000, [600, 3300, 8000, 14000, 19000], 2800] }, { company: ['Airways', 'Coast to coast', 35, 10600, [1400, 3000]] }, { city: ['Ooty', 'Tea Gardens', 3, 2600, [300, 1300, 3600, 6600, 9200], 1600] }, { city: ['Kochi', 'Fort Kochi', 3, 4200, [400, 2200, 5600, 10000, 13500], 2000] },
  S('club', 'Club'),
  { city: ['Lucknow', 'Hazratganj', 4, 4400, [400, 2400, 6200, 11000, 15000], 2000] }, S('chance', 'Chance'), { city: ['Patna', 'Golghar', 4, 3000, [300, 1700, 4400, 8000, 11000], 1600] }, { city: ['Agra', 'Taj Ganj', 4, 5000, [500, 2800, 6800, 12000, 16500], 2400] },
  { company: ['Water Works', 'Clean and cold', 12, 3200, [400, 1100]] }, { city: ['Kolkata', 'Park Street', 5, 7000, [800, 3900, 9200, 15500, 21000], 3200] }, { city: ['Darjeeling', 'Toy Train Road', 5, 2600, [300, 1400, 3900, 7200, 10000], 1600] }, S('income', 'Income Tax'), { city: ['Guwahati', 'River Front', 5, 3600, [400, 2000, 5200, 9400, 13000], 2000] },
  S('police', 'Go to Jail'),
  { city: ['Chandigarh', 'Rose Garden', 6, 3800, [400, 2400, 6200, 11500, 15500], 2000] }, { city: ['Amritsar', 'Hall Bazaar', 6, 4600, [500, 2900, 7400, 13500, 18000], 2400] }, S('community', 'Community'), { city: ['Delhi', 'Connaught Place', 6, 8000, [900, 4700, 11000, 18000, 23500], 3200] },
  { company: ['Motor Boat', 'Harbour tours', 17, 5400, [800, 1800]] }, { city: ['Shimla', 'The Ridge', 7, 3400, [400, 2200, 5600, 10000, 14000], 2000] }, S('wealth', 'Wealth Tax'), { city: ['Srinagar', 'Dal Lake', 7, 5000, [600, 3200, 7600, 13500, 18500], 2400] }, { city: ['Leh', 'Ladakh Road', 7, 4400, [500, 2800, 7000, 12500, 17000], 2200] },
];
export const DEEDS: (Deed | null)[] = RAW.map((q, i) => {
  if ('city' in q) { const [name, line, group, price, rent, house] = q.city; return { i, kind: 'city', name, line, group, price, rent, house, hotel: house, partner: -1, mortgage: price / 2 }; }
  if ('company' in q) { const [name, line, partner, price, rent] = q.company; return { i, kind: 'company', name, line, group: -1, price, rent, house: 0, hotel: 0, partner, mortgage: price / 2 }; }
  return null;
});
export const SQUARES: Square[] = RAW.map((q, i) => ('kind' in q ? { i, kind: q.kind, name: q.name } : { i, kind: 'city' in q ? 'city' : 'company', name: DEEDS[i]!.name }));
const BY_GROUP = GROUPS.map((_, g) => DEEDS.filter((d): d is Deed => d?.group === g));
/** The three cities of a colour, in the order of the board. */ export const cities = (group: number): readonly Deed[] => BY_GROUP[group] ?? [];
export const JAIL = 10, CLUB = 20, POLICE = 30;
/** Amounts of the rule book and the picture. */
export const RULES = { go: 2000, fine: 500, perSite: 100, perBuilding: 100, taxMost: 500, club: 100, rest: 100, interest: 0.1, houses: 32, hotels: 12, jailTurns: 3, tries: 3, minBid: 100 } as const;
