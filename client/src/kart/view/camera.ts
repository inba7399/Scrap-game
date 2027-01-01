/** The camera behind our car: low and close, swings with the drift, opens up with speed, and goes through a loop with the car. */
import * as THREE from 'three';
import { newFrame, newSpot, type Frame, type Path, type Track } from '../../../../shared/kart/track.ts';
import type { KartState } from '../../../../shared/kart/types.ts';

const turn = (a: number) => a - Math.round(a / (2 * Math.PI)) * 2 * Math.PI, mix = (a: number, b: number, k: number) => a + (b - a) * k, UP = new THREE.Vector3(0, 1, 0), A = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3();
export class Chase {
  readonly at = new THREE.Vector3(); readonly look = new THREE.Vector3(); private up = new THREE.Vector3(0, 1, 0); private yaw = 0; private h = 0; private fov = 62; private side = 0; private back = false; private shaken = 0; private fresh = true; private tilt = 0; private spot = newSpot(); private dist = 5.4; private from = 0; /** 1: the camera runs on the track behind the car, as in loops. */ private rail = 0; private f = newFrame(); private d = 0; private wasS = 0; /** 1: still waiting for the start, further back so that the lamps of the gate are in the picture. */ private rest = 0;
  constructor(readonly cam: THREE.PerspectiveCamera) {}
  cut() { this.fresh = true; }
  /** Comes down behind the car after the flight. */ land() { this.fresh = true; this.from = 1; }
  shake(n: number) { this.shaken = Math.min(1, this.shaken + n); }
  /** Is there a loop between a and b units along this path? */
  private loop(p: Path, a: number, b: number) { if (!p.loops.length) return false; for (let s = a; s <= b; s += 2) if (p.loop[p.wrap(Math.round(s / p.step))]) return true; return false; }
  /** fr: the car's own frame, from frameOf. */
  follow(k: KartState, fr: Frame, track: Track, dt: number, back: boolean, wobble: boolean, waits = false) {
    const speed = k.loop ? Math.abs(k.speed) : Math.hypot(k.vx, k.vz), way = !k.loop && speed > 3 && k.speed > 0 ? Math.atan2(k.vx, k.vz) : k.yaw, aim = k.spin > 0 ? this.yaw : k.yaw + turn(way - k.yaw) * 0.45; if (back !== this.back) { this.back = back; this.fresh = true; }
    const f = this.fresh; this.fresh = false; const g = (r: number) => (f ? 1 : 1 - Math.exp(-r * dt)), p = track.paths[k.path] ?? track.road; this.yaw += turn(aim - this.yaw) * g(k.ground ? 7 : 3); this.side = mix(this.side, k.drift * 0.7 + k.steer * 0.3, g(4));
    // Height follows the car softly: hills are felt, bumps are not seen.
    this.h = f ? k.y : mix(this.h, k.y, 1 - Math.exp(-(k.ground ? 10 : 6) * dt)); this.h = Math.max(k.y - 1.3, Math.min(k.y + 1.6, this.h)); const boost = k.boost > 0 ? 1 : 0, small = k.zap > 0 ? 0.74 : 1, narrow = Math.max(0, 1.7 - this.cam.aspect);
    this.dist = mix(this.dist, (4.5 + Math.min(1, speed / 28) * 0.6 + boost * 0.5 + narrow * 1.2 + (waits ? 3 : 0)) * small, g(3)); this.rest = f ? +waits : mix(this.rest, +waits, g(waits ? 2 : 2.6)); const s = back ? -1 : 1, dx = Math.sin(this.yaw) * s, dz = Math.cos(this.yaw) * s, rx = -Math.cos(this.yaw), rz = Math.sin(this.yaw), slope = -(k.nx * dx + k.nz * dz) / Math.max(0.5, k.ny), high = 1.95 * small + narrow * 0.5;
    this.at.set(k.x - dx * this.dist - rx * this.side * s, this.h + high - slope * this.dist * 0.6, k.z - dz * this.dist - rz * this.side * s); if (!k.loop) { const q = track.probe(this.at.x, this.h, this.at.z, k.path, k.i, this.spot); if (q.on < 2 && Math.abs(q.y - this.h) < 7) this.at.y = Math.max(this.at.y, q.y + 1.35); }
    if (this.from > 0) { this.from = Math.max(0, this.from - dt / 1.5); const a = this.from * this.from * (3 - 2 * this.from); this.at.x -= dx * a * 9 + rx * a * 5; this.at.z -= dz * a * 9 + rz * a * 5; this.at.y += a * 5; }
    this.look.set(k.x + dx * 4.4 + rx * this.side * 0.5, this.h + 0.85 + this.rest * 1.7 + slope * 2.8, k.z + dz * 4.4 + rz * this.side * 0.5); N.copy(UP).lerp(A.set(fr.ux, Math.max(0.2, fr.uy), fr.uz), 0.35);
    // Loops: the camera runs on the track itself, a few units behind the car, and its up is the track's. It gets there a little before the loop and leaves it behind.
    const e = k.loop ? k.s : k.i * p.step, in2 = this.loop(p, e - this.dist - 5, e + 7); this.rail = f ? (in2 ? 1 : 0) : Math.max(0, Math.min(1, this.rail + (in2 ? dt * 5 : -dt * 2.2)));
    if (this.rail > 0) {
      // Between two samples the place along the track is a guess; the speed keeps it smooth.
      const L = p.length, seen = k.loop ? k.s : track.probe(k.x, k.y, k.z, k.path, k.i, this.spot).s; let q = this.wasS + speed * s * dt * s, off = seen - q; if (p.closed) off -= L * Math.round(off / L); q = f || Math.abs(off) > 4 ? seen : q + off * 0.25; this.wasS = q; this.d = mix(this.d, k.d, g(6)); const w = this.rail * this.rail * (3 - 2 * this.rail), o = this.f;
      p.frame(q - (this.dist + 0.9) * s, this.d * 0.8, high * 0.92, o); A.set(o.x, o.y, o.z); B.set(o.ux, o.uy, o.uz); this.at.lerp(A, w); N.lerp(B, w).normalize(); p.frame(q + 3.2 * s, this.d * 0.6, 0.5, o); this.look.lerp(A.set(o.x, o.y, o.z), w);
    } else { this.wasS = e; this.d = k.d; }
    this.up.lerp(N, this.rail > 0.5 ? g(16) : g(6)).normalize();
    this.fov = mix(this.fov, 62 + Math.min(1, speed / 30) * 8 + boost * 10 + narrow * 6, g(boost ? 7 : 3)); this.shaken = Math.max(0, this.shaken - dt * 2.6); if (wobble && this.shaken > 0) { const a = this.shaken * this.shaken * 0.26; this.at.x += (Math.random() - 0.5) * a; this.at.y += (Math.random() - 0.5) * a; this.at.z += (Math.random() - 0.5) * a; }
    this.tilt = mix(this.tilt, (k.steer * 0.02 + k.drift * 0.03) * s, g(4)); this.set(this.tilt);
  }
  /** Slow circle around a car that has finished. */
  circle(k: KartState, t: number, dt: number) { const a = k.yaw + 2.6 + Math.sin(t * 0.25) * 0.7, w = 1 - Math.exp(-2.2 * dt); this.at.lerp(A.set(k.x + Math.sin(a) * 5.4, k.y + 1.7, k.z + Math.cos(a) * 5.4), this.fresh ? 1 : w); this.look.lerp(A.set(k.x, k.y + 0.6, k.z), this.fresh ? 1 : 1 - Math.exp(-9 * dt)); this.fresh = false; this.up.lerp(UP, w).normalize(); this.fov = mix(this.fov, 50, w); this.yaw = k.yaw; this.h = k.y; this.set(0); }
  /** Flight over the track before the start, then down behind our car. f: 0..1 */
  fly(track: Track, f: number) {
    const shots = 3, n = Math.min(shots - 1, Math.floor(f * shots)), g = f * shots - n, p = track.road; let s = p.length * [0.14, 0.42, 0.7][n]!; for (let i = 0; i < 40 && this.loop(p, s - 8, s + 66); i++) s += 8; s += g * 34; const a = p.point(s, 0), b = p.point(s + 26, 0), side = n % 2 ? 1 : -1;
    this.at.set(a.x - Math.cos(a.yaw) * side * (8 - g * 3), a.y + 6 - g * 1.8, a.z + Math.sin(a.yaw) * side * (8 - g * 3)); this.look.set(b.x, b.y + 1, b.z); this.up.copy(UP); this.fov = 58; this.fresh = true; this.set(0);
  }
  set(tilt: number) { const c = this.cam; c.position.copy(this.at); c.up.copy(this.up); if (tilt) { A.copy(this.look).sub(this.at).cross(this.up).normalize(); c.up.addScaledVector(A, tilt); } c.lookAt(this.look); if (Math.abs(c.fov - this.fov) > 0.02) { c.fov = this.fov; c.updateProjectionMatrix(); } c.updateMatrixWorld(); }
}
