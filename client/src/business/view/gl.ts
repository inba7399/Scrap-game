/** The look: a clean, warm illustration. Light in steps from the upper left, one soft shadow, thin ink outlines that keep their width on the screen, and the table falling into the dark at its edges.
 *  Colours are mixed as they are seen (sRGB), like paint, so what the painter draws arrives on the screen unchanged where the light falls. */
import * as THREE from 'three';
import { FRAME, HALF } from './place.ts';

THREE.ColorManagement.enabled = false;
export const INK = '#2c1a12', DARK = '#24150d';
export const U = {
  uSun: { value: new THREE.Vector3(-0.5, 1, 0.3).normalize() }, /** From the table to the eye: with this long lens the same for every point. */ uEye: { value: new THREE.Vector3(0, 1, 0) },
  tSh: { value: null as THREE.Texture | null }, uShM: { value: new THREE.Matrix4() }, uShPx: { value: 1 / 2048 }, uShOn: { value: 0 },
  /** Width of the ink in units, for a distance of one. */ uInk: { value: 0.001 }, /** 0..1: how much the ink takes the colour of the thing, for small figures that would turn into dark spots. */ uFaint: { value: 0 }, /** Middle of the light and where it begins and ends. */ uPool: { value: new THREE.Vector4(0, 0, 10, 24) },
};
/** For every material of the table. */
const LIGHT = /* glsl */ `
uniform vec3 uSun, uEye; uniform highp sampler2DShadow tSh; uniform mat4 uShM; uniform float uShPx, uShOn; uniform vec4 uPool;
#define TAP(x, y) texture(tSh, vec3(p.xy + vec2(x, y) * r, p.z))
float shadow(vec3 w, vec3 n) {
  vec3 p = (uShM * vec4(w + n * uShPx * 62.0, 1.0)).xyz * 0.5 + 0.5; float off = max(1.0 - uShOn, max(step(1.0, max(p.x, max(p.y, p.z))), 1.0 - step(0.0, min(p.x, min(p.y, p.z))))); p.z -= 0.0006;
  #ifdef FINE
  float r = uShPx * 1.7, s = (TAP(-1, -1) + TAP(0, -1) + TAP(1, -1) + TAP(-1, 0) + 2.0 * TAP(0, 0) + TAP(1, 0) + TAP(-1, 1) + TAP(0, 1) + TAP(1, 1)) * 0.1;
  #else
  float r = uShPx * 0.9, s = (TAP(-1, -1) + TAP(1, -1) + TAP(-1, 1) + TAP(1, 1)) * 0.25;
  #endif
  return max(s, off);
}
/** Two soft steps: shade, half light, full light. What lies flat gets the full light, so painted things keep their colours. */
vec3 lit(vec3 c, vec3 n, float sh) {
  float d = dot(n, uSun), half1 = smoothstep(-0.04, 0.10, d) * sh, full = smoothstep(0.40, 0.62, d) * sh;
  vec3 dark = c * mix(vec3(0.60, 0.53, 0.55), vec3(0.72, 0.66, 0.66), max(n.y, 0.0));
  return mix(mix(dark, c * vec3(0.90, 0.875, 0.86), half1), c, full);
}
vec3 pool(vec3 c, vec3 w) { float f = smoothstep(uPool.z, uPool.w, length(w.xz - uPool.xy)); return mix(c, c * vec3(0.20, 0.13, 0.10), f); }
`;
const VERT = /* glsl */ `
mat4 place() {
  #ifdef USE_INSTANCING
  return modelMatrix * instanceMatrix;
  #else
  return modelMatrix;
  #endif
}`;
const both = { side: THREE.FrontSide, glslVersion: THREE.GLSL3 } as const;
const mat = (vertexShader: string, fragmentShader: string, uniforms: Record<string, { value: unknown }> = {}, o: THREE.ShaderMaterialParameters = {}) => new THREE.ShaderMaterial({ ...both, vertexShader, fragmentShader, uniforms: { ...U, ...uniforms }, ...o });

/** Models: colour and kind with every point. */
export const solid = mat(/* glsl */ `in vec4 aCol; out vec3 vC, vN, vW; flat out int vK; ${VERT}
void main() { mat4 m = place(); vec4 w = m * vec4(position, 1.0); vW = w.xyz; vN = mat3(m) * normal; vC = aCol.rgb; vK = int(aCol.a * 255.0 + 0.5) >> 3; gl_Position = projectionMatrix * viewMatrix * w; }`,
/* glsl */ `in vec3 vC, vN, vW; flat in int vK; out vec4 o; ${LIGHT}
void main() {
  vec3 n = normalize(vN); float sh = shadow(vW, n); vec3 c = lit(vC, n, sh), h = normalize(uSun + uEye); float s = dot(n, h);
  if (vK == 6) c += vec3(0.42, 0.40, 0.36) * smoothstep(0.955, 0.985, s) * sh + 0.06 * smoothstep(0.35, 0.9, s);                                  // gloss
  else if (vK == 7 || vK == 8) { float up = reflect(-uEye, n).y; c = c * mix(0.80, 1.16, smoothstep(-0.35, 0.55, up)) + vC * vec3(0.55, 0.50, 0.38) * smoothstep(0.90, 0.96, s) * sh; } // metal
  else if (vK == 14) c = mix(c, vec3(0.80, 0.90, 0.93), 0.22) + 0.35 * smoothstep(0.94, 0.97, s) * sh;                                            // glass
  else if (vK == 15 || vK == 13) c = vC * 1.04;                                                                                                   // glow
  o = vec4(pool(c, vW), 1.0);
}`);
/** The outline: the same shape turned inside out and pushed out a little, always by the same amount on the screen. aInk.w marks the foot of a thing: there the line stays on the ground instead of sinking into it. */
const INKED = /* glsl */ `vec3 out1 = mat3(normalize(m[0].xyz), normalize(m[1].xyz), normalize(m[2].xyz)) * aInk.xyz * 2.016; gl_Position = projectionMatrix * viewMatrix * w; w.xyz += out1 * uInk * uWide * gl_Position.w; if (aInk.w > 0.5 && m[1].y > 0.999 * length(m[1].xyz)) w.y = max(w.y, m[3].y + 0.0016); gl_Position = projectionMatrix * viewMatrix * w;`;
export const outline = mat(/* glsl */ `in vec4 aInk, aCol; uniform float uInk, uWide, uFaint; uniform vec3 uCol; out vec3 vW, vC; ${VERT} void main() { mat4 m = place(); vec4 w = m * vec4(position, 1.0); ${INKED} vW = w.xyz; vC = dot(aCol.rgb, vec3(1.0)) > 0.02 ? mix(uCol, aCol.rgb * 0.45, uFaint) : uCol; }`,
/* glsl */ `in vec3 vW, vC; out vec4 o; ${LIGHT} void main() { o = vec4(pool(vC, vW), 1.0); }`, { uWide: { value: 1 }, uCol: { value: new THREE.Color(INK) } }, { side: THREE.BackSide });
/** Only depth, for the shadow. */
export const depthOnly = mat(/* glsl */ `${VERT} void main() { gl_Position = projectionMatrix * viewMatrix * (place() * vec4(position, 1.0)); }`, /* glsl */ `out vec4 o; void main() { o = vec4(1.0); }`, {}, { side: THREE.DoubleSide, colorWrite: false });

/** Large painted things that lie flat: the table and the board. edge: soft shade round the board. */
export const painted = (map: { value: THREE.Texture | null }, table: boolean) => mat(/* glsl */ `out vec2 vUv; out vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vUv = ${table ? 'vec2(w.x, -w.z) / 24.0 + 0.5' : 'uv'}; gl_Position = projectionMatrix * viewMatrix * w; }`,
/* glsl */ `in vec2 vUv; in vec3 vW; out vec4 o; uniform sampler2D tMap; ${LIGHT}
void main() {
  vec3 c = texture(tMap, vUv, ${table ? '0.0' : '-0.55'}).rgb; c = lit(c, vec3(0.0, 1.0, 0.0), shadow(vW, vec3(0.0, 1.0, 0.0)));
  ${table ? `vec2 d = max(abs(vW.xz - vec2(0.06, -0.02)) - ${(HALF + FRAME - 0.1).toFixed(3)}, 0.0); c *= 1.0 - vec3(0.42, 0.46, 0.48) * exp(-length(d) * 3.2);` : ''}
  o = vec4(pool(c, vW), 1.0);
}`, { tMap: map });

/** Cards, notes and mats: flat pieces with a picture from one large sheet on top (aCell) and another one below (aBack). Their sides show the single sheets of a stack. */
export const paper = (map: { value: THREE.Texture | null }) => mat(/* glsl */ `in float aFace; in vec4 aCell, aBack, aSide; out vec2 vUv; out vec3 vN, vW; out float vH; flat out vec4 vSide; flat out float vF; ${VERT}
void main() { mat4 m = place(); vec4 w = m * vec4(position, 1.0); vW = w.xyz; vN = mat3(normalize(m[0].xyz), normalize(m[1].xyz), normalize(m[2].xyz)) * normal; vec4 q = aFace > 0.5 && aFace < 1.5 ? aBack : aCell; vUv = mix(q.xy, q.zw, uv); vF = aFace; vSide = aSide; vH = position.y * length(m[1].xyz) / 0.022; gl_Position = projectionMatrix * viewMatrix * w; }`,
/* glsl */ `in vec2 vUv; in vec3 vN, vW; in float vH; flat in vec4 vSide; flat in float vF; out vec4 o; uniform sampler2D tMap; ${LIGHT}
void main() {
  vec4 t = texture(tMap, vUv, -0.5); vec3 n = normalize(vN), c; if (vSide.a < 0.0 && (vF > 0.5 || t.a < 0.5)) discard; // the tray of the bank is only what is painted
  if (vF < 1.5) c = mix(vSide.rgb, t.rgb, t.a); else { float f = fwidth(vH), g = smoothstep(0.0, 0.25, abs(fract(vH) - 0.5)); c = vSide.rgb * mix(1.0, mix(0.70, 1.0, g), clamp(1.4 - f * 1.3, 0.12, 1.0)); }
  c = lit(c, n, shadow(vW, n)); o = vec4(pool(mix(c, vec3(dot(c, vec3(0.33))) * vec3(0.62, 0.6, 0.58), max(vSide.a, 0.0)), vW), 1.0);
}`, { tMap: map });

/** Flat marks on the board. aKind.x 0: soft shade under a thing, 1: ring, 2: frame (y: width, z: round corners, w: how much inside), 3: glow. */
export const marks = mat(/* glsl */ `in vec4 aTone, aKind; out vec2 vP; flat out vec4 vT, vK; flat out vec2 vS; ${VERT} void main() { mat4 m = place(); vP = position.xz * 2.0; vT = aTone; vK = aKind; vS = vec2(length(m[0].xyz), length(m[2].xyz)) * 0.5; gl_Position = projectionMatrix * viewMatrix * (m * vec4(position, 1.0)); }`,
/* glsl */ `in vec2 vP; flat in vec4 vT, vK; flat in vec2 vS; out vec4 o;
void main() {
  float a; if (vK.x < 0.5) { vec2 d = max(abs(vP) - vec2(vK.y, vK.z), 0.0) / max(vec2(0.05), 1.0 - vK.yz); a = 1.0 - smoothstep(0.0, 1.0, length(d)); a *= a; }
  else if (vK.x < 1.5) { float r = length(vP), w = fwidth(r); a = smoothstep(vK.y - w, vK.y + w, r) * (1.0 - smoothstep(1.0 - 2.0 * w, 1.0, r)); a = max(a, 0.35 * smoothstep(0.0, vK.y, r) * step(r, vK.y)); }
  else if (vK.x < 2.5) { vec2 q = abs(vP) * vS - vS + vK.z; float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - vK.z, w = fwidth(d); a = (1.0 - smoothstep(-w, 0.0, d)) * max(smoothstep(-vK.y - w, -vK.y, d), vK.w); }
  else { float r = length(vP); a = 1.0 - smoothstep(0.0, 1.0, r); }
  o = vec4(vT.rgb, vT.a * a);
}`, {}, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
/** Confetti, dust, sparks. */
export const bits = mat(/* glsl */ `in vec4 aTone; out vec4 vT; out vec2 vP; flat out float vR; ${VERT} void main() { mat4 m = place(); vT = vec4(aTone.rgb, abs(aTone.a)); vR = step(aTone.a, 0.0); vP = position.xy * 2.0; float turn = 0.82 + 0.18 * abs(normalize(m[2].xyz).y); vT.rgb *= turn; gl_Position = projectionMatrix * viewMatrix * (m * vec4(position, 1.0)); }`,
/* glsl */ `in vec4 vT; in vec2 vP; flat in float vR; out vec4 o; void main() { float a = vR > 0.5 ? 1.0 - smoothstep(0.35, 1.0, length(vP)) : 1.0; o = vec4(vT.rgb, vT.a * a); }`, {}, { transparent: true, depthWrite: false, side: THREE.DoubleSide });

/** Things on these layers throw a shadow; what is STILL is drawn into a map of its own that is kept. */ export const SHADE = 1, STILL = 2;

/** The renderer with its one shadow map. */
export class Pipeline {
  readonly r: THREE.WebGLRenderer; readonly sun = new THREE.OrthographicCamera(); private map: THREE.WebGLRenderTarget | null = null; private kept: THREE.WebGLRenderTarget | null = null; private fresh = false; private none: THREE.WebGLRenderTarget; w = 2; h = 2;
  constructor(canvas: HTMLCanvasElement, soft: boolean) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, stencil: false, powerPreference: soft ? 'default' : 'high-performance' }); this.r.outputColorSpace = THREE.LinearSRGBColorSpace; this.r.info.autoReset = false; this.r.setClearColor(DARK, 1);
    this.none = depthMap(4); U.tSh.value = this.none.depthTexture;
    // The light covers the board, the mats and the bank.
    const s = this.sun, b = new THREE.Box3(), v = new THREE.Vector3(); s.position.copy(U.uSun.value).multiplyScalar(40); s.lookAt(0, 0, 0); s.updateMatrixWorld(true);
    for (let i = 0; i < 8; i++) b.expandByPoint(v.set(i & 1 ? 9.7 : -9.7, i & 2 ? 1.2 : -0.3, i & 4 ? 9.7 : -9.7).applyMatrix4(s.matrixWorldInverse));
    s.left = b.min.x; s.right = b.max.x; s.bottom = b.min.y; s.top = b.max.y; s.near = 20; s.far = -b.min.z + 2; s.updateProjectionMatrix(); U.uShM.value.multiplyMatrices(s.projectionMatrix, s.matrixWorldInverse);
  }
  /** After a lost context: what the renderer has forgotten. */ again() { this.r.setClearColor(DARK, 1); this.w = 0; this.fresh = false; }
  size(cssW: number, cssH: number, scale: number, shade: number, fine: boolean) {
    const w = Math.max(2, Math.round(cssW * scale)), h = Math.max(2, Math.round(cssH * scale)); if (w !== this.w || h !== this.h) { this.w = w; this.h = h; this.r.setPixelRatio(1); this.r.setSize(w, h, false); }
    if (this.map?.width !== shade) { this.map?.dispose(); this.kept?.dispose(); this.map = depthMap(shade); this.kept = depthMap(shade); this.fresh = false; U.uShPx.value = 1 / shade; }
    for (const m of kinds) if (('FINE' in (m.defines ??= {})) !== fine) { if (fine) m.defines.FINE = ''; else delete m.defines.FINE; m.needsUpdate = true; }
  }
  /** Only when something moved. Landmarks and houses stand still nearly always: their depth is drawn once and copied, and only what moves is drawn on top. only: nothing but the still part. */
  shade(scene: THREE.Scene, still: boolean, only = false) {
    const r = this.r, { map, kept } = this; if (!map || !kept) return; U.uShOn.value = 0; U.tSh.value = this.none.depthTexture; scene.overrideMaterial = depthOnly; r.autoClear = false;
    const pass = (to: THREE.WebGLRenderTarget, layer: number) => { r.setRenderTarget(to); if (to === kept) r.clear(true, true, false); this.sun.layers.set(layer); r.render(scene, this.sun); };
    if (still || !this.fresh) { pass(kept, STILL); this.fresh = true; } const back = () => { r.setRenderTarget(null); r.autoClear = true; scene.overrideMaterial = null; U.tSh.value = map.depthTexture; U.uShOn.value = 1; }; if (only) { back(); return; } r.initRenderTarget(map);
    const gl = r.getContext() as WebGL2RenderingContext, frame = (t: THREE.WebGLRenderTarget) => (r.properties.get(t) as { __webglFramebuffer: WebGLFramebuffer }).__webglFramebuffer, n = map.width;
    r.state.bindFramebuffer(gl.READ_FRAMEBUFFER, frame(kept)); r.state.bindFramebuffer(gl.DRAW_FRAMEBUFFER, frame(map)); gl.disable(gl.SCISSOR_TEST); gl.blitFramebuffer(0, 0, n, n, 0, 0, n, n, gl.DEPTH_BUFFER_BIT, gl.NEAREST); r.state.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
    pass(map, SHADE); back();
  }
  draw(scene: THREE.Scene, cam: THREE.Camera) { this.r.setRenderTarget(null); this.r.render(scene, cam); }
}
const kinds: THREE.ShaderMaterial[] = [solid];
/** Materials that receive the shadow, so that its quality can be changed. */
export const receives = <T extends THREE.ShaderMaterial>(m: T) => { kinds.push(m); return m; };
export function depthMap(n: number) { const d = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; return new THREE.WebGLRenderTarget(n, n, { depthTexture: d, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }); }
