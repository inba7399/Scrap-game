/** The picture: loads a track, draws the race, the car behind the menus and the winners' stand, and keeps an eye on how fast the machine is. */
import * as THREE from 'three';
import { handheld, pace } from '../../device.ts';
import { effect } from '@preact/signals';
import { frameOf } from '../../../../shared/kart/drive.ts';
import { newFrame, type Frame } from '../../../../shared/kart/track.ts';
import { trackOf } from '../../../../shared/kart/tracks/index.ts';
import { BUBBLES, CARS, GO_TICK, KEY, type KartEvent, type KartState } from '../../../../shared/kart/types.ts';
import { fps, room, settings } from '../store.ts';
import type { KartView, Look, Shot, Stage, World } from './api.ts';
import { Scenery } from './build.ts';
import { Chase } from './camera.ts';
import { BLUE, CELL, DEEP, Effects, FIRE, GOLD, GREEN, RED, TIER, WHITE, ZAP } from './fx.ts';
import { loadSet } from './geo.ts';
import { EXPOSURE, lin, Pipeline, QUALITY, U } from './gl.ts';
import { IDLE } from './idle.ts';
import { Label } from './labels.ts';
import { Props } from './props.ts';
import { Rig, type Stand } from './rig.ts';
import { LAMPS_AT } from './road.ts';
import { SHOW, sky, stand } from './show.ts';

const V = new THREE.Vector3(), W = new THREE.Vector3(), G = new THREE.Matrix4(), X = new THREE.Vector3(), TIERS = ['low', 'medium', 'high'] as const;
interface Seat { id: number; paint: number; car: number; name: string; color: string }
interface Actor { seat: Seat; rig: Rig; label: Label; fr: Frame; at: Stand & { vx: number; vz: number }; /** Parts of a puff and of a spark that are due. */ smoke: number; grit: number; scrape: number; side: number }
type Worlds = Record<string, () => Promise<{ world: World }>>;

export async function createView(canvas: HTMLCanvasElement, worlds: Worlds): Promise<KartView & { pipe: Pipeline; debug: () => object }> { const v = new View(canvas, worlds); await v.pipe.ready; return v; }
const make = (cars: Awaited<ReturnType<typeof loadSet>>, paint: number, car: number) => new Rig(cars.get(CARS[car]?.id ?? ''), paint);
class View implements KartView {
  readonly pipe: Pipeline; private cam = new THREE.PerspectiveCamera(61, 1, 0.3, 1400); private chase = new Chase(this.cam); private race = new THREE.Scene(); private move = new THREE.Group(); private fx = new Effects(); private scenery: Scenery | null = null; private props: Props | null = null; private actors = new Map<number, Actor>(); private t = 0; private kind: Stage['kind'] = 'menu'; private list: Seat[] = [];
  private menu = new THREE.Scene(); private plain: THREE.Group; private steps: THREE.Group | null = null; private shown: { key: string; rig: Rig } | null = null; private podium: { key: string; rigs: Rig[] } | null = null; private turn = 0.7; private wish: Stage = { kind: 'menu', paint: 0, car: 0 }; private busy = false; private loading = 0;
  private tier: 0 | 1 | 2 = 1; private late = 0; private calm = 0; private settled = 0; private frames = 0; private since = 0; /** The quality in use: chosen by hand or by itself. */ private level: 0 | 1 | 2 = 1; private lookOf: Look | null = null; private drawn = 0; private wide = 1;
  constructor(private canvas: HTMLCanvasElement, private worlds: Worlds) {
    this.pipe = new Pipeline(canvas); this.race.add(this.move, this.fx.group); this.tier = handheld ? 1 : 2; this.plain = stand(); this.menu.add(this.plain, sky(SHOW, true)); const again = () => { this.fit(); }; addEventListener('resize', again); addEventListener('orientationchange', () => setTimeout(again, 250)); effect(() => { void settings.value.quality; this.fit(); });
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); setTimeout(() => location.reload(), 400); });
  }
  private fit() { const q = settings.value.quality, n = q === 'auto' ? TIERS[this.tier] : q, w = Math.max(2, innerWidth), h = Math.max(2, innerHeight); this.pipe.size(w, h, QUALITY[n]); this.wide = w / h; this.level = TIERS.indexOf(n) as 0 | 1 | 2; }
  private light(l: Look) { if (this.lookOf === l) return; this.lookOf = l; this.pipe.look(l); this.pipe.stale = true; }

  /* ---------- the race ---------- */
  async load(id: string, progress: (f: number) => void = () => {}) {
    const n = ++this.loading, t = trackOf(id); if (this.scenery?.track === t) { progress(1); return; }
    const [{ world }] = await Promise.all([(this.worlds[t.def.world] ?? Object.values(this.worlds)[0]!)(), loadSet('cars')]); progress(0.1); if (n !== this.loading) return;
    this.drop(); const s = new Scenery(t, world); await s.load((f) => progress(0.1 + f * 0.85)); if (n !== this.loading) { s.dispose(); return; }
    this.scenery = s; this.props = new Props(t, this.fx); this.race.add(s.group); this.move.add(s.live, this.props.group); void this.cast(); this.pipe.stale = true; this.lookOf = null;
    // Everything is drawn once behind the loading picture, so that the first bend does not stutter.
    this.light(world.look); s.pick(new THREE.Vector3(1e6, 0, 0), true); this.race.updateMatrixWorld(true); await this.pipe.r.compileAsync(this.race, this.cam).catch(() => {}); this.settled = 0; progress(1);
  }
  private drop() { this.scenery?.live.removeFromParent(); this.scenery?.dispose(); this.scenery = null; this.props?.dispose(); this.props = null; this.fx.clear(); }
  seats(list: Seat[]) { this.list = list; void this.cast(); }
  private async cast() {
    const cars = await loadSet('cars');
    for (const [id, a] of this.actors) { const q = this.list.find((s) => s.id === id); if (!q || q.paint !== a.seat.paint || q.car !== a.seat.car || q.name !== a.seat.name) { a.rig.dispose(); a.label.dispose(); this.actors.delete(id); } }
    for (const s of this.list) if (!this.actors.has(s.id)) { const rig = make(cars, s.paint, s.car), label = new Label(s.name, s.color); rig.root.visible = false; this.move.add(rig.root); this.race.add(label.name, label.shout); this.actors.set(s.id, { seat: s, rig, label, fr: newFrame(), at: { vx: 0, vz: 0, x: 0, y: 0, z: 0, f: new THREE.Vector3(0, 0, 1), u: new THREE.Vector3(0, 1, 0) }, smoke: 0, grit: 0, scrape: 0, side: 1 }); }
  }
  private drive(a: Actor, k: KartState, dt: number, shot: Shot) {
    const own = k.id === shot.me, fr = frameOf(this.scenery!.track, k, a.fr), s = a.at, fx = this.fx, r = a.rig, d = V.set(k.x, k.y, k.z).distanceTo(this.cam.position), near = d < (handheld ? 45 : 110), e = k.ground ? 1 - Math.exp(-16 * dt) : 1 - Math.exp(-7 * dt);
    // The nose follows at once, the slope a little later: seams are not felt. In a loop everything follows at once.
    V.set(fr.ux, fr.uy, fr.uz); if (k.loop || s.u.dot(V) < 0.3) s.u.copy(V); else s.u.lerp(V, e).normalize(); s.f.set(fr.fx, fr.fy, fr.fz).addScaledVector(s.u, -(fr.fx * s.u.x + fr.fy * s.u.y + fr.fz * s.u.z)).normalize(); s.x = fr.x; s.y = fr.y; s.z = fr.z; s.vx = k.vx; s.vz = k.vz;
    r.root.visible = d < 320 && !(handheld && !own && this.cam.getWorldDirection(W).dot(V.set(k.x, k.y, k.z).sub(this.cam.position)) < -4); /* On phones nobody behind the camera is drawn. */ r.detail(handheld ? own && this.level > 0 : own || d < [6, 14, 45][this.level]!, handheld, handheld && !own && d > 24); if (!r.root.visible) { a.label.hide(); return; }
    r.thin(own || this.kind !== 'race' ? 1 : Math.max(0.12, Math.min(1, (d - 1.9) / 2.6))); r.put(k, dt, s); r.live(k, dt, this.t); a.label.frame(s.x, s.y, s.z, s.u.x, s.u.y, s.u.z, this.t, !own && d < 60 && !k.rescue, d); const id = k.id * 4; if (!near || k.rescue) { for (let i = 0; i < 4; i++) fx.skids.mark(id + i, 0, 0, 0, 0, 0, 0, false); return; }
    r.root.updateMatrixWorld(); const m = r.root.matrixWorld, few = handheld ? 0.5 : 1, sp = Math.abs(k.speed), drift = k.drift !== 0 && k.ground > 0, on = k.boost > 0, hot = k.tier ? TIER[k.tier]! : GOLD, vx = k.loop ? fr.fx * k.speed : k.vx, vy = k.loop ? fr.fy * k.speed : k.vy, vz = k.loop ? fr.fz * k.speed : k.vz;
    // On the track below the car: its dark patch, and light from flames and sparks.
    X.crossVectors(s.u, s.f); G.makeBasis(X, s.u, s.f).setPosition(s.x, s.y, s.z); fx.spots.put(G, 0.80 * Math.max(0, 1 - k.air / 14), on || k.gold > 0 ? BLUE : k.tier ? hot : BLUE, on || k.gold > 0 ? 0.34 + 0.05 * Math.sin(this.t * 43) : k.tier ? 0.12 : 0.03, k.zap > 0 ? 0.62 : 1);
    const away = 1 - Math.min(1, k.speed < 0 ? 1 : 0); for (const p of ['exhaustL', 'exhaustR']) {
      const w = r.where(p, W); if (!w) continue; w.applyMatrix4(m); X.set(0, -0.06, -1).transformDirection(m); const n = k.id * 2 + (p === 'exhaustL' ? 0 : 1);
      if (on || k.gold > 0) { fx.jet(w.x, w.y, w.z, X.x, X.y, X.z, 1.5 + 0.7 * k.push, 0.36, 1, this.t, n); if (Math.random() < dt * 34 * few) fx.spark(w.x, w.y, w.z, vx * 0.4 + X.x * 5, vy * 0.4 + 0.8, vz * 0.4 + X.z * 5, 0.035, Math.random() < 0.6 ? FIRE : BLUE, 3); }
      else if (k.btn & KEY.GAS && sp > 2 && away) fx.jet(w.x, w.y, w.z, X.x, X.y, X.z, 0.36 + 0.12 * Math.sin(this.t * 17 + n * 3), 0.10, 1, this.t, n);
    }
    const wheel = (x: number, z: number) => W.set(x, 0.08, z).applyMatrix4(m); a.smoke += dt * few * (drift ? 30 : k.spin > 0 ? 24 : on ? 9 : 0); while (a.smoke > 1) { a.smoke--; const w = wheel(a.side * 0.62, -0.68); a.side = -a.side; fx.smoke(w.x, w.y, w.z, vx * 0.3, vy * 0.3 + 0.4, vz * 0.3, 0.3, 0.75, drift || k.spin ? 0.30 : 0.14); }
    a.grit += dt * few * (drift ? 40 + k.tier * 26 : 0) + (a.scrape > 0 ? dt * few * 70 : 0); a.scrape = Math.max(0, a.scrape - dt); while (a.grit > 1) { a.grit--; const rub = a.scrape > 0, x = rub ? (a.side > 0 ? -0.72 : 0.72) : k.drift > 0 ? 0.66 : -0.66, w = rub ? W.set(x, 0.4, (Math.random() - 0.3) * 1.4).applyMatrix4(m) : wheel(x, -0.7); fx.spark(w.x, w.y, w.z, vx * 0.45, vy * 0.45 + 1.2, vz * 0.45, 0.032 + k.tier * 0.006, rub ? GOLD : hot, 5.5); }
    if (k.tier && drift) for (const x of [-0.66, 0.66]) { const w = wheel(x, -0.7); fx.s.now(CELL.star, w.x, w.y + 0.06, w.z, 0.5 + 0.16 * Math.sin(this.t * 50 + x), hot, 0.5, 0, this.t * 9 + x); }
    const line = k.ground > 0 && (drift || k.spin > 0); X.set(-0.1, 0, 0).transformDirection(m).multiplyScalar(0.11); for (let i = 0; i < 2; i++) { const w = W.set(i ? 0.6 : -0.6, 0.014, -0.66).applyMatrix4(m); fx.skids.mark(id + i, w.x, w.y, w.z, X.x, X.y, X.z, line); }
    if (k.gold > 0 && Math.random() < dt * 40 * few) fx.spark(k.x, k.y + 0.6, k.z, vx * 0.5, 2, vz * 0.5, 0.05, Math.random() < 0.5 ? WHITE : BLUE, 4);
    // Hit by lightning: little flashes run over the car.
    if (k.zap > 0 && (this.t * 23 + k.id) % 3 < 1.4) { const q = (Math.floor(this.t * 23) * 7.13) % 6.28; X.set(Math.cos(q), 0.4, Math.sin(q)).normalize(); fx.s.now(CELL.boltA, k.x + X.x * 0.3, k.y + 0.5, k.z + X.z * 0.5, 0.3, ZAP, 0.7, 0, 0, X.z, 0.3, -X.x, 0.6); }
  }
  /** Where a car is drawn, for effects that begin there. */
  private where(id: number) { const a = this.actors.get(id); return a && a.rig.root.visible ? a.at : null; }
  event(e: KartEvent, mine: boolean) {
    const fx = this.fx, at = (id: number) => this.where(id), shake = (n: number) => { if (mine && settings.value.shake) this.chase.shake(n); };
    switch (e.k) {
      case 'land': { const p = at(e.pid); if (p) fx.ring(p.x, p.y, p.z, 9, 2.6, 0.32); shake(0.28); break; } case 'trick': { const p = at(e.pid); if (p) fx.burst(p.x, p.y + 0.6, p.z, 14, 4, 0.05, GOLD); break; }
      case 'tier': { const p = at(e.pid); if (p) { fx.burst(p.x, p.y + 0.2, p.z, 14, 7, 0.05, TIER[e.n]!); fx.light(p.x, p.y + 0.3, p.z, 1.6, 0.22, TIER[e.n]!, 0.5); } break; }
      case 'boost': { const p = at(e.pid); if (p) { fx.light(p.x - p.f.x, p.y + 0.3, p.z - p.f.z, 1.7, 0.2, DEEP, 0.3, p.vx, 0, p.vz); fx.shock(p.x - p.f.x * 1.1, p.y + 0.4, p.z - p.f.z * 1.1, 1.15, 0.26, BLUE, 0.3, p.vx * 0.9, 0, p.vz * 0.9); if (e.by === 'wheels') fx.burst(p.x, p.y + 0.5, p.z, 26, 8, 0.05, GOLD); } shake(0.3); break; }
      case 'box': { const p = this.scenery?.track.boxes[e.box], i = this.props?.kind(e.box) ?? 0; if (p) { const c = lin(BUBBLES[i]!.color), q = [c.r * 3, c.g * 3, c.b * 3] as const, x = p.x + p.nx, y = p.y + p.ny, z = p.z + p.nz; fx.shock(x, y, z, 1.9, 0.3, q, 0.8); fx.light(x, y, z, 1.5, 0.2, q, 0.6); fx.burst(x, y, z, 16, 5, 0.04, q); } break; }
      case 'button': { const p = at(e.pid); if (p) fx.burst(p.x, p.y + 0.7, p.z, 7, 3, 0.05, GOLD); break; }
      case 'wall': fx.burst(e.x, e.y + 0.35, e.z, 8 + e.f * 18, 4 + e.f * 5, 0.045, GOLD); shake(0.25 + e.f * 0.5); break; case 'scrape': { const a = this.actors.get(e.pid); if (a) { a.scrape = 0.13; a.side = e.side; } break; }
      case 'bump': { const p = at(e.pid), q = at(e.other); if (p && q) fx.burst((p.x + q.x) / 2, p.y + 0.4, (p.z + q.z) / 2, 12, 6, 0.045, GOLD); shake(0.2 + e.f * 0.3); break; }
      case 'hit': { const p = at(e.pid); if (p) { const c = e.what === 'slime' ? GREEN : e.what === 'zap' || e.what === 'storm' ? ZAP : FIRE; fx.burst(p.x, p.y + 0.5, p.z, 18, 7, 0.055, c); fx.light(p.x, p.y + 0.6, p.z, 2.2, 0.28, c, 0.6); fx.ring(p.x, p.y, p.z, 9, 3, 0.4); if (e.what === 'slime') for (let i = 0; i < 12; i++) fx.s.add(CELL.drop, p.x, p.y + 0.2, p.z, (Math.random() - 0.5) * 9, 3 + Math.random() * 4, (Math.random() - 0.5) * 9, 0.7, 0.07 + Math.random() * 0.08, 0, GREEN, 0.35, 0.95, 16, 0.4, 0, 0); if (e.what === 'storm') this.strike(p); } shake(0.9); break; }
      case 'blast': { fx.blast(e.x, e.y, e.z, Math.min(6.5, e.r), e.what === 'comet' ? BLUE : FIRE); const d = V.set(e.x, e.y, e.z).distanceTo(this.cam.position); if (settings.value.shake && d < 40) this.chase.shake(0.9 * (1 - d / 40)); break; }
      case 'bounce': fx.burst(e.x, e.y + 0.4, e.z, 9, 5, 0.045, GOLD); break; case 'shieldoff': { const p = at(e.pid); if (p) { fx.shock(p.x, p.y + 0.5, p.z, 3, 0.35, BLUE, 0.7); fx.burst(p.x, p.y + 0.6, p.z, 22, 7, 0.05, BLUE); } break; }
      case 'zap': { const p = at(e.pid), q = e.to ? at(e.to) : null; if (p) fx.bolt(V.set(p.x + p.u.x * 0.7, p.y + p.u.y * 0.7, p.z + p.u.z * 0.7), q ? W.set(q.x + q.u.x * 0.5, q.y + q.u.y * 0.5, q.z + q.u.z * 0.5) : W.set(p.x + p.f.x * 5, p.y + 1, p.z + p.f.z * 5), ZAP, q ? 0.5 : 0.22, 1); break; }
      case 'storm': this.flash = 1; for (const a of this.actors.values()) if (a.seat.id !== e.pid && a.rig.root.visible) this.strike(a.at); break; case 'pins': this.scenery?.knock(e.n, e.vx, e.vz); shake(0.3); break;
      case 'rescue': if (mine) this.chase.cut(); break; case 'finish': { const p = at(e.pid); if (p) fx.chips(p.x, p.y + 1.5, p.z, 60, 6); break; } default:
    }
  }
  /** Lightning from above into a car. */
  private strike(p: Stand) { this.fx.bolt(V.set(p.x + 3, p.y + 20, p.z + 2), W.set(p.x, p.y + 0.5, p.z), ZAP, 0.4, 1.7); this.fx.light(p.x, p.y + 0.5, p.z, 2.2, 0.22, ZAP, 0.3); }
  private flash = 0; private intro = 0; /** Part of the width by which the car stands right of the middle. */ private shift = 0.2; /** And how far above it, as part of the height. */ private lift = 0;
  emote(pid: number, n: number) { this.actors.get(pid)?.label.say(n, this.t); }
  /** The three lamps of the start gate. */
  private lamps(tick: number) {
    const p = this.scenery!.track.road, go = tick >= GO_TICK; if (tick > GO_TICK + 150 || tick < 1) return; p.frame(LAMPS_AT.s + LAMPS_AT.z, 0, LAMPS_AT.h, this.fl); const f = this.fl, n = go ? 3 : Math.min(3, Math.floor(tick / 60)); LAMPS_AT.d(p.half[0]!).forEach((d, i) => { if (i < n) { const x = f.x + f.rx * d, y = f.y + f.ry * d, z = f.z + f.rz * d, c = go ? GREEN : RED; this.fx.s.now(CELL.drop, x, y, z, 0.5, c, 1.2); this.fx.s.now(CELL.glow, x, y, z, 1.7, c, 0.5); } });
  }
  private fl = newFrame();

  /* ---------- behind the menus ---------- */
  stage(s: Stage) { this.wish = s; if (s.kind !== this.kind) { this.kind = s.kind; this.settled = 0; if (s.kind === 'race') this.chase.cut(); } void this.dress(); }
  private async dress() {
    if (this.busy || this.wish.kind === 'race') return; this.busy = true; const cars = await loadSet('cars'); this.busy = false; const s = this.wish;
    if (s.kind === 'menu') { const key = `${s.paint},${s.car}`; if (this.shown?.key !== key) { this.shown?.rig.dispose(); const rig = make(cars, s.paint, s.car); this.menu.add(rig.root); this.shown = { key, rig }; this.pop = 0; } }
    else if (s.kind === 'podium') { const key = JSON.stringify(s.who); if (this.podium?.key !== key) { this.podium?.rigs.forEach((r) => r.dispose()); const rigs = s.who.slice(0, 3).map((w) => { const r = make(cars, w.paint, w.car); this.menu.add(r.root); return r; }); this.podium = { key, rigs }; } }
  }
  private pop = 1;
  private showMenu(dt: number) {
    this.light(SHOW); U.uStillOn.value = 0; U.uExp.value = EXPOSURE; const s = this.wish, win = s.kind === 'podium', wide = this.wide > 1.2; if (this.podium) this.podium.rigs.forEach((r) => { r.root.visible = win; }); if (this.shown) this.shown.rig.root.visible = !win;
    if (win && !this.steps) { this.steps = stand(46, 5.6, PLACES); this.menu.add(this.steps); } if (this.steps) this.steps.visible = win; this.plain.visible = !win; this.pop = Math.min(1, this.pop + dt * 3.5); this.menuFx?.start(); let far = 6.6; const c = this.cam;
    if (win && this.podium) { this.podium.rigs.forEach((r, i) => { const [x, h] = PLACES[i]!; r.root.position.set(x, h + 0.14, 0); r.root.rotation.set(0, Math.sin(this.t * 0.6 + i) * 0.5 + [0, 0.3, -0.3][i]!, 0); r.live({ ...IDLE, id: i, steer: Math.sin(this.t + i * 2) * 0.7 }, dt, this.t); r.detail(true); }); if (Math.random() < dt * 5) this.fxm().chips((Math.random() - 0.5) * 7, 5, (Math.random() - 0.5) * 3, 5, 1.4); far = wide ? 11.6 : 17; c.position.set(Math.sin(this.t * 0.2) * 1.4, 2.5, far); c.lookAt(0, 1.3, 0); }
    else { const r = this.shown?.rig; far = wide ? 5.3 : 7; this.turn += dt * 0.32; if (r) { const p = 1 + Math.sin(this.pop * Math.PI) * 0.10; r.root.position.set(0, 0, 0); r.live({ ...IDLE, steer: Math.sin(this.t * 0.7) * 0.8 }, dt, this.t); r.root.scale.set(2 - p, p, 2 - p); r.detail(true); } c.position.set(Math.sin(this.turn) * far, 1.45 + Math.sin(this.t * 0.23) * 0.35, Math.cos(this.turn) * far); c.lookAt(0, 0.48, 0); }
    const goal = !wide ? 0 : s.kind === 'menu' && s.at !== undefined ? s.at : win ? -0.09 : room.value?.phase === 'lobby' ? 0.01 : 0.2; this.shift += (goal - this.shift) * Math.min(1, dt * 6); this.lift += ((wide && s.kind === 'menu' ? s.up ?? 0 : 0) - this.lift) * Math.min(1, dt * 6); c.fov = 36; const w = innerWidth, h = innerHeight; c.up.set(0, 1, 0); c.setViewOffset(w, h, -this.shift * w, this.lift * h, w, h); c.updateProjectionMatrix(); c.updateMatrixWorld();
    this.menuFx?.frame(dt); this.pipe.focus.set(far + 2.5, 14); this.pipe.drawMove(this.menu, V.set(0, 0.5, 0), win ? 8 : 5); this.pipe.render(this.menu, c);
  }
  private menuFx: Effects | null = null; private fxm() { if (!this.menuFx) { this.menuFx = new Effects(); this.menu.add(this.menuFx.group); } return this.menuFx; }

  /* ---------- every picture ---------- */
  frame(dt: number, shot: Shot | null) {
    this.t += dt; U.uTime.value = this.t % 1000; this.pipe.r.info.reset(); const s = this.scenery;
    if (this.kind !== 'race' || !shot || !s) { this.showMenu(Math.min(dt, 0.1)); this.watch(dt, false); return; }
    this.light(s.world.look); if (this.cam.view?.enabled || this.cam.aspect !== this.wide) { this.cam.clearViewOffset(); this.cam.aspect = this.wide; this.cam.updateProjectionMatrix(); } this.pipe.focus.set(60, 260); dt = Math.min(dt, 0.1); const k = shot.karts.find((q) => q.id === shot.me) ?? shot.karts[0];
    if (shot.mode === 'intro' && shot.tick < 12) { this.intro += dt; this.chase.fly(s.track, (this.intro / 12) % 1); } else if (k && shot.mode === 'after') this.chase.circle(k, this.t, dt); else if (k) { if (this.intro) { this.intro = 0; this.chase.land(); } this.chase.follow(k, frameOf(s.track, k, this.own), s.track, dt, shot.back, settings.value.shake, shot.tick < GO_TICK); }
    this.fx.start(); for (const q of shot.karts) { const a = this.actors.get(q.id); if (a) this.drive(a, q, dt, shot); } for (const [id, a] of this.actors) if (!shot.karts.some((q) => q.id === id)) { a.rig.root.visible = false; a.label.hide(); }
    const eye = this.cam.position, ahead = this.cam.getWorldDirection(this.dir); if (this.pipe.stale) { s.pick(eye, true); this.race.updateMatrixWorld(true); this.pipe.drawStill(s.still, s.box); }
    s.pick(eye, false, this.level, this.cam); s.frame(this.t, shot.tick, eye); this.props!.frame(this.t, shot.tick, shot.seed ?? 0, dt, eye, ahead, shot.boxes, shot.buttons); this.props!.things(shot.things, this.t, dt, eye); this.props!.karts(shot.karts, (q) => this.actors.get(q.id)?.fr ?? this.fl, this.t); this.lamps(shot.tick); this.fx.frame(dt);
    const mid = V.copy(eye).addScaledVector(ahead, handheld ? 10 : 16); s.light(mid); if (k) mid.y = k.y; this.props!.group.visible = !handheld; const far = handheld ? 13 : 23; for (const a of this.actors.values()) a.rig.mesh.userData.skip = a.rig.root.position.distanceToSquared(mid) > (far + 4) ** 2; this.pipe.drawMove(this.move, mid, far); this.props!.group.visible = true;
    this.flash = Math.max(0, this.flash - dt * 2.5); U.uExp.value = EXPOSURE * (s.world.look.exposure ?? 1) * (1 + this.flash * 0.45); this.pipe.render(this.race, this.cam); this.watch(dt, true);
  }
  private dir = new THREE.Vector3(); private own = newFrame();
  /** Too slow for a while: first fewer pictures a second (phones), then a simpler picture. */
  private watch(dt: number, race: boolean) {
    this.frames++; this.since += dt; this.settled += dt; this.drawn = this.pipe.r.info.render.triangles; if (this.since >= 1) { fps.value = Math.round(this.frames / this.since); this.frames = 0; this.since = 0; } if (settings.value.quality !== 'auto' || this.settled < 3 || document.hidden) return;
    const slow = dt > (handheld ? Math.max(pace.late, 1 / 58) : 1 / 50); this.late = Math.max(0, this.late + (slow ? Math.min(dt, 0.6) : -dt * 0.35)); this.calm = !slow ? this.calm + dt : handheld ? 0 : Math.max(0, this.calm - 2);
    if (this.late > (race ? 1.6 : 2.5)) { this.late = 0; this.settled = 0; if (handheld && pace.ease()) return; if (this.tier > 0) { this.tier--; this.fit(); this.pipe.stale = true; } else if (handheld) pace.limit = 30; }
    else if (handheld && !race && this.tier === 1 && this.calm > 14 && devicePixelRatio > 1.9 && !this.tried) { this.tried = true; this.tier = 2; this.fit(); }
    // PCs: something else kept the machine busy for a moment? Then the better picture comes back, but it is not tried for ever.
    else if (!handheld && this.tier < 2 && this.calm > 12 && this.climbs < 2) { this.climbs++; this.calm = this.late = this.settled = 0; this.tier++; this.fit(); this.pipe.stale = true; }
  }
  private climbs = 0; private tried = false;
  async pictures(): Promise<Record<string, string>> { try { const r = await fetch('/kart/pics.json'); return r.ok ? ((await r.json()) as Record<string, string>) : {}; } catch { return {}; } }
  debug() { const i = this.pipe.r.info; return { tier: TIERS[this.tier], size: [this.pipe.w, this.pipe.h], draws: i.render.calls, triangles: this.drawn, geometries: i.memory.geometries, textures: i.memory.textures, scene: this.scenery?.triangles, missing: [...(this.scenery?.missing ?? [])], limit: pace.limit, hz: pace.hz }; }
}
const PLACES: [number, number][] = [[0, 1.5], [3.5, 0.95], [-3.5, 0.6]];
