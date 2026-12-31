/** First screen: name, play with friends, join with a code, practice. */
import { useEffect, useRef, useState } from 'preact/hooks';
import { sfx } from '../audio.ts';
import { line, loading, setSettings, settings } from '../store.ts';
import { Btn, canFull, cx, game, goFull, openPanel, phoneLike, randomName, useFocus, useFull } from './bits.tsx';
import { Logo } from './icons.tsx';
import { Stencil } from './stencil.tsx';

/** The server leaves out I and O. */
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const clean = (s: string) => [...s.toUpperCase()].filter((c) => LETTERS.includes(c)).slice(0, 4).join('');
const hashCode = () => { const c = decodeURIComponent(location.hash.slice(1)).toUpperCase(); return /^[A-Z]{4}$/.test(c) ? c : ''; };
const named = () => { if (!settings.value.name.trim()) setSettings({ name: randomName() }); };

function NameField({ first, onEnter }: { first?: boolean; onEnter: () => void }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div class="name" data-ui>
      <label for="nm">Your name</label>
      <input id="nm" ref={ref} type="text" maxLength={14} autocomplete="nickname" autocapitalize="words" spellcheck={false} enterkeyhint="done" placeholder="Type a name" value={settings.value.name} data-nav data-first={first ? '' : undefined}
        onInput={(e) => setSettings({ name: e.currentTarget.value })} onBlur={() => scrollTo(0, 0)}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); onEnter(); } if (e.key === 'Escape' || e.key === 'ArrowDown') { e.preventDefault(); e.currentTarget.blur(); } }} />
      <Btn icon="dice" label="Pick a name for me" bare onClick={() => { setSettings({ name: randomName() }); sfx('turn'); }} />
    </div>
  );
}

function JoinPlate({ back }: { back: () => void }) {
  const [code, set] = useState(''), ref = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null);
  useFocus(ref);
  const put = (c: string) => { const n = clean(c); if (n.length > code.length) sfx('place', 0.5); set(n); };
  const go = () => { if (code.length === 4) { named(); game.join(code); } else sfx('no'); };
  const pad = () => ref.current?.querySelector<HTMLElement>('.letters button')?.focus();
  return (
    <div class="plate steel join" ref={ref} data-scope data-ui>
      <h2 class="head"><Stencil text="Join a room" /></h2>
      <p class="note">Type the four letters your friend sees in the lobby.</p>
      <div class={cx('slots', code.length === 4 && 'full')}>
        {[0, 1, 2, 3].map((i) => <span key={i} class={cx('slot', i === code.length && 'at')}>{code[i] ? <Stencil text={code[i]!} /> : null}</span>)}
        {/* Our own letters are below, so phones need not cover the screen with their keyboard. */}
        <input ref={input} class="over" type="text" inputmode="none" autocomplete="off" autocapitalize="characters" spellcheck={false} aria-label="Room code" value={code} data-nav data-first onInput={(e) => { put(e.currentTarget.value); e.currentTarget.value = clean(e.currentTarget.value); }}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } else if (e.key === 'Escape') { e.preventDefault(); back(); } else if (e.key === 'ArrowDown') { e.preventDefault(); pad(); } }} />
      </div>
      <div class="letters">{[...LETTERS].map((c) => <button key={c} type="button" data-nav disabled={code.length === 4} onClick={() => put(code + c)}><Stencil text={c} /></button>)}</div>
      <div class="acts">
        <Btn icon="back" label="Back" back onClick={back} />
        <Btn icon="minus" label="Erase" off={!code} onClick={() => put(code.slice(0, -1))} />
        <Btn kind="go" icon="flag" label="Join" off={code.length < 4} onClick={go} />
      </div>
    </div>
  );
}

function InvitePlate({ code, back }: { code: string; back: () => void }) {
  const ref = useRef<HTMLDivElement>(null); useFocus(ref);
  const go = () => { named(); game.join(code); };
  return (
    <div class="plate steel join invite" ref={ref} data-scope data-ui>
      <p class="note">You are invited to room</p>
      <div class="slots full">{[...code].map((c, i) => <span key={i} class="slot"><Stencil text={c} /></span>)}</div>
      <NameField first onEnter={go} />
      <div class="acts"><Btn icon="back" label="Not now" back onClick={back} /><Btn kind="go" icon="flag" label="Join the room" onClick={go} /></div>
    </div>
  );
}

export function LoadGauge() {
  const { done, total, ready } = loading.value; if (ready) return null;
  const k = Math.min(1, done / Math.max(1, total));
  return <div class="gauge" role="progressbar" aria-valuenow={Math.round(k * 100)} aria-label="Loading"><span>Hauling in the scrap</span><i><b style={{ width: `${k * 100}%` }} /></i><span class="pc">{Math.round(k * 100)}%</span></div>;
}

export function TitleScreen() {
  const [mode, set] = useState<'main' | 'join' | 'invite'>('main'), [code, setCode] = useState(''), ref = useRef<HTMLDivElement>(null), full = useFull();
  useEffect(() => {
    const look = () => { const c = hashCode(); if (!c) return; if (settings.value.name.trim()) game.join(c); else { setCode(c); set('invite'); } };
    look(); addEventListener('hashchange', look); return () => removeEventListener('hashchange', look);
  }, []);
  useFocus(ref, mode);
  if (line.value === 'connecting' || line.value === 'lost') return (
    <div class="center"><div class="plate steel wait" data-scope data-ui><Stencil text="Calling the yard" /><span class="dots3" aria-hidden="true"><i /><i /><i /></span><Btn icon="back" label="Cancel" back first onClick={() => game.leave()} /></div></div>
  );
  if (mode === 'join') return <div class="center"><JoinPlate back={() => set('main')} /></div>;
  if (mode === 'invite') return <div class="center"><InvitePlate code={code} back={() => { history.replaceState(null, '', location.pathname + location.search); set('main'); }} /></div>;
  return (
    <div class="title" ref={ref}>
      <div class="brand"><Logo /><p class="tag">Build it together. Race it against each other.</p><LoadGauge /></div>
      <div class="menu">
        <NameField onEnter={() => ref.current?.querySelector<HTMLElement>('[data-first]')?.focus()} />
        <Btn kind="go" icon="plus" stencil label="Play with friends" sub="Open a room for up to 6" first cls="big" onClick={() => { named(); game.create(); }} />
        <div class="two">
          <Btn kind="teal" icon="flag" label="Join" sub="With a 4 letter code" onClick={() => set('join')} />
          <Btn icon="bot" label="Practice" sub="Alone or with bots" onClick={() => { named(); game.solo(); }} />
        </div>
        <div class="small">
          <Btn icon="help" label="How to play" cls={settings.value.seenHelp ? '' : 'new'} onClick={() => openPanel('help')} />
          <Btn icon="gear" label="Settings" onClick={() => openPanel('settings')} />
          {phoneLike() && canFull() && !full ? <Btn icon="full" label="Full screen" onClick={() => void goFull(true)} /> : null}
        </div>
      </div>
    </div>
  );
}
