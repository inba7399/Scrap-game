// Packs art/out/kart/<set>/*.glb into client/public/kart/<set>.glb. Usage: node tools/build-kart-models.mjs <set> [--rig] [--noao] [--err=0.05]
// Colour and material kind go into the vertices, soft shadow in corners (ambient occlusion) is baked into the colour. --rig keeps the node tree; the sets cars and track always do.
// --err: how far the simpler version may differ, as a part of the size of each piece. Higher = fewer triangles.
// Cars: lacquer is white in the model (grey = a darker shade), the game paints it. Wheels m_wheelFL, FR, BL, BR, a blower m_blower, all else below m_body; empties e_exhaustL, e_exhaustR.
// A file <id>~.glb beside <id>.glb is that model's simple version, made by hand; without it the packer makes one.
import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { Document, Logger, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { prune, quantize } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

/** Same order as KINDS in client/src/kart/view/kinds.ts. */
export const KINDS = ['track', 'plastic', 'lacquer', 'gloss', 'chrome', 'metal', 'dark', 'rubber', 'glass', 'glow', 'screen', 'wood', 'floor', 'carpet', 'concrete', 'wall', 'card', 'paper', 'cloth', 'plush', 'leaf', 'stone', 'run', 'jelly'];
const set = process.argv[2], cars = set === 'cars', rig = cars || set === 'track' || process.argv.includes('--rig'), AO = !process.argv.includes('--noao'), ERR = Number(process.argv.find((a) => a.startsWith('--err='))?.slice(6) ?? (cars ? 0.14 : 0.05));
/** Triangles of a car seen from far away. */ const CAR_LOW = 1350;
if (!set || !(ERR > 0 && ERR <= 1)) { console.error('usage: node tools/build-kart-models.mjs <set> [--rig] [--noao] [--err=0.05]'); process.exit(1); }
const src = join('art/out/kart', set), dst = 'client/public/kart'; mkdirSync(dst, { recursive: true });
await MeshoptEncoder.ready; await MeshoptDecoder.ready; await MeshoptSimplifier.ready; MeshoptSimplifier.useExperimentalFeatures = true;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const out = new Document().setLogger(new Logger(Logger.Verbosity.WARN)), buf = out.createBuffer(), scene = out.createScene(set), mat = out.createMaterial('craft'), warn = new Set(), report = [];
const srgb = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055), lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const mulP = (m, x, y, z) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
const mulN = (m, x, y, z) => { const a = m[0], b = m[4], c = m[8], d = m[1], e = m[5], f = m[9], g = m[2], h = m[6], i = m[10], v = [(e * i - f * h) * x + (f * g - d * i) * y + (d * h - e * g) * z, (c * h - b * i) * x + (a * i - c * g) * y + (b * g - a * h) * z, (b * f - c * e) * x + (c * d - a * f) * y + (a * e - b * d) * z], l = Math.hypot(...v) || 1, s = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g) < 0 ? -1 : 1; return v.map((q) => (q / l) * s); };

/** Triangles in a grid of cells, for rays. */
class Rays {
  constructor(tris) {
    this.t = tris; const n = tris.length / 9; this.lo = [1e9, 1e9, 1e9]; const hi = [-1e9, -1e9, -1e9];
    for (let i = 0; i < tris.length; i++) { const a = i % 3; this.lo[a] = Math.min(this.lo[a], tris[i]); hi[a] = Math.max(hi[a], tris[i]); }
    const s = [0, 1, 2].map((a) => Math.max(1e-3, hi[a] - this.lo[a])); this.size = Math.max(...s); this.c = Math.max(1e-3, Math.cbrt((s[0] * s[1] * s[2]) / Math.max(1, Math.min(60000, n * 2))), this.size / 60); this.g = s.map((q) => Math.max(1, Math.ceil(q / this.c + 1e-6))); this.cells = new Map();
    for (let i = 0; i < n; i++) { const a = [0, 1, 2].map((q) => Math.floor((Math.min(tris[i * 9 + q], tris[i * 9 + 3 + q], tris[i * 9 + 6 + q]) - this.lo[q]) / this.c)), b = [0, 1, 2].map((q) => Math.floor((Math.max(tris[i * 9 + q], tris[i * 9 + 3 + q], tris[i * 9 + 6 + q]) - this.lo[q]) / this.c)); for (let x = a[0]; x <= b[0]; x++) for (let y = a[1]; y <= b[1]; y++) for (let z = a[2]; z <= b[2]; z++) { const k = x + this.g[0] * 2 * (y + this.g[1] * 2 * z), l = this.cells.get(k); l ? l.push(i) : this.cells.set(k, [i]); } }
  }
  /** Distance to the first hit, or Infinity. */
  cast(o, d, far) {
    const p = [0, 1, 2].map((a) => Math.floor((o[a] - this.lo[a]) / this.c)), st = d.map((q) => (q > 0 ? 1 : -1)), td = d.map((q) => this.c / Math.max(1e-9, Math.abs(q))), tm = [0, 1, 2].map((a) => ((d[a] > 0 ? (p[a] + 1) * this.c + this.lo[a] - o[a] : o[a] - this.lo[a] - p[a] * this.c) / Math.max(1e-9, Math.abs(d[a])))); let t = 0, best = Infinity; const T = this.t;
    for (let k = 0; k < 200 && t <= far; k++) {
      if (p[0] >= 0 && p[1] >= 0 && p[2] >= 0 && p[0] <= this.g[0] && p[1] <= this.g[1] && p[2] <= this.g[2]) for (const i of this.cells.get(p[0] + this.g[0] * 2 * (p[1] + this.g[1] * 2 * p[2])) ?? []) {
        const q = i * 9, ax = T[q], ay = T[q + 1], az = T[q + 2], e1x = T[q + 3] - ax, e1y = T[q + 4] - ay, e1z = T[q + 5] - az, e2x = T[q + 6] - ax, e2y = T[q + 7] - ay, e2z = T[q + 8] - az;
        const hx = d[1] * e2z - d[2] * e2y, hy = d[2] * e2x - d[0] * e2z, hz = d[0] * e2y - d[1] * e2x, det = e1x * hx + e1y * hy + e1z * hz; if (Math.abs(det) < 1e-12) continue;
        const f = 1 / det, sx = o[0] - ax, sy = o[1] - ay, sz = o[2] - az, u = f * (sx * hx + sy * hy + sz * hz); if (u < 0 || u > 1) continue;
        const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = f * (d[0] * qx + d[1] * qy + d[2] * qz); if (v < 0 || u + v > 1) continue;
        const h = f * (e2x * qx + e2y * qy + e2z * qz); if (h > 1e-4 && h < best) best = h;
      }
      const a = tm[0] < tm[1] ? (tm[0] < tm[2] ? 0 : 2) : tm[1] < tm[2] ? 1 : 2; t = tm[a]; if (best <= t) return best; p[a] += st[a]; tm[a] += td[a];
    }
    return best;
  }
}
const DIRS = Array.from({ length: 28 }, (_, i) => { const z = 1 - (i + 0.5) / 28, r = Math.sqrt(1 - z * z), a = i * 2.399963; return [r * Math.cos(a), r * Math.sin(a), z]; });

const LIT = new Set(['glow', 'screen', 'run']), LACQUER = KINDS.indexOf('lacquer'), SCREEN = KINDS.indexOf('screen');
function collect(prims) { // prims: { prim, m (into the mesh's own space), w (into the model's space) }
  const pos = [], nor = [], col = [], idx = [], wp = [], wn = [], lit = [];
  for (const { prim, m, w } of prims) {
    const P = prim.getAttribute('POSITION'), N = prim.getAttribute('NORMAL'), C = prim.getAttribute('COLOR_0'), I = prim.getIndices(), k = prim.getMaterial(), base = pos.length / 3; if (!P || prim.getMode() !== 4) continue;
    const kindName = (k?.getName() ?? '').split(/[_.]/)[0]; let kind = KINDS.indexOf(kindName); if (kind < 0) { warn.add(`unknown material kind "${k?.getName()}"`); kind = 1; }
    const f = k?.getBaseColorFactor() ?? [1, 1, 1, 1], det = m[0] * (m[5] * m[10] - m[6] * m[9]) - m[4] * (m[1] * m[10] - m[2] * m[9]) + m[8] * (m[1] * m[6] - m[2] * m[5]), v = [0, 0, 0], c = [1, 1, 1, 1];
    for (let i = 0; i < P.getCount(); i++) {
      P.getElement(i, v); pos.push(...mulP(m, ...v)); wp.push(...mulP(w, ...v)); if (N) N.getElement(i, v); else { v[0] = 0; v[1] = 1; v[2] = 0; } nor.push(...mulN(m, ...v)); wn.push(...mulN(w, ...v));
      if (C) C.getElement(i, c); col.push(f[0] * c[0], f[1] * c[1], f[2] * c[2], kind); lit.push(LIT.has(KINDS[kind]));
    }
    const n = I ? I.getCount() : P.getCount(); for (let i = 0; i < n; i += 3) { const a = [0, 1, 2].map((q) => base + (I ? I.getScalar(i + q) : i + q)); idx.push(...(det < 0 ? [a[0], a[2], a[1]] : a)); }
  }
  return pos.length ? { pos, nor, col, idx, wp, wn, lit } : null;
}
function shade(parts) {
  const tris = []; for (const p of parts) for (let i = 0; i < p.idx.length; i++) tris.push(...p.wp.slice(p.idx[i] * 3, p.idx[i] * 3 + 3)); if (!tris.length) return;
  const R = new Rays(new Float32Array(tris)), far = Math.min(R.size * 0.45, 6), eps = R.size * 0.0015 + 0.002;
  for (const p of parts) for (let i = 0; i < p.lit.length; i++) {
    if (p.lit[i]) continue; const n = p.wn.slice(i * 3, i * 3 + 3), o = [0, 1, 2].map((a) => p.wp[i * 3 + a] + n[a] * eps), up = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]; let tx = [up[1] * n[2] - up[2] * n[1], up[2] * n[0] - up[0] * n[2], up[0] * n[1] - up[1] * n[0]]; const l = Math.hypot(...tx); tx = tx.map((q) => q / l); const ty = [n[1] * tx[2] - n[2] * tx[1], n[2] * tx[0] - n[0] * tx[2], n[0] * tx[1] - n[1] * tx[0]];
    let s = 0, W = 0; for (const d of DIRS) { const w = d[2], h = R.cast(o, [0, 1, 2].map((a) => tx[a] * d[0] + ty[a] * d[1] + n[a] * d[2]), far); W += w; s += w * (h === Infinity || h > far ? 1 : (h / far) ** 0.7 * 0.8); }
    // Light that bounces in a corner takes on the colour of the corner: dark corners get warmer, not grey.
    const a = 0.25 + 0.75 * (s / W); for (let q = 0; q < 3; q++) { const c = p.col[i * 4 + q]; p.col[i * 4 + q] = c * (a / (1 - Math.min(0.9, c) * (1 - a))); }
  }
}
/** Texture places in units, seen from the flattest side of each face. Every loose piece gets its own spot in the pattern, and grain runs along its length. */
const GRAIN = new Set(['track', 'metal', 'card', 'wood', 'floor'].map((k) => KINDS.indexOf(k)));
function unwrap(p) {
  const n = p.pos.length / 3, boss = Array.from({ length: n }, (_, i) => i), find = (i) => { while (boss[i] !== i) i = boss[i] = boss[boss[i]]; return i; }, spot = new Map();
  for (let i = 0; i < n; i++) { const k = `${Math.round(p.pos[i * 3] * 2000)},${Math.round(p.pos[i * 3 + 1] * 2000)},${Math.round(p.pos[i * 3 + 2] * 2000)},${p.col[i * 4 + 3]}`, j = spot.get(k); if (j === undefined) spot.set(k, i); else boss[find(i)] = find(j); }
  for (let i = 0; i < p.idx.length; i += 3) { boss[find(p.idx[i])] = find(p.idx[i + 1]); boss[find(p.idx[i + 2])] = find(p.idx[i + 1]); }
  const box = new Map(); for (let i = 0; i < n; i++) { const r = find(i), b = box.get(r) ?? box.set(r, [1e9, 1e9, 1e9, -1e9, -1e9, -1e9, box.size]).get(r); for (let a = 0; a < 3; a++) { b[a] = Math.min(b[a], p.pos[i * 3 + a]); b[3 + a] = Math.max(b[3 + a], p.pos[i * 3 + a]); } }
  const o = { pos: [], nor: [], col: [], uv: [], idx: [] }, seen = new Map();
  for (let i = 0; i < p.idx.length; i += 3) {
    const t = [0, 1, 2].map((q) => p.idx[i + q]), N = [0, 1, 2].map((a) => Math.abs(t.reduce((s, v) => s + p.nor[v * 3 + a], 0))), ax = N[1] >= N[0] && N[1] >= N[2] ? 1 : N[0] > N[2] ? 0 : 2, b = box.get(find(t[0])), len = [0, 1, 2].map((a) => b[3 + a] - b[a]), kind = p.col[t[0] * 4 + 3];
    let u = ax === 0 ? 2 : 0, v = ax === 1 ? 2 : 1; if (GRAIN.has(kind) && len[v] > len[u] * 1.05) [u, v] = [v, u];
    const ou = (b[6] * 0.618034 * 7) % 5, ov = (b[6] * 0.754877 * 11) % 5;
    for (const q of t) { const k = q * 3 + ax; let j = seen.get(k); if (j === undefined) { j = o.pos.length / 3; seen.set(k, j); o.pos.push(...p.pos.slice(q * 3, q * 3 + 3)); o.nor.push(...p.nor.slice(q * 3, q * 3 + 3)); o.col.push(...p.col.slice(q * 4, q * 4 + 4)); /* A screen carries one whole picture, its number says which game runs. */ if (kind === SCREEN) o.uv.push(b[6] + 0.001 + 0.998 * (p.pos[q * 3 + u] - b[u]) / (len[u] || 1), 0.001 + 0.998 * (p.pos[q * 3 + v] - b[v]) / (len[v] || 1)); else o.uv.push(p.pos[q * 3 + u] + ou, p.pos[q * 3 + v] + ov); } o.idx.push(j); }
  }
  // Points that are used together lie together: quicker to draw and smaller to load.
  const [map, k] = MeshoptEncoder.reorderMesh(new Uint32Array(o.idx), true, true), r = { pos: new Array(k * 3), nor: new Array(k * 3), col: new Array(k * 4), uv: new Array(k * 2), idx: o.idx.map((i) => map[i]) };
  for (let i = 0; i < map.length; i++) { const j = map[i]; if (j === 0xffffffff) continue; for (let q = 0; q < 3; q++) { r.pos[j * 3 + q] = o.pos[i * 3 + q]; r.nor[j * 3 + q] = o.nor[i * 3 + q]; } for (let q = 0; q < 4; q++) r.col[j * 4 + q] = o.col[i * 4 + q]; for (let q = 0; q < 2; q++) r.uv[j * 2 + q] = o.uv[i * 2 + q]; }
  return r;
}
const UVS = []; // all texture places, divided by the largest at the end so that they pack into 16 bits
/** Fewer triangles from the same points, for phones and for far away. */
function simpler(p, colors, part = 0.36) {
  const want = Math.floor((p.idx.length / 3) * part) * 3; if (p.idx.length / 3 < (cars ? 24 : 90)) return null;
  const n = p.pos.length / 3, at = new Float32Array(n * 6); for (let i = 0; i < n; i++) { at.set(p.nor.slice(i * 3, i * 3 + 3), i * 6); for (let q = 0; q < 3; q++) at[i * 6 + 3 + q] = colors[i * 4 + q] / 255; }
  // Points that only differ in their texture place count as one, or nothing could be joined across those lines.
  const spot = new Map(), same = Uint32Array.from({ length: n }, (_, i) => { const k = `${Math.round(p.pos[i * 3] * 4000)},${Math.round(p.pos[i * 3 + 1] * 4000)},${Math.round(p.pos[i * 3 + 2] * 4000)},${p.col[i * 4 + 3]},${Math.round(p.nor[i * 3] * 6)},${Math.round(p.nor[i * 3 + 1] * 6)},${Math.round(p.nor[i * 3 + 2] * 6)}`; const j = spot.get(k); if (j !== undefined) return j; spot.set(k, i); return i; });
  const idx = Uint32Array.from(p.idx, (i) => same[i]), [r] = MeshoptSimplifier.simplifyWithAttributes(idx, new Float32Array(p.pos), 3, at, 6, [0.4, 0.4, 0.4, 0.8, 0.8, 0.8], null, want, ERR, ['Prune']);
  return r.length < p.idx.length * 0.8 && r.length ? r : null;
}
function mesh(name, p, own, part) {
  p = unwrap(p);
  const acc = (type, arr, norm = false) => out.createAccessor().setType(type).setArray(arr).setNormalized(norm).setBuffer(buf), col = new Uint8Array(p.col.length);
  for (let i = 0; i < col.length; i += 4) { for (let q = 0; q < 3; q++) col[i + q] = Math.round(255 * Math.min(1, srgb(Math.max(0, p.col[i + q])))); col[i + 3] = p.col[i + 3] * 8 + 4; }
  const A = [['POSITION', acc('VEC3', new Float32Array(p.pos))], ['NORMAL', acc('VEC3', new Float32Array(p.nor))], ['COLOR_0', acc('VEC4', col, true)], ['TEXCOORD_0', acc('VEC2', new Float32Array(p.uv))]]; UVS.push(A[3][1]);
  const one = (idx) => { const q = out.createPrimitive().setMaterial(mat).setIndices(acc('SCALAR', idx)); for (const [n, a] of A) q.setAttribute(n, a); return q; }, low = own === undefined ? simpler(p, col, part) : null;
  const m = out.createMesh(name).addPrimitive(one(new Uint32Array(p.idx))); m.low = low ? out.createMesh(`${name}~`).addPrimitive(one(low)) : null; m.tris = [p.idx.length / 3, (low ?? p.idx).length / 3];
  if (own) { m.low = mesh(`${name}~`, own, null); m.tris[1] = own.idx.length / 3; } return m;
}
const ID = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
/** The meshes of a model: what stands still as one, and each moving piece (a node m_<name>) with its pivot. */
function split(doc) {
  const still = [], moving = new Map(), walk = (n, own) => { if (n.getName().startsWith('m_') && !own) { own = { n, list: [] }; moving.set(n.getName(), own); } n.getMesh()?.listPrimitives().forEach((prim) => { const w = n.getWorldMatrix(); if (own) { const t = own.n.getWorldTranslation(), m = [...w]; m[12] -= t[0]; m[13] -= t[1]; m[14] -= t[2]; own.list.push({ prim, m, w }); } else still.push({ prim, m: w, w }); }); n.listChildren().forEach((c) => walk(c, own)); };
  doc.getRoot().listScenes()[0].listChildren().forEach((n) => walk(n, null)); const o = [], b = collect(still); if (b) o.push(['base', [0, 0, 0], b]); for (const [name, q] of moving) { const p = collect(q.list); if (p) o.push([name, q.n.getWorldTranslation(), p]); } return o;
}
/** The same for --rig: the mesh of every node by name. */
function byName(doc) { const o = new Map(), walk = (n) => { const p = n.getMesh() && collect(n.getMesh().listPrimitives().map((prim) => ({ prim, m: ID, w: n.getWorldMatrix() }))); if (p) o.set(n.getName(), p); n.listChildren().forEach(walk); }; doc.getRoot().listScenes()[0].listChildren().forEach(walk); return o; }
/** One triangle without a size: a piece that the simple version leaves out. Without any mesh the game would draw the full one. */
const nothing = (p) => { const three = (a, k) => [0, 1, 2].flatMap(() => a.slice(0, k)); return { pos: three(p.pos, 3), nor: three(p.nor, 3), col: three(p.col, 4), wp: three(p.wp, 3), wn: three(p.wn, 3), lit: [true, true, true], idx: [0, 1, 2] }; };
/** Says what a car model lacks. */
function check(id, doc, jobs) {
  const at = new Map(), walk = (n) => { at.set(n.getName(), n); n.listChildren().forEach(walk); }; doc.getRoot().listScenes()[0].listChildren().forEach(walk); const say = (s) => warn.add(`${id}: ${s}`);
  for (const n of ['m_wheelFL', 'm_wheelFR', 'm_wheelBL', 'm_wheelBR', 'm_body', 'e_exhaustL', 'e_exhaustR']) if (!at.has(n)) say(`no node ${n}`);
  const fl = at.get('m_wheelFL')?.getWorldTranslation(), bl = at.get('m_wheelBL')?.getWorldTranslation(); if (fl && (fl[0] < 0 || fl[2] < 0)) say(`m_wheelFL is at ${fl.map((v) => v.toFixed(2))}: left is +x, front is +z`); if (bl && (bl[0] < 0 || bl[2] > 0)) say(`m_wheelBL is at ${bl.map((v) => v.toFixed(2))}: left is +x, back is -z`);
  let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], paint = 0; for (const [, p] of jobs) { for (let i = 0; i < p.wp.length; i++) { lo[i % 3] = Math.min(lo[i % 3], p.wp[i]); hi[i % 3] = Math.max(hi[i % 3], p.wp[i]); } for (let i = 3; i < p.col.length; i += 4) if (p.col[i] === LACQUER) paint++; }
  const w = hi[0] - lo[0], l = hi[2] - lo[2]; if (!paint) say('nothing is made of lacquer'); if (w < 1.2 || w > 1.7 || l < 1.8 || l > 2.5) say(`is ${w.toFixed(2)} wide and ${l.toFixed(2)} long, should be about 1.45 x 2.1`); if (Math.abs(lo[1]) > 0.04) say(`the wheels stand at y = ${lo[1].toFixed(2)}, not 0`);
}
for (const file of readdirSync(src).filter((f) => f.endsWith('.glb') && !f.endsWith('~.glb')).sort()) {
  const id = basename(file, '.glb'), doc = await io.read(join(src, file)), root = out.createNode(id), jobs = []; scene.addChild(root); let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  if (rig) {
    const own = existsSync(join(src, `${id}~.glb`)) ? byName(await io.read(join(src, `${id}~.glb`))) : null; if (own && AO) shade([...own.values()]);
    const walk = (n, to) => { const q = out.createNode(n.getName()).setTranslation(n.getTranslation()).setRotation(n.getRotation()).setScale(n.getScale()); to.addChild(q); if (n.getMesh()) { const p = collect(n.getMesh().listPrimitives().map((prim) => ({ prim, m: ID, w: n.getWorldMatrix() }))); if (p) jobs.push([q, p, own ? own.get(n.getName()) ?? nothing(p) : undefined]); } n.listChildren().forEach((c) => walk(c, q)); };
    doc.getRoot().listScenes()[0].listChildren().forEach((n) => walk(n, root));
  } else {
    // '<id>~.glb' next to a model is its simple version, made by hand; without it the packer makes one.
    const own = existsSync(join(src, `${id}~.glb`)) ? split(await io.read(join(src, `${id}~.glb`))) : null; if (own && AO) shade(own.map((o) => o[2]));
    for (const [name, at, p] of split(doc)) { const q = out.createNode(name).setTranslation(at); root.addChild(q); jobs.push([q, p, own?.find((o) => o[0] === name)?.[2]]); }
  }
  // The paint is white with soft shadows in it: the game multiplies it with the player's colour.
  if (cars) for (const [, p] of jobs) for (let i = 0; i < p.col.length; i += 4) if (p.col[i + 3] === LACQUER) { const v = Math.max(p.col[i], p.col[i + 1], p.col[i + 2]); p.col[i] = p.col[i + 1] = p.col[i + 2] = v; }
  if (cars) check(id, doc, jobs);
  if (AO) shade(jobs.map((j) => j[1])); let tris = 0, less = 0; const part = cars ? Math.min(0.5, CAR_LOW / jobs.reduce((a, j) => a + j[1].idx.length / 3, 0)) : undefined;
  // The simpler version hangs under each mesh as a node '~'.
  for (const [q, p, own] of jobs) { const m = mesh(`${id}_${q.getName()}`, p, own, part); q.setMesh(m); if (m.low) q.addChild(out.createNode('~').setMesh(m.low)); tris += m.tris[0]; less += m.tris[1]; for (let i = 0; i < p.wp.length; i++) { lo[i % 3] = Math.min(lo[i % 3], p.wp[i]); hi[i % 3] = Math.max(hi[i % 3], p.wp[i]); } }
  report.push([id, tris, less, `${lo.map((v) => v.toFixed(1)).join(',')} .. ${hi.map((v) => v.toFixed(1)).join(',')}`]);
}
let S = 1; for (const a of UVS) { const lo = a.getMin([]), v = a.getArray(); for (let i = 0; i < v.length; i++) { v[i] -= Math.floor(Math.min(0, lo[i % 2]) / 8) * 8; S = Math.max(S, v[i]); } }
for (const a of UVS) { const v = a.getArray(); for (let i = 0; i < v.length; i++) v[i] /= S; } scene.setExtras({ uv: S });
await out.transform(prune({ keepLeaves: true, keepAttributes: true }), quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: S > 40 ? 16 : 13 }));
out.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
const file = join(dst, `${set}.glb`); await io.write(file, out);
for (const [n, t, l, s] of report) console.log(`${n}: ${t} tris, simpler ${l}, x,y,z ${s}`); for (const w of warn) console.log('WARN', w);
console.log(`${report.length} models, ${report.reduce((a, r) => a + r[1], 0)} triangles, ${(statSync(file).size / 1024).toFixed(0)} KB -> ${file}`);
