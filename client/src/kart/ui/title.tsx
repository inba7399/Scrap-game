/** First screen: name, play online, join with a code, play on this device. The racer stands on the turntable to the right. */
import { useEffect, useRef, useState } from 'preact/hooks';
import { KARTS, RACERS } from '../../../../shared/kart/types.ts';
import { askTilt, tiltNote, tiltState } from '../input/tilt.ts';
import { act, device, line, loading, setSettings, settings } from '../store.ts';
import { Btn, Choice, cx, FullBtn, Head, openPanel, randomName, snd, useFocus } from './bits.tsx';
import { Logo } from './icons.tsx';
import { Cut } from './letters.tsx';

/** The server leaves out I and O. */
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ', clean = (s: string) => [...s.toUpperCase()].filter((c) => LETTERS.includes(c)).slice(0, 4).join('');
const hashCode = () => { let c = ''; try { c = decodeURIComponent(location.hash.slice(1)).toUpperCase(); } catch { /* broken link */ } return /^[A-Z]{4}$/.test(c) ? c : ''; };
const named = () => { if (!settings.value.name.trim()) setSettings({ name: randomName() }); };

function NameField({ first, onEnter }: { first?: boolean; onEnter: () => void }) {
  return (
    <div class="name" data-ui>
      <label for="nm">Your name</label>
      <input id="nm" type="text" maxLength={14} autocomplete="nickname" autocapitalize="words" spellcheck={false} enterkeyhint="done" placeholder="Type a name" value={settings.value.name} data-nav data-first={first ? '' : undefined}
        onInput={(e) => setSettings({ name: e.currentTarget.value })} onBlur={() => { scrollTo(0, 0); act.seat?.(); }}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); onEnter(); } if (e.key === 'Escape' || e.key === 'ArrowDown') { e.preventDefault(); e.currentTarget.blur(); } }} />
      <Btn icon="dice" label="Pick a name for me" bare onClick={() => { setSettings({ name: randomName() }); act.seat?.(); }} />
    </div>
  );
}
/** Only where it is needed: an iPhone wants a tap before it lets the page feel how it is held. */
export function TiltCall({ cls }: { cls?: string }) {
  if (device.value !== 'touch') return null;
  if (tiltState.value === 'ask' && settings.value.steering === 'tilt') return <div class={cx('tiltcall', cls)}><Btn skin="green" icon="phone" label="Turn on tilt steering" sub="Steer by turning your phone" onClick={() => void askTilt()} /></div>;
  return tiltNote.value ? <p class={cx('tiltcall note chip', cls)}>{tiltNote.value}</p> : null;
}
function JoinPlate({ back }: { back: () => void }) {
  const [code, set] = useState(''), ref = useRef<HTMLDivElement>(null);
  useFocus(ref);
  const put = (c: string) => { const n = clean(c); if (n.length > code.length) snd('letter'); set(n); };
  const go = () => { if (code.length === 4) { named(); act.join(code); } else snd('no'); };
  return (
    <div class="k-card join" ref={ref} data-scope data-ui>
      <Head text="Join a room" /><p class="note">Type the four letters your friend sees in the lobby.</p>
      <div class={cx('slots', code.length === 4 && 'full')}>
        {[0, 1, 2, 3].map((i) => <span key={i} class={cx('slot', i === code.length && 'at')}>{code[i] ? <Cut text={code[i]!} /> : null}</span>)}
        {/* Our own letters are below, so phones need not cover the screen with their keyboard. */}
        <input class="over" type="text" inputmode="none" autocomplete="off" autocapitalize="characters" spellcheck={false} aria-label="Room code" value={code} data-nav data-first onInput={(e) => { put(e.currentTarget.value); e.currentTarget.value = clean(e.currentTarget.value); }}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } else if (e.key === 'Escape') { e.preventDefault(); back(); } else if (e.key === 'ArrowDown') { e.preventDefault(); ref.current?.querySelector<HTMLElement>('.letters button')?.focus(); } }} />
      </div>
      <div class="letters">{[...LETTERS].map((c) => <button key={c} type="button" data-nav disabled={code.length === 4} onClick={() => put(code + c)}><Cut text={c} /></button>)}</div>
      <div class="acts"><Btn icon="back" label="Back" back onClick={back} /><Btn icon="minus" label="Erase" off={!code} onClick={() => set(code.slice(0, -1))} /><Btn skin="amber" icon="flag" label="Join" off={code.length < 4} onClick={go} /></div>
    </div>
  );
}
function InvitePlate({ code, back }: { code: string; back: () => void }) {
  const ref = useRef<HTMLDivElement>(null); useFocus(ref);
  const go = () => { named(); act.join(code); };
  return (
    <div class="k-card join" ref={ref} data-scope data-ui>
      <p class="note">You are invited to room</p><div class="slots full">{[...code].map((c, i) => <span key={i} class="slot"><Cut text={c} /></span>)}</div>
      <NameField first onEnter={go} />
      <div class="acts"><Btn icon="back" label="Not now" back onClick={back} /><FullBtn bare /><Btn skin="amber" icon="flag" label="Join the room" onClick={go} /></div>
    </div>
  );
}
export function LoadBar() { const { f, ready } = loading.value; return ready ? null : <div class="loadbar" role="progressbar" aria-valuenow={Math.round(f * 100)} aria-label="Loading"><span>Unpacking the toys</span><i><b style={{ transform: `scaleX(${f})` }} /></i></div>; }

const RACER_OPT = RACERS.map((r, i) => ({ v: i, t: r.name })), KART_OPT = KARTS.map((k, i) => ({ v: i, t: k.name }));
export function TitleScreen() {
  const [mode, set] = useState<'main' | 'join' | 'invite'>('main'), [code, setCode] = useState(''), ref = useRef<HTMLDivElement>(null), q = settings.value;
  useEffect(() => {
    const look = () => { const c = hashCode(); if (!c) return; if (settings.value.name.trim()) act.join(c); else { setCode(c); set('invite'); } };
    // The game may already be on its way in with the code from the address.
    if (line.value === 'none') look(); addEventListener('hashchange', look); return () => removeEventListener('hashchange', look);
  }, []);
  useFocus(ref, mode);
  if (line.value === 'connecting' || line.value === 'lost') return <div class="center"><div class="k-card wait" data-scope data-ui><Head text="Knocking at the door" /><span class="dots3" aria-hidden="true"><i /><i /><i /></span><Btn icon="back" label="Cancel" back first onClick={() => act.leave()} /></div></div>;
  if (mode === 'join') return <div class="center"><JoinPlate back={() => set('main')} /></div>;
  if (mode === 'invite') return <div class="center"><InvitePlate code={code} back={() => { history.replaceState(null, '', location.pathname + location.search); set('main'); }} /></div>;
  return (
    <div class="title" ref={ref}>
      <div class="left">
        <Logo />
        <div class="menu">
          <NameField onEnter={() => ref.current?.querySelector<HTMLElement>('[data-first]')?.focus()} />
          <Btn skin="amber" icon="flag" cut label="Play online" sub="Open a room for up to 6" first cls="big" onClick={() => { named(); act.create(); }} />
          <div class="two"><Btn skin="teal" icon="door" label="Join" sub="With a 4 letter code" onClick={() => set('join')} /><Btn icon="bot" label="On this device" sub="You against bots" onClick={() => { named(); act.solo(); }} /></div>
          <div class="small"><Btn icon="help" label="How to play" cls={q.seenHelp ? '' : 'new'} onClick={() => openPanel('help')} /><Btn icon="gear" label="Settings" onClick={() => openPanel('settings')} /><Btn icon="games" label="All games" onClick={() => act.hub()} /><FullBtn /></div>
        </div>
      </div>
      <div class="garage">
        <LoadBar /><TiltCall />
        <div class="k-card pickers" data-ui>
          <Choice label="Racer" value={q.racer} options={RACER_OPT} set={(racer) => { setSettings({ racer }); act.seat?.(); }} />
          <Choice label="Kart" value={q.kart} options={KART_OPT} set={(kart) => { setSettings({ kart }); act.seat?.(); }} />
        </div>
      </div>
    </div>
  );
}
