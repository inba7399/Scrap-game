/** Before the game: who sits where, with which figure, and the settings of this room. */
import { useRef, useState } from 'preact/hooks';
import type { BusinessSeat, RoomSettings } from '../../../../shared/business/protocol.ts';
import { CASH, MINUTES } from '../../../../shared/business/room.ts';
import { MAX_PLAYERS } from '../../../../shared/business/types.ts';
import { act, colorOf, isHost, me, mine, offline, room, rupees, setSettings, settings } from '../store.ts';
import { Btn, Choice, cx, Face, inkOf, openPanel, phoneLike, shareRoom, snd, Toggle, useFocus, Win } from './bits.tsx';
import { Icon } from './icons.tsx';
import { figure, t } from './text.ts';
import { Count, LoadBar, Sky, Tokens } from './title.tsx';

/** At one device: so many players, people and bots together. Four is "bots take the free seats", fewer are bots one puts there. */
function seatsTo(n: number) { const s = room.value!; if (n === MAX_PLAYERS) { act.set({ fill: true }); return; } act.set({ fill: false }); for (let k = s.seats.length; k < n; k++) act.bot(true); for (let k = s.seats.length; k > n; k--) act.bot(false); }
/** Everybody at this device changes their own seat; the first one is also the name in the settings. */
const change = (q: BusinessSeat, c: { name?: string; token?: number }) => { if (q.id === mine.value[0]) { setSettings(c); act.seat(offline.value ? { id: q.id, ...c } : undefined); } else act.seat({ id: q.id, ...c }); };
function Seat({ q, n, on, pick }: { q: BusinessSeat | undefined; n: number; on: boolean; pick: () => void }) {
  const s = room.value!, host = isHost.value;
  if (!q) return <li class="seat open" style={{ '--c': colorOf(n) }}><span class="face vacant" /><span class="nm">{t(s.settings.fill ? 'freeBot' : 'freeSeat')}</span>{host && !offline.value ? <Btn skin="green" icon="plus" label={t('addBot')} bare onClick={() => act.bot(true)} /> : null}</li>;
  const own = mine.value.includes(q.id), ready = q.online && (q.ready || q.bot || q.id === s.host), state = !q.online ? t('offlineMark') : q.bot ? t('bot') : q.id === s.host ? t('host') : ready ? t('isReady') : t('notReady');
  return (
    <li class={cx('seat', own && 'own', on && 'on', !q.online && 'off')} style={{ '--c': colorOf(q.id), '--o': inkOf(q.id) }}>
      {own ? <button type="button" class="facebtn" data-nav aria-label={t('figureOf', { name: q.name })} aria-pressed={on} onClick={() => { snd('click'); pick(); }}><Face id={q.id} /></button> : <Face id={q.id} />}
      {own ? <input type="text" maxLength={14} aria-label={t('yourName')} autocapitalize="words" spellcheck={false} enterkeyhint="done" value={q.name} data-nav onFocus={pick} onInput={(e) => change(q, { name: e.currentTarget.value })} onBlur={() => scrollTo(0, 0)} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} /> : <span class="nm"><b>{q.name}</b></span>}
      {q.wins ? <span class="wins" title={t('won')}><Icon n="crown" />{q.wins}</span> : null}
      {offline.value && !q.bot ? null : <span class={cx('state', ready && 'yes')}>{q.bot ? null : ready ? <Icon n="check" /> : null}{state}</span>}
      {host && !own && !offline.value ? <Btn skin="red" icon="cross" bare label={t('remove', { name: q.name })} onClick={() => (q.bot ? act.bot(false) : act.kick(q.id))} /> : null}
    </li>
  );
}
function RoomRules() {
  const q = room.value!.settings, fixed = !isHost.value, set = (x: Partial<RoomSettings>) => act.set(x), secs = [0, 30, 60, 120]; if (!secs.includes(q.clock)) secs.push(q.clock);
  return (
    <Win title={t('roomRules')} cls="roomrules">{fixed ? <p class="plain">{t('hostPicks')}</p> : null}
      <section class="group">
      <Choice label={t('startMoney')} value={q.cash} options={CASH.map((v) => ({ v: v as number, t: rupees(v) }))} fixed={fixed} set={(cash) => set({ cash })} />
      <Choice label={t('length')} note={t(q.minutes ? 'lengthTime' : 'lengthWhole')} value={q.minutes} options={MINUTES.map((v) => ({ v: v as number, t: v ? t('minLeft', { n: v }) : t('whole') }))} fixed={fixed} set={(minutes) => set({ minutes })} />
      <Choice label={t('clock')} value={q.clock} options={secs.map((v) => ({ v, t: v ? t('sec', { n: v }) : t('noLimit') }))} fixed={fixed} set={(clock) => set({ clock })} />
      <Choice label={t('level')} value={q.bots} options={[{ v: 0, t: t('easy') }, { v: 1, t: t('normal') }, { v: 2, t: t('hard') }]} fixed={fixed} set={(bots) => set({ bots })} />
      {offline.value ? null : <Toggle label={t('fillBots')} value={q.fill} fixed={fixed} set={(fill) => set({ fill })} />}</section>
    </Win>
  );
}
export function LobbyScreen() {
  const s = room.value!, ref = useRef<HTMLDivElement>(null), host = isHost.value, [at, pick] = useState(0); useFocus(ref, host);
  const here = s.seats.filter((q) => mine.value.includes(q.id)), sel = here.find((q) => q.id === at) ?? here.find((q) => q.id === me.value) ?? here[0], seats = Array.from({ length: MAX_PLAYERS }, (_, i) => s.seats.find((q) => q.id === i + 1)), ready = !!s.seats.find((q) => q.id === me.value)?.ready;
  const late = s.seats.filter((q) => q.online && !q.bot && !q.ready && q.id !== s.host && !mine.value.includes(q.id)), alone = s.seats.length < 2 && !s.settings.fill, tip = host ? (late.length ? t('waitingFor', { names: late.map((q) => q.name).join(', ') }) : alone ? t('needOne') : '') : t(ready ? 'waitStart' : 'sayReady');
  return (
    <div class="lobby" ref={ref}><Sky />
      <header class="bar"><Btn skin="red" label={t('leave')} back cls="small" onClick={() => act.leave()} /><h2>{offline.value ? `${t(here.length > 1 ? 'pass1' : 'vs1')} ${t(here.length > 1 ? 'pass2' : 'vs2')}` : t('net1')}</h2><Btn icon="pages" label={t('rules')} bare cls={cx('plainic', !settings.value.seenHelp && 'new')} onClick={() => openPanel('help')} /><Btn icon="cog" label={t('settings')} bare cls="plainic" onClick={() => openPanel('settings')} /></header>
      <div class="lobbyin scroll">
        <div class="col">
          {offline.value ? here.length < MAX_PLAYERS ? <section class="band"><h3>{t('players')}</h3><Count value={s.settings.fill ? MAX_PLAYERS : s.seats.length} from={Math.max(2, here.length)} to={MAX_PLAYERS} set={seatsTo} /></section> : null : <section class="band code"><span><small>{t('codeHead')}</small><b>{s.code}</b></span><Btn icon={phoneLike() ? 'share' : 'copy'} label={t(phoneLike() ? 'invite' : 'copyLink')} onClick={() => void shareRoom()} /></section>}
          <ol class="seats4">{seats.map((q, i) => (q || !offline.value || s.settings.fill ? <Seat key={i} q={q} n={i + 1} on={here.length > 1 && !!q && q.id === sel?.id} pick={() => q && pick(q.id)} /> : null))}</ol>
          {sel ? <section class="figures"><h3>{here.length > 1 ? t('figureOf', { name: sel.name }) : t('yourFigure')}<small>{figure(sel.token)}</small></h3><Tokens label={t('yourFigure')} value={sel.token} seat={sel.id} taken={s.seats.filter((q) => q.id !== sel.id && !q.bot).map((q) => q.token)} set={(token) => change(sel, { token })} /></section> : null}
        </div>
        <div class="col"><RoomRules /></div>
      </div>
      <footer class="go">{tip ? <p class="plain">{tip}</p> : null}<LoadBar />{host ? <Btn skin="orange" main label={t('start')} cls="big" off={late.length > 0 || alone} onClick={() => act.start()} /> : <Btn skin={ready ? 'green' : 'orange'} main icon={ready ? 'check' : undefined} label={t(ready ? 'isReady' : 'ready')} cls="big" onClick={() => act.ready(!ready)} />}</footer>
    </div>
  );
}
