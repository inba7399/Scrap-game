/** Before a match: who is here, who drives what, and the rules of the match. */
import { useRef } from 'preact/hooks';
import { MAX_PLAYERS } from '../../../shared/const.ts';
import { CHARACTERS } from '../../../shared/characters.ts';
import { LEVELS } from '../../../shared/levels.ts';
import { TARGET, type Length, type Seat } from '../../../shared/protocol.ts';
import { colorOf } from '../game.ts';
import { device, isHost, mine, offline, pictures, room, setSettings, settings, sources } from '../store.ts';
import { Btn, Choice, Face, FullBtn, SeatFace, Toggle, cx, game, openPanel, phoneLike, shareRoom, useFocus } from './bits.tsx';
import { Act, GadgetIcon, Icon, padCount } from './icons.tsx';
import { Stencil } from './stencil.tsx';
import { LoadGauge } from './title.tsx';

function SeatRow({ q, n }: { q: Seat | undefined; n: number }) {
  if (!q) return <li class="seat open"><span class="nr">{n}</span><span class="nm">Free seat</span></li>;
  const own = mine.value.includes(q.id), couch = own && q.id !== mine.value[0], src = sources.value[q.id];
  return (
    <li class={cx('seat', own && 'own', !q.online && 'off')} style={{ '--c': colorOf(q.id) }}>
      <span class="nr">{q.id}</span><SeatFace q={q} />
      <span class="nm"><b>{q.name}</b>
        <small>{!q.online ? <><Icon n="plug" /><i>Offline</i></> : q.bot ? <><Icon n="bot" /><i>Bot</i></> : couch ? <><Act a="jump" src={src} /><i>ready</i></> : q.id === room.value?.host ? <><Icon n="helmet" /><i>Host</i></> : <i>{own ? 'You' : CHARACTERS[q.ch]?.animal}</i>}{q.wins ? <em class="wins"><Icon n="flag" />{q.wins}</em> : null}</small>
      </span>
      {couch ? <Btn icon="cross" bare label={`Remove ${q.name}`} cls="tiny" onClick={() => game.send({ t: 'unseat', id: q.id })} /> : null}
      <span class={cx('lamp', (q.ready || q.id === room.value?.host) && q.online && 'on')} title={q.ready ? 'Ready' : 'Not ready'} />
    </li>
  );
}

function RacerPlate() {
  const s = room.value!, id = mine.value[0], q = s.seats.find((x) => x.id === id); if (!q) return null;
  const c = CHARACTERS[q.ch]!, passive = c.gadget === 'plate';
  const pick = (ch: number) => { game.send({ t: 'who', id: q.id, ch }); setSettings({ ch }); };
  return (
    <section class="plate steel racer" data-ui>
      <div class="top"><Face ch={q.ch} id={q.id} cls="xl" /><div><h3>{c.name}</h3><p class="gad"><GadgetIcon g={c.gadget} /><span><b>{c.gadgetName}</b>{passive || !s.settings.gadgets ? null : <Act a="gadget" />}</span></p></div></div>
      <p class="note">{s.settings.gadgets ? c.gadgetHelp : 'Gadgets are off in this match.'}</p>
      <div class="cast" role="radiogroup" aria-label="Choose your racer">
        {CHARACTERS.map((k, i) => {
          const by = s.seats.find((x) => x.ch === i), me = i === q.ch;
          return <button key={k.id} type="button" role="radio" aria-checked={me} aria-label={`${k.name}, ${k.gadgetName}`} title={k.name} class={cx('mug', me && 'on')} disabled={!!by && !me} data-nav onClick={() => pick(i)} style={{ '--c': by ? colorOf(by.id) : '#59647a' }}>{pictures.value[`char:${i}`] ? <img src={pictures.value[`char:${i}`]} alt="" draggable={false} /> : <b>{k.animal[0]}</b>}</button>;
        })}
      </div>
    </section>
  );
}

const LEN: { v: Length; t: string }[] = [{ v: 'short', t: `Short, ${TARGET.short} bolts` }, { v: 'normal', t: `Normal, ${TARGET.normal} bolts` }, { v: 'long', t: `Long, ${TARGET.long} bolts` }];
const COURSES = [{ v: 'vote', t: 'We vote' }, ...LEVELS.map((l) => ({ v: l.id, t: l.name }))];
function RulesPlate() {
  const s = room.value!, host = isHost.value, bots = s.seats.filter((q) => q.bot).length, people = s.seats.length - bots;
  return (
    <section class="plate steel rules" data-ui>
      {host ? null : <p class="note">The host sets the rules.</p>}
      <Choice label="Length" value={s.settings.length} options={LEN} fixed={!host} set={(length) => game.send({ t: 'set', s: { length } })} />
      <Choice label="Course" value={s.settings.level} options={COURSES} fixed={!host} set={(level) => game.send({ t: 'set', s: { level } })} />
      <Toggle label="Gadgets" value={s.settings.gadgets} fixed={!host} set={(gadgets) => game.send({ t: 'set', s: { gadgets } })} />
      <Choice label="Bots" value={bots} wrap={false} fixed={!host} options={Array.from({ length: MAX_PLAYERS - people + 1 }, (_, i) => ({ v: i, t: String(i) }))} set={(n) => game.send({ t: 'bot', add: n > bots })} />
    </section>
  );
}

export function LobbyScreen() {
  const s = room.value!, ref = useRef<HTMLDivElement>(null), id = mine.value[0], me = s.seats.find((q) => q.id === id), host = isHost.value;
  useFocus(ref, host);
  const late = s.seats.filter((q) => q.online && !q.bot && !q.ready && q.id !== s.host && !mine.value.includes(q.id));
  const keys = !Object.values(sources.value).includes('arrows') && s.seats.length < MAX_PLAYERS && (device.value === 'keys' || matchMedia('(any-pointer: fine)').matches);
  return (
    <div class="lobby" ref={ref}>
      <div class="col left">
        {offline.value ? (
          <section class="plate steel code" data-ui><h2 class="head"><Stencil text="Practice" /></h2><p class="note">Only on this device. Add bots to have company.</p></section>
        ) : (
          <section class="plate steel code" data-ui><div><span class="lab">Room code</span><Stencil text={s.code} cls="big" /></div><Btn kind="teal" icon={phoneLike() ? 'share' : 'copy'} label={phoneLike() ? 'Invite' : 'Copy link'} onClick={() => void shareRoom()} /></section>
        )}
        <ol class="plate steel seats" data-ui>{Array.from({ length: MAX_PLAYERS }, (_, i) => <SeatRow key={i} n={i + 1} q={s.seats.find((q) => q.id === i + 1)} />)}</ol>
        {s.seats.length < MAX_PLAYERS ? (
          <div class="couch" data-ui><p>{padCount.value > 1 ? 'Another player here? Press the main button of a free controller.' : 'Another player here? Connect a second controller and press its main button.'}</p>{keys ? <Btn icon="keyboard" label="Add arrow keys player" onClick={() => game.addLocal('arrows')} /> : null}</div>
        ) : null}
      </div>
      <div class="col mid">
        <LoadGauge />
        <div class="start">
          {host
            ? <><Btn kind="go" icon="flag" stencil label="Start" first cls="big" off={late.length > 0} onClick={() => game.send({ t: 'start' })} /><p class="under">{late.length ? `Waiting for ${late.map((q) => q.name).join(', ')}` : s.seats.length < 2 ? 'Better with company: invite someone or add a bot.' : 'Everyone is ready.'}</p></>
            : <><Btn kind={me?.ready ? 'teal' : 'go'} icon="check" stencil label={me?.ready ? 'Ready' : 'Get ready'} first cls="big" onClick={() => me && game.send({ t: 'ready', id: me.id, on: !me.ready })} /><p class="under">{me?.ready ? 'Waiting for the host to start.' : 'The host starts when everyone is ready.'}</p></>}
        </div>
      </div>
      <div class="col right">
        <div class="tools">
          <FullBtn bare />
          <Btn icon="help" label="How to play" bare cls={settings.value.seenHelp ? '' : 'new'} onClick={() => openPanel('help')} />
          <Btn icon="gear" label="Settings" bare onClick={() => openPanel('settings')} />
          <Btn kind="bad" icon="back" label="Leave" onClick={() => game.leave()} />
        </div>
        <RacerPlate /><RulesPlate />
      </div>
    </div>
  );
}
