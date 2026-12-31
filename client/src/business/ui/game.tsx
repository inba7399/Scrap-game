/** Around the table: the four players, what happens, the one big button, and the tools. The board in the middle stays free. */
import { effect, signal } from '@preact/signals';
import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { cities, DEEDS } from '../../../../shared/business/board.ts';
import { type GameEvent, type GameState, GROUPS } from '../../../../shared/business/types.ts';
import { act, colorOf, edges, game, isHost, left, me, mine, offline, panel, room, rupees, said, seatOf, showing } from '../store.ts';
import { Btn, Clock, cx, Face, hush, Money, openPanel, play, useFocus, Who, Words } from './bits.tsx';
import { DealCard, kindOf, stays } from './deal.tsx';
import { groupColor, whose } from './deeds.tsx';
import { Die, Icon } from './icons.tsx';
import { can, cardText, deedsOf, playerOf } from './rules.ts';
import { deedName, nameOf, nth, words } from './words.ts';

/** The table has been quiet for a moment. Between two pictures it is quiet for an instant only: nothing may flash up there. */
const calm = signal(false);
effect(() => { if (showing.value) { calm.value = false; return; } const t = setTimeout(() => { calm.value = true; }, 60); return () => clearTimeout(t); });
/** A new question: a tap that was meant for the last one must not answer it. */
effect(() => { const s = game.value; if (s) { void s.phase; void s.asked; hush(); } });
export const wholeBoard = signal(false);

/** One little card per colour, filled up to what the player owns of it. A complete colour has a gold edge. */
function Chips({ s, id }: { s: GameState; id: number }) {
  const own = deedsOf(s, id), firms = own.filter((i) => DEEDS[i]!.group < 0).length;
  return (
    <span class="chips" aria-label={`${own.length} deeds`}>
      {GROUPS.map((g, k) => { const all = cities(k), n = all.filter((d) => own.includes(d.i)).length; return n ? <i key={g.id} class={n === all.length ? 'full' : ''} style={{ '--g': g.color, '--f': n / all.length }} /> : null; })}
      {firms ? <i class={cx('firm', firms === 6 && 'full')} style={{ '--g': groupColor(-1), '--f': firms / 6 }} /> : null}
    </span>
  );
}
function PlayerCard({ s, id }: { s: GameState; id: number }) {
  const p = playerOf(s, id)!, q = seatOf(id), on = s.phase !== 'over' && s.turn === id && s.phase !== 'order', asked = s.phase !== 'over' && s.asked === id, n = deedsOf(s, id).length, sum = s.phase === 'order' ? s.order[id] || undefined : undefined, say = said.value[id];
  return (
    <button type="button" class={cx('pl', on && 'on', asked && 'asked', p.out && 'out', mine.value.includes(id) && 'own')} style={{ '--c': colorOf(id) }} data-seat={id} data-nav aria-label={`${nameOf(id)}, ${rupees(p.cash)}, ${n} deeds. Show the deeds`} onClick={() => { whose.value = id; openPanel('mine'); }}>
      <Face id={id} t={p.token} />
      <span class="nm"><b><Words t={nameOf(id)} /></b>{q?.bot ? <Icon n="bot" /> : q && !q.online ? <Icon n="plug" cls="bad" /> : null}</span>
      {p.out ? <span class="cash">Out, {nth(p.out)}</span> : <Money v={p.cash} cls="cash" diff />}
      <span class="own1">{p.jailed && !p.out ? <span class="mark"><Icon n="bars" /><span>Jail</span></span> : null}{sum !== undefined ? <span class="mark"><Icon n="dice" />{sum}</span> : null}{p.out ? null : <Chips s={s} id={id} />}</span>
      {asked && left.value >= 0 ? <Clock /> : null}{say ? <span class="saying" key={say.key} role="status">{SAY[say.n]}</span> : null}
    </button>
  );
}

const pair = (e: GameEvent | null) => (e?.k === 'dice' ? <span class="dice"><Die n={e.a} /><Die n={e.b} /></span> : null);
/** One line: what is happening, or what we are waiting for. */
function Say({ s }: { s: GameState }) {
  const e = showing.value, w = e ? words(e) : null, who = s.asked || s.turn, ours = mine.value.includes(who), them = <Who id={who} />;
  if (e) return <p class="say">{pair(e)}<span>{w?.text ?? ''}</span></p>;
  if (s.offer) return <p class="say">{mine.value.includes(s.offer.from) && !mine.value.includes(s.offer.to) ? <span>Waiting for an answer from <Who id={s.offer.to} />.</span> : <span><Who id={s.offer.from} /> makes <Who id={s.offer.to} /> an offer.</span>}</p>;
  const t = s.phase === 'order' ? (ours ? 'The highest throw begins.' : <>{them} throws for the start.</>) : s.phase === 'roll' ? (ours ? (s.doubles ? 'A double: throw again.' : 'Your turn.') : <>{them} is about to throw.</>) : s.phase === 'end' ? (ours ? 'Trade, build, or end your turn.' : <>{them} finishes the turn.</>)
    : s.phase === 'buy' ? <>{them} thinks about {deedName(playerOf(s, who)?.at ?? 0)}.</> : s.phase === 'debt' ? <>{them} must raise {rupees(s.debt?.amount ?? 0)}.</> : s.phase === 'auction' ? <>{them} is bidding.</> : '';
  return <p class="say"><span>{t}</span></p>;
}
/** Short words to the others at an online table. They stand where the big button is while somebody else plays. */
const SAY = ['Good luck!', 'Nice!', 'Oh no!', 'Ha ha!'];
const React = () => <div class="reacts" role="group" aria-label="Say something">{SAY.map((t, i) => <button key={t} type="button" data-nav onClick={() => act.emote(i)}>{t}</button>)}</div>;
/** The one big button. */
function Main({ s }: { s: GameState }) {
  const c = can.value, ref = useRef<HTMLDivElement>(null), ready = calm.value && mine.value.includes(s.asked), key = `${ready}${s.phase}${s.asked}`; useFocus(ref, key);
  const b = !ready ? null : c.throw ? <Btn skin="gold" main cls="big" icon="dice" label={s.doubles && s.phase === 'roll' ? 'Throw again' : 'Throw dice'} onClick={() => play({ a: 'throw' })} /> : c.end ? <Btn skin="gold" main cls="big" icon="skip" label="End turn" onClick={() => play({ a: 'end' })} /> : null;
  const w = calm.value && s.offer && can.value.withdraw ? <Btn skin="paper" cls="big" icon="back" label="Take the offer back" onClick={() => play({ a: 'withdraw' })} /> : null;
  if (!b && !w && !offline.value && s.phase !== 'over' && !mine.value.includes(s.asked) && room.value?.seats.some((q) => !q.bot && q.online && !mine.value.includes(q.id))) return <React />;
  return <div class="mainbtn" ref={ref}>{b ?? w ?? <span class="idle">{ready && c.why ? c.why : null}</span>}</div>;
}
/** The table shows the card itself, large. This is the same text for people who listen to the page. */
function CardText({ e }: { e: Extract<GameEvent, { k: 'card' }> }) {
  return <p class="unseen" role="status">{nameOf(e.id)}, {e.deck === 'chance' ? 'Chance' : 'Community'} {e.n + 2}: {cardText(e.deck, e.n)}</p>;
}
const minutes = (ms: number) => { const m = Math.ceil(ms / 60000); return ms <= 0 ? 'Last turn' : m > 1 ? `${m} min left` : 'Last minute'; };

/** Several people at one device: whose turn it is now, before they get to see their buttons. */
const holder = signal(0);
function PassCard({ s }: { s: GameState }) {
  const ref = useRef<HTMLDivElement>(null), id = s.asked; useFocus(ref, id);
  return <div class="shade pass" onClick={() => { hush(); holder.value = id; }}><div class="card passcard" ref={ref} data-scope style={{ '--c': colorOf(id) }}><Face id={id} /><p>Now it is</p><h2>{nameOf(id)}'s turn</h2><Btn skin="gold" main label="I am ready" cls="big" onClick={() => { hush(); holder.value = id; }} /></div></div>;
}

const UPRIGHT = matchMedia('(orientation: portrait)'), FLAT = matchMedia('(orientation: landscape) and (max-height: 500px)');
export function GameScreen() {
  const s = game.value, top = useRef<HTMLDivElement>(null), dock = useRef<HTMLDivElement>(null);
  // The table needs to know how much of the window is really free.
  useLayoutEffect(() => {
    const f = () => {
      const a = top.current?.getBoundingClientRect(), b = dock.current?.getBoundingClientRect(); if (!a || !b) return;
      // Upright the board keeps to the upper half, right under the players: a card that comes up from below hardly covers it, and the camera need not jump.
      const e = UPRIGHT.matches ? { l: 0, r: 0, t: Math.round(a.bottom), b: Math.round(Math.max(innerHeight - b.top, innerHeight * 0.44)) } : FLAT.matches ? { l: Math.round(a.right), r: Math.round(innerWidth - b.left), t: 0, b: 0 } : { l: 0, t: 0, r: 0, b: 0 }, o = edges.peek();
      if (e.l !== o.l || e.r !== o.r || e.t !== o.t || e.b !== o.b) edges.value = e;
    };
    const w = new ResizeObserver(f); if (top.current) w.observe(top.current); if (dock.current) w.observe(dock.current); addEventListener('resize', f); f();
    return () => { w.disconnect(); removeEventListener('resize', f); edges.value = { l: 0, t: 0, r: 0, b: 0 }; };
  }, [!s]);
  useEffect(() => () => { holder.value = 0; wholeBoard.value = false; }, []);
  if (!s) return null;
  const k = kindOf(s), card = k && (calm.value || (stays(k) && showing.value?.k !== 'auction')) ? k : null, e = showing.value, crowd = mine.value.length > 1;
  const pass = crowd && calm.value && s.phase !== 'over' && s.phase !== 'auction' && mine.value.includes(s.asked) && holder.value !== s.asked && panel.value === 'none';
  return (
    <div class={cx('game', (card || panel.value !== 'none' || s.phase === 'over') && 'deciding')}>
      <div class="players" ref={top} style={{ '--n': s.players.length }}>{s.players.map((p) => <PlayerCard key={p.id} s={s} id={p.id} />)}</div>
      {s.left >= 0 && s.phase !== 'over' ? <p class="timer chip"><Icon n="clock" />{minutes(s.left)}</p> : null}
      <div class="dock" ref={dock}>
        <section class="now"><Say s={s} /><Main s={s} /></section>
        <nav class="tools" aria-label="Tools">
          <Btn icon="deeds" label="My deeds" hot="M" onClick={() => { whose.value = me.value; openPanel('mine'); }} />
          <Btn icon="trade" label="Trade" hot="T" off={!can.value.trade || !calm.value} onClick={() => openPanel('trade')} />
          <Btn icon="log" label="History" hot="L" onClick={() => openPanel('log')} />
          <Btn icon="board" label="Board" hot="V" on={wholeBoard.value} onClick={() => { wholeBoard.value = !wholeBoard.value; act.overview?.(wholeBoard.value); }} />
          <Btn icon="menu" label="Menu" onClick={() => openPanel('menu')} />
        </nav>
        {/* B opens the same panel as M: that is where building happens. */}
        <button type="button" class="unseen" data-hot="b" tabIndex={-1} aria-hidden="true" onClick={() => { whose.value = me.value; openPanel('mine'); }} />
      </div>
      {e?.k === 'card' ? <CardText e={e} /> : card && !pass ? <DealCard kind={card} s={s} /> : null}
      {pass ? <PassCard s={s} /> : null}
      {s.phase === 'over' && calm.value ? <Result s={s} /> : null}
    </div>
  );
}
const looking = signal(false);
function Result({ s }: { s: GameState }) {
  const ref = useRef<HTMLDivElement>(null), first = s.result[0], host = isHost.value || offline.value; useFocus(ref, looking.value); useEffect(() => () => { looking.value = false; }, []);
  if (looking.value) return <div class="lookback" ref={ref}><Btn skin="gold" icon="crown" label="Result" first onClick={() => { looking.value = false; }} /></div>;
  return (
    <div class="shade"><div class="card result" ref={ref} data-scope role="dialog" aria-label="Result">
      <header class="winner">{first ? <><Face id={first.id} t={playerOf(s, first.id)?.token} /><div><p>The richest at the table</p><h2>{nameOf(first.id)}</h2></div><Icon n="crown" /></> : null}</header>
      <ol class="places">{s.result.map((q, i) => { const p = playerOf(s, q.id); return <li key={q.id} class={cx(mine.value.includes(q.id) && 'own')} style={{ '--c': colorOf(q.id) }}><b class="pos">{i + 1}</b><Face id={q.id} t={p?.token} /><span class="nm">{nameOf(q.id)}<small>{p?.out ? 'Bankrupt' : <>{deedsOf(s, q.id).length} deeds<span>, {rupees(p?.cash ?? 0)} in cash</span></>}</small></span><strong>{rupees(q.worth)}</strong></li>; })}</ol>
      <div class="btns two after">{host ? <Btn skin="gold" main icon="dice" label="Play again" onClick={() => act.again()} /> : <p class="plain">{room.value ? <>Waiting for <Who id={room.value.host} /> to go on.</> : null}</p>}<Btn icon="board" label="The board" onClick={() => { looking.value = true; }} /><Btn icon="door" label="Leave" onClick={() => act.leave()} /></div>
    </div></div>
  );
}
