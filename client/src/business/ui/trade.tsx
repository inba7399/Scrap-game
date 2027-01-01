/** Making an offer, and answering one. */
import { signal } from '@preact/signals';
import type { ComponentChildren, RefObject } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { DEEDS, ENOUGH } from '../../../../shared/business/board.ts';
import { type GameState, GROUPS, type Offer } from '../../../../shared/business/types.ts';
import { colorOf, draft, game, me, rupees, showing } from '../store.ts';
import { Amount, Btn, closePanel, cx, Face, inkOf, play, Rich, Slider, snd, useFocus, Who, Win } from './bits.tsx';
import { sorted, Tile } from './deeds.tsx';
import { Built, Icon } from './icons.tsx';
import { can, checkOffer, deedsOf, deedWorth, headStyle, holds, playerOf } from './rules.ts';
import { colorName, list, place, t, why } from './text.ts';
import { who } from './words.ts';

const sum = (s: GameState, l: readonly number[]) => l.reduce((n, i) => n + deedWorth(s, i), 0);
/** Colours in which somebody has three cities after this deal, and had not before. */
const reaches = (s: GameState, o: Offer, id: number) => GROUPS.map((_, g) => g).filter((g) => { const had = holds(s, g, id), of = (l: number[]) => l.filter((i) => DEEDS[i]!.group === g).length, by = id === o.from ? of(o.get) - of(o.give) : of(o.give) - of(o.get); return had < ENOUGH && had + by >= ENOUGH; }).map((g) => colorName(g, true));
/** "Fair?": a hint from the printed prices, no rule. */
function Fair({ s, o, id }: { s: GameState; o: Offer; id: number }) {
  if (!o.give.length && !o.get.length) return null; const other = id === o.from ? o.to : o.from, n = sum(s, o.get) - sum(s, o.give) - o.cash, g = id === o.from ? n : -n, size = Math.max(sum(s, o.get) + Math.max(0, -o.cash), sum(s, o.give) + Math.max(0, o.cash), 1), f = Math.max(-1, Math.min(1, g / size)), even = Math.abs(f) < 0.12, a = reaches(s, o, id), b = reaches(s, o, other);
  return (
    <div class={cx('fair', even ? '' : g > 0 ? 'good' : 'bad')}>
      <span class="scale" aria-hidden="true"><i style={{ transform: `translateX(${(f * 46).toFixed(1)}%)` }}><b /></i></span>
      <p>{even ? t('even') : g > 0 ? t('gain', { m: rupees(g) }) : t('lose', { m: rupees(-g) })}{a.length ? <> <b>{t('youReach', { c: list(a) })}</b></> : null}{b.length ? <> <b>{t('theyReach', { name: who(other), c: list(b) })}</b></> : null}</p>
    </div>
  );
}
/** The sheet is put aside: the deeds are picked on the board then. */ export const tradeAway = signal(false);
const things = (l: readonly number[], cash: number) => list([...l.map(place), ...(cash > 0 ? [rupees(cash)] : [])]);

export function TradePanel() {
  const ref = useRef<HTMLDivElement>(null), s = game.value, id = me.value; useFocus(ref);
  const others = s?.players.filter((p) => p.id !== id && !p.out) ?? [], first = others.find((p) => s && deedsOf(s, p.id).length) ?? others[0];
  const o = draft.value && draft.value.from === id && others.some((p) => p.id === draft.value!.to) ? draft.value : { from: id, to: first?.id ?? 0, give: [], get: [], cash: 0 };
  const [way, setWay] = useState<1 | -1>(o.cash < 0 ? -1 : 1); useEffect(() => { if (o.cash) setWay(o.cash < 0 ? -1 : 1); }, [o.cash < 0]); useEffect(() => { draft.value = o; tradeAway.value = false; return () => { tradeAway.value = false; }; }, []); // so that the board knows whose deeds may be tapped
  if (!s || !first) return null;
  const set = (q: Partial<Offer>) => { draft.value = { ...o, ...q }; }, flip = (k: 'give' | 'get', i: number) => set({ [k]: o[k].includes(i) ? o[k].filter((x) => x !== i) : [...o[k], i] });
  const most = playerOf(s, way > 0 ? id : o.to)?.cash ?? 0, cash = Math.abs(o.cash), no = checkOffer(s, o), some = !!(o.give.length || o.get.length || cash), pay = (v: number) => set({ cash: Math.max(0, Math.min(most, Math.round(v) || 0)) * way || 0 });
  const col = (k: 'give' | 'get', l: number[], none: string) => <section class={cx('tcol', k)}><div class="scroll tiles">{l.length ? sorted(l).map((i) => <Tile key={i} i={i} s={s} on={o[k].includes(i)} sub={rupees(deedWorth(s, i))} onClick={() => flip(k, i)} />) : <p class="none">{none}</p>}</div><h4>{t(k === 'give' ? 'yourCards' : 'theirCards', { n: o[k].length, k: l.length })}</h4></section>;
  // Money goes one way: a tap on the other box turns it round.
  const purse = (v: 1 | -1) => <button type="button" role="radio" aria-checked={way === v} class={cx('purse1', way === v && 'on')} data-nav onClick={() => { if (way === v) return; snd('click'); setWay(v); set({ cash: 0 }); }}><span>{t(v > 0 ? 'youAdd' : 'youAskFor')}</span><Icon n="cash" /><b>{way === v ? rupees(cash) : rupees(0)}</b></button>;
  return (
    <Win tone="teal" title={t('trade')} box={ref} scope shut="t" cls="sheet tradep" onClose={() => closePanel(true)}
      foot={<div class="btns three"><Btn skin="green" main label={t('offerBtn')} off={!!no || !!showing.value} onClick={() => { play({ a: 'offer', offer: o }); draft.value = null; closePanel(true); }} /><Btn label={t('showBoard')} onClick={() => { tradeAway.value = true; }} /><Btn skin="red" label={t('cancel')} onClick={() => closePanel(true)} /></div>}>
      <nav class="faces">{others.map((p) => <button key={p.id} type="button" class={cx(p.id === o.to && 'on')} style={{ '--c': colorOf(p.id), '--o': inkOf(p.id) }} data-nav aria-pressed={p.id === o.to} onClick={() => { snd('pick'); set({ to: p.id, get: [], cash: way < 0 ? 0 : o.cash }); }}><Face id={p.id} tok={p.token} /><span>{who(p.id)}<small>{rupees(p.cash)}</small></span></button>)}</nav>
      <div class="tcols">{col('give', deedsOf(s, id), t('ownNone'))}{col('get', deedsOf(s, o.to), t('theyNone', { name: who(o.to) }))}</div>
      <div class="tcash" role="radiogroup" aria-label={t('money')}>{purse(1)}{purse(-1)}</div>
      <div class="tpay"><Amount label={t('money')} value={cash} set={pay} /><Slider quiet label={t('money')} value={cash} min={0} max={Math.max(100, Math.floor(most / 100) * 100)} step={100} set={pay} show={rupees} /></div>
      <p class="plain tsum">{some ? t('tradeSum', { a: things(o.give, o.cash), b: things(o.get, -o.cash) }) : t('tapWhat')}{no && some ? <b class="whynot"> {why(no)}</b> : null}</p>
      <Fair s={s} o={o} id={id} />
    </Win>
  );
}

const Side = ({ s, l, cash, title }: { s: GameState; l: readonly number[]; cash: number; title: string }) => <section class="bundle"><h4>{title}</h4><ul>{l.map((i) => <li key={i} style={headStyle(DEEDS[i]!)}><i /><b>{place(i)}</b>{s.deeds[i]!.houses ? <Built n={s.deeds[i]!.houses} /> : null}<span>{s.deeds[i]!.mortgaged ? t('mortgaged') : rupees(deedWorth(s, i))}</span></li>)}{cash > 0 ? <li class="cashrow"><Icon n="cash" /><b>{rupees(cash)}</b></li> : null}{!l.length && cash <= 0 ? <li class="none">{t('nothing')}</li> : null}</ul></section>;
/** Somebody wants something from us. */
export function OfferCard({ s, o, wait, box, aside }: { s: GameState; o: Offer; wait: boolean; box: RefObject<HTMLDivElement | null>; aside: ComponentChildren }) {
  const off = wait || !can.value.answer;
  return (
    <Win title={t('offerHead1')} box={box} cls="deal d-offer" right={aside} foot={<div class="btns two"><Btn skin="green" label={t('accept')} off={off} onClick={() => play({ a: 'answer', yes: true })} /><Btn skin="red" label={t('decline')} off={off} onClick={() => play({ a: 'answer', yes: false })} /></div>}>
      <p class="belongs"><Face id={o.from} /><span><Rich k="offerHead" v={{ who: <Who id={o.from} /> }} /></span></p>
      <div class="bundles"><Side s={s} l={o.give} cash={o.cash} title={t('youGet')} /><Side s={s} l={o.get} cash={-o.cash} title={t('youGive')} /></div>
      <Fair s={s} o={o} id={o.to} />
    </Win>
  );
}
