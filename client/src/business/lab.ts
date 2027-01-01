/** Development only: looks at the figures. modelslab.html shows everything; ?m=boy&color=%234fbf3a&walk=1&yaw=40&size=80&el=40 one of them (size: pixels for one unit).
 *  m: an avatar, house1..house4, jail, die, coin, or a small thing. mood=happy|sad|jail. For scripts: lab.shot(...) gives a transparent picture. */
import * as THREE from 'three';
import { GROUPS, PLAYER_COLORS, TOKENS } from '../../../shared/business/types.ts';
import type { Mood } from './view/api.ts';
import { FINE, ground, light, models, setFine, shape, toy } from './view/models.ts';
import { ICONS, plateOf } from './view/models/icons.ts';
import { Clay, ink } from './view/models/clay.ts';

const q = new URLSearchParams(location.search), num = (k: string, d: number) => Number(q.get(k) ?? d), canvas = document.getElementById('view') as HTMLCanvasElement, say = document.getElementById('say')!;
const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true }), scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(), lamp = light(scene, r, 'high'), floor = ground(60, 60), stand = new THREE.Group(); scene.add(stand, floor);
const THINGS = ['club', 'rest', 'salary', 'gift', 'moneybag', 'bill', 'question'] as const;
/** One thing to look at. */
export interface Look { m: string; color?: string; walk?: number; mood?: Mood; t?: number; yaw?: number; at?: [number, number]; scale?: number; rise?: number; door?: number; y?: number; pitch?: number; roll?: number }
function make(o: Look): THREE.Object3D {
  const color = o.color ?? PLAYER_COLORS[0]; let n: THREE.Object3D;
  if (TOKENS.some((t) => t.id === o.m)) { const a = models.avatar(o.m, color); if (o.walk !== undefined) a.walk(o.walk, 1); else a.mood(o.mood ?? 'stand', o.t ?? 0.4); n = a.node; }
  else if (/^house\d$/.test(o.m)) { const b = models.building(Number(o.m[5]) as 1, o.color ?? GROUPS[0].color); b.rise(o.rise ?? 1); n = b.node; n.position.y = 0.006; }
  else if (o.m === 'jail') { const j = models.jail(); j.door(o.door ?? 0); n = j.node; }
  else if (o.m === 'plate') n = new THREE.Mesh(shape('plate', plateOf), toy);
  else if (o.m === 'white') n = new THREE.Mesh(new Clay(3).ball([0, 0.5, 0], 0.5, ink('#ffffff', 0.9)).build(), toy);
  else if (ICONS[o.m] && !ICONS[o.m]!.list) n = new THREE.Mesh(shape(`icon:${o.m}`, ICONS[o.m]!.make), toy);
  else n = o.m === 'die' ? models.die() : o.m === 'coin' ? models.coin() : models.thing(o.m as 'club');
  const g = new THREE.Group(); g.add(n); g.rotation.set((o.pitch ?? 0) * Math.PI / 180, (o.yaw ?? 0) * Math.PI / 180, (o.roll ?? 0) * Math.PI / 180, 'YXZ'); g.position.set(o.at?.[0] ?? 0, o.y ?? 0, o.at?.[1] ?? 0); g.scale.setScalar(o.scale ?? 1); return g;
}
/** el: how far the camera looks down, unit: pixels for one unit, mid: what stands in the middle [x, y, z]. */
interface View { w: number; h: number; unit: number; el?: number; mid?: [number, number, number]; shadow?: boolean; back?: string; ratio?: number }
function look(list: Look[], v: View) {
  stand.clear(); for (const o of list) stand.add(make(o)); floor.visible = v.shadow !== false; r.setPixelRatio(v.ratio ?? 1); r.setSize(v.w, v.h); r.setClearColor(v.back ?? '#000000', v.back ? 1 : 0);
  const a = (v.el ?? 40) * Math.PI / 180, m = v.mid ?? [0, 0.5, 0], w = v.w / v.unit / 2, h = v.h / v.unit / 2; cam.left = -w; cam.right = w; cam.top = h; cam.bottom = -h; cam.near = 0.1; cam.far = 100; cam.position.set(m[0], m[1] + Math.sin(a) * 40, m[2] + Math.cos(a) * 40); cam.lookAt(...m); cam.updateProjectionMatrix();
  lamp.cover(w * 2 + 1, h * 3, m[0], m[2]); r.render(scene, cam); const i = r.info.render; return { calls: i.calls, triangles: i.triangles };
}
/** Where the camera has to look, and how near, so that these things just fill a picture (edge: free part at each side). */
function fit(list: Look[], w: number, h: number, el: number, edge = 0.04): View {
  const a = el * Math.PI / 180, v = new THREE.Vector3(), lo = [9, 9], hi = [-9, -9]; stand.clear(); for (const o of list) stand.add(make(o)); stand.updateMatrixWorld(true);
  stand.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) for (let i = 0, n = m.geometry.getAttribute('position').count; i < n; i++) { m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld); const q = [v.x, v.y * Math.cos(a) - v.z * Math.sin(a)]; for (const k of [0, 1]) { lo[k] = Math.min(lo[k]!, q[k]!); hi[k] = Math.max(hi[k]!, q[k]!); } } });
  return { w, h, el, unit: Math.min(w / (hi[0]! - lo[0]!), h / (hi[1]! - lo[1]!)) * (1 - edge * 2), mid: [(lo[0]! + hi[0]!) / 2, (lo[1]! + hi[1]!) / 2 / Math.cos(a), 0], shadow: false };
}
/** One of the small pictures for the buttons. */
const icon = (name: string, size: number, type = 'image/webp', quality = 0.86) => { const d = ICONS[name]!, list: Look[] = d.list ?? [{ m: name, yaw: d.yaw, pitch: d.pitch }]; setFine(1.6); const v = fit(list, size, size, d.el ?? 20); return shot(list, v, type, quality, 1.6); };
/** Head and shoulders of everybody in every colour: six columns (TOKENS) and four rows (seats). */
async function faces(size: number, quality = 0.86): Promise<string> {
  const c = document.createElement('canvas'); c.width = size * 6; c.height = size * 4; const x = c.getContext('2d')!;
  for (const [i, t] of TOKENS.entries()) for (const [k, color] of PLAYER_COLORS.entries()) { const list: Look[] = [{ m: t.id, color, yaw: t.id === 'auto' ? 24 : 14, t: 0, mood: 'stand' }]; setFine(1.6); const all = fit(list, size, size, 16, 0.05), v: View = t.id === 'auto' ? all : t.id === 'elephant' ? { ...all, unit: size / 0.99, mid: [0.01, 0.66, 0.1] } : { ...all, unit: size / 0.82, mid: [0, 0.815, 0] }, m = new Image(); m.src = await shot(list, v, 'image/png', 1, 1.6); await m.decode(); x.drawImage(m, i * size, k * size); }
  return c.toDataURL('image/webp', quality);
}
/** A finished picture, drawn twice as big and made smaller, for soft edges. */
async function shot(list: Look[], v: View, type = 'image/webp', quality = 0.9, fine = 2): Promise<string> {
  setFine(fine); look(list, { ...v, ratio: 2 }); const c = document.createElement('canvas'); c.width = v.w; c.height = v.h; const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(canvas, 0, 0, v.w, v.h); setFine(FINE); return c.toDataURL(type, quality);
}
const [GREEN, ORANGE, YELLOW, BLUE] = PLAYER_COLORS;
/** Four friends and the rickshaw on a piece of the board, with houses, dice and coins. */
const PARTY: Look[] = [
  { m: 'plate' }, { m: 'house4', color: GROUPS[3].color, at: [-1.38, -0.8], scale: 1.36 }, { m: 'house1', color: GROUPS[0].color, at: [-0.2, -1.0], scale: 1.28 }, { m: 'house3', color: GROUPS[2].color, at: [1.22, -0.84], scale: 1.42 },
  { m: 'cap', color: GREEN, at: [-1.36, 0.22], yaw: 14, mood: 'happy', t: 0.02, y: 0.01 }, { m: 'boy', color: YELLOW, at: [-0.52, 0.42], yaw: 8, mood: 'happy', t: 0.3 }, { m: 'girl', color: ORANGE, at: [0.3, 0.3], yaw: -6, walk: 2.35 }, { m: 'glasses', color: BLUE, at: [0.98, 0.02], yaw: -12, mood: 'happy', t: 0.6 }, { m: 'auto', color: GREEN, at: [1.56, 0.56], yaw: -32, scale: 1.12 },
  { m: 'die', at: [-1.72, 0.94], scale: 0.44, y: 0.23, yaw: 32 }, { m: 'die', at: [-1.12, 1.06], scale: 0.44, y: 0.23, yaw: -24, roll: 90 }, { m: 'coin', at: [0.42, 1.03], scale: 0.38, y: 0.2, yaw: 24, pitch: -14 }, { m: 'coin', at: [0.78, 1.12], scale: 0.36, y: 0.035, pitch: -90 }, { m: 'coin', at: [0.88, 1.07], scale: 0.36, y: 0.085, pitch: -90, roll: 40 }, { m: 'gift', at: [-0.34, 1.04], scale: 0.52 },
];
const AIR: Look[] = [{ m: 'coin', at: [-0.82, 0.4], y: 2.05, scale: 0.36, yaw: 30, pitch: -12 }, { m: 'coin', at: [-0.12, 0.3], y: 2.36, scale: 0.42, yaw: -24, pitch: 10 }, { m: 'coin', at: [0.62, 0.3], y: 2.06, scale: 0.36, yaw: 18, pitch: -20 }, { m: 'coin', at: [1.9, 0.2], y: 1.92, scale: 0.34, yaw: -30 }];
const hero = (w = 900, h = 700, quality = 0.84) => { const list = [...PARTY, ...AIR]; setFine(2); return shot(list, fit(list, w, h, 27, 0.015), 'image/webp', quality, 2); };
/** The shelf picture: bright sky with rays; figures below and on the right, the upper left is free for the logo. */
async function shelf(w = 880, h = 528, quality = 0.82): Promise<string> {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d')!, g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#a9d9fa'); g.addColorStop(0.55, '#6db4ec'); g.addColorStop(1, '#2f78c6'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  const cx = w * 0.27, cy = h * 0.2; for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, w * 1.2, a, a + 0.15); x.closePath(); x.fillStyle = 'rgba(255,255,255,.11)'; x.fill(); } const b = x.createRadialGradient(cx, cy, 0, cx, cy, w * 0.46); b.addColorStop(0, 'rgba(255,255,255,.95)'); b.addColorStop(0.45, 'rgba(240,249,255,.6)'); b.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = b; x.fillRect(0, 0, w, h);
  const list: Look[] = [PARTY[0]!, { m: 'house4', color: GROUPS[3].color, at: [1.46, -0.72], scale: 1.36 }, { m: 'house1', color: GROUPS[0].color, at: [0.36, -0.98], scale: 1.08 }, { m: 'cap', color: GREEN, at: [-0.98, 0.16], yaw: 14, mood: 'happy', t: 0.02 }, { m: 'boy', color: YELLOW, at: [-0.2, 0.4], yaw: 6, walk: 2.35 }, { m: 'girl', color: ORANGE, at: [0.56, 0.28], yaw: -8, mood: 'happy', t: 0.3 }, { m: 'glasses', color: BLUE, at: [1.92, 0.16], yaw: -16 }, { m: 'auto', color: GREEN, at: [1.3, 0.56], yaw: -28, scale: 1.05 }, { m: 'die', at: [-1.76, 0.5], scale: 0.5, y: 0.26, yaw: 32 }, { m: 'die', at: [-1.42, 1.02], scale: 0.46, y: 0.24, yaw: -24, roll: 90 }, { m: 'coin', at: [0.12, 1.04], scale: 0.36, y: 0.19, yaw: 24, pitch: -14 }, { m: 'coin', at: [0.5, 1.1], scale: 0.36, y: 0.035, pitch: -90 }];
  const m = new Image(); m.src = await shot(list, { w, h, unit: w / 4.62, el: 27, mid: [0.02, 0.84, 0], shadow: false }, 'image/png', 1, 2); await m.decode(); x.shadowColor = 'rgba(16,48,92,.45)'; x.shadowBlur = 24; x.shadowOffsetY = 12; x.drawImage(m, 0, 0); return c.toDataURL('image/webp', quality);
}
/** Triangles of each. */
const count = (o: Look) => { let n = 0, d = 0; make(o).traverse((k) => { const m = k as THREE.Mesh; if (m.isMesh) { n += m.geometry.index!.count / 3; d++; } }); return { triangles: n, draws: d }; };
const all: Look[] = TOKENS.flatMap((t, i) => [0, 1, 2, 3].map((k): Look => ({ m: t.id, color: PLAYER_COLORS[k]!, at: [-4.4 + i * 1.2, -2 + k * 1.3], walk: k === 3 ? 0.5 : undefined, yaw: k === 1 ? 50 : k === 2 ? -50 : 0 })));
const everything = (): Look[] => [...all, ...[1, 2, 3, 4].map((k): Look => ({ m: `house${k}`, color: GROUPS[k - 1]!.color, at: [3.4 + ((k - 1) % 2) * 1.5, -1.8 + (k > 2 ? 1.5 : 0)] })), { m: 'jail', at: [3.6, 1.6] }, ...THINGS.map((m, i): Look => ({ m, at: [-4 + i * 1.3, 3.4] })), { m: 'die', at: [5.2, 1.2], scale: 0.6, y: 0.3, yaw: 30 }, { m: 'coin', at: [5.2, 2.2], scale: 0.6, y: 0.3, yaw: 20 }];
const want = q.get('m'), t0 = performance.now();
function draw() {
  const t = (performance.now() - t0) / 1000; let i;
  if (want) i = look([{ m: want, color: q.get('color') ?? undefined, walk: q.has('walk') ? t * num('walk', 1) * 3 : undefined, mood: (q.get('mood') as Mood) ?? undefined, t, yaw: num('yaw', 0) + t * num('spin', 0), door: 0.5 - 0.5 * Math.cos(t), rise: q.has('rise') ? (t * 0.6) % 1.6 : 1 }], { w: innerWidth, h: innerHeight, unit: num('size', 200), el: num('el', 40), back: '#dfeaf6', ratio: devicePixelRatio });
  else i = look(everything(), { w: innerWidth, h: innerHeight, unit: Math.min(innerWidth / 12, innerHeight / 7.5), el: num('el', 40), mid: [0, 0.3, 0.6], back: '#dfeaf6', ratio: devicePixelRatio });
  say.textContent = `${i.calls} draws, ${i.triangles} triangles (with shadows)`; if (want && !q.has('still')) requestAnimationFrame(draw);
}
Object.assign(window, { lab: { look, shot, fit, icon, faces, hero, shelf, icons: Object.keys(ICONS), count, THREE, models, setFine, ready: true } }); if (!q.has('idle')) draw();
