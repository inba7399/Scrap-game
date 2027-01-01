/** Names above the other cars, and what a driver shouts. */
import * as THREE from 'three';
import { handheld } from '../../device.ts';
import { U } from './gl.ts';

const font = (px: number) => `italic 800 ${px}px "Segoe UI", Roboto, "Helvetica Neue", system-ui, sans-serif`;
function draw(text: string, color: string, loud: boolean): { t: THREE.CanvasTexture; w: number } {
  const c = document.createElement('canvas'), x = c.getContext('2d')!; x.font = font(38); const w = Math.min(420, x.measureText(text).width + (loud ? 56 : 62)); c.width = Math.ceil(w); c.height = 64; x.font = font(38); x.textBaseline = 'middle'; x.lineJoin = 'round';
  const slant = 10, box = (a: number) => { x.beginPath(); x.moveTo(a + slant, 6 + a); x.lineTo(w - a - 2, 6 + a); x.lineTo(w - a - slant - 2, 58 - a); x.lineTo(a, 58 - a); x.closePath(); }; box(1); x.fillStyle = loud ? '#fff' : 'rgba(14,16,24,0.78)'; x.fill();
  if (!loud) { x.fillStyle = color; x.beginPath(); x.moveTo(12, 8); x.lineTo(28, 8); x.lineTo(18, 57); x.lineTo(2, 57); x.closePath(); x.fill(); } x.fillStyle = loud ? color : '#fff'; x.fillText(text, loud ? 28 : 38, 33, w - 54); const t = new THREE.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return { t, w: w / 64 };
}
const mat = () => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, defines: handheld ? { PHONE: 1 } : {}, uniforms: { tT: { value: null }, uS: { value: new THREE.Vector2(1, 1) }, uA: { value: 1 }, uExp: U.uExp },
  vertexShader: `uniform vec2 uS; out vec2 vUv; void main() { vUv = uv; vec4 p = viewMatrix * vec4(modelMatrix[3].xyz, 1.0); float k = clamp(-p.z * 0.030, 0.12, 1.1); p.xy += position.xy * uS * k; gl_Position = projectionMatrix * p; }`,
  fragmentShader: `layout(location = 0) out vec4 o; uniform sampler2D tT; uniform float uA, uExp; in vec2 vUv; void main() { vec4 c = texture(tT, vUv); if (c.a < 0.03) discard;
  #ifdef PHONE
  o = vec4(c.rgb * 0.95, c.a * uA);
  #else
  o = vec4(c.rgb * c.rgb * 0.95, c.a * uA);
  #endif
  }` });
export const SHOUTS = ['Beep beep!', 'Ha ha!', 'Oops!', 'Nice one!', 'Watch out!', 'Catch me!'];
export class Label {
  readonly name: THREE.Mesh; readonly shout: THREE.Mesh; private until = 0; private size = 1;
  constructor(text: string, private color: string) { const g = new THREE.PlaneGeometry(1, 1), make = () => { const m = new THREE.Mesh(g, mat()); m.frustumCulled = false; m.renderOrder = 30; m.visible = false; m.userData.skip = true; return m; }; this.name = make(); this.shout = make(); this.set(this.name, text, color, false); }
  private set(m: THREE.Mesh, text: string, color: string, loud: boolean) { const d = draw(text, color, loud), u = (m.material as THREE.ShaderMaterial).uniforms; (u.tT!.value as THREE.Texture | null)?.dispose(); u.tT!.value = d.t; (u.uS!.value as THREE.Vector2).set(d.w, 1); if (loud) this.size = d.w; }
  say(n: number, t: number) { this.set(this.shout, SHOUTS[n % SHOUTS.length]!, '#c8281e', true); this.until = t + 2.2; void this.color; }
  /** (x, y, z): the car, (ux, uy, uz): its up. */
  frame(x: number, y: number, z: number, ux: number, uy: number, uz: number, t: number, show: boolean, d: number) {
    /* Close to the camera a name would cover half the picture. */ const near = Math.min(1, (d - 5) / 2.5); show &&= near > 0.02; this.name.visible = show; if (show) (this.name.material as THREE.ShaderMaterial).uniforms.uA!.value = near; if (show) this.name.position.set(x + ux * 1.75, y + uy * 1.75, z + uz * 1.75); const left = this.until - t; this.shout.visible = left > 0;
    if (left > 0) { const k = left > 1.95 ? (2.2 - left) / 0.25 : 1, u = (this.shout.material as THREE.ShaderMaterial).uniforms, s = 1.35 * k * (1 + 0.25 * Math.sin(Math.min(1, (2.2 - left) * 3) * Math.PI)); (u.uS!.value as THREE.Vector2).set(this.size * s, s); u.uA!.value = Math.min(1, left * 4); this.shout.position.set(x + ux * 2.5, y + uy * 2.5, z + uz * 2.5); }
  }
  hide() { this.name.visible = this.shout.visible = false; }
  dispose() { for (const m of [this.name, this.shout]) { ((m.material as THREE.ShaderMaterial).uniforms.tT!.value as THREE.Texture | null)?.dispose(); (m.material as THREE.Material).dispose(); m.removeFromParent(); } this.name.geometry.dispose(); }
}
