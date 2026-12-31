/** Before a cup: who is here, who drives what, and the rules. The middle stays free for the turntable. */
import { useRef, useState } from 'preact/hooks';
import type { KartSeat, RoomSettings } from '../../../../shared/kart/protocol.ts';
import { TRACKS } from '../../../../shared/kart/tracks/index.ts';
import { CLASSES, KARTS, MAX_KARTS, RACERS } from '../../../../shared/kart/types.ts';
import { act, colorOf, isHost, me, mySeat, offline, room, setSettings, settings } from '../store.ts';
import { Btn, Choice, cx, FullBtn, Head, openPanel, phoneLike, Pic, SeatFace, shareRoom, snd, Toggle, useFocus } from './bits.tsx';
import { Icon } from './icons.tsx';
import { Cut } from './letters.tsx';
import { LoadBar, TiltCall } from './title.tsx';

function SeatRow({ q, add }: { q: KartSeat | undefined; add: boolean }) {
  if (!q) return <li class="seat open"><span class="face vacant" /><span class="nm">{room.value?.settings.fill ? 'Free, or a bot' : 'Free place'}</span>{add ? <Btn icon="plus" label="Add a bot" bare cls="tiny" onClick={() => act.bot(true)} /> : null}</li>;
  const own = q.id === me.value, host = q.id === room.value?.host;
  return (
    <li class={cx('seat', own && 'own', !q.online && 'off')} style={{ '--c': colorOf(q.id) }}>
      <SeatFace q={q} />
      <span class="nm"><b>{q.name}</b><small>{!q.online ? 'Offline' : q.bot ? `Bot, ${KARTS[q.kart]?.name}` : KARTS[q.kart]?.name}</small></span>
      {q.wins ? <span class="wins" title="Cups won"><Icon n="crown" />{q.wins}</span> : null}
      {isHost.value && !own && !offline.value || (isHost.value && q.bot) ? <Btn icon="cross" bare label={`Remove ${q.name}`} cls="tiny" onClick={() => (q.bot ? act.bot(false) : act.kick(q.id))} /> : null}
      <span class={cx('lamp', (q.ready || host || q.bot) && q.online && 'on')} title={host ? 'Host' : q.ready ? 'Ready' : 'Not ready'} />
    </li>
  );
}
const STATS = [['speed', 'Speed'], ['accel', 'Pick-up'], ['grip', 'Grip'], ['weight', 'Weight']] as const;
/** -2..2 as one to five sewn-on buttons. */
export const Stats = ({ kart }: { kart: number }) => <dl class="stats">{STATS.map(([k, t]) => { const n = (KARTS[kart]?.[k] ?? 0) + 3; return <div key={k}><dt>{t}</dt><dd class="beads" aria-label={`${n} of 5`}>{[0, 1, 2, 3, 4].map((i) => <i key={i} class={i < n ? 'on' : ''} />)}</dd></div>; })}</dl>;

function RacerTab() {
  const q = mySeat.value; if (!q) return null; const r = RACERS[q.racer]!;
  return <>
    <div class="cast" role="radiogroup" aria-label="Choose your racer">{RACERS.map((k, i) => <button key={k.id} type="button" role="radio" aria-checked={i === q.racer} aria-label={`${k.name}, ${k.animal}`} class={cx('mug', i === q.racer && 'on')} data-nav onClick={() => { snd('pick'); setSettings({ racer: i }); act.seat(); }}><Pic n={`racer:${i}`} /></button>)}</div>
    <p class="about"><b>{r.name}</b> {r.about}</p>
  </>;
}
function KartTab() {
  const q = mySeat.value; if (!q) return null; const k = KARTS[q.kart]!;
  return <>
    <div class="cast karts" role="radiogroup" aria-label="Choose your kart">{KARTS.map((c, i) => <button key={c.id} type="button" role="radio" aria-checked={i === q.kart} aria-label={c.name} class={cx('mug', i === q.kart && 'on')} data-nav onClick={() => { snd('pick'); setSettings({ kart: i }); act.seat(); }}><Pic n={`kart:${i}`} /></button>)}</div>
    <p class="about"><b>{k.name}</b> {k.about}</p><Stats kart={q.kart} />
  </>;
}
const RACES = [1, 3, 5].map((v) => ({ v, t: v === 1 ? 'One race' : `${v} races` })), SPEED = CLASSES.map((c, v) => ({ v, t: c.name })), SKILL = ['Easy', 'Normal', 'Hard'].map((t, v) => ({ v, t }));
function RulesTab() {
  const s = room.value!.settings, host = isHost.value, set = (q: Partial<RoomSettings>) => act.set(q), tracks = [{ v: 'vote', t: 'We vote' }, ...TRACKS.map((t) => ({ v: t.id, t: t.name }))];
  return <div class="rules">
    {host ? null : <p class="note">The host sets the rules.</p>}
    <Choice label="Cup" value={s.races} options={RACES} fixed={!host} set={(races) => set({ races })} />
    <Choice label="Track" value={s.track} options={tracks} fixed={!host} set={(track) => set({ track })} />
    <Choice label="Speed" value={s.speed} options={SPEED} fixed={!host} set={(speed) => set({ speed })} />
    <Toggle label="Items" value={s.items} fixed={!host} set={(items) => set({ items })} />
    <Toggle label="Bots fill up" value={s.fill} fixed={!host} set={(fill) => set({ fill })} />
    <Choice label="Bots are" value={s.bots} options={SKILL} fixed={!host} set={(bots) => set({ bots })} />
  </div>;
}
type Tab = 'racer' | 'kart' | 'rules';
export function LobbyScreen() {
  const s = room.value!, ref = useRef<HTMLDivElement>(null), host = isHost.value, q = mySeat.value, [tab, set] = useState<Tab>('racer'); useFocus(ref, host);
  const late = s.seats.filter((x) => x.online && !x.bot && !x.ready && x.id !== s.host), list = Array.from({ length: MAX_KARTS }, (_, i) => s.seats[i]);
  return (
    <div class="lobby" ref={ref}>
      <div class="col">
        {offline.value ? <section class="k-card code" data-ui><Head text="On this device" /></section>
          : <section class="k-card code" data-ui><div><span class="lab">Room code</span><Cut text={s.code} cls="big" /></div><Btn skin="teal" icon={phoneLike() ? 'share' : 'copy'} label={phoneLike() ? 'Invite' : 'Copy link'} onClick={() => void shareRoom()} /></section>}
        <ol class="k-leather seats" data-ui>{list.map((x, i) => <SeatRow key={x?.id ?? `free${i}`} q={x} add={host && i === s.seats.length} />)}</ol>
      </div>
      <div class="mid">
        <LoadBar /><TiltCall />
        <div class="start">{host
          ? <><Btn skin="amber" icon="flag" cut label="Start" first cls="big" off={late.length > 0} onClick={() => act.start()} /><p class="under chip">{late.length ? `Waiting for ${late.map((x) => x.name).join(', ')}` : s.seats.length < 2 && !s.settings.fill ? 'Invite someone or add a bot.' : 'Everyone is ready.'}</p></>
          : <><Btn skin={q?.ready ? 'green' : 'amber'} icon="check" cut label={q?.ready ? 'Ready' : 'Get ready'} first cls="big" onClick={() => act.ready(!q?.ready)} /><p class="under chip">{q?.ready ? 'Waiting for the host to start.' : 'The host starts when everyone is ready.'}</p></>}</div>
      </div>
      <div class="col right">
        <div class="tools"><FullBtn bare /><Btn icon="help" label="How to play" bare cls={settings.value.seenHelp ? '' : 'new'} onClick={() => openPanel('help')} /><Btn icon="gear" label="Settings" bare onClick={() => openPanel('settings')} /><Btn skin="red" icon="back" label="Leave" onClick={() => act.leave()} /></div>
        <div class="folder"><nav role="tablist">{([['racer', 'Racer'], ['kart', 'Kart'], ['rules', 'Rules']] as const).map(([v, t]) => <button key={v} type="button" role="tab" aria-selected={tab === v} class={cx('tab', tab === v && 'on')} data-nav onClick={() => { snd('click'); set(v); }}>{t}</button>)}</nav>
          <section class="k-card page" data-ui>{tab === 'racer' ? <RacerTab /> : tab === 'kart' ? <KartTab /> : <RulesTab />}</section></div>
      </div>
    </div>
  );
}
