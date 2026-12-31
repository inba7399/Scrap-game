/** After a race: every racer sits in a bucket on a hoist. Bolts are the counterweight; the more, the higher it goes.
 *  Whoever reaches the bell first wins the match. */
import { useEffect, useRef, useState } from 'preact/hooks';
import { TARGET, type Award, type AwardKind } from '../../../shared/protocol.ts';
import { sfx } from '../audio.ts';
import { colorOf } from '../game.ts';
import { isHost, left, mine, room, seatOf } from '../store.ts';
import { Btn, Face, SeatFace, Title, cx, game, useFocus } from './bits.tsx';
import { Icon, type IconName } from './icons.tsx';
import { Big, Stencil } from './stencil.tsx';

const WHY: Record<AwardKind, { t: string; icon: IconName; c: string }> = {
  goal: { t: 'Made it', icon: 'flag', c: '#ffb52e' }, easy: { t: 'Too easy', icon: 'flag', c: '#b9c0c6' }, first: { t: 'First', icon: 'jump', c: '#f3e8d0' },
  coin: { t: 'Gear coin', icon: 'coin', c: '#e9bd45' }, trap: { t: 'Trap hit', icon: 'skull', c: '#ff7a5c' }, brave: { t: 'Closest', icon: 'hand', c: '#6fd0b8' },
};
function story(a: Award[], n: number) {
  const home = a.filter((x) => x.kind === 'goal' || x.kind === 'easy').length;
  if (a.some((x) => x.kind === 'easy')) return 'Everyone made it. Too easy: only 1 bolt each.';
  if (a.some((x) => x.kind === 'brave')) return 'Nobody made it. 1 bolt for the one who came closest.';
  if (!home) return 'Nobody made it. No bolts this round.';
  return `${home} of ${n} made it. Reaching the goal is worth 3 bolts.`;
}

export function ScoreScreen() {
  const s = room.value!, seats = s.seats.filter((q) => !q.waiting || q.score > 0), aim = TARGET[s.settings.length], [shown, set] = useState(0), ref = useRef<HTMLDivElement>(null), round = s.round;
  useFocus(ref);
  useEffect(() => {
    set(0); const n = s.awards.length; if (!n) return;
    const gap = Math.min(620, 4300 / n); let k = 0, t = 0;
    const next = () => { const a = s.awards[k]; if (!a) return; set(++k); sfx(a.kind === 'coin' ? 'coin' : a.kind === 'trap' ? 'punch' : 'board', a.kind === 'trap' ? 0.6 : 1); t = window.setTimeout(next, gap); };
    t = window.setTimeout(next, 750); return () => clearTimeout(t);
  }, [round]);
  const seen = s.awards.slice(0, shown), later = s.awards.slice(shown), step = aim / 5;
  return (
    <div class="score" ref={ref}>
      <header class="bar plate dark" data-ui><Title text={`Round ${s.round}`} /><p>{story(s.awards, s.seats.filter((q) => !q.waiting).length)}<small>The first to {aim} bolts wins the match.</small></p>{isHost.value ? <Btn icon="right" label="Continue" first onClick={() => game.send({ t: 'next' })} /> : null}</header>
      <div class="hoists plate steel" data-ui>
        <div class="scale" aria-hidden="true"><div>{[5, 4, 3, 2, 1, 0].map((k) => <span key={k} class={k === 5 ? 'top' : ''} style={{ bottom: `calc(${k / 5} * (100% - var(--bk)))` }}><Stencil text={String(Math.round(k * step))} /></span>)}</div></div>
        {seats.map((q) => {
          const now = q.score - later.filter((a) => a.pid === q.id).reduce((n, a) => n + a.bolts, 0), h = Math.min(1, now / aim), tags = seen.filter((a) => a.pid === q.id), fresh = seen.at(-1)?.pid === q.id;
          return (
            <section key={q.id} class={cx('hoist', mine.value.includes(q.id) && 'own', h >= 1 && 'full')} style={{ '--c': colorOf(q.id), '--h': h.toFixed(3) }}>
              <i class="bell" />
              <div class="shaft"><i class="rope" /><span class="bucket"><SeatFace q={q} cls="lg" /><i class="pail" key={fresh ? shown : 0} data-hit={fresh ? '' : undefined}><Stencil text={String(now)} /></i></span></div>
              <b class="nm">{q.name}</b>
              <ul>{tags.map((a) => <li key={a.kind} style={{ '--t': WHY[a.kind].c }}><Icon n={WHY[a.kind].icon} /><b>+{a.bolts}</b>{WHY[a.kind].t}</li>)}</ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}

export function ResultsScreen() {
  const s = room.value!, w = seatOf(s.winner), list = [...s.seats].sort((a, b) => b.score - a.score || a.id - b.id), ref = useRef<HTMLDivElement>(null), host = isHost.value, ours = mine.value.includes(s.winner);
  useFocus(ref, host);
  return (
    <div class="results" ref={ref}>
      <header class="plate wood sign" data-ui style={{ '--c': w ? colorOf(w.id) : '#ffb52e' }}>
        <i class="beacon a" /><i class="beacon b" />
        {w ? <Face ch={w.ch} id={w.id} cls="xl" /> : null}
        <div><p>{ours ? 'You are the boss of the yard' : 'The boss of the yard'}</p><Big text={w?.name ?? 'Nobody'} cls="winner" /></div>
      </header>
      <ol class="plate steel ranks" data-ui>
        {list.map((q, i) => <li key={q.id} class={cx(mine.value.includes(q.id) && 'own', q.id === s.winner && 'first')} style={{ '--c': colorOf(q.id) }}><span class="pl"><Stencil text={String(list.findIndex((x) => x.score === q.score) + 1)} /></span><SeatFace q={q} /><b class="nm">{q.name}</b><span class="pts"><Stencil text={String(q.score)} /><Icon n="bolt" /></span></li>)}
      </ol>
      <div class="acts" data-ui>
        {host ? <Btn kind="go" icon="turn" stencil label="Play again" first cls="big" onClick={() => game.send({ t: 'next' })} /> : <p class="plate dark under">Waiting for the host. Back to the lobby in {left.value} s.</p>}
        <Btn kind="bad" icon="back" label="Leave" first={!host} onClick={() => game.leave()} />
      </div>
    </div>
  );
}
