/** The picture: loads a track, draws the race, the turntable behind the menus and the winners' stand, and keeps an eye on how fast the machine is. */
import * as THREE from 'three';
import { handheld, pace } from '../../device.ts';
import { effect } from '@preact/signals';
import { trackOf } from '../../../../shared/kart/tracks/index.ts';
import { KARTS, RACERS, type KartEvent, type KartState } from '../../../../shared/kart/types.ts';
import { fps, room, settings } from '../store.ts';
import type { KartView, Look, Shot, Stage, Theme } from './api.ts';
import { figure, Scenery, solid } from './build.ts';
import { Chase } from './camera.ts';
import { Effects, TIER, WHITE } from './fx.ts';
import { boxShape, cylinderShape, join, loadSet, rgb, type Bit, type Piece } from './geo.ts';
import { backdrop, lin, Pipeline, QUALITY, U } from './gl.ts';
import { Label } from './labels.ts';
import { plain } from './plain.ts';
import { Props } from './props.ts';
import { Rig } from './rig.ts';

const MENU: Look = { sky: ['#3a3148', '#6b4a3c', '#3a261a'], fog: { color: '#4a3226', near: 26, far: 90 }, sun: { dir: [0.55, 0.8, 0.65], color: '#ffe0b4', power: 2.7 }, above: '#a9a6c4', below: '#8a5f3c', soft: 0.85 };
const V = new THREE.Vector3(), W = new THREE.Vector3(), TIERS = ['low', 'medium', 'high'] as const;
interface Seat { id: number; racer: number; kart: number; name: string; color: string }
interface Actor { seat: Seat; rig: Rig; label: Label; up: THREE.Vector3; smoke: number; skid: boolean; air: number }

export async function createView(canvas: HTMLCanvasElement, themes: Record<string, () => Promise<{ theme: Theme }>>): Promise<KartView & { pipe: Pipeline; debug: () => object }> {
  const v = new View(canvas, themes); await v.pipe.ready; return v;
}
class View implements KartView {
  readonly pipe: Pipeline; private cam = new THREE.PerspectiveCamera(61, 1, 0.4, 1400); private chase = new Chase(this.cam); private race = new THREE.Scene(); private move = new THREE.Group(); private fx = new Effects(); private scenery: Scenery | null = null; private props: Props | null = null; private actors = new Map<number, Actor>(); private t = 0; private kind: Stage['kind'] = 'menu'; private list: Seat[] = [];
  private menu = new THREE.Scene(); private table = new THREE.Group(); private shown: { key: string; rig: Rig } | null = null; private podium: { key: string; rigs: Rig[] } | null = null; private turn = 0; private wish: Stage = { kind: 'menu', racer: 0, kart: 0 }; private busy = false; private loading = 0;
  private tier: 0 | 1 | 2 = 1; private late = 0; private calm = 0; private settled = 0; private frames = 0; private since = 0; /** The quality in use: chosen by hand or by itself. */ private level: 0 | 1 | 2 = 1; private lookOf: Look | null = null; private drawn = 0;
  constructor(private canvas: HTMLCanvasElement, private themes: Record<string, () => Promise<{ theme: Theme }>>) {
    this.pipe = new Pipeline(canvas); this.race.add(this.move, this.fx.group); this.tier = handheld ? 1 : 2; this.stand(); const again = () => { this.fit(); }; addEventListener('resize', again); addEventListener('orientationchange', () => setTimeout(again, 250)); effect(() => { void settings.value.quality; this.fit(); });
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); setTimeout(() => location.reload(), 400); });
  }
  private wide = 1;
  private fit() { const q = settings.value.quality, n = q === 'auto' ? TIERS[this.tier] : q, w = Math.max(2, innerWidth), h = Math.max(2, innerHeight); this.pipe.size(w, h, QUALITY[n]); this.wide = w / h; this.level = TIERS.indexOf(n) as 0 | 1 | 2; }
  private light(l: Look) { if (this.lookOf === l) return; this.lookOf = l; this.pipe.look(l); this.pipe.stale = true; }

  /* ---------- the race ---------- */
  async load(id: string, progress: (f: number) => void = () => {}) {
    const n = ++this.loading, t = trackOf(id); if (this.scenery?.track === t) { progress(1); return; }
    const theme = this.themes[id] ? (await this.themes[id]!()).theme : plain, [things] = await Promise.all([loadSet('things'), loadSet('racers'), loadSet('karts')]); progress(0.1); if (n !== this.loading) return;
    this.drop(); const s = new Scenery(t, theme); await s.load((f) => progress(0.1 + f * 0.85)); if (n !== this.loading) { s.dispose(); return; }
    this.scenery = s; this.props = new Props(t, things, this.fx); this.race.add(s.group); this.move.add(s.live, this.props.group); this.cast(); this.pipe.stale = true; this.lookOf = null;
    // Everything is drawn once behind the loading picture, so that the first bend does not stutter.
    this.light(theme.look); s.pick(new THREE.Vector3(1e6, 0, 0), true); this.race.updateMatrixWorld(true); await this.pipe.r.compileAsync(this.race, this.cam).catch(() => {}); this.settled = 0; progress(1);
  }
  private drop() { this.scenery?.live.removeFromParent(); this.scenery?.dispose(); this.scenery = null; this.props?.dispose(); this.props = null; this.fx.clear(); }
  seats(list: Seat[]) { this.list = list; this.cast(); }
  private async cast() {
    const [racers, karts] = await Promise.all([loadSet('racers'), loadSet('karts')]);
    for (const [id, a] of this.actors) { const q = this.list.find((s) => s.id === id); if (!q || q.racer !== a.seat.racer || q.kart !== a.seat.kart || q.name !== a.seat.name) { a.rig.dispose(); a.label.dispose(); this.actors.delete(id); } }
    for (const s of this.list) if (!this.actors.has(s.id)) { const rig = make(racers, karts, s.racer, s.kart, s.color), label = new Label(s.name, s.color); rig.root.visible = false; this.move.add(rig.root); this.race.add(label.name, label.shout); this.actors.set(s.id, { seat: s, rig, label, up: new THREE.Vector3(0, 1, 0), smoke: 0, skid: false, air: 0 }); }
  }
  private drive(a: Actor, k: KartState, dt: number, shot: Shot) {
    const own = k.id === shot.me, d = V.set(k.x, k.y, k.z).distanceTo(this.cam.position), near = d < (handheld ? 45 : 110), fx = this.fx, r = a.rig; r.root.visible = d < 320 && !(handheld && !own && this.cam.getWorldDirection(W).dot(V.sub(this.cam.position)) < -5); /* On phones nobody behind the camera is drawn. */ r.detail(handheld ? own && this.level === 2 : own || d < [14, 30, 60][this.level]!, handheld, handheld && !own && d > 24); if (!r.root.visible) { a.label.frame(0, 0, 0, this.t, false); return; }
    r.put(k, dt, a.up); r.live(k, dt, this.t, own && shot.back, !!k.done || shot.mode === 'after'); a.label.frame(k.x, k.y, k.z, this.t, !own && d < 60 && !k.rescue); if (!near || k.rescue) { fx.skids.mark(k.id * 2, 0, 0, 0, 0, 0, false); fx.skids.mark(k.id * 2 + 1, 0, 0, 0, 0, 0, false); return; }
    const m = r.root.matrixWorld; r.root.updateMatrixWorld(); const back = (x: number, y: number, z: number) => W.set(x, y, z).applyMatrix4(m), sp = Math.abs(k.speed), drift = k.drift !== 0 && k.ground > 0, few = handheld ? 0.5 : 1; a.smoke += dt * few * (k.boost > 0 ? 46 : drift ? 26 : sp < 3 ? 5 : 9);
    while (a.smoke > 1) {
      a.smoke--; const vx = k.vx * 0.25, vz = k.vz * 0.25;
      for (const p of ['pipeL', 'pipeR']) { if (Math.random() < 0.5 && k.boost <= 0) continue; const w = r.where(p, W); if (!w) continue; w.applyMatrix4(m); if (k.boost > 0) { const hot = Math.random(); fx.flame(w.x, w.y, w.z, k.vx * 0.55, 0.2, k.vz * 0.55, 0.15 + hot * 0.1, hot > 0.6 ? [1, 0.8, 0.35] : [1, 0.42, 0.08]); if (hot > 0.82) fx.puff(w.x, w.y, w.z, vx, 0.6, vz, 0.2, 0.4); } else fx.puff(w.x, w.y, w.z, vx, 0.9, vz, 0.16 + sp * 0.002, 0.5); }
      if (drift) for (const s of [-1, 1]) { const w = back(s * 0.6, 0.12, -0.85); fx.puff(w.x, w.y, w.z, vx, 0.5, vz, 0.24, 0.42, k.tier ? mixed(TIER[k.tier]!, 0.35) : WHITE); if (Math.random() < 0.75) fx.spark(w.x, w.y, w.z, k.vx * 0.35, 1.5, k.vz * 0.35, 0.10 + k.tier * 0.045, TIER[k.tier]!); }
    }
    fx.patches.put(m, 0.03, 0.86 * Math.max(0, 1 - k.air / 12)); const on = k.ground > 0 && (drift || k.spin > 0); for (const s of [0, 1]) { const w = back(s ? 0.58 : -0.58, 0.02, -0.72), a2 = k.yaw + k.slide; fx.skids.mark(k.id * 2 + s, w.x, w.y + 0.005, w.z, -Math.cos(a2) * 0.1, Math.sin(a2) * 0.1, on); }
    if (k.gold > 0 && Math.random() < dt * 30 * few) fx.spark(k.x, k.y + 0.8, k.z, k.vx * 0.5, 2, k.vz * 0.5, 0.16, [1, 0.85, 0.3]); if (k.ink > 0 && Math.random() < dt * 7 * few) fx.puff(k.x, k.y + 1.2, k.z, k.vx * 0.6, 0.6, k.vz * 0.6, 0.22, 0.5, [0.07, 0.06, 0.12]);
  }
  event(e: KartEvent, mine: boolean) {
    const at = (id: number) => this.actors.get(id)?.rig.root.position, fx = this.fx, shake = (n: number) => { if (mine && settings.value.shake) this.chase.shake(n); };
    switch (e.k) {
      case 'hop': break; case 'land': { const p = at(e.pid); if (p) fx.ring(p.x, p.y, p.z, 9, 2.4, 0.34); shake(0.28); break; } case 'trick': { const p = at(e.pid); if (p) fx.confetti(p.x, p.y + 0.8, p.z, 12, 2.5); break; }
      case 'tier': { const p = at(e.pid); if (p) for (let i = 0; i < 12; i++) fx.spark(p.x, p.y + 0.2, p.z, (Math.random() - 0.5) * 9, 3, (Math.random() - 0.5) * 9, 0.22, TIER[e.n]!); break; }
      case 'boost': { const p = at(e.pid); if (p) fx.ring(p.x, p.y, p.z, 8, 3, 0.4); shake(0.3); break; }
      case 'box': { const p = this.scenery?.track.boxes[e.box]; if (p) fx.confetti(p.x, p.y + 1, p.z, 18, 3.4, ['#c49a6c', '#a87c4f', '#ede0c8', '#e8b32c'].map(rgb)); break; } case 'button': { const p = at(e.pid); if (p) fx.confetti(p.x, p.y + 0.9, p.z, 4, 1.8, [rgb('#e8b32c')]); break; }
      case 'wall': for (let i = 0; i < 4 + e.f * 9; i++) fx.spark(e.x, e.y + 0.3, e.z, (Math.random() - 0.5) * 8, 2, (Math.random() - 0.5) * 8, 0.15, TIER[0]!); shake(0.25 + e.f * 0.5); break; case 'bump': { const p = at(e.pid), q = at(e.other); if (p && q) for (let i = 0; i < 6; i++) fx.spark((p.x + q.x) / 2, p.y + 0.4, (p.z + q.z) / 2, (Math.random() - 0.5) * 7, 2, (Math.random() - 0.5) * 7, 0.14, TIER[0]!); shake(0.2 + e.f * 0.3); break; }
      case 'hit': { const p = at(e.pid); if (p) { fx.confetti(p.x, p.y + 0.8, p.z, 16, 3, ['#e8b32c', '#ede0c8'].map(rgb)); fx.ring(p.x, p.y, p.z, 10, 3, 0.45); } shake(0.9); break; } case 'blast': { fx.blast(e.x, e.y, e.z, Math.min(6.5, e.r)); const d = V.set(e.x, e.y, e.z).distanceTo(this.cam.position); if (settings.value.shake && d < 40) this.chase.shake(0.9 * (1 - d / 40)); break; }
      case 'bounce': for (let i = 0; i < 5; i++) fx.spark(e.x, e.y + 0.4, e.z, (Math.random() - 0.5) * 6, 2, (Math.random() - 0.5) * 6, 0.14, TIER[0]!); break; case 'shieldoff': { const p = at(e.pid); if (p) fx.confetti(p.x, p.y + 1, p.z, 20, 3, ['#cfe8f0', '#ffffff', '#9ac8d8'].map(rgb)); break; } case 'zap': this.flash = 1; break;
      case 'rescue': if (mine) this.chase.cut(); break; case 'fall': break; case 'finish': { const p = at(e.pid); if (p) { fx.confetti(p.x, p.y + 1.5, p.z, 50, 6); } break; } default:
    }
  }
  private flash = 0; private intro = 0; /** Part of the width by which the turntable stands right of the middle. */ private shift = 0.2;
  emote(pid: number, n: number) { this.actors.get(pid)?.label.say(n, this.t); }

  /* ---------- behind the menus ---------- */
  /** A round piece of cardboard on a wooden table. */
  private stand() {
    // Built three times as big and shrunk again, so that the fine grain of wood, felt and cardboard fits the small stage.
    const K = 3, p: Piece[] = [], at = (x: number, y: number, z: number, ry = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(1 / K, 1 / K, 1 / K)), wood = (c: string, w: number, h: number, d: number) => boxShape('wood', c, w * K, h * K, d * K, 0.08), round = (k: 'card' | 'felt', c: string, r: number, h: number) => cylinderShape(k, c, r * K, h * K, 56);
    for (let i = -7; i <= 4; i++) p.push({ shape: wood(['#7d5231', '#8a5c38', '#744a2b'][(i + 9) % 3]!, 44, 0.5, 2.46), m: at((i * 7) % 5, -1.1, i * 2.5) }); this.menu.add(new THREE.Mesh(join(p, false), solid));
    this.table.add(new THREE.Mesh(join([{ shape: round('card', '#bd9870', 1.95, 0.3), m: at(0, -0.33, 0) }, { shape: round('felt', '#5f7a3c', 1.72, 0.03), m: at(0, -0.03, 0) }, { shape: round('card', '#a87c4f', 1.3, 0.3), m: at(0, -0.62, 0) }], false), solid)); this.menu.add(this.table);
    const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), backdrop([lin(MENU.sky[0]), lin(MENU.sky[1]), lin(MENU.sky[2])])); sky.frustumCulled = false; sky.renderOrder = -10; sky.userData.skip = true; this.menu.add(sky);
    void loadSet('common').then((c) => { const put = (id: string, x: number, y: number, z: number, ry: number, s = 1) => { const b = c.get(id); if (!b) return; const f = figure(b, handheld); f.node.position.set(x, y, z); f.node.rotation.y = ry; f.node.scale.setScalar(s); this.menu.add(f.node); }; const T = -0.6; put('spool', -2.9, T, -3.2, 0.4, 0.42); put('spool_b', 4.7, T, -2.6, 1.4, 0.36); put('books_a', 6.5, T, -8.5, 0.3, 0.13); put('books_b', -7, T, -9, -0.5, 0.14); put('books_c', 1.2, T, -12, 0.15, 0.15); put('pencil', 2.9, T, 1.9, 0.9, 0.2); put('button', -2.3, T, 1.6, 0.2, 0.42); put('button_b', 3.3, T, 0.4, 1, 0.36); put('cup', 9.5, T, -5, 0.5, 0.2); put('thread', -4.6, T, -1.2, 0.8, 0.4); for (let i = 0; i < 3; i++) put('lights', -8 + i * 8, 4.6 + (i % 2) * 0.7, -9 - i, 0, 0.56); });
  }
  stage(s: Stage) { this.wish = s; if (s.kind !== this.kind) { this.kind = s.kind; this.settled = 0; if (s.kind === 'race') this.chase.cut(); } void this.dress(); }
  private async dress() {
    if (this.busy || this.wish.kind === 'race') return; this.busy = true; const [racers, karts] = await Promise.all([loadSet('racers'), loadSet('karts')]); this.busy = false; const s = this.wish;
    if (s.kind === 'menu') { const key = `${s.racer},${s.kart}`; if (this.shown?.key !== key) { this.shown?.rig.dispose(); const rig = make(racers, karts, s.racer, s.kart, '#ede0c8'); this.table.add(rig.root); this.shown = { key, rig }; this.pop = 0; } }
    else if (s.kind === 'podium') { const key = JSON.stringify(s.who); if (this.podium?.key !== key) { this.podium?.rigs.forEach((r) => r.dispose()); const rigs = s.who.slice(0, 3).map((w, i) => { const r = make(racers, karts, w.racer, w.kart, ['#e8b32c', '#b9bec4', '#b86b3a'][i]!); this.menu.add(r.root); return r; }); this.podium = { key, rigs }; } }
  }
  private pop = 1; private steps: THREE.Mesh | null = null;
  private showMenu(dt: number) {
    this.light(MENU); U.uStillOn.value = 0; const s = this.wish, win = s.kind === 'podium', wide = this.wide > 1.2; this.table.visible = !win; if (this.podium) this.podium.rigs.forEach((r) => { r.root.visible = win; });
    if (win && !this.steps) { const b = [[0, 1.5, '#d9a326'], [2.7, 0.95, '#9aa0a4'], [-2.7, 0.6, '#b86b3a']] as const; this.steps = new THREE.Mesh(join(b.flatMap(([x, h, c]) => [{ shape: boxShape('card', '#c49a6c', 2.6, h, 2.8), m: new THREE.Matrix4().makeTranslation(x, -0.6, 0) }, { shape: boxShape('felt', c, 2.66, 0.08, 2.86), m: new THREE.Matrix4().makeTranslation(x, h - 0.6, 0) }]), false), solid); this.menu.add(this.steps); } if (this.steps) this.steps.visible = win;
    const idle = (id: number): KartState => ({ ...IDLE_FOR_TESTS, id }); this.pop = Math.min(1, this.pop + dt * 3.5);
    if (win && this.podium) { const at = [[0, 0.98], [2.7, 0.43], [-2.7, 0.08]]; this.podium.rigs.forEach((r, i) => { r.root.position.set(at[i]![0]!, at[i]![1]!, 0); r.root.rotation.set(0, Math.sin(this.t * 0.6 + i) * 0.35, 0); r.live(idle(i), dt, this.t, false, true); r.detail(true); }); if (Math.random() < dt * 5) this.fxm().confetti((Math.random() - 0.5) * 7, 5, (Math.random() - 0.5) * 3, 5, 1.4); this.cam.position.set(Math.sin(this.t * 0.2) * 1.2, 2.6, wide ? 9.3 : 12); this.cam.lookAt(0, 1.05, 0); }
    else { this.turn += dt * 0.5; this.table.rotation.y = this.turn; const r = this.shown?.rig; if (r) { r.root.position.set(0, 0, 0); r.live(idle(1), dt, this.t, false, false); const p = 1 + Math.sin(this.pop * Math.PI) * 0.12; r.root.scale.set(2 - p, p, 2 - p); r.detail(true); } this.cam.position.set(0, 1.95, wide ? 5.9 : 7.6); this.cam.lookAt(0, 0.6, 0); }
    const goal = !wide ? 0 : win ? -0.09 : room.value?.phase === 'lobby' ? 0.01 : 0.2; this.shift += (goal - this.shift) * Math.min(1, dt * 6); this.cam.fov = 40; const w = innerWidth, h = innerHeight; this.cam.setViewOffset(w, h, -this.shift * w, 0, w, h); this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld(); this.menuFx?.frame(dt); this.pipe.focus.set(7.4, 9); this.pipe.drawMove(this.menu, V.set(0, 0.5, 0), 6); this.pipe.render(this.menu, this.cam);
  }
  private menuFx: Effects | null = null; private fxm() { if (!this.menuFx) { this.menuFx = new Effects(); this.menuFx.group.traverse((o) => { o.userData.skip = true; }); this.menu.add(this.menuFx.group); } return this.menuFx; }

  /* ---------- every picture ---------- */
  frame(dt: number, shot: Shot | null) {
    this.t += dt; U.uTime.value = this.t % 1000; this.pipe.r.info.reset(); const s = this.scenery;
    if (this.kind !== 'race' || !shot || !s) { this.showMenu(Math.min(dt, 0.1)); this.watch(dt, false); return; }
    this.light(s.theme.look); if (this.cam.view?.enabled || this.cam.aspect !== this.wide) { this.cam.clearViewOffset(); this.cam.aspect = this.wide; this.cam.updateProjectionMatrix(); } this.pipe.focus.set(75, 300); dt = Math.min(dt, 0.1); const k = shot.karts.find((q) => q.id === shot.me) ?? shot.karts[0];
    if (shot.mode === 'intro' && shot.tick < 12) { this.intro += dt; this.chase.fly(s.track, (this.intro / 12) % 1, k, dt); } else if (k && shot.mode === 'after') this.chase.circle(k, this.t, dt); else if (k) { if (this.intro) { this.intro = 0; this.chase.land(); } this.chase.follow(k, s.track, dt, shot.back, settings.value.shake); }
    this.fx.patches.start(); for (const q of shot.karts) { const a = this.actors.get(q.id); if (a) this.drive(a, q, dt, shot); } for (const [id, a] of this.actors) if (!shot.karts.some((q) => q.id === id)) { a.rig.root.visible = false; a.label.frame(0, 0, 0, this.t, false); }
    const eye = this.cam.position, ahead = this.cam.getWorldDirection(W).clone(); if (this.pipe.stale) { s.pick(eye, true); this.race.updateMatrixWorld(true); this.pipe.drawStill(s.still, s.box); }
    s.pick(eye, false, this.level); s.frame(this.t, shot.tick, eye); this.props!.frame(this.t, shot.tick, dt, eye, ahead, shot.boxes, shot.buttons); this.props!.things(shot.things, this.t, dt, eye); this.props!.karts(shot.karts, this.t); this.fx.frame(dt, eye);
    const mid = V.copy(eye).addScaledVector(ahead, handheld ? 11 : 17); s.light(mid); if (k) mid.y = k.y; this.props!.group.visible = !handheld; const far = handheld ? 14 : 24; for (const a of this.actors.values()) a.rig.mesh.userData.skip = a.rig.root.position.distanceToSquared(mid) > (far + 4) ** 2; this.pipe.drawMove(this.move, mid, far); this.props!.group.visible = true;
    this.flash = Math.max(0, this.flash - dt * 2.5); U.uExp.value = 0.56 * (s.theme.look.exposure ?? 1) * (1 + this.flash * 1.6); this.pipe.render(this.race, this.cam); this.watch(dt, true);
  }
  /** Too slow for a while: first fewer pictures a second (phones), then a simpler picture. */
  private watch(dt: number, race: boolean) {
    this.frames++; this.since += dt; this.settled += dt; this.drawn = this.pipe.r.info.render.triangles; if (this.since >= 1) { fps.value = Math.round(this.frames / this.since); this.frames = 0; this.since = 0; } if (settings.value.quality !== 'auto' || this.settled < 3 || document.hidden) return;
    const slow = dt > (handheld ? Math.max(pace.late, 1 / 58) : 1 / 50); this.late = Math.max(0, this.late + (slow ? Math.min(dt, 0.6) : -dt * 0.35)); this.calm = slow ? 0 : this.calm + dt;
    if (this.late > (race ? 1.6 : 2.5)) { this.late = 0; this.settled = 0; if (handheld && pace.ease()) return; if (this.tier > 0) { this.tier--; this.fit(); this.pipe.stale = true; } else if (handheld) pace.limit = 30; }
    else if (handheld && !race && this.tier === 1 && this.calm > 14 && devicePixelRatio > 1.9 && !this.tried) { this.tried = true; this.tier = 2; this.fit(); }
  }
  private tried = false;
  async pictures(): Promise<Record<string, string>> { try { const r = await fetch('/kart/pics.json'); return r.ok ? ((await r.json()) as Record<string, string>) : {}; } catch { return {}; } }
  debug() { const i = this.pipe.r.info; return { tier: TIERS[this.tier], size: [this.pipe.w, this.pipe.h], draws: i.render.calls, triangles: this.drawn, geometries: i.memory.geometries, textures: i.memory.textures, scene: this.scenery?.triangles, missing: [...(this.scenery?.missing ?? [])], limit: pace.limit, hz: pace.hz }; }
}
const mixed = (c: [number, number, number], k: number): [number, number, number] => [c[0] * k + 0.9 * (1 - k), c[1] * k + 0.88 * (1 - k), c[2] * k + 0.84 * (1 - k)];
function make(racers: Map<string, Bit>, karts: Map<string, Bit>, racer: number, kart: number, color: string) { const k = karts.get(KARTS[kart]?.id ?? '') ?? { name: 'body', at: new THREE.Matrix4(), shape: boxShape('paint', '#8c2f33', 1.4, 0.7, 2.1), kids: [] }; return new Rig(k, racers.get(RACERS[racer]?.id ?? ''), rgb(color)); }
export const IDLE_FOR_TESTS: KartState = { id: 1, racer: 0, kart: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, speed: 0, nx: 0, ny: 1, nz: 0, ground: 1, air: 0, path: 0, i: 0, d: 0, m: 0, lap: 0, gate: 0, place: 1, done: 0, wrong: 0, steer: 0, drift: 0, charge: 0, tier: 0, slide: 0, boost: 0, push: 0, hop: 0, spin: 0, squash: 0, rescue: 0, safe: 0, shield: 0, gold: 0, zap: 0, ink: 0, draft: 0, item: 0, uses: 0, roll: 0, buttons: 0, in: 0, btn: 0, astray: 0, stuck: 0, back: 0 } as KartState;
