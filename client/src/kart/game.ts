/** Die-Cast Dash: joins the room, the picture, the input, the sound and the screens. */
import { effect } from '@preact/signals';
import { covered, handheld, pace } from '../device.ts';
import { wanted } from '../pace.ts';
import { Bot } from '../../../shared/kart/bot.ts';
import type { KartRoom } from '../../../shared/kart/protocol.ts';
import { trackOf } from '../../../shared/kart/tracks/index.ts';
import { CLASSES, type Drive, GO_TICK, type KartEvent, THING } from '../../../shared/kart/types.ts';
import * as input from './input/input.ts';
import { menuFrame } from './input/nav.ts';
import { LocalLink, OnlineLink } from './net/link.ts';
import { Session } from './net/session.ts';
import type { KartSound, Mood } from './sound.ts';
import * as st from './store.ts';
import type { KartView, Shot } from './view/api.ts';

const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
/** What the others read about a hit. */
const BY: Partial<Record<Extract<KartEvent, { k: 'hit' }>['what'], string>> = { rocket: 'a rocket', seeker: 'a hunter rocket', comet: 'a comet', fire: 'a fireball', zap: 'lightning', slime: 'slime', gold: 'Overdrive' };
const RUMBLE: Partial<Record<KartEvent['k'], [number, number]>> = { hit: [1, 380], wall: [0.5, 120], bump: [0.4, 90], land: [0.35, 80], boost: [0.45, 160], box: [0.25, 50], tier: [0.2, 40], shieldoff: [0.6, 160], fall: [0.7, 200] };

export class Game {
  ses: Session | null = null; /** For tests and for looking at the game without hands: a bot drives our car. */ auto = false;
  private bot: Bot | null = null; private last = 0; private slowAt = 0; private shot: Shot | null = null; private track = ''; private sound: KartSound | null = null; private mood = ''; private notes = 0; private lights = 0; private drives: Drive = { steer: 0, btn: 0 }; private inviting = false; /** Until then the picture behind a screen that covers it is drawn. */ private awake = 0;
  constructor(readonly view: KartView) {
    Object.assign(st.act, {
      create: () => this.open({ t: 'create' }), join: (code: string) => this.open({ t: 'join', code }), solo: () => this.open(null), leave: () => this.leave(),
      seat: () => { const { name, paint, car } = st.settings.value; this.ses?.send({ t: 'seat', name, paint, car }); this.show(); },
      ready: (on: boolean) => this.ses?.send({ t: 'ready', on }), set: (s: object) => this.ses?.send({ t: 'set', s }), bot: (add: boolean) => this.ses?.send({ t: 'bot', add }), kick: (id: number) => this.ses?.send({ t: 'kick', id }), start: () => this.ses?.send({ t: 'start' }), vote: (track: string) => this.ses?.send({ t: 'vote', track }), next: () => this.ses?.send({ t: 'next' }), emote: (n: number) => this.ses?.send({ t: 'emote', n }),
      hub: () => { this.leave(); location.href = '/'; }, pause: (on: boolean) => this.ses?.link.pause?.(on), sound: (name: string) => this.sound?.ui(name),
    } satisfies st.Actions);
    input.onDevice(() => { st.device.value = input.lastUsed; }); st.device.value = input.lastUsed;
    effect(() => { const s = st.settings.value; this.sound?.volume(s.music, s.sfx); });
    effect(() => { void st.settings.value.paint; void st.settings.value.car; void st.panel.value; this.show(); });
    // A picture that stands still (see frame) has to be drawn again when something about it changes.
    effect(() => { void st.settings.value; void st.panel.value; void st.room.value; void st.line.value; this.awake = performance.now() + 1200; }); addEventListener('resize', () => { this.awake = performance.now() + 1200; });
    addEventListener('pagehide', (e) => { if (!e.persisted) this.ses?.link.close(); });
    void this.hear(); void this.start();
  }
  private async hear() { const load = import.meta.glob<{ sound: KartSound }>('./audio.ts')['./audio.ts']; if (!load) return; try { this.sound = (await load()).sound; const s = st.settings.value; this.sound.volume(s.music, s.sfx); this.mood = ''; this.tune(); } catch (e) { console.warn('no sound:', e); } }
  private async start() {
    // A room in the address: straight in. Everybody else gets the title.
    const code = location.hash.replace('#', '').toUpperCase(); if (/^[A-Z]{4}$/.test(code)) { this.inviting = true; this.open({ t: 'join', code }); }
    st.pictures.value = await this.view.pictures(); st.loading.value = { f: 1, ready: true };
  }

  /* ---------- rooms ---------- */
  private open(how: { t: 'create' | 'join'; code?: string } | null) {
    this.ses?.close(); this.track = ''; let { name } = st.settings.value; const { paint, car } = st.settings.value; if (!name.trim()) { name = `Driver ${Math.floor(Math.random() * 90 + 10)}`; st.setSettings({ name }); }
    const who = { name, paint, car }; st.offline.value = !how; st.line.value = 'connecting'; st.feed.value = [];
    const ses: Session = new Session(how ? new OnlineLink({ ...how, ...who }) : new LocalLink(who), {
      me: (id) => { if (this.ses === ses || !this.ses) st.me.value = id; },
      state: (s, old) => { if (this.ses === ses) this.state(s, old); },
      event: (e, mine) => { if (this.ses === ses) this.event(e, mine); },
      status: (s) => { if (this.ses !== ses) return; if (s === 'closed') { const had = !!st.room.value; this.gone(); st.toast(had ? 'The connection is gone.' : 'The server cannot be reached.'); } else st.line.value = s; },
      no: (why) => { st.toast(why); this.sound?.ui('no'); }, error: (_c, msg) => { if (this.ses === ses) { this.gone(); st.toast(msg); } },
      emote: (id, n) => { this.view.emote(id, n); this.sound?.ui(`emote:${n}`); },
    }, { light: handheld }); this.ses = ses;
  }
  leave() { this.ses?.close(); this.gone(); }
  private gone() {
    this.ses = null; this.shot = null; this.track = ''; st.room.value = null; st.me.value = 0; st.line.value = 'none'; st.offline.value = false; st.map.karts = []; st.map.things = []; st.hud.light.value = -1; this.inviting = false;
    if (location.hash) history.replaceState(null, '', location.pathname + location.search); this.show(); this.tune();
  }
  private state(s: KartRoom, old: KartRoom | null) {
    const code = '#' + s.code; if (!st.offline.value && location.hash !== code) history.replaceState(null, '', location.pathname + location.search + code);
    st.room.value = s; st.line.value = 'open'; const fresh = old?.phase !== s.phase || old.race !== s.race || old.seed !== s.seed, h = st.hud;
    if (this.inviting) { this.inviting = false; const q = s.seats.find((k) => k.id === st.me.value); if (q) st.setSettings({ paint: q.paint, car: q.car }); }
    if (fresh) {
      if (s.phase === 'load' || s.phase === 'race') { if (this.track !== `${s.race}:${s.seed}`) { this.track = `${s.race}:${s.seed}`; void this.ready(s); } }
      if (s.phase === 'load') { h.light.value = -1; h.lap.value = 1; h.time.value = 0; h.best.value = 0; h.done.value = false; h.item.value = h.uses.value = h.tier.value = h.wheels.value = 0; h.wrong.value = h.boost.value = h.rolling.value = false; h.shield.value = h.gold.value = h.zap.value = h.alarm.value = 0; st.feed.value = []; if (handheld) pace.again(true); }
      this.bot = null; this.show(); this.tune();
    } else if (s.phase === 'lobby') this.show();
  }
  private async ready(s: KartRoom) {
    const key = this.track; this.view.seats(s.grid.flatMap((id) => { const q = s.seats.find((k) => k.id === id); return q ? [{ id, paint: q.paint, car: q.car, name: q.name, color: st.colorOf(id) }] : []; }));
    st.loading.value = { f: 0, ready: false };
    try { await this.view.load(s.track, (f) => { if (this.track === key) st.loading.value = { f, ready: false }; }); } catch (e) { console.error(e); st.toast('This track could not be loaded. Trying again.'); setTimeout(() => { if (this.track === key) void this.ready(s); }, 1500); return; }
    if (this.track === key) { st.loading.value = { f: 1, ready: true }; this.ses?.loaded(); }
  }
  /** What stands behind the screens. */
  private show() {
    const s = st.room.peek(), q = st.settings.peek();
    if (s && (s.phase === 'load' || s.phase === 'race' || s.phase === 'score')) this.view.stage({ kind: 'race' });
    else if (s?.phase === 'results') this.view.stage({ kind: 'podium', who: s.results.slice(0, 3).flatMap((r) => s.seats.filter((k) => k.id === r.id)).map((k) => ({ paint: k.paint, car: k.car })) });
    else { const mine = s?.seats.find((k) => k.id === st.me.peek()); this.view.stage({ kind: 'menu', paint: mine?.paint ?? q.paint, car: mine?.car ?? q.car, ...(st.panel.peek() === 'garage' ? { at: 0.25, up: 0.12 } : s ? { at: 0.25, up: 0.08 } : { at: 0.23, up: 0.1 }) }); }
  }
  private tune() { const s = st.room.peek(), p = s?.phase, m: Mood = p === 'load' || p === 'race' ? { at: 'race', track: s!.track } : p === 'score' ? { at: 'results' } : p === 'results' ? { at: 'podium' } : { at: 'menu' }, key = JSON.stringify(m); if (key === this.mood || !this.sound) return; this.mood = key; this.sound.hurry(false); this.sound.mood(m); }

  /* ---------- the race ---------- */
  private note(text: string, id: number) { st.feed.value = [{ id: ++this.notes, text, color: st.colorOf(id) }, ...st.feed.value].slice(0, 3); }
  private event(e: KartEvent, mine: boolean) {
    this.view.event(e, mine); this.sound?.event(e, mine, this.shot); const r = mine ? RUMBLE[e.k] : undefined; if (r) input.rumble(r[0] * ('f' in e ? 0.4 + 0.6 * Math.min(1, e.f) : 1), r[1]);
    const name = (id: number) => (id === st.me.value ? 'You' : (st.seatOf(id)?.name ?? '?')), h = st.hud;
    switch (e.k) {
      case 'light': h.light.value = e.n > 0 ? e.n : -1; break;
      case 'go': { h.light.value = 4; const n = ++this.lights; setTimeout(() => { if (n === this.lights) h.light.value = -1; }, 1100); break; }
      case 'hit': if (e.by && e.by !== e.pid && BY[e.what]) this.note(`${name(e.by)} hit ${e.pid === st.me.value ? 'you' : name(e.pid)} with ${BY[e.what]}`, e.by); else if (mine && e.what === 'slime') this.note('You slipped on your own slime', e.pid); break;
      case 'storm': this.note(`${name(e.pid)} called a thunderstorm`, e.pid); break; case 'gold': if (!mine) this.note(`${name(e.pid)} is in Overdrive`, e.pid); break;
      case 'lap': if (mine) { if (!h.best.value || e.time < h.best.value) h.best.value = e.time; const s = st.room.value; if (s && e.lap === trackOf(s.track).def.laps - 1) this.sound?.hurry(true); } break;
      case 'finish': if (!mine) this.note(`${name(e.pid)} has finished`, e.pid); else { h.done.value = true; h.time.value = e.time; h.place.value = e.place; } break;
      case 'start': if (mine && e.q === 2) st.toast('Perfect start!'); break; default:
    }
  }
  /** What our driver does in this tick. */
  private readonly drive = (): Drive => {
    const k = this.ses?.car, w = this.ses?.world, d = input.drive(w ?? undefined, k ?? undefined, w && k ? w.karts.indexOf(k) : 0); if (!k || !w) return d;
    if (this.auto) { this.bot ??= new Bot(0.8, 5); const n = w.karts.indexOf(k); return Object.assign(this.drives, this.bot.think(w, k, n)); }
    return d;
  };
  private board(shot: Shot) {
    const h = st.hud, s = st.room.value, ses = this.ses; if (!s || !ses) return; const k = shot.karts.find((q) => q.id === shot.me), top = CLASSES[s.settings.speed]!.top; st.map.karts = shot.karts.map((q) => ({ id: q.id, x: q.x, z: q.z, yaw: q.yaw, place: q.place, out: q.rescue > 0 })); st.map.things = shot.things.map((q) => ({ kind: q.kind, x: q.x, z: q.z })); if (!k) return;
    h.of.value = shot.karts.length; h.laps.value = trackOf(s.track).def.laps; h.lap.value = Math.min(h.laps.value, Math.max(1, k.lap + 1)); h.speed.value = Math.abs(k.speed); h.top.value = top; h.wheels.value = k.buttons; h.item.value = k.item; h.uses.value = k.uses; h.rolling.value = k.roll > 0; h.tier.value = k.tier; h.boost.value = k.boost > 0; h.draft.value = k.draft > 40; h.wrong.value = !!k.wrong && !k.done; h.shield.value = k.shield; h.gold.value = k.gold; h.zap.value = k.zap;
    if (!k.done) { h.place.value = k.place; h.time.value = Math.max(0, Math.floor(shot.tick) - GO_TICK); } else h.done.value = shot.me === st.me.value;
    let near = 0; for (const q of shot.things) if (q.kind !== THING.SLIME && q.owner !== k.id && (q.target === k.id || q.kind === THING.ROCKET || q.kind === THING.FIRE)) { const x = k.x - q.x, z = k.z - q.z, d = Math.hypot(x, z); if (d < (q.target === k.id ? 90 : 45) && x * q.vx + z * q.vz > d * Math.hypot(q.vx, q.vz) * 0.85 && (!near || d < near)) near = d; } h.alarm.value = near;
  }

  /* ---------- every picture ---------- */
  frame = (at = 0) => {
    requestAnimationFrame(this.frame); const s = st.room.peek(), p = s?.phase, open = st.panel.peek() !== 'none';
    if (handheld) { pace.fps = wanted({ race: (p === 'race' || p === 'load') && !open, busy: input.busy(), covered: covered(), rate: st.settings.peek().rate, limit: pace.limit }); if (!pace.due(at)) return; }
    // A menu with a turning car looks the same with 60 pictures a second as with 144.
    const now = performance.now(), menu = p !== 'race' && p !== 'load' && p !== 'score'; if (menu && !handheld && now - this.last < 12) return; const dt = clamp((now - this.last) / 1000, 0, 0.25); this.last = now; input.poll(); menuFrame();
    const shot = (this.shot = this.ses?.update(now, this.drive) ?? null), still = st.offline.peek() && open; // Nothing moves behind a menu that covers it: then the last picture stays and the machine rests.
    const rests = (menu && (p === 'vote' || (open && st.panel.peek() !== 'garage'))) || (st.offline.peek() && open && p === 'race'); if (!rests || now < this.awake) this.view.frame(dt, shot);
    this.sound?.frame(dt, shot && p === 'race' && !still ? shot : null, CLASSES[s?.settings.speed ?? 1]!.top);
    if (now - this.slowAt > 48) { this.slowAt = now; if (shot && p === 'race') this.board(shot); if (this.ses) { st.left.value = Math.round(this.ses.left * 10) / 10; st.ping.value = Math.round(this.ses.rtt); } }
    input.endFrame();
  };
}
