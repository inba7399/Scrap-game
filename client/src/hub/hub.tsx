/** The window where a game is chosen. Small on purpose: no 3D and nothing of the games in it. A new game needs one line in route.ts, a picture and a logo in public/hub/. */
import { render } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { findRoom } from '../kart/net/find.ts';
import './hub.css';
import { startNav } from './nav.ts';
import { cleanCode, GAMES, LETTERS, type GameId } from './route.ts';

type Open = (game: GameId, code: string) => Promise<void>;
/** Every game keeps its settings in this browser; the name is the same in all of them. */
const KEYS = ['ss-settings', 'pp-settings', 'ib-settings'];
const read = (k: string) => { try { return JSON.parse(localStorage.getItem(k) ?? '{}') as { name?: string }; } catch { return {}; } };
const loadName = () => KEYS.map((k) => read(k).name).find((n) => n?.trim()) ?? '';
const saveName = (name: string) => { for (const k of KEYS) try { localStorage.setItem(k, JSON.stringify({ ...read(k), name })); } catch { /* private mode */ } };

type Lock = ScreenOrientation & { lock?: (o: string) => Promise<void> };
const canFull = () => !!document.documentElement.requestFullscreen && document.fullscreenEnabled !== false;
async function goFull() { try { if (document.fullscreenElement) await document.exitFullscreen(); else { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); if (matchMedia('(pointer: coarse)').matches) await (screen.orientation as Lock).lock?.('landscape'); } } catch { /* not every browser can do it */ } }

const I = ({ d }: { d: string }) => <svg class="h-ico" viewBox="0 0 32 32" aria-hidden="true"><path d={d} /></svg>;
const FULL = 'M4 12V4h8M20 4h8v8M28 20v8h-8M12 28H4v-8', PLAY = 'M10 5l16 11-16 11z', BACK = 'M27 16H6M14 7l-9 9 9 9', DOOR = 'M6 4h13v24H6zM24 11l5 5-5 5M29 16H15', PEOPLE = 'M11 14a4.500 4.500 0 1 0-.1 0zM3 27c0-11 16-11 16 0zM22 14a4 4 0 1 0-1.500-7.700M22 18c5 0 7 4 7 9h-5';

const Picture = ({ g }: { g: (typeof GAMES)[number] }) => (
  <span class="h-pic"><img src={`/hub/${g.pic}`} alt="" draggable={false} /><img class="h-logo" src={`/hub/${g.id}-logo.svg`} alt="" draggable={false} /></span>
);

function Join({ open, back }: { open: Open; back: () => void }) {
  const [code, put] = useState(''), [say, tell] = useState(''), [busy, wait] = useState(false), input = useRef<HTMLInputElement>(null), phone = matchMedia('(pointer: coarse)').matches;
  useEffect(() => { if (!phone) input.current?.focus(); }, []);
  const set = (c: string) => { put(cleanCode(c)); tell(''); };
  const go = async (c = code) => {
    if (c.length < 4 || busy) return; wait(true); tell('Looking for the room');
    let game: GameId | null = null, down = false;
    try { game = await findRoom(c); } catch { down = true; }
    if (!game) { wait(false); tell(down ? 'The server does not answer. Try again in a moment.' : `There is no room ${c}. Check the letters with your friend.`); return; }
    try { await open(game, c); } catch (e) { wait(false); tell((e as Error).message); }
  };
  return (
    <div class="h-shade" onPointerDown={(e) => { if (e.target === e.currentTarget) back(); }}>
      <div class="h-join" role="dialog" aria-label="Join with a code" data-scope>
        <h2>Join with a code</h2><p>Type the four letters your friend sees. The right game opens by itself.</p>
        <div class="h-slots">{[0, 1, 2, 3].map((i) => <span key={i} class={i === code.length ? 'at' : ''}>{code[i]}</span>)}
          <input ref={input} type="text" inputMode="none" autocomplete="off" autocapitalize="characters" spellcheck={false} aria-label="Room code" value={code} data-nav onInput={(e) => { set(e.currentTarget.value); e.currentTarget.value = cleanCode(e.currentTarget.value); }}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void go(cleanCode(e.currentTarget.value)); } }} /></div>
        <div class="h-letters">{[...LETTERS].map((c) => <button key={c} type="button" data-nav disabled={code.length === 4 || busy} onClick={() => set(code + c)}>{c}</button>)}</div>
        <p class="h-say" role="status">{say}</p>
        <div class="h-acts"><button type="button" class="h-btn" data-nav data-back onClick={back}><I d={BACK} />Back</button><button type="button" class="h-btn" data-nav disabled={!code || busy} onClick={() => set(code.slice(0, -1))}>Erase</button><button type="button" class="h-btn go" data-nav disabled={code.length < 4 || busy} onClick={() => void go()}><I d={DOOR} />Join</button></div>
      </div>
    </div>
  );
}

function Hub({ open, note }: { open: Open; note: string }) {
  const [name, setName] = useState(loadName), [join, showJoin] = useState(false), [busy, wait] = useState<GameId | null>(null), [say, tell] = useState(note), [full, setFull] = useState(!!document.fullscreenElement);
  useEffect(() => { const f = () => setFull(!!document.fullscreenElement); document.addEventListener('fullscreenchange', f); return () => document.removeEventListener('fullscreenchange', f); }, []);
  const play = async (id: GameId) => { if (busy) return; wait(id); tell(''); try { await open(id, ''); } catch (e) { wait(null); tell((e as Error).message); } };
  return (
    <div class="h-room">
      <header class="h-bar">
        <h1>Pick a game</h1>
        <label class="h-name"><span>Your name</span><input type="text" maxLength={14} autocomplete="nickname" autocapitalize="words" spellcheck={false} enterkeyhint="done" placeholder="Type a name" value={name} data-nav onInput={(e) => { setName(e.currentTarget.value); saveName(e.currentTarget.value); }} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} onBlur={() => scrollTo(0, 0)} /></label>
        <button type="button" class="h-btn" data-nav onClick={() => showJoin(true)}><I d={DOOR} />Join with a code</button>
        {canFull() ? <button type="button" class="h-btn bare" data-nav aria-label={full ? 'Leave full screen' : 'Full screen'} title="Full screen" onClick={() => void goFull()}><I d={FULL} /></button> : null}
      </header>
      {say ? <p class="h-note" role="alert">{say}</p> : null}
      <main class="h-shelf" style={{ '--n': String(Math.min(3, GAMES.length)) }}>
        {GAMES.map((g, i) => (
          <button key={g.id} type="button" class={`h-card ${g.id} ${busy === g.id ? 'busy' : ''}`} data-nav data-first={i === 0 ? '' : undefined} disabled={!!busy && busy !== g.id} aria-label={`${g.name}. ${g.line} ${g.players}. Play`} onClick={() => void play(g.id)}>
            <Picture g={g} />
            <span class="h-text"><span class="h-line">{g.line}</span><span class="h-meta"><span class="h-kind">{g.kind}</span><span class="h-who"><I d={PEOPLE} />{g.players}</span></span></span>
            <span class="h-play"><I d={PLAY} />{busy === g.id ? 'Opening' : 'Play'}</span>
          </button>
        ))}
      </main>
      <p class="h-hint">Scrapyard Stampede and Patchwork Prix are played with the phone held sideways.</p>
      {join ? <Join open={open} back={() => showJoin(false)} /> : null}
    </div>
  );
}

let root: HTMLElement | null = null, stop: (() => void) | null = null;
export function openHub(open: Open, note = '') { if (!root) { root = document.createElement('div'); root.id = 'hub'; document.body.append(root); stop = startNav(root); } render(<Hub open={open} note={note} />, root); }
export function closeHub() { if (!root) return; stop?.(); render(null, root); root.remove(); root = null; }
