/** Choosing the car and its lacquer. The real car turns on its piece of track on the right, the screen leaves that half free. */
import { useRef } from 'preact/hooks';
import { CARS, PAINTS } from '../../../../shared/kart/types.ts';
import { act, me, mySeat, pictures, room, setSettings, settings, toast } from '../store.ts';
import { drawing } from './art.ts';
import { Btn, closePanel, cx, Head, snd, useFocus } from './bits.tsx';
import { Icon } from './icons.tsx';
import { Big } from './letters.tsx';
import { NameField } from './title.tsx';

const STATS = [['speed', 'Speed'], ['accel', 'Pick-up'], ['grip', 'Grip'], ['weight', 'Weight']] as const;
/** -2..2 as one to five pieces of a bar. */
const Stats = ({ car }: { car: number }) => <dl class="stats">{STATS.map(([k, t]) => { const n = (CARS[car]?.[k] ?? 0) + 3; return <div key={k}><dt>{t}</dt><dd class="bars" aria-label={`${n} of 5`}>{[0, 1, 2, 3, 4].map((i) => <i key={i} class={i < n ? 'on' : ''} />)}</dd></div>; })}</dl>;

export function Garage() {
  const ref = useRef<HTMLDivElement>(null), q = mySeat.value, car = q?.car ?? settings.value.car, paint = q?.paint ?? settings.value.paint, c = CARS[car]!; useFocus(ref);
  /** Another person in the room has this lacquer. Bots give theirs away. */
  const taken = (n: number) => room.value?.seats.find((k) => k.id !== me.value && !k.bot && k.paint === n);
  const takeCar = (n: number) => { snd('pick'); setSettings({ car: n }); act.seat?.(); }, takePaint = (n: number) => { const o = taken(n); if (o) { snd('no'); toast(`${o.name} drives in ${PAINTS[n]!.name}.`); return; } snd('pick'); setSettings({ paint: n }); act.seat?.(); };
  return (
    <div class="garage" ref={ref} data-scope role="dialog" aria-label="Garage">
      <section class="pan railed picks" data-ui>
        <header class="phead">{room.value ? <NameField /> : <Head text="Garage" />}<Btn skin="go" icon="check" label="Done" back onClick={closePanel} /></header>
        <div class="cars" role="radiogroup" aria-label="Choose your car">{CARS.map((k, i) => <button key={k.id} type="button" role="radio" aria-checked={i === car} class={cx('ctile', i === car && 'on')} data-nav data-first={i === car ? '' : undefined} onClick={() => takeCar(i)}><img src={pictures.value[`car:${i}`] || drawing(`car:${i}:${paint}`)} alt="" draggable={false} /><b>{k.name}</b></button>)}</div>
        <div class="paints" role="radiogroup" aria-label="Choose your colour">{PAINTS.map((k, i) => { const o = taken(i); return <button key={k.id} type="button" role="radio" aria-checked={i === paint} aria-label={o ? `${k.name}, taken by ${o.name}` : k.name} title={k.name} class={cx('swatch', i === paint && 'on', o && 'taken')} style={{ '--p': k.color }} data-nav onClick={() => takePaint(i)}><i>{i === paint ? <Icon n="check" /> : o ? <Icon n="cross" /> : null}</i></button>; })}</div>
      </section>
      <section class="pan carinfo" data-ui><h3><Big text={c.name} /><small>{PAINTS[paint]!.name}</small></h3><p>{c.about}.</p><Stats car={car} /></section>
    </div>
  );
}
