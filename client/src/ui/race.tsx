/** Building and racing: the thin frame around the course. */
import { useEffect, useRef, useState } from 'preact/hooks';
import { isBomb, PARTS } from '../../../shared/catalog.ts';
import { CHARACTERS } from '../../../shared/characters.ts';
import { PHASE_TIME } from '../../../shared/const.ts';
import { ST } from '../../../shared/sim.ts';
import { sfx } from '../audio.ts';
import { colorOf } from '../game.ts';
import { countdown, device, feed, ghosts, left, mine, panel, pictures, progress, room, settings, sources } from '../store.ts';
import { Btn, Clock, FullBtn, SeatFace, Title, Who, cx, game } from './bits.tsx';
import { EMOTES } from './emotes.ts';
import { Act, Icon } from './icons.tsx';
import { Stencil } from './stencil.tsx';
import { TouchPad } from './touch.tsx';

const MenuBtn = () => <Btn icon="menu" bare label="Menu" cls="menubtn" onClick={() => { panel.value = 'pause'; }} />;

/* ---------- building ---------- */
export function BuildScreen() {
  const s = room.value!, own = mine.value.filter((id) => s.hands[id]), busy = own.filter((id) => s.hands[id]!.left > 0), touch = device.value === 'touch';
  const wait = s.seats.filter((q) => s.hands[q.id]?.left && !mine.value.includes(q.id) && q.online), hand = busy[0] ? s.hands[busy[0]] : undefined, ok = busy[0] ? ghosts.value[busy[0]]?.ok ?? false : false;
  return (
    <div class="build">
      <div class="corner tl"><MenuBtn /><FullBtn bare race /></div>
      <div class="tophold">
        {busy.map((id) => {
          const h = s.hands[id]!, p = PARTS[h.type], src = sources.value[id] ?? 'any', finger = touch && src === 'any', pic = pictures.value[`part:${h.type}`], fits = ghosts.value[id]?.ok ?? false;
          return (
            <section key={id} class="plate dark inhand" data-ui style={{ '--c': colorOf(id) }}>
              <span class="pic">{pic ? <img src={pic} alt="" draggable={false} /> : null}</span>
              <div class="what"><b>{busy.length > 1 ? <><Who id={id} />{': '}</> : null}{p.name}{p.count ? ` (${p.count - h.left + 1} of ${p.count})` : ''}</b>{fits ? null : <em class="nofit"><Icon n="cross" />{isBomb(h.type) ? 'No part here' : 'Does not fit here'}</em>}
                <p class="how">{finger ? (isBomb(h.type) ? 'Drag it onto the part you want to blow up.' : 'Drag it over the course. It hangs just above your finger.') : <><span><Act a="move" src={src} />move</span>{p.orients.length > 1 ? <span><Act a="turn" src={src} />turn</span> : null}<span><Act a="jump" src={src} />{isBomb(h.type) ? 'blow it up' : 'place'}</span></>}</p>
              </div>
            </section>
          );
        })}
        {!busy.length ? <section class="plate dark inhand done" data-ui><Icon n="check" cls="ok" /><div class="what"><b>{own.length ? 'Your part is in place.' : 'You join in the next round.'}</b><p class="how">{wait.length ? <>Waiting for {wait.map((q) => <SeatFace key={q.id} q={q} />)}</> : 'Here we go.'}</p></div></section> : null}
        <Clock tick={busy.length > 0} cls="plate dark" />
      </div>
      {hand && touch ? (
        <div class="thumb" data-ui>
          {PARTS[hand.type].orients.length > 1 ? <button type="button" class="big round" data-ui onClick={() => game.touchTurn()}><Icon n="turn" /><b>Turn</b></button> : null}
          <button type="button" class={cx('big round go', !ok && 'no')} aria-disabled={!ok} data-ui onClick={() => game.touchPlace()}><Icon n="place" /><b>{isBomb(hand.type) ? 'Boom' : 'Place'}</b></button>
        </div>
      ) : null}
    </div>
  );
}

/* ---------- racing ---------- */
function Strip() {
  const s = room.value!, all = progress.value, list = s.seats.filter((q) => !q.waiting);
  return (
    <div class="strip" aria-hidden="true">
      <i class="rail" /><Icon n="flag" cls="end" />
      {list.map((q, i) => { const r = all[q.id]; return <span key={q.id} class={cx('run', r?.st === ST.DEAD && 'out', r?.st === ST.DONE && 'home', mine.value.includes(q.id) && 'own')} style={{ left: `${((r?.p ?? 0) * 100).toFixed(1)}%`, '--k': String(i % 3) }}><SeatFace q={q} />{r?.st === ST.DEAD ? <Icon n="cross" /> : r?.st === ST.DONE ? <Icon n="check" /> : null}</span>; })}
    </div>
  );
}
/** Newest first. A line fades after a few seconds. */
function Feed() {
  const [now, tick] = useState(0), born = useRef(new Map<number, number>()), t = performance.now();
  for (const f of feed.value) if (!born.current.has(f.id)) born.current.set(f.id, t);
  useEffect(() => { if (!feed.value.length) return; const h = setTimeout(() => tick(now + 1), 5200); return () => clearTimeout(h); }, [feed.value, now]);
  return <ul class="feed" aria-live="polite">{feed.value.filter((f) => t - born.current.get(f.id)! < 5000).slice(0, 4).map((f) => <li key={f.id} style={{ '--c': f.color }}>{f.text}</li>)}</ul>;
}
function Emotes() {
  const [open, set] = useState(false);
  useEffect(() => { if (!open) return; const t = setTimeout(() => set(false), 4000); return () => clearTimeout(t); }, [open]);
  return (
    <div class={cx('emotes', open && 'open')} data-ui>
      {open ? EMOTES.map((e, i) => <button key={e.name} type="button" class="emo" aria-label={e.name} title={e.name} onClick={() => { game.emote(i); set(false); }} dangerouslySetInnerHTML={{ __html: e.svg }} />) : null}
      <Btn icon="chat" bare label="Emotes" on={open} onClick={() => set(!open)} />
    </div>
  );
}
/** Holding it for a second counts, a slip of the thumb does not. */
function GiveUp() {
  const [k, set] = useState(0), id = useRef(0);
  const stop = () => { cancelAnimationFrame(id.current); set(0); };
  const go = (e: PointerEvent) => { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); const t0 = performance.now(); const f = () => { const v = (performance.now() - t0) / 900; if (v >= 1) { stop(); sfx('no'); const own = mine.value.find((m) => progress.value[m]?.st === ST.RUN) ?? mine.value[0]; game.giveUp(own); return; } set(v); id.current = requestAnimationFrame(f); }; f(); };
  useEffect(() => () => cancelAnimationFrame(id.current), []);
  return <button type="button" class="giveup" data-ui onPointerDown={go} onPointerUp={stop} onPointerCancel={stop} aria-label="Hold to give up"><i style={{ transform: `scaleX(${k})` }} /><Icon n="white" /><span>{k ? 'Keep holding' : 'Give up'}</span></button>;
}
/** Our own racer is out or home. A checkpoint may bring it back at once, so wait a moment before saying so. */
function Watching() {
  const s = room.value!, own = mine.value.filter((id) => s.seats.some((q) => q.id === id && !q.waiting)), st = own.map((id) => progress.value[id]?.st ?? ST.RUN), over = own.length > 0 && st.every((v) => v !== ST.RUN), [show, set] = useState(false);
  useEffect(() => { if (!over) { set(false); return; } const t = setTimeout(() => set(true), 1100); return () => clearTimeout(t); }, [over]);
  if (own.length && !(show && over)) return null;
  const home = st.includes(ST.DONE);
  return <p class={cx('watching', home && 'home')}><Icon n={!own.length ? 'eye' : home ? 'flag' : 'eye'} />{!own.length ? 'You join in the next round. Enjoy the show.' : home ? 'You made it! Watching the others.' : 'You are out. Watching the others.'}</p>;
}
export function Countdown() {
  const c = countdown.value; if (c === null) return null;
  const on = c === 'GO!' ? 0 : 4 - c;
  return (
    <div class={cx('count', c === 'GO!' && 'go')} role="status">
      <span class="signal" aria-hidden="true">{[1, 2, 3].map((k) => <i key={k} class={cx(c === 'GO!' ? 'green' : k <= on && 'on')} />)}</span>
      <span class="digit" key={String(c)}><Stencil text={String(c)} ink crook={2} /></span>
    </div>
  );
}
/** In the first rounds, while everybody waits for the start. */
function Reminder() {
  const s = room.value!;
  return <div class="remind">{mine.value.map((id) => {
    const src = sources.value[id] ?? 'any', q = s.seats.find((k) => k.id === id); if (!q) return null; const gadget = s.settings.gadgets && CHARACTERS[q.ch]!.gadget !== 'plate';
    return <p key={id} class="plate dark" style={{ '--c': colorOf(id) }}>{device.value === 'touch' && src === 'any' ? <span>Push the stick to the edge of its ring to sprint</span> : <><span><Act a="sprint" src={src} />{settings.value.autoSprint ? 'hold to go slowly' : 'hold to sprint'}</span><span><Act a="jump" src={src} />jump</span>{gadget ? <span><Act a="gadget" src={src} />{CHARACTERS[q.ch]!.gadgetName}</span> : null}</>}</p>;
  })}</div>;
}
export function RaceScreen() {
  const s = room.value!, run = s.phase === 'run', racing = mine.value.some((id) => (progress.value[id]?.st ?? ST.RUN) === ST.RUN && s.seats.some((q) => q.id === id && !q.waiting)), hot = run && left.value <= 10;
  return (
    <div class="race">
      <div class="hud">
        <div class="side"><MenuBtn /><FullBtn bare race />{run && racing ? <GiveUp /> : null}</div>
        <div class={cx('gaugebar plate dark', hot && 'hot')}><span class="time" role="timer"><Stencil text={String(run ? left.value : PHASE_TIME.run)} /></span><Strip /></div>
        <div class="side end"><Emotes /></div>
      </div>
      <Feed />
      {!run ? <div class="ready"><Title text={`Round ${s.round}`} />{s.round < 3 && racing ? <Reminder /> : null}</div> : null}
      <Countdown /><Watching />
      {device.value === 'touch' && panel.value === 'none' && racing ? <TouchPad /> : null}
    </div>
  );
}
