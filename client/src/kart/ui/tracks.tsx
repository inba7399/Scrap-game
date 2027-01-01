/** Choosing the track (the host in the lobby, or everybody by vote), and the short wait while it is set up. */
import type { ComponentChildren } from 'preact';
import { useRef } from 'preact/hooks';
import { trackDef, trackOf, TRACKS } from '../../../../shared/kart/tracks/index.ts';
import { CLASSES } from '../../../../shared/kart/types.ts';
import { steering } from '../input/tilt.ts';
import { act, device, loading, me, pictures, room } from '../store.ts';
import { Btn, Clock, closePanel, cx, Dot, Head, openPanel, Seg, snd, useFocus } from './bits.tsx';
import { Act, Icon } from './icons.tsx';
import { Big } from './letters.tsx';
import { outlineUrl } from './map.ts';
import { TiltCall, TrackBar } from './title.tsx';

export const MenuBtn = () => <Btn icon="menu" bare label="Menu" cls="menubtn" onClick={() => openPanel('pause')} />;
/** Photo of the track with its plan in the corner; without a photo the plan alone, on the colours of its room. */
export function TrackPic({ id }: { id: string }) { const src = pictures.value[`track:${id}`], t = trackOf(id); return <span class={cx('tpic', `in-${t.def.world}`, !src && 'bare')}>{src ? <img class="photo" src={src} alt="" draggable={false} /> : null}<img class="way" src={outlineUrl(t)} alt="" draggable={false} /></span>; }

/** The rooms in the order of the tracks, two tracks in each. */
const ROOMS = [...new Set(TRACKS.map((t) => t.world))].map((world) => ({ world, place: TRACKS.find((t) => t.world === world)!.place, tracks: TRACKS.filter((t) => t.world === world) }));
function Rooms({ on, pick, tags }: { on: string | undefined; pick: (id: string) => void; tags?: (id: string) => ComponentChildren }) {
  return (
    <div class="rooms" role="radiogroup" aria-label="Tracks">{ROOMS.map((r) => (
      <section key={r.world} class={`room in-${r.world}`}><h3>{r.place}</h3>{r.tracks.map((t) => (
        <button key={t.id} type="button" role="radio" aria-checked={on === t.id} class={cx('tcard', on === t.id && 'on')} data-ui data-nav data-first={(on ?? TRACKS[0]!.id) === t.id ? '' : undefined} onClick={() => { snd('pick'); pick(t.id); }}>
          <TrackPic id={t.id} /><span class="ttxt"><Big text={t.name} /><small>{t.about}</small></span>{tags ? <span class="tags">{tags(t.id)}</span> : null}{on === t.id ? <span class="tick"><Icon n="check" /></span> : null}
        </button>))}</section>))}
    </div>
  );
}
const SPEED = CLASSES.map((c, v) => ({ v, t: c.name }));
/** The host chooses for everybody. */
export function TracksPanel() {
  const ref = useRef<HTMLDivElement>(null), s = room.value?.settings; useFocus(ref); if (!s) return null; const vote = s.track === 'vote';
  return (
    <div class="full tracks" ref={ref} data-scope data-ui role="dialog" aria-label="Track and speed">
      <header class="bar"><Head text="Track" /><Btn skin={vote ? 'green' : 'dark'} icon={vote ? 'check' : undefined} label="Everybody votes" on={vote} onClick={() => act.set({ track: vote ? TRACKS[0]!.id : 'vote' })} /><span class="grow" /><Seg label="Speed" value={s.speed} options={SPEED} set={(speed) => act.set({ speed })} /><Btn skin="go" icon="check" label="Done" back onClick={closePanel} /></header>
      <Rooms on={vote ? undefined : s.track} pick={(track) => act.set({ track })} />
    </div>
  );
}
export function VoteScreen() {
  const s = room.value!, ref = useRef<HTMLDivElement>(null), mine = s.votes[me.value]; useFocus(ref);
  return (
    <div class="full tracks" ref={ref} data-ui>
      <header class="bar"><MenuBtn /><Head text="Vote for a track" /><span class="grow" /><span class="note">{s.settings.races > 1 ? `Race ${s.race} of ${s.settings.races}` : ''}</span><Clock /></header>
      <Rooms on={mine} pick={(t) => act.vote(t)} tags={(id) => s.seats.filter((q) => s.votes[q.id] === id).map((q) => <Dot key={q.id} id={q.id} />)} />
    </div>
  );
}

/** What the thumbs, keys or controller do, in one row. */
export function Controls() {
  const by = steering.value;
  if (device.value === 'touch') return <ul class="ctl"><li><Icon n={by === 'tilt' ? 'phone' : 'wheel'} />{by === 'tilt' ? 'Turn the phone to steer' : by === 'stick' ? 'Left thumb steers' : 'Arrows on the left steer'}</li><li><Icon n="drift" />Hold Drift in a bend, let go for a boost</li><li><Icon n="bolt" />Tap the bubble to use it</li><li><Icon n="turnback" />Hold to look back and aim backwards</li></ul>;
  return <ul class="ctl"><li><Act a="move" />steer</li><li><Act a="gas" />gas</li><li><Act a="brake" />brake, reverse</li><li><Act a="drift" />hop, hold to drift</li><li><Act a="item" />use power-up</li><li><Act a="look" />look and aim back</li></ul>;
}
/** Covers everything until the track is there; then the camera flies over it while the others get ready. */
export function LoadScreen() {
  const s = room.value!, t = trackDef(s.track), { f, ready } = loading.value;
  return (
    <div class={cx('load', ready && 'open')}>
      <div class={`cover in-${t.world}`} />
      <section class="pan railed poster"><TrackPic id={t.id} />
        <div class="ptxt"><p class="note">{s.settings.races > 1 ? `Race ${s.race} of ${s.settings.races}, ` : ''}{s.laps || t.laps} laps, {CLASSES[s.settings.speed]!.name.toLowerCase()}</p><h2><Big text={t.name} /></h2><p>{t.about}</p><Controls /></div>
      </section>
      <TiltCall />
      <div class="wait2"><TrackBar f={f} label="Setting up the track" /><p>{ready ? 'Waiting for the others' : 'Setting up the track'}</p></div>
    </div>
  );
}
