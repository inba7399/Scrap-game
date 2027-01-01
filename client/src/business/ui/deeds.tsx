/** Title deeds: the card itself, what a tap on the board shows, the four small windows (build, sell, mortgage, redeem), and everything a player owns. */
import { signal } from '@preact/signals';
import type { ComponentChildren } from 'preact';
import { useRef } from 'preact/hooks';
import { cities, DEEDS, ENOUGH, RULES, SQUARES } from '../../../../shared/business/board.ts';
import { type GameState, GROUPS } from '../../../../shared/business/types.ts';
import { colorOf, draft, game, looked, me, panel, rupees, showing } from '../store.ts';
import { Btn, closePanel, cx, Face, inkOf, openPanel, play, Rich, snd, useFocus, Who, Win } from './bits.tsx';
import { Built, Icon } from './icons.tsx';
import { can, deedsOf, type Do, groupColor, headStyle, playerOf, rentOf, sellGain } from './rules.ts';
import { colorName, type Key, place, t, why } from './text.ts';
import { who } from './words.ts';

/** What a card says: every step of the rent, and which one counts now. */
export function DeedCard({ i }: { i: number }) {
  const d = DEEDS[i]; if (!d) return null; const s = game.value, q = s?.deeds[i], now = s && q?.owner && !q.mortgaged ? rentOf(s, i) : -1, city = d.group >= 0;
  const rows: [ComponentChildren, number][] = city ? [[t('rent'), d.rent[0]!], [t('doubleRent'), d.rent[0]! * 2], ...[1, 2, 3, 4].map((n): [ComponentChildren, number] => [<><Built n={n} /><span class="sr">{n === 4 ? t('hotel') : n === 1 ? t('house1') : t('houses', { n })}</span></>, d.rent[n]!])] : [[t('rent'), d.rent[0]!], [t('withPartner', { name: place(d.partner) }), d.rent[1]!]];
  const step = q?.houses ? q.houses + 1 : now >= rows[1]![1] ? 1 : 0;
  return (
    <article class={cx('deed', !city && 'firm', q?.mortgaged && 'held')} style={headStyle(d)}>
      <h3>{place(i)}</h3>
      <ul>{rows.map(([w, v], k) => <li key={k} class={cx(now >= 0 && k === step && 'cur', !k && 'first')}><span>{w}</span><b>{rupees(v)}</b></li>)}</ul>
      <footer>{city ? <><p><span>{t('housePrice')}</span><b>{rupees(d.house)}</b></p><p><span>{t('hotelPrice')}</span><b>{rupees(d.hotel)}</b></p></> : null}<p><span>{t('mortgageValue')}</span><b>{rupees(d.mortgage)}</b></p></footer>
      {q?.mortgaged ? <span class="stamp">{t('mortgaged')}</span> : null}
    </article>
  );
}
const M = rupees, SPACE: Record<string, [icon: string, color: string, text: Key, v?: Record<string, string>]> = {
  go: ['salary', '#2f7fd0', 'spGo', { m: M(RULES.go) }], chance: ['question', '#e0281f', 'spFortune'], community: ['gift', '#2b5fe0', 'spFund'], income: ['bill', '#3b74ad', 'spIncome', { m: M(RULES.perSite), most: M(RULES.taxMost) }], wealth: ['bag', '#3b74ad', 'spWealth', { m: M(RULES.perBuilding), most: M(RULES.taxMost) }],
  jail: ['jail', '#4d6077', 'spJail'], club: ['club', '#b9772b', 'spClub', { m: M(RULES.club) }], rest: ['rest', '#b9772b', 'spRest', { m: M(RULES.rest) }],
};
const SpaceCard = ({ i }: { i: number }) => { const [icon, color, text, v] = SPACE[SQUARES[i]!.kind]!; return <article class="space" style={{ '--g': color }}><Icon n={icon} /><p class="about">{t(text, v)}</p></article>; };
/** Start an offer that already names one deed. */
function askFor(i: number) { const own = game.value!.deeds[i]!.owner; draft.value = { from: me.value, to: own, give: [], get: [i], cash: 0 }; closePanel(true); openPanel('trade'); }
/** Any space, after a tap on the board. */
export function DeedPanel({ s }: { s: GameState }) {
  const ref = useRef<HTMLDivElement>(null), i = looked.value, d = DEEDS[i], q = s.deeds[i]; useFocus(ref, i); if (i < 0) return null; const at = s.players.filter((p) => !p.out && p.at === i);
  return (
    <div class="over shut" onPointerDown={(e) => { if (e.target === e.currentTarget) closePanel(true); }}><Win title={d ? t('deed') : place(i)} label={place(i)} box={ref} scope cls={cx('deal', 'd-deed', !d && 'solo')} onClose={() => closePanel(true)}>
      <div class="withdeed">{d ? <DeedCard i={i} /> : <SpaceCard i={i} />}
        {d || at.length ? <div class="beside">
          {d && q ? q.owner ? <div class="facts"><p class="belongs"><Face id={q.owner} /><span><Who id={q.owner} /></span></p>{q.houses ? <Built n={q.houses} /> : null}<p class="plain">{q.mortgaged ? t('noRent') : <Rich k="rentNow" v={{ m: <b>{rupees(rentOf(s, i))}</b> }} />}</p></div> : <div class="facts"><p class="bigprice"><small>{t('free')}</small><b>{rupees(d.price)}</b></p><p class="plain">{t('freeLine', { m: rupees(d.price) })}</p></div> : null}
          {at.length ? <div class="here"><small>{t('hereNow')}</small><span>{at.map((p) => <Face key={p.id} id={p.id} tok={p.token} />)}</span></div> : null}
          {q?.owner && q.owner !== me.value && can.value.trade ? <Btn skin="red" label={t('trade')} onClick={() => askFor(i)} /> : null}
        </div> : null}</div>
    </Win></div>
  );
}

/* ---------- small deeds, and everything somebody owns ---------- */
/** A small deed: coloured head, name, one line below. */
export function Tile({ i, s, on, sub, onClick }: { i: number; s: GameState; on?: boolean; sub?: string; onClick: () => void }) {
  const d = DEEDS[i]!, q = s.deeds[i]!;
  return <button type="button" class={cx('tile', on && 'on', q.mortgaged && 'held')} style={headStyle(d)} data-nav aria-pressed={on} onClick={() => { snd('pick'); onClick(); }}><i /><b>{place(i)}</b><span class="tsub">{q.houses ? <Built n={q.houses} /> : null}<em>{q.mortgaged ? t('mortgaged') : sub ?? rupees(rentOf(s, i))}</em></span>{on ? <span class="tick"><Icon n="check" /></span> : null}</button>;
}
/** Colour after colour, the companies last. */
const order = (i: number) => { const g = DEEDS[i]!.group; return g < 0 ? GROUPS.length : g; };
export const sorted = (l: readonly number[]) => [...l].sort((a, b) => order(a) - order(b) || a - b);
/** Whose deeds are open. */ export const whose = signal(0);
/** Everything one player owns. Every colour shows all three of its cities, the missing ones pale and with the one who has them: so one sees what to trade for. */
export function OwnedPanel() {
  const ref = useRef<HTMLDivElement>(null), s = game.value, id = whose.value || me.value; useFocus(ref, id); if (!s) return null; const p = playerOf(s, id), own = sorted(deedsOf(s, id)), firms = own.filter((i) => DEEDS[i]!.group < 0), look = (i: number) => { looked.value = i; openPanel('deed'); };
  const sets = GROUPS.map((_, g) => [g, own.filter((i) => DEEDS[i]!.group === g)] as const).filter(([, l]) => l.length);
  return (
    <Win title={id === me.value ? t('myDeeds') : who(id)} label={t('deedsOf', { name: who(id) })} box={ref} scope cls="sheet owned" onClose={() => closePanel(true)}
      foot={id !== me.value && !p?.out && can.value.trade ? <Btn skin="red" label={t('tradeWith', { name: who(id) })} onClick={() => { draft.value = { from: me.value, to: id, give: [], get: [], cash: 0 }; closePanel(true); openPanel('trade'); }} /> : undefined}>
      <nav class="faces">{s.players.map((q) => <button key={q.id} type="button" class={cx(q.id === id && 'on')} style={{ '--c': colorOf(q.id), '--o': inkOf(q.id) }} data-nav aria-pressed={q.id === id} onClick={() => { snd('click'); whose.value = q.id; }}><Face id={q.id} tok={q.token} /><span>{who(q.id)}</span></button>)}</nav>
      <p class="cashbig"><Icon n="cash" /><b>{rupees(p?.cash ?? 0)}</b></p>
      {sets.map(([g, l]) => { const full = l.length >= ENOUGH; return <div key={g} class={cx('set', full && 'full')} style={{ '--g': groupColor(g) }}><h4><i />{colorName(g)}<b>{l.length}/{ENOUGH}</b>{full ? <em><Icon n="check" />{t('complete')}</em> : null}</h4>
        <div class="tiles">{cities(g).map((d) => { const o = s.deeds[d.i]!.owner; return o === id ? <Tile key={d.i} i={d.i} s={s} onClick={() => look(d.i)} /> : <button key={d.i} type="button" class="tile ghost" style={headStyle(d)} data-nav onClick={() => { snd('pick'); look(d.i); }}><i /><b>{place(d.i)}</b><span class="tsub"><em>{o ? <Who id={o} /> : t('free')}</em></span></button>; })}</div></div>; })}
      {firms.length ? <div class="set" style={{ '--g': groupColor(-1) }}><h4><i />{t('companies')}<b>{firms.length}</b></h4><div class="tiles">{firms.map((i) => <Tile key={i} i={i} s={s} onClick={() => look(i)} />)}</div></div> : null}
      {own.length ? null : <p class="none">{p?.out ? t('outMark') : id === me.value ? t('noDeeds') : t('theyNone', { name: who(id) })}</p>}
    </Win>
  );
}

/* ---------- build, sell, mortgage, redeem ---------- */
type Kind = 'build' | 'sell' | 'mortgage' | 'redeem';
export const noneText = (k: Kind) => t(`${k}None` as Key);
/** A small window in the middle of the board: what to do, and one line for every own deed for which it makes sense. The same deeds shine on the board and can be tapped there.
 *  While something is being shown the window steps aside. The ones that do not work now say why. */
export function ListPanel() {
  const ref = useRef<HTMLDivElement>(null), s = game.value, k = panel.value as Kind, c = can.value, wait = !!showing.value; useFocus(ref, k); if (!s) return null;
  const all: Do[] = k === 'redeem' ? c.lift : c[k] ?? [], rows = [...all].sort((a, b) => +b.ok - +a.ok || order(a.deed) - order(b.deed) || a.deed - b.deed), plus = k === 'sell' || k === 'mortgage';
  const go = (i: number) => play(k === 'redeem' ? { a: 'lift', deed: i } : { a: k, deed: i });
  const line = (i: number) => { const now = rentOf(s, i), h = s.deeds[i]!.houses, then = k === 'build' ? rentOf(s, i, h + 1) : k === 'sell' ? rentOf(s, i, sellGain(s, i).houses) : k === 'redeem' ? rentOf(s, i, 0) : 0; return `${k === 'build' && h === 3 ? `${t('hotel')}: ` : ''}${t('rentStep', { a: rupees(now), b: rupees(then) })}`; };
  return (
    <div class={cx('over', 'mid', wait && 'aside')}><Win title={t(`${k}Head` as Key)} box={ref} scope shut={k[0]} cls={cx('lists', `l-${k}`)} foot={<Btn skin="red" label={t('close')} back onClick={() => closePanel(true)} />}>
      <p class="plain">{t(`${k}Tip` as Key, { p: RULES.interest * 100 })}</p>
      <div class="rows">{rows.length ? rows.map((x) => { const d = DEEDS[x.deed]!, h = s.deeds[x.deed]!.houses; return (
        <button key={x.deed} type="button" class={cx('row1', !x.ok && 'pale')} style={headStyle(d)} data-nav disabled={!x.ok || wait} onClick={() => { snd('click'); go(x.deed); }}>
          <i /><span class="rtext"><b>{place(x.deed)}{h ? <Built n={h} /> : null}</b><small>{x.ok ? line(x.deed) : why(x.why)}</small></span><strong class={cx('sum', plus && 'enough')}>{plus ? '+' : '−'}{rupees(x.cash)}</strong></button>); }) : <p class="none">{noneText(k)}</p>}</div>
      {k === 'build' || k === 'sell' ? <p class="stock"><Icon n="house" />{s.houses}<Icon n="hotel" />{s.hotels}<span>{t('bankHas', { h: s.houses, k: s.hotels })}</span></p> : null}
    </Win></div>
  );
}
