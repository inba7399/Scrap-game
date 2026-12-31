/** Smoke, sparks, scraps, comic words, name tags, lamps and helper lines. */
import * as THREE from 'three';
import { FX, PARTS, type PartId } from '../../../shared/catalog.ts';
import { ink } from './gl.ts';
import { buffer, shape } from './models.ts';

type Style = 'puff' | 'shard' | 'star';
interface Bit { on: boolean; p: THREE.Vector3; v: THREE.Vector3; s: number; life: number; age: number; g: number; spin: number; r: number; c: THREE.Color; glow: number; grow: number }
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler(), C = (c: string) => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace);

function starShape() { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.42 : 1, a = (i / 10) * Math.PI * 2; if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(r, 0); } s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: false }).translate(0, 0, -0.1); }

export class Bits {
  readonly root = new THREE.Group(); private pools: Record<Style, { m: THREE.InstancedMesh; tint: THREE.InstancedBufferAttribute; b: Bit[]; at: number }>;
  constructor() {
    const mat = ink({ tints: true }), mk = (g: THREE.BufferGeometry, kind: 'cloth' | 'metal' | 'glow', n: number) => {
      const q = buffer(shape(g, '#ffffff', kind)), tint = new THREE.InstancedBufferAttribute(new Float32Array(n * 4).fill(1), 4); q.setAttribute('aTint', tint);
      const m = new THREE.InstancedMesh(q, mat, n); m.frustumCulled = false; m.count = 0; this.root.add(m); return { m, tint, at: 0, b: Array.from({ length: n }, (): Bit => ({ on: false, p: new THREE.Vector3(), v: new THREE.Vector3(), s: 1, life: 1, age: 0, g: 0, spin: 0, r: 0, c: new THREE.Color(), glow: 1, grow: 0 })) };
    };
    this.pools = { puff: mk(new THREE.IcosahedronGeometry(1, 1), 'cloth', 140), shard: mk(new THREE.BoxGeometry(1, 0.5, 0.3), 'metal', 120), star: mk(starShape(), 'glow', 90) };
  }
  add(style: Style, x: number, y: number, z: number, vx: number, vy: number, vz: number, s: number, life: number, color: string, o: { g?: number; spin?: number; glow?: number; grow?: number } = {}) {
    const q = this.pools[style], b = q.b[(q.at = (q.at + 1) % q.b.length)]!; b.on = true; b.p.set(x, y, z); b.v.set(vx, vy, vz); b.s = s; b.life = life; b.age = 0; b.g = o.g ?? 0; b.spin = o.spin ?? 0; b.r = Math.random() * 6; b.c.copy(C(color)); b.glow = o.glow ?? 1; b.grow = o.grow ?? 0;
  }
  burst(style: Style, n: number, x: number, y: number, speed: number, s: number, life: number, colors: string[], o: Parameters<Bits['add']>[10] = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = speed * (0.4 + Math.random() * 0.8); this.add(style, x, y, (Math.random() - 0.3) * 0.8, Math.cos(a) * v, Math.sin(a) * v, (Math.random() - 0.3) * v * 0.5, s * (0.6 + Math.random() * 0.8), life * (0.7 + Math.random() * 0.6), colors[i % colors.length]!, o); } }
  dust(x: number, y: number, n: number, dir = 0) { for (let i = 0; i < n; i++) this.add('puff', x + (Math.random() - 0.5) * 0.5, y + 0.08, 0.2 + Math.random() * 0.3, (n > 1 ? (i / (n - 1) - 0.5) * 5 : 0) - dir * 1.6, 0.6 + Math.random(), 0.3, 0.08 + Math.random() * 0.07, 0.3, '#c9bfae', { grow: 0.45 }); }
  update(dt: number) {
    for (const q of Object.values(this.pools)) {
      let n = 0;
      for (const b of q.b) {
        if (!b.on) continue; b.age += dt; if (b.age >= b.life) { b.on = false; continue; }
        b.v.y -= b.g * dt; b.v.multiplyScalar(Math.exp(-dt * (b.g ? 0.4 : 3.2))); b.p.addScaledVector(b.v, dt); b.r += b.spin * dt; const k = b.age / b.life, s = b.s * (1 + b.grow * k * 2) * (k > 0.6 ? 1 - (k - 0.6) / 0.4 : Math.min(1, 0.5 + k * 5));
        M.compose(b.p, Q.setFromEuler(E.set(b.spin ? b.r * 0.7 : 0, 0, b.r)), S.set(s, s, s)); q.m.setMatrixAt(n, M); q.tint.setXYZW(n, b.c.r, b.c.g, b.c.b, b.glow); n++;
      }
      q.m.count = n; if (n) { q.m.instanceMatrix.needsUpdate = true; q.tint.needsUpdate = true; }
    }
  }
}

/* ---------- things drawn over the finished picture ---------- */
export interface OverUniforms { tDepth: THREE.IUniform; uRes: THREE.IUniform; uTime: THREE.IUniform }
const OV = /* glsl */ `varying vec2 vUv; varying vec3 vW; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
/** `hide`: how much the picture in front covers it. */
export function overlay(u: OverUniforms, body: string, o: { add?: boolean; hide?: number; extra?: Record<string, THREE.IUniform>; head?: string } = {}) {
  return new THREE.ShaderMaterial({
    vertexShader: OV, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { ...u, uColor: { value: new THREE.Color(1, 1, 1) }, uAlpha: { value: 1 }, ...o.extra },
    fragmentShader: `uniform sampler2D tDepth; uniform vec2 uRes; uniform float uTime, uAlpha; uniform vec3 uColor; varying vec2 vUv; varying vec3 vW; ${o.head ?? ''}\nvoid main() { float seen = 1.0 - ${(o.hide ?? 0).toFixed(2)} * step(texture2D(tDepth, gl_FragCoord.xy / uRes).r + 0.00002, gl_FragCoord.z); vec4 c = vec4(uColor, uAlpha); ${body} gl_FragColor = vec4(c.rgb, c.a * seen); }`,
  });
}
const FONT = '"Bahnschrift", "DIN Condensed", "Roboto Condensed", "Arial Narrow", Impact, sans-serif';
function label(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) { const a = document.createElement('canvas'); a.width = w; a.height = h; draw(a.getContext('2d')!); const t = new THREE.CanvasTexture(a); t.colorSpace = THREE.NoColorSpace; return t; }

export class Words {
  readonly root = new THREE.Group(); private tex = new Map<string, THREE.Texture>(); private list: { m: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; age: number; s: number }[] = []; private geo = new THREE.PlaneGeometry(2, 1);
  constructor(private u: OverUniforms) {}
  say(text: string, x: number, y: number, color: string, s = 1.3) {
    const key = text + color; let t = this.tex.get(key);
    if (!t) this.tex.set(key, (t = label(512, 256, (c) => { c.translate(256, 128); c.rotate(-0.08); c.font = `italic 900 ${Math.min(150, 900 / text.length)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 34; c.strokeStyle = '#10121d'; c.strokeText(text, 0, 0); c.lineWidth = 14; c.strokeStyle = '#fff3d6'; c.strokeText(text, 0, 0); c.fillStyle = color; c.fillText(text, 0, 0); })));
    const m = new THREE.Mesh(this.geo, overlay(this.u, 'c = texture2D(tMap, vUv); c.a *= uAlpha;', { head: 'uniform sampler2D tMap;', extra: { tMap: { value: t } } })); m.position.set(x, y, 1.4); m.rotation.z = (Math.random() - 0.5) * 0.3; this.root.add(m); this.list.push({ m, age: 0, s });
    if (this.list.length > 8) this.drop(this.list.shift()!);
  }
  private drop(q: { m: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> }) { q.m.removeFromParent(); q.m.material.dispose(); }
  update(dt: number) { this.list = this.list.filter((q) => { q.age += dt; const a = q.age; if (a > 0.85) { this.drop(q); return false; } const k = a < 0.09 ? a / 0.09 : 1 + Math.exp(-(a - 0.09) * 14) * 0.35; q.m.scale.setScalar(q.s * k); q.m.position.y += dt * 0.7; q.m.material.uniforms.uAlpha!.value = a > 0.62 ? 1 - (a - 0.62) / 0.23 : 1; return true; }); }
}

export class Tags {
  readonly root = new THREE.Group(); private list = new Map<number, { m: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; key: string }>(); private geo = new THREE.PlaneGeometry(4, 0.75);
  constructor(private u: OverUniforms) {}
  put(id: number, name: string, color: string, mine: boolean, x: number, y: number, z: number, scale: number, alpha = 1) {
    const key = `${name}|${color}|${mine}`; let q = this.list.get(id);
    if (!q || q.key !== key) {
      if (q) this.remove(id);
      const t = label(512, 96, (c) => { c.font = `700 46px ${FONT}`; const w = Math.min(470, c.measureText(name).width + 44); c.fillStyle = 'rgba(14,16,27,.86)'; c.beginPath(); c.roundRect(256 - w / 2, 8, w, 62, 10); c.fill(); if (mine) { c.beginPath(); c.moveTo(238, 69); c.lineTo(274, 69); c.lineTo(256, 92); c.closePath(); c.fillStyle = color; c.fill(); } c.fillStyle = color; c.fillRect(256 - w / 2, 64, w, 6); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = mine ? '#fff' : '#d7dbe8'; c.fillText(name, 256, 38, 440); });
      q = { key, m: new THREE.Mesh(this.geo, overlay(this.u, 'c = texture2D(tMap, vUv); c.a *= uAlpha;', { head: 'uniform sampler2D tMap;', extra: { tMap: { value: t } } })) }; this.root.add(q.m); this.list.set(id, q);
    }
    q.m.visible = alpha > 0.01; q.m.position.set(x, y, z); q.m.scale.setScalar(scale); q.m.material.uniforms.uAlpha!.value = alpha;
  }
  private remove(id: number) { const q = this.list.get(id); if (!q) return; q.m.removeFromParent(); (q.m.material.uniforms.tMap!.value as THREE.Texture).dispose(); q.m.material.dispose(); this.list.delete(id); }
  keep(ids: Set<number>) { for (const id of [...this.list.keys()]) if (!ids.has(id)) this.remove(id); }
  hide() { for (const q of this.list.values()) q.m.visible = false; }
}

/** The face over a racer after an emote button. The same drawings as on the buttons. */
export class Bubbles {
  readonly root = new THREE.Group(); private geo = new THREE.PlaneGeometry(1, 1); private list = new Map<number, { m: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; age: number }>(); private tex: THREE.Texture[];
  constructor(private u: OverUniforms, faces: { svg: string }[]) {
    this.tex = faces.map((f) => {
      let pen!: CanvasRenderingContext2D; const t = label(160, 160, (c) => { pen = c; }), img = new Image();
      img.onload = () => { pen.fillStyle = '#0d0f17'; pen.beginPath(); pen.roundRect(4, 4, 152, 132, 26); pen.moveTo(62, 134); pen.lineTo(98, 134); pen.lineTo(80, 158); pen.fill(); pen.fillStyle = '#f4ecd8'; pen.beginPath(); pen.roundRect(10, 10, 140, 120, 21); pen.fill(); pen.drawImage(img, 28, 18, 104, 104); t.needsUpdate = true; };
      img.src = 'data:image/svg+xml,' + encodeURIComponent(f.svg); return t;
    });
  }
  say(id: number, n: number) {
    this.drop(id); const t = this.tex[n % this.tex.length]!;
    const m = new THREE.Mesh(this.geo, overlay(this.u, 'c = texture2D(tMap, vUv); c.a *= uAlpha;', { head: 'uniform sampler2D tMap;', extra: { tMap: { value: t } } })); m.visible = false; m.renderOrder = 5; this.root.add(m); this.list.set(id, { m, age: 0 });
  }
  private drop(id: number) { const q = this.list.get(id); if (!q) return; q.m.removeFromParent(); q.m.material.dispose(); this.list.delete(id); }
  update(dt: number, at: Map<number, { x: number; y: number }>, size: number) {
    for (const [id, q] of [...this.list]) {
      q.age += dt; const p = at.get(id), a = q.age; if (a > 1.9 || !p) { this.drop(id); continue; }
      const pop = a < 0.12 ? a / 0.12 : a < 0.24 ? 1.18 - (a - 0.12) * 1.5 : 1, s = size * Math.min(1.18, pop); q.m.visible = true; q.m.scale.setScalar(s); q.m.rotation.z = Math.sin(a * 9) * 0.06; q.m.position.set(p.x, p.y + 1.62 + s * 0.5, 1); q.m.material.uniforms.uAlpha!.value = Math.min(1, (1.9 - a) * 5);
    }
  }
}

/** Soft light around lamps. */
export class Halos {
  readonly root = new THREE.Group(); private geo = new THREE.PlaneGeometry(2, 2);
  constructor(private u: OverUniforms) {}
  set(list: { x: number; y: number; z: number; r: number; c: string; k?: number }[]) {
    this.root.children.slice().forEach((m) => { ((m as THREE.Mesh).material as THREE.Material).dispose(); m.removeFromParent(); });
    for (const l of list) { const m = new THREE.Mesh(this.geo, overlay(this.u, 'float d = length(vUv - 0.5) * 2.0; float a = max(0.0, 1.0 - d); c.a = (a * a * 0.8 + smoothstep(0.5, 0.45, d) * 0.08) * uAlpha;', { add: true, hide: 0.35 })); m.position.set(l.x, l.y, l.z - 1.2); m.scale.setScalar(l.r * 0.42); (m.material.uniforms.uColor!.value as THREE.Color).setStyle(l.c, THREE.LinearSRGBColorSpace); m.material.uniforms.uAlpha!.value = 0.34 * (l.k ?? 1); this.root.add(m); }
  }
}

/** Dashed line made of small bars, so it is as thick on a phone as on a big screen. */
function dashes(pts: [number, number][], closed = false, w = 0.07, on = 0.26, off = 0.18): THREE.BufferGeometry {
  const v: number[] = [], uv: number[] = [], ix: number[] = []; let d = 0; const p = closed ? [...pts, pts[0]!] : pts;
  for (let i = 0; i + 1 < p.length; i++) {
    const [ax, ay] = p[i]!, [bx, by] = p[i + 1]!, L = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / L, uy = (by - ay) / L; let s = 0;
    while (s < L) { const ph = d % (on + off), e = Math.min(L, s + (ph < on ? on - ph : on + off - ph)); if (ph < on) { const n = v.length / 3, nx = -uy * w * 0.5, ny = ux * w * 0.5; for (const q of [s, e]) for (const k of [1, -1]) { v.push(ax + ux * q + nx * k, ay + uy * q + ny * k, 0); uv.push(q / L, k); } ix.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); } d += e - s + 1e-6; s = e + 1e-6; }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g;
}
const ring = (r: number, x = 0, y = 0): [number, number][] => Array.from({ length: 40 }, (_, i) => [x + Math.cos((i / 40) * 6.2832) * r, y + Math.sin((i / 40) * 6.2832) * r]);
const rect = (x0: number, y0: number, x1: number, y1: number): [number, number][] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
/** Shows how far a part reaches while you place it, in the part's own space. */
export function reachLines(t: PartId): THREE.BufferGeometry | null {
  switch (t) {
    case 'pendulum': { const L = FX.ballLen + FX.ballR, a = FX.ballSwing; return dashes([[0, 0], ...Array.from({ length: 21 }, (_, i): [number, number] => { const q = -a + (i / 20) * 2 * a; return [Math.sin(q) * L, -Math.cos(q) * L]; })], true); }
    case 'glove': return dashes(rect(0.5, -0.5, 0.5 + FX.gloveReach, 0.5), true); case 'flame': return dashes(rect(0.5, -0.35, 0.5 + FX.flameLen, 0.35), true);
    case 'fan': return dashes(rect(0.5, -1, 0.5 + FX.fanLen, 1), true); case 'crossbow': return dashes([[0.5, 0], [16, 0]]); case 'hole': return dashes(ring(FX.holeR), true); case 'tnt': return dashes(ring(FX.tntR), true);
    case 'saw': return dashes(ring(FX.sawR, FX.sawX, FX.sawY), true); case 'spring': return dashes([[0, 0.5], [0, 5.5]]); case 'crane': return dashes(rect(-FX.craneTravel - 0.8, -FX.craneDrop - 0.3 - FX.craneReach, FX.craneTravel + 0.8, -FX.craneDrop), true);
    case 'press': return dashes(rect(-FX.pressWide / 2, -FX.pressLen, FX.pressWide / 2, -0.5), true); case 'tesla': return dashes(ring(FX.teslaR), true); case 'flail': return dashes(ring(FX.flailLen + FX.flailR), true);
    case 'hatch': return dashes([[-1.3, 0.5], [-1.1, -0.8]]);
    default: return null;
  }
}
export const boxLines = (x0: number, y0: number, x1: number, y1: number) => dashes(rect(x0, y0, x1, y1), true, 0.13, 0.4, 0.14);
export const footprintLines = (t: PartId) => dashes(rect(-PARTS[t].w / 2, -PARTS[t].h / 2, PARTS[t].w / 2, PARTS[t].h / 2), true, 0.09, 0.4, 0.0);

/** Faint squares while building; start and goal are marked as "keep clear". */
export function gridPlane(u: OverUniforms, w: number, h: number, start: { x: number; y: number; w: number; h: number }, goal: { x: number; y: number; w: number; h: number }) {
  const v = (z: { x: number; y: number; w: number; h: number }) => new THREE.Vector4(z.x, z.y, z.x + z.w, z.y + z.h);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), overlay(u, `
    vec2 p = vW.xy, f = abs(fract(p - 0.5) - 0.5), q = fwidth(p); float g = max(smoothstep(q.x * 1.4, 0.0, f.x), smoothstep(q.y * 1.4, 0.0, f.y)); vec2 f5 = abs(fract(p / 5.0 - 0.5) - 0.5) * 5.0; float g5 = max(smoothstep(q.x * 2.0, 0.0, f5.x), smoothstep(q.y * 2.0, 0.0, f5.y));
    float a = g * 0.13 + g5 * 0.16; vec3 k = vec3(0.65, 0.95, 1.0);
    for (int i = 0; i < 2; i++) { vec4 z = i == 0 ? uA : uB; vec2 in2 = step(z.xy, p) * step(p, z.zw); if (in2.x * in2.y > 0.5) { a = max(a, step(0.5, fract((p.x + p.y) * 0.9)) * 0.22); k = vec3(1.0, 0.72, 0.25); } }
    vec2 e = min(p, uSize - p); a = max(a, smoothstep(0.12, 0.06, min(e.x, e.y)) * 0.55); c = vec4(k, a * uAlpha);`, { hide: 0.6, head: 'uniform vec4 uA, uB; uniform vec2 uSize;', extra: { uA: { value: v(start) }, uB: { value: v(goal) }, uSize: { value: new THREE.Vector2(w, h) } } }));
  m.position.set(w / 2, h / 2, 0.55); return m;
}
