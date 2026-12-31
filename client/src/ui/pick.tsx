/** The two screens where everybody chooses a card: the course vote and the draft of parts. */
import type { CSSProperties } from 'preact';
import { PARTS } from '../../../shared/catalog.ts';
import { LEVELS } from '../../../shared/levels.ts';
import type { RoomState } from '../../../shared/protocol.ts';
import { VOTE_COLS, colorOf } from '../game.ts';
import { cursors, device, mine, pictures, room, seatOf, sources } from '../store.ts';
import { Clock, SeatFace, Title, Who, cx, game, useTicker } from './bits.tsx';
import { Act, GROUPS } from './icons.tsx';

/** Which of our racers point at card i. With a finger there is no pointer to show. */
const pointing = (i: number, done: (id: number) => boolean) => mine.value.filter((id, k) => cursors.value[id] === i && !done(id) && (k > 0 || device.value !== 'touch'));
const Marks = ({ ids }: { ids: number[] }) => <>{ids.map((id, k) => <i key={id} class="mark" style={{ '--c': colorOf(id), '--k': String(k) }}><b>{mine.value.length > 1 ? seatOf(id)?.name : 'You'}</b></i>)}</>;

export function VoteScreen() {
  const s = room.value!, votes = Object.entries(s.votes).map(([id, l]) => [Number(id), l] as const);
  return (
    <div class="pick vote">
      <header class="bar plate dark" data-ui><Title text="Where to?" /><p>One vote is drawn. More votes for a course, better odds.</p><Clock /></header>
      <div class="cards" style={{ '--cols': String(VOTE_COLS) }}>
        {LEVELS.map((l, i) => {
          const here = votes.filter(([, v]) => v === l.id), at = pointing(i, () => false), pic = pictures.value[`level:${l.id}`];
          return (
            <button key={l.id} type="button" class={cx('card course', at.length && 'at', here.some(([id]) => mine.value.includes(id)) && 'mine')} data-ui onClick={() => game.vote(l.id)} style={{ '--c': colorOf(at[0] ?? mine.value[0] ?? 1) }}>
              <span class="pic">{pic ? <img src={pic} alt="" draggable={false} /> : null}</span>
              <span class="txt"><b>{l.name}</b><small>{l.blurb}</small></span>
              <span class="tags">{here.map(([id]) => { const q = seatOf(id); return q ? <SeatFace key={id} q={q} /> : null; })}</span>
              <Marks ids={at} />
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Seconds until a racer may pick, or 0. */
const waits = (s: RoomState, id: number) => Math.max(0, ((s.opens[id] ?? 0) - (game.session?.now() ?? 0)) / 1000);
export function DraftScreen() {
  const s = room.value!, own = mine.value.filter((id) => s.seats.some((q) => q.id === id && !q.waiting)), closed = own.some((id) => !s.hands[id] && waits(s, id) > 0);
  useTicker(closed);
  const n = s.draft.length, free = own.filter((id) => !s.hands[id]), open = free.some((id) => waits(s, id) === 0);
  return (
    <div class="pick draft">
      <header class="bar plate dark" data-ui>
        <Title text={`Round ${s.round}`} />
        <p class="turns">{own.length ? own.map((id) => {
          const h = s.hands[id], w = waits(s, id), many = own.length > 1;
          return <span key={id} class={cx('turn', !h && !w && 'go')}>{many ? <><Who id={id} />{' '}</> : null}{h ? <>{many ? 'took' : 'You took'} <b>{PARTS[h.type].name}</b></> : w ? <>{many ? 'picks' : 'You pick'} in <b class="sec">{w.toFixed(1)}</b> s</> : <><b>{many ? 'pick now' : 'Pick a part'}</b>{device.value === 'touch' && (sources.value[id] ?? 'any') === 'any' ? null : <Act a="jump" src={sources.value[id]} />}</>}</span>;
        }) : <span class="turn">You join in the next round.</span>}</p>
        <Clock />
      </header>
      <div class={cx('cards', n > 4 && 'rows2', !open && 'shut')} style={{ '--cols': String(Math.min(4, n)) }}>
        {s.draft.map((d, i) => {
          const p = PARTS[d.type], g = GROUPS[p.group], at = pointing(i, (id) => !!s.hands[id]), pic = pictures.value[`part:${d.type}`], who = d.by ? seatOf(d.by) : undefined;
          const style = { '--g': g.color, '--c': colorOf(d.by || (at[0] ?? own[0] ?? 1)), '--i': String(i) } as CSSProperties;
          return (
            <button key={i} type="button" class={cx('card part', at.length && 'at', d.by && 'taken')} disabled={!!d.by} data-ui style={style} onClick={() => game.pickDraft(i)}>
              <span class="hook" aria-hidden="true" />
              <span class="grp">{g.name}{p.count ? ` x${p.count}` : ''}</span>
              <span class="pic">{pic ? <img src={pic} alt="" draggable={false} /> : null}</span>
              <span class="txt"><b>{p.name}</b><small>{p.help}</small></span>
              {who ? <span class="stamp"><SeatFace q={who} /><b>{who.name}</b></span> : null}
              <Marks ids={at} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
