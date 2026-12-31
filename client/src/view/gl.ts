/** The look: flat colours, painted light in three steps, ink lines around everything, glow and mist.
 *  One pass writes colour + surface direction, a second one draws the ink from the differences. */
import * as THREE from 'three';
import { handheld, tablet } from '../device.ts';

// Colours are used exactly as they are written down.
THREE.ColorManagement.enabled = false;
export const MAX_LIGHTS = 8;
export interface Palette { skyTop: string; skyLow: string; cloud: string; fog: string; mist: string; key: string; shade: string; liquid: string; liquid2: string; moon: number }

/** A tiling texture with four hand-made looking noises: brush strokes, blotches, scratches, grain. */
function paintTexture(): THREE.DataTexture {
  const N = 256, d = new Uint8Array(N * N * 4); let s = 1234567;
  const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const lattice = (n: number) => Array.from({ length: n * n }, rnd);
  const smooth = (g: number[], nx: number, ny: number, x: number, y: number) => {
    const fx = x * nx, fy = y * ny, ix = Math.floor(fx), iy = Math.floor(fy), a = fx - ix, b = fy - iy, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), W = Math.sqrt(g.length);
    const at = (i: number, j: number) => g[(((j % ny) + ny) % ny) * W + (((i % nx) + nx) % nx)]!;
    return (at(ix, iy) * (1 - u) + at(ix + 1, iy) * u) * (1 - v) + (at(ix, iy + 1) * (1 - u) + at(ix + 1, iy + 1) * u) * v;
  };
  const g1 = lattice(64), g2 = lattice(64), g3 = lattice(64), g4 = lattice(64);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, i = (y * N + x) * 4;
    const stroke = smooth(g1, 6, 48, u + 0.03 * Math.sin(v * 12.566), v) * 0.65 + smooth(g2, 12, 64, u, v) * 0.35;
    const blot = smooth(g3, 5, 5, u, v) * 0.5 + smooth(g2, 11, 11, u, v) * 0.28 + smooth(g4, 24, 24, u, v) * 0.22;
    d[i] = stroke * 255; d[i + 1] = blot * 255; d[i + 2] = 0; d[i + 3] = (smooth(g4, 64, 64, u, v) * 0.6 + rnd() * 0.4) * 255;
  }
  for (let k = 0; k < 70; k++) { let x = rnd() * N, y = rnd() * N; const a = rnd() * 0.9 - 0.2, l = 10 + rnd() * 44; for (let q = 0; q < l; q++) { x += Math.cos(a); y += Math.sin(a) + (rnd() - 0.5) * 0.5; d[(((y & 255) * N + (x & 255)) * 4) + 2] = 255 * Math.sin((q / l) * Math.PI); } }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}
const white = () => { const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); t.needsUpdate = true; return t; };

/** Shared by every material, so one change reaches the whole picture. */
export const U = {
  uTime: { value: 0 }, tPaint: { value: null as THREE.Texture | null }, tShadow: { value: null as THREE.Texture | null }, uShadowM: { value: new THREE.Matrix4() }, uShadowOn: { value: 0 }, uShadowPx: { value: 1 / 1024 },
  uSun: { value: new THREE.Vector3(-0.42, 0.72, 0.62).normalize() }, uKey: { value: new THREE.Color() }, uShade: { value: new THREE.Color() }, uFog: { value: new THREE.Color() }, uMist: { value: new THREE.Color() }, uMistY: { value: -2 }, uLift: { value: 0 },
  uLightP: { value: Array.from({ length: MAX_LIGHTS }, () => new THREE.Vector4(0, -999, 0, 1)) }, uLightC: { value: Array.from({ length: MAX_LIGHTS }, () => new THREE.Color(0, 0, 0)) },
  /** Phones only: how many of the lamps reach into the picture, and whether only the shadow map is being drawn. */ uLights: { value: MAX_LIGHTS }, uPlain: { value: 0 },
};

const VERT = /* glsl */ `
attribute vec4 aCol;
#ifdef BONES
attribute float aBone; uniform mat4 uBones[BONES];
#endif
#ifdef TINTS
attribute vec4 aTint; varying vec4 vTint;
#endif
varying vec3 vN; varying vec3 vW; varying vec3 vO; varying vec4 vC;
void main() {
  mat4 m = modelMatrix;
  #ifdef USE_INSTANCING
  m = m * instanceMatrix;
  #endif
  #ifdef BONES
  m = m * uBones[int(aBone + 0.5)];
  #endif
  #ifdef TINTS
  vTint = aTint;
  #endif
  vec4 w = m * vec4(position, 1.0);
  vN = mat3(m) * normal; vW = w.xyz; vO = position; vC = aCol;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const FRAG = /* glsl */ `
layout(location = 0) out vec4 oCol;
layout(location = 1) out vec4 oNor;
uniform float uTime, uShadowOn, uShadowPx, uMistY, uDither, uRim, uFlat, uLift;
uniform sampler2D tPaint, tShadow;
uniform mat4 uShadowM;
uniform vec3 uSun, uKey, uShade, uFog, uMist;
uniform vec4 uTint, uLightP[${MAX_LIGHTS}];
uniform vec3 uLightC[${MAX_LIGHTS}];
#ifdef PHONE
uniform int uLights; uniform float uPlain;
#endif
#ifdef TINTS
varying vec4 vTint;
#endif
varying vec3 vN; varying vec3 vW; varying vec3 vO; varying vec4 vC;
#ifdef PHONE
#define LAMPS uLights
// A side that faces away from the moon is dark already, and the city far behind gets no shadow of the course.
#define SHADOW (sun > 0.3 && vW.z > -9.0 ? shadowAt(vW, n) : 1.0)
#else
#define LAMPS ${MAX_LIGHTS}
#define SHADOW shadowAt(vW, n)
#endif
float shadowAt(vec3 w, vec3 n) {
  if (uShadowOn < 0.5) return 1.0;
  vec4 p = uShadowM * vec4(w + n * 0.06, 1.0); vec3 q = p.xyz / p.w * 0.5 + 0.5;
  if (q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0) return 1.0;
  float s = 0.0;
  for (int i = 0; i < 4; i++) { vec2 o = vec2(float(i & 1) - 0.5, float(i >> 1) - 0.5) * uShadowPx * 1.6; s += step(q.z - 0.0012, texture2D(tShadow, q.xy + o).r); }
  return s * 0.25;
}
void main() {
  #ifdef PHONE
  // The shadow map needs depth only, no paint. And "discard" costs a phone its quick way to skip hidden surfaces, so only see-through things have it.
  if (uPlain > 0.5) { oCol = vec4(0.0); oNor = vec4(0.0); return; }
  #endif
  #if !defined(PHONE) || defined(DITHER)
  if (uDither > 0.0) { ivec2 c = ivec2(gl_FragCoord.xy) / 2; if (float((c.x + c.y * 2) % 4) * 0.25 + 0.05 < uDither) discard; }
  #endif
  vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
  int kind = int(vC.a * 255.0 / 16.0);
  vec3 base = vC.rgb;
  #ifdef TINTS
  base *= vTint.rgb;
  #endif
  // One look at the paint texture along the flattest side
  vec3 a = abs(n); vec2 p = a.y > a.x && a.y > a.z ? vO.xz : a.x > a.z ? vO.zy : vO.xy;
  vec4 big = texture2D(tPaint, p * 0.11 + 0.37), small = texture2D(tPaint, p * 0.43);
  float stroke = small.r - 0.5, glow = 0.0;
  if (kind == 8) { glow = 1.0; }
  else if (kind == 1) { base *= 1.0 + stroke * 0.22; base = mix(base, vec3(0.50, 0.26, 0.15), smoothstep(0.56, 0.60, big.g + (small.g - 0.5) * 0.35) * 0.62); base += small.b * 0.10; }
  else if (kind == 2) { base = mix(base, base * vec3(0.55, 0.50, 0.55), smoothstep(0.50, 0.54, big.g + stroke * 0.25)); base = mix(base, vec3(0.80, 0.46, 0.22), smoothstep(0.62, 0.66, small.g + stroke * 0.2) * 0.4); }
  else if (kind == 0) { base *= 1.0 + stroke * 0.16; base = mix(base, vec3(0.36, 0.20, 0.14), smoothstep(0.63, 0.65, big.g + (small.g - 0.5) * 0.5) * 0.75); base = mix(base, base * 1.25, small.b * 0.5); }
  else if (kind == 3) { float g = texture2D(tPaint, vec2(p.x * 0.10, p.y * 0.75)).r; base *= 0.86 + g * 0.30; base = mix(base, base * 0.62, smoothstep(0.66, 0.72, g)); }
  else if (kind == 6 || kind == 5 || kind == 7) { base *= 1.0 + stroke * (kind == 7 ? 0.10 : 0.20); }
  else if (kind == 9) { base = mix(base, vec3(0.85, 0.95, 1.0), step(0.5, fract((p.x + p.y) * 0.9)) * 0.22); }
  else if (kind == 10) { base *= 0.90 + small.a * 0.22; base = mix(base, base * 0.6, small.b * 0.7); }
  // Light in three painted steps
  float sun = dot(n, uSun) * 0.5 + 0.5, sh = SHADOW, v = sun * mix(mix(0.62, 0.92, min(1.0, uRim * 1.8)), 1.0, sh) + stroke * 0.07;
  float lit = smoothstep(0.66, 0.70, v), mid = smoothstep(0.36, 0.41, v);
  vec3 light = mix(uShade, mix(uShade * 0.45 + uKey * 0.52, uKey, lit), mid);
  light += vec3(0.10, 0.09, 0.07) * smoothstep(0.7, 0.9, n.y) * (0.4 + 0.6 * sh);
  vec3 lamp = vec3(0.0);
  for (int i = 0; i < LAMPS; i++) {
    vec3 d = uLightP[i].xyz - vW; float r = length(d) / uLightP[i].w; if (r > 1.0) continue;
    float k = (1.0 - r) * (1.0 - r) * (0.45 + 0.55 * max(0.0, dot(n, d) / max(0.001, length(d)))); k += stroke * 0.10 * k;
    lamp += uLightC[i] * (floor(k * 6.0 + 0.5) / 6.0 * 0.6 + k * 0.4);
  }
  // From far away everything is small, so it gets more light
  vec3 col = glow > 0.5 ? base : base * (light * (1.0 + uLift * 0.75) + uLift * 0.10 + lamp * (1.5 - uRim * 1.1)) * (1.0 + uRim * 0.6);
  if (uRim > 0.0) { vec3 e = normalize(cameraPosition - vW); col += smoothstep(0.62, 0.70, 1.0 - max(0.0, dot(n, e))) * max(0.0, n.y * 0.6 + 0.5) * uRim * vec3(0.45, 0.62, 0.85); }
  col = mix(col, base, uFlat * (1.0 - glow));
  col = mix(col, uTint.rgb, uTint.a);
  #ifdef TINTS
  glow *= vTint.a;
  #endif
  // Distance and ground mist swallow colour, and later the ink too
  float far = 1.0 - exp(-max(0.0, -vW.z - 3.0) * 0.052), low = smoothstep(uMistY + 6.0, uMistY - 1.0, vW.y + big.g * 3.0 - 1.5) * smoothstep(1.5, -5.0, vW.z) * 0.85;
  col = mix(col, uFog, far * (1.0 - glow * 0.55) * (1.0 - uFlat)); col = mix(col, uMist, low * (1.0 - glow * 0.5) * (1.0 - uFlat));
  oCol = vec4(col, glow * (1.0 - far * 0.6));
  float id = fract(dot(floor(vC.rgb * 24.0 + 0.5), vec3(0.137, 0.391, 0.713)));
  vec3 vn = mat3(viewMatrix) * n;
  oNor = vec4(vn.xy * 0.5 + 0.5, id, (1.0 - max(far * 0.92, low * 0.7)) * (1.0 - uRim)); // small busy things get thinner lines inside, full ones around
}`;

export interface InkOptions { bones?: number; tints?: boolean; rim?: number; flat?: number; double?: boolean; dither?: number }
/** The one material for solid things. */
export function ink(o: InkOptions = {}): THREE.ShaderMaterial {
  const defines: Record<string, string | number> = {}; if (o.bones) defines.BONES = o.bones; if (o.tints) defines.TINTS = 1; if (handheld) { defines.PHONE = 1; if (o.dither) defines.DITHER = 1; }
  return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, defines, vertexShader: VERT, fragmentShader: FRAG, side: o.double ? THREE.DoubleSide : THREE.FrontSide, uniforms: { ...U, uDither: { value: o.dither ?? 0 }, uRim: { value: o.rim ?? 0 }, uFlat: { value: o.flat ?? 0 }, uTint: { value: new THREE.Vector4(1, 1, 1, 0) }, ...(o.bones ? { uBones: { value: Array.from({ length: o.bones }, () => new THREE.Matrix4()) } } : {}) } });
}

const PLAIN = /* glsl */ `varying vec3 vW; varying vec2 vUv; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
/** Night sky with painted clouds, a moon and a few stars. */
export const sky = (P: { value: Palette }) => new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3, depthWrite: false, vertexShader: PLAIN,
  uniforms: { ...U, uTop: { value: new THREE.Color(P.value.skyTop) }, uLow: { value: new THREE.Color(P.value.skyLow) }, uCloud: { value: new THREE.Color(P.value.cloud) }, uMoon: { value: P.value.moon } },
  fragmentShader: /* glsl */ `
  layout(location = 0) out vec4 oCol; layout(location = 1) out vec4 oNor;
  uniform vec3 uTop, uLow, uCloud, uFog; uniform float uTime, uMoon, uMistY; uniform sampler2D tPaint; varying vec2 vUv; varying vec3 vW;
  void main() {
    float h = vUv.y; vec4 s = texture2D(tPaint, vec2(vUv.x * 3.0, h * 2.2)), c = texture2D(tPaint, vec2(vUv.x * 0.9 + uTime * 0.0012, h * 1.5)), d = texture2D(tPaint, vec2(vUv.x * 2.1 + uTime * 0.002, h * 3.1 + 0.4));
    vec3 col = mix(uLow, uTop, smoothstep(0.12, 0.80, h + (s.r - 0.5) * 0.05));
    float cl = c.g * 0.7 + d.g * 0.3 + (s.r - 0.5) * 0.10;
    col = mix(col, uCloud, (smoothstep(0.52, 0.55, cl) * 0.5 + smoothstep(0.60, 0.63, cl) * 0.4) * smoothstep(0.95, 0.35, h));
    vec2 g = vUv * vec2(150.0, 70.0), i = floor(g); float r = fract(sin(dot(i, vec2(12.98, 78.23))) * 43758.5);
    float star = step(0.988, r) * smoothstep(0.16, 0.06, length(fract(g) - 0.5)) * smoothstep(0.45, 0.8, h); col += star * 0.55;
    vec2 m = (vUv - vec2(0.60, 0.74)) * vec2(2.2, 1.0); float md = length(m), moon = smoothstep(0.052, 0.050, md) * uMoon;
    col = mix(col, mix(vec3(0.93, 0.92, 0.84), vec3(0.74, 0.76, 0.78), smoothstep(0.50, 0.55, s.g)), moon * (1.0 - smoothstep(0.52, 0.56, cl) * 0.8)); col += uCloud * uMoon * 0.35 * smoothstep(0.16, 0.05, md) * (1.0 - moon);
    col = mix(uFog, col, smoothstep(-2.0, 26.0, vW.y - uMistY + (s.r - 0.5) * 5.0));
    oCol = vec4(col, moon * 0.25); oNor = vec4(0.5, 0.5, 0.0, 0.0);
  }`,
});
/** Sludge, slag, water: slow painted bands. */
export const liquid = (a: string, b: string, glow: number) => new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3, vertexShader: PLAIN, uniforms: { ...U, uA: { value: new THREE.Color(a) }, uB: { value: new THREE.Color(b) }, uGlow: { value: glow } },
  fragmentShader: /* glsl */ `
  layout(location = 0) out vec4 oCol; layout(location = 1) out vec4 oNor;
  uniform vec3 uA, uB, uFog; uniform float uTime, uGlow; uniform sampler2D tPaint; varying vec3 vW;
  void main() {
    vec2 p = vW.xz; float a = texture2D(tPaint, p * vec2(0.022, 0.05) + vec2(uTime * 0.006, uTime * 0.003)).g, b = texture2D(tPaint, p * vec2(0.05, 0.12) - vec2(uTime * 0.009, 0.0)).g, v = a * 0.6 + b * 0.4;
    float k = smoothstep(0.50, 0.525, v) * 0.5 + smoothstep(0.58, 0.60, v) * 0.5; vec3 col = mix(uA, uB, k);
    float far = 1.0 - exp(-max(0.0, -vW.z - 3.0) * 0.05); col = mix(col, uFog, far * (1.0 - uGlow * 0.5));
    oCol = vec4(col, uGlow * (0.25 + k * 0.6) * (1.0 - far)); oNor = vec4(0.5, 0.9, 0.3, (1.0 - far) * 0.25);
  }`,
});

const QUAD_V = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const pass = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>, blending: THREE.Blending = THREE.NoBlending) => new THREE.ShaderMaterial({ vertexShader: QUAD_V, fragmentShader, uniforms, depthTest: false, depthWrite: false, blending });

export interface Quality { scale: number; samples: number; shadow: number; bloom: boolean; /** Phones: never more pixels than this, whatever the screen has. */ pixels?: number }
const PC: Record<'low' | 'medium' | 'high', Quality> = {
  low: { scale: 0.85, samples: 0, shadow: 0, bloom: false }, medium: { scale: 1.75, samples: 0, shadow: 1024, bloom: true }, high: { scale: 2, samples: 4, shadow: 2048, bloom: true },
};
const big = tablet ? 1.7 : 1;
const HAND: typeof PC = {
  low: { scale: 1.25, samples: 0, shadow: 0, bloom: false, pixels: 0.4e6 * big }, medium: { scale: 1.5, samples: 0, shadow: 512, bloom: true, pixels: 0.72e6 * big }, high: { scale: 1.75, samples: 0, shadow: 1024, bloom: true, pixels: 1.1e6 * big },
};
export const QUALITY = handheld ? HAND : PC;

export class Pipeline {
  readonly r: THREE.WebGLRenderer; q: Quality = QUALITY.medium; w = 1; h = 1;
  private g!: THREE.WebGLRenderTarget; private b1!: THREE.WebGLRenderTarget; private b2!: THREE.WebGLRenderTarget; private sh: THREE.WebGLRenderTarget | null = null; private one = white();
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); private qs = new THREE.Scene(); private qc = new THREE.Camera(); private frame = 0;
  readonly sunCam = new THREE.OrthographicCamera(-10, 10, 10, -10, 1, 120);
  private bright = pass(/* glsl */ `varying vec2 vUv; uniform sampler2D tC; uniform vec2 px; void main() { vec4 s = vec4(0.0); for (int i = 0; i < 4; i++) { vec4 c = texture2D(tC, vUv + (vec2(float(i & 1), float(i >> 1)) - 0.5) * px * 2.0); s += vec4(c.rgb * c.a, c.a); } gl_FragColor = s * 0.25; }`, { tC: { value: null }, px: { value: new THREE.Vector2() } });
  private blur = pass(/* glsl */ `varying vec2 vUv; uniform sampler2D tC; uniform vec2 d; void main() { vec4 s = texture2D(tC, vUv) * 0.227; s += (texture2D(tC, vUv + d * 1.385) + texture2D(tC, vUv - d * 1.385)) * 0.316; s += (texture2D(tC, vUv + d * 3.231) + texture2D(tC, vUv - d * 3.231)) * 0.0703; gl_FragColor = s; }`, { tC: { value: null }, d: { value: new THREE.Vector2() } });
  readonly comp = pass(/* glsl */ `
  varying vec2 vUv; uniform sampler2D tC, tN, tD, tB, tPaint; uniform vec2 px; uniform float near, far, line, uBloom, uClear, uFade, uTime;
  float dep(vec2 u) { float z = texture2D(tD, u).r * 2.0 - 1.0; return 2.0 * near * far / (far + near - z * (far - near)); }
  void main() {
    // The hand shakes a little, about eight times a second
    vec4 j = texture2D(tPaint, vUv * vec2(5.0, 3.0) + floor(uTime * 6.0) * 0.137); vec2 u = vUv + (j.rg - 0.5) * px * line * 0.9, o = px * line;
    vec4 c = texture2D(tC, vUv), n = texture2D(tN, u); float d = dep(u), e = 0.0, s = n.a;
    vec4 nl = texture2D(tN, u - vec2(o.x, 0.0)), nr = texture2D(tN, u + vec2(o.x, 0.0)), nd = texture2D(tN, u - vec2(0.0, o.y)), nu = texture2D(tN, u + vec2(0.0, o.y));
    float dl = dep(u - vec2(o.x, 0.0)), dr = dep(u + vec2(o.x, 0.0)), dd = dep(u - vec2(0.0, o.y)), du = dep(u + vec2(0.0, o.y));
    float step1 = max(abs(dl + dr - 2.0 * d), abs(dd + du - 2.0 * d)); e = smoothstep(0.10, 0.22, step1);
    vec2 g = abs(nl.xy - nr.xy) + abs(nd.xy - nu.xy); e = max(e, smoothstep(0.16, 0.34, g.x + g.y) * 0.85);
    vec2 k = vec2(abs(nl.z - nr.z), abs(nd.z - nu.z)); e = max(e, step(0.02, max(k.x, k.y)) * 0.6);
    s = max(s, max(max(nl.a, nr.a), max(nd.a, nu.a)) * step(0.3, step1)); e *= s;
    vec3 col = mix(c.rgb, vec3(0.045, 0.05, 0.085) + c.rgb * 0.08, e * (1.0 - c.a * 0.5));
    col += texture2D(tB, vUv).rgb * uBloom;
    float a = 1.0;
    if (uClear > 0.5) { a = max(step(d, far * 0.9), e); a = max(a, step(0.3, step1)); }
    else { vec2 q = vUv - 0.5; col *= 1.0 - dot(q, q) * 0.55; col += (texture2D(tPaint, gl_FragCoord.xy / 256.0).a - 0.5) * 0.025; }
    gl_FragColor = vec4(col * (1.0 - uFade), a);
  }`, { tC: { value: null }, tN: { value: null }, tD: { value: null }, tB: { value: null }, tPaint: U.tPaint, px: { value: new THREE.Vector2() }, near: { value: 1 }, far: { value: 100 }, line: { value: 1 }, uBloom: { value: 1 }, uClear: { value: 0 }, uFade: { value: 0 }, uTime: U.uTime });
  /** Depth of the picture, for overlays that hide behind things. */
  readonly over = { tDepth: { value: null as THREE.Texture | null }, uRes: { value: new THREE.Vector2() }, uTime: U.uTime };

  constructor(canvas: HTMLCanvasElement) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, depth: false, powerPreference: handheld ? 'default' : 'high-performance' });
    this.r.outputColorSpace = THREE.LinearSRGBColorSpace; this.r.autoClear = false; this.r.info.autoReset = false;
    U.tPaint.value = paintTexture(); U.tShadow.value = this.one; this.quad.frustumCulled = false; this.qs.add(this.quad);
  }
  private target(w: number, h: number, samples: number) {
    const t = new THREE.WebGLRenderTarget(w, h, { count: 2, samples, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true });
    t.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); t.textures[1]!.minFilter = t.textures[1]!.magFilter = THREE.NearestFilter; return t;
  }
  size(cssW: number, cssH: number, q: Quality) {
    const s = q.pixels ? Math.max(0.6, Math.min(q.scale, devicePixelRatio, Math.sqrt(q.pixels / (cssW * cssH)))) : q.scale <= 1 ? q.scale : Math.min(q.scale, Math.max(q.samples ? 1.5 : 1, devicePixelRatio)), w = Math.max(2, Math.round(cssW * s)), h = Math.max(2, Math.round(cssH * s));
    if (w === this.w && h === this.h && q === this.q && this.g) return;
    this.q = q; this.w = w; this.h = h; this.r.setPixelRatio(1); this.r.setSize(w, h, false);
    this.g?.dispose(); this.g?.depthTexture?.dispose(); this.b1?.dispose(); this.b2?.dispose(); this.sh?.dispose(); this.sh = null;
    this.g = this.target(w, h, q.samples);
    const bw = Math.max(2, w >> 2), bh = Math.max(2, h >> 2); this.b1 = new THREE.WebGLRenderTarget(bw, bh, { depthBuffer: false }); this.b2 = new THREE.WebGLRenderTarget(bw, bh, { depthBuffer: false });
    if (q.shadow) { this.sh = new THREE.WebGLRenderTarget(q.shadow, q.shadow, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.sh.depthTexture = new THREE.DepthTexture(q.shadow, q.shadow, THREE.UnsignedIntType); U.uShadowPx.value = 1 / q.shadow; }
    this.frame = 0;
  }
  private run(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.qs, this.qc); }
  /** Point the sun at the course. */
  aimSun(x: number, y: number, w: number, h: number) {
    const c = this.sunCam, s = Math.max(w, h) * 0.62 + 5; c.left = -s; c.right = s; c.top = s; c.bottom = -s; c.position.set(x, y, 0).addScaledVector(U.uSun.value, 60); c.lookAt(x, y, 0); c.updateProjectionMatrix(); c.updateMatrixWorld(); c.layers.set(1);
    U.uShadowM.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); this.frame = 0;
  }
  /** Phones: the shadow map covers only what the camera sees, in steps of whole shadow pixels so that nothing crawls. */
  follow(x: number, y: number, w: number, h: number) {
    // About 30 new shadows a second are enough, however fast the screen is.
    const t = performance.now(); this.fresh = this.frame === 0 || t - this.sunT > 30; if (!this.sh || !this.fresh) return; this.sunT = t;
    const c = this.sunCam, R = this.axis[0]!.setFromMatrixColumn(c.matrixWorld, 0), V = this.axis[1]!.setFromMatrixColumn(c.matrixWorld, 1), D = this.axis[2]!.setFromMatrixColumn(c.matrixWorld, 2);
    // The visible slice of the course as a box, seen from the moon; its size changes in steps too.
    const reach = (a: THREE.Vector3) => (Math.abs(a.x) * w) / 2 + (Math.abs(a.y) * h) / 2 + Math.abs(a.z) * 5, s = 1.25 ** Math.ceil(Math.log(Math.max(reach(R), reach(V)) + 1.5) / Math.log(1.25)), px = (2 * s) / this.q.shadow, P = this.axis[3]!.set(x, y, -2);
    const a = Math.round(P.dot(R) / px) * px, b = Math.round(P.dot(V) / px) * px, d = P.dot(D) + 60; c.left = -s; c.right = s; c.top = s; c.bottom = -s;
    c.position.set(0, 0, 0).addScaledVector(R, a).addScaledVector(V, b).addScaledVector(D, d); c.updateProjectionMatrix(); c.updateMatrixWorld(); U.uShadowM.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
  }
  private fresh = true; private sunT = 0;
  private axis = Array.from({ length: 4 }, () => new THREE.Vector3());
  render(scene: THREE.Scene, cam: THREE.PerspectiveCamera, overlay: THREE.Scene | null, to: { g: THREE.WebGLRenderTarget; out: THREE.WebGLRenderTarget; clear: boolean } | null = null) {
    const r = this.r, g = to?.g ?? this.g; r.info.reset();
    if (this.sh && !to && (handheld ? this.fresh : this.q.shadow > 1024 || this.frame % 2 === 0)) { U.tShadow.value = this.one; U.uShadowOn.value = 0; U.uPlain.value = 1; r.setRenderTarget(this.sh); r.clear(true, true, false); r.render(scene, this.sunCam); U.uPlain.value = 0; }
    U.tShadow.value = this.sh?.depthTexture ?? this.one; U.uShadowOn.value = this.sh && !to ? 1 : 0; this.frame++;
    r.setRenderTarget(g); r.setClearColor(0x000000, 0); r.clear(true, true, false); r.render(scene, cam);
    const c = this.comp.uniforms, bloom = this.q.bloom && !to;
    if (bloom) {
      this.bright.uniforms.tC!.value = g.textures[0]; (this.bright.uniforms.px!.value as THREE.Vector2).set(1 / this.w, 1 / this.h); this.run(this.bright, this.b1);
      for (let i = 0; i < (handheld ? 1 : 2); i++) { const s = handheld ? 1.7 : 1 + i * 1.6; this.blur.uniforms.tC!.value = this.b1.texture; (this.blur.uniforms.d!.value as THREE.Vector2).set(s / this.b1.width, 0); this.run(this.blur, this.b2); this.blur.uniforms.tC!.value = this.b2.texture; (this.blur.uniforms.d!.value as THREE.Vector2).set(0, s / this.b1.height); this.run(this.blur, this.b1); }
    }
    c.tC!.value = g.textures[0]; c.tN!.value = g.textures[1]; c.tD!.value = g.depthTexture; c.tB!.value = bloom ? this.b1.texture : this.one; c.uBloom!.value = bloom ? 0.85 : 0; (c.px!.value as THREE.Vector2).set(1 / g.width, 1 / g.height); c.near!.value = cam.near; c.far!.value = cam.far; c.line!.value = Math.max(0.75, g.height / 900); c.uClear!.value = to?.clear ? 1 : 0;
    this.run(this.comp, to?.out ?? null);
    if (overlay) { this.over.tDepth.value = g.depthTexture; this.over.uRes.value.set(g.width, g.height); r.setRenderTarget(to?.out ?? null); r.render(overlay, cam); }
  }
  /** Render something into a small picture for the menus. */
  photo(scene: THREE.Scene, cam: THREE.PerspectiveCamera, w: number, h: number, clear: boolean): string {
    const g = this.target(w * 2, h * 2, 0), out = new THREE.WebGLRenderTarget(w * 2, h * 2, { depthBuffer: false }), px = new Uint8Array(w * h * 16);
    this.render(scene, cam, null, { g, out, clear }); this.r.readRenderTargetPixels(out, 0, 0, w * 2, h * 2, px); this.r.setRenderTarget(null);
    const a = document.createElement('canvas'), b = document.createElement('canvas'); a.width = w * 2; a.height = h * 2; b.width = w; b.height = h;
    const im = new ImageData(w * 2, h * 2); for (let y = 0; y < h * 2; y++) im.data.set(px.subarray((h * 2 - 1 - y) * w * 8, (h * 2 - y) * w * 8), y * w * 8);
    a.getContext('2d')!.putImageData(im, 0, 0); const x = b.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(a, 0, 0, w, h);
    g.dispose(); g.depthTexture?.dispose(); out.dispose(); return b.toDataURL('image/webp', 0.86);
  }
}
