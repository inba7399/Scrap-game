/** Menu, settings and history, and where all panels hang. */
import { useEffect, useRef, useState } from 'preact/hooks';
import { handheld, pace } from '../../device.ts';
import type { Rate } from '../../pace.ts';
import { act, game, line, log, offline, panel, room, setSettings, settings, type Quality } from '../store.ts';
import { Btn, canFull, Choice, closePanel, cx, FullBtn, goFull, Head, openPanel, phoneLike, shareRoom, Slider, snd, Toggle, useFocus, useFull } from './bits.tsx';
import { DeedPanel, MinePanel } from './deeds.tsx';
import { Help } from './help.tsx';
import { Icon, type IconName } from './icons.tsx';
import { TradePanel } from './trade.tsx';

function Menu() {
  const ref = useRef<HTMLDivElement>(null), s = room.value, [sure, ask] = useState(false); useFocus(ref, sure);
  const leave = () => { closePanel(true); act.leave(); }, on = s?.phase === 'play';
  if (sure) return <div class="card menu" ref={ref} data-scope role="dialog" aria-label="Leave the game"><Head text="Leave the game?" /><p class="plain">{offline.value ? 'The game is kept on this device. You can go on with it later.' : 'A bot plays for you. With the same code you can come back.'}</p><div class="btns two"><Btn skin="gold" icon="back" label="Stay" first back onClick={() => ask(false)} /><Btn skin="red" icon="door" label="Leave" onClick={leave} /></div></div>;
  return (
    <div class="card menu" ref={ref} data-scope role="dialog" aria-label="Menu">
      <header class="phead"><Head text="Menu" />{s && !offline.value ? <span class="codechip">Room <b>{s.code}</b></span> : null}</header>
      <div class="btns">
        <Btn skin="gold" icon="dice" label="Back to the table" first back onClick={() => closePanel(true)} />
        <Btn icon="help" label="How to play" onClick={() => openPanel('help')} /><Btn icon="gear" label="Settings" onClick={() => openPanel('settings')} />
        {s && !offline.value ? <Btn icon={phoneLike() ? 'share' : 'copy'} label="Invite friends" onClick={() => void shareRoom()} /> : null}<FullBtn />
        <Btn skin="maroon" icon="door" label="Leave the game" onClick={() => (on ? ask(true) : leave())} />
      </div>
    </div>
  );
}
const QUALITY: { v: Quality; t: string }[] = [{ v: 'auto', t: 'Auto' }, { v: 'low', t: 'Low' }, { v: 'medium', t: 'Medium' }, { v: 'high', t: 'High' }];
const RATE: { v: Rate; t: string }[] = [{ v: 'full', t: 'Highest' }, { v: '60', t: '60' }, { v: '30', t: '30' }];
const SPEED = [{ v: 1, t: 'Normal' }, { v: 2, t: 'Quick' }, { v: 3, t: 'At once' }], KEYS: [string, string][] = [['Space', 'the big button'], ['M', 'my deeds'], ['B', 'build'], ['T', 'trade'], ['L', 'history'], ['V', 'whole board'], ['Arrows', 'move, Enter to press'], ['Esc', 'back, menu']], PAD: [string, string][] = [['Stick', 'move'], ['Bottom button', 'press'], ['Right button', 'back'], ['Left button', 'trade'], ['Top button', 'my deeds'], ['Start', 'menu']];
type Tab = 'play' | 'sound' | 'picture' | 'keys';
const TABS: { v: Tab; t: string; icon: IconName }[] = [{ v: 'play', t: 'Game', icon: 'dice' }, { v: 'sound', t: 'Sound', icon: 'sound' }, { v: 'picture', t: 'Picture', icon: 'screen' }, { v: 'keys', t: 'Keys', icon: 'pad' }];
const percent = (v: number) => `${Math.round(v * 100)}%`;
function SettingsPanel() {
  const ref = useRef<HTMLDivElement>(null), q = settings.value, full = useFull(), [tab, set] = useState<Tab>('play'), tabs = phoneLike() ? TABS.slice(0, 3) : TABS; useFocus(ref);
  return (
    <div class="card settings" ref={ref} data-scope role="dialog" aria-label="Settings">
      <header class="phead"><Head text="Settings" /><Btn icon="cross" label="Close" bare back onClick={() => closePanel()} /></header>
      <nav class="tabs" role="tablist">{tabs.map((t) => <button key={t.v} type="button" role="tab" aria-selected={tab === t.v} class={cx(tab === t.v && 'on')} data-nav data-first={tab === t.v ? '' : undefined} onClick={() => { snd('click'); set(t.v); }}><Icon n={t.icon} />{t.t}</button>)}</nav>
      <div class="page scroll" key={tab}>
        {tab === 'play' ? <>
          <Choice label="Speed" note="How long moves are shown" value={q.speed} options={SPEED} set={(speed) => setSettings({ speed })} />
          <Toggle label="Camera follows" note="It goes to where something happens" value={q.follow} set={(follow) => setSettings({ follow })} />
          {phoneLike() ? <Toggle label="Vibration" value={q.rumble} set={(rumble) => setSettings({ rumble })} /> : null}
        </> : tab === 'sound' ? <>
          <Slider label="Music" value={q.music} show={percent} set={(music) => setSettings({ music })} /><Slider label="Sounds" value={q.sfx} show={percent} set={(sfx) => setSettings({ sfx })} />
        </> : tab === 'picture' ? <>
          <Choice label="Quality" value={q.quality} options={QUALITY} set={(quality) => setSettings({ quality })} />
          {handheld ? <Choice label="Pictures a second" note="30 keeps a warm phone coolest" value={q.rate} options={RATE} set={(rate) => { pace.limit = Infinity; setSettings({ rate }); }} /> : null}
          {canFull() ? <Toggle label="Full screen" value={full} set={(v) => void goFull(v)} /> : null}
        </> : <div class="keysheet"><dl>{KEYS.map(([k, t]) => <div key={k}><dt><kbd>{k}</kbd></dt><dd>{t}</dd></div>)}</dl><dl><p>Controller</p>{PAD.map(([k, t]) => <div key={k}><dt>{k}</dt><dd>{t}</dd></div>)}</dl></div>}
      </div>
    </div>
  );
}
function History() {
  const ref = useRef<HTMLDivElement>(null), end = useRef<HTMLOListElement>(null), n = log.value.length; useFocus(ref);
  useEffect(() => { const e = end.current; if (e) e.scrollTop = e.scrollHeight; }, [n]);
  return (
    <div class="sheet logp" ref={ref} data-scope data-shut="l" role="dialog" aria-label="History">
      <header class="phead"><Head text="What happened" /><Btn icon="cross" label="Close" bare back onClick={() => closePanel(true)} /></header>
      {n ? <ol class="scroll loglist" ref={end}>{log.value.map((q) => <li key={q.id} style={{ '--c': q.color }}>{q.text}</li>)}</ol> : <p class="none">Nothing yet.</p>}
      {game.value ? <p class="stock"><Icon n="bank" />The bank still has {game.value.houses} houses and {game.value.hotels} hotels.</p> : null}
    </div>
  );
}
/** The ones that leave the board in view stand at its edge; the others cover the page. */
const SIDE = { deed: DeedPanel, mine: MinePanel, trade: TradePanel, log: History } as const, OVER = { menu: Menu, settings: SettingsPanel, help: Help } as const;
export function Panels() {
  const p = panel.value; if (p === 'none' || (p === 'menu' && line.value === 'none' && !room.value) || (p in SIDE && !game.value)) return null;
  if (p in SIDE) { const P = SIDE[p as keyof typeof SIDE]; return <div class="drawer" onPointerDown={(e) => { if (e.target === e.currentTarget) closePanel(true); }}><P /></div>; }
  const P = OVER[p as keyof typeof OVER]; return <div class="shade" onPointerDown={(e) => { if (e.target === e.currentTarget) closePanel(); }}><P /></div>;
}
