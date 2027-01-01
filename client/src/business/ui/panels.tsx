/** The menu with the way out, settings, the log and the chat; and where the panels hang that cover the whole page. */
import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { CHAT } from '../../../../shared/business/protocol.ts';
import { handheld, pace } from '../../device.ts';
import type { Rate } from '../../pace.ts';
import { act, chat, colorOf, game, log, mine, offline, panel, type Quality, room, setSettings, settings } from '../store.ts';
import { Btn, canFull, Choice, closePanel, cx, Face, form, goFull, openPanel, phoneLike, shareRoom, Slider, snd, Toggle, useFocus, useFull, Win } from './bits.tsx';
import { Help } from './help.tsx';
import { Icon } from './icons.tsx';
import { type Key, t } from './text.ts';
import { about, who, words } from './words.ts';

const percent = (v: number) => `${Math.round(v * 100)}%`, opts = <T extends string | number>(...l: [T, Key | ''][]) => l.map(([v, k]) => ({ v, t: k ? t(k) : String(v) }));
const Tongue = () => <Choice label={t('language')} value={settings.value.lang} options={[{ v: 'en', t: 'English' }, { v: 'hi', t: 'हिंदी' }]} set={(lang) => setSettings({ lang })} />;
const Loud = () => { const q = settings.value; return <><Slider label={t('music')} value={q.music} show={percent} set={(music) => setSettings({ music })} /><Slider label={t('effects')} value={q.sfx} show={percent} set={(sfx) => setSettings({ sfx })} /></>; };
const Full = () => { const full = useFull(); return canFull() ? <Toggle label={t('fullScreen')} value={full} set={(v) => void goFull(v)} /> : null; };
/** What one needs in the middle of a game, and the way out of it. At one device the game stands still meanwhile (session.ts), on the internet it cannot. */
function Menu() {
  const ref = useRef<HTMLDivElement>(null), s = room.value, net = s && !offline.value; useFocus(ref);
  return (
    <Win tone="purple" title={t(net ? 'menu' : 'pause')} box={ref} scope cls="menu" onClose={() => closePanel(true)}>
      <section class="group"><Loud /><Tongue /><Full /></section>
      <div class="btns two"><Btn label={t('howTo')} onClick={() => openPanel('help')} /><Btn label={t('moreSettings')} onClick={() => openPanel('settings')} /></div>
      {net && s.phase !== 'over' ? <Btn icon={phoneLike() ? 'share' : 'copy'} label={`${t('invite')}: ${s.code}`} onClick={() => void shareRoom()} /> : null}
      <section class="leaving"><h3>{t('leaveAsk')}</h3>{s?.phase === 'play' ? <p class="plain">{net ? t('leaveNet', { code: s.code }) : t('leaveHome')}</p> : null}
        <div class="btns two"><Btn skin="red" label={t('yes')} onClick={() => { closePanel(true); act.leave(); }} /><Btn skin="green" label={t('no')} first onClick={() => closePanel(true)} /></div></section>
    </Win>
  );
}
function SettingsPanel() {
  const ref = useRef<HTMLDivElement>(null), q = settings.value; useFocus(ref);
  const keys: [string, string][] = [['Space', t('kMain')], ['T', t('trade')], ['B', t('build')], ['S', t('sell')], ['M', t('mortgage')], ['R', t('redeem')], ['L', t('log')], ['C', t('chat')], ['← ↑ → ↓', t('kArrows')], ['Esc', t('kEsc')]], pad: [string, string][] = [[t('pStick'), t('move')], [t('pDown'), t('press')], [t('pRight'), t('back')], [t('pLeft'), t('trade')], [t('pUp'), t('build')], [t('pStart'), t('menu')]];
  return (
    <Win tone="purple" title={t('settings')} box={ref} scope cls="settings" onClose={() => closePanel()}>
      <section class="group"><Tongue /><Loud /></section>
      <section class="group"><Choice label={t('speed')} note={t('speedNote')} value={q.speed} options={opts([1, 'normal'], [2, 'quick'], [3, 'atOnce'])} set={(speed) => setSettings({ speed })} />
        {phoneLike() ? <Toggle label={t('rumble')} value={q.rumble} set={(rumble) => setSettings({ rumble })} /> : null}</section>
      <section class="group"><Choice<Quality> label={t('quality')} value={q.quality} options={opts<Quality>(['auto', 'auto'], ['low', 'low'], ['medium', 'medium'], ['high', 'high'])} set={(quality) => setSettings({ quality })} />
        {handheld ? <Choice<Rate> label={t('rate')} note={t('rateNote')} value={q.rate} options={opts<Rate>(['full', 'most'], ['60', ''], ['30', ''])} set={(rate) => { pace.limit = Infinity; setSettings({ rate }); }} /> : null}<Full /></section>
      {phoneLike() ? null : <section class="group keysheet"><h4>{t('keys')}</h4><dl>{keys.map(([k, w]) => <div key={k}><dt><kbd>{k}</kbd></dt><dd>{w}</dd></div>)}</dl><h4>{t('controller')}</h4><dl>{pad.map(([k, w]) => <div key={k}><dt>{k}</dt><dd>{w}</dd></div>)}</dl></section>}
    </Win>
  );
}

/** Newest at the bottom, where the eye is; it follows by itself. */
export function LogList() {
  const end = useRef<HTMLOListElement>(null), l = log.value, n = l.at(-1)?.id;
  // Only whole lines: what sticks out at the top is cut away.
  const trim = () => { const e = end.current; if (!e) return; const top = e.scrollTop, li = top > 1 ? ([...e.children] as HTMLElement[]).find((x) => x.offsetTop >= top - 2) : undefined; e.style.clipPath = li ? `inset(${Math.max(0, li.offsetTop - top)}px 0 0)` : ''; };
  useLayoutEffect(() => { const e = end.current; if (e) { e.scrollTop = e.scrollHeight; trim(); } }, [n]);
  const rows = l.flatMap((q) => { const w = words(q.e); return w ? [<li key={q.id} style={{ '--c': about(q.e) ? colorOf(about(q.e)) : '#9fb4c9' }}>{w}</li>] : []; });
  return rows.length ? <ol class="scroll loglist" ref={end} onScroll={trim}>{rows}</ol> : <p class="none">{t('logNone')}</p>;
}
export function LogPanel() {
  const ref = useRef<HTMLDivElement>(null); useFocus(ref);
  return <Win title={t('log')} box={ref} scope shut="l" cls="sheet logp" onClose={() => closePanel(true)} foot={game.value ? <p class="stock"><Icon n="house" />{game.value.houses}<Icon n="hotel" />{game.value.hotels}<span>{t('bankHas', { h: game.value.houses, k: game.value.hotels })}</span></p> : undefined}><LogList /></Win>;
}
/** Ready-made sentences for everybody, so that it also works for children and across languages; typing only in rooms on the internet. Everything is shown as plain text. */
export function ChatPanel() {
  const ref = useRef<HTMLDivElement>(null), end = useRef<HTMLDivElement>(null), box = useRef<HTMLInputElement>(null), l = chat.value; useEffect(() => { const e = end.current; if (e) e.scrollTop = e.scrollHeight; }, [l.length]);
  const send = () => { const e = box.current; if (!e?.value.trim()) return; act.chat(e.value); e.value = ''; };
  return (
    <Win title={t('chat')} box={ref} scope shut="c" cls="sheet chatp" onClose={() => closePanel(true)}>
      <div class="scroll talk" ref={end}>{l.length ? l.map((q) => <p key={q.id} class={cx(mine.value.includes(q.seat) && 'own')} style={{ '--c': colorOf(q.seat) }}><Face id={q.seat} /><span><b>{who(q.seat)}</b>{q.n >= 0 ? t(`say${q.n % 8}` as Key) : q.text}</span></p>) : <p class="none">{t('chatNone')}</p>}</div>
      <div class="says">{Array.from({ length: 8 }, (_, n) => <button key={n} type="button" data-nav onClick={() => { act.emote(n); if (form.value === 'tall') closePanel(true); }}>{t(`say${n}` as Key)}</button>)}</div>
      {offline.value ? null : <form class="type" onSubmit={(e) => { e.preventDefault(); send(); }}><input ref={box} type="text" maxLength={CHAT} placeholder={t('write')} aria-label={t('write')} enterkeyhint="send" autocomplete="off" data-nav onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); send(); } }} onBlur={() => scrollTo(0, 0)} /><button type="submit" class="btn s-green bare" data-nav aria-label={t('send')} onClick={() => snd('click')}><Icon n="send" /></button></form>}
    </Win>
  );
}
/** The ones that cover the page and are also there without a game. */
const OVER = { menu: Menu, settings: SettingsPanel, help: Help } as const;
export function Panels() {
  const P = OVER[panel.value as keyof typeof OVER]; if (!P) return null;
  return <div class="shade" onPointerDown={(e) => { if (e.target === e.currentTarget) closePanel(); }}><P /></div>;
}
