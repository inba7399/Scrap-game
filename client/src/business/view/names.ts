/** What is printed on the board, in both languages. The screens use the same names. */
import { SQUARES } from '../../../../shared/business/board.ts';
import type { Lang } from '../store.ts';

const HINDI = [
  'वेतन लें', 'कोचीन', 'इंटरनेट', 'रेलवे', 'चंडीगढ़', 'आयकर', 'इंदौर', 'किस्मत', 'जयपुर',
  'जेल', 'दिल्ली', 'अहमदाबाद', 'बिजली', 'रोडवेज़', 'अमृतसर', 'गोवा', 'सिटी फंड', 'हैदराबाद',
  'क्लब', 'आगरा', 'लखनऊ', 'कानपुर', 'पटना', 'दार्जिलिंग', 'एयरवेज़', 'लद्दाख', 'शिमला',
  'विश्राम गृह', 'चेन्नई', 'ऊटी', 'बेंगलुरु', 'संपत्ति कर', 'मुंबई', 'जलमार्ग', 'कोलकाता', 'किस्मत',
];
/** Name of a space, for example 4 -> Chandigarh. */
export const nameOf = (square: number | { i: number }, lang: Lang): string => { const i = typeof square === 'number' ? square : square.i; return (lang === 'hi' ? HINDI[i] : SQUARES[i]?.name) ?? ''; };
/** The small words under the name of a corner; '' elsewhere. */
export const noteOf = (square: number, lang: Lang): string => {
  const hi = lang === 'hi', kind = SQUARES[square]?.kind;
  return kind === 'club' ? (hi ? 'सबको ₹100 दें' : 'Pay ₹100 each') : kind === 'rest' ? (hi ? 'सबसे ₹100 लें' : 'Get ₹100 each') : kind === 'go' ? '₹2,000' : '';
};
