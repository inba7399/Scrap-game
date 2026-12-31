/** Choosing the track, and the short wait while it is set up. */
import { useRef } from 'preact/hooks';
import { trackDef, trackOf, TRACKS } from '../../../../shared/kart/tracks/index.ts';
import { steering } from '../input/tilt.ts';
import { act, device, loading, me, pictures, room } from '../store.ts';
import { Btn, Clock, cx, Head, openPanel, SeatFace, snd, useFocus } from './bits.tsx';
import { Act, Icon } from './icons.tsx';
import { Cut } from './letters.tsx';
import { outlineUrl } from './map.ts';
import { TiltCall } from './title.tsx';

export const MenuBtn = () => <Btn icon="menu" bare label="Menu" cls="menubtn" onClick={() => openPanel('pause')} />;
/** Photo of the track with its plan in the corner; without a photo the plan alone. */
export function TrackPic({ id }: { id: string }) { const src = pictures.value[`track:${id}`], plan = outlineUrl(trackOf(id)); return <span class={cx('tpic', !src && 'bare')}>{src ? <img class="photo" src={src} alt="" draggable={false} /> : null}<img class="plan" src={plan} alt="" draggable={false} /></span>; }

export function VoteScreen() {
  const s = room.value!, ref = useRef<HTMLDivElement>(null), mine = s.votes[me.value], n = TRACKS.length; useFocus(ref);
  return (
    <div class="vote" ref={ref}>
      <header class="k-wood bar" data-ui><MenuBtn /><Head text="Where to?" /><span class="grow">{s.settings.races > 1 ? `Race ${s.race} of ${s.settings.races}` : ''}</span><Clock /></header>
      <div class={cx('cards', n > 4 && 'many')} style={{ '--n': String(n > 4 ? Math.ceil(n / 2) : n) }} role="radiogroup" aria-label="Vote for a track">
        {TRACKS.map((t, i) => (
          <button key={t.id} type="button" role="radio" aria-checked={mine === t.id} class={cx('k-paper tcard', mine === t.id && 'on')} data-ui data-nav data-first={i === 0 ? '' : undefined} onClick={() => { snd('pick'); act.vote(t.id); }}>
            <TrackPic id={t.id} /><span class="ttxt"><b>{t.name}</b><small>{t.place}</small></span>
            <span class="tags">{s.seats.filter((q) => s.votes[q.id] === t.id).map((q) => <SeatFace key={q.id} q={q} />)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** What the thumbs, keys or controller do, in one row. */
export function Controls() {
  const by = steering.value;
  if (device.value === 'touch') return <ul class="ctl"><li><Icon n={by === 'tilt' ? 'phone' : 'wheel'} />{by === 'tilt' ? 'Turn the phone to steer' : by === 'stick' ? 'Left thumb steers' : 'Arrows on the left steer'}</li><li><Icon n="drift" />Hold Drift in a bend, let go for a boost</li><li><Icon n="spark" />Tap the item to use it</li><li><Icon n="turnback" />Hold to look back and throw backwards</li></ul>;
  return <ul class="ctl"><li><Act a="move" />steer</li><li><Act a="gas" />gas</li><li><Act a="brake" />brake, reverse</li><li><Act a="drift" />hop, hold to drift</li><li><Act a="item" />use item</li><li><Act a="look" />look and throw back</li></ul>;
}
export function LoadScreen() {
  const s = room.value!, t = trackDef(s.track);
  return (
    <div class="load">
      <div class="k-card poster"><TrackPic id={t.id} />
        <div class="ptxt"><p class="note">{s.settings.races > 1 ? `Race ${s.race} of ${s.settings.races}` : 'One race'}{`, ${s.laps || t.laps} laps`}</p><h2><Cut text={t.name} /></h2><p class="place2">{t.place}</p><p>{t.about}</p><Controls /></div>
      </div>
      <TiltCall />
      <div class="loadbar big" role="progressbar" aria-valuenow={Math.round(loading.value.f * 100)} aria-label="Loading the track"><i><b style={{ transform: `scaleX(${loading.value.f})` }} /></i><span>{loading.value.ready ? 'Waiting for the others' : 'Setting up the track'}</span></div>
    </div>
  );
}
