/** After a race: who came when, and the points so far. After the last race: the cup and the winners' stand. */
import { useRef } from 'preact/hooks';
import type { Finish } from '../../../../shared/kart/protocol.ts';
import { trackDef } from '../../../../shared/kart/tracks/index.ts';
import { act, colorOf, isHost, me, room, seatOf } from '../store.ts';
import { Btn, Car, clock, Clock, cx, Head, nth, useFocus } from './bits.tsx';
import { Icon } from './icons.tsx';
import { Big, Cut } from './letters.tsx';
import { MenuBtn } from './tracks.tsx';

const Medal = ({ n }: { n: number }) => <span class={cx('medal', n < 4 && `m${n}`)}><Cut text={String(n)} /></span>;
function Row({ f, fast }: { f: Finish; fast: number }) {
  const q = seatOf(f.id); if (!q) return null;
  return (
    <tr class={cx(f.id === me.value && 'own')} style={{ '--c': colorOf(f.id) }}>
      <td><Medal n={f.place} /></td><td><Car car={q.car} paint={q.paint} gone={!q.online} /></td><td class="nm"><b>{q.name}</b></td>
      <td class="tm">{f.time ? clock(f.time) : 'on the way'}</td><td class={cx('tm best', f.best === fast && fast > 0 && 'fast')}>{f.best ? clock(f.best) : '-'}</td>
      <td class="plus">+{f.points}</td><td class="sum"><Cut text={String(q.points)} /></td>
    </tr>
  );
}
export function ScoreScreen() {
  const s = room.value!, ref = useRef<HTMLDivElement>(null), list = [...s.results].sort((a, b) => a.place - b.place), fast = Math.min(...list.map((f) => f.best || Infinity)), more = s.race < s.settings.races; useFocus(ref, isHost.value);
  return (
    <div class="score" ref={ref}>
      <section class="pan railed board" data-ui>
        <header class="phead"><Head text={trackDef(s.track).name} /><span class="note">{s.settings.races > 1 ? `Race ${s.race} of ${s.settings.races}` : 'One race'}</span><Clock /></header>
        <table><thead><tr><th /><th /><th>Driver</th><th class="tm">Time</th><th class="tm best">Best lap</th><th class="plus">Race</th><th class="sum">Total</th></tr></thead><tbody>{list.map((f) => <Row key={f.id} f={f} fast={fast} />)}</tbody></table>
        <footer><MenuBtn />{isHost.value ? <Btn skin="go" icon="flag" label={more ? 'Next race' : 'To the winners'} first onClick={() => act.next()} /> : <span class="note">{more ? 'The next race starts soon.' : 'The winners are next.'}</span>}</footer>
      </section>
    </div>
  );
}
export function ResultsScreen() {
  const s = room.value!, ref = useRef<HTMLDivElement>(null), list = s.results.flatMap((r) => { const q = seatOf(r.id); return q ? [{ q, r }] : []; }), top = list[0]; useFocus(ref, isHost.value);
  return (
    <div class="results" ref={ref}>
      {top ? <header class="winner"><Icon n="cup" /><div><p>{s.settings.races > 1 ? 'The cup goes to' : 'The winner is'}</p><h2><Big text={top.q.name} rim /></h2></div></header> : null}
      <div class="rlow">
        <ol class="ranks" data-ui>{list.map(({ q, r }) => <li key={q.id} class={cx(q.id === me.value && 'own')} style={{ '--c': colorOf(q.id) }}><Medal n={r.place} /><Car car={q.car} paint={q.paint} /><span class="nm"><b>{q.name}</b><small>{r.points} points</small></span></li>)}</ol>
        <footer data-ui><Btn skin="red" icon="back" label="Leave" onClick={() => act.leave()} /><Clock />{isHost.value ? <Btn skin="go" icon="flag" cut label="Again" cls="big" first onClick={() => act.next()} /> : <p class="chip">Waiting for the host.</p>}</footer>
      </div>
      <span class="unseen" role="status">{list.map(({ q, r }) => `${r.place}${nth(r.place)} ${q.name}`).join(', ')}</span>
    </div>
  );
}
