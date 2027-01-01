/** Before a cup: who is here, which track, which rules. The right half stays free for the own car. */
import { useRef } from 'preact/hooks';
import type { KartSeat, RoomSettings } from '../../../../shared/kart/protocol.ts';
import { trackDef } from '../../../../shared/kart/tracks/index.ts';
import { CARS, CLASSES, MAX_KARTS } from '../../../../shared/kart/types.ts';
import { act, colorOf, isHost, me, mySeat, offline, room, settings } from '../store.ts';
import { Btn, Car, Choice, closePanel, cx, FullBtn, Head, openPanel, phoneLike, shareRoom, Toggle, useFocus } from './bits.tsx';
import { Arrows, Icon } from './icons.tsx';
import { Cut } from './letters.tsx';
import { TiltCall } from './title.tsx';
import { TrackPic } from './tracks.tsx';

function Seat({ q, add }: { q: KartSeat | undefined; add: boolean }) {
  if (!q) return <li class="seat open"><span class="car" /><span class="nm"><b>{room.value?.settings.fill ? 'Free, or a bot' : 'Free'}</b></span>{add ? <Btn icon="plus" label="Add a bot" bare cls="tiny" onClick={() => act.bot(true)} /> : null}</li>;
  const own = q.id === me.value, host = q.id === room.value?.host, ready = (q.ready || host || q.bot) && q.online;
  return (
    <li class={cx('seat', own && 'own', !q.online && 'off')} style={{ '--c': colorOf(q.id) }}>
      <Car car={q.car} paint={q.paint} gone={!q.online} />
      <span class="nm"><b>{q.name}</b><small class={ready ? 'yes' : ''}>{!q.online ? 'Offline' : q.bot ? 'Bot' : host ? 'Host' : q.ready ? 'Ready' : 'Not ready'}{q.wins ? <span class="wins" title="Cups won"><Icon n="cup" />{q.wins}</span> : null}</small></span>
      {own ? <Btn icon="pen" bare label="Change my name or car" cls="tiny" onClick={() => openPanel('garage')} /> : null}
      {isHost.value && !own && (q.bot || !offline.value) ? <Btn icon="cross" bare label={`Remove ${q.name}`} cls="tiny" onClick={() => act.kick(q.id)} /> : null}
    </li>
  );
}
const SKILL = ['Easy', 'Normal', 'Hard'], cup = (s: RoomSettings) => (s.races === 1 ? 'One race' : `Cup of ${s.races} races`);
export function LobbyScreen() {
  const s = room.value!, o = s.settings, ref = useRef<HTMLDivElement>(null), host = isHost.value, q = mySeat.value; useFocus(ref, host);
  const late = s.seats.filter((x) => x.online && !x.bot && !x.ready && x.id !== s.host), list = Array.from({ length: MAX_KARTS }, (_, i) => s.seats[i]), vote = o.track === 'vote';
  return (
    <div class="lobby" ref={ref}>
      <header class="bar" data-ui>
        <Btn skin="red" icon="back" label="Leave" onClick={() => act.leave()} />
        {offline.value ? <Head text="Practice" /> : <><span class="roomcode"><small>Room</small><Cut text={s.code} /></span><Btn skin="green" icon={phoneLike() ? 'share' : 'copy'} label={phoneLike() ? 'Invite' : 'Copy link'} onClick={() => void shareRoom()} /></>}
        <span class="grow" /><Btn icon="help" label="How to play" bare cls={settings.value.seenHelp ? '' : 'new'} onClick={() => openPanel('help')} /><Btn icon="gear" label="Settings" bare onClick={() => openPanel('settings')} /><FullBtn bare />
      </header>
      <div class="lleft">
        <ol class="seats" data-ui>{list.map((x, i) => <Seat key={x?.id ?? `free${i}`} q={x} add={host && i === s.seats.length} />)}</ol>
        <div class="setup">
          <button type="button" class="pan plan" disabled={!host} data-ui data-nav onClick={() => openPanel('tracks')}>{vote ? <span class="tpic votes"><Icon n="track" /></span> : <TrackPic id={o.track} />}<span class="ptx"><small>Track</small><b>{vote ? 'Everybody votes' : trackDef(o.track).name}</b><small>Speed: {CLASSES[o.speed]!.name}</small></span>{host ? <Arrows n={2} /> : null}</button>
          <button type="button" class="pan plan" disabled={!host} data-ui data-nav onClick={() => openPanel('rules')}><span class="ptx"><small>Rules</small><b>{cup(o)}</b><small>{o.items ? 'With power-ups' : 'No power-ups'}. Bots: {SKILL[o.bots]}</small></span>{host ? <Arrows n={2} /> : null}</button>
        </div>
      </div>
      <div class="lright">
        <TiltCall />
        <div class="start"><p class="under chip">{host ? (late.length ? `Waiting for ${late.map((x) => x.name).join(', ')}` : s.seats.length < 2 && !o.fill ? 'Invite someone or add a bot.' : 'Everybody is ready.') : q?.ready ? 'Waiting for the host to start.' : 'The host starts when all are ready.'}</p>
          <div class="acts"><Btn skin="blue" icon="car" label="Garage" sub={CARS[q?.car ?? 0]?.name} onClick={() => openPanel('garage')} />
            {host ? <Btn skin="go" icon="flag" cut label="Start" first cls="big" off={late.length > 0} onClick={() => act.start()} /> : <Btn skin={q?.ready ? 'green' : 'go'} icon="check" cut={!q?.ready} label={q?.ready ? 'Ready' : 'Get ready'} first cls="big" onClick={() => act.ready(!q?.ready)} />}</div></div>
      </div>
    </div>
  );
}

const RACES = [1, 3, 5].map((v) => ({ v, t: v === 1 ? 'One race' : `${v} races` })), BOTS = SKILL.map((t, v) => ({ v, t }));
export function Rules() {
  const ref = useRef<HTMLDivElement>(null), s = room.value?.settings; useFocus(ref); if (!s) return null; const set = (q: Partial<RoomSettings>) => act.set(q);
  return (
    <div class="pan railed panel rules" ref={ref} data-scope data-ui role="dialog" aria-label="Rules">
      <header class="phead"><Head text="Rules" /><Btn skin="go" icon="check" label="Done" back onClick={closePanel} /></header>
      <Choice label="Length" value={s.races} options={RACES} first set={(races) => set({ races })} />
      <Toggle label="Power-ups" value={s.items} set={(items) => set({ items })} />
      <Toggle label="Bots take free places" value={s.fill} set={(fill) => set({ fill })} />
      <Choice label="Bots drive" value={s.bots} options={BOTS} set={(bots) => set({ bots })} />
    </div>
  );
}
