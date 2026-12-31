/** Development only. Looks at one track or one model: kartlab.html?track=<id>&u=<place>&cam=chase|top|side|far|free&q=high|medium|low
 *  free: &x= &y= &z= &tx= &ty= &tz=   model: ?model=<set.id>&yaw=&dist=&h=   In the page: lab.go({ u, cam }), lab.ready, lab.info() */
import * as THREE from 'three';
import { hazardAt, newSpot } from '../../../shared/kart/track.ts';
import { trackOf } from '../../../shared/kart/tracks/index.ts';
import type { Theme } from './view/api.ts';
import { figure, Scenery } from './view/build.ts';
import { loadSet } from './view/geo.ts';
import { Pipeline, QUALITY, U } from './view/gl.ts';
import { plain } from './view/plain.ts';

const o = Object.fromEntries(new URLSearchParams(location.search)), N = (k: string, d: number) => (o[k] === undefined ? d : Number(o[k])), canvas = document.getElementById('view') as HTMLCanvasElement, say = document.getElementById('say')!, pipe = new Pipeline(canvas), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 1, 0.4, 1400);
const fit = () => { pipe.size(innerWidth, innerHeight, QUALITY[(o.q as 'high') ?? 'high']); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }; addEventListener('resize', fit); fit();
await pipe.ready; let sc: Scenery | null = null; const stand = new THREE.Group(); scene.add(stand);
const themes = import.meta.glob<{ theme: Theme }>('./themes/*.ts'), themeOf = async (id: string) => { const f = themes[`./themes/${id}.ts`]; return f ? (await f()).theme : plain; };
if (o.model) {
  pipe.look({ ...plain.look, sky: ['#cfc6b8', '#d9d0c2', '#b9ad9c'], fog: { color: '#cfc6b8', near: 900, far: 1000 } }); const [set, id] = o.model.split('.') as [string, string], m = (await loadSet(set)).get(id); if (m) { const f = figure(m, o.low === '1'); stand.add(f.node); } else say.textContent = `no model ${o.model}`;
  const { boxShape, join } = await import('./view/geo.ts'), { solid } = await import('./view/build.ts'), g = new THREE.Mesh(join([{ shape: boxShape('paper', '#cdc3b4', 400, 0.2, 400, 0), m: new THREE.Matrix4().makeTranslation(0, -0.2, 0) }], false), solid); scene.add(g);
} else { const t = trackOf(o.track ?? 'meadow'), theme = await themeOf(t.def.id); pipe.look(theme.look); sc = new Scenery(t, theme); scene.add(sc.group); await sc.load((f) => { say.textContent = `${Math.round(f * 100)} %`; }); }
const at = { u: N('u', 0), cam: o.cam ?? 'chase', d: N('d', 0), path: N('path', 0) }, look = new THREE.Vector3(), spot = newSpot(); let info = '';
function aim(time: number) {
  if (!sc) { const box = new THREE.Box3().setFromObject(stand), s = box.getBoundingSphere(new THREE.Sphere()), a = N('yaw', 30) * Math.PI / 180, r = N('dist', s.radius * 2.3); cam.position.set(s.center.x + Math.sin(a) * r, s.center.y + r * N('h', 0.35), s.center.z + Math.cos(a) * r); look.copy(s.center); cam.lookAt(look); return; }
  const t = sc.track, p = t.paths[at.path]!, s = p.sOf(at.u) + (o.go ? (time * 24) % p.length : 0), q = p.point(s, at.d), dx = Math.sin(q.yaw), dz = Math.cos(q.yaw);
  if (at.cam === 'top') { const b = sc.box, c = b.getCenter(new THREE.Vector3()), r = Math.max((b.max.x - b.min.x) / cam.aspect, b.max.z - b.min.z); cam.position.set(c.x, c.y + r * 0.95, c.z + 0.1); look.copy(c); }
  else if (at.cam === 'far') { const b = sc.box, c = b.getCenter(new THREE.Vector3()), r = Math.max(b.max.x - b.min.x, b.max.z - b.min.z); cam.position.set(c.x + r * N('fx', 0.35), c.y + r * 0.5, c.z + r * 0.75); look.copy(c); }
  else if (at.cam === 'free') { cam.position.set(N('x', 0), N('y', 20), N('z', 0)); look.set(N('tx', q.x), N('ty', q.y), N('tz', q.z)); }
  else if (at.cam === 'side') { cam.position.set(q.x - dz * 26 * N('side', 1), q.y + 14, q.z + dx * 26 * N('side', 1)); look.set(q.x, q.y, q.z); }
  else { const b = p.point(Math.max(0.01, p.closed ? s - 6.2 : s - 6.2), at.d * 0.8), f = p.point(s + 7, at.d * 0.5); cam.position.set(b.x, Math.max(b.y, q.y - 1.5) + 3.1, b.z); look.set(f.x, f.y + 0.9, f.z); void spot; void hazardAt; }
  pipe.focus.set(at.cam === 'chase' ? 70 : at.cam === 'side' ? 90 : 1e5, 260); cam.lookAt(look);
}
let n = 0, t0 = performance.now(); const start = t0;
function frame() {
  const now = performance.now(), time = (now - start) / 1000; aim(time); cam.updateMatrixWorld(); U.uTime.value = time; pipe.r.info.reset();
  if (sc) { if (pipe.stale) { sc.pick(cam.position, true); sc.live.visible = false; pipe.drawStill(sc.still, sc.box); sc.live.visible = true; } sc.pick(cam.position, false, o.q === 'low' ? 0 : o.q === 'medium' ? 1 : 2); sc.frame(time, time * 60, cam.position); sc.light(look); const c = look.clone(); pipe.drawMove(sc.live, c, 24); } else { U.uStillOn.value = 0; pipe.drawMove(stand, look, 6); }
  pipe.render(scene, cam); n++; if (now - t0 > 500) { info = `${Math.round((n * 1000) / (now - t0))} FPS, ${pipe.r.info.render.calls} draws, ${pipe.r.info.render.triangles} triangles drawn, scene ${sc?.triangles ?? 0}${sc?.missing.size ? `, missing: ${[...sc.missing].join(' ')}` : ''}`; say.textContent = info; n = 0; t0 = now; } requestAnimationFrame(frame);
}
frame(); Object.assign(window, { lab: { go: (q: Partial<typeof at>) => Object.assign(at, q), ready: true, info: () => info, pipe, sc, cam, scene } });
