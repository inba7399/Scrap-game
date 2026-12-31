/** Making an offer, and answering one. */
import { useEffect, useRef, useState } from 'preact/hooks';
import { cities, DEEDS } from '../../../../shared/business/board.ts';
import { type GameState, GROUPS, type Offer } from '../../../../shared/business/types.ts';
import { act, draft, game, me, rupees, showing } from '../store.ts';
import { Btn, closePanel, cx, Face, Head, play, Slider, snd, useFocus, Who } from './bits.tsx';
import { headStyle, Tile } from './deeds.tsx';
import { Built, Icon } from './icons.tsx';
import { can, deedsOf, deedWorth, playerOf, checkOffer } from './rules.ts';
import { deedName, list, nameOf } from './words.ts';

const sum = (s: GameState, l: readonly number[]) => l.reduce((n, i) => n + deedWorth(s, i), 0);
/** How good it is for `id`: what comes in minus what goes out, at the printed prices. */
function gain(s: GameState, o: Offer, id: number) { const n = sum(s, o.get) - sum(s, o.give) - o.cash; return id === o.from ? n : -n; }
/** Colours that somebody has complete after this deal, and had not before. */
const completes = (s: GameState, o: Offer, id: number) => { const after = (i: number) => (o.give.includes(i) ? o.to : o.get.includes(i) ? o.from : s.deeds[i]!.owner); return GROUPS.filter((_, g) => cities(g).every((d) => after(d.i) === id) && !cities(g).every((d) => s.deeds[d.i]!.owner === id)).map((g) => g.name); };
/** "Fair?": a hint from the printed prices, no rule. */
function Fair({ s, o, id }: { s: GameState; o: Offer; id: number }) {
  if (!o.give.length && !o.get.length) return null; const other = id === o.from ? o.to : o.from, g = gain(s, o, id), size = Math.max(sum(s, o.get) + Math.max(0, -o.cash), sum(s, o.give) + Math.max(0, o.cash), 1), f = Math.max(-1, Math.min(1, g / size)), even = Math.abs(f) < 0.12;
  const mineSet = completes(s, o, id), theirSet = completes(s, o, other);
  return (
    <div class="fair">
      <span class="scale" aria-hidden="true"><i style={{ transform: `translateX(${(f * 50).toFixed(1)}%)` }}><b class={even ? '' : g > 0 ? 'good' : 'bad'} /></i></span>
      <p>{even ? 'By the printed prices this is about even.' : g > 0 ? `By the printed prices you gain ${rupees(g)}.` : `By the printed prices you lose ${rupees(-g)}.`}{mineSet.length ? <> <b>You complete {list(mineSet)}.</b></> : null}{theirSet.length ? <> <b>{nameOf(other)} completes {list(theirSet)}.</b></> : null}</p>
    </div>
  );
}
const things = (l: readonly number[], cash: number) => list([...l.map(deedName), ...(cash > 0 ? [rupees(cash)] : [])]);

export function TradePanel() {
  const ref = useRef<HTMLDivElement>(null), s = game.value, id = me.value; useFocus(ref);
  const others = s?.players.filter((p) => p.id !== id && !p.out) ?? [], first = others.find((p) => s && deedsOf(s, p.id).length) ?? others[0];
  const o = draft.value && draft.value.from === id && others.some((p) => p.id === draft.value!.to) ? draft.value : { from: id, to: first?.id ?? 0, give: [], get: [], cash: 0 };
  const [way, setWay] = useState<1 | -1>(o.cash < 0 ? -1 : 1); useEffect(() => { if (o.cash) setWay(o.cash < 0 ? -1 : 1); }, [o.cash < 0]);
  if (!s || !first) return null;
  const set = (q: Partial<Offer>) => { draft.value = { ...o, ...q }; }, flip = (k: 'give' | 'get', i: number) => set({ [k]: o[k].includes(i) ? o[k].filter((x) => x !== i) : [...o[k], i] });
  const mine = deedsOf(s, id), theirs = deedsOf(s, o.to), most = playerOf(s, way > 0 ? id : o.to)?.cash ?? 0, cash = Math.abs(o.cash), why = checkOffer(s, o), pay = (v: number) => set({ cash: Math.max(0, Math.min(most, Math.round(v) || 0)) * way || 0 });
  const col = (k: 'give' | 'get', l: number[], none: string) => <section class={cx('tcol', k)}><h4>{k === 'give' ? 'You give' : 'You get'}</h4><div class="scroll">{l.length ? l.map((i) => <Tile key={i} i={i} s={s} on={o[k].includes(i)} sub={s.deeds[i]!.mortgaged ? 'Mortgaged' : rupees(deedWorth(s, i))} onClick={() => { flip(k, i); act.look?.(i); }} />) : <p class="none">{none}</p>}</div></section>;
  return (
    <div class="sheet tradep" ref={ref} data-scope data-shut="t" role="dialog" aria-label="Trade">
      <header class="phead"><Head text="Trade" /><nav class="whose" aria-label="Trade with">{others.map((p, i) => <button key={p.id} type="button" class={cx(p.id === o.to && 'on')} data-nav data-first={i === 0 ? '' : undefined} aria-pressed={p.id === o.to} onClick={() => { snd('pick'); set({ to: p.id, get: [], cash: 0 }); }}><Face id={p.id} t={p.token} /><span><span class="word">{nameOf(p.id)}</span><small>{rupees(p.cash)}</small></span></button>)}</nav><Btn icon="cross" label="Close" bare back onClick={() => closePanel(true)} /></header>
      <div class="tcols">{col('give', mine, 'You have no deeds.')}{col('get', theirs, `${nameOf(o.to)} has no deeds.`)}</div>
      <div class="tcash">
        <span class="seg" role="radiogroup" aria-label="Who adds money">{([[1, 'You add'], [-1, 'You ask for']] as const).map(([v, t]) => <button key={v} type="button" role="radio" aria-checked={way === v} class={way === v ? 'on' : ''} data-nav onClick={() => { snd('click'); setWay(v); set({ cash: 0 }); }}>{t}</button>)}</span>
        <label class="amount"><span>₹</span><input type="text" inputMode="numeric" aria-label="Money" value={cash ? cash.toLocaleString('en-IN') : ''} placeholder="0" data-nav onInput={(e) => pay(Number(e.currentTarget.value.replace(/\D/g, '')))} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} /></label>
        <Slider quiet label="Money" value={cash} min={0} max={Math.max(100, Math.floor(most / 100) * 100)} step={100} set={pay} show={rupees} />
      </div>
      <Fair s={s} o={o} id={id} />
      <footer class="tsend"><p class="plain">{o.give.length || o.get.length || cash ? <>You give {things(o.give, o.cash)}. You get {things(o.get, -o.cash)}.</> : `Tap what you want to swap with ${nameOf(o.to)}.`}</p>
        <Btn skin="gold" main icon="trade" label={`Offer it to ${nameOf(o.to)}`} sub={why && (o.give.length || o.get.length || cash) ? why : undefined} off={!!why || !!showing.value} onClick={() => { play({ a: 'offer', offer: o }); draft.value = null; closePanel(true); }} /></footer>
    </div>
  );
}

const Side = ({ s, l, cash, title }: { s: GameState; l: readonly number[]; cash: number; title: string }) => <section class="bundle"><h4>{title}</h4><ul>{l.map((i) => <li key={i} style={headStyle(DEEDS[i]!)}><i /><b>{deedName(i)}</b>{s.deeds[i]!.houses ? <Built n={s.deeds[i]!.houses} /> : null}<span>{s.deeds[i]!.mortgaged ? 'Mortgaged' : rupees(deedWorth(s, i))}</span></li>)}{cash > 0 ? <li class="cashrow"><Icon n="coins" /><b>{rupees(cash)}</b></li> : null}{!l.length && cash <= 0 ? <li class="none">Nothing</li> : null}</ul></section>;
/** Somebody wants something from us. */
export function OfferCard({ s, o, wait }: { s: GameState; o: Offer; wait: boolean }) {
  return (
    <>
      <header class="dhead"><Face id={o.from} /><h3><Who id={o.from} /> offers you a deal</h3></header>
      <div class="bundles"><Side s={s} l={o.give} cash={o.cash} title="You get" /><Side s={s} l={o.get} cash={-o.cash} title="You give" /></div>
      <Fair s={s} o={o} id={o.to} />
      <div class="btns two"><Btn skin="green" icon="check" label="Take it" off={wait || !can.value.answer} onClick={() => play({ a: 'answer', yes: true })} /><Btn skin="paper" icon="cross" label="No, thanks" off={wait || !can.value.answer} onClick={() => play({ a: 'answer', yes: false })} /></div>
    </>
  );
}
