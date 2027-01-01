/** Builds a track and its room: runs the world's build(), sorts everything into squares that are drawn or skipped as a whole, looks after lamps and moving scenery. */
import * as THREE from 'three';
import { handheld } from '../../device.ts';
import { hazardAt, newMoment, type HazardDef, type Track } from '../../../../shared/kart/track.ts';
import type { At, Builder, Color, Spread, Sweep, World } from './api.ts';
import { boxShape, cylinderShape, fromThree, join, kindNo, loadSet, Maker, pieces, rgb, tubeShape, type Bit, type Piece, type Shape } from './geo.ts';
import { backdrop, craft, FILM, FLAT, LAMPS, lin, U } from './gl.ts';
import { buildRoad, Station, sweep } from './road.ts';
import type { Kind } from './kinds.ts';

const CELL = handheld ? 40 : 48, RAD = Math.PI / 180, E = new THREE.Euler(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), SEEN = new THREE.Frustum(), VP = new THREE.Matrix4();
export const place = (a: At, to = new THREE.Matrix4()) => { E.set((a.pitch ?? 0) * RAD, (a.yaw ?? 0) * RAD, (a.roll ?? 0) * RAD, 'YXZ'); const s = a.scale ?? 1; return to.compose(P.set(a.x, a.y, a.z), Q.setFromEuler(E), typeof s === 'number' ? S.set(s, s, s) : S.set(...s)); };
type Parts = Record<string, THREE.Object3D>;
/** A square of the scene. Its three versions lie one behind the other in the one geometry: first index and how many. Only phones have the third. */
interface Cell { at: THREE.Vector3; r: number; /** Phones: small things, not drawn far away. */ small: boolean; /** Throws no shadow. */ bare: boolean; box: THREE.Box3; v: [number, number][]; d: number }
/** Everything that never moves, in one geometry and one call (WEBGL_multi_draw; without it the renderer draws the squares one by one). The renderer knows this way of drawing from its BatchedMesh, whose other parts are not needed here. */
class Batch extends THREE.Mesh {
  readonly isBatchedMesh = true; _multiDrawStarts: Int32Array; _multiDrawCounts: Int32Array; _multiDrawCount = 0; _multiDrawInstances = null; _matricesTexture = null; _indirectTexture = null; _colorsTexture = null;
  constructor(g: THREE.BufferGeometry, n: number) { super(g, craft()); this._multiDrawStarts = new Int32Array(n); this._multiDrawCounts = new Int32Array(n); this.frustumCulled = false; this.matrixAutoUpdate = false; }
  put(start: number, count: number) { const i = this._multiDrawCount++; this._multiDrawStarts[i] = start * 4; this._multiDrawCounts[i] = count; }
}
/** One geometry from many. */
function merge(list: THREE.BufferGeometry[]): THREE.BufferGeometry {
  let nv = 0, ni = 0; for (const g of list) { nv += g.getAttribute('position').count; ni += g.index!.count; } const o = new THREE.BufferGeometry(), idx = new Uint32Array(ni), to = { position: new Float32Array(nv * 3), normal: new Int8Array(nv * 4), aCol: new Uint8Array(nv * 4), aUv: new Float32Array(nv * 2) }; let a = 0, b = 0;
  for (const g of list) { for (const k in to) { const q = g.getAttribute(k) as THREE.BufferAttribute; to[k as 'aUv'].set(q.array as Float32Array<ArrayBuffer>, a * q.itemSize); } const q = g.index!.array; for (let i = 0; i < q.length; i++) idx[b + i] = q[i]! + a; a += g.getAttribute('position').count; b += q.length; g.dispose(); }
  o.setAttribute('position', new THREE.BufferAttribute(to.position, 3)); o.setAttribute('normal', new THREE.BufferAttribute(to.normal, 4, true)); o.setAttribute('aCol', new THREE.BufferAttribute(to.aCol, 4, true)); o.setAttribute('aUv', new THREE.BufferAttribute(to.aUv, 2)); o.setIndex(new THREE.BufferAttribute(idx, 1)); return o;
}
interface Danger { node: THREE.Object3D; parts: Parts; r: number; rest: Record<string, { p: THREE.Vector3; q: THREE.Quaternion }>; /** Pins. t: seconds since they fell, -1 they stand. */ fall: { one: THREE.Mesh; t: number; v: THREE.Vector3[]; w: THREE.Vector3[] } | null }
const M1 = new THREE.Matrix4();
/** Something rough for a hazard whose model is not there yet. */
function spare(h: HazardDef): Bit {
  const bit = (name: string, x: number, y: number, z: number, shape: Shape | null, kids: Bit[] = []): Bit => ({ name, at: new THREE.Matrix4().makeTranslation(x, y, z), shape, kids }), ball = (r: number, c: string, k: Kind = 'gloss'): Shape => ({ full: fromThree(new THREE.SphereGeometry(r, 24, 16), k, c), low: fromThree(new THREE.SphereGeometry(r, 12, 8), k, c) });
  if (h.kind === 'pins') { const pin = (): Bit[] => [bit('', 0, 0, 0, { full: fromThree(new THREE.LatheGeometry([[0.01, 0], [0.38, 0], [0.55, 0.6], [0.6, 1.1], [0.42, 1.9], [0.26, 2.3], [0.34, 2.75], [0.24, 3.05], [0.01, 3.12]].map(([a, b]) => new THREE.Vector2(a, b)), 18), 'gloss', '#f4f2ea'), low: fromThree(new THREE.LatheGeometry([[0.01, 0], [0.38, 0], [0.6, 1.1], [0.26, 2.3], [0.34, 2.75], [0.01, 3.12]].map(([a, b]) => new THREE.Vector2(a, b)), 8), 'gloss', '#f4f2ea') }), bit('', 0, 2.1, 0, cylinderShape('gloss', '#d42a20', 0.345, 0.14, 16, 0.3)), bit('', 0, 2.36, 0, cylinderShape('gloss', '#d42a20', 0.29, 0.12, 16, 0.31))]; return bit('', 0, 0, 0, null, [[0, -1.5], [-0.8, 0], [0.8, 0], [-1.6, 1.5], [0, 1.5], [1.6, 1.5]].map(([x, z], i) => bit(`m_pin${i}`, x! * h.r / 2.4, 0, z! * h.r / 2.4, null, pin()))); }
  if (h.kind === 'gate') return bit('', 0, 0, 0, null, [bit('m_door', 0, h.h / 2, 0, null, [0, 1, 2, 3].map((i) => bit('', 0, h.h * (i / 4 - 0.5), 0, boxShape('gloss', i % 2 ? '#17181c' : '#f5bd14', h.w, h.h / 4, h.r * 2, 0.05))))]);
  if (h.kind === 'bite') return bit('', 0, 0, 0, null, [bit('m_top', 0, 3, -h.len / 2, null, [bit('', 0, 2.4, h.len / 2, boxShape('plastic', '#6a7d8a', h.w + 4, 1.6, h.len, 0.5))])]);
  return bit('', 0, 0, 0, ball(h.r, h.kind === 'roll' ? '#7a2ad0' : '#b3352b'));
}
interface Lamp { p: THREE.Vector3; c: THREE.Color; range: number }
export const solid = craft();
/** A model as real objects, for things that move on their own. */
export function figure(m: Bit, low = handheld): { node: THREE.Object3D; parts: Parts } {
  const parts: Parts = {}, still: Piece[] = [], node = new THREE.Group();
  const walk = (b: Bit, up: THREE.Matrix4, to: THREE.Object3D, list: Piece[]) => { const w = up.clone().multiply(b.at); if (b.name.startsWith('m_')) { const g = new THREE.Group(), own: Piece[] = []; w.decompose(g.position, g.quaternion, g.scale); to.add(g); parts[b.name.slice(2)] = g; if (b.shape) own.push({ shape: b.shape, m: new THREE.Matrix4() }); b.kids.forEach((k) => walk(k, new THREE.Matrix4(), g, own)); if (own.length) g.add(new THREE.Mesh(join(own, low), solid)); return; } if (b.shape) list.push({ shape: b.shape, m: w }); b.kids.forEach((k) => walk(k, w, to, list)); };
  walk(m, new THREE.Matrix4(), node, still); if (still.length) node.add(new THREE.Mesh(join(still, low), solid)); return { node, parts };
}
/** Light in the air: halos around lamps (squares that turn to the camera) and sunbeams (boxes that one looks through). Drawn last, added to what is there. */
function glowing(mode: 'halo' | 'beam') {
  return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, side: THREE.DoubleSide, defines: { ...(handheld ? { PHONE: 1 } : {}), ...(mode === 'beam' ? { BEAM: 1 } : {}) }, uniforms: { uExp: U.uExp, uTime: U.uTime, tCraft: U.tCraft },
    vertexShader: `in vec4 aHalo; in vec2 aUv; out vec3 vC; out vec2 vP; out float vD; void main() { vC = aHalo.rgb; vP = aUv; vec4 p = viewMatrix * vec4(position, 1.0);
    #ifndef BEAM
    vD = smoothstep(1.0, 6.0, -p.z); p.xy += aUv * aHalo.a; p.z += min(aHalo.a * 0.5, -p.z * 0.1);
    #else
    vD = aHalo.a;
    #endif
    gl_Position = projectionMatrix * p; }`,
    fragmentShader: `precision highp sampler2DArray; layout(location = 0) out vec4 o; uniform float uExp, uTime; uniform sampler2DArray tCraft; in vec3 vC; in vec2 vP; in float vD; ${FILM}
    void main() { float a;
    #ifdef BEAM
    float n = texture(tCraft, vec3(vP.x * 0.9 + uTime * 0.004, vP.y * 0.07 - uTime * 0.003, 7.0)).b; a = vD * smoothstep(0.0, 0.28, vP.x) * smoothstep(1.0, 0.72, vP.x) * (1.0 - vP.y) * smoothstep(0.0, 0.05, vP.y) * (0.25 + 1.5 * n);
    #else
    float r = dot(vP, vP); if (r >= 1.0) discard; a = (1.0 - r) * (1.0 - r); a = a * a * 0.7 + a * 0.12; a *= vD;
    #endif
    vec3 c = vC * a * uExp;
    #ifdef PHONE
    c = sqrt(film(c)) * 0.8;
    #endif
    o = vec4(c, 0.0); }` });
}

export class Scenery {
  readonly group = new THREE.Group(); readonly still = new THREE.Group(); readonly live = new THREE.Group(); private cells: Cell[] = []; private batch: Batch | null = null; private lamps: Lamp[] = []; private movers: { node: THREE.Object3D; parts: Parts; fn: (node: THREE.Object3D, t: number, parts: Parts) => void; r: number }[] = [];
  private hazards: Danger[] = []; private wheels: { mesh: THREE.InstancedMesh; at: THREE.Matrix4[] } | null = null; private moment = newMoment(); readonly box = new THREE.Box3(); triangles = 0; missing = new Set<string>(); private sky: THREE.Mesh | null = null; private far = 500;
  constructor(readonly track: Track, readonly world: World) { this.group.add(this.still, this.live); }
  async load(progress: (f: number) => void) {
    const names = [...new Set(this.world.sets)], got = new Map<string, Map<string, Bit>>(); let n = 0; await Promise.all(names.map(async (s) => { got.set(s, await loadSet(s)); progress((++n / names.length) * 0.6); }));
    const find = (id: string): Bit | null => { const [s, m] = id.split('.') as [string, string], b = got.get(s)?.get(m) ?? null; if (!b && !this.missing.has(id)) { this.missing.add(id); console.warn('no model', id); } return b; };
    const list: Piece[] = [], nothing: Shape = boxShape('card', '#c49a6c', 4, 4, 4), t = this.track, add = (p: Piece) => { list.push(p); }, tone = (c?: Color) => (c ? rgb(c) : undefined);
    const put = (model: string, at: At) => { const b = find(model), m = place(at); if (!b) { add({ shape: nothing, m }); return; } const i = list.length; pieces(b, m, true, tone(at.tint), list); if (at.shadow === false) for (let k = i; k < list.length; k++) list[k]!.bare = true; };
    const shape = (s: Shape, at: At) => add({ shape: s, m: place(at), tint: tone(at.tint), bare: at.shadow === false });
    let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const on = (u: number, d = 0, path = 0) => { const p = t.paths[path]!, q = p.point(p.sOf(u), d); return { x: q.x, y: q.y, z: q.z, yaw: q.yaw / RAD }; };
    const beside = (u: number, side: 'L' | 'R', off: number, path = 0) => { const p = t.paths[path]!, s = p.sOf(u), i = p.wrap(Math.round(s / p.step)), d = p.half[i]! + (side === 'L' ? p.vergeL[i]! : p.vergeR[i]!) + off, q = p.point(s, side === 'L' ? -d : d); return { x: q.x, y: p.y[i]!, z: q.z, yaw: q.yaw / RAD }; };
    const free = (x: number, z: number, r: number, y0 = -1e9, y1 = 1e9) => { for (const p of t.paths) for (let i = 0; i < p.n; i += 2) if (p.y[i]! >= y0 && p.y[i]! <= y1 && Math.hypot(p.x[i]! - x, p.z[i]! - z) < r + p.half[i]! + Math.max(p.vergeL[i]!, p.vergeR[i]!)) return false; return true; };
    const halo = new Air(), beam = new Air();
    const b: Builder = {
      track: t, put, on, beside, free, rnd,
      live: (model, at, fn) => { const q = find(model); if (!q) { put(model, at); return; } const f = figure(q); place(at).decompose(f.node.position, f.node.quaternion, f.node.scale); this.live.add(f.node); const s = new THREE.Box3().setFromObject(f.node).getBoundingSphere(new THREE.Sphere()); this.movers.push({ ...f, fn, r: s.radius }); },
      along: (model, o: Spread) => { const p = t.paths[o.path ?? 0]!, a = p.sOf(o.from), b0 = p.sOf(o.to), e = p.closed && b0 <= a ? b0 + p.length : b0, names = typeof model === 'string' ? [model] : model; let k = 0; for (const side of o.side === 'L' ? ['L'] : o.side === 'R' ? ['R'] : (['L', 'R'] as const)) for (let s = a; s <= e; s += o.step) { const i = p.wrap(Math.round(s / p.step) % p.n), L = side === 'L', d = p.half[i]! + (L ? p.vergeL[i]! : p.vergeR[i]!) + (o.off ?? 0), q = p.point(s, L ? -d : d), sc = Array.isArray(o.scale) ? o.scale[0] + rnd() * (o.scale[1] - o.scale[0]) : o.scale ?? 1; put(names[Math.floor(rnd() * names.length)]!, { x: q.x, y: p.y[i]! + (o.dy ?? 0), z: q.z, yaw: q.yaw / RAD + (o.yaw ?? 0) * (L ? -1 : 1) + (rnd() - 0.5) * (o.jitter ?? 0), scale: sc, tint: o.tints?.[k++ % o.tints.length] }); } },
      sweep: (o: Sweep) => sweep(t, o, add),
      box: (kind, color, at, w, h, d) => shape(boxShape(kind, color, w, h, d, Math.min(0.6, Math.min(w, h, d) * 0.06)), at),
      cylinder: (kind, color, at, r, h, sides, r2) => shape(cylinderShape(kind, color, r, h, sides, r2), at),
      tube: (kind, color, pts, r, closed) => add({ shape: tubeShape(kind, color, pts, r, closed), m: new THREE.Matrix4() }),
      ground: (kind: Kind, color: Color, at: At, w: number, d: number) => { const m = new Maker(), c = rgb(color), k = kindNo(kind); m.face([[-w / 2, 0, d / 2], [w / 2, 0, d / 2], [w / 2, 0, -d / 2], [-w / 2, 0, -d / 2]], c, k); shape(m.shape, at); },
      scatter: (models, o) => { for (let i = 0, k = 0; i < o.n * 6 && k < o.n; i++) { const x = o.x + (rnd() - 0.5) * o.w, z = o.z + (rnd() - 0.5) * o.d; if (!free(x, z, o.clear)) continue; k++; const s = o.scale ? o.scale[0] + rnd() * (o.scale[1] - o.scale[0]) : 1; put(models[Math.floor(rnd() * models.length)]!, { x, y: o.y, z, yaw: rnd() * 360, scale: s, tint: o.tints?.[Math.floor(rnd() * o.tints.length)] }); } },
      lamp: (o) => { this.lamps.push({ p: new THREE.Vector3(o.x, o.y, o.z), c: lin(o.color).multiplyScalar(o.power), range: o.range }); },
      halo: (o) => { const c = lin(o.color).multiplyScalar(o.power ?? 1); halo.quad([[-1, -1], [1, -1], [1, 1], [-1, 1]].map((uv) => ({ p: [o.x, o.y, o.z], c: [c.r, c.g, c.b, o.r], uv: uv as [number, number] }))); },
      beam: (o) => {
        // Sheets along the beam, side by side and crossed: from every side it looks like one soft body of light.
        const c = lin(o.color).multiplyScalar(o.power ?? 1), y = o.yaw * RAD, D = P.set(...o.dir).normalize().multiplyScalar(o.len), rx = Math.cos(y), rz = -Math.sin(y), sheet = (a: [number, number], e: [number, number], k: number) => { const q = (w: [number, number], f: number): [number, number, number] => [o.x + rx * w[0] + D.x * f, o.y + w[1] + D.y * f, o.z + rz * w[0] + D.z * f]; beam.quad([{ p: q(a, 0), c: [c.r, c.g, c.b, k], uv: [0, 0] }, { p: q(e, 0), c: [c.r, c.g, c.b, k], uv: [1, 0] }, { p: q(e, 1), c: [c.r, c.g, c.b, k], uv: [1, 1] }, { p: q(a, 1), c: [c.r, c.g, c.b, k], uv: [0, 1] }]); };
        const W = o.w / 2, H = o.h / 2, n = handheld ? 2 : 7; for (let i = 0; i < n; i++) { const f = ((i + 0.5) / n) * 2 - 1; sheet([-W, f * H], [W, f * H], 1.35 / n); sheet([f * W, -H], [f * W, H], 1.35 / n); }
      },
    };
    // The room first: the supports of the track stand on what is in it. A mistake in there must never keep anybody from racing.
    try { this.world.build(b); } catch (e) { console.error('room of ' + t.def.id, e); } progress(0.65);
    const scene = list.length; buildRoad(t, this.world.road ?? {}, { add, under: tops([...list]) }); const road = new Set(list.slice(scene)); // a track that climbs is sorted also by height: of a spiral only the storey one drives on is drawn in full
    for (const h of t.def.hazards ?? []) { const q = find(h.model) ?? spare(h), f = figure(q), d: Danger = { ...f, r: new THREE.Box3().setFromObject(f.node).getBoundingSphere(new THREE.Sphere()).radius, rest: {}, fall: null }; for (const k in f.parts) d.rest[k] = { p: f.parts[k]!.position.clone(), q: f.parts[k]!.quaternion.clone() }; this.live.add(f.node);
      // Pins stand as one piece and come apart only when somebody drives into them.
      if (h.kind === 'pins') { const one = new THREE.Mesh(join(pieces(q, new THREE.Matrix4()), handheld), solid); f.node.children.forEach((c) => { c.visible = false; }); f.node.add(one); d.fall = { one, t: -1, v: Object.keys(f.parts).map(() => new THREE.Vector3()), w: Object.keys(f.parts).map(() => new THREE.Vector3()) }; } this.hazards.push(d); }
    this.turners(); progress(0.7);
    // Sorting into squares. What throws no shadow goes into meshes of its own.
    const cells = new Map<string, Piece[]>(), sp = new THREE.Vector3(), size = new Map<Shape, { c: THREE.Vector3; r: number }>();
    for (const p of list) {
      let q = size.get(p.shape); if (!q) { const bx = new THREE.Box3().setFromArray(p.shape.full.pos), s = bx.getBoundingSphere(new THREE.Sphere()); size.set(p.shape, (q = { c: s.center, r: s.radius })); }
      sp.copy(q.c).applyMatrix4(p.m); const r = q.r * p.m.getMaxScaleOnAxis(), k = `${p.bare ? 'n' : ''}${r > 90 ? 'big' : `${handheld && r < 2.6 ? 's' : ''}${Math.floor(sp.x / CELL)},${Math.floor(sp.z / CELL)}${road.has(p) ? `,${Math.floor((sp.y + 6) / 24)}` : ''}`}`; (cells.get(k) ?? cells.set(k, []).get(k)!).push(p);
    }
    let done = 0, from = 0; const all: THREE.BufferGeometry[] = []; for (const [key, ps] of cells) {
      const v = [join(ps, false), join(ps, true), ...(handheld ? [join(ps, 'far')] : [])], b = v[0]!.boundingSphere!, c: Cell = { at: b.center.clone(), r: key.endsWith('big') ? 1e6 : b.radius, small: key.replace('n', '')[0] === 's', bare: key[0] === 'n', box: new THREE.Box3().setFromBufferAttribute(v[0]!.getAttribute('position') as THREE.BufferAttribute), v: [], d: 0 };
      for (const g of v) { c.v.push([from, g.index!.count]); from += g.index!.count; all.push(g); } this.triangles += c.v[0]![1] / 3; this.cells.push(c); if (++done % 6 === 0) { progress(0.7 + (done / cells.size) * 0.3); await new Promise((r) => setTimeout(r)); }
    }
    this.batch = new Batch(merge(all), this.cells.length); this.still.add(this.batch);
    for (const [a, mode] of [[halo, 'halo'], [beam, 'beam']] as const) if (a.n) { const m = new THREE.Mesh(a.geo(), glowing(mode)); m.frustumCulled = false; m.renderOrder = mode === 'beam' ? 15 : 16; m.userData.skip = true; this.group.add(m); }
    for (const p of t.paths) for (let i = 0; i < p.n; i += 4) this.box.expandByPoint(sp.set(p.x[i]!, p.y[i]!, p.z[i]!)); this.box.expandByVector(new THREE.Vector3(26, 0, 26)); this.box.min.y = Math.min(this.box.min.y - 4, -5); this.box.max.y += 26;
    const L = this.world.look; this.far = L.fog.far * 1.5; this.sky = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), backdrop([lin(L.sky[0]), lin(L.sky[1]), lin(L.sky[2])], L.leaf ? lin(L.leaf) : null)); this.sky.frustumCulled = false; this.sky.renderOrder = 10; this.sky.userData.sky = true; this.group.add(this.sky); progress(1);
  }
  /** What is far gets its simple version, what is lost in the haze or outside the picture (cam) is left out. all: everything in full, for the one drawing of the shadows. tier: 0 low, 1 medium, 2 high. */
  pick(eye: THREE.Vector3, all = false, tier = 2, cam?: THREE.Camera) {
    const simple = handheld && tier === 0, b = this.batch; if (this.sky) this.sky.visible = !all; if (!b) return; const near = handheld ? (simple ? -1 : 3) : [8, 30, 75][tier]!, L = this.cells; if (cam) SEEN.setFromProjectionMatrix(VP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    for (const c of L) c.d = c.box.distanceToPoint(eye);
    // The near ones first: what they hide costs no light. The order hardly changes from picture to picture.
    for (let i = 1; i < L.length; i++) { const c = L[i]!; let k = i; while (k > 0 && L[k - 1]!.d > c.d) { L[k] = L[k - 1]!; k--; } L[k] = c; }
    b._multiDrawCount = 0; for (const c of L) { if (all ? c.bare : c.d > (c.small ? 62 : this.far) || (cam && !SEEN.intersectsBox(c.box))) continue; const q = all || c.d < near ? c.v[0]! : c.v[2] && c.d > 44 ? c.v[2] : c.v[1]!; if (q[1]) b.put(q[0], q[1]); }
  }
  frame(t: number, tick: number, eye: THREE.Vector3) {
    for (const m of this.movers) { const d = m.node.position.distanceTo(eye) - m.r; m.node.visible = d < (handheld ? 130 : 320); if (m.node.visible) m.fn(m.node, t, m.parts); }
    const dt = Math.max(0, Math.min(0.1, t - this.was)); this.was = t; this.hazards.forEach((h, i) => {
      const d = this.track.def.hazards![i]!, q = hazardAt(d, tick, this.moment), n = h.node; n.position.set(q.x, q.y, q.z); if (d.kind === 'swing') n.quaternion.setFromAxisAngle(P.set(Math.cos(d.yaw * RAD), 0, -Math.sin(d.yaw * RAD)), -q.a).multiply(Q.setFromAxisAngle(S.set(0, 1, 0), d.yaw * RAD)); else if (d.kind === 'roll') n.rotation.set(q.b, q.a, 0, 'YXZ'); else n.rotation.set(0, q.a, 0);
      n.visible = q.y > -900 && n.position.distanceTo(eye) - h.r < (handheld ? 160 : 400); if (h.fall) { if (h.fall.t >= 0) this.tumble(h, d.period, dt); return; } if (!n.visible) return;
      if (this.world.hazard) this.world.hazard(d.model, n, tick, h.parts, q); else for (const k in h.parts) { const e = h.parts[k]!, r = h.rest[k]!; if (d.kind === 'gate') e.position.y = r.p.y + q.b * d.h; else if (d.kind === 'bite' && /top|jaw|up/i.test(k)) e.quaternion.copy(r.q).multiply(Q.setFromAxisAngle(P.set(1, 0, 0), -q.b * 0.6)); else if (d.kind === 'head' && /jaw/i.test(k)) e.quaternion.copy(r.q).multiply(Q.setFromAxisAngle(P.set(1, 0, 0), Math.max(0, 1 - Math.abs(q.b - 0.5) * 2) * 0.6)); }
    });
    if (this.wheels) { const w = this.wheels; w.at.forEach((m, i) => w.mesh.setMatrixAt(i, M1.makeRotationX(t * 26).premultiply(m))); w.mesh.instanceMatrix.needsUpdate = true; }
  }
  private was = 0;
  /** Somebody drove into the pins of hazard n with this speed. */
  knock(n: number, vx: number, vz: number) {
    const h = this.hazards[n], f = h?.fall; if (!h || !f) return; const c = Math.cos(h.node.rotation.y), s = Math.sin(h.node.rotation.y), lx = vx * c - vz * s, lz = vx * s + vz * c, first = f.t < 0; f.t = 0; if (first) { f.one.visible = false; Object.values(h.parts).forEach((e) => { e.visible = true; }); }
    f.v.forEach((v, i) => { const k = first ? 0.5 + Math.random() * 0.6 : Math.random() * 0.3; v.x += lx * k + (Math.random() - 0.5) * 7; v.z += lz * k + (Math.random() - 0.5) * 7; v.y += first ? 3 + Math.random() * 7 : 2; f.w[i]!.set(Math.random() - 0.5, (Math.random() - 0.5) * 0.4, Math.random() - 0.5).multiplyScalar(first ? 13 : 5); });
  }
  private tumble(h: Danger, back: number, dt: number) {
    const f = h.fall!; f.t += dt; let i = 0; for (const k in h.parts) {
      const e = h.parts[k]!, v = f.v[i]!, w = f.w[i]!, l = w.length(); i++; v.y -= 34 * dt; e.position.addScaledVector(v, dt); if (l > 0.01) e.quaternion.premultiply(Q.setFromAxisAngle(P.copy(w).multiplyScalar(1 / l), l * dt));
      // Lying down a pin is as thick as its belly.
      const lie = Math.abs(S.set(0, 1, 0).applyQuaternion(e.quaternion).y), low = h.rest[k]!.p.y + 0.45 * (1 - lie); if (e.position.y < low) { e.position.y = low; if (v.y < 0) v.y *= -0.32; const g = Math.max(0, 1 - 2.6 * dt); v.x *= g; v.z *= g; w.multiplyScalar(Math.max(0, 1 - (lie > 0.5 ? 1 : 3.4) * dt)); }
    }
    if (f.t > Math.max(9, back)) { f.t = -1; f.one.visible = true; i = 0; for (const k in h.parts) { const e = h.parts[k]!, r = h.rest[k]!; e.visible = false; e.position.copy(r.p); e.quaternion.copy(r.q); f.v[i]!.set(0, 0, 0); f.w[i++]!.set(0, 0, 0); } }
  }
  /** The turning wheels beside the track: a tyre with a glowing ring. */
  /** The pairs of turning wheels beside a pad. */ private turners() {
    const list = this.track.pads.filter((q) => q.wheels); if (!list.length) return; const X = new THREE.Matrix4().makeRotationZ(-Math.PI / 2), lathe = (kind: Kind, color: string, pts: [number, number][], n = 30): Piece => ({ shape: { full: fromThree(new THREE.LatheGeometry(pts.map(([r, x]) => new THREE.Vector2(r, x)), n), kind, color), low: fromThree(new THREE.LatheGeometry(pts.map(([r, x]) => new THREE.Vector2(r, x)), 14), kind, color) }, m: X }), p: Piece[] = [];
    p.push(lathe('rubber', '#1c1c1f', [[1.25, -0.5], [1.7, -0.62], [1.95, -0.5], [2.02, -0.3], [2.02, 0.3], [1.95, 0.5], [1.7, 0.62], [1.25, 0.5]]), lathe('glow', '#c81f8c', [[1.2, -0.54], [1.26, -0.58], [1.3, -0.54]]), lathe('glow', '#c81f8c', [[1.3, 0.54], [1.26, 0.58], [1.2, 0.54]]), lathe('chrome', '#8f959e', [[1.22, -0.5], [1.1, -0.3], [1.1, 0.3], [1.22, 0.5]]), lathe('chrome', '#b9bec6', [[0.001, -0.5], [0.32, -0.46], [0.36, 0], [0.32, 0.46], [0.001, 0.5]], 14));
    for (let i = 0; i < 18; i++) p.push({ shape: boxShape('rubber', '#17171a', 1.1, 0.14, 0.34, 0.03), m: new THREE.Matrix4().makeRotationX((i / 18) * Math.PI * 2).multiply(new THREE.Matrix4().makeTranslation(0, 1.96, 0)) }); for (let i = 0; i < 5; i++) p.push({ shape: boxShape('metal', '#4a4d55', 0.62, 1.0, 0.3, 0.06), m: new THREE.Matrix4().makeRotationX((i / 5) * Math.PI * 2).multiply(new THREE.Matrix4().makeTranslation(0, 0.22, 0)) });
    const at = list.flatMap((q) => [-1, 1].map((sd) => { const t = new Station(this.track.paths[q.path]!, (q.s0 + q.s1) / 2), d = (q.d0 + q.d1) / 2 + sd * ((q.d1 - q.d0) / 2 + 0.7), [x, y, z] = t.at(d, 2.1); return new THREE.Matrix4().makeBasis(P.set(-t.rx, -t.ry, -t.rz), S.set(t.ux, t.uy, t.uz), new THREE.Vector3().crossVectors(P, S)).setPosition(x, y, z); }));
    const mesh = new THREE.InstancedMesh(join(p, handheld), craft(), at.length); mesh.frustumCulled = false; mesh.userData.flat = FLAT.plain; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.live.add(mesh); this.wheels = { mesh, at };
  }
  private order: { l: Lamp; d: number }[] = [];
  /** The nearest lamps light the picture; they fade before they change places. */
  light(at: THREE.Vector3) {
    if (this.order.length !== this.lamps.length) this.order = this.lamps.map((l) => ({ l, d: 0 })); for (const o of this.order) o.d = Math.max(0.1, o.l.p.distanceTo(at) - o.l.range * 0.5); this.order.sort((a, b) => a.d - b.d); const next = this.order[LAMPS]?.d ?? 1e9;
    for (let i = 0; i < LAMPS; i++) { const o = this.order[i], p = U.uLampP.value[i]!, c = U.uLampC.value[i]!; if (!o) { p.set(0, -9999, 0, 1); c.setRGB(0, 0, 0); continue; } p.set(o.l.p.x, o.l.p.y, o.l.p.z, o.l.range); c.copy(o.l.c).multiplyScalar(Math.min(1, Math.max(0, (next - o.d) / (next * 0.3)))); }
  }
  dispose() { this.group.traverse((o) => { (o as THREE.Mesh).geometry?.dispose(); }); this.group.removeFromParent(); }
}
/** Corners of light: place, colour and size, place in the square. */
class Air {
  n = 0; private p: number[] = []; private c: number[] = []; private u: number[] = [];
  quad(q: { p: [number, number, number]; c: [number, number, number, number]; uv: [number, number] }[]) { for (const v of q) { this.p.push(...v.p); this.c.push(...v.c); this.u.push(...v.uv); } this.n++; }
  geo() { const g = new THREE.BufferGeometry(), i: number[] = []; for (let k = 0; k < this.n; k++) i.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('aHalo', new THREE.Float32BufferAttribute(this.c, 4)); g.setAttribute('aUv', new THREE.Float32BufferAttribute(this.u, 2)); g.setIndex(i); return g; }
}
/** How high the room reaches at a place, below a given height: a ray straight down onto everything that stands there. */
function tops(list: Piece[]) {
  const box = new Map<Shape, THREE.Box3>(), all = list.map((p) => { let b = box.get(p.shape); if (!b) box.set(p.shape, (b = new THREE.Box3().setFromArray(p.shape.low.pos))); return { p, b: b.clone().applyMatrix4(p.m) }; }), v = new Float64Array(9);
  return (x: number, z: number, y: number) => {
    let top = -3; for (const { p, b } of all) {
      if (x < b.min.x || x > b.max.x || z < b.min.z || z > b.max.z || b.max.y <= top || b.min.y > y) continue; const g = p.shape.low, e = p.m.elements;
      for (let i = 0; i < g.idx.length; i += 3) {
        for (let k = 0; k < 3; k++) { const q = g.idx[i + k]! * 3, a = g.pos[q]!, c = g.pos[q + 1]!, d = g.pos[q + 2]!; v[k * 3] = e[0]! * a + e[4]! * c + e[8]! * d + e[12]!; v[k * 3 + 1] = e[1]! * a + e[5]! * c + e[9]! * d + e[13]!; v[k * 3 + 2] = e[2]! * a + e[6]! * c + e[10]! * d + e[14]!; }
        const d = (v[5]! - v[8]!) * (v[0]! - v[6]!) + (v[6]! - v[3]!) * (v[2]! - v[8]!); if (Math.abs(d) < 1e-9) continue; const a = ((v[5]! - v[8]!) * (x - v[6]!) + (v[6]! - v[3]!) * (z - v[8]!)) / d, c = ((v[8]! - v[2]!) * (x - v[6]!) + (v[0]! - v[6]!) * (z - v[8]!)) / d; if (a < 0 || c < 0 || a + c > 1) continue;
        const h = a * v[1]! + c * v[4]! + (1 - a - c) * v[7]!; if (h > top && h <= y) top = h;
      }
    } return top;
  };
}
export { FLAT };
