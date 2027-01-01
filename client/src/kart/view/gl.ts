/** The look: shiny toys in a real room. One material for everything; what a thing is made of (orange plastic, lacquer, chrome, wood ...) comes with each vertex. */
import * as THREE from 'three';
import { handheld, tablet } from '../../device.ts';
import type { Color, Look } from './api.ts';
import { KINDS } from './kinds.ts';
import { carpet, LAYERS, lin, MAKE, OCT, paint, patterns, quadMat, RoomPicture, ROOMS } from './look.ts';
export { lin };

export const LAMPS = handheld ? 2 : 6, EXPOSURE = 0.36;
const no = (k: (typeof KINDS)[number]) => KINDS.indexOf(k);

/* ---------- light and material ---------- */
const V3 = () => new THREE.Vector3(), COL = () => new THREE.Color();
/** Shared by every material: one change reaches the whole picture. */
export const U = {
  uTime: { value: 0 }, tCraft: { value: null as THREE.Texture | null }, tInk: { value: null as THREE.Texture | null }, uK1: { value: KINDS.map((k) => new THREE.Vector4(MAKE[k][0], MAKE[k][1], MAKE[k][2], MAKE[k][3])) }, uK2: { value: KINDS.map((k) => new THREE.Vector4(MAKE[k][4], MAKE[k][5], MAKE[k][6], LAYERS.indexOf(MAKE[k][8]))) }, uK3: { value: KINDS.map((k) => MAKE[k][7]) },
  uSun: { value: V3().set(0.5, 0.8, 0.3).normalize() }, uSunC: { value: COL() }, uAbove: { value: COL() }, uBelow: { value: COL() }, uFog: { value: COL() }, uFogR: { value: new THREE.Vector2(80, 500) }, uExp: { value: 1 },
  uLampP: { value: Array.from({ length: LAMPS }, () => new THREE.Vector4(0, -999, 0, 1)) }, uLampC: { value: Array.from({ length: LAMPS }, COL) },
  /** The picture of the room that things mirror, and the box it was taken in. */ tRoom: { value: null as THREE.Texture | null }, uRoomLo: { value: V3().set(-100, -3, -100) }, uRoomHi: { value: V3().set(100, 97, 100) }, uRoomC: { value: V3() },
  /** What a car sees below itself: the lit track. */ uUnder: { value: COL() },
  /** Shadows of the room, drawn once per track; and of cars and other moving things, drawn every frame around the camera. */
  tStill: { value: null as THREE.Texture | null }, uStill: { value: new THREE.Matrix4() }, uStillOn: { value: 0 }, tMove: { value: null as THREE.Texture | null }, uMove: { value: new THREE.Matrix4() }, uMoveOn: { value: 0 }, uShPx: { value: new THREE.Vector2(1 / 2048, 1 / 1024) },
};

/** From light to the screen: a soft shoulder that keeps orange orange. Used at the end on PCs, and by every material on phones. */
export const FILM = /* glsl */ `vec3 film(vec3 c) { c = max(c, 0.0); float l = dot(c, vec3(0.2126, 0.7152, 0.0722)), m = max(c.r, max(c.g, c.b)); c = mix(vec3(l), c, 0.92); c = max(c, 0.0); c = mix(c, vec3(m), smoothstep(0.9, 5.0, m) * 0.55); return clamp((c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0); }`;
const VERT = /* glsl */ `
precision highp sampler2DArray;
uniform vec4 uK1[${KINDS.length}], uK2[${KINDS.length}]; uniform float uK3[${KINDS.length}]; uniform sampler2DArray tRoom;
in vec4 aCol; in vec2 aUv;
#ifdef BONES
in float aBone; uniform mat4 uBones[BONES]; uniform vec3 uPaint;
#endif
#ifdef TINTS
in vec4 aTint;
#endif
out vec3 vN, vW, vC, vL; out vec2 vT; flat out vec4 vA, vB; flat out vec2 vK;
${OCT}
void main() {
  mat4 m = modelMatrix;
  #ifdef USE_INSTANCING
  m = m * instanceMatrix;
  #endif
  #ifdef BONES
  m = m * uBones[int(aBone + 0.5)];
  #endif
  int k = int(aCol.a * 255.0 / 8.0); vA = uK1[k]; vB = uK2[k]; vK = vec2(float(k), uK3[k]); vC = aCol.rgb * aCol.rgb * (aCol.rgb * 0.305306011 + 0.682171111) + aCol.rgb * 0.012522878;
  #ifdef BONES
  if (k == ${no('lacquer')}) vC = uPaint * max(vC.r, max(vC.g, vC.b)); // the player's colour; grey in the model is a darker shade of it
  #endif
  #ifdef TINTS
  vC *= aTint.rgb; vB.z += aTint.a;
  #endif
  vec4 w = m * vec4(position, 1.0); vN = mat3(m) * normal; vW = w.xyz; vT = aUv * vA.x; gl_Position = projectionMatrix * viewMatrix * w;
  // Light from all sides of the room, soft enough to be worked out at the corners only.
  vec3 n = normalize(vN); vec4 e = textureLod(tRoom, vec3(oct(n), ${ROOMS - 1}.0), 0.0); vL = e.rgb * e.rgb * 6.0;
}`;
const FRAG = /* glsl */ `
layout(location = 0) out vec4 oCol;
precision highp sampler2DArray; precision highp sampler2DShadow;
uniform sampler2DArray tCraft, tRoom; uniform sampler2D tInk; uniform sampler2DShadow tStill, tMove; uniform mat4 uStill, uMove; uniform float uStillOn, uMoveOn, uTime, uExp; uniform vec2 uFogR, uShPx;
uniform vec3 uSun, uSunC, uAbove, uBelow, uFog, uRoomLo, uRoomHi, uRoomC, uUnder; uniform vec4 uLampP[${LAMPS}]; uniform vec3 uLampC[${LAMPS}]; uniform vec4 uTint; uniform float uThin;
in vec3 vN, vW, vC, vL; in vec2 vT; flat in vec4 vA, vB; flat in vec2 vK;
${OCT}
${FILM}
float shade(vec3 n, float nl) {
  if (nl <= 0.0) return 0.0; float s = 1.0;
  if (uStillOn > 0.5) { vec4 p = uStill * vec4(vW + n * 0.14, 1.0); vec3 q = p.xyz * 0.5 + 0.5; q.z -= 0.0005;
    if (all(greaterThan(q.xy, vec2(0.002))) && all(lessThan(q.xy, vec2(0.998))) && q.z < 1.0) {
    #ifdef PHONE
    s = texture(tStill, q);
    #else
    float a = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 6.283, c = cos(a) * uShPx.x * 2.6, d = sin(a) * uShPx.x * 2.6; s = (texture(tStill, q + vec3(c, d, 0.0)) + texture(tStill, q + vec3(-c, -d, 0.0)) + texture(tStill, q + vec3(d, -c, 0.0) * 0.55) + texture(tStill, q + vec3(-d, c, 0.0) * 0.55)) * 0.25;
    #endif
    } }
  if (uMoveOn > 0.5) { vec4 p = uMove * vec4(vW + n * 0.04, 1.0); vec3 q = p.xyz * 0.5 + 0.5; q.z -= 0.0012;
    if (all(greaterThan(q.xy, vec2(0.0))) && all(lessThan(q.xy, vec2(1.0))) && q.z < 1.0) {
    #ifdef PHONE
    s = min(s, texture(tMove, q));
    #else
    float e = uShPx.y * 1.6; s = min(s, (texture(tMove, q + vec3(e, e * 0.4, 0.0)) + texture(tMove, q + vec3(-e * 0.4, e, 0.0)) + texture(tMove, q + vec3(e * 0.4, -e, 0.0)) + texture(tMove, q + vec3(-e, -e * 0.4, 0.0))) * 0.25);
    #endif
    } }
  return s;
}
// What is seen in direction r from here. The picture was taken in the middle of the room; the box brings windows and lamps to their right place.
vec3 mirror(vec3 r, float rough) {
  vec3 p = clamp(vW, uRoomLo + 1.0, uRoomHi - 1.0), a = (uRoomLo - p) / r, b = (uRoomHi - p) / r, m = max(a, b); vec3 d = p + r * min(m.x, min(m.y, m.z)) - uRoomC; vec2 q = oct(d); float l = pow(rough, 0.667) * ${ROOMS - 1}.0;
  #ifdef PHONE
  vec3 c = texture(tRoom, vec3(q, floor(l + 0.5))).rgb; // one step of blur for a whole material, otherwise one sees where it changes
  #else
  float f = floor(l); vec3 c = mix(texture(tRoom, vec3(q, f)).rgb, texture(tRoom, vec3(q, f + 1.0)).rgb, l - f);
  #endif
  c *= c * 10.0;
  #ifdef BONES
  // Below: the track, dark right under the car; a dark line at the height of the rims.
  c = mix(uUnder * mix(0.16, 0.85, smoothstep(-0.95, -0.15, r.y)), c * (1.0 - 0.45 * (1.0 - rough) * smoothstep(0.22, 0.05, r.y)), smoothstep(-0.07 - rough * 0.5, 0.05 + rough * 0.5, r.y));
  #endif
  return c;
}
float h1(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
vec3 hue(float h) { return clamp(abs(fract(h + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); }
// Pictures on arcade machines: little monsters that march, falling blocks, a road at night. The whole number in t picks the game.
vec3 arcade(vec2 t) {
  vec2 id = floor(t), q = fract(t); float n = h1(id + 5.0), T = floor(uTime * (4.0 + n * 3.0)), g = fract(n * 7.3); vec3 c = mix(vec3(0.01, 0.01, 0.05), hue(n) * 0.16, q.y);
  if (g < 0.4) { vec2 p = vec2(q.x + sin(T * 0.35) * 0.06, q.y) * vec2(5.0, 6.0), k = floor(p), s = floor(fract(p) * 9.0) - 1.0; s.x = abs(s.x - 3.0); if (k.y > 1.5 && k.y < 5.5 && s.x < 4.0 && s.y >= 0.0 && s.y < 7.0) c += step(0.45, h1(s + k.y * 11.0 + mod(T, 2.0) * step(5.0, s.y) * 7.0 + id)) * hue(k.y * 0.19 + n) * 1.3; c += step(abs(q.x - 0.5 - sin(uTime * 1.3 + n * 9.0) * 0.3), 0.045) * step(abs(q.y - 0.13), 0.03) * vec3(0.4, 1.4, 0.6); }
  else if (g < 0.75) { vec2 k = floor(q * vec2(10.0, 14.0)), f = fract(q * vec2(10.0, 14.0)); float top = floor(h1(vec2(k.x, floor(T * 0.05) + n)) * 8.0), drop = mod(13.0 - T * 0.5, 14.0), on = step(k.y, top) + step(abs(k.x - 4.0 - floor(n * 3.0)), 1.0) * step(abs(k.y - floor(drop)), 0.6); c += min(on, 1.0) * hue(h1(k + n)) * (0.55 + 0.45 * step(0.12, min(f.x, f.y))) * 1.1; }
  else { float y = 0.62 - q.y; if (y > 0.0) { float z = 0.16 / (y + 0.02), x = (q.x - 0.5 - sin(uTime * 0.6 + n * 5.0) * 0.10 * z * 0.3) * z * 4.0; c = mix(vec3(0.02, 0.10, 0.06), vec3(0.06, 0.06, 0.09), step(abs(x), 1.0)) + step(abs(x), 0.06) * step(0.5, fract(z * 2.0 + uTime * 3.0)) * vec3(1.2, 1.1, 0.5) + step(abs(abs(x) - 1.0), 0.07) * mix(vec3(1.3, 0.2, 0.3), vec3(1.2), step(0.5, fract(z * 2.0 + uTime * 3.0))); } else c = mix(vec3(0.9, 0.25, 0.5), vec3(0.10, 0.05, 0.35), smoothstep(0.0, 0.34, -y)) + step(length((q - vec2(0.5, 0.68)) * vec2(1.0, 1.3)), 0.12) * vec3(1.0, 0.7, 0.2); }
  vec2 e = smoothstep(vec2(0.0), vec2(0.05), q) * smoothstep(vec2(1.0), vec2(0.95), q); return c * e.x * e.y * (0.85 + 0.15 * sin(q.y * 400.0));
}
void main() {
  #ifdef BONES
  // A car right in front of the camera is drawn with holes, so that one sees past it.
  if (uThin < 1.0 && fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))) > uThin) discard;
  #endif
  float bump = vA.y, rough = vA.z, metal = vA.w, sheen = vB.x, wrap = vB.y, glow = min(vB.z, 1.5), coat = vK.y; int kind = int(vK.x + 0.5);
  vec4 t = texture(tCraft, vec3(vT, vB.w)); vec3 n = normalize(vN), geo = n; vec3 eye = cameraPosition - vW; float dist = length(eye); eye /= dist;
  #ifdef DOUBLE
  if (!gl_FrontFacing) { n = -n; geo = n; }
  #endif
  #ifndef SMOOTH
  vec3 px = dFdx(vW), py = dFdy(vW); vec2 ux = dFdx(vT), uy = dFdy(vT); vec3 a = cross(py, n), b = cross(n, px), T = a * ux.x + b * uy.x, B = a * ux.y + b * uy.y; float l = max(dot(T, T), dot(B, B)), near = smoothstep(90.0, 10.0, dist);
  if (l > 0.0) { vec2 q = (t.rg * 2.0 - 1.0) * bump * near; n = normalize(n + (T * q.x + B * q.y) * inversesqrt(l)); }
  #endif
  vec3 base = vC * (t.b * 2.0) * (t.b * 2.0); rough = clamp(rough - (t.a - 0.5) * 0.7, 0.03, 1.0);
  if (kind == ${no('carpet')}) { vec3 k = texture(tInk, vW.xz / 90.0).rgb; base *= k * k * 2.6; }
  #ifndef PHONE
  base *= 0.95 + 0.20 * (texture(tCraft, vec3(vT * 0.083 + 0.31, 0.0)).a - 0.25); // large, faint unevenness: hides that patterns repeat
  #else
  if (kind == ${no('concrete')}) base *= 0.55 + 0.9 * texture(tCraft, vec3(vT * 0.13 + 0.31, vB.w)).b;
  #endif
  float nl = dot(n, uSun), nv = max(0.02, dot(n, eye)), lit = clamp((nl + wrap) / (1.0 + wrap), 0.0, 1.0), sh = shade(geo, dot(geo, uSun) + wrap);
  vec3 f0 = mix(vec3(0.045), base, metal), dif = base * (1.0 - metal), light = uSunC * lit * sh, sum = mix(uBelow, uAbove, n.y * 0.5 + 0.5) + vL;
  #ifdef BONES
  sum = mix(sum, uUnder, smoothstep(0.3, -0.9, n.y) * 0.75);
  #endif
  vec3 h = normalize(uSun + eye); float nh = max(0.0, dot(n, h)), lh = max(0.1, dot(uSun, h)), r2 = rough * rough, a2 = max(r2 * r2, 0.0002), d = nh * nh * (a2 - 1.0) + 1.00001, sp = min(14.0, a2 / (d * d * lh * lh * (r2 * 4.0 + 2.0)));
  vec3 spec = uSunC * sp * sh * max(0.0, nl) * f0;
  for (int i = 0; i < ${LAMPS}; i++) { vec3 v = uLampP[i].xyz - vW; float r = length(v), k = clamp(1.0 - r / uLampP[i].w, 0.0, 1.0); if (k <= 0.0) continue; v /= r; k *= k; float q = clamp((dot(n, v) + wrap) / (1.0 + wrap), 0.0, 1.0); light += uLampC[i] * k * q;
    #ifndef PHONE
    float w = max(0.0, dot(n, normalize(v + eye))), e = w * w * (a2 - 1.0) + 1.00001; spec += uLampC[i] * k * f0 * min(16.0, a2 / (e * e * (r2 * 4.0 + 2.0))) * q;
    #endif
  }
  // Where the main light does not come, less of the room is seen too: a cheap guess at what stands in the way.
  float fr = pow(1.0 - nv, 5.0), open = 0.62 + 0.38 * sh; vec3 r = reflect(-eye, n), env = mirror(r, ${handheld ? 'vA.z' : 'rough'}) * (f0 + (max(vec3((1.0 - rough) * (1.0 - rough) * 0.42), f0) - f0) * fr) * open;
  // The track stays orange in front of a bright window or an open door: strong reflections are held back and take some of its colour.
  if (kind == ${no('track')}) { vec3 own = mix(vec3(1.0), base / max(0.05, max(base.r, max(base.g, base.b))), 0.35); env = env / (1.0 + 2.4 * max(env.r, max(env.g, env.b))) * own; spec = spec / (1.0 + 1.2 * max(spec.r, max(spec.g, spec.b))) * own; }
  vec3 col = dif * (light + sum) + spec + env + sheen * fr * (sum + light * 0.35) * (0.35 + base * 0.9);
  // Clear coat: a second, sharp mirror above the colour.
  if (coat > 0.0) { float f = pow(1.0 - max(0.02, dot(geo, eye)), 5.0), k = (0.05 + 0.95 * f) * coat, c = max(0.0, dot(geo, h)), e = c * c * (0.0016 - 1.0) + 1.00001; col = col * (1.0 - k) + mirror(reflect(-eye, geo), 0.03) * k * open + uSunC * sh * max(0.0, dot(geo, uSun)) * coat * min(30.0, 0.0016 / (e * e * lh * lh * 2.0)) * 0.05; }
  if (kind == ${no('screen')}) col += arcade(vT) * vC * 2.2; else if (kind == ${no('run')}) col += vC * (0.55 + 3.2 * pow(0.5 + 0.5 * cos(6.28318 * (vT.x - uTime * 1.6)), 3.0));
  else col += vC * glow * (glow > 0.9 ? 3.4 : 1.2 * (0.35 + nv));
  // Over what is there, not instead of it: a tinted car keeps its edges.
  if (uTint.a > 0.0) { float l = dot(col, vec3(0.3, 0.55, 0.15)), e = pow(1.0 - abs(dot(n, eye)), 2.0); col = mix(col, uTint.rgb * (0.16 + l * 1.7 + e * 0.9), uTint.a); }
  float fog = smoothstep(uFogR.x, uFogR.y, dist); col = mix(col, uFog, fog * (glow > 0.8 ? 0.4 : 0.9)); col *= uExp;
  #ifdef PHONE
  col = film(col); oCol = vec4(sqrt(col) * (0.9 + 0.1 * sqrt(col)), clamp(glow, 0.0, 1.0) * (1.0 - fog));
  #else
  oCol = vec4(min(col, 40.0), dist);
  #endif
}`;
export interface CraftOptions { bones?: number; tints?: boolean; double?: boolean; smooth?: boolean }
export function craft(o: CraftOptions = {}): THREE.ShaderMaterial {
  const d: Record<string, string | number> = {}; if (o.bones) d.BONES = o.bones; if (o.tints) d.TINTS = 1; if (o.double) d.DOUBLE = 1; if (o.smooth) d.SMOOTH = 1; if (handheld) d.PHONE = 1;
  return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, defines: d, vertexShader: VERT, fragmentShader: FRAG, side: o.double ? THREE.DoubleSide : THREE.FrontSide, uniforms: { ...U, uThin: { value: 1 }, uTint: { value: new THREE.Vector4(0, 0, 0, 0) }, ...(o.bones ? { uPaint: { value: new THREE.Color(0.6, 0.02, 0.02) }, uBones: { value: Array.from({ length: o.bones }, () => new THREE.Matrix4()) } } : {}) } });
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

/** What is seen through windows: sky, and trees out of focus. room: instead of it the picture of the room, soft, as the background of the menu. */
export const backdrop = (sky: [THREE.Color, THREE.Color, THREE.Color], leaf: THREE.Color | null = null, room = false) => new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3, side: THREE.BackSide, depthWrite: false, defines: { ...(handheld ? { PHONE: 1 } : {}), ...(room ? { ROOM: 1 } : {}) }, uniforms: { ...U, uA: { value: sky[0] }, uB: { value: sky[1] }, uC: { value: sky[2] }, uLeaf: { value: leaf ?? COL() }, uLeafOn: { value: leaf ? 1 : 0 }, uSoft: { value: 0.18 } },
  vertexShader: `out vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }`,
  fragmentShader: /* glsl */ `precision highp sampler2DArray; layout(location = 0) out vec4 oCol; uniform vec3 uA, uB, uC, uLeaf, uRoomLo, uRoomHi, uRoomC; uniform float uExp, uLeafOn, uSoft; uniform sampler2DArray tCraft, tRoom; in vec3 vD;
  ${OCT}
  ${FILM}
  void main() { vec3 d = normalize(vD), c;
  #ifdef ROOM
  float l = pow(uSoft, 0.667) * ${ROOMS - 1}.0, f = floor(l); vec2 q = oct(d); c = mix(texture(tRoom, vec3(q, f)).rgb, texture(tRoom, vec3(q, f + 1.0)).rgb, l - f); c *= c * 10.0;
  #else
  vec2 p = vec2(atan(d.x, d.z) * 0.9, d.y * 0.8); float n = textureLod(tCraft, vec3(p, 7.0), 3.0).b, m = textureLod(tCraft, vec3(p * 2.3 + 0.4, 7.0), 2.0).b, h = d.y; c = h > 0.1 ? mix(uB, uA, smoothstep(0.1, 0.8, h)) : mix(uC, uB, smoothstep(-0.1, 0.1, h));
  if (uLeafOn > 0.5) { float top = 0.16 + (n - 0.5) * 1.5; c = mix(c, uLeaf * (0.5 + 2.2 * smoothstep(0.42, 0.64, m) + 0.5 * n), smoothstep(top + 0.12, top - 0.05, h) * smoothstep(-0.25, -0.05, h)); }
  #endif
  c *= uExp;
  #ifdef PHONE
  c = film(c); oCol = vec4(sqrt(c) * (0.9 + 0.1 * sqrt(c)), 0.0);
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
  low: { scale: 0.8, samples: 0, still: 2048, move: 512, bloom: false, dof: false, pixels: 1.1e6 }, medium: { scale: 1.25, samples: 2, still: 4096, move: 1024, bloom: true, dof: false, pixels: 1.8e6 }, high: { scale: 2, samples: 4, still: 4096, move: 2048, bloom: true, dof: true, pixels: 9e6 },
};
const depthMap = (n: number) => { const t = new THREE.WebGLRenderTarget(n, n, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); const d = new THREE.DepthTexture(n, n, handheld ? THREE.UnsignedShortType : THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; t.depthTexture = d; return t; };
const FINISH = /* glsl */ `
${FILM}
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
  col *= 1.0 - dot(q, q) * uEdge; col = film(col); col = pow(col, vec3(1.0 / 2.2)); col += grain(gl_FragCoord.xy) * 0.012;
  #endif
  o = vec4(col * (1.0 - uFade), 1.0);
}`;
export class Pipeline {
  readonly r: THREE.WebGLRenderer; q: Quality = QUALITY.medium; w = 1; h = 1; fade = 0; /** Where the depth blur starts and how long it takes to be full. */ focus = new THREE.Vector2(70, 260);
  private main: THREE.WebGLRenderTarget | null = null; private half: THREE.WebGLRenderTarget[] = []; private glow: THREE.WebGLRenderTarget[] = []; private still: THREE.WebGLRenderTarget | null = null; private move: THREE.WebGLRenderTarget | null = null; private none: THREE.DepthTexture;
  readonly stillCam = new THREE.OrthographicCamera(); readonly moveCam = new THREE.OrthographicCamera();
  private down = quadMat(/* glsl */ `in vec2 vUv; out vec4 o; uniform sampler2D tC; uniform vec2 px, uFocus; void main() { vec4 s = vec4(0.0); float w = 0.0; for (int i = 0; i < 4; i++) { vec4 c = texture(tC, vUv + (vec2(float(i & 1), float(i >> 1)) - 0.5) * px); float k = clamp((c.a - uFocus.x) / uFocus.y, 0.0, 1.0), g = 0.05 + k; s += vec4(min(c.rgb, 12.0) * g, k * g); w += g; } o = s / w; }`, { tC: { value: null }, px: { value: new THREE.Vector2() }, uFocus: { value: this.focus } });
  // Blur of things out of focus: a golden spiral of points; sharp things in front do not bleed into it.
  private disc = quadMat(/* glsl */ `in vec2 vUv; out vec4 o; uniform sampler2D tC; uniform vec2 px; uniform float uR; void main() { vec4 c = texture(tC, vUv); vec3 s = c.rgb * 0.4; float w = 0.4, r = c.a * uR; float a = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5) * 6.28; for (int i = 0; i < 18; i++) { float f = sqrt((float(i) + 0.5) / 18.0) * uR; vec2 d = vec2(cos(a), sin(a)) * f; a += 2.399963; vec4 t = texture(tC, vUv + d * px); float k = smoothstep(f - 1.5, f + 0.5, t.a * uR) + 0.0001; k *= step(f, r + 1.0) + 0.02; s += t.rgb * k; w += k; } o = vec4(s / w, c.a); }`, { tC: { value: null }, px: { value: new THREE.Vector2() }, uR: { value: 9 } });
  private bright = quadMat(handheld ? /* glsl */ `in vec2 vUv; out vec4 o; uniform sampler2D tC; uniform vec2 px; void main() { vec3 s = vec3(0.0); for (int i = 0; i < 4; i++) { vec4 c = texture(tC, vUv + (vec2(float(i & 1), float(i >> 1)) - 0.5) * px * 2.0); s += c.rgb * c.a; } o = vec4(s * 0.25, 1.0); }` : /* glsl */ `in vec2 vUv; out vec4 o; uniform sampler2D tC; uniform vec2 px; void main() { vec3 s = vec3(0.0); for (int i = 0; i < 4; i++) { vec3 c = min(texture(tC, vUv + (vec2(float(i & 1), float(i >> 1)) - 0.5) * px * 2.0).rgb, 10.0); float l = max(c.r, max(c.g, c.b)); s += c * smoothstep(1.0, 2.4, l); } o = vec4(s * 0.25, 1.0); }`, { tC: { value: null }, px: { value: new THREE.Vector2() } });
  private blur = quadMat(/* glsl */ `in vec2 vUv; out vec4 o; uniform sampler2D tC; uniform vec2 d; void main() { vec4 s = texture(tC, vUv) * 0.227; s += (texture(tC, vUv + d * 1.385) + texture(tC, vUv - d * 1.385)) * 0.316; s += (texture(tC, vUv + d * 3.231) + texture(tC, vUv - d * 3.231)) * 0.0703; o = s; }`, { tC: { value: null }, d: { value: new THREE.Vector2() } });
  private end = quadMat((handheld ? '#define PHONE\n' : '') + FINISH, { tC: { value: null }, tB: { value: null }, tB2: { value: null }, tD: { value: null }, uBloom: { value: 0 }, uDof: { value: 0 }, uFade: { value: 0 }, uTime: U.uTime, uEdge: { value: 0.55 }, px: { value: new THREE.Vector2() }, uFocus: { value: this.focus } });

  constructor(canvas: HTMLCanvasElement) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, depth: false, powerPreference: handheld ? 'default' : 'high-performance' });
    this.r.outputColorSpace = THREE.LinearSRGBColorSpace; this.r.autoClear = false; this.r.info.autoReset = false;
    const d = depthMap(4); this.none = d.depthTexture!; this.r.setRenderTarget(d); this.r.setClearColor(0, 1); this.r.clear(); U.tStill.value = U.tMove.value = this.none; this.ready = this.patterns();
  }
  /** The patterns are drawn. */ readonly ready: Promise<void>; private room = new RoomPicture(); private seen: Look | null = null;
  private async patterns() { U.tInk.value = carpet(); U.tRoom.value = this.room.target.texture; U.tCraft.value = await patterns(this.r); }
  look(l: Look) {
    U.uSun.value.set(...l.sun.dir).normalize(); lin(l.sun.color, U.uSunC.value).multiplyScalar(l.sun.power); lin(l.above, U.uAbove.value).multiplyScalar(l.soft); lin(l.below, U.uBelow.value).multiplyScalar(l.soft); lin(l.fog.color, U.uFog.value); U.uFogR.value.set(l.fog.near, l.fog.far); U.uExp.value = EXPOSURE * (l.exposure ?? 1);
    if (this.seen === l) return; this.seen = l; const q = l.room; U.uRoomLo.value.set(q.x[0], q.y[0], q.z[0]); U.uRoomHi.value.set(q.x[1], q.y[1], q.z[1]); U.uRoomC.value.set((q.x[0] + q.x[1]) / 2, q.y[0] + Math.min(22, (q.y[1] - q.y[0]) * 0.3), (q.z[0] + q.z[1]) / 2);
    // A wall of the room gets the soft light and some of the main light.
    this.room.draw(this.r, q, U.uAbove.value.clone().add(U.uBelow.value).multiplyScalar(0.6).add(U.uSunC.value.clone().multiplyScalar(0.22)), U.uRoomC.value); this.under('#e65e2a');
  }
  /** What cars see below themselves: a track of this colour. */
  under(c: Color) { lin(c, U.uUnder.value).multiply(U.uAbove.value.clone().add(U.uSunC.value.clone().multiplyScalar(0.55 * Math.max(0, U.uSun.value.y)))); }
  size(cssW: number, cssH: number, q: Quality) {
    const s = Math.max(0.5, Math.min(q.scale, Math.max(1, devicePixelRatio) * (q.scale < 1 ? q.scale : 1), Math.sqrt(q.pixels / (cssW * cssH)))), w = Math.max(2, Math.round(cssW * s)), h = Math.max(2, Math.round(cssH * s)); if (w === this.w && h === this.h && q === this.q && this.main) return;
    const same = q === this.q && this.still; this.q = q; this.w = w; this.h = h; this.r.setPixelRatio(1); this.r.setSize(w, h, false); this.main?.dispose(); [...this.half, ...this.glow].forEach((t) => t.dispose()); this.half = []; this.glow = [];
    const type = handheld ? THREE.UnsignedByteType : THREE.HalfFloatType, T = (a: number, b: number, o: object = {}) => new THREE.WebGLRenderTarget(Math.max(2, a), Math.max(2, b), { type, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, ...o });
    this.main = T(w, h, { depthBuffer: true, samples: q.samples }); if (q.dof) this.half = [T(w >> 1, h >> 1), T(w >> 1, h >> 1)]; if (q.bloom) { this.glow = [T(w >> 2, h >> 2), T(w >> 2, h >> 2)]; if (!handheld) this.glow.push(T(w >> 4, h >> 4), T(w >> 4, h >> 4)); }
    if (!same) { this.still?.dispose(); this.move?.dispose(); this.still = q.still ? depthMap(q.still) : null; this.move = q.move ? depthMap(q.move) : null; for (const m of [this.still, this.move]) if (m) { this.r.setRenderTarget(m); this.r.clear(true, true, false); } this.r.setRenderTarget(null); U.uShPx.value.set(1 / (q.still || 1), 1 / (q.move || 1)); U.uStillOn.value = 0; U.uMoveOn.value = 0; U.tStill.value = this.still?.depthTexture ?? this.none; U.tMove.value = this.move?.depthTexture ?? this.none; this.stale = true; }
  }
  /** Behind everything. Only seen without a room, when a car is cut out for a picture. */ readonly back = new THREE.Color(0, 0, 0);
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
  private run(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { paint(this.r, m, to); }
  private soften(a: THREE.WebGLRenderTarget, b: THREE.WebGLRenderTarget, times: number) { for (let i = 0; i < times; i++) for (const [from, to, x, y] of [[a, b, 1, 0], [b, a, 0, 1]] as const) { this.blur.uniforms.tC!.value = from.texture; (this.blur.uniforms.d!.value as THREE.Vector2).set(x / a.width, y / a.height).multiplyScalar(1 + i); this.run(this.blur, to); } }
  render(scene: THREE.Scene, cam: THREE.Camera, to: THREE.WebGLRenderTarget | null = null) {
    const m = this.main!, e = this.end.uniforms; this.r.setRenderTarget(m); this.r.setClearColor(this.back, handheld ? 0 : 1); this.r.clear(true, true, false); this.r.render(scene, cam);
    if (this.q.dof) { this.down.uniforms.tC!.value = m.texture; (this.down.uniforms.px!.value as THREE.Vector2).set(1 / m.width, 1 / m.height); this.run(this.down, this.half[0]!); this.disc.uniforms.tC!.value = this.half[0]!.texture; (this.disc.uniforms.px!.value as THREE.Vector2).set(1 / this.half[0]!.width, 1 / this.half[0]!.height); this.disc.uniforms.uR!.value = Math.max(3, this.h / 200); this.run(this.disc, this.half[1]!); e.tD!.value = this.half[1]!.texture; }
    if (this.q.bloom) { const [a, b, c, d] = this.glow; this.bright.uniforms.tC!.value = m.texture; (this.bright.uniforms.px!.value as THREE.Vector2).set(1 / m.width, 1 / m.height); this.run(this.bright, a!); this.soften(a!, b!, 1); e.tB!.value = a!.texture; if (c) { this.blur.uniforms.tC!.value = a!.texture; (this.blur.uniforms.d!.value as THREE.Vector2).set(1.5 / a!.width, 0); this.run(this.blur, c); this.soften(c, d!, 2); e.tB2!.value = c.texture; } }
    e.tC!.value = m.texture; e.uBloom!.value = this.q.bloom ? (handheld ? 0.8 : 0.75) : 0; e.uDof!.value = this.q.dof ? 1 : 0; e.uFade!.value = this.fade; this.run(this.end, to);
  }
}
