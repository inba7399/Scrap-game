/** The look: a handmade miniature, photographed. One material for everything; what a thing is made of (cardboard, felt, brass ...) comes with each vertex.
 *  The patterns are made on the graphics card at the start, so nothing has to be downloaded for them. */
import * as THREE from 'three';
import { handheld, tablet } from '../../device.ts';
import type { Color, Look } from './api.ts';
import { KINDS } from './kinds.ts';

THREE.ColorManagement.enabled = false;
export const LAMPS = handheld ? 2 : 6;

/* ---------- patterns ---------- */
const LAYERS = ['card', 'felt', 'knit', 'fur', 'wood', 'paint', 'gloss', 'metal', 'aged', 'leather', 'cloth', 'paper', 'rubber', 'stone', 'quill', 'cork', 'rope', 'floor', 'cotton'] as const;
/** Per kind: repeats per unit, bump, roughness, metal | sheen, wrap (soft light around edges), glow, layer. */
const MAKE: Record<(typeof KINDS)[number], [number, number, number, number, number, number, number, (typeof LAYERS)[number]]> = {
  card: [0.36, 0.5, 0.86, 0, 0.05, 0.12, 0, 'card'], felt: [0.55, 0.9, 0.95, 0, 0.5, 0.35, 0, 'felt'], knit: [0.95, 1.25, 0.92, 0, 0.5, 0.32, 0, 'knit'], fur: [0.95, 0.95, 0.85, 0, 0.55, 0.35, 0, 'fur'],
  wood: [0.21, 0.5, 0.58, 0, 0.0, 0.05, 0, 'wood'], paint: [0.25, 0.45, 0.46, 0, 0.0, 0.05, 0, 'paint'], gloss: [0.25, 0.1, 0.13, 0, 0.0, 0.0, 0, 'gloss'], metal: [0.33, 0.22, 0.26, 1, 0.0, 0.0, 0, 'metal'],
  aged: [0.3, 0.5, 0.52, 0.75, 0.0, 0.0, 0, 'aged'], leather: [0.9, 0.7, 0.5, 0, 0.12, 0.1, 0, 'leather'], cloth: [0.85, 0.8, 0.9, 0, 0.35, 0.22, 0, 'cloth'], paper: [0.25, 0.3, 0.8, 0, 0.05, 0.25, 0, 'paper'],
  rubber: [0.8, 0.5, 0.7, 0, 0.08, 0.05, 0, 'rubber'], amber: [0.25, 0.3, 0.12, 0, 0.0, 0.5, 0.55, 'aged'], glass: [0.25, 0.05, 0.05, 0, 0.0, 0.4, 0.06, 'gloss'], glow: [0.25, 0.0, 0.5, 0, 0.0, 0.5, 1, 'gloss'],
  cotton: [0.3, 1.1, 0.95, 0, 0.35, 0.55, 0, 'cotton'], stone: [0.16, 0.12, 0.2, 0, 0.0, 0.08, 0, 'stone'], quill: [0.8, 0.5, 0.6, 0, 0.2, 0.15, 0, 'quill'], cork: [0.6, 0.6, 0.85, 0, 0.05, 0.12, 0, 'cork'], rope: [1.6, 1.1, 0.9, 0, 0.25, 0.2, 0, 'rope'], floor: [0.02, 0.55, 0.42, 0, 0.0, 0.03, 0, 'floor'],
};
const PATTERN = /* glsl */ `
precision highp float; in vec2 vUv; out vec4 o;
float h1(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
vec2 h2(vec2 p) { return vec2(h1(p), h1(p + 71.7)); }
// Smooth noise that repeats after "per" cells.
float vn(vec2 p, vec2 per) { vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); vec2 a = mod(i, per), b = mod(i + 1.0, per); return mix(mix(h1(a), h1(vec2(b.x, a.y)), f.x), mix(h1(vec2(a.x, b.y)), h1(b), f.x), f.y); }
float fbm(vec2 p, float n) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * vn(p * n + float(i) * 0.0, vec2(n)); n *= 2.0; a *= 0.5; } return s / 0.9375; }
vec2 cell(vec2 p, float n) { p *= n; vec2 i = floor(p), f = p - i; float d1 = 9.0, d2 = 9.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), q = g + h2(mod(i + g, n)) * 0.9 - f; float d = dot(q, q); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } return sqrt(vec2(d1, d2)); }
float line(float x, float w) { x = abs(fract(x) - 0.5) * 2.0; return smoothstep(1.0 - w, 1.0, x); }
// height, brightness (0.5 = as it is), gloss (0.5 = as it is)
vec3 look(vec2 p) {
  float h = 0.5, a = 0.5, g = 0.5;
  #if LAYER == 0
  { float f = 0.5 + 0.5 * sin(p.y * 6.28318 * 12.0 + (vn(p * vec2(6.0, 12.0), vec2(6.0, 12.0)) - 0.5) * 1.2), n = fbm(p, 6.0), s = vn(p * vec2(40.0, 120.0), vec2(40.0, 120.0)), q = vn(p * 95.0, vec2(95.0)), z = vn(vec2(p.x + p.y, p.y - p.x) * 50.0, vec2(50.0)); h = f * 0.20 + n * 0.30 + s * 0.08 + q * 0.14 + z * 0.08; a = 0.5 + (n - 0.5) * 0.15 + (s - 0.5) * 0.03 + (z - 0.5) * 0.03 + (f - 0.5) * 0.05 - smoothstep(0.82, 0.90, q) * 0.05; }
  #elif LAYER == 1
  { float x = vn(p * vec2(70.0, 24.0) + 3.0, vec2(70.0, 24.0)), y = vn(p * vec2(22.0, 78.0), vec2(22.0, 78.0)), n = fbm(p + 0.3, 6.0), c = vn(vec2(p.x + p.y, p.x - p.y) * vec2(48.0), vec2(48.0)); h = max(x, y) * 0.55 + n * 0.45 + c * 0.2; a = 0.5 + (max(x, y) - 0.62) * 0.26 + (n - 0.5) * 0.14; }
  #elif LAYER == 2
  { vec2 q = p * vec2(9.0, 12.0); float sx = fract(q.x) * 2.0 - 1.0, k = abs(sx), y = fract(q.y + k * 0.62); float st = 1.0 - pow(abs(y * 2.0 - 1.0), 2.2), body = 1.0 - pow(abs(k * 2.0 - 1.0), 2.4); float yarn = 0.5 + 0.5 * sin((q.y * 6.0 + k * 9.0) * 6.28318 * 0.5); h = st * body; float f = vn(p * 110.0, vec2(110.0)); a = 0.5 + (h - 0.55) * 0.42 + (f - 0.5) * 0.10 + (yarn - 0.5) * 0.06; h = h * 0.95 + f * 0.10 + yarn * 0.05; }
  #elif LAYER == 3
  { float w = (vn(p * 5.0, vec2(5.0)) - 0.5) * 0.18, s = vn(vec2(p.x + w, p.y) * vec2(64.0, 7.0), vec2(64.0, 7.0)), t = vn(vec2(p.x + w * 1.6, p.y) * vec2(120.0, 12.0) + 5.0, vec2(120.0, 12.0)), n = fbm(p, 5.0); h = s * 0.6 + t * 0.4; a = 0.5 + (h - 0.5) * 0.30 + (n - 0.5) * 0.16; }
  #elif LAYER == 4 || LAYER == 5
  { float w = fbm(p * vec2(1.0) + 0.1, 3.0), r = fract(p.y * 5.0 + w * 1.6 + sin(p.x * 6.28318) * 0.12), ring = smoothstep(0.0, 0.75, r) * smoothstep(1.0, 0.8, r), pore = vn(p * vec2(10.0, 210.0), vec2(10.0, 210.0)), fib = vn(p * vec2(4.0, 90.0) + 9.0, vec2(4.0, 90.0));
    h = 0.5 + ring * 0.08 - smoothstep(0.72, 0.95, pore) * 0.35 + fib * 0.10; a = 0.5 + (ring - 0.45) * 0.13 + (fib - 0.5) * 0.12 - smoothstep(0.72, 0.95, pore) * 0.10 + (w - 0.5) * 0.10;
    
    #if LAYER == 5
    { float c = fbm(p + 0.5, 5.0) * 0.7 + vn(p * 40.0, vec2(40.0)) * 0.3, chip = smoothstep(0.685, 0.70, c); float b = vn(p * vec2(5.0, 120.0), vec2(5.0, 120.0)); h = 0.62 + b * 0.07 - chip * 0.30; a = 0.5 + (b - 0.5) * 0.06 + (fbm(p, 4.0) - 0.5) * 0.08 + chip * 0.10 * (fib - 0.2) - chip * 0.07; g = 0.5 - chip * 0.35; }
    #endif
  }
  #elif LAYER == 6
  { h = 0.5 + fbm(p, 6.0) * 0.12; a = 0.5 + (fbm(p + 0.2, 4.0) - 0.5) * 0.03; g = 0.5 - smoothstep(0.55, 0.75, fbm(p + 0.7, 7.0)) * 0.05; }
  #elif LAYER == 7
  { float s = 0.0; for (int i = 0; i < 3; i++) { float k = 60.0 + 50.0 * float(i); s += smoothstep(0.86, 1.0, vn(p * vec2(3.0 + float(i), k) + float(i) * 7.0, vec2(3.0 + float(i), k))); } float n = fbm(p, 4.0); h = 0.5 - s * 0.10 + n * 0.12; a = 0.5 + (n - 0.5) * 0.10 + s * 0.03; g = 0.5 - (n - 0.45) * 0.55 - s * 0.05; }
  #elif LAYER == 8
  { float n = fbm(p, 4.0), m = fbm(p + 0.37, 9.0), k = smoothstep(0.50, 0.62, n * 0.6 + m * 0.4); h = 0.5 + m * 0.28 - k * 0.12; a = 0.5 - k * 0.17 + (m - 0.5) * 0.18; g = 0.5 - k * 0.45; }
  #elif LAYER == 9
  { vec2 c = cell(p, 26.0), d = cell(p + 0.31, 11.0); float e = c.y - c.x; h = smoothstep(0.0, 0.35, e) * 0.6 + d.x * 0.25; a = 0.5 - (1.0 - smoothstep(0.0, 0.18, e)) * 0.10 + (fbm(p, 4.0) - 0.5) * 0.24; g = 0.5 + smoothstep(0.1, 0.4, e) * 0.08; }
  #elif LAYER == 10
  { vec2 q = p * 28.0, f = fract(q) - 0.5; float over = mod(floor(q.x) + floor(q.y), 2.0), u = 1.0 - abs(f.y) * 1.7, v = 1.0 - abs(f.x) * 1.7; h = over > 0.5 ? u * (0.75 + 0.25 * cos(f.x * 3.14)) : v * (0.75 + 0.25 * cos(f.y * 3.14)); float n = h1(vec2(floor(over > 0.5 ? q.y : q.x), over + 3.0)), m = vn(p * 130.0, vec2(130.0)); a = 0.5 + (h - 0.6) * 0.22 + (n - 0.5) * 0.12 + (m - 0.5) * 0.08; }
  #elif LAYER == 11
  { float n = fbm(p, 9.0), s = vn(p * vec2(140.0, 60.0), vec2(140.0, 60.0)); h = 0.5 + n * 0.22 + s * 0.10; a = 0.5 + (n - 0.5) * 0.08 + (s - 0.5) * 0.04; }
  #elif LAYER == 12
  { float s = vn(p * 90.0, vec2(90.0)), n = fbm(p, 5.0); h = s * 0.4 + n * 0.2; a = 0.5 + (n - 0.5) * 0.22 + (s - 0.5) * 0.06; g = 0.5 - (n - 0.5) * 0.3; }
  #elif LAYER == 13
  { float n = fbm(p, 5.0), s = smoothstep(0.80, 0.90, vn(p * 60.0, vec2(60.0))); vec2 c = cell(p, 5.0); h = 0.5 + n * 0.06; a = 0.5 + (n - 0.5) * 0.06 - s * 0.035; g = 0.5 + (n - 0.5) * 0.1; }
  #elif LAYER == 14
  { float s = vn(p * vec2(6.0, 40.0), vec2(6.0, 40.0)), n = vn(p * vec2(12.0, 3.0), vec2(12.0, 3.0)); h = s; a = 0.5 + (s - 0.5) * 0.24 + (n - 0.5) * 0.16; }
  #elif LAYER == 15
  { vec2 c = cell(p, 14.0); float e = c.y - c.x, i = h1(floor(p * 14.0)); h = smoothstep(0.0, 0.25, e) * 0.5 + vn(p * 60.0, vec2(60.0)) * 0.3; a = 0.5 - (1.0 - smoothstep(0.0, 0.14, e)) * 0.16 + (fbm(p, 7.0) - 0.5) * 0.35; }
  #elif LAYER == 16
  { float t = fract(p.x * 5.0 + p.y * 3.0), s = 1.0 - pow(abs(t * 2.0 - 1.0), 2.0), f = vn(vec2(p.x * 5.0 + p.y * 3.0, p.y * 9.0) * vec2(9.0, 3.0), vec2(45.0, 27.0)); h = s * 0.8 + f * 0.2; a = 0.5 + (s - 0.6) * 0.30 + (f - 0.5) * 0.12; }
  #elif LAYER == 17
  { float b = p.y * 6.0, i = floor(b), e = p.x + h1(vec2(i, 3.0)) * 0.8, j = floor(e * 2.0), id = h1(vec2(i, mod(j, 2.0) + 8.0)); float w = vn(vec2(p.x * 3.0, p.y * 9.0), vec2(3.0, 9.0)), pore = vn(p * vec2(14.0, 240.0), vec2(14.0, 240.0)), fib = vn(vec2(p.x * 6.0, p.y * 110.0) + 4.0, vec2(6.0, 110.0)); float gap = max(line(b + 0.5, 0.035), line(e * 2.0 + 0.5, 0.012)); h = 0.6 - gap * 0.6 + fib * 0.10 - smoothstep(0.75, 0.95, pore) * 0.12; a = 0.5 + (id - 0.5) * 0.17 + (fib - 0.5) * 0.12 + (w - 0.5) * 0.08 - gap * 0.26; g = 0.5 - gap * 0.4 + (id - 0.5) * 0.1; }
  #else
  { float n = fbm(p, 4.0), m = fbm(p + 0.5, 12.0); vec2 c = cell(p, 6.0); h = n * 0.5 + m * 0.35 + (1.0 - c.x) * 0.3; a = 0.5 + (h - 0.6) * 0.20; }
  #endif
  return vec3(h, a, g);
}
void main() { vec3 c = look(vUv); float h = clamp(c.x * 0.5, 0.0, 0.9999) * 255.0; o = vec4(floor(h) / 255.0, fract(h), clamp(c.y, 0.0, 1.0), clamp(c.z, 0.0, 1.0)); }`;
/** Second step: slopes from the heights. Working every pattern out once per point keeps the start quick. */
const SLOPES = /* glsl */ `precision highp float; out vec4 o; uniform sampler2D tC; uniform int uN;
float H(ivec2 p) { vec4 t = texelFetch(tC, (p + uN) % uN, 0); return (t.r + t.g / 255.0) * 2.0; }
void main() { ivec2 p = ivec2(gl_FragCoord.xy); vec2 n = -vec2(H(p + ivec2(1, 0)) - H(p - ivec2(1, 0)), H(p + ivec2(0, 1)) - H(p - ivec2(0, 1))) * float(uN) / 60.0; n /= sqrt(1.0 + dot(n, n)); o = vec4(n * 0.5 + 0.5, texelFetch(tC, p, 0).ba); }`;
const QUAD_V = /* glsl */ `out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const quadMat = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>, blending: THREE.Blending = THREE.NoBlending) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: QUAD_V, fragmentShader, uniforms, depthTest: false, depthWrite: false, blending });

/* ---------- light and material ---------- */
const V3 = () => new THREE.Vector3(), COL = () => new THREE.Color();
/** Shared by every material: one change reaches the whole picture. */
export const U = {
  uTime: { value: 0 }, tCraft: { value: null as THREE.Texture | null }, uK1: { value: KINDS.map((k) => new THREE.Vector4(MAKE[k][0], MAKE[k][1], MAKE[k][2], MAKE[k][3])) }, uK2: { value: KINDS.map((k) => new THREE.Vector4(MAKE[k][4], MAKE[k][5], MAKE[k][6], LAYERS.indexOf(MAKE[k][7]))) },
  uSun: { value: V3().set(0.5, 0.8, 0.3).normalize() }, uSunC: { value: COL() }, uAbove: { value: COL() }, uBelow: { value: COL() }, uFog: { value: COL() }, uFogR: { value: new THREE.Vector2(80, 500) }, uExp: { value: 1 },
  uLampP: { value: Array.from({ length: LAMPS }, () => new THREE.Vector4(0, -999, 0, 1)) }, uLampC: { value: Array.from({ length: LAMPS }, COL) },
  /** Shadows of the room, drawn once per track; and of karts and other moving things, drawn every frame around the camera. */
  tStill: { value: null as THREE.Texture | null }, uStill: { value: new THREE.Matrix4() }, uStillOn: { value: 0 }, tMove: { value: null as THREE.Texture | null }, uMove: { value: new THREE.Matrix4() }, uMoveOn: { value: 0 }, uShPx: { value: new THREE.Vector2(1 / 2048, 1 / 1024) },
};
/** '#rrggbb' (as seen on a screen) to light. */
export const lin = (c: Color, to = new THREE.Color()) => { if (typeof c === 'string') to.setStyle(c, THREE.LinearSRGBColorSpace); else to.setRGB(c[0], c[1], c[2]); return to.setRGB(to.r ** 2.2, to.g ** 2.2, to.b ** 2.2); };

const VERT = /* glsl */ `
uniform vec4 uK1[${KINDS.length}], uK2[${KINDS.length}];
in vec4 aCol; in vec2 aUv;
#ifdef BONES
in float aBone; uniform mat4 uBones[BONES];
#endif
#ifdef TINTS
in vec4 aTint;
#endif
out vec3 vN, vW, vC; out vec2 vT; flat out vec4 vA, vB;
void main() {
  mat4 m = modelMatrix;
  #ifdef USE_INSTANCING
  m = m * instanceMatrix;
  #endif
  #ifdef BONES
  m = m * uBones[int(aBone + 0.5)];
  #endif
  int k = int(aCol.a * 255.0 / 8.0); vA = uK1[k]; vB = uK2[k]; vC = aCol.rgb * aCol.rgb * (aCol.rgb * 0.305306011 + 0.682171111) + aCol.rgb * 0.012522878;
  #ifdef TINTS
  vC *= aTint.rgb; vB.z += aTint.a;
  #endif
  vec4 w = m * vec4(position, 1.0); vN = mat3(m) * normal; vW = w.xyz; vT = aUv * vA.x; gl_Position = projectionMatrix * viewMatrix * w;
  #ifdef BONES
  if (k == 2 || k == 3 || k == 9 || k == 10) { vT *= 2.2; vA.y *= 0.55; } // racers are small: finer knitting, fur, leather and cloth
  #endif
}`;
const FRAG = /* glsl */ `
layout(location = 0) out vec4 oCol;
precision highp sampler2DArray; precision highp sampler2DShadow;
uniform sampler2DArray tCraft; uniform sampler2DShadow tStill, tMove; uniform mat4 uStill, uMove; uniform float uStillOn, uMoveOn, uTime, uExp; uniform vec2 uFogR, uShPx;
uniform vec3 uSun, uSunC, uAbove, uBelow, uFog; uniform vec4 uLampP[${LAMPS}]; uniform vec3 uLampC[${LAMPS}]; uniform vec4 uTint;
in vec3 vN, vW, vC; in vec2 vT; flat in vec4 vA, vB;
float shade(vec3 n, float nl) {
  if (nl <= 0.0) return 0.0; float s = 1.0;
  if (uStillOn > 0.5) { vec4 p = uStill * vec4(vW + n * 0.12, 1.0); vec3 q = p.xyz * 0.5 + 0.5; q.z -= 0.0006;
    if (all(greaterThan(q.xy, vec2(0.002))) && all(lessThan(q.xy, vec2(0.998))) && q.z < 1.0) {
    #ifdef PHONE
    s = texture(tStill, q);
    #else
    float a = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 6.283, c = cos(a) * uShPx.x * 1.7, d = sin(a) * uShPx.x * 1.7; s = (texture(tStill, q + vec3(c, d, 0.0)) + texture(tStill, q + vec3(-c, -d, 0.0)) + texture(tStill, q + vec3(d, -c, 0.0) * 0.55) + texture(tStill, q + vec3(-d, c, 0.0) * 0.55)) * 0.25;
    #endif
    } }
  if (uMoveOn > 0.5) { vec4 p = uMove * vec4(vW + n * 0.04, 1.0); vec3 q = p.xyz * 0.5 + 0.5; q.z -= 0.0012;
    if (all(greaterThan(q.xy, vec2(0.0))) && all(lessThan(q.xy, vec2(1.0))) && q.z < 1.0) {
    #ifdef PHONE
    s = min(s, texture(tMove, q));
    #else
    float e = uShPx.y; s = min(s, (texture(tMove, q + vec3(e, e, 0.0)) + texture(tMove, q + vec3(-e, e, 0.0)) + texture(tMove, q + vec3(e, -e, 0.0)) + texture(tMove, q + vec3(-e, -e, 0.0))) * 0.25);
    #endif
    } }
  return s;
}
// The room as polished things mirror it: light from above, warm from below, a big soft window near the main light and a smaller one opposite.
vec3 room(vec3 r, float rough) {
  vec3 c = mix(uBelow, uAbove, smoothstep(-0.55 - rough * 0.4, 0.6 + rough * 0.4, r.y)); float w = 0.10 + rough * 0.45;
  vec3 d = normalize(uSun + vec3(0.0, -0.25, 0.0)); c += uSunC * 0.55 * smoothstep(0.86 - w, 0.93 + w * 0.3, dot(r, d)); c += uAbove * 1.3 * smoothstep(0.90 - w, 0.95 + w * 0.3, dot(r, normalize(vec3(-uSun.x, 0.35, -uSun.z)))); return c * (1.0 - smoothstep(0.15, -0.25, r.y) * 0.45);
}
void main() {
  float bump = vA.y, rough = vA.z, metal = vA.w, sheen = vB.x, wrap = vB.y, glow = min(vB.z, 1.5);
  vec4 t = texture(tCraft, vec3(vT, vB.w)); vec3 n = normalize(vN), geo = n; vec3 eye = cameraPosition - vW; float dist = length(eye); eye /= dist;
  #ifdef DOUBLE
  if (!gl_FrontFacing) { n = -n; geo = n; }
  #endif
  #ifndef SMOOTH
  vec3 px = dFdx(vW), py = dFdy(vW); vec2 ux = dFdx(vT), uy = dFdy(vT); vec3 a = cross(py, n), b = cross(n, px), T = a * ux.x + b * uy.x, B = a * ux.y + b * uy.y; float l = max(dot(T, T), dot(B, B));
  if (l > 0.0) { vec2 q = (t.rg * 2.0 - 1.0) * bump * smoothstep(70.0, 8.0, dist); n = normalize(n + (T * q.x + B * q.y) * inversesqrt(l)); }
  #endif
  vec3 base = vC * (t.b * 2.0) * (t.b * 2.0) ; rough = clamp(rough - (t.a - 0.5) * 0.7, 0.05, 1.0);
  #ifndef PHONE
  base *= 0.90 + 0.40 * (texture(tCraft, vec3(vT * 0.083 + 0.31, 1.0)).b - 0.25); // large, faint unevenness: hides that patterns repeat
  #endif
  float nl = dot(n, uSun), nv = max(0.02, dot(n, eye)), lit = clamp((nl + wrap) / (1.0 + wrap), 0.0, 1.0), sh = shade(geo, dot(geo, uSun) + wrap);
  vec3 f0 = mix(vec3(0.04), base, metal), dif = base * (1.0 - metal), light = uSunC * lit * sh, sum = mix(uBelow, uAbove, n.y * 0.5 + 0.5);
  vec3 h = normalize(uSun + eye); float nh = max(0.0, dot(n, h)), lh = max(0.1, dot(uSun, h)), r2 = rough * rough, a2 = r2 * r2, d = nh * nh * (a2 - 1.0) + 1.00001, sp = min(24.0, a2 / (d * d * lh * lh * (r2 * 4.0 + 2.0)));
  vec3 spec = uSunC * sp * sh * max(0.0, nl) * f0 * (0.6 + 0.4 * metal);
  for (int i = 0; i < ${LAMPS}; i++) { vec3 v = uLampP[i].xyz - vW; float r = length(v), k = clamp(1.0 - r / uLampP[i].w, 0.0, 1.0); if (k <= 0.0) continue; v /= r; k *= k; float q = clamp((dot(n, v) + wrap) / (1.0 + wrap), 0.0, 1.0); light += uLampC[i] * k * q;
    #ifndef PHONE
    float w = max(0.0, dot(n, normalize(v + eye))), e = w * w * (a2 - 1.0) + 1.00001; spec += uLampC[i] * k * f0 * min(16.0, a2 / (e * e * (r2 * 4.0 + 2.0))) * q;
    #endif
  }
  float fr = pow(1.0 - nv, 4.0); vec3 env = (room(reflect(-eye, n), rough) + metal * 0.35 * mix(uBelow, uAbove, 0.5)) * (f0 + (max(vec3(1.0 - rough), f0) - f0) * fr) * (1.0 - rough * 0.55);
  vec3 col = dif * (light + sum) + spec + env + sheen * fr * (sum + light * 0.35) * (0.35 + base * 0.9);
  // Resin and lamps shine by themselves; resin is brighter where one looks into it deeply.
  col += vC * glow * (glow > 0.9 ? 3.2 : 1.5 * (0.35 + nv) + max(0.0, dot(-eye, uSun)) * 0.6);
  // Over what is there, not instead of it: gold keeps the folds and rivets, with bright edges like metal.
  if (uTint.a > 0.0) { float l = dot(col, vec3(0.3, 0.55, 0.15)), e = pow(1.0 - abs(dot(n, normalize(cameraPosition - vW))), 2.0); col = mix(col, uTint.rgb * (0.16 + l * 1.7 + e * 0.9), uTint.a); }
  float fog = smoothstep(uFogR.x, uFogR.y, dist); col = mix(col, uFog, fog * (glow > 0.9 ? 0.5 : 0.94)); col *= uExp;
  #ifdef PHONE
  col = mix(vec3(dot(col, vec3(0.2126, 0.7152, 0.0722))), col, 0.84); col = clamp((col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14), 0.0, 1.0); oCol = vec4(sqrt(col) * (0.9 + 0.1 * sqrt(col)), clamp(glow, 0.0, 1.0) * (1.0 - fog));
  #else
  oCol = vec4(min(col, 40.0), dist);
  #endif
}`;
export interface CraftOptions { bones?: number; tints?: boolean; double?: boolean; smooth?: boolean }
export function craft(o: CraftOptions = {}): THREE.ShaderMaterial {
  const d: Record<string, string | number> = {}; if (o.bones) d.BONES = o.bones; if (o.tints) d.TINTS = 1; if (o.double) d.DOUBLE = 1; if (o.smooth) d.SMOOTH = 1; if (handheld) d.PHONE = 1;
  return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, defines: d, vertexShader: VERT, fragmentShader: FRAG, side: o.double ? THREE.DoubleSide : THREE.FrontSide, uniforms: { ...U, uTint: { value: new THREE.Vector4(0, 0, 0, 0) }, ...(o.bones ? { uBones: { value: Array.from({ length: o.bones }, () => new THREE.Matrix4()) } } : {}) } });
}
/** For shadow maps: depth only. */
const flatOf = (o: CraftOptions) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, defines: { ...(o.bones ? { BONES: o.bones } : {}) }, colorWrite: false, side: THREE.DoubleSide, vertexShader: /* glsl */ `
#ifdef BONES
in float aBone; uniform mat4 uBones[BONES];
#endif
void main() { mat4 m = modelMatrix;
#ifdef USE_INSTANCING
m = m * instanceMatrix;
#endif
#ifdef BONES
m = m * uBones[int(aBone + 0.5)];
#endif
gl_Position = projectionMatrix * viewMatrix * m * vec4(position, 1.0); }`, fragmentShader: `out vec4 o; void main() { o = vec4(1.0); }`, uniforms: o.bones ? { uBones: { value: [] } } : {} });
export const FLAT = { plain: flatOf({}), bones: (n: number, of: THREE.ShaderMaterial) => { const m = flatOf({ bones: n }); m.uniforms.uBones = of.uniforms.uBones!; return m; } };

/** The far room: three colours from top to bottom, with a hint of painted unevenness. */
export const backdrop = (sky: [THREE.Color, THREE.Color, THREE.Color]) => new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3, side: THREE.BackSide, depthWrite: false, defines: handheld ? { PHONE: 1 } : {}, uniforms: { ...U, uA: { value: sky[0] }, uB: { value: sky[1] }, uC: { value: sky[2] } },
  vertexShader: `out vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }`,
  fragmentShader: /* glsl */ `precision highp sampler2DArray; layout(location = 0) out vec4 oCol; uniform vec3 uA, uB, uC, uFog; uniform float uExp; uniform sampler2DArray tCraft; in vec3 vD;
  void main() { vec3 d = normalize(vD); float n = texture(tCraft, vec3(atan(d.x, d.z) * 1.5, d.y * 1.2, 1.0)).b - 0.5; float h = d.y + n * 0.05; vec3 c = h > 0.12 ? mix(uB, uA, smoothstep(0.12, 0.85, h)) : mix(uC, uB, smoothstep(-0.12, 0.12, h)); c *= 1.0 + n * 0.25; c *= uExp;
  #ifdef PHONE
  c = mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, 0.84); c = clamp((c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0); oCol = vec4(sqrt(c) * (0.9 + 0.1 * sqrt(c)), 0.0);
  #else
  oCol = vec4(c, 900.0);
  #endif
  }`,
});

/* ---------- quality and passes ---------- */
export interface Quality { /** Real pixels per page pixel, at most. */ scale: number; samples: number; still: number; move: number; bloom: boolean; dof: boolean; /** Never more pixels than this. */ pixels: number }
const big = tablet ? 1.6 : 1;
export const QUALITY: Record<'low' | 'medium' | 'high', Quality> = handheld ? {
  low: { scale: 1.2, samples: 0, still: 1024, move: 0, bloom: false, dof: false, pixels: 0.40e6 * big }, medium: { scale: 1.6, samples: 2, still: 2048, move: 512, bloom: true, dof: false, pixels: 0.72e6 * big }, high: { scale: 2, samples: 4, still: 2048, move: 512, bloom: true, dof: false, pixels: 1.1e6 * big },
} : {
  low: { scale: 0.8, samples: 0, still: 2048, move: 512, bloom: false, dof: false, pixels: 2e6 }, medium: { scale: 1.25, samples: 4, still: 4096, move: 1024, bloom: true, dof: false, pixels: 4e6 }, high: { scale: 2, samples: 4, still: 4096, move: 2048, bloom: true, dof: true, pixels: 9e6 },
};
const depthMap = (n: number) => { const t = new THREE.WebGLRenderTarget(n, n, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); const d = new THREE.DepthTexture(n, n, handheld ? THREE.UnsignedShortType : THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; t.depthTexture = d; return t; };
const FINISH = /* glsl */ `
in vec2 vUv; out vec4 o; uniform sampler2D tC, tB, tB2, tD; uniform float uBloom, uDof, uFade, uTime, uEdge; uniform vec2 px, uFocus;
float grain(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + uTime) * 43758.5453) - 0.5; }
void main() {
  vec4 c = texture(tC, vUv); vec3 col = c.rgb; vec2 q = vUv - 0.5;
  #ifdef PHONE
  if (uBloom > 0.0) col += texture(tB, vUv).rgb * uBloom;
  col *= 1.0 - dot(q, q) * uEdge;
  #else
  if (uDof > 0.0) { vec4 b = texture(tD, vUv); float k = clamp((c.a - uFocus.x) / uFocus.y, 0.0, 1.0); k = max(k, b.a * 0.9 * step(c.a, uFocus.x)); col = mix(col, b.rgb, smoothstep(0.08, 0.6, k)); }
  if (uBloom > 0.0) col += (texture(tB, vUv).rgb * 0.6 + texture(tB2, vUv).rgb * 0.55) * uBloom;
  col *= 1.0 - dot(q, q) * uEdge; col = mix(vec3(dot(col, vec3(0.2126, 0.7152, 0.0722))), col, 0.84); col = clamp((col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14), 0.0, 1.0); col = pow(col, vec3(1.0 / 2.2)); col += grain(gl_FragCoord.xy) * 0.018;
  #endif
  o = vec4(col * (1.0 - uFade), 1.0);
}`;
export class Pipeline {
  readonly r: THREE.WebGLRenderer; q: Quality = QUALITY.medium; w = 1; h = 1; fade = 0; /** Where the depth blur starts and how long it takes to be full. */ focus = new THREE.Vector2(70, 260);
  private main: THREE.WebGLRenderTarget | null = null; private half: THREE.WebGLRenderTarget[] = []; private glow: THREE.WebGLRenderTarget[] = []; private still: THREE.WebGLRenderTarget | null = null; private move: THREE.WebGLRenderTarget | null = null; private none: THREE.DepthTexture;
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); private qs = new THREE.Scene(); private qc = new THREE.Camera(); readonly stillCam = new THREE.OrthographicCamera(); readonly moveCam = new THREE.OrthographicCamera();
  private down = quadMat(/* glsl */ `in vec2 vUv; out vec4 o; uniform sampler2D tC; uniform vec2 px, uFocus; void main() { vec4 s = vec4(0.0); float w = 0.0; for (int i = 0; i < 4; i++) { vec4 c = texture(tC, vUv + (vec2(float(i & 1), float(i >> 1)) - 0.5) * px); float k = clamp((c.a - uFocus.x) / uFocus.y, 0.0, 1.0), g = 0.05 + k; s += vec4(min(c.rgb, 12.0) * g, k * g); w += g; } o = s / w; }`, { tC: { value: null }, px: { value: new THREE.Vector2() }, uFocus: { value: this.focus } });
  // Blur of things out of focus: a golden spiral of points; sharp things in front do not bleed into it.
  private disc = quadMat(/* glsl */ `in vec2 vUv; out vec4 o; uniform sampler2D tC; uniform vec2 px; uniform float uR; void main() { vec4 c = texture(tC, vUv); vec3 s = c.rgb * 0.4; float w = 0.4, r = c.a * uR; float a = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5) * 6.28; for (int i = 0; i < 18; i++) { float f = sqrt((float(i) + 0.5) / 18.0) * uR; vec2 d = vec2(cos(a), sin(a)) * f; a += 2.399963; vec4 t = texture(tC, vUv + d * px); float k = smoothstep(f - 1.5, f + 0.5, t.a * uR) + 0.0001; k *= step(f, r + 1.0) + 0.02; s += t.rgb * k; w += k; } o = vec4(s / w, c.a); }`, { tC: { value: null }, px: { value: new THREE.Vector2() }, uR: { value: 9 } });
  private bright = quadMat(handheld ? /* glsl */ `in vec2 vUv; out vec4 o; uniform sampler2D tC; uniform vec2 px; void main() { vec3 s = vec3(0.0); for (int i = 0; i < 4; i++) { vec4 c = texture(tC, vUv + (vec2(float(i & 1), float(i >> 1)) - 0.5) * px * 2.0); s += c.rgb * c.a; } o = vec4(s * 0.25, 1.0); }` : /* glsl */ `in vec2 vUv; out vec4 o; uniform sampler2D tC; uniform vec2 px; void main() { vec3 s = vec3(0.0); for (int i = 0; i < 4; i++) { vec3 c = min(texture(tC, vUv + (vec2(float(i & 1), float(i >> 1)) - 0.5) * px * 2.0).rgb, 10.0); float l = max(c.r, max(c.g, c.b)); s += c * smoothstep(1.0, 2.4, l); } o = vec4(s * 0.25, 1.0); }`, { tC: { value: null }, px: { value: new THREE.Vector2() } });
  private blur = quadMat(/* glsl */ `in vec2 vUv; out vec4 o; uniform sampler2D tC; uniform vec2 d; void main() { vec4 s = texture(tC, vUv) * 0.227; s += (texture(tC, vUv + d * 1.385) + texture(tC, vUv - d * 1.385)) * 0.316; s += (texture(tC, vUv + d * 3.231) + texture(tC, vUv - d * 3.231)) * 0.0703; o = s; }`, { tC: { value: null }, d: { value: new THREE.Vector2() } });
  private end = quadMat((handheld ? '#define PHONE\n' : '') + FINISH, { tC: { value: null }, tB: { value: null }, tB2: { value: null }, tD: { value: null }, uBloom: { value: 0 }, uDof: { value: 0 }, uFade: { value: 0 }, uTime: U.uTime, uEdge: { value: 0.55 }, px: { value: new THREE.Vector2() }, uFocus: { value: this.focus } });

  constructor(canvas: HTMLCanvasElement) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, depth: false, powerPreference: handheld ? 'default' : 'high-performance' });
    this.r.outputColorSpace = THREE.LinearSRGBColorSpace; this.r.autoClear = false; this.r.info.autoReset = false; this.quad.frustumCulled = false; this.qs.add(this.quad);
    const d = depthMap(4); this.none = d.depthTexture!; this.r.setRenderTarget(d); this.r.setClearColor(0, 1); this.r.clear(); U.tStill.value = U.tMove.value = this.none; this.ready = this.patterns();
  }
  /** The patterns are drawn. */ readonly ready: Promise<void>;
  private async patterns() {
    const N = handheld ? 256 : 512, t = new THREE.WebGLArrayRenderTarget(N, N, LAYERS.length, { depthBuffer: false }), raw = new THREE.WebGLRenderTarget(N, N, { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), make = LAYERS.map((_, i) => quadMat(`#define LAYER ${i}\n${PATTERN}`, {})), n = quadMat(SLOPES, { tC: { value: raw.texture }, uN: { value: N } });
    t.texture.wrapS = t.texture.wrapT = THREE.RepeatWrapping; t.texture.magFilter = THREE.LinearFilter; t.texture.minFilter = THREE.LinearMipmapLinearFilter; t.texture.generateMipmaps = false; t.texture.anisotropy = handheld ? 2 : 8;
    // All of them are compiled side by side, which takes a fraction of the time.
    const all = new THREE.Scene(); for (const q of [...make, n]) { const x = new THREE.Mesh(this.quad.geometry, q); x.frustumCulled = false; all.add(x); } await this.r.compileAsync(all, this.qc).catch(() => {});
    for (let i = 0; i < LAYERS.length; i++) { if (i === LAYERS.length - 1) t.texture.generateMipmaps = true; this.quad.material = make[i]!; this.r.setRenderTarget(raw); this.r.render(this.qs, this.qc); this.quad.material = n; this.r.setRenderTarget(t, i); this.r.render(this.qs, this.qc); } this.r.setRenderTarget(null); make.forEach((m) => m.dispose()); n.dispose(); raw.dispose(); U.tCraft.value = t.texture;
  }
  look(l: Look) {
    U.uSun.value.set(...l.sun.dir).normalize(); lin(l.sun.color, U.uSunC.value).multiplyScalar(l.sun.power); lin(l.above, U.uAbove.value).multiplyScalar(l.soft); lin(l.below, U.uBelow.value).multiplyScalar(l.soft); lin(l.fog.color, U.uFog.value); U.uFogR.value.set(l.fog.near, l.fog.far); U.uExp.value = 0.56 * (l.exposure ?? 1);
  }
  size(cssW: number, cssH: number, q: Quality) {
    const s = Math.max(0.5, Math.min(q.scale, Math.max(1, devicePixelRatio) * (q.scale < 1 ? q.scale : 1), Math.sqrt(q.pixels / (cssW * cssH)))), w = Math.max(2, Math.round(cssW * s)), h = Math.max(2, Math.round(cssH * s)); if (w === this.w && h === this.h && q === this.q && this.main) return;
    const same = q === this.q && this.still; this.q = q; this.w = w; this.h = h; this.r.setPixelRatio(1); this.r.setSize(w, h, false); this.main?.dispose(); [...this.half, ...this.glow].forEach((t) => t.dispose()); this.half = []; this.glow = [];
    const type = handheld ? THREE.UnsignedByteType : THREE.HalfFloatType, T = (a: number, b: number, o: object = {}) => new THREE.WebGLRenderTarget(Math.max(2, a), Math.max(2, b), { type, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, ...o });
    this.main = T(w, h, { depthBuffer: true, samples: q.samples }); if (q.dof) this.half = [T(w >> 1, h >> 1), T(w >> 1, h >> 1)]; if (q.bloom) { this.glow = [T(w >> 2, h >> 2), T(w >> 2, h >> 2)]; if (!handheld) this.glow.push(T(w >> 4, h >> 4), T(w >> 4, h >> 4)); }
    if (!same) { this.still?.dispose(); this.move?.dispose(); this.still = q.still ? depthMap(q.still) : null; this.move = q.move ? depthMap(q.move) : null; for (const m of [this.still, this.move]) if (m) { this.r.setRenderTarget(m); this.r.clear(true, true, false); } this.r.setRenderTarget(null); U.uShPx.value.set(1 / (q.still || 1), 1 / (q.move || 1)); U.uStillOn.value = 0; U.uMoveOn.value = 0; U.tStill.value = this.still?.depthTexture ?? this.none; U.tMove.value = this.move?.depthTexture ?? this.none; this.stale = true; }
  }
  /** The shadows of the room have to be drawn again. */ stale = true;
  /** Draws the shadows of everything that never moves, once. box: what the light has to cover. */
  drawStill(scene: THREE.Object3D, box: THREE.Box3) {
    this.stale = false; if (!this.still) return; const c = this.stillCam, mid = box.getCenter(V3()), v = V3(); c.position.copy(mid).addScaledVector(U.uSun.value, 600); c.up.set(0, 1, 0); if (Math.abs(U.uSun.value.y) > 0.98) c.up.set(0, 0, 1); c.lookAt(mid); c.updateMatrixWorld(true); const inv = c.matrixWorldInverse, b = new THREE.Box3();
    for (let i = 0; i < 8; i++) b.expandByPoint(v.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).applyMatrix4(inv));
    c.left = b.min.x; c.right = b.max.x; c.bottom = b.min.y; c.top = b.max.y; c.near = Math.max(1, -b.max.z - 60); c.far = -b.min.z + 5; c.updateProjectionMatrix(); this.depth(scene, c, this.still, FLAT.plain); U.uStill.value.multiplyMatrices(c.projectionMatrix, inv); U.uStillOn.value = 1;
  }
  /** Shadows of moving things, around the place the camera looks at. */
  drawMove(scene: THREE.Object3D, at: THREE.Vector3, r: number) {
    if (!this.move) return; const c = this.moveCam; c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = 120; c.position.copy(at).addScaledVector(U.uSun.value, 60); c.up.set(0, 1, 0); if (Math.abs(U.uSun.value.y) > 0.98) c.up.set(0, 0, 1); c.lookAt(at); c.updateProjectionMatrix(); c.updateMatrixWorld(true);
    this.depth(scene, c, this.move, null); U.uMove.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); U.uMoveOn.value = 1;
  }
  private depth(scene: THREE.Object3D, cam: THREE.Camera, to: THREE.WebGLRenderTarget, all: THREE.Material | null) {
    const swap: [THREE.Mesh, THREE.Material | THREE.Material[], THREE.BufferGeometry][] = [], hide: THREE.Object3D[] = []; scene.traverseVisible((o) => { const m = o as THREE.Mesh; if (m.userData.skip) hide.push(m); else if (m.isMesh) { swap.push([m, m.material, m.geometry]); if (m.userData.shade) m.geometry = m.userData.shade as THREE.BufferGeometry; m.material = all && !(m.userData.flat as THREE.Material | undefined) ? all : (m.userData.flat as THREE.Material | undefined) ?? FLAT.plain; } });
    U.uStillOn.value = to === this.still ? 0 : U.uStillOn.value; for (const o of hide) o.visible = false; this.r.setRenderTarget(to); this.r.clear(true, true, false); this.r.render(scene, cam); for (const [m, a, g] of swap) { m.material = a; m.geometry = g; } for (const o of hide) o.visible = true;
  }
  private run(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.qs, this.qc); }
  private soften(a: THREE.WebGLRenderTarget, b: THREE.WebGLRenderTarget, times: number) { for (let i = 0; i < times; i++) for (const [from, to, x, y] of [[a, b, 1, 0], [b, a, 0, 1]] as const) { this.blur.uniforms.tC!.value = from.texture; (this.blur.uniforms.d!.value as THREE.Vector2).set(x / a.width, y / a.height).multiplyScalar(1 + i); this.run(this.blur, to); } }
  render(scene: THREE.Scene, cam: THREE.Camera, to: THREE.WebGLRenderTarget | null = null) {
    const m = this.main!, e = this.end.uniforms; this.r.setRenderTarget(m); this.r.setClearColor(0x000000, handheld ? 0 : 1); this.r.clear(true, true, false); this.r.render(scene, cam);
    if (this.q.dof) { this.down.uniforms.tC!.value = m.texture; (this.down.uniforms.px!.value as THREE.Vector2).set(1 / m.width, 1 / m.height); this.run(this.down, this.half[0]!); this.disc.uniforms.tC!.value = this.half[0]!.texture; (this.disc.uniforms.px!.value as THREE.Vector2).set(1 / this.half[0]!.width, 1 / this.half[0]!.height); this.disc.uniforms.uR!.value = Math.max(3, this.h / 200); this.run(this.disc, this.half[1]!); e.tD!.value = this.half[1]!.texture; }
    if (this.q.bloom) { const [a, b, c, d] = this.glow; this.bright.uniforms.tC!.value = m.texture; (this.bright.uniforms.px!.value as THREE.Vector2).set(1 / m.width, 1 / m.height); this.run(this.bright, a!); this.soften(a!, b!, 1); e.tB!.value = a!.texture; if (c) { this.blur.uniforms.tC!.value = a!.texture; (this.blur.uniforms.d!.value as THREE.Vector2).set(1.5 / a!.width, 0); this.run(this.blur, c); this.soften(c, d!, 2); e.tB2!.value = c.texture; } }
    e.tC!.value = m.texture; e.uBloom!.value = this.q.bloom ? (handheld ? 0.8 : 0.75) : 0; e.uDof!.value = this.q.dof ? 1 : 0; e.uFade!.value = this.fade; this.run(this.end, to);
  }
}
