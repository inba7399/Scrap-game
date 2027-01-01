/** For the lab: a race of bots, drawn by the real picture. */
import { Bot } from '../../../shared/kart/bot.ts';
import { TRACKS, trackOf } from '../../../shared/kart/tracks/index.ts';
import { GO_TICK, type ItemId, itemNo, type KartEvent, PAINTS } from '../../../shared/kart/types.ts';
import { World } from '../../../shared/kart/world.ts';
import { trackFile } from './labtest.ts';
import type { Shot } from './view/api.ts';
import { createView } from './view/view.ts';
import { WORLDS } from './worlds/index.ts';
import { settings } from './store.ts';

export async function run() {
  const o = Object.fromEntries(new URLSearchParams(location.search)), say = document.getElementById('say')!, id = o.race || 'test', N = Number(o.cars ?? 6), def = await trackFile(id, o.world); if (!TRACKS.some((t) => t.id === id)) TRACKS.push(def);
  if (o.q) settings.value = { ...settings.value, quality: o.q as 'high' };
  const view = await createView(document.getElementById('view') as HTMLCanvasElement, WORLDS), t = trackOf(id), entries = Array.from({ length: N }, (_, i) => ({ id: i + 1, paint: i, car: i % 8 })), w = new World(t, { entries, speed: Number(o.speed ?? 1), items: o.items !== '0', laps: 99, seed: 5 }), bots = entries.map((_, i) => new Bot(Number(o.skill ?? 0.8), i + 3));
  view.seats(entries.map((e) => ({ ...e, name: PAINTS[e.paint]!.bot, color: PAINTS[e.paint]!.color }))); view.stage({ kind: 'race' }); await view.load(id, (f) => { say.textContent = `${Math.round(f * 100)} %`; });
  const step = (draw: boolean) => { w.step(w.karts.map((k, i) => bots[i]!.think(w, k, i))); if (draw) for (const e of w.events) view.event(e, 'pid' in e && e.pid === shot.me); }, shot: Shot = { tick: 0, dt: 0, karts: w.karts, things: w.things, boxes: w.boxes, buttons: w.buttons, seed: 5, me: Number(o.me ?? 1), back: false, mode: 'race' }; for (let i = 0; i < Number(o.from ?? GO_TICK - 70); i++) step(false);
  let last = performance.now(), due = 0, n = 0, t0 = last, info = ''; const lab = { ready: true, w, view, shot, slow: 1, stop: false, info: () => info, give: (q: ItemId, k = 0) => { const c = w.karts[k]!; c.item = itemNo(q); c.uses = 3; c.roll = 0; }, event: (e: KartEvent) => view.event(e, true),
    put: (q: { u: number; d?: number; path?: number; k?: number; v?: number }) => { const k = w.karts[q.k ?? 0]!, p = t.paths[q.path ?? 0]!, s = p.sOf(q.u), a = p.point(s, q.d ?? 0), i = Math.floor(s / p.step); Object.assign(k, { x: a.x, y: a.y, z: a.z, yaw: a.yaw, vx: Math.sin(a.yaw) * (q.v ?? 20), vz: Math.cos(a.yaw) * (q.v ?? 20), vy: 0, speed: q.v ?? 20, path: q.path ?? 0, i, loop: 0, d: q.d ?? 0 }); t.probe(k.x, k.y, k.z, k.path, i, w.spots[q.k ?? 0]!); } }; Object.assign(window, { lab });
  const frame = () => { const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000) * lab.slow; last = now; if (!lab.stop) for (due += dt * 60; due >= 1; due--) step(true); shot.tick = w.tick + due; shot.things = w.things; shot.dt = dt; view.frame(dt, shot); n++; if (now - t0 > 500) { const d = (view.debug as unknown as () => Record<string, unknown>)(); info = `${Math.round((n * 1000) / (now - t0))} FPS ${JSON.stringify(d)}`; say.textContent = info; n = 0; t0 = now; } requestAnimationFrame(frame); }; frame();
}
