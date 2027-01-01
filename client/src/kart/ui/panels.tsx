/** What lies on top of a screen: pause, settings, the short manual, and the choices of the lobby. */
import { useEffect, useRef, useState } from 'preact/hooks';
import { ITEMS } from '../../../../shared/kart/types.ts';
import { handheld, pace } from '../../device.ts';
import type { Rate } from '../../pace.ts';
import { brandOf, pads, setListen, type Action } from '../input/input.ts';
import { askTilt, centreTilt, LOCK, startTilt, steering, tilt, tiltNote, tiltState } from '../input/tilt.ts';
import { act, device, line, offline, panel, room, setSettings, settings, toast, type Quality, type Steering } from '../store.ts';
import { Btn, canFull, Choice, closePanel, cx, FullBtn, goFull, Head, openPanel, phoneLike, Pic, shareRoom, Slider, snd, Toggle, useFocus, useFull } from './bits.tsx';
import { Garage } from './garage.tsx';
import { Act, buttonOf, Icon, PadGlyph, padCount, padNow, type IconName } from './icons.tsx';
import { Cut } from './letters.tsx';
import { Rules } from './lobby.tsx';
import { Controls, TracksPanel } from './tracks.tsx';

const centre = () => { centreTilt(); toast('This is straight ahead now.'); };

function Pause() {
  const ref = useRef<HTMLDivElement>(null), s = room.value; useFocus(ref);
  return (
    <div class="pan railed panel pause" ref={ref} data-scope data-ui role="dialog" aria-label="Menu">
      <header class="phead"><Head text={offline.value ? 'Pause' : 'Menu'} />{s && !offline.value ? <span class="roomcode"><small>Room</small><Cut text={s.code} /></span> : null}</header>
      {s?.phase === 'race' && !offline.value ? <p class="note">The race goes on while this is open.</p> : null}
      <div class="list">
        <Btn skin="go" icon="flag" label={s?.phase === 'race' ? 'Keep driving' : 'Back to the game'} first back onClick={closePanel} />
        {device.value === 'touch' && steering.value === 'tilt' ? <Btn skin="green" icon="phone" label="Centre tilt now" onClick={centre} /> : null}
        <Btn icon="gear" label="Settings" onClick={() => openPanel('settings')} /><Btn icon="help" label="How to play" onClick={() => openPanel('help')} />
        {s && !offline.value ? <Btn skin="green" icon={phoneLike() ? 'share' : 'copy'} label="Invite friends" onClick={() => void shareRoom()} /> : null}
        <FullBtn /><Btn skin="red" icon="back" label={s?.phase === 'race' ? 'Leave the race' : 'Leave'} onClick={() => { closePanel(); act.leave(); }} />
      </div>
    </div>
  );
}

const ACTIONS: { a: Action; t: string }[] = [{ a: 'gas', t: 'Gas' }, { a: 'brake', t: 'Brake, reverse' }, { a: 'drift', t: 'Hop and drift' }, { a: 'item', t: 'Use power-up' }, { a: 'look', t: 'Look and aim back' }, { a: 'menu', t: 'Menu' }];
function PadTab() {
  void padCount.value; const all = pads(), pad = all.find((p) => p.index === padNow.value) ?? all[0], [wait, set] = useState<Action | null>(null);
  useEffect(() => () => setListen(null), []);
  useEffect(() => { if (!wait) return; const t = setTimeout(() => { setListen(null); set(null); }, 6000); return () => clearTimeout(t); }, [wait]);
  if (!pad) return <div class="empty"><Icon n="pad" /><p>Connect a controller by Bluetooth or cable, then press any button on it. PlayStation, Xbox and Switch controllers work, and most others too.</p></div>;
  const learn = (a: Action) => {
    set(a);
    // The press that opened this must not count, so start listening a moment later.
    setTimeout(() => setListen((p, b) => {
      if (b >= 12 && b <= 15) return; // the cross always steers
      setListen(null); set(null);
      const old = settings.value.pads[p.id] ?? {}, next: Partial<Record<string, number>> = { ...old, [a]: b }, twin = ACTIONS.find((x) => x.a !== a && buttonOf(p, x.a) === b);
      // Two actions on one button would be a trap: swap them.
      if (twin) next[twin.a] = buttonOf(p, a);
      setSettings({ pads: { ...settings.value.pads, [p.id]: next } });
    }), 260);
  };
  return (
    <>
      {wait ? <span data-scope hidden /> : null}
      <p class="padname"><Icon n="pad" /><span>{pad.id.replace(/\s*\((standard|vendor|xinput).*$/i, '') || 'Controller'}</span></p>
      <div class="maps">{ACTIONS.map(({ a, t }) => <button key={a} type="button" class={cx('row map', wait === a && 'learn')} data-nav onClick={() => learn(a)}><span class="rowlab">{t}</span>{wait === a ? <b class="press">Press a button</b> : <PadGlyph i={buttonOf(pad, a)} brand={brandOf(pad.id)} />}</button>)}</div>
      <Btn icon="turnback" label="Back to normal" off={!Object.keys(settings.value.pads[pad.id] ?? {}).length} onClick={() => { const rest = { ...settings.value.pads }; delete rest[pad.id]; setSettings({ pads: rest }); }} />
    </>
  );
}

/** A little wheel that turns with the phone, to try the sensitivity out. The green arc is the way to full lock. */
function WheelGauge() {
  const w = useRef<SVGGElement>(null), dot = useRef<HTMLElement>(null), a = (LOCK / settings.value.tiltSense) * (Math.PI / 180), x = 52 * Math.sin(a), y = 60 - 52 * Math.cos(a);
  useEffect(() => { let id = 0, last = -999; const f = () => { id = requestAnimationFrame(f); if (Math.abs(tilt.angle - last) < 0.2) return; last = tilt.angle; if (w.current) w.current.style.transform = `rotate(${last.toFixed(1)}deg)`; if (dot.current) dot.current.style.transform = `translateX(${(tilt.value * 50).toFixed(1)}%)`; }; f(); return () => cancelAnimationFrame(id); }, []);
  return (
    <div class="wheelbox" aria-hidden="true">
      <svg viewBox="0 0 120 120"><path d={`M${(60 - x).toFixed(1)} ${y.toFixed(1)}A52 52 0 0 1 ${(60 + x).toFixed(1)} ${y.toFixed(1)}`} stroke="#38d56b" stroke-width="7" fill="none" />
        <g ref={w} style={{ transformOrigin: '60px 60px' }}><circle cx="60" cy="60" r="38" fill="none" stroke="#05091a" stroke-width="15" /><circle cx="60" cy="60" r="38" fill="none" stroke="#2b3658" stroke-width="10" /><path d="M24 54h72l-8 14H72l-5 28H53l-5-28H32z" fill="#aab7cc" /><circle cx="60" cy="62" r="10" fill="#f26a1b" stroke="#05091a" stroke-width="3" /><path d="M60 15v13" stroke="#ffc21a" stroke-width="9" /></g></svg>
      <span class="tiltbar"><i ref={dot}><b /></i></span>
    </div>
  );
}
const STEER: { v: Steering; t: string }[] = [{ v: 'tilt', t: 'Turn the phone' }, { v: 'stick', t: 'Stick' }, { v: 'buttons', t: 'Two arrows' }];
function DriveTab() {
  const q = settings.value, touch = phoneLike();
  return <>
    {touch ? <>
      <Choice label="Steer with" value={q.steering} options={STEER} set={(steering) => { setSettings({ steering }); if (steering === 'tilt') { startTilt(); if (tiltState.value === 'ask') void askTilt(); } }} />
      {q.steering === 'tilt' && steering.value === 'tilt' ? <div class="tiltset"><WheelGauge /><div>
        <Slider label="Sensitivity" value={q.tiltSense} min={0.5} max={2} show={(v) => `${Math.round(v * 100)}%`} set={(tiltSense) => setSettings({ tiltSense })} />
        <Toggle label="Other way round" value={q.tiltFlip} set={(tiltFlip) => setSettings({ tiltFlip })} />
        <Btn skin="green" icon="phone" label="Centre now" onClick={centre} /></div></div> : null}
      {q.steering === 'tilt' && tiltState.value === 'ask' ? <Btn skin="green" icon="phone" label="Turn on tilt steering" onClick={() => void askTilt()} /> : null}
      {tiltNote.value ? <p class="note">{tiltNote.value}</p> : null}
      <Toggle label="Gas by itself" value={q.autoGas} set={(autoGas) => setSettings({ autoGas })} />
    </> : null}
    <Toggle label="Keep me on the track" value={q.assist} set={(assist) => setSettings({ assist })} />
    {touch ? <>
      <Slider label="Button size" value={q.touchSize} min={0.7} max={1.5} show={(v) => `${Math.round(v * 100)}%`} set={(touchSize) => setSettings({ touchSize })} />
      <Toggle label="Left-handed" value={q.touchFlip} set={(touchFlip) => setSettings({ touchFlip })} />
    </> : <ul class="ctl keysheet"><li><span class="cap">A</span><span class="cap">D</span> or arrows steer</li><li><span class="cap">W</span> gas, <span class="cap">S</span> brake</li><li><span class="cap">Space</span> or <span class="cap">Shift</span> drift</li><li><span class="cap">E</span> or <span class="cap">Enter</span> power-up</li><li><span class="cap">Q</span> or <span class="cap">C</span> look back</li><li><span class="cap">Esc</span> menu</li></ul>}
  </>;
}
const QUALITY: { v: Quality; t: string }[] = [{ v: 'auto', t: 'Automatic' }, { v: 'low', t: 'Low' }, { v: 'medium', t: 'Medium' }, { v: 'high', t: 'High' }];
const RATE: { v: Rate; t: string }[] = [{ v: 'full', t: 'Highest' }, { v: '60', t: '60 FPS' }, { v: '30', t: '30 FPS' }];
type Tab = 'sound' | 'picture' | 'drive' | 'pad';
const TABS: { v: Tab; t: string; icon: IconName }[] = [{ v: 'drive', t: 'Driving', icon: 'wheel' }, { v: 'sound', t: 'Sound', icon: 'sound' }, { v: 'picture', t: 'Picture', icon: 'screen' }, { v: 'pad', t: 'Controller', icon: 'pad' }];
function SettingsPanel() {
  const ref = useRef<HTMLDivElement>(null), q = settings.value, full = useFull(), [tab, set] = useState<Tab>(device.value === 'pad' ? 'pad' : 'drive'); useFocus(ref);
  return (
    <div class="pan railed panel settings" ref={ref} data-scope data-ui role="dialog" aria-label="Settings">
      <header class="phead"><Head text="Settings" /><Btn skin="go" icon="check" label="Done" back onClick={closePanel} /></header>
      <div class="split">
        <nav>{TABS.map((t) => <button key={t.v} type="button" class={cx('tab', tab === t.v && 'on')} aria-pressed={tab === t.v} data-nav data-first={tab === t.v ? '' : undefined} onClick={() => { snd('click'); set(t.v); }}><Icon n={t.icon} />{t.t}</button>)}</nav>
        <div class="page" key={tab}>
          {tab === 'sound' ? <>
            <Slider label="Music" value={q.music} set={(music) => setSettings({ music })} /><Slider label="Sounds" value={q.sfx} set={(sfx) => setSettings({ sfx })} /><Toggle label="Vibration" value={q.rumble} set={(rumble) => setSettings({ rumble })} />
          </> : tab === 'picture' ? <>
            <Choice label="Quality" value={q.quality} options={QUALITY} set={(quality) => setSettings({ quality })} />
            {handheld ? <Choice label="Frame rate" value={q.rate} options={RATE} set={(rate) => { pace.limit = Infinity; setSettings({ rate }); }} /> : null}
            <Toggle label="Screen shake" value={q.shake} set={(shake) => setSettings({ shake })} />
            {canFull() ? <Toggle label="Full screen" value={full} set={(v) => void goFull(v)} /> : null}
            <p class="note">{handheld ? 'Phone gets warm? 30 FPS keeps it coolest, then 60. Low quality helps too.' : 'If the race stutters, choose Low.'}</p>
          </> : tab === 'drive' ? <DriveTab /> : <PadTab />}
        </div>
      </div>
    </div>
  );
}

const Help = () => {
  const ref = useRef<HTMLDivElement>(null), touch = device.value === 'touch', drift = touch ? 'Drift' : <Act a="drift" />; useFocus(ref);
  useEffect(() => { if (!settings.value.seenHelp) setSettings({ seenHelp: true }); }, []);
  return (
    <div class="pan railed panel helpp" ref={ref} data-scope data-ui role="dialog" aria-label="How to play">
      <header class="phead"><Head text="How to play" /><Btn skin="go" icon="check" label="Got it" back first onClick={closePanel} /></header>
      <div class="page">
        <Controls />
        <ul class="steps">
          <li><h3><Icon n="drift" />Drift</h3><p>Hold {drift} in a bend. The longer, the better: blue, orange, violet. Let go for a boost.</p></li>
          <li><h3><Icon n="bolt" />Boosts</h3><p>Drive over glowing arrows and between turning wheels. Press {drift} on a jump for a trick.</p></li>
          <li><h3><Icon n="flag" />Flying start</h3><p>{touch && settings.value.autoGas ? 'Hold Drift' : 'Press the gas'} when the third lamp goes on. Too early and your wheels spin.</p></li>
          <li><h3><Icon n="gold" />Gold wheels</h3><p>Collect up to ten. Each one makes you a little faster. A hit costs you some.</p></li>
          <li class="wide"><h3><Icon n="secret" />Hidden ways</h3><p>Every track has ways that no sign shows. Some are short, some take you a long way round. Look behind things, try a turn, and remember which is which.</p></li>
        </ul>
        <h3 class="sub">In the bubbles</h3><p class="note">The bubble shows what is in it. Who is further behind gets the stronger one.</p>
        <ul class="items">{ITEMS.map((x) => <li key={x.id}><span class="well"><Pic n={`item:${x.id}`} /></span><p><b>{x.name}</b>{x.about}</p></li>)}</ul>
      </div>
    </div>
  );
};
export function Panels() {
  const p = panel.value; if (p === 'none' || (p === 'pause' && line.value === 'none' && !room.value)) return null;
  if (p === 'garage') return <Garage />; if (p === 'tracks') return <TracksPanel />;
  return <div class="shade" data-ui onPointerDown={(e) => { if (e.target === e.currentTarget) closePanel(); }}>{p === 'pause' ? <Pause /> : p === 'settings' ? <SettingsPanel /> : p === 'rules' ? <Rules /> : <Help />}</div>;
}
