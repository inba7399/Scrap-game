/** The light of the 3D picture: the same on the board and in the icons. One soft lamp from the upper left, and a bright room made in code all around, which fills the shadows and shines on the plastic. */
import * as THREE from 'three';

export type LightQuality = 'low' | 'medium' | 'high';
export interface Light {
  readonly key: THREE.DirectionalLight;
  /** The shadows cover this much ground, in units, around a middle. Small is sharp. */ cover(width: number, depth: number, x?: number, z?: number): void;
  /** Takes everything out of the scene again. */ dispose(): void;
}
/** The direction the lamp shines from. */ export const SUN = new THREE.Vector3(-0.42, 1, 0.55).normalize();

/** A bright room, by direction: how much light comes from above, from the front, the back, the sides and from the floor. With the lamp, something white is just white on top and in front, and clearly darker on its right. */
function room(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const s = new THREE.Scene(), g = new THREE.SphereGeometry(10, 24, 16), P = g.getAttribute('position'), col = new Float32Array(P.count * 3), c = new THREE.Color(), up = new THREE.Color('#e4f0ff').multiplyScalar(0.62), front = new THREE.Color('#fff8f0').multiplyScalar(1.02), back = new THREE.Color('#dfe9f6').multiplyScalar(0.5), down = new THREE.Color('#e9dcd2').multiplyScalar(0.42);
  for (let i = 0; i < P.count; i++) { const x = P.getX(i) / 10, y = P.getY(i) / 10, z = P.getZ(i) / 10; c.copy(back).lerp(front, Math.min(1, Math.max(0, 0.45 + 0.6 * z - 0.12 * x))).lerp(y > 0 ? up : down, Math.min(1, Math.abs(y) ** 1.3 * 1.15)).toArray(col, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const lamp = (x: number, y: number, z: number, w: number, h: number, k: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  lamp(-4.5, 6.5, 4, 3.2, 2.4, 5); lamp(6.5, 3, 2, 1.2, 4, 1.8);
  const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(s, 0.03, 0.1, 50, { size: 128 }); pm.dispose(); s.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); return t;
}
export function light(scene: THREE.Scene, renderer: THREE.WebGLRenderer, quality: LightQuality = 'medium'): Light {
  renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const env = room(renderer), key = new THREE.DirectionalLight('#fff3e4', 1.66), size = { low: 512, medium: 1024, high: 2048 }[quality]; scene.environment = env.texture; scene.environmentIntensity = 0.84;
  key.castShadow = true; key.shadow.mapSize.set(size, size); key.shadow.radius = quality === 'low' ? 2 : 3.5; key.shadow.intensity = 0.72; scene.add(key, key.target);
  const cover = (w: number, d: number, x = 0, z = 0) => {
    const r = Math.hypot(w, d) / 2 + 1, cam = key.shadow.camera; key.target.position.set(x, 0, z); key.position.set(x, 0, z).addScaledVector(SUN, r + 6); cam.left = cam.bottom = -r; cam.right = cam.top = r; cam.near = 0.5; cam.far = r * 2 + 12; cam.updateProjectionMatrix();
    key.shadow.bias = -0.0008; key.shadow.normalBias = (r * 2 / size) * 1.4; key.shadow.needsUpdate = true;
  };
  cover(12, 12);
  return { key, cover, dispose() { scene.remove(key, key.target); key.dispose(); if (scene.environment === env.texture) scene.environment = null; env.dispose(); } };
}
/** Lies on the board and shows nothing but the shadows that fall on it. */
export function ground(width: number, depth: number): THREE.Mesh { const m = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), new THREE.ShadowMaterial({ color: '#16305c', opacity: 0.25, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; return m; }
