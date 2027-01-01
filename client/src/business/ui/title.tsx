/** First screen: the four ways to play as four cards, and above them who one is. */
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { MAX_PLAYERS, TOKENS } from '../../../../shared/business/types.ts';
import { act, colorOf, line, loading, saved, setSettings, settings } from '../store.ts';
import { Btn, canFull, cx, goFull, openPanel, phoneLike, randomName, snd, useFocus, useFull, Win } from './bits.tsx';
import { Cloud, Icon, Token } from './icons.tsx';
import { figure, type Key, langName, t } from './text.ts';

/** The server leaves out I and O. */
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ', clean = (s: string) => [...s.toUpperCase()].filter((c) => LETTERS.includes(c)).slice(0, 4).join('');
const hashCode = () => { let c = ''; try { c = decodeURIComponent(location.hash.slice(1)).toUpperCase(); } catch { /* broken link */ } return /^[A-Z]{4}$/.test(c) ? c : ''; };
const named = () => { if (!settings.value.name.trim()) setSettings({ name: randomName() }); };

function NameField({ first, onEnter }: { first?: boolean; onEnter: () => void }) {
  return (
    <div class="name"><label for="nm">{t('yourName')}</label>
      <input id="nm" type="text" maxLength={14} autocomplete="nickname" autocapitalize="words" spellcheck={false} enterkeyhint="done" placeholder={t('typeName')} value={settings.value.name} data-nav data-first={first ? '' : undefined}
        onInput={(e) => setSettings({ name: e.currentTarget.value })} onBlur={() => { scrollTo(0, 0); act.seat?.(); }} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); e.currentTarget.blur(); onEnter(); } }} />
      <Btn icon="dice" label={t('diceName')} bare onClick={() => { setSettings({ name: randomName() }); act.seat?.(); }} />
    </div>
  );
}
/** The six figures in a row. taken: chosen by somebody else. */
export function Tokens({ value, taken = [], set, label, seat }: { value: number; taken?: number[]; set: (n: number) => void; label: string; seat?: number }) {
  return <div class="tokens" role="radiogroup" aria-label={label}>{TOKENS.map((q, i) => <button key={q.id} type="button" role="radio" aria-checked={i === value} aria-label={figure(i)} title={figure(i)} class={cx(i === value && 'on')} disabled={i !== value && taken.includes(i)} data-nav onClick={() => { snd('pick'); set(i); }}><Token t={i} seat={seat} /></button>)}</div>;
}
function JoinCard({ back }: { back: () => void }) {
  const [code, set] = useState(''), ref = useRef<HTMLDivElement>(null); useFocus(ref);
  const put = (c: string) => { const n = clean(c); if (n.length > code.length) snd('letter'); set(n); }, go = (c = code) => { if (c.length === 4) { named(); act.join(c); } else snd('no'); };
  return (
    <Win title={t('joinHead')} box={ref} scope cls="join" onClose={back} foot={<div class="btns two"><Btn skin="red" label={t('erase')} off={!code} onClick={() => set(code.slice(0, -1))} /><Btn skin="green" main label={t('joinBtn')} off={code.length < 4} onClick={() => go()} /></div>}>
      <p class="plain">{t('joinSub')}</p>
      <div class="slots">{[0, 1, 2, 3].map((i) => <span key={i} class={cx(i === code.length && 'at')}>{code[i]}</span>)}
        {/* Our own letters are below, so phones need not cover the screen with their keyboard. */}
        <input class="overlay" type="text" inputmode="none" autocomplete="off" autocapitalize="characters" spellcheck={false} aria-label={t('codeField')} value={code} data-nav data-first onInput={(e) => { put(e.currentTarget.value); e.currentTarget.value = clean(e.currentTarget.value); }} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); go(clean(e.currentTarget.value)); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); back(); } }} /></div>
      <div class="letters">{[...LETTERS].map((c) => <button key={c} type="button" data-nav disabled={code.length === 4} onClick={() => put(code + c)}>{c}</button>)}</div>
    </Win>
  );
}
function InviteCard({ code, back }: { code: string; back: () => void }) {
  const ref = useRef<HTMLDivElement>(null); useFocus(ref); const go = () => { named(); act.join(code); };
  return <Win title={t('joinHead')} box={ref} scope cls="join" foot={<div class="btns two"><Btn skin="red" label={t('notNow')} back onClick={back} /><Btn skin="green" main label={t('joinBtn')} onClick={go} /></div>}><p class="plain">{t('invited')}</p><div class="slots full">{[...code].map((c, i) => <span key={i}>{c}</span>)}</div><NameField first onEnter={go} /></Win>;
}
/** One number out of a few, as a row of round buttons on a line. */
export function Count({ value, from, to, set, off, first }: { value: number; from: number; to: number; set: (n: number) => void; off?: boolean; first?: boolean }) {
  return <div class="count" role="radiogroup" aria-label={t('players')}>{Array.from({ length: to - from + 1 }, (_, i) => from + i).map((n) => <button key={n} type="button" role="radio" aria-checked={n === value} class={cx(n === value && 'on')} disabled={off} data-nav data-first={first && n === value ? '' : undefined} onClick={() => { snd('click'); set(n); }}>{n}</button>)}</div>;
}
/** Several people with one device: how many. */
function PassPage({ back }: { back: () => void }) {
  const ref = useRef<HTMLDivElement>(null), [n, set] = useState(2); useFocus(ref);
  return <Win title={t('howMany')} box={ref} scope cls="here" onClose={back} foot={<Btn skin="green" main label={t('play')} cls="big" onClick={() => { named(); act.solo(n); }} />}><Count value={n} from={2} to={MAX_PLAYERS} set={set} first /><p class="plain">{t('howManySub')}</p></Win>;
}
/** Name and figure. */
function PlayerPage({ back }: { back: () => void }) {
  const ref = useRef<HTMLDivElement>(null), q = settings.value; useFocus(ref);
  return <Win title={t('yourPlayer')} box={ref} scope cls="who1" onClose={back} foot={<Btn skin="green" main label={t('gotIt')} onClick={back} />}><NameField onEnter={back} /><Tokens label={t('yourFigure')} value={q.token} set={(token) => setSettings({ token })} /></Win>;
}
export function LoadBar() { const { f, ready } = loading.value; return ready ? null : <div class="loadbar" role="progressbar" aria-valuenow={Math.round(f * 100)} aria-label={t('loading')}><span>{t('loading')}</span><i><b style={{ transform: `scaleX(${f})` }} /></i></div>; }
/** The sky behind title and lobby. */
export const Sky = () => <div class="sky" aria-hidden="true"><Cloud cls="c1" /><Cloud cls="c2" /><Cloud cls="c3" /><Cloud cls="c4" /></div>;
/** A way to play: a white card with a big picture, its name in two lines, the second one is the button. */
function Mode({ id, icon, onClick, first }: { id: 'vs' | 'pass' | 'net' | 'pals'; icon: string; onClick: () => void; first?: boolean }) {
  return <button type="button" class={cx('mode', `m-${id}`)} data-nav data-first={first ? '' : undefined} onClick={() => { snd('click'); onClick(); }}><span class="mtop"><span class="cube"><Icon n={icon} /></span></span><span class="mbow"><small>{t(`${id}1` as Key)}</small></span><span class="btn">{<b>{t(`${id}2` as Key)}</b>}</span><em>{t(`${id}3` as Key)}</em></button>;
}
/** The painted logo; plain letters if the file is not there. */
export function Logo() { const [bad, set] = useState(false); return bad ? <h1 class="logo letters1">BUSINESS<small>GAME ONLINE</small></h1> : <h1 class="logo"><img src="/business/title-logo.svg" alt="Business Game Online" draggable={false} onError={() => set(true)} /></h1>; }
/** The board of the title; without it the sky alone is fine too. */
function Hero() { const [bad, set] = useState(false); return bad ? <div class="hero plain1"><span>{TOKENS.map((_, i) => <Token key={i} t={i} />)}</span></div> : <div class="hero"><img src="/business/title.svg" alt="" draggable={false} onError={() => set(true)} /></div>; }

export function TitleScreen() {
  const [mode, set] = useState<'main' | 'join' | 'invite' | 'here' | 'player'>('main'), [code, setCode] = useState(''), ref = useRef<HTMLDivElement>(null), q = settings.value, full = useFull(), home = () => set('main');
  useEffect(() => {
    const look = () => { const c = hashCode(); if (!c) return; if (settings.value.name.trim()) act.join(c); else { setCode(c); set('invite'); } };
    // The game may already be on its way in with the code from the address.
    if (line.value === 'none') look(); addEventListener('hashchange', look); return () => removeEventListener('hashchange', look);
  }, []);
  useFocus(ref, mode);
  const page = (x: ComponentChildren) => <div class="center"><Sky />{x}</div>;
  if (line.value === 'connecting' || line.value === 'lost') return page(<Win title={t('finding')} scope cls="wait"><Btn skin="red" label={t('cancel')} back first onClick={() => act.leave()} /></Win>);
  if (mode === 'join') return page(<JoinCard back={home} />);
  if (mode === 'here') return page(<PassPage back={home} />);
  if (mode === 'player') return page(<PlayerPage back={home} />);
  if (mode === 'invite') return page(<InviteCard code={code} back={() => { history.replaceState(null, '', location.pathname + location.search); home(); }} />);
  const g = saved.value;
  return (
    <div class="title" ref={ref}><Sky />
      <div class="tops"><Btn icon="back" label={t('games')} cls="small" onClick={() => act.hub()} /><button type="button" class="btn s-blue small" data-nav aria-label={t('langBtn')} onClick={() => { snd('click'); setSettings({ lang: q.lang === 'en' ? 'hi' : 'en' }); }}><b>{q.lang === 'en' ? langName('hi') : langName('en')}</b></button></div>
      <div class="show"><Logo /><Hero /></div>
      <div class="startbox">
        <div class="strip1"><button type="button" class="self" data-nav aria-label={`${t('yourPlayer')}: ${q.name}`} onClick={() => { snd('click'); set('player'); }}><span class="face" style={{ '--c': colorOf(1) }}><Token t={q.token} /></span><b>{q.name.trim() || t('typeName')}</b><Icon n="pen" /></button>
          <Btn icon="pages" label={t('rules')} bare cls={cx('plainic', !q.seenHelp && 'new')} onClick={() => openPanel('help')} /><Btn icon="cog" label={t('settings')} bare cls="plainic" onClick={() => openPanel('settings')} />{!full && phoneLike() && canFull() ? <Btn icon="full" label={t('fullScreen')} bare cls="plainic" onClick={() => void goFull(true)} /> : null}</div>
        {g ? <Btn skin="green" label={t('goOn')} sub={g.round ? t('goOnSub', { names: g.names.join(', '), n: g.round }) : g.names.join(', ')} cls="wide" onClick={() => act.resume()} /> : null}
        <div class="modes"><Mode id="vs" icon="bot" first onClick={() => { named(); act.solo(1); }} /><Mode id="pass" icon="phone" onClick={() => set('here')} /><Mode id="net" icon="globe" onClick={() => { named(); act.create(); }} /><Mode id="pals" icon="people" onClick={() => set('join')} /></div>
      </div>
      <LoadBar />
    </div>
  );
}
