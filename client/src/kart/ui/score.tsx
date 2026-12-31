/** After a race: who came when, and the points so far. After the last race: the cup. */
import { useRef } from 'preact/hooks';
import type { Finish } from '../../../../shared/kart/protocol.ts';
import { trackDef } from '../../../../shared/kart/tracks/index.ts';
import { act, colorOf, isHost, me, room, seatOf } from '../store.ts';
import { Btn, clock, Clock, cx, Head, nth, SeatFace, useFocus } from './bits.tsx';
import { Icon } from './icons.tsx';
import { Cut } from './letters.tsx';
import { MenuBtn } from './vote.tsx';

const Medal = ({ n }: { n: number }) => <span class={cx('medal', n < 4 && `m${n}`)}><Cut text={String(n)} /></span>;
function Row({ f, fast }: { f: Finish; fast: number }) {
  const q = seatOf(f.id); if (!q) return null;
  return (
    <tr class={cx(f.id === me.value && 'own')} style={{ '--c': colorOf(f.id) }}>
      <td><Medal n={f.place} /></td><td><SeatFace q={q} /></td><td class="nm"><b>{q.name}</b></td>
      <td class="tm">{f.time ? clock(f.time) : 'on the way'}</td><td class={cx('tm best', f.best === fast && fast > 0 && 'fast')}>{f.best ? clock(f.best) : '-'}</td>
      <td class="plus">+{f.points}</td><td class="sum"><Cut text={String(q.points)} /></td>
    </tr>
  );
}
export function ScoreScreen() {
  const s = room.value!, ref = useRef<HTMLDivElement>(null), list = [...s.results].sort((a, b) => a.place - b.place), fast = Math.min(...list.map((f) => f.best || Infinity)), more = s.race < s.settings.races; useFocus(ref, isHost.value);
  return (
    <div class="score" ref={ref}>
      <section class="k-card board" data-ui>
        <header><Head text={trackDef(s.track).name} /><span class="note">{s.settings.races > 1 ? `Race ${s.race} of ${s.settings.races}` : 'One race'}</span><Clock /></header>
        <div class="k-paper sheet"><table><thead><tr><th /><th /><th>Driver</th><th class="tm">Time</th><th class="tm best">Best lap</th><th class="plus">Race</th><th class="sum">Total</th></tr></thead><tbody>{list.map((f) => <Row key={f.id} f={f} fast={fast} />)}</tbody></table></div>
        <footer><MenuBtn />{isHost.value ? <Btn skin="amber" icon="flag" label={more ? 'Next race' : 'To the cup'} first onClick={() => act.next()} /> : <span class="note">{more ? 'The next race starts soon.' : 'The cup is about to be handed over.'}</span>}</footer>
      </section>
    </div>
  );
}
export function ResultsScreen() {
  const s = room.value!, ref = useRef<HTMLDivElement>(null), list = [...s.seats].filter((q) => !q.waiting).sort((a, b) => b.points - a.points), top = list[0]; useFocus(ref, isHost.value);
  const place = (i: number) => list.findIndex((q) => q.points === list[i]!.points) + 1;
  return (
    <div class="results" ref={ref}>
      {top ? <header class="k-red winner"><Icon n="crown" /><div><p>{s.settings.races > 1 ? 'The cup goes to' : 'The winner is'}</p><h2>{top.name}</h2></div></header> : null}
      <section class="k-card ranks" data-ui><ol>{list.map((q, i) => <li key={q.id} class={cx(q.id === me.value && 'own')} style={{ '--c': colorOf(q.id) }}><Medal n={place(i)} /><SeatFace q={q} /><b class="nm">{q.name}</b><span class="sum"><Cut text={String(q.points)} /></span></li>)}</ol></section>
      <footer data-ui><Btn skin="red" icon="back" label="Leave" onClick={() => act.leave()} />{isHost.value ? <Btn skin="amber" icon="flag" cut label="Again" cls="big" first onClick={() => act.next()} /> : <p class="chip">Waiting for the host.</p>}<Clock /></footer>
      <span class="unseen" role="status">{list.map((q, i) => `${place(i)}${nth(place(i))} ${q.name}`).join(', ')}</span>
    </div>
  );
}
