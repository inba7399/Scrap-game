/** First screen: name, token, play online, join with a code, or pass this device around. The table waits behind it. */
import { useEffect, useRef, useState } from 'preact/hooks';
import { MAX_PLAYERS, TOKENS } from '../../../../shared/business/types.ts';
import { act, line, loading, saved, setSettings, settings } from '../store.ts';
import { Btn, cx, FullBtn, Head, openPanel, randomName, snd, useFocus } from './bits.tsx';
import { Token } from './icons.tsx';

/** The server leaves out I and O. */
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ', clean = (s: string) => [...s.toUpperCase()].filter((c) => LETTERS.includes(c)).slice(0, 4).join('');
const hashCode = () => { let c = ''; try { c = decodeURIComponent(location.hash.slice(1)).toUpperCase(); } catch { /* broken link */ } return /^[A-Z]{4}$/.test(c) ? c : ''; };
const named = () => { if (!settings.value.name.trim()) setSettings({ name: randomName() }); };

function NameField({ first, onEnter }: { first?: boolean; onEnter: () => void }) {
  return (
    <div class="name">
      <label for="nm">Your name</label>
      <input id="nm" type="text" maxLength={14} autocomplete="nickname" autocapitalize="words" spellcheck={false} enterkeyhint="done" placeholder="Type a name" value={settings.value.name} data-nav data-first={first ? '' : undefined}
        onInput={(e) => setSettings({ name: e.currentTarget.value })} onBlur={() => { scrollTo(0, 0); act.seat?.(); }} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); e.currentTarget.blur(); onEnter(); } }} />
      <Btn icon="dice" label="Pick a name for me" bare onClick={() => { setSettings({ name: randomName() }); act.seat?.(); }} />
    </div>
  );
}
/** The six tokens in a row. taken: chosen by somebody else. */
export function Tokens({ value, taken = [], set, label = 'Your token' }: { value: number; taken?: number[]; set: (t: number) => void; label?: string }) {
  return <div class="tokens" role="radiogroup" aria-label={label}>{TOKENS.map((t, i) => <button key={t.id} type="button" role="radio" aria-checked={i === value} aria-label={t.name} title={t.name} class={cx(i === value && 'on')} disabled={i !== value && taken.includes(i)} data-nav onClick={() => { snd('pick'); set(i); }}><Token t={i} /></button>)}</div>;
}
function JoinCard({ back }: { back: () => void }) {
  const [code, set] = useState(''), ref = useRef<HTMLDivElement>(null); useFocus(ref);
  const put = (c: string) => { const n = clean(c); if (n.length > code.length) snd('letter'); set(n); }, go = (c = code) => { if (c.length === 4) { named(); act.join(c); } else snd('no'); };
  return (
    <div class="card join" ref={ref} data-scope role="dialog" aria-label="Join a table">
      <Head text="Join a table" /><p class="plain">Type the four letters your friend sees.</p>
      <div class="slots">{[0, 1, 2, 3].map((i) => <span key={i} class={cx(i === code.length && 'at')}>{code[i]}</span>)}
        {/* Our own letters are below, so phones need not cover the screen with their keyboard. */}
        <input class="over" type="text" inputmode="none" autocomplete="off" autocapitalize="characters" spellcheck={false} aria-label="Code of the table" value={code} data-nav data-first onInput={(e) => { put(e.currentTarget.value); e.currentTarget.value = clean(e.currentTarget.value); }} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); go(clean(e.currentTarget.value)); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); back(); } }} /></div>
      <div class="letters">{[...LETTERS].map((c) => <button key={c} type="button" data-nav disabled={code.length === 4} onClick={() => put(code + c)}>{c}</button>)}</div>
      <div class="btns row3"><Btn icon="back" label="Back" back onClick={back} /><Btn label="Erase" off={!code} onClick={() => set(code.slice(0, -1))} /><Btn skin="gold" main icon="door" label="Join" off={code.length < 4} onClick={() => go()} /></div>
    </div>
  );
}
function InviteCard({ code, back }: { code: string; back: () => void }) {
  const ref = useRef<HTMLDivElement>(null); useFocus(ref); const go = () => { named(); act.join(code); };
  return <div class="card join" ref={ref} data-scope role="dialog" aria-label="Invitation"><p class="plain">You are invited to the table</p><div class="slots full">{[...code].map((c, i) => <span key={i}>{c}</span>)}</div><NameField first onEnter={go} /><div class="btns two"><Btn label="Not now" back onClick={back} /><Btn skin="gold" main icon="door" label="Join" onClick={go} /></div></div>;
}
function HereCard({ back }: { back: () => void }) {
  const ref = useRef<HTMLDivElement>(null); useFocus(ref);
  return (
    <div class="card here" ref={ref} data-scope role="dialog" aria-label="On this device">
      <Head text="On this device" /><p class="plain">How many people play? You pass the device round; bots take the other seats.</p>
      <div class="counts">{Array.from({ length: MAX_PLAYERS }, (_, i) => <button key={i} type="button" data-nav data-first={i === 0 ? '' : undefined} onClick={() => { snd('click'); named(); act.solo(i + 1); }}><b>{i + 1}</b><span>{i ? 'people' : 'Me against bots'}</span></button>)}</div>
      <Btn icon="back" label="Back" back onClick={back} />
    </div>
  );
}
export function LoadBar() { const { f, ready } = loading.value; return ready ? null : <div class="loadbar" role="progressbar" aria-valuenow={Math.round(f * 100)} aria-label="Loading"><span>Setting the table</span><i><b style={{ transform: `scaleX(${f})` }} /></i></div>; }
/** The painter's name plate; our own simple one if the file is not there. */
function Logo() { const [bad, set] = useState(false); return bad ? <h1 class="plate"><span>Indian</span><span>Business</span><small>The trading game</small></h1> : <img class="logo" src="/hub/business-logo.svg" alt="Indian Business" draggable={false} onError={() => set(true)} />; }

export function TitleScreen() {
  const [mode, set] = useState<'main' | 'join' | 'invite' | 'here'>('main'), [code, setCode] = useState(''), ref = useRef<HTMLDivElement>(null), q = settings.value, home = () => set('main');
  useEffect(() => {
    const look = () => { const c = hashCode(); if (!c) return; if (settings.value.name.trim()) act.join(c); else { setCode(c); set('invite'); } };
    // The game may already be on its way in with the code from the address.
    if (line.value === 'none') look(); addEventListener('hashchange', look); return () => removeEventListener('hashchange', look);
  }, []);
  useFocus(ref, mode);
  if (line.value === 'connecting' || line.value === 'lost') return <div class="center"><div class="card wait" data-scope><Head text="Finding your table" /><Btn icon="back" label="Cancel" back first onClick={() => act.leave()} /></div></div>;
  if (mode === 'join') return <div class="center"><JoinCard back={home} /></div>;
  if (mode === 'here') return <div class="center"><HereCard back={home} /></div>;
  if (mode === 'invite') return <div class="center"><InviteCard code={code} back={() => { history.replaceState(null, '', location.pathname + location.search); home(); }} /></div>;
  const g = saved.value;
  return (
    <div class="title scroll" ref={ref}><div class="titlein">
      <Logo />
      <div class="card start">
        <NameField onEnter={() => ref.current?.querySelector<HTMLElement>('[data-first]')?.focus()} />
        <Tokens value={q.token} set={(token) => { setSettings({ token }); act.seat?.(); }} />
        {g ? <Btn skin="green" icon="dice" label="Go on" sub={`${g.names.join(', ')}${g.round ? `, turn ${g.round}` : ''}`} cls="wide" onClick={() => act.resume()} /> : null}
        <Btn skin="gold" icon="net" label="Play online" sub="Open a table for up to 4" first cls="big" onClick={() => { named(); act.create(); }} />
        <div class="btns two"><Btn skin="navy" icon="door" label="Join" sub="With a code" onClick={() => set('join')} /><Btn skin="navy" icon="people" label="On this device" sub="Bots or friends" onClick={() => set('here')} /></div>
        <div class="small"><Btn icon="help" label="How to play" cls={q.seenHelp ? '' : 'new'} onClick={() => openPanel('help')} /><Btn icon="gear" label="Settings" onClick={() => openPanel('settings')} /><Btn icon="games" label="All games" onClick={() => act.hub()} /><FullBtn /></div>
      </div>
      <LoadBar />
    </div></div>
  );
}
