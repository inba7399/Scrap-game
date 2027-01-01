/** What lies and flies on the track: bubbles, little gold wheels to collect, rockets, fireballs, comets, slime. Many of a kind are drawn at once. */
import * as THREE from 'three';
import { handheld } from '../../device.ts';
import { bubbleAt } from '../../../../shared/kart/items.ts';
import type { Place, Track } from '../../../../shared/kart/track.ts';
import type { World } from '../../../../shared/kart/world.ts';
import { BUBBLES, THING, type KartState, type Thing } from '../../../../shared/kart/types.ts';
import { cylinderShape, fromThree, join, kindNo, Maker, rgb, single, type Piece } from './geo.ts';
import { craft, FLAT } from './gl.ts';
import type { Kind } from './kinds.ts';
import { BLUE, CELL, DEEP, FIRE, GOLD, GREEN, RED, VIOLET, WHITE, type Effects } from './fx.ts';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), N = new THREE.Vector3(), E = new THREE.Euler(), ID = new THREE.Matrix4();
class Many {
  readonly mesh: THREE.InstancedMesh; n = 0;
  constructor(shape: Piece[], max: number) { this.mesh = new THREE.InstancedMesh(join(shape, handheld), craft(), max); this.mesh.frustumCulled = false; this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.userData.flat = FLAT.plain; this.mesh.count = 0; }
  begin() { this.n = 0; }
  put(m: THREE.Matrix4) { if (this.n < this.mesh.instanceMatrix.count) this.mesh.setMatrixAt(this.n++, m); }
  end() { this.mesh.count = this.n; this.mesh.visible = this.n > 0; if (this.n) { this.mesh.instanceMatrix.clearUpdateRanges(); this.mesh.instanceMatrix.addUpdateRange(0, this.n * 16); this.mesh.instanceMatrix.needsUpdate = true; } }
}
/* ---------- the small models, made in code ---------- */
/** A body of revolution along +z from [radius, z] points. */
const turned = (kind: Kind, color: string, pts: [number, number][], n = 20): Piece => { const g = (k: number) => fromThree(new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(Math.max(0.0001, r), z)), k).rotateX(Math.PI / 2), kind, color); return { shape: { full: g(n), low: g(10) }, m: ID }; };
/** A plate with an outline in the plane x-z or z-y, a little thick. */
const plate = (kind: Kind, color: string, pts: [number, number][], t: number, m: THREE.Matrix4): Piece => { const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }).translate(0, 0, -t / 2); return { shape: single(fromThree(g, kind, color)), m }; };
const turn = (a: number) => new THREE.Matrix4().makeRotationZ(a);
function rocket(body: string, fin: string): Piece[] {
  const fins = [0, 1, 2, 3].map((i) => plate('gloss', fin, [[0.16, -0.62], [0.46, -0.78], [0.46, -0.52], [0.18, -0.12]], 0.05, turn((i * Math.PI) / 2 + Math.PI / 4).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2))));
  return [turned('gloss', body, [[0.2, -0.66], [0.25, -0.3], [0.26, 0.15], [0.22, 0.45]]), turned('gloss', fin, [[0.22, 0.45], [0.16, 0.66], [0.07, 0.84], [0, 0.9]]), turned('chrome', '#d8dce2', [[0.265, 0.1], [0.285, 0.14], [0.265, 0.18]]), turned('dark', '#22242a', [[0, -0.6], [0.12, -0.62], [0.17, -0.76], [0.2, -0.66]]), turned('glow', '#8fd4ff', [[0.13, -0.7], [0, -0.69]]), ...fins];
}
/** A glowing ball of coal and lava. */
const coal = (a: string, b: string, r: number): Piece[] => { const g = (k: number) => { const q = fromThree(new THREE.IcosahedronGeometry(r, k), 'glow', a), c1 = rgb(a), c2 = rgb(b); for (let i = 0; i < q.pos.length / 3; i++) { const x = q.pos[i * 3]!, y = q.pos[i * 3 + 1]!, z = q.pos[i * 3 + 2]!, n = Math.sin(x * 7 / r + Math.sin(y * 5 / r)) * Math.sin(y * 6 / r + 1) * Math.sin(z * 6.5 / r + Math.sin(x * 4 / r)), f = Math.max(0, Math.min(1, n * 2.4 + 0.45)), e = 1 + n * 0.09; for (let j = 0; j < 3; j++) { q.col[i * 4 + j] = (c1[j]! * f + c2[j]! * (1 - f)) * 255; q.pos[i * 3 + j]! *= e; } } return q; }; return [{ shape: { full: g(3), low: g(1) }, m: ID }]; };
/** A puddle: thick in the middle, with arms and drops around it. */
function slime(): Piece[] {
  const m = new Maker(), c = rgb('#4fc414'), k = kindNo('jelly'), A = handheld ? 20 : 40, B = handheld ? 4 : 7, edge = (a: number) => 1.05 + 0.20 * Math.sin(a * 3 + 1) + 0.16 * Math.sin(a * 5 + 2.2) + 0.12 * Math.sin(a * 8 + 0.4), h = (f: number, a: number) => 0.13 * (1 - f ** 4) ** 0.5 * (0.75 + 0.35 * Math.sin(a * 4 + f * 6) * f) + 0.05 * Math.exp(-((f - 0.1) ** 2) * 9), at = (f: number, a: number): [number, number, number] => [Math.sin(a) * edge(a) * f, 0.02 + h(f, a), Math.cos(a) * edge(a) * f], ids: number[][] = [];
  const nor = (f: number, a: number): [number, number, number] => { const p = at(f, a), q = at(Math.min(1, f + 0.02), a), r = at(f, a + 0.03), u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]], n: [number, number, number] = [v[1]! * u[2]! - v[2]! * u[1]!, v[2]! * u[0]! - v[0]! * u[2]!, v[0]! * u[1]! - v[1]! * u[0]!], l = Math.hypot(...n) || 1, s = n[1] < 0 ? -1 : 1; return f > 0.985 ? [Math.sin(a) * 0.9, 0.4, Math.cos(a) * 0.9] : [(n[0] / l) * s, (n[1] / l) * s, (n[2] / l) * s]; };
  const mid = m.dot(0, 0.02 + h(0, 0), 0, 0, 1, 0, c, k, 0, 0); for (let i = 1; i <= B; i++) { const f = (i / B) ** 0.7; ids.push(Array.from({ length: A }, (_, j) => { const a = (j / A) * Math.PI * 2, p = at(f, a), n = nor(f, a); return m.dot(...p, ...n, c, k, p[0], p[2]); })); }
  for (let j = 0; j < A; j++) { const e = (j + 1) % A; m.tri(mid, ids[0]![j]!, ids[0]![e]!); for (let i = 0; i < B - 1; i++) m.quad(ids[i]![j]!, ids[i + 1]![j]!, ids[i + 1]![e]!, ids[i]![e]!); }
  const drop = (x: number, z: number, r: number): Piece => ({ shape: { full: fromThree(new THREE.SphereGeometry(r, 12, 6, 0, 7, 0, Math.PI / 2).scale(1, 0.4, 1), 'jelly', '#4fc414'), low: fromThree(new THREE.SphereGeometry(r, 7, 3, 0, 7, 0, Math.PI / 2).scale(1, 0.4, 1), 'jelly', '#4fc414') }, m: new THREE.Matrix4().makeTranslation(x, 0.01, z) }); return [{ shape: m.shape, m: ID }, drop(1.45, 0.5, 0.17), drop(-1.3, -0.75, 0.13), drop(-0.5, 1.5, 0.2), drop(0.7, -1.45, 0.11)];
}
/** A small golden wheel. */
function token(): Piece[] { const gold = '#ffb60a', p: Piece[] = [turned('gloss', gold, [[0.3, -0.07], [0.42, -0.075], [0.45, 0], [0.42, 0.075], [0.3, 0.07], [0.3, -0.07]], 24), turned('gloss', gold, [[0, -0.05], [0.1, -0.06], [0.1, 0.06], [0, 0.05]], 12)]; for (let i = 0; i < 5; i++) p.push(plate('gloss', gold, [[-0.045, 0.08], [0.045, 0.08], [0.06, 0.33], [-0.06, 0.33]], 0.06, turn((i * Math.PI * 2) / 5))); return p; }

const KINDS: Record<number, { id: string; make: () => Piece[]; max: number }> = {
  [THING.ROCKET]: { id: 'rocket', make: () => rocket('#f1f0ec', '#8a3ff0'), max: 14 }, [THING.SEEKER]: { id: 'seeker', make: () => rocket('#2b2e38', '#e22c20'), max: 8 }, [THING.COMET]: { id: 'comet', make: () => coal('#a8dcff', '#10308c', 0.8), max: 3 }, [THING.FIRE]: { id: 'fire', make: () => coal('#ffa012', '#5c0f02', 0.72), max: 8 }, [THING.SLIME]: { id: 'slime', make: slime, max: 16 },
};
export class Props {
  readonly group = new THREE.Group(); private wheel: Many; private kinds = new Map<number, Many>(); private pop: Float32Array; private popB: Float32Array; private far = handheld ? 95 : 260; private seen = new Map<number, THREE.Vector3>(); private w = { tick: 0, setup: { seed: 0 } }; private many = new Uint8Array(0);
  constructor(readonly track: Track, private fx: Effects) {
    this.wheel = new Many(token(), track.buttons.length + 1); for (const k in KINDS) { const q = KINDS[k]!; this.kinds.set(Number(k), new Many(q.make(), q.max)); } this.group.add(this.wheel.mesh, ...[...this.kinds.values()].map((m) => m.mesh));
    this.pop = new Float32Array(track.boxes.length).fill(1); this.popB = new Float32Array(track.buttons.length).fill(1); this.many = new Uint8Array(track.boxes.length);
  }
  /** What is in bubble i: number in BUBBLES. */
  kind(i: number) { return this.many[i]!; }
  frame(t: number, tick: number, seed: number, dt: number, eye: THREE.Vector3, ahead: THREE.Vector3, boxes: Uint32Array, buttons: Uint32Array) {
    const near = (p: Place) => { const x = p.x - eye.x, y = p.y - eye.y, z = p.z - eye.z, d = x * x + y * y + z * z; return d < this.far * this.far && x * ahead.x + y * ahead.y + z * ahead.z > -4; }; this.w.tick = Math.floor(tick); this.w.setup.seed = seed;
    for (let i = 0; i < this.track.boxes.length; i++) { const p = this.track.boxes[i]!, there = (boxes[i] ?? 0) <= tick; this.pop[i] = there ? Math.min(1, this.pop[i]! + dt * 3) : 0; const s = this.pop[i]!; if (s < 0.02) continue; const id = bubbleAt(this.w as unknown as World, i); for (let k = 0; k < BUBBLES.length; k++) if (BUBBLES[k]!.id === id) this.many[i] = k; if (!near(p)) continue; const h = 1.02 + Math.sin(t * 2.1 + i) * 0.09, r = 0.78 * s * (1 + Math.sin(s * Math.PI) * 0.25 + Math.sin(t * 3.1 + i * 2) * 0.012); this.fx.bubble(p.x + p.nx * h, p.y + p.ny * h, p.z + p.nz * h, r, this.many[i]!); }
    this.wheel.begin(); for (let i = 0; i < this.track.buttons.length; i++) { const p = this.track.buttons[i]!, there = (buttons[i] ?? 0) <= tick; this.popB[i] = there ? Math.min(1, this.popB[i]! + dt * 4) : 0; const s = this.popB[i]!; if (s > 0.02 && near(p)) { const h = 0.62 + Math.sin(t * 3 + i * 0.6) * 0.06; N.set(p.nx, p.ny, p.nz); Q.setFromUnitVectors(UP, N).multiply(Q2.setFromAxisAngle(UP, t * 2.6 + i * 0.5)); this.wheel.put(M.compose(P.set(p.x + p.nx * h, p.y + p.ny * h, p.z + p.nz * h), Q, S.set(s, s, s))); } } this.wheel.end();
  }
  things(list: readonly Thing[], t: number, dt: number, eye: THREE.Vector3) {
    const fx = this.fx, few = handheld ? 0.5 : 1; for (const m of this.kinds.values()) m.begin();
    for (const q of list) {
      const m = this.kinds.get(q.kind); if (!m) continue; let last = this.seen.get(q.id); if (!last) this.seen.set(q.id, (last = new THREE.Vector3(q.x, q.y + 0.55, q.z))); const d = Math.hypot(q.x - eye.x, q.y - eye.y, q.z - eye.z), far = d > 150, sp = Math.hypot(q.vx, q.vy, q.vz) || 1, dx = q.vx / sp, dy = q.vy / sp, dz = q.vz / sp; let s = 1, up = 0.55;
      if (q.kind === THING.SLIME) { const a = q.t / 60, hop = Math.hypot(q.vx, q.vz) > 1; up = 0; s = Math.min(1, 0.25 + a * 4) * (1 + Math.sin(Math.min(1, a * 2.2) * Math.PI) * 0.16); E.set(0, q.yaw + q.id, 0, 'YXZ'); S.set(s * (1.25 + Math.sin(t * 2.2 + q.id) * 0.02), s * (1 + Math.sin(t * 3.1 + q.id) * 0.12) * (hop ? 2.6 : 1), s * (1.25 + Math.cos(t * 2.5 + q.id) * 0.02)); m.put(M.compose(P.set(q.x, q.y + 0.01, q.z), Q.setFromEuler(E), S)); if (!far && Math.random() < dt * (hop ? 30 : 1.6)) fx.s.add(CELL.drop, q.x + Math.random() - 0.5, q.y + 0.3, q.z + Math.random() - 0.5, 0, 1.6, 0, 0.5, 0.07, 0, GREEN, 0.35, 0.9, 9, 0, 0, 0); continue; }
      const hot = q.kind === THING.FIRE, star = q.kind === THING.COMET; if (hot) up = 0.72; E.set(hot ? t * sp * 1.2 * (q.n === 1 ? -1 : 1) : -Math.asin(Math.max(-1, Math.min(1, dy))), q.yaw, hot || star ? t * 2 : t * 7 + q.id, 'YXZ'); m.put(M.compose(P.set(q.x, q.y + up, q.z), Q.setFromEuler(E), S.set(s, s, s)));
      if (!far) {
        const y = q.y + up, k = Math.min(4, last.distanceTo(P) / 0.8), back = hot || star ? 0.2 : 0.72, n = Math.floor(k * few + Math.random());
        if (hot || star) { const c = hot ? FIRE : BLUE; fx.s.now(CELL.glow, q.x, y, q.z, 2.3 + Math.sin(t * 31) * 0.14, hot ? RED : DEEP, 0.16, 1.1); fx.s.now(CELL.fireA, q.x, y, q.z, 1.25, hot ? RED : DEEP, 0.34, 1.25, t * 5); fx.s.now(CELL.fireB, q.x, y, q.z, 1.4, c, 0.2, 1.15, -t * 4); for (let i = 0; i < n; i++) { const f = i / Math.max(1, n); fx.fire(last.x + (q.x - last.x) * f, y + (Math.random() - 0.3) * 0.5, last.z + (q.z - last.z) * f, -q.vx * 0.05 + (Math.random() - 0.5) * 2, 1.2, -q.vz * 0.05 + (Math.random() - 0.5) * 2, star ? 0.8 : 0.62, 0.5, Math.random() < 0.3 ? (hot ? RED : VIOLET) : c, 0.6); } if (Math.random() < dt * 40 * few) fx.spark(q.x, y, q.z, q.vx * 0.3, 2, q.vz * 0.3, 0.06, c); }
        else { const c = q.kind === THING.SEEKER ? FIRE : VIOLET, x = q.x - dx * back, z = q.z - dz * back, yy = y - dy * back; fx.jet(x, yy, z, -dx, -dy, -dz, 1.5, 0.3, q.kind === THING.SEEKER ? 0 : 1, t, q.id); fx.s.now(CELL.glow, x - dx * 0.25, yy, z - dz * 0.25, 0.95, c, 0.5, 1.3); for (let i = 0; i < n; i++) { const f = i / Math.max(1, n); fx.smoke(last.x + (q.x - last.x) * f - dx, yy, last.z + (q.z - last.z) * f - dz, -q.vx * 0.05, 0.2, -q.vz * 0.05, 0.3, 0.7, 0.3); } if (Math.random() < dt * 30 * few) fx.spark(x, yy, z, -q.vx * 0.2, 1, -q.vz * 0.2, 0.05, c); }
      }
      last.set(q.x, q.y + up, q.z);
    }
    if (this.seen.size > list.length + 20) for (const id of this.seen.keys()) if (!list.some((q) => q.id === id)) this.seen.delete(id); for (const m of this.kinds.values()) m.end();
  }
  /** Force fields, and the glass ball that carries a lost car back. */
  karts(list: readonly KartState[], f: (k: KartState) => { x: number; y: number; z: number; ux: number; uy: number; uz: number }, t: number) {
    for (const k of list) if (k.shield > 0 || k.rescue > 0) { const q = f(k), last = k.shield < 120 && (k.shield >> 3) & 1; if (k.rescue > 0) this.fx.balls.put(q.x, q.y + 0.45, q.z, 1.55 + Math.sin(t * 6) * 0.02, BLUE, 7, 0.7); else this.fx.balls.put(q.x + q.ux * 0.42, q.y + q.uy * 0.42, q.z + q.uz * 0.42, 1.62 + Math.sin(t * 5) * 0.015, SHIELD, 6, last ? 0.35 : 1, q.ux, q.uy, q.uz); }
  }
  dispose() { this.group.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); (m.material as THREE.Material | undefined)?.dispose?.(); }); this.group.removeFromParent(); }
}
const SHIELD = [0.28, 1.25, 1.7] as const; void GOLD; void cylinderShape;
