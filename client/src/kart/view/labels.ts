/** Paper labels above karts: names, and what a driver shouts. */
import * as THREE from 'three';
import { handheld } from '../../device.ts';
import { U } from './gl.ts';

const font = (px: number) => `800 ${px}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
function draw(text: string, color: string, loud: boolean): { t: THREE.CanvasTexture; w: number } {
  const c = document.createElement('canvas'), x = c.getContext('2d')!; x.font = font(40); const w = Math.min(420, x.measureText(text).width + (loud ? 60 : 64)); c.width = Math.ceil(w); c.height = 64; x.font = font(40); x.textBaseline = 'middle';
  // Torn paper: a slightly uneven outline.
  x.fillStyle = loud ? '#f6ecd6' : '#d2ab7c'; x.beginPath(); const n = 18, e = () => (Math.random() - 0.5) * 3; x.moveTo(4, 6); for (let i = 1; i <= n; i++) x.lineTo(4 + ((w - 8) * i) / n, 5 + e()); x.lineTo(w - 4, 58); for (let i = n - 1; i >= 0; i--) x.lineTo(4 + ((w - 8) * i) / n, 59 + e()); x.closePath(); x.fill();
  if (!loud) { x.fillStyle = color; x.beginPath(); x.arc(24, 32, 11, 0, 7); x.fill(); x.strokeStyle = '#3b2a1c'; x.lineWidth = 3; x.stroke(); } x.fillStyle = loud ? color : '#3b2a1c'; x.fillText(text, loud ? 30 : 44, 34, w - 52); const t = new THREE.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return { t, w: w / 64 };
}
const mat = () => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, defines: handheld ? { PHONE: 1 } : {}, uniforms: { tT: { value: null }, uS: { value: new THREE.Vector2(1, 1) }, uA: { value: 1 }, uExp: U.uExp },
  vertexShader: `uniform vec2 uS; out vec2 vUv; void main() { vUv = uv; vec4 p = viewMatrix * vec4(modelMatrix[3].xyz, 1.0); float k = clamp(-p.z * 0.034, 0.12, 1.25); p.xy += position.xy * uS * k; gl_Position = projectionMatrix * p; }`,
  fragmentShader: `layout(location = 0) out vec4 o; uniform sampler2D tT; uniform float uA, uExp; in vec2 vUv; void main() { vec4 c = texture(tT, vUv); if (c.a < 0.05) discard;
  #ifdef PHONE
  o = vec4(c.rgb * 0.95, c.a * uA);
  #else
  o = vec4(c.rgb * c.rgb * 0.95, c.a * uA);
  #endif
  }` });
export const SHOUTS = ['Honk!', 'Ha ha!', 'Oops!', 'Nice one!', 'Watch out!', 'Catch me!'];
export class Label {
  readonly name: THREE.Mesh; readonly shout: THREE.Mesh; private until = 0; private size = 1;
  constructor(private text: string, color: string) { const g = new THREE.PlaneGeometry(1, 1), make = () => { const m = new THREE.Mesh(g, mat()); m.frustumCulled = false; m.renderOrder = 30; m.visible = false; m.userData.skip = true; return m; }; this.name = make(); this.shout = make(); this.set(this.name, text, color, false); }
  private set(m: THREE.Mesh, text: string, color: string, loud: boolean) { const d = draw(text, color, loud), u = (m.material as THREE.ShaderMaterial).uniforms; (u.tT!.value as THREE.Texture | null)?.dispose(); u.tT!.value = d.t; (u.uS!.value as THREE.Vector2).set(d.w, 1); if (loud) this.size = d.w; }
  say(n: number, t: number) { this.set(this.shout, SHOUTS[n % SHOUTS.length]!, '#a8322a', true); this.until = t + 2.2; }
  frame(x: number, y: number, z: number, t: number, show: boolean) {
    this.name.visible = show; if (show) this.name.position.set(x, y + 2.15, z); const left = this.until - t; this.shout.visible = left > 0;
    if (left > 0) { const k = left > 1.95 ? (2.2 - left) / 0.25 : 1, u = (this.shout.material as THREE.ShaderMaterial).uniforms, s = 1.35 * k * (1 + 0.25 * Math.sin(Math.min(1, (2.2 - left) * 3) * Math.PI)); (u.uS!.value as THREE.Vector2).set(this.size * s, s); u.uA!.value = Math.min(1, left * 4); this.shout.position.set(x, y + 2.9, z); }
  }
  dispose() { for (const m of [this.name, this.shout]) { ((m.material as THREE.ShaderMaterial).uniforms.tT!.value as THREE.Texture | null)?.dispose(); (m.material as THREE.Material).dispose(); m.removeFromParent(); } this.name.geometry.dispose(); void this.text; }
}
