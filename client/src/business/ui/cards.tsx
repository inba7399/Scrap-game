/** The windows that lie over the board: what has to be decided (buy, auction, jail, debt, an offer), the Fortune and City Fund card that turns over, whose turn it is, and the end. */
import { effect, signal } from '@preact/signals';
import type { RefObject } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { DEEDS, RULES } from '../../../../shared/business/board.ts';
import { cardOf, cardText } from '../../../../shared/business/cards.ts';
import type { GameEvent, GameState, Why } from '../../../../shared/business/types.ts';
import { act, colorOf, game, isHost, log, looked, me, mine, offline, room, rupees, settings, showing } from '../store.ts';
import { Amount, Btn, cx, Face, hush, openPanel, play, Ribbon, Rich, Slider, snd, useFocus, Who, Win } from './bits.tsx';
import { DeedCard } from './deeds.tsx';
import { Built, Cloud, Horns, Icon } from './icons.tsx';
import { can, headStyle, playerOf, raise } from './rules.ts';
import { type Key, place, t, why } from './text.ts';
import { OfferCard } from './trade.tsx';
import { who } from './words.ts';

/** The board has been quiet for a moment. Between two pictures it is quiet for an instant only: nothing may flash up there. */
export const calm = signal(false);
effect(() => { if (showing.value) { calm.value = false; return; } const w = setTimeout(() => { calm.value = true; }, 60); return () => clearTimeout(w); });
/** The card is put aside to look at the board. */ export const peek = signal(false);
/** A new question: a tap that was meant for the last one must not answer it. */
effect(() => { const s = game.value; if (s) { void s.phase; void s.asked; hush(); peek.value = false; } });

/** Put the window aside to look at the board. */
const Aside = () => <Btn icon="eye" label={t('look')} bare cls="aside" onClick={() => { peek.value = true; }} />;
interface Ask { s: GameState; /** Something is still being shown: the buttons wait. */ wait: boolean; box: RefObject<HTMLDivElement | null> }
function Buy({ s, wait, box }: Ask) {
  const p = playerOf(s, s.asked)!, d = DEEDS[p.at]!, c = can.value, rest = p.cash - d.price, pawn = !c.buy && c.mortgage.some((x) => x.ok);
  return (
    <Win title={t('forSale')} box={box} cls="deal d-buy" right={<Aside />}>
      <div class="withdeed"><DeedCard i={p.at} />
        <div class="beside">
          <p class="bigprice"><small>{t('forM')}</small><b>{rupees(d.price)}</b></p>
          <dl class="calc"><div><dt>{t('youHave')}</dt><dd>{rupees(p.cash)}</dd></div><div class={cx(rest < 0 && 'bad')}><dt>{t(rest < 0 ? 'missing' : 'leftAfter')}</dt><dd>{rupees(Math.abs(rest))}</dd></div></dl>
          <div class="btns"><Btn skin="green" main={c.buy} label={t('buy')} off={wait || !c.buy} onClick={() => play({ a: 'buy' })} />{pawn ? <Btn label={t('mortgage')} onClick={() => openPanel('mortgage')} /> : null}<Btn skin="red" main={!c.buy} label={t('toAuction')} off={wait || !c.pass} onClick={() => play({ a: 'pass' })} /></div>
        </div></div>
    </Win>
  );
}
/** The last bids of this auction, newest first, out of what has happened. */
function bidsOf(): { id: number; who: number; to: number }[] { const l = []; for (let i = log.value.length - 1; i >= 0; i--) { const { id, e } = log.value[i]!; if (e.k === 'auction') break; if (e.k === 'bid' || e.k === 'fold') l.push({ id, who: e.id, to: e.k === 'bid' ? e.to : 0 }); } return l; }
function Auction({ s, wait, box }: Ask) {
  const a = s.auction!, c = can.value, on = mine.value.includes(s.asked) && !!c.bid, p = playerOf(s, me.value), least = c.bid?.min ?? (a.by ? a.bid : 0) + RULES.minBid, most = c.bid?.max ?? 0, [own, set] = useState<number | null>(null), l = bidsOf();
  useEffect(() => { if (own !== null && own < least) set(null); }, [least]);
  const v = own ?? least, still = a.in.includes(me.value), bid = (to: number) => { if (c.bid && to >= least && to <= most) { play({ a: 'bid', to }); set(null); } else snd('no'); };
  return (
    <Win title={t('auctionHead')} box={box} cls="deal d-auction" right={<Aside />} foot={still && p ? <div class="btns two"><Btn skin="green" main label={t('bidM', { m: rupees(v) })} off={wait || !on || v < least || v > most} onClick={() => bid(v)} /><Btn skin="red" label={t('fold')} off={wait || !c.fold} onClick={() => play({ a: 'fold' })} /></div> : undefined}>
      <div class="lot">
        <button type="button" class="lotdeed" data-nav aria-label={t('auctionOf', { name: place(a.deed) })} onClick={() => { looked.value = a.deed; openPanel('deed'); }}><DeedCard i={a.deed} /><span class="tag1">{rupees(DEEDS[a.deed]!.price)}</span></button>
        <div class="beside">
          <p class="bidding"><span>{on ? <Rich k="yourBidOf" v={{ who: <Who id={me.value} /> }} /> : s.asked ? <Rich k="isBidding" v={{ who: <Who id={s.asked} /> }} /> : null}</span></p>
          <ul class="bidders">{s.players.filter((q) => !q.out).map((q) => <li key={q.id} title={who(q.id)} class={cx(!a.in.includes(q.id) && 'gone', s.asked === q.id && 'cur', a.by === q.id && 'top')}><Face id={q.id} tok={q.token} /></li>)}</ul>
          <ol class="bids">{l.length || a.by ? (l.length ? l : [{ id: 0, who: a.by, to: a.bid }]).slice(0, 5).map((q) => <li key={q.id} class={cx(q.to === a.bid && 'top', !q.to && 'gone')}><Ribbon id={q.who} /><b>{q.to ? rupees(q.to) : t('fold')}</b></li>) : <li class="none">{t('noBid')}</li>}</ol>
        </div>
        {still && p ? <div class="ownbid">
          <p class="purse"><span>{t('youHave')} <b>{rupees(p.cash)}</b></span><Amount label={t('yourBid')} value={v} set={(n) => set(Math.min(most, n))} off={!on} onEnter={() => bid(v)} onBlur={() => { if (own !== null && own < least) set(null); }} /></p>
          <Slider quiet label={t('yourBid')} value={v} min={least} max={Math.max(least + 100, Math.floor(most / 100) * 100)} step={100} set={(n) => { if (on) set(Math.min(most, n)); }} show={rupees} />
          <div class="btns three">{[100, 500, 1000].map((n) => { const to = Math.max(least, (a.by ? a.bid : 0) + n); return <Btn key={n} label={`+${n.toLocaleString('en-IN')}`} sub={rupees(to)} off={wait || !on || to > most} onClick={() => bid(to)} />; })}</div>
        </div> : <p class="plain outline">{t('youAreOut')}</p>}
      </div>
    </Win>
  );
}
function Jail({ s, wait, box }: Ask) {
  const c = can.value, p = playerOf(s, s.asked)!;
  return (
    <Win title={t('inJail')} box={box} cls="deal d-jail" right={<Aside />}>
      <h3 class="ask">{t('jailAsk')}</h3>
      <div class="cell"><div class="behind"><Face id={p.id} tok={p.token} cls="big" /><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M8 14L92 6M8 94L92 88M16 8l2 88M33 6l1 89M50 5v88M67 4l-1 88M84 2l-2 89" /></svg></div>
        <div class="btns"><Btn skin="green" label={t('jailPay', { m: rupees(RULES.fine) })} sub={c.fine ? t('jailPaySub') : why(c.why) || undefined} off={wait || !c.fine} onClick={() => play({ a: 'fine' })} /><Btn skin="red" main label={t('jailRoll')} sub={s.tries === 1 ? t('lastTry') : t('triesLeft', { n: s.tries })} off={wait || !c.throw} onClick={() => play({ a: 'throw' })} /></div></div>
      <p class="plain">{t('jailTurn', { n: Math.max(1, p.jailTurns), all: RULES.jailTurns })}</p>
    </Win>
  );
}
const FOR: Partial<Record<Why, Key>> = { rent: 'forRent', income: 'forIncome', wealth: 'forWealth', club: 'forClub', rest: 'forRest', chance: 'forFortune', community: 'forFund', interest: 'forInterest' };
function Debt({ s, wait, box }: Ask) {
  const q = s.debt!, c = can.value, cash = playerOf(s, s.asked)?.cash ?? 0, miss = Math.max(0, q.amount - cash), [sure, ask] = useState(false), to = <Who id={q.to} />;
  // First what is enough on its own, the smallest of it on top; then the biggest of the rest.
  const all = [...c.sell.map((x) => ({ ...x, a: 'sell' as const })), ...c.mortgage.map((x) => ({ ...x, a: 'mortgage' as const }))].filter((x) => x.ok).sort((x, y) => { const f = x.cash >= miss, g = y.cash >= miss; return f !== g ? (f ? -1 : 1) : f ? x.cash - y.cash : y.cash - x.cash; });
  if (sure) return (
    <Win title={t('giveUpQ')} box={box} cls="deal d-debt"><p class="plain">{q.to ? <Rich k="giveUpTo" v={{ who: to }} /> : t('giveUpBank')}</p>
      <div class="btns two"><Btn skin="green" label={t('keepPlaying')} first onClick={() => ask(false)} /><Btn skin="red" label={t('yesGiveUp')} off={wait} onClick={() => play({ a: 'giveup' })} /></div></Win>
  );
  return (
    <Win title={t('debtHead', { m: rupees(q.amount) })} box={box} cls="deal d-debt" right={<Aside />} foot={<div class="btns two">{c.trade ? <Btn label={t('trade')} off={wait} onClick={() => openPanel('trade')} /> : null}<Btn skin="red" label={t('giveUp')} off={wait || !c.giveup} onClick={() => ask(true)} /></div>}>
      <p class="plain">{FOR[q.why] ? <Rich k="debtTo" v={{ what: t(FOR[q.why]!), who: to }} /> : <Rich k="debtPlain" v={{ who: to }} />} {raise(s, s.asked) < q.amount ? <b>{t('debtNot')}</b> : t('debtHelp')}</p>
      <div class="need"><span class="gauge"><i style={{ transform: `scaleX(${Math.min(1, cash / Math.max(1, q.amount))})` }} /></span><span>{t('youHave')} <b>{rupees(cash)}</b></span><span class="miss">{t('missing')} <b>{rupees(miss)}</b></span></div>
      <div class="rows">{all.length ? all.map((x) => { const d = DEEDS[x.deed]!, h = s.deeds[x.deed]!.houses; return <button key={x.a + x.deed} type="button" class="row1" style={headStyle(d)} data-nav disabled={wait} onClick={() => { snd('click'); play({ a: x.a, deed: x.deed }); }}><i /><span class="rtext"><b>{place(x.deed)}{x.a === 'sell' ? <Built n={h} /> : null}</b><small>{t(x.a === 'sell' ? (h === 4 ? 'sellHotel' : 'sellHouse') : 'mortgageIt')}</small></span><strong class={cx('sum', x.cash >= miss && 'enough')}>+{rupees(x.cash)}</strong></button>; }) : <p class="none">{t('nothingLeft')}</p>}</div>
    </Win>
  );
}
export type Kind = 'buy' | 'auction' | 'jail' | 'debt' | 'offer' | null;
/** What the board asks us, null: nothing that needs a card. An auction is shown to everybody.
 *  The phase alone does not say it: while "sold" or "paid" is being shown, the lot or the debt is gone already and the phase is still the old one. */
export function kindOf(s: GameState): Kind {
  const ours = mine.value.includes(s.asked); if (s.phase === 'over') return null;
  if (s.offer) return ours && s.offer.to === s.asked ? 'offer' : null; if (s.phase === 'auction') return s.auction ? 'auction' : null; if (!ours) return null;
  if (s.phase === 'buy') return DEEDS[playerOf(s, s.asked)?.at ?? 0] ? 'buy' : null; if (s.phase === 'debt') return s.debt ? 'debt' : null; return s.phase === 'roll' && playerOf(s, s.asked)?.jailed ? 'jail' : null;
}
/** Bids and sales follow each other quickly: these two cards stay while their little pictures play, only the buttons wait. */
export const stays = (k: Kind) => k === 'auction' || k === 'debt';
const DEALS = { buy: Buy, auction: Auction, jail: Jail, debt: Debt } as const;
/** s and kind come from the same moment: a card never reads a state in which its own question is over. */
export function DealCard({ kind, s }: { kind: Exclude<Kind, null>; s: GameState }) {
  const wait = !!showing.value, ref = useRef<HTMLDivElement>(null), P = DEALS[kind as keyof typeof DEALS]; useFocus(ref, `${kind}${s.asked}${s.auction?.bid ?? ''}`);
  return <div class="over dim">{P ? <P key={kind} s={s} wait={wait} box={ref} /> : <OfferCard s={s} o={s.offer!} wait={wait} box={ref} aside={<Aside />} />}</div>;
}

/** Fortune or City Fund: the back first, then it turns over. It stays as long as the event is being shown. */
export function FlipCard({ e }: { e: Extract<GameEvent, { k: 'card' }> }) {
  const good = e.deck === 'chance', c = cardOf(e.deck, e.n), sum = c?.cash ?? 0;
  return (
    <div class="over soft"><div class={cx('flip', good ? 'fortune' : 'fund')}>
      <div class="flipback" aria-hidden="true"><Icon n={good ? 'fortune' : 'gift'} /><b>{t(good ? 'forFortune' : 'forFund')}</b></div>
      <div class="flipfront" role="status"><header><b>{t(good ? 'forFortune' : 'forFund')}</b><span><Icon n="dice" />{e.n + 2}</span></header><p>{cardText(e.deck, e.n, settings.value.lang)}</p>{sum ? <strong class={sum > 0 ? 'plus' : 'minus'}>{sum > 0 ? '+' : '−'}{rupees(Math.abs(sum))}</strong> : null}<footer><Face id={e.id} /><Who id={e.id} /></footer></div>
    </div></div>
  );
}

/** Before the game: everybody throws once, and here one sees why somebody begins and in which order it goes on. Otherwise the second throw of that player looks like a mistake. */
export const starts = (s: GameState, e: GameEvent | null) => (s.phase === 'order' && e?.k !== 'turn') || e?.k === 'first';
export function StartCard({ s, e }: { s: GameState; e: GameEvent | null }) {
  const first = e?.k === 'first' ? e.id : 0, rolls = e?.k === 'dice' ? e.id : 0, l = s.players, at = l.findIndex((p) => p.id === first), row = first ? [...l.slice(at), ...l.slice(0, at)] : l, tie = !first && !rolls && l.some((p) => s.order[p.id] === 0);
  return (
    <div class="over low" role="status"><Win title={t('starting')} cls={cx('startcard', !!first && 'done')}>
      {first ? <h3><Rich k="startWin" v={{ who: <Who id={first} /> }} /></h3> : null}
      <ol class={cx('throws', !!first && 'round')}>{row.map((p) => { const n = s.order[p.id]; return <li key={p.id} class={cx(p.id === first && 'best', (p.id === rolls || (!rolls && !first && p.id === s.asked)) && 'cur')} style={{ '--c': colorOf(p.id) }}><Face id={p.id} tok={p.token} /><span>{who(p.id)}</span><b>{p.id === rolls || n === undefined ? '?' : n || '–'}</b></li>; })}</ol>
      <p class="plain">{t(first ? 'startRound' : tie ? 'startTie' : 'startHow')}</p>
    </Win></div>
  );
}
/** Two equal dice: says why the same player throws again. Comes when the dice lie still and stays while the figure walks. */
export function DoubleSign({ s }: { s: GameState }) {
  const e = showing.value, [q, set] = useState<{ id: number; jail: boolean; key: number } | null>(null), n = useRef(0), w = useRef(0);
  useEffect(() => { if (e?.k !== 'dice' || e.why !== 'move' || e.a !== e.b) return; set({ id: e.id, jail: s.doubles >= 2, key: ++n.current }); clearTimeout(w.current); w.current = window.setTimeout(() => set(null), 4200); }, [e]); useEffect(() => () => clearTimeout(w.current), []);
  return q ? <p class="double" key={q.key} role="status" style={{ '--c': colorOf(q.id) }}><Icon n="dice" /><span><Rich k={q.jail ? 'dblJail' : 'dblAgain'} v={{ who: who(q.id) }} /></span></p> : null;
}

/** Somebody has bought: the deed with the name of its owner, for a moment. Comes with the deed and stays a little longer than its flag needs. */
export function SoldSign() {
  const e = showing.value, [q, set] = useState<{ deed: number; to: number; key: number } | null>(null), n = useRef(0), w = useRef(0);
  useEffect(() => { if (e?.k === 'deed' && e.to && (e.why === 'price' || e.why === 'auction')) { set({ deed: e.deed, to: e.to, key: ++n.current }); clearTimeout(w.current); w.current = window.setTimeout(() => set(null), 1900); } else if (e && e.k !== 'deed' && e.k !== 'turn') { clearTimeout(w.current); set(null); } }, [e]); useEffect(() => () => clearTimeout(w.current), []);
  return q ? <div class="over soldsign" role="status" key={q.key}><Win title={t('sold')}><h4 class="dstrip" style={headStyle(DEEDS[q.deed]!)}>{place(q.deed)}</h4><p class="belongs"><Face id={q.to} /><span><Rich k="soldTo" v={{ who: <Who id={q.to} />, name: place(q.deed) }} /></span></p></Win></div> : null;
}

/** Several people at one device: who holds it now. Before that nobody gets to see buttons. */ export const passing = signal(0);
export function PassCard({ s }: { s: GameState }) {
  const ref = useRef<HTMLDivElement>(null), id = s.asked, go = () => { hush(); passing.value = id; }; useFocus(ref, id);
  return <div class="over dim"><Win title={t('turnOf', { name: who(id) })} box={ref} scope cls="passcard"><Face id={id} cls="big" /><p class="plain">{t('passIt', { name: who(id) })}</p><Btn skin="green" main label={t('ready')} cls="big" onClick={go} /></Win></div>;
}

/** The result is put aside to look at the board. */ export const resultAway = signal(false);
export function Result({ s }: { s: GameState }) {
  const ref = useRef<HTMLDivElement>(null), r = s.result, first = r[0], host = isHost.value || offline.value; useFocus(ref); useEffect(() => () => { if (game.value?.phase !== 'over') resultAway.value = false; }, []);
  if (!first) return null; const won = mine.value.length === 1 && mine.value.includes(first.id);
  const title = won ? t('youWon') : t('wins', { name: who(first.id) });
  return (
    <div class="over dim"><Win tone="purple" box={ref} scope cls="result" label={t('finished')} title={<span style={{ '--len': title.length }}>{title}</span>} top={<><Horns /><Cloud cls="ca" /><Cloud cls="cb" /></>}
      foot={<div class={cx('btns', host ? 'three' : 'two')}>{host ? <Btn skin="green" main label={t('again')} onClick={() => act.again()} /> : null}<Btn label={t('board')} onClick={() => { resultAway.value = true; }} /><Btn skin="red" label={t('leave')} onClick={() => act.leave()} /></div>}>
      <ol class="places">{r.map((q, k) => <li key={q.id} class={`p${k + 1}`}><i>{t(`rank${k + 1}` as Key)}</i><Face id={q.id} tok={playerOf(s, q.id)?.token} /><Ribbon id={q.id} /><b>{playerOf(s, q.id)?.out ? t('outMark') : rupees(q.worth)}</b></li>)}</ol>
      {host ? null : <p class="plain">{t('waitHost', { name: who(room.value?.host ?? 0) })}</p>}
    </Win></div>
  );
}
