/** What has to be decided right now: buy, auction, jail, debt, an offer. One card at a time, at the edge of the board. */
import { useEffect, useRef, useState } from 'preact/hooks';
import { DEEDS, RULES } from '../../../../shared/business/board.ts';
import type { GameState, Why } from '../../../../shared/business/types.ts';
import { act, looked, me, mine, rupees, showing } from '../store.ts';
import { Btn, Clock, cx, Face, openPanel, play, snd, useFocus, Who } from './bits.tsx';
import { DeedCard, headStyle } from './deeds.tsx';
import { Built, Icon } from './icons.tsx';
import { can, playerOf, raise } from './rules.ts';
import { OfferCard } from './trade.tsx';
import { nameOf } from './words.ts';

const show = (i: number) => { looked.value = i; act.look?.(i); openPanel('deed'); };
function Buy({ s, wait }: { s: GameState; wait: boolean }) {
  const p = playerOf(s, s.asked)!, d = DEEDS[p.at]!, c = can.value, rest = p.cash - d.price;
  return (
    <>
      <header class="dhead"><h3>Buy {d.name}?</h3><Clock /></header>
      <div class="buyin"><DeedCard i={p.at} />
        <dl class="calc"><div><dt>Price</dt><dd>{rupees(d.price)}</dd></div><div><dt>You have</dt><dd>{rupees(p.cash)}</dd></div><div class={cx('last', rest < 0 && 'bad')}><dt>{rest < 0 ? 'Missing' : 'Left after it'}</dt><dd>{rupees(Math.abs(rest))}</dd></div></dl></div>
      {c.buy ? null : <p class="whynot">{c.why || 'You cannot buy it now.'} {c.mortgage.some((x) => x.ok) ? 'You can mortgage something first.' : ''}</p>}
      <div class="btns two buyb"><Btn skin="gold" main={c.buy} label={`Buy for ${rupees(d.price)}`} off={wait || !c.buy} onClick={() => play({ a: 'buy' })} /><Btn skin="paper" main={!c.buy} icon="hammer" label="Auction it" off={wait || !c.pass} onClick={() => play({ a: 'pass' })} />{!c.buy && c.mortgage.some((x) => x.ok) ? <Btn skin="navy" icon="deeds" label="My deeds" hot="M" onClick={() => openPanel('mine')} /> : null}</div>
    </>
  );
}
function Auction({ s, wait }: { s: GameState; wait: boolean }) {
  const a = s.auction!, d = DEEDS[a.deed]!, c = can.value, on = mine.value.includes(s.asked) && !!c.bid, p = playerOf(s, me.value), least = c.bid?.min ?? a.bid + RULES.minBid, most = c.bid?.max ?? 0, [own, set] = useState<number | null>(null);
  useEffect(() => { if (own !== null && own < least) set(null); }, [least]);
  const v = own ?? least, still = a.in.includes(me.value), bid = (to: number) => { if (c.bid && to >= least && to <= most) { play({ a: 'bid', to }); set(null); } else snd('no'); };
  return (
    <>
      <header class="dhead auc" style={headStyle(d)}><button type="button" class="lot" data-nav onClick={() => show(a.deed)}><b>{d.name}</b><small>Printed price {rupees(d.price)}</small></button><Clock /></header>
      <div class="bidnow" key={`${a.bid}`}><span><small>{a.by ? 'Highest bid' : 'No bid yet'}</small><strong>{a.by ? rupees(a.bid) : `from ${rupees(least)}`}</strong></span>{a.by ? <span class="by"><Face id={a.by} /><Who id={a.by} /></span> : null}</div>
      <ul class="bidders">{s.players.filter((q) => !q.out).map((q) => <li key={q.id} class={cx(!a.in.includes(q.id) && 'gone', s.asked === q.id && 'cur')}><Face id={q.id} t={q.token} /><span>{nameOf(q.id)}</span></li>)}</ul>
      {still && p ? <>
        <p class="bidturn">{on ? <><Who id={me.value} />, your bid. You have {rupees(p.cash)}.</> : <><Who id={s.asked} /> is thinking.</>}</p>
        <div class="btns three">{[100, 500, 1000].map((n) => { const to = Math.max(least, a.bid + n); return <Btn key={n} skin="navy" label={rupees(to)} sub={`+${n.toLocaleString('en-IN')}`} off={wait || !on || to > most} onClick={() => bid(to)} />; })}</div>
        <div class="free"><label class="amount"><span>₹</span><input type="text" inputMode="numeric" aria-label="Your bid" value={v.toLocaleString('en-IN')} disabled={!on} data-nav onFocus={(e) => e.currentTarget.select()} onInput={(e) => set(Math.min(most, Number(e.currentTarget.value.replace(/\D/g, '')) || 0))} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); bid(v); } }} onBlur={() => { scrollTo(0, 0); if (own !== null && own < least) set(null); }} /></label>
          <Btn skin="gold" main icon="hammer" label={`Bid ${rupees(Math.max(v, 0))}`} off={wait || !on || v < least || v > most} onClick={() => bid(v)} /></div>
        <Btn skin="paper" label="I am out" cls="wide" off={wait || !c.fold} onClick={() => play({ a: 'fold' })} /></>
        : <p class="bidturn">You are out of this auction. {s.asked ? <><Who id={s.asked} /> is thinking.</> : null}</p>}
    </>
  );
}
function Jail({ s, wait }: { s: GameState; wait: boolean }) {
  const c = can.value, p = playerOf(s, s.asked)!;
  return (
    <>
      <header class="dhead"><Icon n="bars" /><h3>You are in jail</h3><Clock /></header>
      <p class="plain">Turn {Math.max(1, p.jailTurns)} of {RULES.jailTurns}. A double sets you free. After three turns you walk free anyway.</p>
      <div class="btns"><Btn skin="gold" main icon="dice" label="Throw for a double" sub={s.tries === 1 ? 'Last throw this turn' : `${s.tries} throws left this turn`} off={wait || !c.throw} onClick={() => play({ a: 'throw' })} /><Btn skin="paper" icon="coins" label={`Pay ${rupees(RULES.fine)}`} sub={c.fine ? 'Then throw and walk as usual' : c.why || 'Not possible now'} off={wait || !c.fine} onClick={() => play({ a: 'fine' })} /></div>
    </>
  );
}
const FOR: Partial<Record<Why, string>> = { rent: 'rent', income: 'income tax', wealth: 'wealth tax', club: 'the Club', rest: 'the Rest House', chance: 'a Chance card', community: 'a Community card', fine: 'jail', interest: 'interest' };
function Debt({ s, wait }: { s: GameState; wait: boolean }) {
  const q = s.debt!, c = can.value, cash = playerOf(s, s.asked)?.cash ?? 0, miss = Math.max(0, q.amount - cash), [sure, ask] = useState(false);
  // First what is enough on its own, the smallest of it on top; then the biggest of the rest.
  const all = [...c.sell.map((x) => ({ ...x, a: 'sell' as const })), ...c.mortgage.map((x) => ({ ...x, a: 'mortgage' as const }))].filter((x) => x.ok).sort((x, y) => { const p = x.cash >= miss, r = y.cash >= miss; return p !== r ? (p ? -1 : 1) : p ? x.cash - y.cash : y.cash - x.cash; });
  if (sure) return (
    <>
      <header class="dhead"><h3>Really give up?</h3></header><p class="plain">You are out of the game. {q.to ? <>Everything you own goes to <Who id={q.to} />.</> : 'The bank takes everything you own and auctions your deeds.'}</p>
      <div class="btns two"><Btn skin="gold" icon="back" label="Keep playing" first onClick={() => ask(false)} /><Btn skin="red" label="Yes, give up" off={wait} onClick={() => play({ a: 'giveup' })} /></div>
    </>
  );
  return (
    <>
      <header class="dhead"><h3>You need <span class="n">{rupees(q.amount)}</span></h3><Clock /></header>
      <p class="plain">{FOR[q.why] ? `For ${FOR[q.why]}, ` : 'Owed '}to {q.to ? <Who id={q.to} /> : 'the bank'}. Sell or mortgage until you have it.{raise(s, s.asked) < q.amount ? <b> That alone will not be enough: try to trade.</b> : null}</p>
      <div class="need"><span class="gauge"><i style={{ transform: `scaleX(${Math.min(1, cash / Math.max(1, q.amount))})` }} /></span><span>You have <b>{rupees(cash)}</b></span><span class="miss">Missing <b>{rupees(miss)}</b></span></div>
      <div class="scroll raise">{all.length ? all.map((x) => { const d = DEEDS[x.deed]!; return <button key={x.a + x.deed} type="button" class="raise1" style={headStyle(d)} data-nav disabled={wait} onClick={() => { snd('click'); play({ a: x.a, deed: x.deed }); }}><i /><span><b>{d.name}</b><small>{x.a === 'sell' ? (s.deeds[x.deed]!.houses === 4 ? 'Give back the hotel' : 'Give back a house') : 'Mortgage it'}</small></span>{x.a === 'sell' ? <Built n={s.deeds[x.deed]!.houses} /> : null}<strong class={x.cash >= miss ? 'enough' : ''}>+{rupees(x.cash)}</strong></button>; }) : <p class="none">There is nothing left to sell or mortgage.</p>}</div>
      <div class="btns two">{c.trade ? <Btn skin="navy" icon="trade" label="Trade" hot="T" off={wait} onClick={() => openPanel('trade')} /> : null}<Btn skin="paper" label="Give up" off={wait || !c.giveup} onClick={() => ask(true)} /></div>
    </>
  );
}
export type Kind = 'buy' | 'auction' | 'jail' | 'debt' | 'offer' | null;
/** What the table asks us, null: nothing that needs a card. An auction is shown to everybody.
 *  The phase alone does not say it: while "sold" or "paid" is being shown, the lot or the debt is gone already and the phase is still the old one. */
export function kindOf(s: GameState): Kind {
  const ours = mine.value.includes(s.asked); if (s.phase === 'over') return null;
  if (s.offer) return ours && s.offer.to === s.asked ? 'offer' : null; if (s.phase === 'auction') return s.auction ? 'auction' : null; if (!ours) return null;
  if (s.phase === 'buy') return 'buy'; if (s.phase === 'debt') return s.debt ? 'debt' : null; return s.phase === 'roll' && playerOf(s, s.asked)?.jailed ? 'jail' : null;
}
/** Bids and sales follow each other quickly: these two cards stay while their little pictures play, only the buttons wait. */
export const stays = (k: Kind) => k === 'auction' || k === 'debt';
/** s and kind come from the same moment: a card never reads a state in which its own question is over. */
export function DealCard({ kind, s }: { kind: Exclude<Kind, null>; s: GameState }) {
  const wait = !!showing.value, ref = useRef<HTMLDivElement>(null); useFocus(ref, `${kind}${s.asked}${s.auction?.bid ?? ''}`);
  return (
    <div class={cx('deal', `d-${kind}`)} ref={ref} role="region" aria-label="Your decision" key={kind}>
      {kind === 'buy' ? <Buy s={s} wait={wait} /> : kind === 'auction' ? <Auction s={s} wait={wait} /> : kind === 'jail' ? <Jail s={s} wait={wait} /> : kind === 'debt' ? <Debt s={s} wait={wait} /> : <OfferCard s={s} o={s.offer!} wait={wait} />}
    </div>
  );
}
