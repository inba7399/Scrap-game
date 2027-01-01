/** The patterns in the materials (scratches of the plastic, flakes of the lacquer, wood, carpet ...) and the small picture of the room that shiny things mirror.
 *  All of it is drawn on the graphics card at the start, so nothing has to be downloaded. */
import * as THREE from 'three';
import { handheld } from '../../device.ts';
import type { Color, Room } from './api.ts';
import { KINDS } from './kinds.ts';

THREE.ColorManagement.enabled = false;
export const LAYERS = ['plain', 'track', 'flake', 'metal', 'rubber', 'wood', 'floor', 'concrete', 'wall', 'card', 'paper', 'cloth', 'plush', 'leaf', 'stone', 'carpet'] as const;
/** Per kind: repeats per unit, bump, roughness, metal | sheen, wrap (soft light around edges), glow, coat (a second, clear skin) | layer. A metre is 40 units. */
export const MAKE: Record<(typeof KINDS)[number], [number, number, number, number, number, number, number, number, (typeof LAYERS)[number]]> = {
  track: [0.1, 0.5, 0.34, 0, 0, 0.14, 0.05, 0, 'track'], plastic: [0.2, 0.15, 0.3, 0, 0, 0.1, 0, 0, 'plain'], lacquer: [1.6, 0.55, 0.36, 0.72, 0, 0.05, 0, 1, 'flake'], gloss: [0.3, 0.1, 0.2, 0, 0, 0.05, 0, 0.5, 'plain'],
  chrome: [0.5, 0.12, 0.05, 1, 0, 0, 0, 0, 'plain'], metal: [0.25, 0.4, 0.36, 0.9, 0, 0, 0, 0, 'metal'], dark: [0.4, 0.2, 0.42, 0, 0, 0.05, 0, 0, 'plain'], rubber: [0.7, 0.16, 0.4, 0, 0, 0.05, 0, 0, 'rubber'],
  glass: [0.3, 0.03, 0.03, 0, 0, 0.1, 0, 1, 'plain'], glow: [0.25, 0, 0.5, 0, 0, 0.5, 1, 0, 'plain'], screen: [1, 0, 0.12, 0, 0, 0.3, 0.9, 0.6, 'plain'],
  wood: [0.12, 0.5, 0.42, 0, 0, 0.05, 0, 0, 'wood'], floor: [1 / 24, 0.6, 0.34, 0, 0, 0.03, 0, 0, 'floor'], carpet: [0.11, 1.1, 0.95, 0, 0.35, 0.3, 0, 0, 'carpet'], concrete: [1 / 40, 0.7, 0.62, 0, 0, 0.05, 0, 0, 'concrete'],
  wall: [1 / 16, 0.35, 0.82, 0, 0, 0.1, 0, 0, 'wall'], card: [0.14, 0.5, 0.82, 0, 0.05, 0.12, 0, 0, 'card'], paper: [0.12, 0.25, 0.6, 0, 0.05, 0.25, 0, 0, 'paper'], cloth: [0.34, 0.9, 0.9, 0, 0.35, 0.22, 0, 0, 'cloth'],
  plush: [0.3, 1.1, 0.95, 0, 0.6, 0.4, 0, 0, 'plush'], leaf: [0.25, 0.6, 0.42, 0, 0.1, 0.45, 0, 0, 'leaf'], stone: [0.1, 0.1, 0.16, 0, 0, 0.08, 0, 0, 'stone'], run: [1, 0, 0.3, 0, 0, 0.5, 1, 0, 'plain'], jelly: [0.3, 0.1, 0.05, 0, 0, 0.5, 0.09, 1, 'plain'],
};
/** '#rrggbb' (as seen on a screen) to light. */
export const lin = (c: Color, to = new THREE.Color()) => { if (typeof c === 'string') to.setStyle(c, THREE.LinearSRGBColorSpace); else to.setRGB(c[0], c[1], c[2]); return to.setRGB(to.r ** 2.2, to.g ** 2.2, to.b ** 2.2); };
const QUAD_V = /* glsl */ `out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
export const quadMat = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>, blending: THREE.Blending = THREE.NoBlending) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: QUAD_V, fragmentShader, uniforms, depthTest: false, depthWrite: false, blending });

/** Noise for every shader that draws a picture. */
export const NOISE = /* glsl */ `
float h1(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
vec2 h2(vec2 p) { return vec2(h1(p), h1(p + 71.7)); }
// Smooth noise that repeats after "per" cells.
float vn(vec2 p, vec2 per) { vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); vec2 a = mod(i, per), b = mod(i + 1.0, per); return mix(mix(h1(a), h1(vec2(b.x, a.y)), f.x), mix(h1(vec2(a.x, b.y)), h1(b), f.x), f.y); }
float fbm(vec2 p, float n) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * vn(p * n, vec2(n)); n *= 2.0; a *= 0.5; } return s / 0.9375; }
vec2 cell(vec2 p, float n) { p *= n; vec2 i = floor(p), f = p - i; float d1 = 9.0, d2 = 9.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), q = g + h2(mod(i + g, n)) * 0.9 - f; float d = dot(q, q); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } return sqrt(vec2(d1, d2)); }
float line(float x, float w) { x = abs(fract(x) - 0.5) * 2.0; return smoothstep(1.0 - w, 1.0, x); }
`;
const PATTERN = /* glsl */ `
precision highp float; in vec2 vUv; out vec4 o;${NOISE}
// height, brightness (0.5 = as it is), gloss (0.5 = as it is)
vec3 look(vec2 p) {
  float h = 0.5, a = 0.5, g = 0.5;
  #if LAYER == 0
  { float n = fbm(p, 6.0), s = smoothstep(0.55, 0.75, fbm(p + 0.7, 7.0)), t = smoothstep(0.80, 0.96, vn(p * vec2(5.0, 170.0), vec2(5.0, 170.0))); h = 0.5 + n * 0.12 - t * 0.03; a = 0.5 + (fbm(p + 0.2, 4.0) - 0.5) * 0.03; g = 0.5 - s * 0.05 - t * 0.04; }
  #elif LAYER == 1 // moulded plastic, smooth, with fine scratches from many wheels along x
  { float fine = vn(p * vec2(2.0, 90.0), vec2(2.0, 90.0)) * 0.5 + vn(p * vec2(3.0, 190.0) + 5.0, vec2(3.0, 190.0)) * 0.5, broad = vn(p * vec2(1.0, 5.0), vec2(1.0, 5.0)) * 0.65 + vn(p * vec2(2.0, 13.0) + 3.0, vec2(2.0, 13.0)) * 0.35, cut = smoothstep(0.93, 0.99, vn(p * vec2(5.0, 210.0) + 9.0, vec2(5.0, 210.0))), smear = fbm(p + 0.4, 3.0);
    h = 0.5 + (fine - 0.5) * 0.035 + (broad - 0.5) * 0.035 - cut * 0.07; a = 0.5 + (fine - 0.5) * 0.018 + (broad - 0.5) * 0.03 + cut * 0.035 + (smear - 0.5) * 0.04; g = 0.5 + (broad - 0.5) * 0.16 - (fine - 0.5) * 0.06 - cut * 0.10 + (smear - 0.5) * 0.16; }
  #elif LAYER == 2 // flakes: every cell is a tiny mirror with its own slope
  { float n = 72.0; vec2 q = p * n, i = mod(floor(q), n), f = fract(q) - 0.5; float r = h1(i + 3.0), b = r * 6.283, k = h1(i + 17.0); h = 0.5 + dot(f, vec2(cos(b), sin(b))) * k * k * 0.05; a = 0.5 + (h1(i + 31.0) - 0.5) * 0.18 * k; g = 0.5; }
  #elif LAYER == 3
  { float s = 0.0; for (int i = 0; i < 3; i++) { float k = 60.0 + 50.0 * float(i); s += smoothstep(0.84, 1.0, vn(p * vec2(3.0 + float(i), k) + float(i) * 7.0, vec2(3.0 + float(i), k))); } float n = fbm(p, 4.0), f = vn(p * vec2(4.0, 190.0), vec2(4.0, 190.0)); h = 0.5 - s * 0.08 + n * 0.08 + f * 0.05; a = 0.5 + (n - 0.5) * 0.14 + s * 0.03 + (f - 0.5) * 0.05; g = 0.5 - (n - 0.45) * 0.45 - s * 0.06; }
  #elif LAYER == 4
  { float s = vn(p * 90.0, vec2(90.0)), n = fbm(p, 5.0); h = s * 0.4 + n * 0.2; a = 0.5 + (n - 0.5) * 0.2 + (s - 0.5) * 0.06; g = 0.5 - (n - 0.5) * 0.3; }
  #elif LAYER == 5
  { float w = vn(p * vec2(1.0, 4.0) + 0.1, vec2(1.0, 4.0)) * 0.65 + vn(p * vec2(2.0, 9.0) + 3.0, vec2(2.0, 9.0)) * 0.35, r = fract(p.y * 5.0 + w * 1.5 + sin(p.x * 6.28318) * 0.04), ring = smoothstep(0.0, 0.75, r) * smoothstep(1.0, 0.8, r), pore = vn(p * vec2(10.0, 210.0), vec2(10.0, 210.0)), fib = vn(p * vec2(4.0, 90.0) + 9.0, vec2(4.0, 90.0));
    h = 0.5 + ring * 0.05 - smoothstep(0.76, 0.95, pore) * 0.14 + fib * 0.05; a = 0.5 + (ring - 0.45) * 0.14 + (fib - 0.5) * 0.11 - smoothstep(0.72, 0.95, pore) * 0.09 + (w - 0.5) * 0.12; g = 0.5 + (w - 0.5) * 0.15 - smoothstep(0.76, 0.95, pore) * 0.1; }
  #elif LAYER == 6
  { float b = p.y * 6.0, i = floor(b), e = p.x + h1(vec2(i, 3.0)) * 0.8, j = floor(e * 2.0), id = h1(vec2(i, mod(j, 2.0) + 8.0)), w = vn(vec2(p.x * 3.0, p.y * 9.0), vec2(3.0, 9.0)), pore = vn(p * vec2(14.0, 240.0), vec2(14.0, 240.0)), fib = vn(vec2(p.x * 6.0, p.y * 110.0) + 4.0, vec2(6.0, 110.0)), r = fract(fract(b) * 2.3 + w * 1.4 + id * 3.0 + sin(p.x * 6.28318 + id * 9.0) * 0.16), ring = smoothstep(0.0, 0.7, r) * smoothstep(1.0, 0.82, r);
    float gap = max(line(b + 0.5, 0.035), line(e * 2.0 + 0.5, 0.010)), scr = smoothstep(0.90, 0.98, vn(vec2(p.x * 9.0 + p.y * 3.0, p.y * 150.0), vec2(9.0, 150.0))); h = 0.6 - gap * 0.45 + fib * 0.05 - smoothstep(0.75, 0.95, pore) * 0.06; a = 0.5 + (id - 0.5) * 0.16 + (fib - 0.5) * 0.10 + (ring - 0.45) * 0.10 + (w - 0.5) * 0.08 - gap * 0.28 + scr * 0.03; g = 0.5 - gap * 0.4 + (id - 0.5) * 0.08 - scr * 0.12 + (fbm(p, 5.0) - 0.5) * 0.22; }
  #elif LAYER == 7 // floated concrete: clouds, oil, hair cracks
  { float n = fbm(p, 4.0), m = fbm(p + 0.37, 11.0), s = vn(p * 150.0, vec2(150.0)), oil = smoothstep(0.60, 0.72, fbm(p + 0.15, 3.0) * 0.72 + m * 0.28), wash = smoothstep(0.55, 0.60, fbm(p + 0.6, 5.0)) * smoothstep(0.68, 0.60, fbm(p + 0.6, 5.0)); vec2 c = cell(p + vec2(fbm(p, 9.0), fbm(p + 0.5, 9.0)) * 0.16, 2.0); float crack = smoothstep(0.011, 0.0, c.y - c.x) * smoothstep(0.52, 0.62, vn(p * 5.0, vec2(5.0))), pit = smoothstep(0.90, 0.97, s);
    h = 0.5 + m * 0.10 + s * 0.05 - crack * 0.25 - pit * 0.10; a = 0.5 + (n - 0.5) * 0.13 + (m - 0.5) * 0.07 + (s - 0.5) * 0.03 - oil * 0.08 - wash * 0.03 - crack * 0.12 - pit * 0.05; g = 0.5 + oil * 0.30 + (n - 0.5) * 0.25 - crack * 0.2; }
  #elif LAYER == 8 // painted with a roller
  { float n = vn(p * 64.0, vec2(64.0)) * 0.6 + vn(p * 130.0, vec2(130.0)) * 0.4, w = fbm(p, 4.0); h = 0.5 + n * 0.16; a = 0.5 + (w - 0.5) * 0.06 + (n - 0.5) * 0.02; g = 0.5 + (n - 0.5) * 0.1; }
  #elif LAYER == 9
  { float f = 0.5 + 0.5 * sin(p.y * 6.28318 * 26.0 + (vn(p * vec2(6.0, 12.0), vec2(6.0, 12.0)) - 0.5) * 1.2), n = fbm(p, 6.0), s = vn(p * vec2(40.0, 120.0), vec2(40.0, 120.0)), q = vn(p * 95.0, vec2(95.0)); h = f * 0.10 + n * 0.14 + s * 0.05 + q * 0.06; a = 0.5 + (n - 0.5) * 0.12 + (s - 0.5) * 0.04 + (f - 0.5) * 0.05 - smoothstep(0.82, 0.90, q) * 0.04; }
  #elif LAYER == 10
  { float n = fbm(p, 9.0), s = vn(p * vec2(140.0, 60.0), vec2(140.0, 60.0)); h = 0.5 + n * 0.10 + s * 0.04; a = 0.5 + (n - 0.5) * 0.07 + (s - 0.5) * 0.03; }
  #elif LAYER == 11
  { vec2 q = p * 44.0, f = fract(q) - 0.5; float over = mod(floor(q.x) + floor(q.y), 2.0), u = 1.0 - abs(f.y) * 1.7, v = 1.0 - abs(f.x) * 1.7; h = (over > 0.5 ? u * (0.75 + 0.25 * cos(f.x * 3.14)) : v * (0.75 + 0.25 * cos(f.y * 3.14))) * 0.5 + fbm(p, 4.0) * 0.3; float n = h1(vec2(floor(over > 0.5 ? q.y : q.x), over + 3.0)), m = vn(p * 130.0, vec2(130.0)); a = 0.5 + (h - 0.45) * 0.24 + (n - 0.5) * 0.10 + (m - 0.5) * 0.06; }
  #elif LAYER == 12
  { float n = fbm(p, 5.0); vec2 w = vec2(vn(p * 7.0, vec2(7.0)), vn(p * 7.0 + 3.0, vec2(7.0))) * 0.10; float s = vn((p + w) * vec2(64.0), vec2(64.0)), t = vn((p + w.yx) * vec2(110.0), vec2(110.0)); h = s * 0.5 + t * 0.3 + n * 0.3; a = 0.5 + (h - 0.55) * 0.42; }
  #elif LAYER == 13
  { float n = fbm(p, 6.0), v = abs(fract(p.x * 6.0 + abs(fract(p.y * 2.0) - 0.5) * 2.0) - 0.5) * 2.0, r = smoothstep(0.88, 1.0, v); h = 0.5 + n * 0.12 - r * 0.10; a = 0.5 + (n - 0.5) * 0.20 + r * 0.06; g = 0.5 + (n - 0.5) * 0.1; }
  #elif LAYER == 14
  { float n = fbm(p, 5.0), s = smoothstep(0.84, 0.92, vn(p * 60.0, vec2(60.0))); h = 0.5 + n * 0.06; a = 0.5 + (n - 0.5) * 0.05 - s * 0.03; g = 0.5 + (n - 0.5) * 0.12; }
  #else // loops of a carpet
  { vec2 c = cell(p, 60.0); float n = fbm(p, 6.0), m = vn(p * 150.0, vec2(150.0)); h = (1.0 - c.x) * 0.5 + m * 0.2; a = 0.5 + (0.5 - c.x) * 0.28 + (n - 0.5) * 0.18 + (m - 0.5) * 0.10; }
  #endif
  return vec3(h, a, g);
}
void main() { vec3 c = look(vUv); float h = clamp(c.x * 0.5, 0.0, 0.9999) * 255.0; o = vec4(floor(h) / 255.0, fract(h), clamp(c.y, 0.0, 1.0), clamp(c.z, 0.0, 1.0)); }`;
/** Second step: slopes from the heights. Working every pattern out once per point keeps the start quick. */
const SLOPES = /* glsl */ `precision highp float; out vec4 o; uniform sampler2D tC; uniform int uN;
float H(ivec2 p) { vec4 t = texelFetch(tC, (p + uN) % uN, 0); return (t.r + t.g / 255.0) * 2.0; }
void main() { ivec2 p = ivec2(gl_FragCoord.xy); vec2 n = -vec2(H(p + ivec2(1, 0)) - H(p - ivec2(1, 0)), H(p + ivec2(0, 1)) - H(p - ivec2(0, 1))) * float(uN) / 60.0; n /= sqrt(1.0 + dot(n, n)); o = vec4(n * 0.5 + 0.5, texelFetch(tC, p, 0).ba); }`;

const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(), qc = new THREE.Camera(); quad.frustumCulled = false; qs.add(quad);
/** Draws one shader over a whole picture. */
export function paint(r: THREE.WebGLRenderer, m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null, layer = 0) { quad.material = m; r.setRenderTarget(to, layer); r.render(qs, qc); }
export async function patterns(r: THREE.WebGLRenderer): Promise<THREE.Texture> {
  const N = handheld ? 256 : 512, t = new THREE.WebGLArrayRenderTarget(N, N, LAYERS.length, { depthBuffer: false }), raw = new THREE.WebGLRenderTarget(N, N, { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), make = LAYERS.map((_, i) => quadMat(`#define LAYER ${i}\n${PATTERN}`, {})), n = quadMat(SLOPES, { tC: { value: raw.texture }, uN: { value: N } });
  t.texture.wrapS = t.texture.wrapT = THREE.RepeatWrapping; t.texture.magFilter = THREE.LinearFilter; t.texture.minFilter = THREE.LinearMipmapLinearFilter; t.texture.generateMipmaps = false; t.texture.anisotropy = handheld ? 2 : 8;
  // All of them are compiled side by side, which takes a fraction of the time.
  const all = new THREE.Scene(); for (const q of [...make, n]) { const x = new THREE.Mesh(quad.geometry, q); x.frustumCulled = false; all.add(x); } await r.compileAsync(all, qc).catch(() => {});
  for (let i = 0; i < LAYERS.length; i++) { if (i === LAYERS.length - 1) t.texture.generateMipmaps = true; paint(r, make[i]!, raw); paint(r, n, t, i); } r.setRenderTarget(null); make.forEach((m) => m.dispose()); n.dispose(); raw.dispose(); return t.texture;
}

/** Bright shapes printed on the carpet of the arcade: triangles, rings, squiggles in neon colours on dark violet. One tile is 90 units. */
export function carpet(): THREE.Texture {
  const N = handheld ? 512 : 1024, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d')!; x.fillStyle = '#19142b'; x.fillRect(0, 0, N, N); let s = 11; const R = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, K = N / 1024, C = ['#2f7f86', '#b5406f', '#c58b2f', '#4b57b8', '#7b3fa5', '#2f9a78', '#b8503c', '#3f78c4'];
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${R() < 0.5 ? '60,50,96' : '8,6,18'},0.35)`; x.fillRect(R() * N, R() * N, 3 * K, 3 * K); }
  // Evenly spread, and drawn again beyond each border so that the tile repeats.
  const G = 9, at: [number, number, () => void][] = []; for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) {
    const px = ((i + 0.25 + R() * 0.5) / G) * N, py = ((j + 0.25 + R() * 0.5) / G) * N, col = C[Math.floor(R() * C.length)]!, col2 = C[Math.floor(R() * C.length)]!, a = R() * 6.28, z = (20 + R() * 26) * K, kind = Math.floor(R() * 7);
    at.push([px, py, () => { x.rotate(a); x.lineWidth = 5 * K; x.lineJoin = 'round'; x.lineCap = 'round'; x.strokeStyle = col; x.fillStyle = col2; x.beginPath();
      if (kind === 0) { x.moveTo(-z, z * 0.8); x.lineTo(z, z * 0.8); x.lineTo(0, -z); x.closePath(); x.stroke(); } else if (kind === 1) { x.moveTo(-z, z * 0.5); x.lineTo(z * 0.8, z * 0.7); x.lineTo(z * 0.2, -z * 0.8); x.closePath(); x.fill(); } else if (kind === 2) { x.arc(0, 0, z * 0.7, 0, 7); x.stroke(); x.beginPath(); x.arc(0, 0, z * 0.3, 0, 7); x.fill(); }
      else if (kind === 3) { for (let q = 0; q <= 24; q++) { const u = (q / 24) * 2 - 1; x[q ? 'lineTo' : 'moveTo'](u * z * 1.4, Math.sin(u * 9) * z * 0.3); } x.stroke(); } else if (kind === 4) { x.rect(-z * 0.8, -z * 0.5, z * 1.6, z); x.fill(); x.beginPath(); x.rect(-z * 0.55, -z * 0.8, z * 1.6, z); x.stroke(); } else if (kind === 5) { for (let q = 0; q < 3; q++) { x.moveTo(-z + q * z * 0.6, -z * 0.5); x.lineTo(-z * 0.4 + q * z * 0.6, 0); x.lineTo(-z + q * z * 0.6, z * 0.5); } x.stroke(); } else { x.ellipse(0, 0, z, z * 0.55, 0, 0, 7); x.fill(); } }]);
  }
  for (const [px, py, f] of at) for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { if (px + ox < -60 * K || px + ox > N + 60 * K || py + oy < -60 * K || py + oy > N + 60 * K) continue; x.save(); x.translate(px + ox, py + oy); x.globalAlpha = 0.8; f(); x.restore(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = handheld ? 2 : 8; return t;
}

/* ---------- the room in a ball ---------- */
/** Layers of the room's picture, from sharp to completely soft. The last one is the light that falls on a matt thing from that side. */
export const ROOMS = 6, SHINES = 14;
/** Direction to a place in the picture (an octahedron unfolded, straight up is the middle). */
export const OCT = /* glsl */ `vec2 oct(vec3 d) { d /= abs(d.x) + abs(d.y) + abs(d.z); vec2 p = d.xz; if (d.y < 0.0) p = (1.0 - abs(p.yx)) * vec2(p.x >= 0.0 ? 1.0 : -1.0, p.y >= 0.0 ? 1.0 : -1.0); return p * 0.5 + 0.5; }`;
const ROOM = /* glsl */ `
precision highp float; in vec2 vUv; out vec4 o; uniform vec3 uLo, uHi, uC, uFloor, uWall, uTop, uStuff; uniform float uStuffH, uRough; uniform int uN, uLast; uniform vec4 uA[${SHINES}], uB[${SHINES}]; uniform vec3 uCol[${SHINES}];${NOISE}
vec3 un(vec2 p) { p = p * 2.0 - 1.0; vec3 d = vec3(p.x, 1.0 - abs(p.x) - abs(p.y), p.y); if (d.y < 0.0) d.xz = (1.0 - abs(d.zx)) * vec2(d.x >= 0.0 ? 1.0 : -1.0, d.z >= 0.0 ? 1.0 : -1.0); return normalize(d); }
vec3 see(vec3 d) {
  vec3 a = (uLo - uC) / d, b = (uHi - uC) / d, m = max(a, b); float t = min(m.x, min(m.y, m.z)); vec3 p = uC + d * t, s = (p - uLo) / (uHi - uLo); int face = t == m.y ? (d.y > 0.0 ? 4 : 5) : t == m.x ? (d.x > 0.0 ? 1 : 0) : (d.z > 0.0 ? 3 : 2);
  vec3 c; if (face == 5) { c = uFloor * (0.75 + 0.5 * vn(p.xz * 0.05, vec2(512.0))); } else if (face == 4) c = uTop; else {
    float w = face < 2 ? p.z : p.x, h = p.y - uLo.y; c = uWall * (0.78 + 0.3 * s.y);
    if (uStuffH > 0.0) { float id = floor(w / 26.0 + float(face) * 7.0), top = uStuffH * (0.35 + 0.65 * h1(vec2(id, float(face) + 2.0))); c = mix(c, uStuff * (0.5 + h1(vec2(id, floor(h / 11.0) + float(face))) * 1.1), smoothstep(2.0, 0.0, h - top)); }
  }
  vec3 e = min(s, 1.0 - s); float corner = face > 3 ? min(e.x, e.z) : min(e.y, face < 2 ? e.z : e.x); c *= 0.62 + 0.38 * smoothstep(0.0, 0.16, corner);
  for (int i = 0; i < uN; i++) { if (int(uB[i].x) != face) continue; vec2 q = face > 3 ? p.xz : face < 2 ? p.zy : p.xy; q = abs(q - uA[i].xy) - uA[i].zw; float f = uB[i].y * (1.0 + uRough * 4.0); c = mix(c, uCol[i], smoothstep(f, 0.0, q.x) * smoothstep(f, 0.0, q.y)); vec2 g = max(q, 0.0); c += uCol[i] * 0.05 * exp(-length(g) / (uA[i].z + uA[i].w + 4.0) * 2.5); }
  return c;
}
void main() {
  vec3 n = un(vUv), s = vec3(0.0); float w = 0.0; vec3 x = normalize(abs(n.y) < 0.9 ? cross(n, vec3(0.0, 1.0, 0.0)) : cross(n, vec3(1.0, 0.0, 0.0))), y = cross(x, n); float a = uRough * uRough;
  if (uRough < 0.01) { s = see(n); w = 1.0; } else for (int i = 0; i < 96; i++) { float u = (float(i) + 0.5) / 96.0, f = float(i) * 2.399963, c = uLast == 1 ? sqrt(1.0 - u) : sqrt((1.0 - u) / (1.0 + (a * a - 1.0) * u)), r = sqrt(1.0 - c * c); vec3 h = x * cos(f) * r + y * sin(f) * r + n * c, d = uLast == 1 ? h : reflect(-n, h); float k = uLast == 1 ? 1.0 : dot(n, d); if (k <= 0.0) continue; s += see(d) * k; w += k; }
  o = vec4(sqrt(clamp(s / w / 10.0, 0.0, 1.0)), 1.0);
}`;
export class RoomPicture {
  readonly target: THREE.WebGLArrayRenderTarget; private m = quadMat(ROOM, { uLo: { value: new THREE.Vector3() }, uHi: { value: new THREE.Vector3() }, uC: { value: new THREE.Vector3() }, uFloor: { value: new THREE.Color() }, uWall: { value: new THREE.Color() }, uTop: { value: new THREE.Color() }, uStuff: { value: new THREE.Color() }, uStuffH: { value: 0 }, uRough: { value: 0 }, uN: { value: 0 }, uLast: { value: 0 }, uA: { value: Array.from({ length: SHINES }, () => new THREE.Vector4()) }, uB: { value: Array.from({ length: SHINES }, () => new THREE.Vector4()) }, uCol: { value: Array.from({ length: SHINES }, () => new THREE.Color()) } });
  constructor() { const N = handheld ? 128 : 256; this.target = new THREE.WebGLArrayRenderTarget(N, N, ROOMS, { depthBuffer: false }); const t = this.target.texture; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; }
  /** light: how bright a white wall of this room is. */
  draw(r: THREE.WebGLRenderer, q: Room, light: THREE.Color, mid: THREE.Vector3) {
    const u = this.m.uniforms, by = (c: Color) => lin(c).multiply(light); (u.uLo!.value as THREE.Vector3).set(q.x[0], q.y[0], q.z[0]); (u.uHi!.value as THREE.Vector3).set(q.x[1], q.y[1], q.z[1]); (u.uC!.value as THREE.Vector3).copy(mid); u.uFloor!.value = by(q.floor); u.uWall!.value = by(q.wall); u.uTop!.value = by(q.ceiling); u.uStuff!.value = by(q.stuff?.color ?? q.wall); u.uStuffH!.value = q.stuff?.height ?? 0;
    const L = q.lights.slice(0, SHINES); u.uN!.value = L.length; L.forEach((l, i) => { (u.uA!.value as THREE.Vector4[])[i]!.set(l.at[0], l.at[1], l.size[0] / 2, l.size[1] / 2); (u.uB!.value as THREE.Vector4[])[i]!.set(['-x', '+x', '-z', '+z', 'top'].indexOf(l.on), l.soft ?? 2, 0, 0); (u.uCol!.value as THREE.Color[])[i]!.copy(lin(l.color)).multiplyScalar(l.power); });
    for (let i = 0; i < ROOMS; i++) { u.uRough!.value = (i / (ROOMS - 1)) ** 1.5; u.uLast!.value = i === ROOMS - 1 ? 1 : 0; paint(r, this.m, this.target, i); } r.setRenderTarget(null);
  }
}
