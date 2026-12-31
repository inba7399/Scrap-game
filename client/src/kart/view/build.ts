/** Dresses a track: runs the theme, sorts everything into squares that are drawn or skipped as a whole, looks after lamps and moving scenery. */
import * as THREE from 'three';
import { handheld } from '../../device.ts';
import { hazardAt, type Track } from '../../../../shared/kart/track.ts';
import type { At, Builder, Color, Spread, Sweep, Theme } from './api.ts';
import { boxShape, cylinderShape, join, kindNo, loadSet, Maker, pieces, rgb, type Bit, type Piece, type Shape } from './geo.ts';
import { backdrop, craft, FLAT, LAMPS, lin, U } from './gl.ts';
import { buildRoad, sweep } from './road.ts';
import type { Kind } from './kinds.ts';

const CELL = 64, RAD = Math.PI / 180, E = new THREE.Euler(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3();
export const place = (a: At, to = new THREE.Matrix4()) => { E.set((a.pitch ?? 0) * RAD, (a.yaw ?? 0) * RAD, (a.roll ?? 0) * RAD, 'YXZ'); const s = a.scale ?? 1; return to.compose(P.set(a.x, a.y, a.z), Q.setFromEuler(E), typeof s === 'number' ? S.set(s, s, s) : S.set(...s)); };
interface Cell { full: THREE.Mesh; low: THREE.Mesh; at: THREE.Vector3; r: number; /** Phones: grass, flowers and posts, not drawn far away. */ small: boolean }
interface Lamp { p: THREE.Vector3; c: THREE.Color; range: number }
export const solid = craft();
/** A model as real objects, for things that move on their own. */
export function figure(m: Bit, low = handheld): { node: THREE.Object3D; parts: Record<string, THREE.Object3D> } {
  const parts: Record<string, THREE.Object3D> = {}, still: Piece[] = [], node = new THREE.Group();
  const walk = (b: Bit, up: THREE.Matrix4) => { const w = up.clone().multiply(b.at); if (b.name.startsWith('m_')) { const g = new THREE.Group(); w.decompose(g.position, g.quaternion, g.scale); const list = pieces({ ...b, at: new THREE.Matrix4() }, new THREE.Matrix4()); if (list.length) g.add(new THREE.Mesh(join(list, low), solid)); node.add(g); parts[b.name.slice(2)] = g; return; } if (b.shape) still.push({ shape: b.shape, m: w }); b.kids.forEach((k) => walk(k, w)); };
  walk(m, new THREE.Matrix4()); if (still.length) node.add(new THREE.Mesh(join(still, low), solid)); return { node, parts };
}

export class Scenery {
  readonly group = new THREE.Group(); readonly still = new THREE.Group(); readonly live = new THREE.Group(); private cells: Cell[] = []; private lamps: Lamp[] = []; private movers: { node: THREE.Object3D; parts: Record<string, THREE.Object3D>; fn: (node: THREE.Object3D, t: number, parts: Record<string, THREE.Object3D>) => void; r: number }[] = [];
  private hazards: { node: THREE.Object3D; parts: Record<string, THREE.Object3D>; swing: boolean }[] = []; readonly box = new THREE.Box3(); triangles = 0; missing = new Set<string>(); private sky: THREE.Mesh | null = null; private far = 500;
  constructor(readonly track: Track, readonly theme: Theme) { this.group.add(this.still, this.live); }
  async load(progress: (f: number) => void) {
    const names = ['common', ...this.theme.sets.filter((s) => s !== 'common')], got = new Map<string, Map<string, Bit>>(); let n = 0; await Promise.all(names.map(async (s) => { got.set(s, await loadSet(s)); progress((++n / names.length) * 0.6); }));
    const find = (id: string): Bit | null => { const [s, m] = id.split('.') as [string, string], b = got.get(s)?.get(m) ?? null; if (!b && !this.missing.has(id)) { this.missing.add(id); console.warn('no model', id); } return b; };
    const list: Piece[] = [], nothing: Shape = boxShape('card', '#c49a6c', 1, 1, 1), t = this.track, add = (p: Piece) => { list.push(p); }, tone = (c?: Color) => (c ? rgb(c) : undefined);
    const put = (model: string, at: At) => { const b = find(model), m = place(at); if (!b) add({ shape: nothing, m }); else pieces(b, m, true, tone(at.tint), list); };
    let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const on = (u: number, d = 0, path = 0) => { const p = t.paths[path]!, q = p.point(p.sOf(u), d); return { x: q.x, y: q.y, z: q.z, yaw: q.yaw / RAD }; };
    const beside = (u: number, side: 'L' | 'R', off: number, path = 0) => { const p = t.paths[path]!, s = p.sOf(u), i = p.wrap(Math.round(s / p.step)), d = p.half[i]! + (side === 'L' ? p.vergeL[i]! : p.vergeR[i]!) + off, q = p.point(s, side === 'L' ? -d : d); return { x: q.x, y: p.y[i]!, z: q.z, yaw: q.yaw / RAD }; };
    const free = (x: number, z: number, r: number, y0 = -1e9, y1 = 1e9) => { for (const p of t.paths) for (let i = 0; i < p.n; i += 2) if (p.y[i]! >= y0 && p.y[i]! <= y1 && Math.hypot(p.x[i]! - x, p.z[i]! - z) < r + p.half[i]! + Math.max(p.vergeL[i]!, p.vergeR[i]!)) return false; return true; };
    const b: Builder = {
      track: t, put, on, beside, free, rnd,
      live: (model, at, fn) => { const q = find(model); if (!q) { put(model, at); return; } const f = figure(q); place(at).decompose(f.node.position, f.node.quaternion, f.node.scale); this.live.add(f.node); const s = new THREE.Box3().setFromObject(f.node).getBoundingSphere(new THREE.Sphere()); this.movers.push({ ...f, fn, r: s.radius }); },
      along: (model, o: Spread) => { const p = t.paths[o.path ?? 0]!, a = p.sOf(o.from), b0 = p.sOf(o.to), e = p.closed && b0 <= a ? b0 + p.length : b0, names = typeof model === 'string' ? [model] : model; let k = 0; for (const side of o.side === 'L' ? ['L'] : o.side === 'R' ? ['R'] : (['L', 'R'] as const)) for (let s = a; s <= e; s += o.step) { const i = p.wrap(Math.round(s / p.step) % p.n), L = side === 'L', d = p.half[i]! + (L ? p.vergeL[i]! : p.vergeR[i]!) + (o.off ?? 0), q = p.point(s, L ? -d : d), sc = Array.isArray(o.scale) ? o.scale[0] + rnd() * (o.scale[1] - o.scale[0]) : o.scale ?? 1; put(names[Math.floor(rnd() * names.length)]!, { x: q.x, y: p.y[i]! + (o.dy ?? 0), z: q.z, yaw: q.yaw / RAD + (o.yaw ?? 0) * (L ? -1 : 1) + (L ? 0 : 0) + (rnd() - 0.5) * (o.jitter ?? 0), scale: sc, tint: o.tints?.[k++ % o.tints.length] }); } },
      sweep: (o: Sweep) => sweep(t, o, add),
      box: (kind, color, at, w, h, d) => add({ shape: boxShape(kind, color, w, h, d, Math.min(0.6, Math.min(w, h, d) * 0.06)), m: place(at) }),
      cylinder: (kind, color, at, r, h, sides, r2) => add({ shape: cylinderShape(kind, color, r, h, sides, r2), m: place(at) }),
      ground: (kind: Kind, color: Color, at: At, w: number, d: number) => { const m = new Maker(), c = rgb(color), k = kindNo(kind); m.face([[-w / 2, 0, d / 2], [w / 2, 0, d / 2], [w / 2, 0, -d / 2], [-w / 2, 0, -d / 2]], c, k); add({ shape: m.shape, m: place(at) }); },
      scatter: (models, o) => { for (let i = 0, k = 0; i < o.n * 6 && k < o.n; i++) { const x = o.x + (rnd() - 0.5) * o.w, z = o.z + (rnd() - 0.5) * o.d; if (!free(x, z, o.clear)) continue; k++; const s = o.scale ? o.scale[0] + rnd() * (o.scale[1] - o.scale[0]) : 1; put(models[Math.floor(rnd() * models.length)]!, { x, y: o.y, z, yaw: rnd() * 360, scale: s, tint: o.tints?.[Math.floor(rnd() * o.tints.length)] }); } },
      lamp: (o) => { this.lamps.push({ p: new THREE.Vector3(o.x, o.y, o.z), c: lin(o.color).multiplyScalar(o.power), range: o.range }); },
    };
    buildRoad(t, this.theme.road, this.theme.branch, add, (model, x, y, z, yaw) => put(model, { x, y, z, yaw }));
    if (got.get('common')?.get('arch')) { const p = t.road, h = (p.half[0]! * 2 + p.vergeL[0]! + p.vergeR[0]! + 2.4) / 15, q = p.point(1.2, 0); put('common.arch', { x: q.x, y: q.y, z: q.z, yaw: q.yaw / RAD, scale: [Math.max(1, h), 1, 1] }); }
    // A mistake in the dress must never keep anybody from racing.
    try { this.theme.build(b); } catch (e) { console.error('dress of ' + t.def.id, e); } progress(0.7);
    for (const h of t.def.hazards ?? []) { const q = find(h.model), f = q ? figure(q) : figure({ name: '', at: new THREE.Matrix4(), shape: cylinderShape('paint', '#b3352b', h.r, h.r * 2, 14), kids: [] }); this.live.add(f.node); this.hazards.push({ ...f, swing: h.kind === 'swing' }); }
    // Sorting into squares.
    const cells = new Map<string, Piece[]>(), sp = new THREE.Vector3(), size = new Map<Shape, { c: THREE.Vector3; r: number }>();
    for (const p of list) {
      let q = size.get(p.shape); if (!q) { const bx = new THREE.Box3().setFromArray(p.shape.full.pos), s = bx.getBoundingSphere(new THREE.Sphere()); size.set(p.shape, (q = { c: s.center, r: s.radius })); }
      sp.copy(q.c).applyMatrix4(p.m); const r = q.r * p.m.getMaxScaleOnAxis(), k = r > 90 ? 'big' : `${handheld && r < 2.6 ? 's' : ''}${Math.floor(sp.x / CELL)},${Math.floor(sp.z / CELL)}`; (cells.get(k) ?? cells.set(k, []).get(k)!).push(p);
    }
    let done = 0; for (const [key, ps] of cells) {
      const full = new THREE.Mesh(join(ps, false), solid), low = new THREE.Mesh(join(ps, true), solid); this.triangles += full.geometry.index!.count / 3; for (const m of [full, low]) { m.matrixAutoUpdate = false; this.still.add(m); } low.visible = false;
      const s = full.geometry.boundingSphere!; this.cells.push({ full, low, at: s.center.clone(), r: key === 'big' ? 1e6 : s.radius, small: key[0] === 's' }); if (++done % 6 === 0) { progress(0.7 + (done / cells.size) * 0.3); await new Promise((r) => setTimeout(r)); }
    }
    for (const p of t.paths) for (let i = 0; i < p.n; i += 4) this.box.expandByPoint(sp.set(p.x[i]!, p.y[i]!, p.z[i]!)); this.box.expandByVector(new THREE.Vector3(26, 0, 26)); this.box.min.y -= 14; this.box.max.y += 30;
    const L = this.theme.look; this.far = L.fog.far; this.sky = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), backdrop([lin(L.sky[0]), lin(L.sky[1]), lin(L.sky[2])])); this.sky.frustumCulled = false; this.sky.renderOrder = 10; this.sky.userData.sky = true; this.group.add(this.sky); progress(1);
  }
  /** What is far gets its simple version, what is lost in the haze is left out. All set: for the one drawing of the shadows. */
  /** tier: 0 low, 1 medium, 2 high. Within the distance it gives, scenery is drawn in full. */
  pick(eye: THREE.Vector3, all = false, tier = 2) {
    const simple = handheld && tier === 0;
    if (this.sky) this.sky.visible = !all; const near = handheld ? (simple ? -1e9 : 4) : [30, 80, 170][tier]!;
    for (const c of this.cells) { const d = c.at.distanceTo(eye) - c.r, show = all || d < (c.small ? 62 : this.far), full = all || (d < near && !(simple && c.r > 1e5)); c.full.visible = show && full; c.low.visible = show && !full; }
  }
  frame(t: number, tick: number, eye: THREE.Vector3) {
    for (const m of this.movers) { const d = m.node.position.distanceTo(eye) - m.r; m.node.visible = d < (handheld ? 130 : 320); if (m.node.visible) m.fn(m.node, t, m.parts); }
    this.hazards.forEach((h, i) => { const d = this.track.def.hazards![i]!, q = hazardAt(d, tick); h.node.position.set(q.x, q.y, q.z); if (d.kind === 'swing') h.node.quaternion.setFromAxisAngle(P.set(Math.cos(d.yaw * RAD), 0, -Math.sin(d.yaw * RAD)), -q.a).multiply(Q.setFromAxisAngle(S.set(0, 1, 0), d.yaw * RAD)); else h.node.rotation.set(0, q.a, 0); h.node.visible = h.node.position.distanceTo(eye) < (handheld ? 160 : 400); this.theme.hazard?.(d.model, h.node, tick); });
  }
  private order: { l: Lamp; d: number }[] = [];
  /** The nearest lamps light the picture; they fade before they change places. */
  light(at: THREE.Vector3) {
    if (this.order.length !== this.lamps.length) this.order = this.lamps.map((l) => ({ l, d: 0 })); for (const o of this.order) o.d = Math.max(0.1, o.l.p.distanceTo(at) - o.l.range * 0.5); this.order.sort((a, b) => a.d - b.d); const next = this.order[LAMPS]?.d ?? 1e9;
    for (let i = 0; i < LAMPS; i++) { const o = this.order[i], p = U.uLampP.value[i]!, c = U.uLampC.value[i]!; if (!o) { p.set(0, -9999, 0, 1); c.setRGB(0, 0, 0); continue; } p.set(o.l.p.x, o.l.p.y, o.l.p.z, o.l.range); c.copy(o.l.c).multiplyScalar(Math.min(1, Math.max(0, (next - o.d) / (next * 0.3)))); }
  }
  dispose() { this.group.traverse((o) => { (o as THREE.Mesh).geometry?.dispose(); }); this.group.removeFromParent(); }
}
export { FLAT };
