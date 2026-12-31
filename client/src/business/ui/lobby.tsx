/** Before the game: who sits where, with which token, and the rules of this table. */
import { useRef, useState } from 'preact/hooks';
import { CASH, MINUTES } from '../../../../shared/business/room.ts';
import type { BusinessSeat, RoomSettings } from '../../../../shared/business/protocol.ts';
import { MAX_PLAYERS, TOKENS } from '../../../../shared/business/types.ts';
import { act, colorOf, isHost, me, mine, offline, room, rupees, setSettings, settings } from '../store.ts';
import { Btn, Choice, cx, Face, FullBtn, Head, openPanel, phoneLike, shareRoom, snd, Toggle, useFocus } from './bits.tsx';
import { Icon } from './icons.tsx';
import { LoadBar, Tokens } from './title.tsx';

/** Everybody at this device changes their own seat; the first one is also the name in the settings. */
const change = (q: BusinessSeat, c: { name?: string; token?: number }) => { if (q.id === mine.value[0]) { setSettings(c); act.seat(offline.value ? { id: q.id, ...c } : undefined); } else act.seat({ id: q.id, ...c }); };
function Seat({ q, n, on, pick }: { q: BusinessSeat | undefined; n: number; on: boolean; pick: () => void }) {
  const s = room.value!, host = isHost.value;
  if (!q) return <li class="seat open" style={{ '--c': colorOf(n) }}><span class="face vacant" /><span class="nm">{s.settings.fill ? 'Free, or a bot' : 'Free place'}</span>{host ? <Btn icon="plus" label="Add a bot" bare onClick={() => act.bot(true)} /> : null}</li>;
  const own = mine.value.includes(q.id), ready = q.online && (q.ready || q.bot || q.id === s.host);
  return (
    <li class={cx('seat', own && 'own', on && 'on', !q.online && 'off')} style={{ '--c': colorOf(q.id) }}>
      {own ? <button type="button" class="facebtn" data-nav aria-label={`Token of ${q.name}`} aria-pressed={on} onClick={() => { snd('click'); pick(); }}><Face id={q.id} /></button> : <Face id={q.id} />}
      {own ? <input type="text" maxLength={14} aria-label="Name" autocapitalize="words" spellcheck={false} enterkeyhint="done" value={q.name} data-nav onFocus={pick} onInput={(e) => change(q, { name: e.currentTarget.value })} onBlur={() => scrollTo(0, 0)} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
        : <span class="nm"><b>{q.name}</b><small>{!q.online ? 'Offline' : q.bot ? 'Bot' : TOKENS[q.token]?.name}</small></span>}
      {q.wins ? <span class="wins" title="Games won"><Icon n="crown" />{q.wins}</span> : null}
      {offline.value || q.bot ? null : <span class={cx('lamp', ready && 'on')} title={q.id === s.host ? 'Host' : ready ? 'Ready' : 'Not ready'}>{ready ? <Icon n="check" /> : null}</span>}
      {host && (q.bot || (!own && !offline.value)) ? <Btn icon="cross" bare label={`Remove ${q.name}`} onClick={() => (q.bot ? act.bot(false) : act.kick(q.id))} /> : null}
    </li>
  );
}
const MONEY = CASH.map((v) => ({ v: v as number, t: rupees(v) })), TIME = MINUTES.map((v) => ({ v: v as number, t: v ? `${v} min` : 'Whole' })), CLOCK = [{ v: 0, t: 'No limit' }, ...[30, 60, 120].map((v) => ({ v, t: `${v} s` }))], SKILL = ['Easy', 'Normal', 'Hard'].map((t, v) => ({ v, t }));
function Rules() {
  const q = room.value!.settings, fixed = !isHost.value, set = (x: Partial<RoomSettings>) => act.set(x);
  return (
    <section class="card rules"><Head text="Rules of this table" />{fixed ? <p class="plain">The host chooses.</p> : null}
      <Choice label="Money at the start" value={q.cash} options={MONEY} fixed={fixed} set={(cash) => set({ cash })} />
      <Choice label="Length" note={q.minutes ? 'Two deeds each at the start, then the richest wins' : 'Until one player is left'} value={q.minutes} options={TIME} fixed={fixed} set={(minutes) => set({ minutes })} />
      <Choice label="Time to decide" value={q.clock} options={CLOCK.some((o) => o.v === q.clock) ? CLOCK : [...CLOCK, { v: q.clock, t: `${q.clock} s` }]} fixed={fixed} set={(clock) => set({ clock })} />
      <Toggle label="Bots take free places" value={q.fill} fixed={fixed} set={(fill) => set({ fill })} />
      <Choice label="Bots play" value={q.bots} options={SKILL} fixed={fixed} set={(bots) => set({ bots })} />
    </section>
  );
}
export function LobbyScreen() {
  const s = room.value!, ref = useRef<HTMLDivElement>(null), host = isHost.value, [at, pick] = useState(0); useFocus(ref, host);
  const mineHere = s.seats.filter((q) => mine.value.includes(q.id)), sel = mineHere.find((q) => q.id === at) ?? mineHere.find((q) => q.id === me.value) ?? mineHere[0];
  const late = s.seats.filter((q) => q.online && !q.bot && !q.ready && q.id !== s.host && !mine.value.includes(q.id)), alone = s.seats.length < 2 && !s.settings.fill, seats = Array.from({ length: MAX_PLAYERS }, (_, i) => s.seats.find((q) => q.id === i + 1));
  return (
    <div class="lobby" ref={ref}><div class="lobbyin scroll">
      <div class="col">
        <header class="ltop">{offline.value ? <Head text="On this device" /> : <div class="code"><small>Code of the table</small><b>{s.code}</b></div>}{offline.value ? null : <Btn skin="navy" icon={phoneLike() ? 'share' : 'copy'} label={phoneLike() ? 'Invite' : 'Copy link'} onClick={() => void shareRoom()} />}</header>
        <ol class="card seats">{seats.map((q, i) => <Seat key={i} q={q} n={i + 1} on={mineHere.length > 1 && !!q && q.id === sel?.id} pick={() => q && pick(q.id)} />)}</ol>
        {sel ? <section class="card tokcard"><h4>{mineHere.length > 1 ? `Token of ${sel.name || 'this player'}` : 'Your token'}: {TOKENS[sel.token]?.name}</h4><Tokens value={sel.token} taken={s.seats.filter((q) => q.id !== sel.id && !q.bot).map((q) => q.token)} set={(token) => change(sel, { token })} /></section> : null}
      </div>
      <div class="col right"><Rules /></div>
    </div>
      <footer class="lbar">
        <div class="tools"><Btn icon="door" label="Leave" onClick={() => act.leave()} /><Btn icon="help" label="How to play" bare cls={settings.value.seenHelp ? '' : 'new'} onClick={() => openPanel('help')} /><Btn icon="gear" label="Settings" bare onClick={() => openPanel('settings')} /><FullBtn bare /></div>
        <p class="plain">{host ? (late.length ? `Waiting for ${late.map((q) => q.name).join(', ')}` : alone ? 'Invite someone or add a bot.' : '') : s.seats.find((q) => q.id === me.value)?.ready ? 'Waiting for the host to start.' : 'Tell the others when you are ready.'}</p><LoadBar />
        {host ? <Btn skin="gold" main icon="dice" label="Start" cls="big" off={late.length > 0 || alone} onClick={() => act.start()} /> : (() => { const r = !!s.seats.find((q) => q.id === me.value)?.ready; return <Btn skin={r ? 'green' : 'gold'} main icon="check" label={r ? 'Ready' : 'I am ready'} cls="big" onClick={() => act.ready(!r)} />; })()}
      </footer>
    </div>
  );
}
