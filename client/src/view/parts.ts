/** The placed parts and everything about them that moves. Positions come straight from the physics. */
import * as THREE from 'three';
import { FX, PARTS, type PartId } from '../../../shared/catalog.ts';
import { DT } from '../../../shared/const.ts';
import type { Placed } from '../../../shared/geom.ts';
import { ballAngle, boltsAt, flailAngle, flameLevel, gateState, gloveOut, hatchState, laserLevel, magnetX, pressFace, pressState, reachAt, snapShut, teslaLevel, type Live, type World } from '../../../shared/sim.ts';
import { ink } from './gl.ts';
import { buffer, merge, shape, type Geo, type Model } from './models.ts';

export type PartSet = Map<string, Model>;
const GROUP_COLOR = { platform: '#a9713f', hazard: '#9a4a34', machine: '#6d7680', special: '#c79a3a', bomb: '#2c2a33' } as const;
const cache = new Map<Geo, THREE.BufferGeometry>();
const gb = (g: Geo) => { let b = cache.get(g); if (!b) cache.set(g, (b = buffer(g))); return b; };
const TAU = Math.PI * 2, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(0, 0, 0, 'ZYX');
const set = (m: THREE.InstancedMesh, i: number, x: number, y: number, z: number, rz = 0, s: number | [number, number, number] = 1, ry = 0) => { M.compose(P.set(x, y, z), Q.setFromEuler(E.set(0, ry, rz)), typeof s === 'number' ? S.set(s, s, s) : S.set(...s)); m.setMatrixAt(i, M); };

const beamGeo = shape(new THREE.BoxGeometry(1, 0.09, 0.09), '#ff5a48', 'glow'), blob = shape(new THREE.IcosahedronGeometry(1, 1), '#ffffff', 'glow'), rod = shape(new THREE.BoxGeometry(0.06, 1, 0.06), '#2a2d35', 'metal'), streak = shape(new THREE.BoxGeometry(0.7, 0.035, 0.035), '#d8ecff', 'glow'), arc = shape(new THREE.BoxGeometry(1, 0.07, 0.07), '#a8f6ff', 'glow');
/** Same number in, same number out: lightning that looks wild and needs no memory. */
const jag = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };
/** Where the fuse of a bomb burns. */
const FUSE: Partial<Record<PartId, [number, number, number]>> = { bomb: [0.385, 0.46, 0.085], bigbomb: [0.76, 1.27, 0.15] };

const NONE: Geo = { pos: new Float32Array(0), nor: new Float32Array(0), col: new Uint8Array(0), idx: new Uint32Array(0) };
const LAMP: [number, number, number] = [-1.4, 0.04, 0.655];
/** These move or fall as a whole, so they are never melted into the still mesh. */
const WHOLE: ReadonlySet<PartId> = new Set<PartId>(['tnt', 'grate']);
const FALL = 45;
/** Stand-in shapes, used only when a model is missing. */
export function baseOf(set: PartSet, type: PartId): Geo {
  const q = set.get(type), m = q?.base; if (m) return m; if (q) return NONE;
  const d = PARTS[type], list = d.solids.length ? d.solids : [{ x: 0, y: 0, w: d.w * 0.8, h: d.h * 0.9 }];
  return merge(list.map((b) => ({ geo: shape(new THREE.BoxGeometry(b.w, b.h, 1.1), GROUP_COLOR[d.group], 'paint'), m: new THREE.Matrix4().makeTranslation(b.x, b.y, 0) })));
}
/** Matrix of a part: mirrored first, then turned, then put in place. */
export function place(type: PartId, o: number, cx: number, cy: number): THREE.Matrix4 {
  const [r, f] = PARTS[type].orients[o % PARTS[type].orients.length]!; // A mirrored conveyor runs the other way but looks the same.
  return new THREE.Matrix4().makeTranslation(cx, cy, 0).multiply(new THREE.Matrix4().makeRotationZ((r * Math.PI) / 2)).multiply(new THREE.Matrix4().makeScale(f && type !== 'conveyor' ? -1 : 1, 1, 1));
}

export class PartView {
  readonly group = new THREE.Group(); private bits = new Map<string, THREE.Mesh>(); private many = new Map<string, THREE.InstancedMesh>(); private out: number[] = []; private pop = -9;
  constructor(set: PartSet, readonly type: PartId, private mats: Mats, base: boolean) {
    const m = set.get(type); const b = baseOf(set, type); if (base && b !== NONE) this.group.add(this.mesh(b));
    const bit = (name: string, geo = m?.moving.get('m_' + name)) => { if (geo) { const q = this.mesh(geo); this.bits.set(name, q); this.group.add(q); } };
    const lot = (name: string, n: number, geo = m?.moving.get('m_' + name), tint = false) => { if (!geo) return; const q = new THREE.InstancedMesh(tint ? tinted(gb(geo), n) : gb(geo), tint ? mats.tint : mats.main, n); q.frustumCulled = false; if (!tint) q.layers.enable(1); this.many.set(name, q); this.group.add(q); };
    switch (type) {
      case 'conveyor': lot('roller', 2); lot('cleat', 22); break;
      case 'spring': bit('top'); break;
      case 'saw': bit('blade'); break;
      case 'pendulum': bit('ball'); lot('link', 10); break;
      case 'glove': bit('glove'); lot('scissor', 6); break;
      case 'crossbow': bit('bow'); lot('bolt', 5); break;
      case 'flame': bit('valve'); lot('fire', 12, blob, true); break;
      case 'fan': bit('rotor'); lot('wind', 7, streak); break;
      case 'tnt': bit('spark'); break;
      case 'laser': bit('beam', beamGeo); bit('lamp'); break;
      case 'dish': bit('dish'); break;
      case 'gate': bit('arm'); bit('red'); bit('yellow'); bit('green'); break;
      case 'coin': bit('coin'); break;
      case 'hole': bit('swirl'); bit('core'); break;
      case 'crane': bit('magnet'); bit('trolley'); bit('rod', rod); break;
      case 'terminal': bit('screen'); break;
      case 'hatch': bit('left'); bit('right'); bit('lamp'); break;
      case 'press': bit('shaft'); bit('head'); break;
      case 'flail': bit('ball'); lot('link', 11); break;
      case 'snap': bit('jawl'); bit('jawr'); break;
      case 'tesla': bit('orb'); lot('arc', 32, arc); break;
      case 'bumper': bit('cap'); break;
      case 'bomb': case 'bigbomb': bit('spark'); break;
    }
  }
  private mesh(g: Geo) { const q = new THREE.Mesh(gb(g), this.mats.main); q.layers.enable(1); return q; }
  hit(t: number) { this.pop = t; }
  /** t: tick, may be a fraction. */
  update(l: Live, t: number, w: World | null) {
    const b = this.bits, sec = t * DT; let m: THREE.InstancedMesh | undefined;
    switch (this.type) {
      case 'conveyor': {
        const s = (l.p.o & 1 ? -1 : 1) * FX.conveyorSpeed, run = s * sec;
        if ((m = this.many.get('roller'))) { set(m, 0, -1, 0, 0, -run / 0.43); set(m, 1, 1, 0, 0, -run / 0.43); m.instanceMatrix.needsUpdate = true; }
        if ((m = this.many.get('cleat'))) {
          const L = 2, R = 0.43, half = Math.PI * R, all = 2 * (L + half);
          for (let i = 0; i < 22; i++) { let d = (((run + (i * all) / 22) % all) + all) % all; if (d < L) set(m, i, d - 1, R, 0); else if ((d -= L) < half) { const a = Math.PI / 2 - d / R; set(m, i, 1 + Math.cos(a) * R, Math.sin(a) * R, 0, a - Math.PI / 2); } else if ((d -= half) < L) set(m, i, 1 - d, -R, 0, Math.PI); else { const a = -Math.PI / 2 - (d - L) / R; set(m, i, -1 + Math.cos(a) * R, Math.sin(a) * R, 0, a - Math.PI / 2); } }
          m.instanceMatrix.needsUpdate = true;
        }
        break;
      }
      case 'spring': { const q = b.get('top'), a = (t - this.pop) * DT; if (q) { q.position.set(0, -0.25, 0); q.scale.y = a >= 0 && a < 0.7 ? 1 + Math.exp(-a * 6) * Math.cos(a * 30) * 0.9 : 1; } break; }
      case 'saw': { const q = b.get('blade'); if (q) { q.position.set(FX.sawX, FX.sawY, 0); q.rotation.z = -sec * 17; } break; }
      case 'pendulum': {
        const a = ballAngle(l, t) * (l.dx < 0 ? -1 : 1), q = b.get('ball'); if (q) { q.position.set(Math.sin(a) * FX.ballLen, -Math.cos(a) * FX.ballLen, 0); q.rotation.z = a; }
        if ((m = this.many.get('link'))) { for (let i = 0; i < 10; i++) { const d = 0.14 + i * 0.25; set(m, i, Math.sin(a) * d, -Math.cos(a) * d, 0, a, 1, i % 2 ? Math.PI / 2 : 0); } m.instanceMatrix.needsUpdate = true; } break;
      }
      case 'glove': {
        const k = Math.max(-0.05, gloveOut(l, t)), x = -0.42 + k * FX.gloveReach, q = b.get('glove'); if (q) { q.position.set(x, 0, 0); q.scale.setScalar(1 + Math.max(0, k) * 0.12); }
        if ((m = this.many.get('scissor'))) { const n = 6, st = Math.max(0.02, (x + 0.42) / n); for (let i = 0; i < n; i++) set(m, i, -0.42 + st * (i + 0.5), 0, 0, 0, [st / 0.45, 1.15 - k * 0.3, 1]); m.instanceMatrix.needsUpdate = true; } break;
      }
      case 'crossbow': {
        const first = t - 40 - l.off, age = first >= 0 ? first % FX.bowPeriod : FX.bowPeriod - 1, q = b.get('bow'); if (q) q.position.set(age < 10 ? -0.12 * (1 - age / 10) : 0, 0.02, 0.24);
        if ((m = this.many.get('bolt'))) { const n = w ? Math.min(4, boltsAt(l, t, this.out)) : 0; for (let i = 0; i < 4; i++) { const d = i < n ? this.out[i]! : -1, k = Math.max(0, 1 - d / 2); set(m, i, d, d > 0 ? 0.12 * k : -999, 0.24 * k); } set(m, 4, 0.12, age > 34 ? 0.12 : -999, 0.24); m.instanceMatrix.needsUpdate = true; } break;
      }
      case 'flame': {
        const f = flameLevel(l, t), len = w ? Math.min(FX.flameLen, Math.max(0.1, reachAt(l, t) - 0.5)) : FX.flameLen; const v = b.get('valve'); if (v) { v.position.set(-0.17, 0.22, 0.36); v.rotation.y = f === 1 ? sec * 5 : 0; }
        if ((m = this.many.get('fire'))) { const c = m.geometry.getAttribute('aTint') as THREE.InstancedBufferAttribute; for (let i = 0; i < 12; i++) { const k = (i / 12 + sec * 1.9) % 1, r = f === 1 ? 0.12 + Math.sin(Math.min(1, k * 1.5) * Math.PI * 0.62) * 0.3 * (1 - k * 0.35) : f * 0.3; set(m, i, 0.5 + k * len * (f === 1 ? 1 : 0.12), Math.sin(i * 9.1 + sec * 9) * 0.1 * k, Math.cos(i * 5.3 + sec * 7) * 0.14 * k, i, f > 0 ? r : 0); c.setXYZW(i, 1, 0.92 - k * 0.62, 0.42 - k * 0.38, 0.8); } m.instanceMatrix.needsUpdate = true; c.needsUpdate = true; } break;
      }
      case 'fan': {
        const q = b.get('rotor'); if (q) { q.position.x = 0.05; q.rotation.x = sec * 24; } const len = w ? reachAt(l, t) : FX.fanLen;
        if ((m = this.many.get('wind'))) { for (let i = 0; i < 7; i++) { const k = (i * 0.143 + sec * (0.9 + (i % 3) * 0.15)) % 1; set(m, i, 0.6 + k * (len - 0.4), Math.sin(i * 2.4) * 0.85, Math.cos(i * 4.1) * 0.5, 0, [Math.sin(k * Math.PI) * 1.5, 1, 1]); } m.instanceMatrix.needsUpdate = true; } break;
      }
      case 'tnt': { const q = b.get('spark'), a = l.trig >= 0 ? t - l.trig : -1; if (q) { q.visible = a >= 0; q.position.set(0.41 - a * 0.003, 0.42 + a * 0.001, 0.66 - a * 0.004); q.rotation.z = t; q.scale.setScalar(1 + Math.sin(t * 1.7) * 0.4); } this.group.scale.setScalar(a >= 0 ? 1 + (a / FX.tntFuse) * 0.16 * (0.6 + 0.4 * Math.sin(a * 0.9)) : 1); break; }
      case 'laser': { const f = laserLevel(l, t), q = b.get('beam'), k = b.get('lamp'); if (q) { q.visible = f > 0; q.scale.set(2.1, f === 1 ? 1 + Math.sin(t * 1.3) * 0.25 : 0.25, f === 1 ? 1 : 0.25); } if (k) { k.position.set(-1.38, 0.35, 0.6); k.material = f > 0 ? this.mats.main : this.mats.dark; } break; }
      case 'dish': { const q = b.get('dish'); if (q) { q.position.set(-0.16, 0.14, 0); q.rotation.y = Math.sin(sec * 0.8 + l.id) * 0.3; } break; }
      case 'gate': {
        const g = gateState(l, t), q = b.get('arm'); if (q) { q.position.set(-1.1, 0, 0); q.rotation.z = g.arm * 1.45 + (g.light === 'y' ? Math.sin(t * 1.4) * 0.012 : 0); }
        for (const [n, y] of [['red', 0.235], ['yellow', -0.005], ['green', -0.245]] as const) { const k = b.get(n); if (k) { k.position.set(-1.22, y, 0.625); k.material = g.light === n[0] ? this.mats.main : this.mats.dark; } } break;
      }
      case 'coin': { const q = b.get('coin'); if (q) { q.visible = !w?.coins.has(l.id); q.rotation.y = sec * 2.4; q.position.y = Math.sin(sec * 3 + l.id) * 0.07; } break; }
      case 'hole': { const q = b.get('swirl'); if (q) { q.rotation.z = -sec * 3.2; q.scale.setScalar(1 + Math.sin(sec * 4) * 0.05); } break; }
      case 'crane': { const x = (magnetX(l, t) - l.cx) * 1, y = -FX.craneDrop + 0.32, q = b.get('magnet'), k = b.get('trolley'), c = b.get('rod'); if (q) { q.position.set(x, y, 0); q.rotation.z = Math.cos(((t + l.off) * TAU) / FX.cranePeriod) * 0.06; } if (k) k.position.set(x, -0.5, 0); if (c) { c.position.set(x, (y - 0.68) / 2, 0); c.scale.y = -0.68 - y; } break; }
      case 'hatch': {
        const h = hatchState(l, t), a = h.turn * 1.4, q = b.get('left'), k = b.get('right'), c = b.get('lamp');
        if (q) { q.position.set(-1.4, 0.5, 0); q.rotation.z = -a; } if (k) { k.position.set(1.4, 0.5, 0); k.rotation.z = a; }
        if (c) { c.position.set(...LAMP); c.material = h.open || (h.warn && Math.floor(t / 6) % 2) ? this.mats.main : this.mats.dark; } break;
      }
      case 'press': {
        const s = pressState(l, t), top = -((w ? pressFace(l, t) : 0.6 + s.out * (FX.pressLen - 0.6)) - FX.pressTall), jit = s.warn * Math.sin(t * 2.3) * 0.035, q = b.get('head'), k = b.get('shaft');
        if (q) q.position.set(jit, top, 0); if (k) { k.position.set(jit, 0, 0); k.scale.y = Math.max(0.05, -top); } break;
      }
      case 'flail': {
        const a = flailAngle(l, t), m1 = l.dx < 0 ? -1 : 1, ux = Math.cos(a) * m1, uy = Math.sin(a), q = b.get('ball'); if (q) { q.position.set(ux * FX.flailLen, uy * FX.flailLen, 0); q.rotation.z = a * m1; }
        if ((m = this.many.get('link'))) { const r = Math.atan2(uy, ux) + Math.PI / 2; for (let i = 0; i < 11; i++) { const d = 0.15 + i * 0.2; set(m, i, ux * d, uy * d, 0, r, 1, i % 2 ? Math.PI / 2 : 0); } m.instanceMatrix.needsUpdate = true; } break;
      }
      case 'snap': { const a = 0.55 + snapShut(l, t) * 0.85, q = b.get('jawl'), k = b.get('jawr'); if (q) { q.position.set(0, -0.42, 0); q.rotation.z = -a; } if (k) { k.position.set(0, -0.42, 0); k.rotation.z = a; } break; }
      case 'tesla': {
        const f = teslaLevel(l, t), q = b.get('orb'); if (q) { q.position.set(0, 0.42, 0); q.scale.setScalar(f === 1 ? 1.25 + Math.sin(t * 1.7) * 0.2 : 0.85 + f * (1 + Math.sin(t * 0.9) * 0.5)); }
        if ((m = this.many.get('arc'))) {
          // Eight bolts of four pieces. While it hums they are short, during the shock they reach the full circle.
          const beat = Math.floor(t / 3), R = f === 1 ? FX.teslaR : f > 0 ? 0.35 + f * 1.4 : 0;
          for (let i = 0; i < 8; i++) {
            const dir = (i / 8) * TAU + jag(i + beat * 3.7) * 0.35, ca = Math.cos(dir), sa = Math.sin(dir); let x = 0, y = 0.2;
            for (let j = 1; j <= 4; j++) {
              const d = (j / 4) * R, o = j < 4 ? jag(i * 7 + j * 31 + beat * 1.9) * 0.16 * R : 0, nx = ca * d - sa * o, ny = sa * d + ca * o + 0.2 * (1 - j / 4), len = Math.hypot(nx - x, ny - y);
              set(m, i * 4 + j - 1, (x + nx) / 2, (y + ny) / 2, 0.25 + 0.1 * (i % 3), Math.atan2(ny - y, nx - x), R ? [len, f === 1 ? 1.5 - j * 0.25 : 0.6, 1] : 0); x = nx; y = ny;
            }
          }
          m.instanceMatrix.needsUpdate = true;
        } break;
      }
      case 'bumper': { const q = b.get('cap'), a = (t - this.pop) * DT; if (q) { q.position.z = 0.4; q.scale.setScalar(a >= 0 && a < 0.5 ? 1 + Math.exp(-a * 8) * Math.cos(a * 34) * 0.35 : 1); } break; }
      case 'grate': {
        const a = l.trig >= 0 ? t - l.trig : -1, fall = (t - l.gone) * DT, g = this.group;
        if (fall > 0) { g.position.set(0, -26 * fall * fall, 0); g.rotation.z = fall * 0.9; } else { const s = a >= 0 ? 0.02 + 0.05 * (a / FX.grateWait) : 0; g.position.set(Math.sin(t * 2.1) * s, a >= 0 ? -0.05 - Math.abs(Math.sin(t * 1.3)) * s : 0, 0); g.rotation.z = Math.sin(t * 1.7) * s * 0.35; } break;
      }
      case 'bomb': case 'bigbomb': { const q = b.get('spark'); if (q) { q.position.set(...FUSE[this.type]!); q.rotation.z = t; q.scale.setScalar(1 + Math.sin(t * 1.7) * 0.4); } break; }
      case 'terminal': { const q = b.get('screen'); if (q) q.position.set(-0.03, 0.5, 0.47); break; }
    }
  }
  dispose() { this.group.removeFromParent(); for (const m of this.many.values()) m.dispose(); }
}
function tinted(g: THREE.BufferGeometry, n: number) { const q = new THREE.BufferGeometry(); q.index = g.index; for (const k of ['position', 'normal', 'aCol']) q.setAttribute(k, g.getAttribute(k)); q.setAttribute('aTint', new THREE.InstancedBufferAttribute(new Float32Array(n * 4).fill(1), 4)); return q; }

export interface Mats { main: THREE.ShaderMaterial; dark: THREE.ShaderMaterial; tint: THREE.ShaderMaterial }
export function mats(dither = 0, color?: THREE.Vector4): Mats {
  const m: Mats = { main: ink({ rim: 0.22 }), dark: ink(), tint: ink({ tints: true }) }; m.dark.uniforms.uTint!.value = new THREE.Vector4(0.05, 0.06, 0.1, 0.72);
  for (const q of Object.values(m) as THREE.ShaderMaterial[]) { q.uniforms.uDither!.value = dither; if (color && q !== m.dark) q.uniforms.uTint!.value = color; }
  return m;
}

/** All parts of a course. What never moves is melted into one mesh. */
export class PartsLayer {
  readonly root = new THREE.Group(); private views = new Map<number, { v: PartView; l: Live }>(); private still: THREE.Mesh | null = null; private key = ''; private goneAt = 0;
  constructor(private set: PartSet, private m: Mats) {}
  sync(live: readonly Live[], key: string) {
    if (key === this.key) return; this.key = key;
    const keep = new Set(live.map((l) => l.id));
    for (const [id, q] of this.views) if (!keep.has(id)) { q.v.dispose(); this.views.delete(id); }
    for (const l of live) {
      const old = this.views.get(l.id); if (old && old.v.type === l.type && old.l.p.o === l.p.o && old.l.cx === l.cx && old.l.cy === l.cy) { old.l = l; continue; }
      old?.v.dispose(); const v = new PartView(this.set, l.type, this.m, WHOLE.has(l.type)); v.group.matrixAutoUpdate = true; const [r, f] = PARTS[l.type].orients[l.p.o % PARTS[l.type].orients.length]!;
      const holder = new THREE.Group(); holder.position.set(l.cx, l.cy, 0); holder.rotation.z = (r * Math.PI) / 2; holder.scale.x = f && l.type !== 'conveyor' ? -1 : 1; holder.add(v.group); this.root.add(holder); this.views.set(l.id, { v, l });
    }
    this.melt(-Infinity);
  }
  private melt(t: number) {
    this.goneAt = t; this.still?.geometry.dispose(); this.still?.removeFromParent(); this.still = null;
    const list = [...this.views.values()].filter((q) => !WHOLE.has(q.l.type) && q.l.gone > t && (q.l.type !== 'coin')).map((q) => ({ geo: baseOf(this.set, q.l.type), m: place(q.l.type, q.l.p.o, q.l.cx, q.l.cy) }));
    if (!list.length) return; this.still = new THREE.Mesh(buffer(merge(list)), this.m.main); this.still.layers.enable(1); this.still.matrixAutoUpdate = false; this.root.add(this.still);
  }
  update(t: number, w: World | null) {
    let last = -Infinity; for (const { v, l } of this.views.values()) { const on = l.gone + (l.type === 'grate' ? FALL : 0) > t; if (!on) last = Math.max(last, l.gone); v.group.visible = on; if (on) v.update(l, t, w); }
    if (last !== -Infinity && last > this.goneAt) this.melt(t); else if (last === -Infinity && this.goneAt !== -Infinity) this.melt(-Infinity);
  }
  get(id: number) { return this.views.get(id)?.v; }
  clear() { for (const q of this.views.values()) q.v.dispose(); this.views.clear(); this.root.clear(); this.still?.geometry.dispose(); this.still = null; this.key = ''; }
}
export const asLive = (p: Placed, cx: number, cy: number, dx: number, dy: number): Live => ({ p, type: p.type, id: p.id, cx, cy, dx, dy, off: 0, trig: -1, gone: Infinity, reach: [] });
