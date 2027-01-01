/** Only in development: /kart?demo=title|lobby|vote|load|race|score|results fills the screens with made-up data, to look at them without a game.
 *  More: &light=0..4 &item=3 &uses=3 &roll &tier=2 &alarm=20 &wrong &done &place=2 &lap=3 &feed &panel=pause|settings|help|garage|tracks|rules &guest &tilt=20 &steer=stick &pics=<address of a pics.json> */
import type { KartPhase, KartRoom } from '../../../../shared/kart/protocol.ts';
import { TRACKS, trackOf } from '../../../../shared/kart/tracks/index.ts';
import { drive, endFrame, poll } from '../input/input.ts';
import { menuFrame } from '../input/nav.ts';
import { fakeTilt } from '../input/tilt.ts';
import { act, colorOf, feed, fps, hud, left, line, loading, map, me, offline, panel, pictures, ping, room, setSettings, settings, toast, type Actions, type Panel } from '../store.ts';
import { mountUI } from './ui.tsx';

const q = new URLSearchParams(location.search), kind = q.get('demo') || 'title', num = (k: string, d: number) => (q.has(k) ? Number(q.get(k)) || 0 : d), has = (k: string) => q.has(k);
const NAMES = ['Turbo Wrench', 'Mia', 'Grandpa Joe', 'Bolt', 'Rusty', 'Shadow'], PAINT = [0, 4, 2, 1, 6, 5], CAR = [0, 4, 2, 1, 7, 6], track = q.get('track') ?? TRACKS[0]!.id;
function make(phase: KartPhase): KartRoom {
  const n = phase === 'lobby' ? 4 : 6, seats = Array.from({ length: n }, (_, i) => ({ id: i + 1, name: NAMES[i]!, paint: PAINT[i]!, car: CAR[i]!, bot: i >= 3, online: i !== 2, ready: i !== 1, waiting: false, points: [18, 14, 14, 9, 6, 5][i]!, wins: i === 1 ? 2 : 0 }));
  return {
    game: 'kart', code: 'KWXM', phase, race: 2, host: has('guest') ? 2 : 1, settings: { races: 3, speed: 1, items: true, fill: true, bots: 1, track: q.get('set') ?? 'vote' }, seats, ends: 0, track, votes: { 1: TRACKS[0]!.id, 4: TRACKS[0]!.id, 2: TRACKS[TRACKS.length - 1]!.id }, grid: [1, 2, 3, 4, 5, 6], seed: 1, startAt: 0, laps: 3,
    results: [3, 1, 2, 5, 4, 6].map((id, i) => ({ id, place: i + 1, time: i > 4 ? 0 : 7700 + i * 143, best: 2400 + ((i * 37) % 90), points: [10, 8, 6, 4, 3, 2][i]! })),
  };
}
const phase = (p: KartPhase) => { room.value = make(p); me.value = 1; line.value = 'open'; };
const log = (name: string) => (...a: unknown[]) => { console.debug('act', name, ...a); };
Object.assign(act, Object.fromEntries(['seat', 'ready', 'bot', 'kick', 'emote', 'pause', 'sound'].map((k) => [k, log(k)])), {
  create: () => phase('lobby'), join: () => phase('lobby'), solo: () => { offline.value = true; phase('lobby'); }, leave: () => { room.value = null; line.value = 'none'; }, start: () => phase('vote'), next: () => phase('vote'), hub: () => { location.href = '/'; },
  set: (s: object) => { room.value = { ...room.value!, settings: { ...room.value!.settings, ...s } }; }, vote: (t: string) => { room.value = { ...room.value!, votes: { ...room.value!.votes, 1: t } }; },
} satisfies Partial<Actions>);

loading.value = { f: 0.62, ready: !has('loading') }; ping.value = 24; fps.value = 60; left.value = num('left', 14);
if (has('steer')) setSettings({ steering: q.get('steer') as 'tilt' }); if (has('nogas')) setSettings({ autoGas: false }); if (!settings.value.name) setSettings({ name: 'Turbo Wrench' });
if (has('pics')) void fetch(q.get('pics')!).then(async (r) => { pictures.value = (await r.json()) as Record<string, string>; });
if (kind !== 'title') phase(kind as KartPhase);
document.getElementById('view')!.style.background = 'linear-gradient(#5f7c96, #8fa6b8 34%, #b8430a 35%, #ff8a3a 38%, #f26a1b 42%, #c9500c)';
if (kind === 'race') {
  const t = trackOf(track), n = t.road.n; hud.place.value = num('place', 1); hud.lap.value = num('lap', 2); hud.light.value = num('light', -1); hud.item.value = num('item', 0); hud.uses.value = num('uses', 1); hud.rolling.value = has('roll'); hud.tier.value = num('tier', 0); hud.boost.value = has('boost'); hud.alarm.value = num('alarm', 0); hud.wrong.value = has('wrong'); hud.done.value = has('done'); hud.best.value = 2534; hud.wheels.value = num('wheels', 7); hud.shield.value = has('shield') ? 100 : 0; hud.gold.value = has('gold') ? 100 : 0; hud.time.value = 4210;
  map.things = [{ kind: 1, x: t.road.x[40]!, z: t.road.z[40]! }, { kind: 4, x: t.road.x[200]!, z: t.road.z[200]! }];
  let s = 0; setInterval(() => {
    s += 1.2; hud.time.value += 3; hud.speed.value = 20 + Math.sin(s / 30) * 6;
    map.karts = [1, 2, 3, 4, 5, 6].map((id, i) => { const k = Math.floor(s + 60 - i * 16 + n) % n; return { id, x: t.road.x[k]!, z: t.road.z[k]!, yaw: Math.atan2(t.road.tx[k]!, t.road.tz[k]!), place: i + 1, out: false }; });
  }, 50);
  if (has('feed')) { let i = 0; const say = () => { const id = (++i % 3) + 1; feed.value = [{ id: i, text: ['You slipped on your own slime', 'Mia hit Grandpa Joe with a hunter rocket', 'Grandpa Joe called a thunderstorm'][id - 1]!, color: colorOf(id) }, ...feed.value].slice(0, 3); }; say(); say(); setInterval(say, 3000); }
  if (has('banner')) setTimeout(() => { hud.lap.value = hud.laps.value; }, 600);
}
mountUI(document.getElementById('ui')!);
if (has('tilt')) fakeTilt(num('tilt', 0)); if (has('panel')) panel.value = q.get('panel') as Panel; if (has('toast')) toast('Link copied. Send it to your friends.');
const loop = () => { poll(); menuFrame(); if (kind === 'race') Object.assign(window, { lastDrive: { ...drive() } }); endFrame(); requestAnimationFrame(loop); }; loop();
Object.assign(window, { hud, room, panel, settings, setSettings });
