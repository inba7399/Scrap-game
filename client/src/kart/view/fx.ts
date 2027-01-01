/** Smoke, sparks, flames, lightning, glass bubbles, force fields, skid marks, glow on the track. Everything is flat squares that turn to the camera, all from one small texture drawn in code: four drawings for all effects together, and no garbage. */
import * as THREE from 'three';
import { handheld } from '../../device.ts';
import { BUBBLES } from '../../../../shared/kart/types.ts';
import { rgb } from './geo.ts';
import { FILM, lin, U } from './gl.ts';
import { OCT, ROOMS } from './look.ts';

type RGB = readonly [number, number, number];
const V = new THREE.Vector3(), W = new THREE.Vector3(), M = new THREE.Matrix4(), R = () => Math.random() - 0.5, PI2 = Math.PI * 2;
/** Light of effects: linear, above 1 it glows. */
const glow = (c: string, k: number): RGB => { const q = lin(c); return [q.r * k, q.g * k, q.b * k]; };
export const BLUE = glow('#4aa4ff', 3), DEEP = glow('#2f86ff', 4), VIOLET = glow('#9a6cff', 2.6), FIRE = glow('#ff8a2a', 3), GOLD = glow('#ffc44a', 3.2), WHITE: RGB = [3, 3.1, 3.4], RED = glow('#ff3a24', 2.6), GREEN = glow('#8cf02a', 1.6), ZAP = glow('#8fd0ff', 4);
/** Colour of sparks at each step of the drift charge: 0 none, blue, orange, violet. */
export const TIER: RGB[] = [GOLD, glow('#4ab4ff', 4), glow('#ff8a1e', 4), glow('#c45cff', 4)];
const SMOKE: RGB = [0.62, 0.62, 0.64], BUBBLE = BUBBLES.map((b) => glow(b.color, 1));
/** Places in the texture: 8 x 4 squares. */
const C = { glow: 0, puffA: 1, puffB: 2, spark: 3, flame: 4, ring: 5, boltA: 6, boltB: 7, star: 8, fireA: 9, fireB: 10, chip: 11, shard: 12, drop: 13, line: 14, icon: 16 } as const;

/** The texture: white shapes on black. */
function atlas(): THREE.Texture {
  const N = handheld ? 64 : 128, c = document.createElement('canvas'); c.width = N * 8; c.height = N * 4; const x = c.getContext('2d')!; x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); let s = 11; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const at = (i: number, f: () => void) => { x.save(); x.beginPath(); x.rect((i % 8) * N, (i >> 3) * N, N, N); x.clip(); x.translate((i % 8) * N + N / 2, (i >> 3) * N + N / 2); x.scale(N / 2, N / 2); f(); x.restore(); };
  const ball = (px: number, py: number, r: number, a: number, hard = 0) => { const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(hard, `rgba(255,255,255,${a})`); for (let k = 1; k <= 5; k++) { const f = k / 5; g.addColorStop(hard + (1 - hard) * f, `rgba(255,255,255,${a * (1 - f) ** 2})`); } x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); };
  at(C.glow, () => ball(0, 0, 0.98, 1)); for (const k of [C.puffA, C.puffB]) at(k, () => { for (let i = 0; i < 26; i++) { const a = rnd() * PI2, d = rnd() ** 0.7 * 0.5; ball(Math.cos(a) * d, Math.sin(a) * d, 0.22 + rnd() * 0.24, 0.20 + rnd() * 0.1); } });
  at(C.spark, () => { x.scale(0.16, 1); ball(0, 0, 0.98, 1, 0.1); ball(0, 0, 0.7, 1, 0.2); }); at(C.line, () => { x.scale(0.3, 1); ball(0, 0, 0.98, 0.9, 0); });
  // A tongue of flame: wide at the bottom, its tip at the top.
  at(C.flame, () => { for (let i = 0; i < 40; i++) { const f = i / 39, w = 0.46 * Math.sin(Math.min(1, f * 1.9 + 0.16) * Math.PI * 0.5) * (1 - f) ** 0.8 + 0.02; ball((rnd() - 0.5) * 0.10 * f, 0.66 - f * 1.5, w, 0.16 + 0.10 * (1 - f)); } for (let i = 0; i < 14; i++) { const f = i / 13; ball(0, 0.62 - f * 0.8, 0.17 * (1 - f) + 0.02, 0.5); } });
  for (const k of [C.fireA, C.fireB]) at(k, () => { for (let i = 0; i < 34; i++) { const a = rnd() * PI2, d = rnd() * 0.5; ball(Math.cos(a) * d, Math.sin(a) * d, 0.12 + rnd() * 0.26, 0.28); } ball(0, 0, 0.42, 0.7); });
  at(C.ring, () => { for (let i = 0; i < 24; i++) { x.strokeStyle = `rgba(255,255,255,${0.02 + 0.13 * (i / 24) ** 2})`; x.lineWidth = 0.34 * (1 - i / 24) + 0.03; x.beginPath(); x.arc(0, 0, 0.74, 0, 7); x.stroke(); } });
  // Lightning, standing upright.
  for (const k of [C.boltA, C.boltB]) at(k, () => { const p: [number, number][] = [[0, -1.05]]; for (let i = 1; i < 9; i++) p.push([(rnd() - 0.5) * 0.62, -1 + i * 0.222]); p.push([0, 1.05]); const go = (q: [number, number][], w: number, a: number) => { x.strokeStyle = `rgba(255,255,255,${a})`; x.lineWidth = w; x.lineJoin = 'round'; x.beginPath(); q.forEach(([u, v], i) => (i ? x.lineTo(u, v) : x.moveTo(u, v))); x.stroke(); }; for (const [w, a] of [[0.34, 0.06], [0.2, 0.12], [0.11, 0.3], [0.05, 1]] as const) go(p, w, a); for (const i of [3, 6]) { const [u, v] = p[i]!, b: [number, number][] = [[u, v], [u + (rnd() - 0.5) * 0.9, v + 0.18], [u + (rnd() - 0.5) * 1.3, v + 0.42]]; go(b, 0.09, 0.2); go(b, 0.03, 0.8); } });
  at(C.star, () => { ball(0, 0, 0.5, 0.9); for (const [a, l] of [[0, 0.98], [1, 0.98], [0.5, 0.6], [1.5, 0.6]] as const) { x.save(); x.rotate(a * Math.PI * 0.5); x.scale(1, 0.07); ball(0, 0, l, 1, 0.05); x.restore(); } });
  x.fillStyle = '#fff'; at(C.chip, () => { x.fillRect(-0.7, -0.45, 1.4, 0.9); }); at(C.shard, () => { x.beginPath(); x.moveTo(-0.7, -0.5); x.lineTo(0.75, -0.2); x.lineTo(0.1, 0.75); x.fill(); }); at(C.drop, () => { ball(0, 0, 0.72, 1, 0.55); });
  const path = (q: string, k = 1, ox = 0, oy = 0) => { x.save(); x.scale(k / 12, k / 12); x.translate(-12 + ox, -12 + oy); x.fill(new Path2D(q)); x.restore(); }, ICON: (() => void)[] = [
    () => { path('M6 20 L12 13 L18 20 L18 15 L12 8 L6 15 Z'); path('M6 13 L12 6 L18 13 L18 8 L12 1 L6 8 Z'); },
    () => path('M14 1 L4 13.5 L10.5 13.5 L8.5 23 L20 9 L13 9 Z', 0.92),
    () => { x.save(); x.rotate(0.7); path('M12 0 C16 4 17 9 16 16 L8 16 C7 9 8 4 12 0 Z M7.2 11 L3.5 17.5 L7.6 16.4 Z M16.8 11 L20.5 17.5 L16.4 16.4 Z M9.5 17.5 L14.5 17.5 L12 24 Z', 0.9); x.fillStyle = '#000'; x.beginPath(); x.arc(0, -0.32, 0.14, 0, 7); x.fill(); x.restore(); },
    () => { path('M12.5 0.5 C14 5 19.5 8 19.5 15 C19.5 20 16 23.3 12 23.3 C8 23.3 4.5 20 4.5 15.6 C4.5 11.6 7 9.6 7.6 6.2 C9.4 7.6 10 9 10.2 10.6 C12.4 8 13 4.4 12.5 0.5 Z', 0.94); x.fillStyle = '#000'; path('M12.3 12.5 C13 15 15.6 16 15.6 18.9 C15.6 21 14 22.2 12.1 22.2 C10.2 22.2 8.6 21 8.6 19 C8.6 16.6 11.8 15.6 12.3 12.5 Z', 0.94); },
    () => { path('M12 1 L21 4.4 C21 12.5 18.4 19.4 12 23 C5.6 19.4 3 12.5 3 4.4 Z', 0.94); x.fillStyle = '#000'; path('M12 3.6 L18.7 6.1 C18.5 12.3 16.5 17.3 12 20.3 C7.5 17.3 5.5 12.3 5.3 6.1 Z', 0.94); x.fillStyle = '#fff'; path('M12 6 L16.6 7.8 C16.4 12 15 15.5 12 17.8 C9 15.5 7.6 12 7.4 7.8 Z', 0.94); },
    () => { path('M12 2 C15 7 19 10.5 19 15.2 C19 19.4 15.8 22.4 12 22.4 C8.2 22.4 5 19.4 5 15.2 C5 10.5 9 7 12 2 Z', 0.94); x.fillStyle = '#000'; x.beginPath(); x.arc(-0.2, 0.42, 0.15, 0, 7); x.fill(); },
  ]; ICON.forEach((f, i) => at(C.icon + i, () => { x.fillStyle = '#fff'; x.scale(0.62, 0.62); f(); }));
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 2; return t;
}
let tex: THREE.Texture | null = null; const sheet = () => (tex ??= atlas());
/** Colour stays in front of what is there by `a`, and light is added: both in one blending. The alpha of the picture (distance, or light for the phone's glow) is left alone. */
const over = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } as const, defs = handheld ? { PHONE: 1 } : {};
const UV = `vec2 cell(float c, vec2 p) { p = p * 0.47 + 0.5; return (vec2(mod(c, 8.0), floor(c / 8.0)) + p) / vec2(8.0, 4.0); }`;
const SHOW = `vec3 show(vec3 c) { c *= uExp;
#ifdef PHONE
return sqrt(film(c));
#else
return c;
#endif
}`;

const F = 20, G = 14; // numbers per particle and per square
/** Squares with a picture from the texture. Particles live on their own, `now` draws one for this picture only. */
class Sprites {
  readonly mesh: THREE.Mesh; private d: Float32Array; private n = 0; private out: Float32Array; private m = 0; private buf: THREE.InstancedInterleavedBuffer; private g = new THREE.InstancedBufferGeometry(); eye = new THREE.Vector3();
  constructor(private max: number, private extra: number) {
    this.d = new Float32Array(max * F); this.out = new Float32Array((max + extra) * G); this.buf = new THREE.InstancedInterleavedBuffer(this.out, G); this.buf.setUsage(THREE.DynamicDrawUsage); const g = this.g;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iPos', new THREE.InterleavedBufferAttribute(this.buf, 4, 0)); g.setAttribute('iDir', new THREE.InterleavedBufferAttribute(this.buf, 4, 4)); g.setAttribute('iCol', new THREE.InterleavedBufferAttribute(this.buf, 4, 8)); g.setAttribute('iWay', new THREE.InterleavedBufferAttribute(this.buf, 2, 12));
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, ...over, defines: defs, uniforms: { tA: { value: sheet() }, uExp: U.uExp, uAbove: U.uAbove, uSunC: U.uSunC },
      // iPos: place, half size. iDir: direction and half length of a streak, or nothing. iWay: turn, number in the texture.
      vertexShader: `in vec4 iPos, iDir, iCol; in vec2 iWay; out vec2 vUv; out vec4 vC; out float vB; uniform vec3 uAbove, uSunC; ${UV} void main() {
        vec4 p = viewMatrix * vec4(iPos.xyz, 1.0); vec2 q = position.xy; float s = iPos.w;
        if (iDir.w > 0.0) { vec3 d = mat3(viewMatrix) * iDir.xyz, x = normalize(cross(d, p.xyz)); p.xyz += d * iDir.w * -q.y + x * q.x * s; } else { float a = iWay.x, c = cos(a), e = sin(a); p.xy += vec2(q.x * c - q.y * e, q.x * e + q.y * c) * s; }
        vUv = cell(iWay.y, q); vC = iCol; vB = 1.0; if (vC.a > 1.0) { vC.a -= 1.0; vB = 0.0; } else if (vC.a > 0.0) vC.rgb *= uAbove * 0.9 + uSunC * 0.42; float wide = iWay.y == ${C.ring}.0 ? s : 0.0, near = smoothstep(0.5 + wide, 2.2 + wide * 2.4, -p.z); /* A ring that the camera flies through would fill the picture. */ vC *= near; gl_Position = projectionMatrix * p;
        // For the depth it stands a little nearer: light is not cut off where it touches the track.
        vec4 f = projectionMatrix * vec4(p.xy, p.z + min(max(s * 2.2, iDir.w * 0.5), max(-p.z * 0.35, -p.z - 4.2)), 1.0); gl_Position.z = f.z / f.w * gl_Position.w; }`,
      fragmentShader: `layout(location = 0) out vec4 o; uniform sampler2D tA; uniform float uExp; in vec2 vUv; in vec4 vC; in float vB; ${FILM} ${SHOW} void main() { float m = texture(tA, vUv).r; if (vB > 0.5 && vC.a > 0.0) { float a = m * vC.a; o = vec4(show(vC.rgb) * a, a); } else { float h = smoothstep(0.55, 1.0, m), l = max(vC.r, max(vC.g, vC.b)); o = vec4(show(mix(vC.rgb, vec3(l * 1.1), h * 0.62)) * m, m * vC.a); } }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 22; this.mesh.userData.skip = true;
  }
  /** a: how much it covers what is behind it; 0: pure light. Above 1: light that covers by a - 1, so that blue stays blue on orange. */
  add(cell: number, x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, size: number, grow: number, c: RGB, k: number, a: number, pull: number, drag: number, streak: number, spin: number) {
    const i = this.n < this.max ? this.n++ : Math.floor(Math.random() * this.max), o = i * F, d = this.d; d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = vx; d[o + 4] = vy; d[o + 5] = vz; d[o + 6] = 0; d[o + 7] = life; d[o + 8] = size; d[o + 9] = grow; d[o + 10] = c[0] * k; d[o + 11] = c[1] * k; d[o + 12] = c[2] * k; d[o + 13] = a; d[o + 14] = pull; d[o + 15] = drag; d[o + 16] = streak; d[o + 17] = spin; d[o + 18] = Math.random() * PI2; d[o + 19] = cell;
  }
  now(cell: number, x: number, y: number, z: number, size: number, c: RGB, k: number, a = 0, turn = 0, dx = 0, dy = 0, dz = 0, len = 0) {
    if (this.m >= this.max + this.extra) return; const o = this.m++ * G, q = this.out; q[o] = x; q[o + 1] = y; q[o + 2] = z; q[o + 3] = size; q[o + 4] = dx; q[o + 5] = dy; q[o + 6] = dz; q[o + 7] = len; q[o + 8] = c[0] * k; q[o + 9] = c[1] * k; q[o + 10] = c[2] * k; q[o + 11] = a; q[o + 12] = turn; q[o + 13] = cell;
  }
  start() { this.m = 0; }
  frame(dt: number) {
    const d = this.d; let n = this.n;
    for (let i = 0; i < n; i++) {
      const o = i * F; d[o + 6]! += dt; const f = d[o + 6]! / d[o + 7]!; if (f >= 1) { n--; d.copyWithin(o, n * F, n * F + F); i--; continue; }
      const k = Math.max(0, 1 - d[o + 15]! * dt), a = d[o + 13]!, st = d[o + 16]!; d[o + 3]! *= k; d[o + 4] = d[o + 4]! * k - d[o + 14]! * dt; d[o + 5]! *= k; d[o]! += d[o + 3]! * dt; d[o + 1]! += d[o + 4]! * dt; d[o + 2]! += d[o + 5]! * dt;
      const light = a > 0 && a <= 1 ? (f < 0.15 ? f / 0.15 : (1 - f) / 0.85) : 1 - f * f, size = d[o + 8]! + d[o + 9]! * Math.sqrt(f); let l = 0, ux = 0, uy = 0, uz = 0;
      if (st > 0) { const vx = d[o + 3]!, vy = d[o + 4]!, vz = d[o + 5]!, v = Math.sqrt(vx * vx + vy * vy + vz * vz) || 1; l = size + v * st; ux = vx / v; uy = vy / v; uz = vz / v; }
      const m = this.m; if (m >= this.max + this.extra) break; const e = this.m++ * G, q = this.out, b = a > 0 && a <= 1 ? 1 : light; q[e] = d[o]!; q[e + 1] = d[o + 1]!; q[e + 2] = d[o + 2]!; q[e + 3] = size; q[e + 4] = ux; q[e + 5] = uy; q[e + 6] = uz; q[e + 7] = l; q[e + 8] = d[o + 10]! * b; q[e + 9] = d[o + 11]! * b; q[e + 10] = d[o + 12]! * b; q[e + 11] = a > 1 ? 1 + (a - 1) * light : a > 0 ? a * light : 0; q[e + 12] = d[o + 18]! + d[o + 17]! * d[o + 6]!; q[e + 13] = d[o + 19]!;
    }
    this.n = n; this.g.instanceCount = this.m; this.mesh.visible = this.m > 0; if (this.m) { this.buf.clearUpdateRanges(); this.buf.addUpdateRange(0, this.m * G); this.buf.needsUpdate = true; }
  }
  clear() { this.n = this.m = 0; this.g.instanceCount = 0; }
}

/** Glass balls: bubbles with a glowing picture inside, and the force field around a car. Flat squares that are shaded like balls, so they are perfectly round and cost nothing. */
class Balls {
  readonly mesh: THREE.Mesh; private a = new Float32Array(MAXB * 12); private n = 0; private buf = new THREE.InstancedInterleavedBuffer(this.a, 12); private g = new THREE.InstancedBufferGeometry();
  constructor() {
    const g = this.g; this.buf.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iPos', new THREE.InterleavedBufferAttribute(this.buf, 4, 0)); g.setAttribute('iCol', new THREE.InterleavedBufferAttribute(this.buf, 4, 4)); g.setAttribute('iUp', new THREE.InterleavedBufferAttribute(this.buf, 4, 8));
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, ...over, defines: defs, uniforms: { tA: { value: sheet() }, tRoom: U.tRoom, uExp: U.uExp, uTime: U.uTime },
      vertexShader: `in vec4 iPos, iCol, iUp; out vec2 vP; flat out vec4 vC, vUp; flat out vec3 vX, vY, vZ; void main() { vec3 c = (viewMatrix * vec4(iPos.xyz, 1.0)).xyz; float l = length(c), r = iPos.w, k = max(0.3, 1.0 - r / l); vec3 z = -c / l, x = normalize(cross(vec3(0.0, 1.0, 0.0), z)), y = cross(z, x);
        // The square stands at the front of the ball, so that the whole car lies behind it.
        vP = position.xy * 1.04; vC = iCol; vUp = iUp; vUp.w *= smoothstep(1.4, 3.6, l); mat3 b = transpose(mat3(viewMatrix)); vX = b * x; vY = b * y; vZ = b * z; gl_Position = projectionMatrix * vec4(c * k + (x * vP.x + y * vP.y) * r * k, 1.0); }`,
      fragmentShader: `precision highp sampler2DArray; layout(location = 0) out vec4 o; uniform sampler2D tA; uniform sampler2DArray tRoom; uniform float uExp, uTime; in vec2 vP; flat in vec4 vC, vUp; flat in vec3 vX, vY, vZ; ${FILM} ${SHOW} ${UV} ${OCT}
        float h(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float vn(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h(i), h(i + vec3(1, 0, 0)), f.x), mix(h(i + vec3(0, 1, 0)), h(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h(i + vec3(0, 0, 1)), h(i + vec3(1, 0, 1)), f.x), mix(h(i + vec3(0, 1, 1)), h(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
        void main() { float r = length(vP); if (r > 1.03) discard; float q = min(r, 1.0), z = sqrt(1.0 - q * q), edge = smoothstep(1.03, 0.985, r); vec3 n = vX * vP.x + vY * vP.y + vZ * z, e = vZ, d = reflect(-e, n), room = texture(tRoom, vec3(oct(d), 0.0)).rgb; room *= room * 10.0; float f = pow(1.0 - z, 3.0); vec3 c; float a;
        if (vC.a < 5.5) { // a bubble
          vec3 back = texture(tRoom, vec3(oct(reflect(-e, n * vec3(-1.0, -1.0, 1.0))), 1.0)).rgb; vec2 p = vP * 1.28; float m = max(abs(p.x), abs(p.y)) < 1.0 ? texture(tA, cell(${C.icon}.0 + vC.a, p)).r : 0.0, halo = exp(-dot(vP, vP) * 3.2), l = max(vC.r, max(vC.g, vC.b));
          float rim = smoothstep(0.72, 0.97, r) * (0.55 + 0.45 * sin(atan(vP.y, vP.x) * 2.0 + 0.8)) + smoothstep(0.90, 0.99, r) * 0.6; c = room * (0.05 + 0.5 * f) + back * back * f * 0.6 + (vC.rgb + 0.12) * rim * 1.5 + vC.rgb * (halo * 0.34 + 0.05) + mix(vC.rgb, vec3(l), 0.42 * m) * m * 3.4; a = 0.05 + 0.20 * f + m * 0.75 + rim * 0.15;
        } else { // a force field; standing on the track it is a dome
          float low = dot(n, vUp.xyz), cut = vC.a < 6.5 ? smoothstep(-0.34, -0.28, low) : 1.0; if (cut <= 0.0) discard; float t = uTime * 1.3; vec3 w = n * 2.3 + vec3(0.0, t * 0.5, t * 0.2);
          float v1 = vn(w + vn(w * 2.0 + t) * 1.1), web = smoothstep(0.045, 0.0, abs(v1 - 0.5)) * smoothstep(0.35, 0.7, vn(n * 1.7 - t * 0.9));
          #ifndef PHONE
          float v2 = vn(w * 1.9 + 7.0 + vn(w * 3.7 - t) * 0.9); web += 0.6 * smoothstep(0.03, 0.0, abs(v2 - 0.5)) * smoothstep(0.45, 0.75, vn(n * 2.2 + t * 1.1 + 3.0)); web += 0.18 * smoothstep(0.16, 0.0, abs(v1 - 0.5));
          #endif
          float ring = vC.a < 6.5 ? smoothstep(-0.18, -0.30, low) : 0.0; c = room * (0.03 + 0.5 * f) + vC.rgb * (pow(q, 9.0) * 1.3 + 0.07 + ring * 1.5) + mix(vC.rgb, vec3(1.0, 1.1, 1.2), 0.35) * web * 2.4; a = 0.05 + 0.34 * pow(q, 7.0) + min(0.5, web * 0.6); edge *= cut; }
        edge *= vUp.w; o = vec4(show(c) * edge, a * edge); }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 21; this.mesh.userData.skip = true;
  }
  start() { this.n = 0; }
  /** kind: number in BUBBLES, 6 a dome, 7 a whole ball. */
  put(x: number, y: number, z: number, r: number, c: RGB, kind: number, strong: number, ux = 0, uy = 1, uz = 0) { if (this.n >= MAXB) return; const o = this.n++ * 12, a = this.a; a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = r; a[o + 4] = c[0]; a[o + 5] = c[1]; a[o + 6] = c[2]; a[o + 7] = kind; a[o + 8] = ux; a[o + 9] = uy; a[o + 10] = uz; a[o + 11] = strong; }
  end() { this.g.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.n) { this.buf.clearUpdateRanges(); this.buf.addUpdateRange(0, this.n * 12); this.buf.needsUpdate = true; } }
}
const MAXB = handheld ? 28 : 64;

/** What lies on the track under things: the dark patch without which cars seem to float, and coloured light. */
class Spots {
  readonly mesh: THREE.InstancedMesh; private c: THREE.InstancedBufferAttribute; private m = new THREE.Matrix4();
  constructor(max: number) {
    const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); this.c = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.c.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iCol', this.c);
    this.mesh = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, ...over, defines: defs, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -8, uniforms: { uExp: U.uExp },
      vertexShader: 'in vec4 iCol; out vec2 vP; out vec4 vC; void main() { vP = position.xz * vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[2].xyz)); vC = iCol; vec4 p = viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0), f = projectionMatrix * vec4(p.xy, p.z + min(0.3, -p.z * 0.3), 1.0); gl_Position = projectionMatrix * p; /* A little nearer, so that it does not sink into a track that is not quite flat. */ gl_Position.z = f.z / f.w * gl_Position.w; }',
      fragmentShader: `layout(location = 0) out vec4 o; uniform float uExp; in vec2 vP; in vec4 vC; ${FILM} ${SHOW} void main() { float d = length(max(abs(vP) - vec2(0.42, 0.78), 0.0)), k = clamp(1.0 - d / 0.62, 0.0, 1.0), g = clamp(1.0 - d / 1.55, 0.0, 1.0), a = vC.a * k * k * (3.0 - 2.0 * k); g *= g; float l = max(vC.r, max(vC.g, vC.b)) * g, c = min(0.9, l * 1.1); o = vec4(show(vC.rgb * g) * (1.0 - a * 0.35), max(a, c)); }` }), max);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.frustumCulled = false; this.mesh.count = 0; this.mesh.renderOrder = 18; this.mesh.userData.skip = true; this.max = max;
  }
  private max: number;
  start() { this.mesh.count = 0; }
  /** of: where the car stands. dark: 0..1. c, k: colour and strength of the light below it. */
  put(of: THREE.Matrix4, dark: number, c: RGB, k: number, size = 1) { const n = this.mesh.count; if (n >= this.max || (dark <= 0 && k <= 0)) return; this.mesh.count++; this.m.makeScale(4.2 * size, 1, 4.9 * size).setPosition(0, 0.035, 0).premultiply(of); this.mesh.setMatrixAt(n, this.m); this.c.setXYZW(n, c[0] * k, c[1] * k, c[2] * k, dark); this.mesh.instanceMatrix.needsUpdate = this.c.needsUpdate = true; }
}
/** Dark lines that tyres leave in a drift. */
class Skids {
  readonly mesh: THREE.Mesh; private at = 0; private last: ({ on: boolean; a: THREE.Vector3; b: THREE.Vector3 })[] = Array.from({ length: 32 }, () => ({ on: false, a: new THREE.Vector3(), b: new THREE.Vector3() })); private g = new THREE.BufferGeometry(); private pos: Float32Array; private p: THREE.BufferAttribute;
  constructor(private max: number) {
    this.pos = new Float32Array(max * 12); const uv = new Float32Array(max * 4), idx = new Uint16Array(max * 6); for (let i = 0; i < max; i++) { uv.set([0, 1, 0, 1], i * 4); idx.set([i * 4, i * 4 + 1, i * 4 + 3, i * 4, i * 4 + 3, i * 4 + 2], i * 6); }
    this.p = new THREE.BufferAttribute(this.pos, 3); this.p.setUsage(THREE.DynamicDrawUsage); this.p.onUpload(() => this.p.clearUpdateRanges()); this.g.setAttribute('position', this.p); this.g.setAttribute('aX', new THREE.BufferAttribute(uv, 1)); this.g.setIndex(new THREE.BufferAttribute(idx, 1));
    this.mesh = new THREE.Mesh(this.g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -6, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, defines: defs,
      vertexShader: 'in float aX; out float vX; void main() { vX = aX; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }', fragmentShader: 'layout(location = 0) out vec4 o; in float vX; void main() { float k = smoothstep(0.0, 0.45, vX) * smoothstep(1.0, 0.55, vX);\n#ifdef PHONE\nk *= 0.52; // here colours are mixed after the curve\n#endif\no = vec4(1.0 - vec3(0.46, 0.42, 0.34) * k, 1.0); }' })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 17; this.mesh.userData.skip = true;
  }
  /** id: number of the wheel. (rx, ry, rz): half the width of the line, to the right. */
  mark(id: number, x: number, y: number, z: number, rx: number, ry: number, rz: number, on: boolean) {
    const o = this.last[id & 31]!; if (!on) { o.on = false; return; } const a = V.set(x - rx, y - ry, z - rz), b = W.set(x + rx, y + ry, z + rz); if (!o.on) { o.on = true; o.a.copy(a); o.b.copy(b); return; }
    const d = o.a.distanceToSquared(a); if (d < 0.2) return; if (d < 16) { const i = (this.at++ % this.max) * 12, p = this.pos; o.a.toArray(p, i); o.b.toArray(p, i + 3); a.toArray(p, i + 6); b.toArray(p, i + 9); this.p.addUpdateRange(i, 12); this.p.needsUpdate = true; } o.a.copy(a); o.b.copy(b);
  }
  clear() { this.pos.fill(0); this.last.forEach((o) => { o.on = false; }); this.p.clearUpdateRanges(); this.p.needsUpdate = true; }
}
const CHIPS = ['#e2332a', '#1f7de0', '#ffc21a', '#35b548', '#f4f4f0', '#ff7a1e', '#9a4ae0'].map(rgb);
export class Effects {
  readonly group = new THREE.Group(); readonly s = new Sprites(handheld ? 260 : 900, handheld ? 130 : 260); readonly balls = new Balls(); readonly skids = new Skids(handheld ? 260 : 800); readonly spots = new Spots(14); private few = handheld ? 0.45 : 1; private bolts = Array.from({ length: 10 }, () => ({ t: 0, a: new THREE.Vector3(), b: new THREE.Vector3(), c: ZAP as RGB, w: 1 }));
  constructor() { this.group.add(this.skids.mesh, this.spots.mesh, this.balls.mesh, this.s.mesh); }
  /** Before anything is drawn for this picture. */
  start() { this.s.start(); this.balls.start(); this.spots.start(); }
  smoke(x: number, y: number, z: number, vx: number, vy: number, vz: number, size: number, life: number, a = 0.34, c: RGB = SMOKE) { this.s.add(Math.random() < 0.5 ? C.puffA : C.puffB, x + R() * 0.2, y, z + R() * 0.2, vx + R(), vy + Math.random() * 0.8, vz + R(), life * (0.7 + Math.random() * 0.6), size * (0.7 + Math.random() * 0.6), size * 1.7, c, 1, a, -0.6, 1.8, 0, R() * 1.6); }
  spark(x: number, y: number, z: number, vx: number, vy: number, vz: number, size: number, c: RGB, wild = 5) { this.s.add(C.spark, x, y, z, vx + R() * wild, vy + Math.random() * wild * 0.8, vz + R() * wild, 0.22 + Math.random() * 0.42, size * (0.6 + Math.random() * 0.8), 0, c, 1.3, 0, 17, 0.5, 0.022, 0); }
  light(x: number, y: number, z: number, size: number, life: number, c: RGB, k = 1, vx = 0, vy = 0, vz = 0) { this.s.add(C.glow, x, y, z, vx, vy, vz, life, size, size * 0.3, c, k, 0, 0, 0, 0, 0); }
  fire(x: number, y: number, z: number, vx: number, vy: number, vz: number, size: number, life: number, c: RGB, k = 0.8) { this.s.add(Math.random() < 0.5 ? C.fireA : C.fireB, x, y, z, vx, vy, vz, life * (0.7 + Math.random() * 0.6), size * (0.7 + Math.random() * 0.6), size * 0.9, c, k, 1.55, -3, 1.5, 0, R() * 5); }
  /** Flame that comes out of a pipe now: direction (dx, dy, dz) backwards, length, 0..1 how blue. */
  jet(x: number, y: number, z: number, dx: number, dy: number, dz: number, len: number, w: number, blue: number, t: number, id: number) {
    const q = 0.8 + 0.2 * Math.sin(t * 61 + id * 2.1) + 0.12 * Math.sin(t * 97 + id), l = len * q, S = this.s, put = (k: number, f: number, e: number, c: RGB, b: number, a: number) => S.now(C.flame, x + dx * l * k, y + dy * l * k, z + dz * l * k, w * f, c, b, a, 0, dx, dy, dz, l * e);
    if (blue > 0.5) { if (w > 0.1) put(0.74, 1.5, 0.66, FIRE, 0.22, 1.15); put(0.55, 1.7, 0.58, VIOLET, 0.5, 1.5); put(0.44, 1.25, 0.46, DEEP, 1.1, 1.75); put(0.24, 0.72, 0.26, WHITE, 0.75, 1.5); S.now(C.glow, x + dx * 0.15, y + dy * 0.15, z + dz * 0.15, w * 2.8, DEEP, 0.3, 1.25); } else { put(0.6, 1.7, 0.62, RED, 0.5, 1.4); put(0.46, 1.25, 0.48, FIRE, 0.9, 1.6); put(0.24, 0.72, 0.26, GOLD, 0.9, 1.4); S.now(C.glow, x, y, z, w * 2.8, FIRE, 0.25, 1.1); }
  }
  chips(x: number, y: number, z: number, n: number, power: number, colors: readonly RGB[] = CHIPS) { for (let i = 0; i < n * this.few; i++) this.s.add(Math.random() < 0.5 ? C.chip : C.shard, x + R(), y + R(), z + R(), R() * power * 2, Math.random() * power + 2, R() * power * 2, 0.9 + Math.random() * 1.3, 0.09 + Math.random() * 0.09, 0, colors[Math.floor(Math.random() * colors.length)]!, 1, 0.95, 8, 1.3, 0, R() * 22); }
  shock(x: number, y: number, z: number, size: number, life: number, c: RGB, k = 1, vx = 0, vy = 0, vz = 0) { this.s.add(C.ring, x, y, z, vx, vy, vz, life, size * 0.2, size, c, k, 0, 0, 0, 0, 0); }
  /** Dust all around, from a landing. */
  ring(x: number, y: number, z: number, n: number, speed: number, size: number) { for (let i = 0; i < n * this.few; i++) { const a = (i / (n * this.few)) * PI2; this.smoke(x + Math.sin(a) * 0.7, y + 0.15, z + Math.cos(a) * 0.7, Math.sin(a) * speed, 0.3, Math.cos(a) * speed, size, 0.55, 0.3); } }
  burst(x: number, y: number, z: number, n: number, power: number, size: number, c: RGB) { for (let i = 0; i < n * this.few; i++) this.spark(x, y, z, R() * power * 2, Math.random() * power, R() * power * 2, size, c, power * 0.4); }
  blast(x: number, y: number, z: number, r: number, c: RGB = FIRE) {
    this.light(x, y + 0.6, z, r * 1.5, 0.3, c, 0.5); this.light(x, y + 0.6, z, r * 0.5, 0.16, WHITE, 0.6); this.shock(x, y + 0.5, z, r * 1.15, 0.38, c, 0.35);
    for (let i = 0; i < 20 * this.few; i++) { const a = Math.random() * PI2, e = Math.random() * 1.3, s = r * (1 + Math.random() * 2); this.fire(x, y + 0.5, z, Math.sin(a) * Math.cos(e) * s, Math.sin(e) * s, Math.cos(a) * Math.cos(e) * s, r * 0.24, 0.45, i % 3 ? c : GOLD, 0.9); } for (let i = 0; i < 16 * this.few; i++) { const a = Math.random() * PI2, s = r * (0.6 + Math.random() * 1.3); this.smoke(x + Math.sin(a) * r * 0.25, y + 0.6, z + Math.cos(a) * r * 0.25, Math.sin(a) * s, 2 + Math.random() * 2, Math.cos(a) * s, r * 0.3, 1.1, 0.42, [0.3, 0.29, 0.29]); } this.burst(x, y + 0.6, z, 34, r * 3, 0.06, c);
  }
  /** Lightning between two places for a moment. */
  bolt(a: THREE.Vector3, b: THREE.Vector3, c: RGB = ZAP, time = 0.42, w = 1) { let o = this.bolts[0]!; for (const q of this.bolts) if (q.t < o.t) o = q; o.t = time; o.a.copy(a); o.b.copy(b); o.c = c; o.w = w; }
  private seed = 0; private flick = 0;
  frame(dt: number) {
    this.flick -= dt; if (this.flick <= 0) { this.flick = 0.045; this.seed = Math.random() * 1000; }
    for (const q of this.bolts) if (q.t > 0) { q.t -= dt; const n = Math.max(2, Math.min(7, Math.round(q.a.distanceTo(q.b) / 3.2))), k = Math.min(1, q.t * 6); let px = q.a.x, py = q.a.y, pz = q.a.z; for (let i = 1; i <= n; i++) { const f = i / n, j = i < n ? 1.1 * q.w : 0, r = (e: number) => (((Math.sin((this.seed + i * 7.3 + e) * 91.7) * 43758.5) % 1) * j), x = q.a.x + (q.b.x - q.a.x) * f + r(1), y = q.a.y + (q.b.y - q.a.y) * f + Math.sin(f * Math.PI) * 0.5 + r(2) * 0.6, z = q.a.z + (q.b.z - q.a.z) * f + r(3), dx = x - px, dy = y - py, dz = z - pz, l = Math.hypot(dx, dy, dz) || 1; this.s.now((i + Math.floor(this.seed)) & 1 ? C.boltA : C.boltB, (px + x) / 2, (py + y) / 2, (pz + z) / 2, 0.55 * q.w, q.c, k, 1.5, 0, dx / l, dy / l, dz / l, l / 2); this.s.now(C.line, (px + x) / 2, (py + y) / 2, (pz + z) / 2, 0.9 * q.w, DEEP, k * 0.3, 1.25, 0, dx / l, dy / l, dz / l, l * 0.62); px = x; py = y; pz = z; } this.s.now(C.star, q.a.x, q.a.y, q.a.z, 0.8 * q.w, q.c, k * 0.5, 0, this.seed); this.s.now(C.star, q.b.x, q.b.y, q.b.z, 1.1 * q.w, q.c, k * 0.7, 0, this.seed * 2); }
    this.s.frame(dt); this.balls.end();
  }
  bubble(x: number, y: number, z: number, r: number, kind: number) { this.balls.put(x, y, z, r, BUBBLE[kind]!, kind, 1); }
  clear() { this.s.clear(); this.skids.clear(); for (const b of this.bolts) b.t = 0; }
}
export { C as CELL, M as FX_M };
