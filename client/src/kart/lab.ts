/** Development only. Looks at one track or one model.
 *  kartlab.html?model=cars.<id>[&paint=red&go=1&turn=1&yaw=&dist=&h=&low=1&bare=1]   any other set too: model=garage.drill   room=bedroom|garage|arcade: the light of that room   cut=1: the car alone in front of nothing, for tools/kart-pictures.mjs
 *  kartlab.html?track=<id>&u=<place>&cam=chase|top|side|far|free|loop&q=high|medium|low[&world=...]   track=test: loop, spiral, fork, jump.   free: &x= &y= &z= &tx= &ty= &tz=
 *  kartlab.html?race=<track>[&cars=6&skill=0.8&from=<tick>&me=1]   a race of bots in the real picture, without rooms, screens and sound. In the page: lab.give(item), lab.put({ u, d }), lab.event(e), lab.slow = 0..1
 *  In the page: lab.go({ u, cam }), lab.ready, lab.info() */
import * as THREE from 'three';
import { newFrame, Track } from '../../../shared/kart/track.ts';
import { PAINTS } from '../../../shared/kart/types.ts';
import type { World } from './view/api.ts';
import { figure, Scenery } from './view/build.ts';
import { loadSet } from './view/geo.ts';
import { Pipeline, QUALITY, U } from './view/gl.ts';
import { Rig } from './view/rig.ts';
import { SHOW, sky, stand } from './view/show.ts';
import { IDLE } from './view/idle.ts';
import { trackFile } from './labtest.ts';
import { WORLDS } from './worlds/index.ts';

if (new URLSearchParams(location.search).has('race')) { await (await import('./labrace.ts')).run(); await new Promise(() => {}); }
const o = Object.fromEntries(new URLSearchParams(location.search)), N = (k: string, d: number) => (o[k] === undefined ? d : Number(o[k])), canvas = document.getElementById('view') as HTMLCanvasElement, say = document.getElementById('say')!, pipe = new Pipeline(canvas), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 1, 0.3, 1400);
const fit = () => { pipe.size(innerWidth, innerHeight, o.cut ? { ...QUALITY.high, bloom: false, dof: false } : QUALITY[(o.q as 'high') ?? 'high']); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }; addEventListener('resize', fit); fit(); await pipe.ready;
let sc: Scenery | null = null, rig: Rig | null = null, node: THREE.Object3D | null = null, size = new THREE.Box3(); const hold = new THREE.Group(), fr = newFrame(); scene.add(hold);
if (o.model) {
  const look = o.room ? { ...(await WORLDS[o.room as 'garage']()).world.look } : SHOW; pipe.look(look); if (!o.cut) { scene.add(sky(look, true)); if (o.bare !== '1') hold.add(stand()); }
  const [set, id] = o.model.split('.') as [string, string], m = (await loadSet(set)).get(id); if (!m) say.textContent = `no model ${o.model}`;
  if (set === 'cars') { rig = new Rig(m, Math.max(0, PAINTS.findIndex((p) => p.id === (o.paint ?? 'red') || String(PAINTS.indexOf(p)) === o.paint))); rig.detail(o.low !== '1'); hold.add(rig.root); size = new THREE.Box3(new THREE.Vector3(-0.75, 0, -1.1), new THREE.Vector3(0.75, 1, 1.1)); }
  else if (m) { const f = figure(m, o.low === '1'); node = f.node; hold.add(node); size.setFromObject(node); }
} else {
  const def = await trackFile(o.track ?? 'test', o.world);
  const world: World = (await WORLDS[(o.world as 'garage') ?? def.world]()).world, t0 = performance.now(), t = new Track(def); pipe.look(world.look); sc = new Scenery(t, world); scene.add(sc.group); await sc.load((f) => { say.textContent = `${Math.round(f * 100)} %`; }); console.log(`built in ${Math.round(performance.now() - t0)} ms`);
}
const at = { u: N('u', 0), cam: o.cam ?? 'chase', d: N('d', 0), path: N('path', 0), yaw: N('yaw', 35), dist: N('dist', 0), h: N('h', 0.32) }, look = new THREE.Vector3(); let info = '';
function aim(time: number) {
  if (!sc) { const s = size.getBoundingSphere(new THREE.Sphere()), a = (at.yaw + (o.turn ? time * 30 : 0)) * Math.PI / 180, r = at.dist || s.radius * 2.6; cam.fov = 40; cam.updateProjectionMatrix(); cam.position.set(s.center.x + Math.sin(a) * r, s.center.y + r * at.h, s.center.z + Math.cos(a) * r); look.copy(s.center); pipe.focus.set(r + 4, 30); cam.lookAt(look); return; }
  const t = sc.track, p = t.paths[at.path]!, s = p.sOf(at.u) + (o.go ? time * 24 : 0), q = p.point(p.wrap(Math.round(s / p.step)) * p.step, at.d), dx = Math.sin(q.yaw), dz = Math.cos(q.yaw), b = sc.box, c = b.getCenter(new THREE.Vector3()), r = Math.max(b.max.x - b.min.x, b.max.z - b.min.z); cam.up.set(0, 1, 0); cam.fov = 62; cam.updateProjectionMatrix();
  const R = sc.world.look.room; void r;
  // From a corner of the room (corner=0..3) or from the ceiling: always inside the walls.
  if (at.cam === 'top') { cam.position.set(c.x, R.y[1] - 4, c.z + 0.1); look.copy(c); cam.fov = 110; cam.updateProjectionMatrix(); }
  else if (at.cam === 'far') { const k = N('corner', 0); cam.position.set(k & 1 ? R.x[0] + 12 : R.x[1] - 12, R.y[1] * N('high', 0.72), k & 2 ? R.z[0] + 12 : R.z[1] - 12); look.set(c.x, 6, c.z); cam.fov = 68; cam.updateProjectionMatrix(); }
  else if (at.cam === 'fix') { const f = (window as unknown as { lab?: { fix?: number[] } }).lab?.fix ?? [0, 30, 60, 0, 10, 0]; cam.position.set(f[0]!, f[1]!, f[2]!); look.set(f[3]!, f[4]!, f[5]!); }
  else if (at.cam === 'free') { cam.position.set(N('x', 0), N('y', 20), N('z', 0)); look.set(N('tx', q.x), N('ty', q.y), N('tz', q.z)); }
  else if (at.cam === 'side') { cam.position.set(q.x - dz * 26 * N('side', 1), q.y + 14, q.z + dx * 26 * N('side', 1)); look.set(q.x, q.y, q.z); }
  else { const e = p.closed ? s : Math.min(s, p.length - 8); p.frame(e - 5.2, at.d * 0.8, 2.3, fr); cam.position.set(fr.x, fr.y, fr.z); cam.up.set(fr.ux, fr.uy, fr.uz); p.frame(e + 5, at.d * 0.5, 0.9, fr); look.set(fr.x, fr.y, fr.z); }
  pipe.focus.set(at.cam === 'chase' ? 70 : at.cam === 'side' ? 90 : 1e5, 260); cam.lookAt(look);
}
let n = 0, t0 = performance.now(), last = t0; const start = t0, state = { ...IDLE };
function frame() {
  const now = performance.now(), time = (now - start) / 1000, dt = Math.min(0.1, (now - last) / 1000); last = now; aim(time); cam.updateMatrixWorld(); U.uTime.value = time; pipe.r.info.reset();
  if (sc) { if (pipe.stale) { sc.pick(cam.position, true); sc.live.visible = false; pipe.drawStill(sc.still, sc.box); sc.live.visible = true; } sc.pick(cam.position, false, o.q === 'low' ? 0 : o.q === 'medium' ? 1 : 2, cam); sc.frame(time, time * 60, cam.position); sc.light(look); pipe.drawMove(sc.live, look.clone(), 24); }
  else { U.uStillOn.value = 0; if (rig) { state.speed = o.go ? 22 : 0; state.steer = o.cut ? 0.7 : Math.sin(time) * (o.go ? 1 : 0.6); rig.live(state, dt, time); } pipe.drawMove(hold, look, 6); }
  pipe.render(scene, cam); n++; if (now - t0 > 500) { info = `${Math.round((n * 1000) / (now - t0))} FPS, ${pipe.r.info.render.calls} draws, ${pipe.r.info.render.triangles} triangles drawn, scene ${sc?.triangles ?? 0}${sc?.missing.size ? `, missing: ${[...sc.missing].join(' ')}` : ''}`; say.textContent = info; n = 0; t0 = now; } requestAnimationFrame(frame);
}
frame(); Object.assign(window, { lab: { go: (q: Partial<typeof at>) => Object.assign(at, q), ready: true, info: () => info, pipe, sc, cam, scene, rig } });
