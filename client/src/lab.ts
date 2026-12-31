/** A test bench for models: /lab.html?set=0, ?set=1, ?set=2 (parts), ?set=new or ?set=people. Not part of the game. */
import * as THREE from 'three';
import { PART_IDS, type PartId } from '../../shared/catalog.ts';
import { CHARACTERS } from '../../shared/characters.ts';
import { LEVELS } from '../../shared/levels.ts';
import { World } from '../../shared/sim.ts';
import { ST } from '../../shared/sim.ts';
import type { RacerView } from './net/session.ts';
import { Pipeline, QUALITY, U, ink } from './view/gl.ts';
import { loadRigs, loadSet } from './view/models.ts';
import { PartsLayer, mats } from './view/parts.ts';
import { Racer } from './view/racer.ts';
import { Stage } from './view/stage.ts';
let show: Stage | null = null;
const q = new URLSearchParams(location.search).get('set') ?? '0', gl = new Pipeline(document.getElementById('view') as HTMLCanvasElement), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, innerWidth / innerHeight, 4, 190); gl.size(innerWidth, innerHeight, QUALITY.high);
const flat = { ...LEVELS[0]!, w: 40, h: 22, solids: [], fixed: [] }, kit = await loadSet('/models/kit.glb'), parts = await loadSet('/models/parts.glb'), stage = new Stage(new Map([...kit].filter(([k]) => k.startsWith('sky'))), { ...flat, solids: [] }, 'rustworks', ink()); scene.add(stage.root);
const p = stage.theme.p, c = (s: string) => new THREE.Color().setStyle(s, THREE.LinearSRGBColorSpace); U.uKey.value.copy(c(p.key)); U.uShade.value.copy(c(p.shade)); U.uFog.value.copy(c(p.fog)); U.uMist.value.copy(c(p.mist)); U.uMistY.value = -9; U.uLift.value = 0.4; gl.aimSun(12, 7, 26, 16);
const layer = new PartsLayer(parts, mats()); scene.add(layer.root); let tick = 0, world: World | null = null; const people: { r: Racer; v: Partial<RacerView>; x: number; y: number }[] = [];
if (q === 'level') {
  const near = ink(); scene.remove(stage.root);
  (window as unknown as { show: (id: string, x?: number, y?: number, h?: number) => void }).show = (id, x, y, h) => {
    const l = LEVELS.find((k) => k.id === id)!; if (show?.level !== l) { show?.dispose(); show = new Stage(kit, l, id, near); scene.add(show.root); const t = show.theme.p; U.uKey.value.copy(c(t.key)); U.uShade.value.copy(c(t.shade)); U.uFog.value.copy(c(t.fog)); U.uMist.value.copy(c(t.mist)); U.uMistY.value = show.theme.ground; for (let i = 0; i < 8; i++) { const a = show.theme.lamps[i]; U.uLightP.value[i]!.set(a?.x ?? 0, a?.y ?? -999, a?.z ?? 0, (a?.r ?? 1) * 1.15); U.uLightC.value[i]!.copy(a ? c(a.c).multiplyScalar(a.k ?? 1) : new THREE.Color(0, 0, 0)); } gl.aimSun(l.w / 2, l.h / 2 - 1, l.w + 6, l.h + 6); }
    const H = h ?? Math.max((l.h + 2.5) / 0.92, (l.w + 3) / cam.aspect), d = H / 2 / Math.tan((13 * Math.PI) / 180), fx = x ?? l.w / 2, fy = y ?? l.h / 2; U.uLift.value = Math.max(0, Math.min(1, (H - 16) / 16)); cam.position.set(fx - 0.05 * d, fy + 0.17 * d, d * 0.985); cam.near = Math.max(2, d - 16); cam.far = d + 110; cam.lookAt(fx, fy, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }; (window as unknown as { show: (id: string) => void }).show('rustworks');
} else if (q === 'people') {
  const rigs = await loadRigs('/models/characters.glb'), poses: Partial<RacerView>[] = [{ ground: true, vx: 0 }, { ground: true, vx: 9.5 }, { vy: 8, vx: 5 }, { vy: -8, vx: 5 }, { wall: 1, vy: -2 }, { climb: true, vy: 4 }, { gt: 5, vx: 18 }, { st: ST.DONE, ground: true }];
  let row = 0; for (const [i, ch] of CHARACTERS.entries()) { const rig = rigs.get(ch.id); if (!rig) continue; poses.forEach((v, k) => { const r = new Racer(rig); scene.add(r.mesh); people.push({ r, v, x: 1.2 + k * 1.75 + (i % 2) * 0, y: 1 + row * 1.75 }); }); row++; }
  cam.position.set(7.4, 6.6, 26); cam.lookAt(7.4, 5.4, 0);
} else {
  const NEW: PartId[] = ['cube', 'stairs', 'grate', 'hatch', 'grease', 'snap', 'press', 'tesla', 'flail', 'bumper', 'bomb', 'bigbomb'], ids = q === 'new' ? NEW : PART_IDS.slice(Number(q) * 12, Number(q) * 12 + 12); world = new World(flat, ids.map((type, i) => ({ id: i + 1, type, gx: 1 + (i % 4) * 6, gy: 11 - Math.floor(i / 4) * 4, o: 0, owner: 1 })), true);
  cam.position.set(12, 10.5, 34); cam.lookAt(12, 7.6, 0); layer.sync(world.live, 'x');
}
cam.updateMatrixWorld(); const t0 = performance.now(); let old = t0;
const f = () => { const n = performance.now(), dt = Math.min(0.05, (n - old) / 1000); old = n; tick = ((n - t0) / 1000) * 60; U.uTime.value = tick / 60; if (world) layer.update(tick, world); for (const k of people) k.r.update({ id: 1, mine: false, ch: 0, st: ST.RUN, x: k.x, y: k.y, vx: 0, vy: 0, face: 1, ground: false, wall: 0, climb: false, gt: 0, held: false, snag: false, safe: false, coin: 0, ...k.v } as unknown as RacerView, dt); scene.updateMatrixWorld(); gl.render(scene, cam, null); requestAnimationFrame(f); }; f();
