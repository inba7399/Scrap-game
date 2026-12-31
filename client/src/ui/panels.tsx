/** Pause, settings and the short manual. */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { PartId } from '../../../shared/catalog.ts';
import { ST } from '../../../shared/sim.ts';
import { handheld, pace } from '../device.ts';
import type { Rate } from '../pace.ts';
import { brandOf, pads, setListen, type Action } from '../input/input.ts';
import { device, line, mine, offline, panel, pictures, progress, room, setSettings, settings, type Quality } from '../store.ts';
import { Btn, Choice, FullBtn, Slider, Toggle, canFull, closePanel, cx, game, goFull, openPanel, phoneLike, shareRoom, useFocus, useFull } from './bits.tsx';
import { Act, Icon, PadGlyph, buttonOf, padCount, padNow, type IconName } from './icons.tsx';
import { Stencil } from './stencil.tsx';

const Head = ({ text }: { text: string }) => <header class="phead"><h2 class="head"><Stencil text={text} /></h2><Btn icon="back" label="Back" back onClick={closePanel} /></header>;

function Pause() {
  const ref = useRef<HTMLDivElement>(null), s = room.value; useFocus(ref);
  const running = s?.phase === 'run' ? mine.value.filter((id) => (progress.value[id]?.st ?? ST.RUN) === ST.RUN) : [];
  return (
    <div class="plate steel panel pause" ref={ref} data-scope data-ui role="dialog" aria-label="Menu">
      <header class="phead"><h2 class="head"><Stencil text="Menu" /></h2>{s && !offline.value ? <span class="codechip">Room <Stencil text={s.code} /></span> : null}</header>
      {s?.phase === 'run' ? <p class="note">The race goes on while this is open.</p> : null}
      <div class="list">
        <Btn kind="go" icon="flag" label="Keep playing" first back onClick={closePanel} />
        {running.map((id) => <Btn key={id} icon="white" label={running.length > 1 ? `Give up: ${s!.seats.find((q) => q.id === id)?.name}` : 'Give up this race'} onClick={() => { game.giveUp(id); closePanel(); }} />)}
        <div class="two"><Btn icon="gear" label="Settings" onClick={() => openPanel('settings')} /><Btn icon="help" label="How to play" onClick={() => openPanel('help')} /></div>
        {s && !offline.value ? <Btn icon={phoneLike() ? 'share' : 'copy'} label="Invite friends" onClick={() => void shareRoom()} /> : null}
        <FullBtn />
        <Btn kind="bad" icon="back" label="Leave the match" onClick={() => game.leave()} />
      </div>
    </div>
  );
}

const ACTIONS: { a: Action; t: string }[] = [{ a: 'jump', t: 'Jump, choose' }, { a: 'sprint', t: 'Sprint' }, { a: 'gadget', t: 'Gadget' }, { a: 'turn', t: 'Turn a part' }, { a: 'back', t: 'Back' }, { a: 'menu', t: 'Menu' }, { a: 'emote', t: 'Emote' }];
function PadTab() {
  void padCount.value; const all = pads(), pad = all.find((p) => p.index === padNow.value) ?? all[0], [wait, set] = useState<Action | null>(null);
  useEffect(() => () => setListen(null), []);
  useEffect(() => { if (!wait) return; const t = setTimeout(() => { setListen(null); set(null); }, 6000); return () => clearTimeout(t); }, [wait]);
  if (!pad) return <div class="empty"><Icon n="pad" /><p>Connect a controller by Bluetooth or cable, then press any button on it. PlayStation, Xbox and Switch controllers work, and most others too.</p></div>;
  const map = settings.value.pads[pad.id] ?? {};
  const learn = (a: Action) => {
    set(a);
    // The press that opened this must not count, so start listening a moment later.
    setTimeout(() => setListen((p, b) => {
      if (b >= 12 && b <= 15) return; // the cross always moves
      setListen(null); set(null);
      const old = settings.value.pads[p.id] ?? {}, next = { ...old, [a]: b }, twin = ACTIONS.find((x) => x.a !== a && x.a !== 'turn' && a !== 'turn' && buttonOf(p, x.a) === b);
      // Two actions on one button would be a trap: swap them. Turning a part may share, it is only used while building.
      if (twin) next[twin.a] = buttonOf(p, a);
      setSettings({ pads: { ...settings.value.pads, [p.id]: next } });
    }), 260);
  };
  return (
    <>
      {/* While we wait for a button, that press must not also move the focus or go back: the newest scope is empty. */}
      {wait ? <span data-scope hidden /> : null}
      <p class="padname"><Icon n="pad" /><span>{pad.id.replace(/\s*\((standard|vendor|xinput).*$/i, '') || 'Controller'}</span></p>
      <div class="maps">{ACTIONS.map(({ a, t }) => <button key={a} type="button" class={cx('row map', wait === a && 'learn')} data-nav onClick={() => learn(a)}><span class="rowlab">{t}</span>{wait === a ? <b class="press">Press a button</b> : <PadGlyph i={buttonOf(pad, a)} brand={brandOf(pad.id)} />}</button>)}</div>
      <Btn icon="turn" label="Back to normal" off={!Object.keys(map).length} onClick={() => { const all = { ...settings.value.pads }; delete all[pad.id]; setSettings({ pads: all }); }} />
    </>
  );
}

/** iPhone only: the way to a full screen there. */
function FullPanel() {
  const ref = useRef<HTMLDivElement>(null), s = room.value; useFocus(ref);
  return (
    <div class="plate steel panel fullhow" ref={ref} data-scope data-ui role="dialog" aria-label="Full screen">
      <Head text="Full screen" />
      <p class="note">An iPhone shows a game on the full screen when you start it from the home screen.</p>
      <ol>
        <li><Icon n="share" /><span>In Safari, tap <b>Share</b>. If you cannot see it, tap the three dots first.</span></li>
        <li><Icon n="plus" /><span>Choose <b>Add to Home Screen</b>, then <b>Add</b>.</span></li>
        <li><Icon n="flag" /><span>Start <b>Game Shelf</b> from your home screen{s && !offline.value ? <> and join room <b>{s.code}</b> again</> : null}.</span></li>
      </ol>
      <p class="note">Opened this from a chat app? Open the link in Safari first.</p>
    </div>
  );
}

const QUALITY: { v: Quality; t: string }[] = [{ v: 'auto', t: 'Automatic' }, { v: 'low', t: 'Low' }, { v: 'medium', t: 'Medium' }, { v: 'high', t: 'High' }];
const RATE: { v: Rate; t: string }[] = [{ v: 'full', t: 'Highest' }, { v: '60', t: '60 FPS' }, { v: '30', t: '30 FPS' }];
type Tab = 'sound' | 'picture' | 'touch' | 'pad';
const TABS: { v: Tab; t: string; icon: IconName }[] = [{ v: 'sound', t: 'Sound', icon: 'sound' }, { v: 'picture', t: 'Picture', icon: 'screen' }, { v: 'touch', t: 'Touch', icon: 'hand' }, { v: 'pad', t: 'Controller', icon: 'pad' }];
function SettingsPanel() {
  const ref = useRef<HTMLDivElement>(null), q = settings.value, full = useFull(), [tab, set] = useState<Tab>(device.value === 'pad' ? 'pad' : 'sound'); useFocus(ref);
  return (
    <div class="plate steel panel settings" ref={ref} data-scope data-ui role="dialog" aria-label="Settings">
      <Head text="Settings" />
      <div class="split">
        <nav>{TABS.map((t) => <Btn key={t.v} icon={t.icon} label={t.t} kind="flat" on={tab === t.v} first={tab === t.v} onClick={() => set(t.v)} />)}</nav>
        <div class="page" key={tab}>
          {tab === 'sound' ? <>
            <Slider label="Music" value={q.music} set={(music) => setSettings({ music })} />
            <Slider label="Sound effects" value={q.sfx} set={(v) => setSettings({ sfx: v })} />
            <Toggle label="Vibration" value={q.rumble} set={(rumble) => setSettings({ rumble })} />
          </> : tab === 'picture' ? <>
            <Choice label="Quality" value={q.quality} options={QUALITY} set={(quality) => setSettings({ quality })} />
            {handheld ? <Choice label="Frame rate" value={q.rate} options={RATE} set={(rate) => { pace.limit = Infinity; setSettings({ rate }); }} /> : null}
            <Toggle label="Always sprint" value={q.autoSprint} set={(autoSprint) => setSettings({ autoSprint })} />
            <Toggle label="Screen shake" value={q.shake} set={(shake) => setSettings({ shake })} />
            {canFull() ? <Toggle label="Full screen" value={full} set={(v) => void goFull(v)} /> : <FullBtn />}
            <p class="note">{handheld ? 'Phone gets warm? 30 FPS keeps it coolest, then 60. Low quality helps too.' : 'If the race stutters, choose Low.'}</p>
          </> : tab === 'touch' ? <>
            <Slider label="Button size" value={q.touchSize} min={0.7} max={1.7} show={(v) => `${Math.round(v * 100)}%`} set={(touchSize) => setSettings({ touchSize })} />
            <Toggle label="Left-handed" value={q.touchFlip} set={(touchFlip) => setSettings({ touchFlip })} />
            <div class={cx('mini', q.touchFlip && 'flip')} aria-hidden="true"><i class="ms" /><i class="mj" style={{ '--s': String(q.touchSize) }} /><i class="mg" style={{ '--s': String(q.touchSize) }} /></div>
          </> : <PadTab />}
        </div>
      </div>
    </div>
  );
}

const STEPS: { t: string; d: string; pics: PartId[] }[] = [
  { t: 'Pick', d: 'Every round each player takes one part. Whoever is behind picks first.', pics: ['plank', 'spring', 'saw'] },
  { t: 'Place', d: 'Put it anywhere on the course. Help yourself, trouble the others, or blow a part up with a bomb.', pics: ['ibeam', 'pendulum', 'bomb'] },
  { t: 'Race', d: 'All run at once. Sprint for long jumps, slide down walls and push off them to reach the flag.', pics: ['terminal', 'coin'] },
];
const POINTS: { n: string; t: string }[] = [{ n: '+3', t: 'reach the goal' }, { n: '+1', t: 'be the first' }, { n: '+2', t: 'bring a gear coin' }, { n: '+1', t: 'your trap gets someone' }];
function Help() {
  const ref = useRef<HTMLDivElement>(null), touch = device.value === 'touch'; useFocus(ref);
  useEffect(() => { if (!settings.value.seenHelp) setSettings({ seenHelp: true }); }, []);
  return (
    <div class="plate steel panel helpp" ref={ref} data-scope data-ui role="dialog" aria-label="How to play">
      <header class="phead"><h2 class="head"><Stencil text="How to play" /></h2><Btn icon="check" label="Got it" back first onClick={closePanel} /></header>
      <ol class="steps">{STEPS.map((x, i) => <li key={x.t}><span class="pics">{x.pics.map((p) => (pictures.value[`part:${p}`] ? <img key={p} src={pictures.value[`part:${p}`]} alt="" draggable={false} /> : null))}<em><Stencil text={String(i + 1)} /></em></span><h3><Stencil text={x.t} /></h3><p>{x.d}</p></li>)}</ol>
      <div class="lower">
        <ul class="points">{POINTS.map((p) => <li key={p.t}><b>{p.n}</b>{p.t}</li>)}<li class="tip">If everyone makes it, the course was too easy: only 1 bolt each.</li></ul>
        <ul class="ctl">{touch
          ? <><li><Icon n="hand" />Left thumb: run and climb. Push to the edge of the ring to sprint</li><li><Icon n="jump" />Jump. Hold it to jump higher</li><li><Icon n="gear" />The small button uses your gadget</li></>
          : <><li><Act a="move" />run and climb</li><li><Act a="sprint" />hold to sprint</li><li><Act a="jump" />jump, hold for higher</li><li><Act a="gadget" />use your gadget</li><li><Act a="turn" />turn a part</li><li><Act a="emote" />emote</li></>}</ul>
      </div>
    </div>
  );
}

export function Panels() {
  const p = panel.value; if (p === 'none' || (p === 'pause' && line.value === 'none' && !room.value)) return null;
  return <div class="shade" data-ui onPointerDown={(e) => { if (e.target === e.currentTarget) closePanel(); }}>{p === 'pause' ? <Pause /> : p === 'settings' ? <SettingsPanel /> : p === 'full' ? <FullPanel /> : <Help />}</div>;
}
