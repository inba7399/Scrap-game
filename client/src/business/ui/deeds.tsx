/** Title deeds: the card itself, what stands on a space, and "my deeds" with building, selling and mortgages. */
import { signal } from '@preact/signals';
import { useEffect, useRef } from 'preact/hooks';
import { cities, DEEDS, RULES, SQUARES } from '../../../../shared/business/board.ts';
import { type Deed, type GameState, GROUPS } from '../../../../shared/business/types.ts';
import { act, colorOf, device, draft, game, looked, me, mine, myMove, pictures, rupees, showing } from '../store.ts';
import { Btn, closePanel, cx, Face, Head, openPanel, play, snd, useFocus, Who, Words } from './bits.tsx';
import { Built, Icon, type IconName } from './icons.tsx';
import { can, deedsOf, type Do, playerOf, rentOf, sellGain } from './rules.ts';
import { nameOf } from './words.ts';

export const groupColor = (group: number) => (group < 0 ? '#34506e' : GROUPS[group]!.color);
/** Dark writing on the light colours. */
const onLight = (group: number) => group === 1 || group === 3 || group === 5;
export const headStyle = (d: Deed) => ({ '--g': groupColor(d.group), '--on': onLight(d.group) ? '#2c1a12' : '#fff8ea' });
const housesText = (n: number) => (n === 4 ? 'hotel' : n === 1 ? '1 house' : `${n} houses`);

/** What a card says: every step of the rent, and which one counts now. */
export function DeedCard({ i, cls }: { i: number; cls?: string }) {
  const d = DEEDS[i]; if (!d) return null; const s = game.value, q = s?.deeds[i], now = s && q?.owner && !q.mortgaged ? rentOf(s, i) : -1;
  const rows: [string, number][] = d.group < 0 ? [['Rent', d.rent[0]!], [`With ${DEEDS[d.partner]!.name}`, d.rent[1]!]] : [['Rent', d.rent[0]!], ['All three cities', d.rent[0]! * 2], ['1 house', d.rent[1]!], ['2 houses', d.rent[2]!], ['3 houses', d.rent[3]!], ['Hotel', d.rent[4]!]];
  const step = q && q.houses ? q.houses + 1 : now === rows[1]![1] ? 1 : 0, src = pictures.value[`place:${i}`];
  return (
    <article class={cx('deed', d.group < 0 && 'company', q?.mortgaged && 'held', cls)} style={headStyle(d)}>
      <header>{src ? <img src={src} alt="" /> : null}<h3>{d.name}</h3><p>{d.line}</p></header>
      <ul>{rows.map(([t, v], k) => <li key={t} class={now >= 0 && k === step ? 'cur' : ''}><span>{t}</span><b>{rupees(v)}</b></li>)}</ul>
      <footer>{d.group < 0 ? <p>Belongs together with {DEEDS[d.partner]!.name}</p> : <p><span>One house</span><b>{rupees(d.house)}</b></p>}<p><span>Mortgage</span><b>{rupees(d.mortgage)}</b></p></footer>
      {q?.mortgaged ? <span class="stamp">Mortgaged</span> : null}
    </article>
  );
}
const SPACE: Record<string, { icon: IconName; t: string; color: string }> = {
  go: { icon: 'star', color: '#2f8f4e', t: `Walk past it or stop here: the bank gives you ${rupees(RULES.go)}.` }, chance: { icon: 'help', color: '#d9742a', t: 'The total of your dice decides what happens. Odd is good, even is bad.' }, community: { icon: 'people', color: '#1f7f86', t: 'The total of your dice decides what happens. Even is good, odd is bad.' },
  income: { icon: 'bank', color: '#34506e', t: `Pay ${rupees(RULES.perSite)} for each city and company you own, at most ${rupees(RULES.taxMost)}.` }, wealth: { icon: 'coins', color: '#8a5a1c', t: `Pay ${rupees(RULES.perBuilding)} for each house and hotel you own, at most ${rupees(RULES.taxMost)}.` },
  jail: { icon: 'bars', color: '#c96f1e', t: `Rest House: stop here by a throw and every player gives you ${rupees(RULES.rest)}. Who is sent to jail sits here too.` }, club: { icon: 'crown', color: '#b8343a', t: `A treat for everybody: give every other player ${rupees(RULES.club)}.` }, police: { icon: 'bars', color: '#22384f', t: 'Straight to jail. You do not pass GO and get no money.' },
};
const SpaceCard = ({ i }: { i: number }) => { const q = SQUARES[i]!, x = SPACE[q.kind]!; return <article class="deed space" style={{ '--g': x.color, '--on': '#fff8ea' }}><header><Icon n={x.icon} /><h3>{q.kind === 'jail' ? 'Jail and Rest House' : q.name}</h3></header><p class="about">{x.t}</p></article>; };

/** Start an offer that already names one deed. */
export function askFor(i: number) { const own = game.value!.deeds[i]!.owner; draft.value = { from: me.value, to: own, give: [], get: [i], cash: 0 }; openPanel('trade'); }
/** Any space, also after a tap on the board. */
export function DeedPanel() {
  const ref = useRef<HTMLDivElement>(null), i = looked.value, d = DEEDS[i], s = game.value, q = s?.deeds[i]; useFocus(ref, i); if (i < 0) return null;
  const at = s?.players.filter((p) => !p.out && p.at === i) ?? [], step = (by: number) => { snd('pick'); looked.value = (i + by + 40) % 40; act.look?.(looked.value); };
  return (
    <div class="sheet look" ref={ref} data-scope role="dialog" aria-label="Title deed">
      <header class="phead"><Btn icon="left" label="Space before" bare onClick={() => step(-1)} /><span class="mid">Space {i}</span><Btn icon="right" label="Next space" bare onClick={() => step(1)} /><Btn icon="cross" label="Close" bare back onClick={() => closePanel()} /></header>
      <div class="lookin">{d ? <DeedCard i={i} /> : <SpaceCard i={i} />}
        <div class="side">
          {d && s && q ? q.owner ? <p class="own"><Face id={q.owner} /><span>Belongs to <Who id={q.owner} />{q.houses ? <small>with {housesText(q.houses)}</small> : null}{q.mortgaged ? <small>No rent while it is mortgaged</small> : <small>Rent now {rupees(rentOf(s, i))}</small>}</span></p> : <p class="own free"><Icon n="bank" /><span><b>Free</b><small>The bank sells it for {rupees(d.price)}</small></span></p> : d ? <p class="own free"><span>Price <b>{rupees(d.price)}</b></span></p> : null}
          {at.length ? <p class="here">Here now: {at.map((p) => <Face key={p.id} id={p.id} t={p.token} />)}</p> : null}
          {q?.owner && mine.value.includes(q.owner) && q.owner === me.value ? <Btn skin="navy" icon="house" label="Build or sell" first onClick={() => { picked.value = i; whose.value = me.value; openPanel('mine'); }} /> : q?.owner && can.value.trade ? <Btn skin="navy" icon="trade" label="Offer a trade" first onClick={() => askFor(i)} /> : null}
        </div></div>
    </div>
  );
}

/* ---------- my deeds ---------- */
/** Whose deeds are open (0: ours) and which one is picked. */ export const whose = signal(0); export const picked = signal(-1);
/** A small deed: coloured head, name, one line below. */
export function Tile({ i, s, on, ghost, sub, onClick }: { i: number; s: GameState; on?: boolean; ghost?: boolean; sub?: string; onClick: () => void }) {
  const d = DEEDS[i]!, q = s.deeds[i]!;
  return (
    <button type="button" class={cx('tile', on && 'on', ghost && 'ghost', q.mortgaged && 'held')} style={{ ...headStyle(d), '--o': q.owner ? colorOf(q.owner) : '#cbb589' }} data-nav aria-pressed={on} aria-label={`${d.name}${q.mortgaged ? ', mortgaged' : ''}${q.houses ? `, ${housesText(q.houses)}` : ''}`} onClick={() => { snd('pick'); onClick(); }}>
      <b>{d.name}</b><span>{q.houses ? <Built n={q.houses} /> : null}<i>{sub ?? (q.mortgaged ? 'Mortgaged' : ghost ? (q.owner ? nameOf(q.owner) : 'Bank') : rupees(rentOf(s, i)))}</i></span>
    </button>
  );
}
/** One thing that can be done with a deed, with its price and what it changes; or why not. */
const Deal = ({ x, icon, label, sub, sign, onClick, skin, wait }: { x: Do; icon: IconName; label: string; sub: string; sign: 1 | -1; onClick: () => void; skin: 'green' | 'paper'; wait: boolean }) => (
  <div class="deal1"><Btn skin={skin} icon={icon} label={label} sub={x.ok ? sub : x.why} off={!x.ok || wait} cls="wide" onClick={onClick}><span class={cx('sum', sign > 0 ? 'more' : 'less')}>{sign > 0 ? '+' : '−'}{rupees(x.cash)}</span></Btn></div>
);
function Manage({ i, s }: { i: number; s: GameState }) {
  const d = DEEDS[i]!, q = s.deeds[i]!, c = can.value, by = (l: Do[]) => l.find((x) => x.deed === i), wait = !!showing.value, b = by(c.build), v = by(c.sell), m = by(c.mortgage), l = by(c.lift), now = rentOf(s, i), rent = (n: number) => `Rent ${rupees(now)} → ${rupees(rentOf(s, i, n))}`;
  return (
    <section class="manage" style={headStyle(d)} key={i}>
      <header><h3>{d.name}</h3><Built n={q.houses} /><span>{q.mortgaged ? 'Mortgaged, no rent' : <>Rent now <b>{rupees(now)}</b></>}</span><Btn icon="eye" bare label="Show the card" onClick={() => { looked.value = i; act.look?.(i); openPanel('deed'); }} /></header>
      <div class="deals">
        {b && d.group >= 0 && q.houses < 4 && !q.mortgaged ? <Deal x={b} wait={wait} skin="green" icon="house" sign={-1} label={q.houses === 3 ? 'Build the hotel' : 'Build a house'} sub={rent(q.houses + 1)} onClick={() => play({ a: 'build', deed: i })} /> : null}
        {v && q.houses ? <Deal x={v} wait={wait} skin="paper" icon="minus" sign={1} label={q.houses === 4 ? 'Give back the hotel' : 'Give back a house'} sub={rent(sellGain(s, i).houses)} onClick={() => play({ a: 'sell', deed: i })} /> : null}
        {m && !q.mortgaged ? <Deal x={m} wait={wait} skin="paper" icon="bank" sign={1} label="Mortgage it" sub="No rent until you lift it" onClick={() => play({ a: 'mortgage', deed: i })} /> : null}
        {l && q.mortgaged ? <Deal x={l} wait={wait} skin="green" icon="check" sign={-1} label="Lift the mortgage" sub={`Rent ${rupees(rentOf(s, i, 0))} again`} onClick={() => play({ a: 'lift', deed: i })} /> : null}
      </div>
    </section>
  );
}
/** What belongs together: the three cities of a colour, the two companies of a pair. */
export function setsOf(list: readonly number[]): { key: string; title: string; all: number[] }[] {
  const out: { key: string; title: string; all: number[] }[] = [];
  GROUPS.forEach((g, k) => { const all = cities(k).map((d) => d.i); if (all.some((i) => list.includes(i))) out.push({ key: g.id, title: g.name, all }); });
  for (const i of list) { const d = DEEDS[i]!; if (d.group < 0 && (i < d.partner || !list.includes(d.partner))) out.push({ key: `c${i}`, title: 'Companies', all: [Math.min(i, d.partner), Math.max(i, d.partner)] }); }
  return out;
}
export function MinePanel() {
  const ref = useRef<HTMLDivElement>(null), s = game.value, id = whose.value || me.value, own = s ? deedsOf(s, id) : [], sel = own.includes(picked.value) ? picked.value : -1, ours = id === me.value && mine.value.includes(id); useFocus(ref, id);
  useEffect(() => () => { whose.value = 0; }, []);
  // On a big screen there is room to show the first one straight away; a phone keeps the space for the list.
  useEffect(() => { if (sel < 0 && own.length && device.value !== 'touch') picked.value = own[0]!; }, [id]);
  if (!s) return null; const p = playerOf(s, id), sets = setsOf(own);
  return (
    <div class="sheet minep" ref={ref} data-scope data-shut="m" role="dialog" aria-label="Deeds">
      <header class="phead"><Head text={ours ? 'My deeds' : `Deeds of ${nameOf(id)}`} /><b class="cash">{rupees(p?.cash ?? 0)}</b><Btn icon="cross" label="Close" bare back onClick={() => closePanel(true)} /></header>
      <nav class="whose" aria-label="Whose deeds">{s.players.map((q) => <button key={q.id} type="button" class={cx(q.id === id && 'on')} data-nav aria-pressed={q.id === id} aria-label={nameOf(q.id)} onClick={() => { snd('click'); whose.value = q.id; picked.value = -1; }}><Face id={q.id} t={q.token} /><span>{q.id === me.value ? 'Mine' : <Words t={nameOf(q.id)} />}</span></button>)}</nav>
      <div class="scroll">
        {sets.length ? <div class="sets">{sets.map((g) => <section key={g.key} class="set" style={{ '--g': groupColor(DEEDS[g.all[0]!]!.group) }}><h4>{g.title}<small>{g.all.filter((i) => own.includes(i)).length} of {g.all.length}</small></h4><div>{g.all.map((i) => <Tile key={i} i={i} s={s} ghost={!own.includes(i)} on={sel === i} onClick={() => { if (own.includes(i)) { picked.value = i; act.look?.(i); } else { looked.value = i; act.look?.(i); openPanel('deed'); } }} />)}</div></section>)}</div>
          : <p class="none">{p?.out ? 'Out of the game.' : 'No deeds yet. Stop on a free city or company to buy it.'}</p>}
      </div>
      {sel >= 0 ? ours ? <Manage i={sel} s={s} /> : <section class="manage" style={headStyle(DEEDS[sel]!)}><header><h3>{DEEDS[sel]!.name}</h3><Built n={s.deeds[sel]!.houses} /><span>{s.deeds[sel]!.mortgaged ? 'Mortgaged' : <>Rent now <b>{rupees(rentOf(s, sel))}</b></>}</span></header><div class="deals"><Btn skin="paper" icon="eye" label="Show the card" onClick={() => { looked.value = sel; openPanel('deed'); }} />{can.value.trade ? <Btn skin="navy" icon="trade" label="Offer a trade" onClick={() => askFor(sel)} /> : null}</div></section>
        : ours && own.length ? <p class="tip">Tap a deed to build, sell or mortgage.{myMove.value ? '' : ' You can do that in your own turn.'}</p> : null}
    </div>
  );
}
