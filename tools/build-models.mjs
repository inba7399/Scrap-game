// Packs art/out/<set>/*.glb into client/public/models/<set>.glb for the game.
// Colour and material kind go into the vertices, so the whole game needs one shader.
import { readdirSync, mkdirSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, weld } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';

const KINDS = ['paint', 'metal', 'rust', 'wood', 'rubber', 'cloth', 'fur', 'skin', 'glow', 'glass', 'stone'];
const set = process.argv[2], keep = process.argv.includes('--keep-nodes');
if (!set) { console.error('usage: node tools/build-models.mjs <set> [--keep-nodes]'); process.exit(1); }
const src = join('art/out', set), dst = 'client/public/models';
mkdirSync(dst, { recursive: true });
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const out = new Document(), buf = out.createBuffer(), scene = out.createScene(set);
const toSrgb = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
const mulP = (m, x, y, z) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
const mulN = (m, x, y, z) => { const v = [m[0] * x + m[4] * y + m[8] * z, m[1] * x + m[5] * y + m[9] * z, m[2] * x + m[6] * y + m[10] * z], l = Math.hypot(...v) || 1; return v.map((q) => q / l); };
const mat = out.createMaterial('ink');
const report = [], warn = new Set();

/** One mesh from many primitives, each with its own matrix. */
function bake(name, prims) {
  const pos = [], nor = [], col = [], idx = [];
  for (const { prim, m } of prims) {
    const P = prim.getAttribute('POSITION'), N = prim.getAttribute('NORMAL'), C = prim.getAttribute('COLOR_0'), I = prim.getIndices(), k = prim.getMaterial(), base = pos.length / 3;
    if (!P || prim.getMode() !== 4) continue;
    const kindName = (k?.getName() ?? 'paint').split(/[_.]/)[0]; let kind = KINDS.indexOf(kindName);
    if (kind < 0) { warn.add(`${name}: unknown material kind "${k?.getName()}"`); kind = 0; }
    const f = k?.getBaseColorFactor() ?? [1, 1, 1, 1], flip = m[0] * (m[5] * m[10] - m[6] * m[9]) - m[4] * (m[1] * m[10] - m[2] * m[9]) + m[8] * (m[1] * m[6] - m[2] * m[5]) < 0;
    const v = [0, 0, 0], c = [1, 1, 1, 1];
    for (let i = 0; i < P.getCount(); i++) {
      P.getElement(i, v); pos.push(...mulP(m, ...v));
      if (N) { N.getElement(i, v); nor.push(...mulN(m, ...v)); } else nor.push(0, 1, 0);
      if (C) C.getElement(i, c);
      for (let q = 0; q < 3; q++) col.push(Math.round(255 * Math.min(1, toSrgb(f[q] * c[q]))));
      col.push(kind * 16 + 8);
    }
    const n = I ? I.getCount() : P.getCount();
    for (let i = 0; i < n; i += 3) { const a = [0, 1, 2].map((q) => base + (I ? I.getScalar(i + q) : i + q)); idx.push(...(flip ? [a[0], a[2], a[1]] : a)); }
  }
  if (!pos.length) return null;
  const acc = (type, arr, norm = false) => out.createAccessor().setType(type).setArray(arr).setNormalized(norm).setBuffer(buf);
  const p = out.createPrimitive().setMaterial(mat).setAttribute('POSITION', acc('VEC3', new Float32Array(pos))).setAttribute('NORMAL', acc('VEC3', new Float32Array(nor))).setAttribute('COLOR_0', acc('VEC4', new Uint8Array(col), true)).setIndices(acc('SCALAR', new Uint32Array(idx)));
  return { mesh: out.createMesh(name).addPrimitive(p), tris: idx.length / 3 };
}
const ID = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

for (const file of readdirSync(src).filter((f) => f.endsWith('.glb')).sort()) {
  const id = basename(file, '.glb'), doc = await io.read(join(src, file)), root = out.createNode(id); let tris = 0;
  scene.addChild(root);
  if (keep) {
    const walk = (n, to) => {
      const q = out.createNode(n.getName()).setTranslation(n.getTranslation()).setRotation(n.getRotation()).setScale(n.getScale()); to.addChild(q);
      if (n.getMesh()) { const b = bake(`${id}_${n.getName()}`, n.getMesh().listPrimitives().map((prim) => ({ prim, m: ID }))); if (b) { q.setMesh(b.mesh); tris += b.tris; } }
      n.listChildren().forEach((c) => walk(c, q));
    };
    doc.getRoot().listScenes()[0].listChildren().forEach((n) => walk(n, root));
  } else {
    const still = [], moving = new Map();
    const walk = (n, group) => {
      const g = n.getName().startsWith('m_') ? n.getName() : group, to = g ? (moving.get(g) ?? moving.set(g, []).get(g)) : still;
      n.getMesh()?.listPrimitives().forEach((prim) => to.push({ prim, m: n.getWorldMatrix() })); n.listChildren().forEach((c) => walk(c, g));
    };
    doc.getRoot().listScenes()[0].listChildren().forEach((n) => walk(n, ''));
    for (const [name, prims] of [['base', still], ...moving]) { const b = bake(`${id}_${name}`, prims); if (!b) continue; root.addChild(out.createNode(name).setMesh(b.mesh)); tris += b.tris; }
  }
  report.push([id, tris]);
}
await out.transform(weld(), dedup(), prune(), meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 14, quantizeNormal: 10 }));
const file = join(dst, `${set}.glb`);
await io.write(file, out);
console.log(report.map(([n, t]) => `${n}:${t}`).join('  ')); for (const w of warn) console.log('WARN', w);
console.log(`${report.length} models, ${report.reduce((a, r) => a + r[1], 0)} triangles, ${(statSync(file).size / 1024).toFixed(0)} KB -> ${file}`);
