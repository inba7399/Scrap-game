/** The picture: decides what is on stage in each phase, moves the camera, plays the effects. */
import * as THREE from 'three';
import { FX, isBomb, PARTS, PART_IDS, type PartId } from '../../../shared/catalog.ts';
import { PLAYER_COLORS } from '../../../shared/const.ts';
import { CHARACTERS } from '../../../shared/characters.ts';
import { blasted, cellsOf, footprint, turn } from '../../../shared/geom.ts';
import { LEVELS, levelById, type LevelDef } from '../../../shared/levels.ts';
import type { RoomState } from '../../../shared/protocol.ts';
import { ST, World, type Live, type SimEvent } from '../../../shared/sim.ts';
import { sfx } from '../audio.ts';
import { handheld, pace } from '../device.ts';
import type { Session } from '../net/session.ts';
import { loading, pictures, settings } from '../store.ts';
import { EMOTES } from '../ui/emotes.ts';
import { Bits, Bubbles, Halos, Tags, Words, boxLines, footprintLines, gridPlane, overlay, reachLines } from './fx.ts';
import { MAX_LIGHTS, Pipeline, QUALITY, U, ink } from './gl.ts';
import { buffer, loadRigs, loadSet, merge, shape, type Rig } from './models.ts';
import { PartView, PartsLayer, asLive, mats, type PartSet } from './parts.ts';
import { Racer, plainRig, type Mood } from './racer.ts';
import { Stage, type Kit } from './stage.ts';
import type { GhostPart, View } from './view.ts';

const LOBBY: LevelDef = { id: 'lobby', name: '', blurb: '', w: 16, h: 10, killY: -9, liquid: 'sludge', start: { x: 0, y: 1, w: 1, h: 1 }, goal: { x: 15, y: 1, w: 1, h: 1 }, solids: [{ x: 0, y: 0, w: 16, h: 1, skin: 'deck' }], fixed: [] };
const lin = (c: string) => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace);
const ease = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-dt * k));

export async function createView(canvas: HTMLCanvasElement): Promise<View> {
  const gl = new Pipeline(canvas), step = () => { loading.value = { ...loading.value, done: loading.value.done + 1 }; }; loading.value = { done: 0, total: 4, ready: false };
  let kit: Kit = new Map(), parts: PartSet = new Map(), rigs = new Map<string, Rig>();
  const scene = new THREE.Scene(), over = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 4, 190);
  const near = ink(), M = mats(), layer = new PartsLayer(parts, M), bits = new Bits(), words = new Words(gl.over), tags = new Tags(gl.over), halos = new Halos(gl.over), bubbles = new Bubbles(gl.over, EMOTES), racers = new Map<string, Racer>();
  scene.add(layer.root, bits.root); over.add(halos.root, tags.root, words.root, bubbles.root);
  let stage: Stage | null = null, stageId = '', grid: THREE.Mesh | null = null, state: RoomState | null = null, still: World | null = null, stillKey = '', time = 0, shake = 0, ready = false, W = 1, H = 1;
  let focus = { x: 8, y: 3.4, h: 9 }, tier: 'low' | 'medium' | 'high' = handheld ? 'medium' : 'high', slow = 0; const phone = handheld;
  const held = new Map<number, { v: PartView; type: PartId; m: ReturnType<typeof mats>; tint: THREE.Vector4; lines: THREE.Mesh; frame: THREE.Mesh; holder: THREE.Group; lh: THREE.Group; x: number; y: number }>();
  let placedKey = '', settled = Infinity; const jobs: (() => void)[] = [];

  /* ---------- set-up ---------- */
  const quality = () => { const q = settings.value.quality; return QUALITY[q === 'auto' ? tier : q]; };
  const resize = () => { const w = innerWidth, h = innerHeight; W = w; H = h; gl.size(w, h, quality()); cam.aspect = w / h; };
  const aim = () => { const l = stage!.level; if (phone) { gl.aimSun(focus.x, focus.y, 30, 20); return; } gl.aimSun(l.w / 2, l.h / 2 - 1, l.w + 6, l.h + 6); };
  addEventListener('resize', () => { resize(); if (stage) aim(); });
  const paint = (s: Stage) => {
    const p = s.theme.p; U.uKey.value.copy(lin(p.key)); U.uShade.value.copy(lin(p.shade)); U.uFog.value.copy(lin(p.fog)); U.uMist.value.copy(lin(p.mist)); U.uMistY.value = s.theme.ground;
    U.uLights.value = MAX_LIGHTS; for (let i = 0; i < MAX_LIGHTS; i++) { const l = s.theme.lamps[i]; U.uLightP.value[i]!.set(l?.x ?? 0, l?.y ?? -999, l?.z ?? 0, (l?.r ?? 1) * 1.15); U.uLightC.value[i]!.copy(l ? lin(l.c).multiplyScalar(l.k ?? 1) : new THREE.Color(0, 0, 0)); }
  };
  /** Phones: every pixel looks at every lamp, so the ones whose light ends outside the picture step aside. */
  const frustum = new THREE.Frustum(), seen = new THREE.Matrix4(), ball = new THREE.Sphere();
  const lampsInView = () => {
    let n = 0; frustum.setFromProjectionMatrix(seen.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    for (const l of stage!.theme.lamps.slice(0, MAX_LIGHTS)) { const r = (l.r ?? 1) * 1.15; ball.center.set(l.x, l.y, l.z); ball.radius = r; if (!frustum.intersectsSphere(ball)) continue; U.uLightP.value[n]!.set(l.x, l.y, l.z, r); U.uLightC.value[n]!.copy(lin(l.c)).multiplyScalar(l.k ?? 1); n++; }
    U.uLights.value = n;
  };
  const go = (id: string) => {
    if (stageId === id && stage) return;
    stage?.dispose(); grid?.removeFromParent(); grid = null; const l = id === 'lobby' ? LOBBY : levelById(id);
    stage = new Stage(kit, l, id, near); stageId = id; scene.add(stage.root); paint(stage); aim(); halos.set(stage.theme.lamps); layer.clear(); stillKey = ''; settled = performance.now() + 3000;
    if (id !== 'lobby') { grid = gridPlane(gl.over, l.w, l.h, l.start, l.goal); grid.visible = false; over.add(grid); }
  };
  const rig = (ch: number) => rigs.get(CHARACTERS[ch]!.id) ?? plainRig(CHARACTERS[ch]!.color, (w, h, d, x, y, z, c) => shape(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c, 'fur'), buffer, merge);
  const racer = (key: string, ch: number) => { const k = `${key}:${ch}`; let r = racers.get(k); if (!r) { for (const [o, q] of racers) if (o.startsWith(key + ':')) { q.dispose(); racers.delete(o); } r = new Racer(rig(ch)); racers.set(k, r); scene.add(r.mesh); } return r; };

  /* ---------- pictures for the menus ---------- */
  const shot = (key: string, make: () => { objs: THREE.Object3D[]; cam: THREE.PerspectiveCamera; w: number; h: number; clear: boolean; done?: () => void }) => !pictures.value[key] && jobs.push(() => {
    const s = make(), sc = new THREE.Scene(), hid = s.objs.map((o) => o.parent); s.objs.forEach((o) => sc.add(o)); sc.updateMatrixWorld(true);
    pictures.value = { ...pictures.value, [key]: gl.photo(sc, s.cam, s.w, s.h, s.clear) }; s.objs.forEach((o, i) => { if (hid[i]) hid[i]!.add(o); else o.removeFromParent(); }); s.done?.(); if (stage) paint(stage);
  });
  const look = (w: number, h: number, asp: number, dir: [number, number, number], cx = 0, cy = 0) => { const c = new THREE.PerspectiveCamera(22, asp, 1, 200), d = Math.max(h, w / asp) / 2 / Math.tan((11 * Math.PI) / 180); c.position.set(cx, cy, 0).addScaledVector(new THREE.Vector3(...dir).normalize(), d + 0.6); c.lookAt(cx, cy, 0); c.updateMatrixWorld(); return c; };
  const studio = () => { U.uLift.value = 0; U.uFog.value.set(0, 0, 0); U.uMistY.value = -99; U.uKey.value.setRGB(1.06, 1.0, 0.9); U.uShade.value.setRGB(0.42, 0.44, 0.6); for (const l of U.uLightP.value) l.y = -999; };
  const album = () => {
    for (const id of PART_IDS) shot('part:' + id, () => {
      studio(); const v = new PartView(parts, id, mats(), true), d = PARTS[id], l = asLive({ id: 3, type: id, gx: 0, gy: 0, o: 0, owner: 0 }, 0, 0, 1, 0); l.off = 0; if (id === 'pendulum') v.update(l, 14, null); else v.update(l, id === 'tnt' ? -1 : id === 'flail' ? 17 : id === 'press' ? 5 : 20, null);
      const tall = id === 'flail' ? 3.4 : id === 'tesla' ? 3.6 : id === 'press' ? 4 : id === 'bumper' ? 1.25 : id === 'bigbomb' ? 3.4 : id === 'pendulum' ? 5.4 : id === 'crane' ? 3.6 : id === 'terminal' ? 1.7 : id === 'dish' ? 1.7 : id === 'gate' ? 2.4 : d.h + 0.5, wide = id === 'flail' ? 4.2 : id === 'tesla' ? 4.4 : id === 'press' ? 3 : id === 'flame' ? 3.6 : id === 'fan' ? 2.4 : id === 'pendulum' ? 3.6 : id === 'hole' ? 2.4 : id === 'coin' ? 1.2 : d.w + 0.55; return { objs: [v.group], cam: look(wide, tall, 4 / 3, [0.34, 0.34, 1], id === 'flail' ? 0.8 : id === 'flame' ? 0.9 : id === 'fan' ? 0.4 : id === 'pendulum' ? 0.8 : 0, id === 'flail' ? 0.9 : id === 'press' ? -1.4 : id === 'pendulum' ? -1.7 : id === 'crane' ? -0.9 : id === 'terminal' ? 0.2 : id === 'dish' ? 0.15 : id === 'gate' ? 0.5 : 0), w: 240, h: 180, clear: true, done: () => v.dispose() };
    });
    CHARACTERS.forEach((_, i) => shot('char:' + i, () => { studio(); const r = new Racer(rig(i)); for (let k = 0; k < 30; k++) r.stand(0, -0.68, 0, -0.75, 'idle', 0.05); return { objs: [r.mesh], cam: look(0.98, 0.98, 1, [0, 0.08, 1], 0, 0.24), w: 220, h: 220, clear: true, done: () => r.dispose() }; }));
    LEVELS.forEach((l) => shot('level:' + l.id, () => { const s = new Stage(kit, l, l.id, near); paint(s); U.uLift.value = 1; const c = look(l.w + 2, l.h + 2, 16 / 9, [0.12, 0.13, 1], l.w / 2, l.h / 2 - 0.5); return { objs: [s.root], cam: c, w: 480, h: 270, clear: false, done: () => s.dispose() }; }));
  };

  /* ---------- parts in hand ---------- */
  const drop = (pid: number) => { const q = held.get(pid); if (!q) return; q.v.dispose(); q.holder.removeFromParent(); q.lh.removeFromParent(); q.lines.geometry.dispose(); q.frame.geometry.dispose(); held.delete(pid); };
  const markMat = overlay(gl.over, '', {}), marks = new THREE.Group(); (markMat.uniforms.uColor!.value as THREE.Color).copy(lin('#ff5a3c')); let markKey = ''; over.add(marks);
  /** Red frames around everything our bombs would take away. */
  const aimed = (list: GhostPart[]) => {
    const placed = state?.placed ?? [], all = list.filter((g) => g.mine && isBomb(g.type)), key = all.map((g) => `${g.type}${g.gx},${g.gy}`).join() + (all.length ? placedKey : '');
    markMat.uniforms.uAlpha!.value = 0.65 + Math.sin(time * 9) * 0.3; if (key === markKey) return; markKey = key;
    for (const m of [...marks.children]) { (m as THREE.Mesh).geometry.dispose(); m.removeFromParent(); }
    for (const g of all) for (const q of blasted(placed, g)) { const c = cellsOf(q), m = new THREE.Mesh(boxLines(c.x0 - 0.06, c.y0 - 0.06, c.x1 + 0.06, c.y1 + 0.06), markMat); m.position.z = 0.8; m.frustumCulled = false; marks.add(m); }
  };
  const hands = (list: GhostPart[], dt: number) => {
    aimed(list);
    for (const pid of [...held.keys()]) if (!list.some((g) => g.pid === pid)) drop(pid);
    for (const g of list) {
      let q = held.get(g.pid); const f = footprint(g.type, g.o), cx = g.gx + f.w / 2, cy = g.gy + f.h / 2;
      if (!q || q.type !== g.type) {
        drop(g.pid); const tint = new THREE.Vector4(0, 0, 0, 0), m = mats(g.mine ? 0 : 0.5, tint), v = new PartView(parts, g.type, m, true), holder = new THREE.Group(), lh = new THREE.Group(), color = overlay(gl.over, '', {}); (color.uniforms.uColor!.value as THREE.Color).copy(lin(PLAYER_COLORS[(g.pid - 1) % 6]!)); color.uniforms.uAlpha!.value = 0.95;
        const hint = overlay(gl.over, '', {}); (hint.uniforms.uColor!.value as THREE.Color).copy(lin(PARTS[g.type].group === 'platform' ? '#9df0ff' : '#ffd24a')); hint.uniforms.uAlpha!.value = 0.8; const lines = new THREE.Mesh(reachLines(g.type) ?? new THREE.BufferGeometry(), hint), frame = new THREE.Mesh(footprintLines(g.type), color); lines.visible = g.mine && !!reachLines(g.type); lh.add(lines, frame); holder.add(v.group); scene.add(holder); over.add(lh); q = { v, type: g.type, m, tint, lines, frame, holder, lh, x: cx, y: cy }; held.set(g.pid, q);
      }
      q.x = ease(q.x, cx, 26, dt); q.y = ease(q.y, cy, 26, dt); const [r, fl] = PARTS[g.type].orients[g.o % PARTS[g.type].orients.length]!;
      for (const h of [q.holder, q.lh]) { h.position.set(q.x, q.y, h === q.lh ? 0.75 : 0.02); h.rotation.z = (r * Math.PI) / 2; h.scale.x = fl && g.type !== 'conveyor' ? -1 : 1; }
      const [dx, dy] = turn(g.type, g.o, 1, 0); q.v.update(asLive({ id: 0, type: g.type, gx: g.gx, gy: g.gy, o: g.o, owner: g.pid }, cx, cy, Math.round(dx), Math.round(dy)), time * 60, null);
      if (g.ok) q.tint.set(0.55, 1, 0.65, 0.12 + Math.sin(time * 6) * 0.06); else q.tint.set(1, 0.18, 0.12, 0.5);
    }
  };

  /* ---------- effects ---------- */
  const spots = new Map<number, { x: number; y: number }>();
  const event = (e: SimEvent, own: boolean, w: World | null) => {
    const pos = 'pid' in e ? spots.get(e.pid) : undefined, x = 'x' in e ? e.x : pos?.x ?? 0, y = 'y' in e ? e.y : pos?.y ?? 0;
    switch (e.k) {
      case 'jump': bits.dust(x, y - 0.6, 4); break; case 'land': bits.dust(x, y - 0.6, 6); break; case 'wall': bits.dust(x, y, 3); break;
      case 'flutter': bits.add('puff', x, y - 0.5, 0.2, 0, -2, 0, 0.12, 0.3, '#fff4dc', { grow: 0.4 }); break;
      case 'piston': for (let i = 0; i < 7; i++) bits.add('puff', x - i * 0.12, y - 0.1 + (Math.random() - 0.5) * 0.4, 0.1, -3, (Math.random() - 0.5) * 2, 0, 0.16, 0.35, '#e8e2d4', { grow: 0.6 }); bits.burst('star', 4, x, y, 5, 0.12, 0.25, ['#ffd24a']); break;
      case 'coil': bits.dust(x, y - 0.6, 8); words.say('BOING', x, y + 1, '#8be04a', 0.9); break;
      case 'burner': for (let i = 0; i < 10; i++) bits.add('star', x + (Math.random() - 0.5) * 0.4, y - 0.6, 0.1, (Math.random() - 0.5) * 3, -5 - Math.random() * 4, 0, 0.16, 0.3, i % 2 ? '#ffb02e' : '#ff6a2a', { spin: 9 }); break;
      case 'plate': bits.burst('shard', 10, x, y, 7, 0.17, 0.8, ['#c9a24b', '#8a8f98'], { g: 24, spin: 12, glow: 0 }); words.say('CLANG!', x, y + 1.1, '#ffd24a'); shake = Math.max(shake, own ? 0.35 : 0.1); break;
      case 'spring': layer.get(e.part)?.hit((w ? still_t : 0)); bits.burst('star', 5, x, y - 0.5, 4, 0.12, 0.3, ['#fff3b0']); break;
      case 'trig': { const l = w?.byId.get(e.part); if (l?.type === 'snap') words.say('CLICK', l.cx, l.cy + 0.9, '#ffd24a', 0.7); else if (l?.type === 'grate') bits.burst('shard', 5, l.cx, l.cy - 0.3, 3, 0.12, 0.7, ['#a9583a', '#8a8f98'], { g: 24, spin: 12, glow: 0 }); break; }
      case 'dish': for (const q of [w?.byId.get(e.part), { cx: e.x, cy: e.y }]) if (q) bits.burst('star', 12, q.cx, q.cy, 5, 0.14, 0.45, ['#58f0ff', '#ffffff'], { spin: 8 }); break;
      case 'terminal': case 'back': bits.burst('star', 10, x, y, 4, 0.13, 0.5, ['#58ff7a', '#d8ffe0'], { spin: 6 }); if (e.k === 'terminal') words.say('SAVED', x, y + 1.3, '#58ff7a', 0.9); break;
      case 'coin': { const c = w?.byId.get(e.part); if (c) bits.burst('star', 10, c.cx, c.cy, 5, 0.14, 0.5, ['#ffd24a', '#fff3b0'], { spin: 8 }); break; }
      case 'grab': words.say('CLUNK', x, y + 1.4, '#b9c4d6', 0.8); break;
      case 'die': bits.burst('puff', 9, x, y, 5, 0.26, 0.55, ['#efe6d2', '#c9bfae'], { grow: 0.5 }); bits.burst('star', 7, x, y, 8, 0.2, 0.35, ['#ffd24a', '#ff6a3a'], { spin: 6 }); bits.burst('shard', 8, x, y, 8, 0.13, 1.1, ['#8a8f98', '#a9713f', '#c9a24b'], { g: 24, spin: 14, glow: 0 }); if (e.cause !== 'fall' && e.cause !== 'tnt') words.say(['KRAK!', 'CRUNCH', 'SPLANG', 'TWANG!'][(e.tick + e.pid) % 4]!, x, y + 0.9, '#ff6a4a'); shake = Math.max(shake, own ? 0.55 : 0.15); break;
      case 'done': bits.burst('star', 26, x, y + 1, 9, 0.17, 1.1, [...PLAYER_COLORS], { g: 9, spin: 9 }); words.say('HOME!', x, y + 2, '#ffd24a', 1.5); break;
    }
  };
  let still_t = 0; const boomed = new Set<string>();
  const blast = (x: number, y: number, k: number, text: string) => {
    bits.burst('puff', Math.round(20 * k), x, y, 11 * k, 0.55 * k, 0.75, ['#ffb02e', '#ff7a2a', '#5a5560', '#efe6d2'], { grow: 0.7 }); bits.burst('star', Math.round(14 * k), x, y, 15 * k, 0.36 * k, 0.4, ['#fff3b0', '#ffb02e'], { spin: 8 }); bits.burst('shard', Math.round(18 * k), x, y, 14 * k, 0.24, 1.3, ['#a9713f', '#c0392b', '#8a8f98'], { g: 24, spin: 14, glow: 0 });
    words.say(text, x, y + 1, '#ff7a2a', 2.6 * k); shake = Math.max(shake, Math.min(1, 0.9 * k));
  };
  const booms = (w: World, t: number) => { for (const l of w.live) if (l.type === 'tnt' && l.gone <= t && l.gone > t - 20) { const k = `${stillKey}:${l.id}:${l.gone}`; if (boomed.has(k)) continue; boomed.add(k); blast(l.cx, l.cy, 1, 'KA-BOOM'); sfx('boom', near01(l.cx, l.cy)); } };
  /** Sounds fade with the distance from the middle of the picture. */
  const near01 = (x: number, y: number) => Math.max(0, Math.min(1, 1.5 - Math.hypot(x - focus.x, y - focus.y) / Math.max(12, focus.h)));
  /** Presses and coils start over every few seconds; each start makes a noise. */
  const beats = (w: World, t: number) => { if (t > shotT && t - shotT < 30) for (const l of w.live) { const p = l.type === 'press' ? FX.pressPeriod : l.type === 'tesla' ? FX.teslaPeriod : 0; if (!p || l.gone <= t || Math.floor((t + l.off) / p) === Math.floor((shotT + l.off) / p)) continue; const v = near01(l.cx, l.cy) * 0.55; if (v > 0.05) sfx(l.type === 'press' ? 'slam' : 'zap', v); } };
  let shotT = 0;
  const shots = (w: World, t: number) => { for (const l of w.live) if (l.type === 'crossbow' && l.gone > t) { const a = t - 40 - l.off, b = shotT - 40 - l.off; if (a >= 0 && t > shotT && t - shotT < 30 && (b < 0 || Math.floor(a / FX.bowPeriod) > Math.floor(b / FX.bowPeriod))) { const v = near01(l.cx, l.cy) * 0.6; if (v > 0.05) sfx('shot', v); } } shotT = t; };
  const steps = new Map<number, number>();

  /* ---------- camera ---------- */
  const view = (x: number, y: number, h: number, k: number, dt: number) => { focus.x = ease(focus.x, x, k, dt); focus.y = ease(focus.y, y, k, dt); focus.h = ease(focus.h, h, k, dt); };
  const setCam = (dt: number) => {
    const d = focus.h / 2 / Math.tan((cam.fov * Math.PI) / 360), pitch = 0.17, yaw = -0.05 + Math.sin(time * 0.13) * 0.012; shake = Math.max(0, shake - dt * 1.8); const s = settings.value.shake ? shake * shake * 0.6 : 0;
    cam.position.set(focus.x + Math.sin(yaw) * d + Math.sin(time * 71) * s, focus.y + Math.sin(pitch) * d + Math.cos(time * 83) * s, Math.cos(pitch) * d); cam.near = Math.max(2, d - 16); cam.far = d + 110; cam.lookAt(focus.x + Math.sin(time * 71) * s * 0.7, focus.y + Math.cos(time * 83) * s * 0.7, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); U.uLift.value = Math.max(0, Math.min(1, (focus.h - 16) / 16));
  };
  const whole = (l: LevelDef, dt: number, top = 0.12, k = 3) => { const asp = W / H, h = Math.max((l.h + 2.5) / (1 - top), (l.w + 3) / asp); view(l.w / 2, l.h / 2 - 0.6 + h * top * 0.35, h, k, dt); };

  /* ---------- frame ---------- */
  const draw: View['frame'] = (dt, session, ghosts) => {
    if (!ready) return; time += dt; U.uTime.value = time; const s = state, phase = s?.phase ?? 'title', tick = session?.tick() ?? 0, race = (phase === 'ready' || phase === 'run' || phase === 'score') && !!session?.world;
    const want = !s || phase === 'lobby' || phase === 'vote' || phase === 'results' ? 'lobby' : s.level; if (want !== stageId) { go(want); focus = want === 'lobby' ? { x: 8, y: 3.4, h: 9 } : { x: stage!.level.w / 2, y: stage!.level.h / 2, h: stage!.level.h * 1.3 }; }
    const l = stage!.level, shown = new Set<string>(), tagged = new Set<number>(), small = H < 520 ? 1.5 : 1;
    if (grid) { grid.visible = phase === 'build'; }
    // Parts
    if (want !== 'lobby') {
      const w = race ? session!.world! : null, key = `${s!.code}:${s!.round}:${race ? 'w' : 'b'}:${placedKey}:${s!.level}`;
      if (w) { still = w; stillKey = key; } else if (key !== stillKey || !still) { still = new World(levelById(s!.level), s!.placed, true); stillKey = key; }
      still_t = race ? Math.max(0, phase === 'score' ? Math.min(tick, s!.endTick + 200) : tick) : 0; layer.sync(still.live as Live[], key); layer.update(race ? still_t : 0, still); if (race) { booms(still, still_t); beats(still, still_t); shots(still, still_t); }
    } else layer.sync([], 'lobby');
    hands(phase === 'build' ? ghosts : [], dt);
    // People
    if (race) {
      const list = session!.racers(), t = tick; let own = list.filter((r) => r.mine && r.st === ST.RUN);
      for (const r of list) {
        const q = racer('p' + r.id, r.ch), seat = s!.seats.find((k) => k.id === r.id); q.show(true); shown.add(`p${r.id}:${r.ch}`); q.update(r, dt); spots.set(r.id, { x: r.x, y: r.y });
        if (r.st === ST.RUN && r.ground && Math.abs(r.vx) > 4.5) { const fast = Math.abs(r.vx) > 7.6, gap = fast ? 0.075 : 0.2, n = (steps.get(r.id) ?? 0) + dt; steps.set(r.id, n > gap ? 0 : n); if (n > gap) bits.dust(r.x - Math.sign(r.vx) * 0.3, r.y - 0.6, fast ? 2 : 1, Math.sign(r.vx) * (fast ? 1.6 : 1)); }
        if (r.wall && r.vy < -1 && Math.random() < dt * 18) bits.add('puff', r.x + r.wall * 0.36, r.y - 0.3, 0.2, 0, 1, 0, 0.09, 0.3, '#c9bfae'); if (r.coin && r.st === ST.RUN && Math.random() < dt * 8) bits.add('star', r.x, r.y + 0.9, 0.1, 0, 1, 0, 0.12, 0.4, '#ffd24a', { spin: 5 });
        if (seat && r.st !== ST.DEAD) { tagged.add(r.id); tags.put(r.id, seat.name, PLAYER_COLORS[(r.id - 1) % 6]!, r.mine, r.x, r.y + 1.32, 0.9, (focus.h / 17) * 0.8 * small, r.mine && t > 90 && list.length < 2 ? 0 : 0.95); }
      }
      if (phase === 'score' || (phase === 'ready' && t < -110)) whole(l, dt, phase === 'score' ? 0.05 : 0.08, 2.4);
      else {
        if (!own.length) own = list.filter((r) => r.st === ST.RUN); if (!own.length) own = list.filter((r) => r.mine);
        const xs = own.map((r) => r.x), ys = own.map((r) => r.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), asp = W / H, base = phone ? 11 : 13, h = Math.max(base, y1 - y0 + 9, (x1 - x0 + 12) / asp), lead = own.length === 1 ? own[0]!.vx * 0.2 : 0, hw = (h * asp) / 2;
        const cx = Math.max(Math.min(hw - 5, l.w / 2), Math.min(Math.max(l.w - hw + 5, l.w / 2), (x0 + x1) / 2 + lead)), cy = Math.max(h / 2 - 5.5, Math.min(l.h - h / 2 + 5, (y0 + y1) / 2 + 0.8)); view(cx, cy, h, 5.5, dt);
      }
    } else if (want === 'lobby') {
      const seats = s?.seats ?? [], n = Math.max(1, seats.length), win = phase === 'results' ? s!.winner : 0;
      if (s) seats.forEach((q, i) => { const r = racer('p' + q.id, q.ch); r.whole(); r.show(true); shown.add(`p${q.id}:${q.ch}`); // The panels left and right cover the sides, so everybody stands in the middle, in two rows if needed
        const x = 8 + (i - (n - 1) / 2) * (win ? 1.5 : Math.min(1.5, 5.6 / n)), front = q.id === win, back = n > 3 && i % 2 && !front; r.stand(front ? 8 : x, 1, front ? 1.3 : back ? -0.75 : 0.35, -0.95 + i * 0.08 - (8 - x) * 0.05, (win ? (front ? 'cheer' : 'idle') : q.ready && !q.bot ? 'cheer' : 'idle') as Mood, dt); if (!win || front) { tagged.add(q.id); tags.put(q.id, q.name, PLAYER_COLORS[(q.id - 1) % 6]!, session!.mine.includes(q.id), front ? 8 : x, back ? 3.0 : 2.72, front ? 1.6 : back ? -0.4 : 0.7, (n > 4 ? 0.33 : 0.4) * small, q.online ? 1 : 0.4); } spots.set(q.id, { x: front ? 8 : x, y: back ? 1.75 : 1.47 }); });
      else CHARACTERS.forEach((_, i) => { const r = racer('t' + i, i); r.show(true); shown.add(`t${i}:${i}`); r.stand(7.55 + i * 1.2, 1, i % 2 ? 0.6 : -0.4, -0.95, 'idle', dt); });
      if (s && phase !== 'vote') view(8, phase === 'results' ? 2.7 : 2.9, Math.max(phase === 'results' ? 6 : 6.6, 11 / (W / H)), 3, dt); else view(8, 3.5, Math.max(8.4, 14 / (W / H)), 2, dt);
    } else {
      const g = ghosts.find((q) => q.mine); if (phase === 'build' && g && (phone || l.h > 28 || H < 560)) { const f = footprint(g.type, g.o), h = Math.min(l.h + 5, phone ? 19 : 26), hw = (h * W) / H / 2, x = g.gx + f.w / 2, y = g.gy + f.h / 2; view(Math.max(Math.min(hw - 2, l.w / 2), Math.min(Math.max(l.w - hw + 2, l.w / 2), focus.x + Math.sign(x - focus.x) * Math.max(0, Math.abs(x - focus.x) - hw * 0.45))), Math.max(Math.min(h / 2 - 3, l.h / 2), Math.min(Math.max(l.h - h / 2 + 3, l.h / 2), focus.y + Math.sign(y - focus.y) * Math.max(0, Math.abs(y - focus.y) - h * 0.2))), h, 3.5, dt); } else whole(l, dt, 0.12);
    }
    for (const [k, r] of racers) if (!shown.has(k)) r.show(false); tags.keep(tagged);
    bits.update(dt); words.update(dt); bubbles.update(dt, spots, focus.h * 0.085 * small); setCam(dt); if (phone) { lampsInView(); gl.follow(focus.x, focus.y, (focus.h * W) / H, focus.h); } gl.render(scene, cam, over);
    if (jobs.length && phase !== 'run' && phase !== 'ready') { jobs.shift()!(); aim(); }
    // Too slow? Draw less. Only when the player left the choice to us.
    if (settings.value.quality === 'auto' && !jobs.length && (!phone || performance.now() > settled) && document.visibilityState === 'visible') { slow = dt > (phone ? pace.late : 1 / 38) ? slow + (phone && dt > 0.09 ? 0.6 : dt) : Math.max(0, slow - dt * 0.7); if (slow > 3.5) { if (phone && pace.ease()) slow = 0; else if (tier !== 'low') { tier = tier === 'high' ? 'medium' : 'low'; slow = 0; } else if (phone) { pace.limit = 30; slow = 0; } } }
    const q = quality(); if (q !== gl.q) { resize(); aim(); }
  };

  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3();
  resize();
  // Phones get the menu pictures ready-made (tools/build-pictures.mjs): drawing fifty of them would keep a weak one busy for a whole round.
  const drawn = handheld ? fetch('/pics.json').then((r) => (r.ok ? (r.json() as Promise<Record<string, string>>) : {})).catch(() => ({})) : null;
  void Promise.all([loadSet('/models/kit.glb').then((m) => { kit = m; step(); }), loadSet('/models/parts.glb').then((m) => { m.forEach((v, k) => parts.set(k, v)); step(); }), loadRigs('/models/characters.glb').then((m) => { rigs = m; step(); }), drawn?.then((p) => { pictures.value = p; })]).then(() => { const flag = parts.get('flag'); if (flag) kit.set('flag', flag); go('lobby'); album(); step(); ready = true; loading.value = { done: 4, total: 4, ready: true }; });
  let current: Session | null = null;
  return {
    boom(type, x, y) { const big = type === 'bigbomb'; blast(x, y, big ? 1.35 : 0.8, big ? 'KA-BOOM' : 'BOOM'); },
    state(s, old) { state = s; if (phone && s?.phase === 'ready' && old?.phase !== 'ready') pace.again(slow === 0); placedKey = s ? s.placed.map((p) => p.id).join() : ''; if (!s) { racers.forEach((r) => r.dispose()); racers.clear(); } },
    event: (e, own) => event(e, own, current?.world ?? null), emote: (pid, n) => { bubbles.say(pid, n); for (const [k, r] of racers) if (k.startsWith(`p${pid}:`)) r.play(n % 4); },
    frame: (dt, session, ghosts) => { current = session; draw(dt, session, ghosts); },
    cellAt(px, py) { ray.setFromCamera(new THREE.Vector2((px / W) * 2 - 1, 1 - (py / H) * 2), cam); ray.ray.intersectPlane(plane, hit); return { x: hit.x, y: hit.y }; },
  };
}
