/** Small pictures of tokens and landmarks for the screens, made with the same light and ink as the table, on a transparent ground. */
import * as THREE from 'three';
import { RIGHT } from './camera.ts';
import { at, put, type Model } from './geo.ts';
import { U, type Pipeline } from './gl.ts';
import { Thing } from './parts.ts';

const TO_EYE = new THREE.Vector3(0.5255, 0.6691, 0.5255);
/** Gives a function that draws one model into a data address; called with null it cleans up. */
export function snapshots(pipe: Pipeline, n: number) {
  const rt = new THREE.WebGLRenderTarget(n, n, { samples: 4 }), scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 30), px = new Uint8Array(n * n * 4), c = document.createElement('canvas'), g = c.getContext('2d')!, im = g.createImageData(n, n), b = new THREE.Box3(), v = new THREE.Vector3(), color = new THREE.Color(), up = new THREE.Vector3().crossVectors(TO_EYE, RIGHT); c.width = c.height = n;
  return (m: Model | null): string => {
    if (!m) { rt.dispose(); return ''; }
    // Landmarks look along +z; turned so that they show their front and a little of their right side.
    const t = new Thing(false).set(put(m, at(0, 0, 0, 0.5))), ink = U.uInk.value, on = U.uShOn.value, pool = U.uPool.value.clone(), r = pipe.r; t.detail(true); scene.add(t.node); b.makeEmpty();
    const pos = (t.node.children[0] as THREE.Mesh).geometry.getAttribute('position'); for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); b.expandByPoint(v.set(v.dot(RIGHT), v.dot(up), 0)); }
    const half = Math.max(b.max.x - b.min.x, b.max.y - b.min.y) / 2 * 1.07, x = (b.min.x + b.max.x) / 2, y = (b.min.y + b.max.y) / 2; cam.left = cam.bottom = -half; cam.right = cam.top = half; cam.updateProjectionMatrix(); cam.position.set(0, 0, 0).addScaledVector(RIGHT, x).addScaledVector(up, y); v.copy(cam.position); cam.position.addScaledVector(TO_EYE, 12); cam.lookAt(v); cam.updateMatrixWorld();
    const faint = U.uFaint.value, eye = U.uEye.value.clone(); U.uFaint.value = 0; U.uEye.value.copy(TO_EYE); U.uInk.value = (half * 2 / n) * (n / 110); U.uShOn.value = 0; U.uPool.value.set(0, 0, 1e4, 2e4); const alpha = r.getClearAlpha(); r.getClearColor(color); r.setClearColor(0, 0); r.setRenderTarget(rt); r.clear(true, true, false); r.render(scene, cam); r.readRenderTargetPixels(rt, 0, 0, n, n, px); r.setRenderTarget(null); r.setClearColor(color, alpha); U.uInk.value = ink; U.uFaint.value = faint; U.uEye.value.copy(eye); U.uShOn.value = on; U.uPool.value.copy(pool); t.dispose();
    // Upside down and mixed with the empty ground at the edges: both are put right here.
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = ((n - 1 - j) * n + i) * 4, o = (j * n + i) * 4, w = px[a + 3]!; im.data[o + 3] = w; for (let q = 0; q < 3; q++) im.data[o + q] = w ? Math.min(255, (px[a + q]! * 255) / w) : 0; }
    g.putImageData(im, 0, 0); return c.toDataURL('image/png');
  };
}
