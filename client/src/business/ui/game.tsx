/** The screen of the game: the board, right under it one row of buttons, then the players with the two small squares for log and chat between them, and the big button.
 *  Upright all of it stands in one column; on a PC and on a phone held sideways the board takes the left side and the rest stands beside it (style.css).
 *  There is no bar on top: music, language, rules and leaving are in the menu, so that the board gets that height. */
import { effect } from '@preact/signals';
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { DEEDS } from '../../../../shared/business/board.ts';
import { type GameEvent, type GameState, GROUPS, NAVY } from '../../../../shared/business/types.ts';
import { colorOf, game, left, log, looked, me, mine, panel, room, rupees, said, seatOf, showing, stage, toast, unread } from '../store.ts';
import { Layout } from '../view/layout.ts';
import { Btn, closePanel, cx, Face, form, Money, openPanel, play, Ribbon, snd } from './bits.tsx';
import { calm, DealCard, DoubleSign, FlipCard, kindOf, PassCard, passing, peek, Result, resultAway, SoldSign, StartCard, starts, stays } from './cards.tsx';
import { DeedPanel, ListPanel, noneText, OwnedPanel, sorted, Tile, whose } from './deeds.tsx';
import { Die, Icon } from './icons.tsx';
import { ChatPanel, LogList, LogPanel } from './panels.tsx';
import { can, deedsOf, holds, playerOf } from './rules.ts';
import { t, type Key, why } from './text.ts';
import { tradeAway, TradePanel } from './trade.tsx';
import { who, words } from './words.ts';

/* ---------- the board ---------- */
/** The board is one element that outlives this screen; it is only put into its place. */
function Board({ children }: { children?: ComponentChildren }) {
  const ref = useRef<HTMLDivElement>(null), e = stage.value;
  useLayoutEffect(() => { const box = ref.current; if (!box || !e) return; box.append(e); return () => { if (e.parentNode === box) e.remove(); }; }, [e]);
  return <div class="board"><div class="place" ref={ref} />{e && game.value ? <Inmates e={e} s={game.value} /> : null}{children}</div>;
}
/** Two or more in jail: their faces stand on its roof, because behind the bars they are small. */
function Inmates({ e, s }: { e: HTMLElement; s: GameState }) {
  const [[w, h], set] = useState([0, 0]), l = s.players.filter((p) => p.jailed && !p.out); useEffect(() => { const o = new ResizeObserver(() => set([e.clientWidth, e.clientHeight])); o.observe(e); return () => o.disconnect(); }, [e]);
  if (l.length < 2 || !w || !h) return null; const q = new Layout(w, h, 1), size = Math.max(13, q.c * 0.42);
  return <div class="inmates" aria-hidden="true" style={{ left: `${q.x + q.roof.x}px`, top: `${q.y + q.roof.y}px`, '--s': `${size}px` }}>{l.map((p) => <Face key={p.id} id={p.id} tok={p.token} />)}</div>;
}

/* ---------- the row of buttons ---------- */
const TOOLS = [['build', 'B'], ['sell', 'S'], ['mortgage', 'M'], ['redeem', 'R'], ['trade', 'T']] as const;
export type Tool = (typeof TOOLS)[number][0];
/** '' when the tool can be used now, otherwise the reason. Every reason comes from the rules. */
export function shut(k: Tool): string {
  const c = can.value, s = game.value; if (!s) return ''; if (k === 'trade') return c.trade ? '' : why(c.why) || t('tradeNone');
  const l = k === 'redeem' ? c.lift : c[k]; if (l.some((x) => x.ok)) return ''; const own = mine.value.includes(s.asked) && s.asked === me.value;
  return !own ? t('notYourTurn') : l[0] ? why(l[0].why) : noneText(k);
}
function Tools() {
  const open = panel.value;
  return (
    <nav class="tools">
      <Btn skin="blue" label={t('menu')} cls="tool" onClick={() => openPanel('menu')} />
      {TOOLS.map(([k, hot]) => { const no = calm.value ? shut(k) : '…'; return (
        <button key={k} type="button" class={cx('btn', 'tool', k === 'trade' ? 's-red' : 's-green', no && 'no', open === k && 'open')} data-nav data-hot={hot.toLowerCase()} aria-disabled={!!no} title={no && no !== '…' ? no : `${t(k)} (${hot})`}
          onClick={() => { if (open === k) return closePanel(true); if (no) { snd('no'); if (no !== '…') toast(no); return; } snd('click'); openPanel(k); }}><b>{t(k)}</b></button>); })}
    </nav>
  );
}

/* ---------- the players ---------- */
/** One mark for each of the seven colours and one for the companies. Every third that is filled is a city, and all three together shine. */
function Marks({ s, id }: { s: GameState; id: number }) {
  const firms = deedsOf(s, id).filter((i) => DEEDS[i]!.group < 0).length;
  return <span class="marks" aria-hidden="true">{GROUPS.map((g, k) => { const n = holds(s, k, id); return <i key={g.id} class={cx(n >= 3 && 'full')} style={{ '--g': g.color, '--n': n }}><em>{n}/3</em></i>; })}<i class="firms" style={{ '--g': NAVY, '--n': firms ? 3 : 0 }}><em>{firms || ''}</em></i></span>;
}
const pickPlayer = (id: number) => { whose.value = id; openPanel('owned'); };
function PlayerCard({ s, id }: { s: GameState; id: number }) {
  const p = playerOf(s, id)!, q = seatOf(id), run = s.phase !== 'over', on = run && s.turn === id && s.phase !== 'order', asked = run && s.asked === id, sum = s.phase === 'order' ? s.order[id] || 0 : 0, say = said.value[id], most = room.value?.settings.clock || 60, off = !!q && !q.online && !q.bot, name = mine.value.length === 1 && id === me.value ? t('you') : who(id);
  return (
    <button type="button" class={cx('pl', on && 'on', asked && !on && 'asked', p.out && 'out', off && 'off')} style={{ '--c': colorOf(id) }} data-seat={id} data-nav aria-label={t('seeDeeds', { name: who(id), m: rupees(p.cash) })} onClick={() => { snd('click'); pickPlayer(id); }}>
      <span class="facebox"><Face id={id} tok={p.token} />{p.jailed && !p.out ? <i class="badge" title={t('inJail')}><Icon n="bars" /></i> : off ? <i class="badge bad" title={t('offlineMark')}><Icon n="offline" /></i> : null}</span>
      <span class="pltext"><Ribbon id={id} text={name} cls="nm" />{p.out ? <span class="money gone">{t('outMark')}</span> : <span class="cashline">{sum ? <><Icon n="dice" /><b class="money">{sum}</b></> : <><Icon n="cash" /><Money v={p.cash} /></>}</span>}</span>
      <Marks s={s} id={id} />
      {asked && left.value >= 0 ? <span class={cx('left', left.value <= 10 && 'hot')} role="timer" aria-label={t('secs', { n: left.value })}><i style={{ transform: `scaleX(${Math.min(1, left.value / most)})` }} /></span> : null}
      {say ? <span class="saying" key={say.key} role="status">{t(`say${say.n}` as Key)}</span> : null}
    </button>
  );
}
/** The turn goes round clockwise, on the screen too: 1 and 2 above, 3 and 4 below them from right to left. Between them the two squares. */
function Seats({ s }: { s: GameState }) {
  const l = s.players, left = l.filter((_, i) => i === 0 || i === (l.length === 3 ? 2 : 3)), n = unread.value, col = (q: typeof l) => <div class="col">{q.map((p) => <PlayerCard key={p.id} s={s} id={p.id} />)}</div>;
  return (
    <section class="seats">{col(left)}
      <div class="squares"><Btn skin="dark" icon="notes" label={t('log')} bare hot="L" onClick={() => openPanel('log')} /><Btn skin="dark" icon="talk" label={n ? `${t('chat')}, ${t('unread', { n })}` : t('chat')} bare hot="C" onClick={() => openPanel('chat')}>{n ? <i class="dot">{n > 9 ? '9+' : n}</i> : null}</Btn></div>
      {col(l.filter((p) => !left.includes(p)))}</section>
  );
}

/* ---------- the big button ---------- */
interface Main { label: string; run: () => void; /** The space bar presses it. */ key?: boolean; /** It throws the dice. */ dice?: boolean }
/** What the big button does now, null: nothing. While a window asks something the answer is given there, so that there is only one place for it. */
function mainOf(s: GameState): Main | null {
  const c = can.value, ours = mine.value.includes(s.asked), k = kindOf(s);
  if (s.phase === 'over') return resultAway.value ? { label: t('showResult'), run: () => { resultAway.value = false; }, key: true } : null;
  if (passNow(s)) return null;
  if (tradeAway.value && panel.value === 'trade') return { label: t('backToOffer'), run: () => { tradeAway.value = false; }, key: true };
  if (k) return peek.value ? { label: t('backToCard'), run: () => { peek.value = false; }, key: true } : null;
  if (c.withdraw) return { label: t('takeBack'), run: () => play({ a: 'withdraw' }) };
  if (!ours) return null;
  if (c.throw) return { label: t(s.phase === 'roll' && s.doubles ? 'rollAgain' : 'roll'), run: () => play({ a: 'throw' }), key: true, dice: true };
  return c.end ? { label: t('endTurn'), run: () => play({ a: 'end' }), key: true } : null;
}
/** The big button, or whose turn it is with the last throw beside it; below it, upright, what has just happened. */
function Act({ s }: { s: GameState }) {
  const now = calm.value ? mainOf(s) : null, [a, b] = s.dice[0] ? s.dice : [5, 2], own = mine.value.length === 1 && s.turn === me.value;
  return (
    <section class="act">
      <div class="actrow">{now ? <><i class="arrow" /><button type="button" class={cx('btn', 's-orange', 'main', now.label.length > 12 && 'long')} data-nav data-main={now.key ? '' : undefined} onClick={() => { snd('click'); now.run(); }}>{now.dice ? <Die n={a!} /> : null}<b>{now.label}</b>{now.dice ? <Die n={b!} /> : null}</button><i class="arrow r" /></>
        : <p class="whose"><span class="pairs"><Die n={a!} /><Die n={b!} /></span><b>{s.phase === 'over' ? t('finished') : s.phase === 'order' ? t('starting') : own ? t('yourTurn') : t('turnOf', { name: who(s.turn) })}</b></p>}</div>
      {form.value === 'tall' ? <News s={s} /> : null}
    </section>
  );
}
function News({ s }: { s: GameState }) {
  // Whose turn it is stands right above.
  const line = (e: GameEvent | null | undefined) => (e && e.k !== 'turn' ? words(e) : ''); let text = line(showing.value); for (let i = log.value.length - 1; !text && i >= 0; i--) text = line(log.value[i]!.e);
  return <p class="news"><span>{text}</span><Timer s={s} /></p>;
}
/** A shorter game: how long it still goes. */
export function Timer({ s }: { s: GameState }) { return s.left < 0 || s.phase === 'over' ? null : <span class="timer"><Icon n="clock" />{s.left ? t('minLeft', { n: Math.ceil(s.left / 60_000) }) : t('lastRound')}</span>; }
/** With room beside the board: what we own, always in view. */
function OwnBox({ s }: { s: GameState }) {
  const l = deedsOf(s, me.value);
  return <section class="ownbox"><h3>{t('myDeeds')}</h3><div class="tiles scroll">{l.length ? sorted(l).map((i) => <Tile key={i} i={i} s={s} onClick={() => { looked.value = i; openPanel('deed'); }} />) : <p class="none">{t('noDeeds')}</p>}</div></section>;
}

/** Build, sell, mortgage and redeem are small windows in the middle of the board, because what fits is marked round them. These are long, they come up from below or stand beside the board. */
const SHEETS = { trade: TradePanel, owned: OwnedPanel, log: LogPanel, chat: ChatPanel } as const;
const SMALL = new Set(['build', 'sell', 'mortgage', 'redeem']);
// A panel that belongs to one's own turn goes when the turn is over or something has to be decided.
const MINE = new Set([...SMALL, 'trade']); let wasTurn = '';
effect(() => { const s = game.value, key = s ? `${s.turn}${s.round}${s.asked}${s.phase === 'over'}` : ''; if (key === wasTurn) return; wasTurn = key; if (MINE.has(panel.peek())) closePanel(true); else if (s && mine.peek().includes(s.asked) && ['menu', 'help', 'settings', 'chat', 'log'].includes(panel.peek())) toast(t('tTurn')); });

export function GameScreen() {
  const s = game.value, f = form.value, p = panel.value; useEffect(() => () => { passing.value = 0; peek.value = false; }, []);
  if (!s) return null;
  const e = showing.value, k = kindOf(s), card = k && !peek.value && (calm.value || (stays(k) && e?.k !== 'auction')) ? k : null, pass = passNow(s), Sheet = SHEETS[p as keyof typeof SHEETS], flip = e?.k === 'card' ? e : null, looking = p === 'deed' && !flip;
  return (
    <div class={cx('game', `f-${f}`, `n${s.players.length}`)}>
      <Board>
        {flip ? <FlipCard key={`${s.round}${flip.id}${flip.n}`} e={flip} /> : pass ? <PassCard s={s} /> : looking ? <DeedPanel s={s} /> : SMALL.has(p) ? <ListPanel key={p} /> : s.phase === 'over' && calm.value && !resultAway.value ? <Result s={s} /> : card ? <DealCard kind={card} s={s} /> : starts(s, e) ? <StartCard s={s} e={e} /> : null}
        <DoubleSign s={s} /><SoldSign />
      </Board>
      <Tools /><Seats s={s} /><Act s={s} />
      {f === 'tall' ? null : <>{f === 'wide' ? <OwnBox s={s} /> : null}<section class="logbox"><h3>{t('log')}<Timer s={s} /></h3><LogList /></section></>}
      {Sheet ? <div class={cx('sheetbox', `b-${p}`, p === 'trade' && tradeAway.value && 'away')} onPointerDown={(ev) => { if (ev.target === ev.currentTarget) closePanel(true); }}><Sheet key={p} /></div> : null}
    </div>
  );
}
/** Several people at one device: whoever is asked now must first have taken it. */
const passNow = (s: GameState) => mine.value.length > 1 && calm.value && s.phase !== 'over' && s.phase !== 'auction' && mine.value.includes(s.asked) && passing.value !== s.asked && panel.value === 'none';
