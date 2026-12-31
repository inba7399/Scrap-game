/** The camera behind our kart: swings with the drift, opens up with speed, never dips into the road. */
import * as THREE from 'three';
import { newSpot, type Track } from '../../../../shared/kart/track.ts';
import type { KartState } from '../../../../shared/kart/types.ts';

const turn = (a: number) => a - Math.round(a / (2 * Math.PI)) * 2 * Math.PI, mix = (a: number, b: number, k: number) => a + (b - a) * k;
export class Chase {
  readonly at = new THREE.Vector3(); readonly look = new THREE.Vector3(); private yaw = 0; private h = 0; private fov = 62; private side = 0; private back = false; private shaken = 0; private fresh = true; private tilt = 0; private spot = newSpot(); private dist = 6.3; private from = 0;
  constructor(readonly cam: THREE.PerspectiveCamera) {}
  cut() { this.fresh = true; }
  /** Comes down behind the kart after the flight. */ land() { this.fresh = true; this.from = 1; }
  shake(n: number) { this.shaken = Math.min(1, this.shaken + n); }
  follow(k: KartState, track: Track, dt: number, back: boolean, wobble: boolean) {
    const speed = Math.hypot(k.vx, k.vz), way = speed > 3 && k.speed > 0 ? Math.atan2(k.vx, k.vz) : k.yaw, aim = k.spin > 0 ? this.yaw : k.yaw + turn(way - k.yaw) * 0.45; if (back !== this.back) { this.back = back; this.fresh = true; }
    const f = this.fresh; this.fresh = false; const g = (r: number) => (f ? 1 : 1 - Math.exp(-r * dt)); this.yaw += turn(aim - this.yaw) * g(k.ground ? 6.5 : 3); this.side = mix(this.side, k.drift * 0.75 + k.steer * 0.35, g(4));
    // Height follows the kart softly: hills are felt, bumps are not seen.
    this.h = f ? k.y : mix(this.h, k.y, 1 - Math.exp(-(k.ground ? 9 : 6) * dt)); this.h = Math.max(k.y - 1.3, Math.min(k.y + 1.6, this.h)); const boost = k.boost > 0 ? 1 : 0, small = k.zap > 0 ? 0.72 : 1, narrow = Math.max(0, 1.7 - this.cam.aspect);
    this.dist = mix(this.dist, (6.1 + Math.min(1, speed / 28) * 0.9 + boost * 0.8 + narrow * 1.2) * small, g(3)); const s = back ? -1 : 1, dx = Math.sin(this.yaw) * s, dz = Math.cos(this.yaw) * s, rx = -Math.cos(this.yaw), rz = Math.sin(this.yaw), slope = -(k.nx * dx + k.nz * dz) / Math.max(0.5, k.ny);
    this.at.set(k.x - dx * this.dist - rx * this.side * s, this.h + 2.75 * small - slope * this.dist * 0.55, k.z - dz * this.dist - rz * this.side * s); const p = track.probe(this.at.x, this.h, this.at.z, k.path, k.i, this.spot); if (p.on < 2 && Math.abs(p.y - this.h) < 7) this.at.y = Math.max(this.at.y, p.y + 1.5);
    if (this.from > 0) { this.from = Math.max(0, this.from - dt / 1.5); const a = this.from * this.from * (3 - 2 * this.from); this.at.x -= dx * a * 9 + rx * a * 5; this.at.z -= dz * a * 9 + rz * a * 5; this.at.y += a * 5; }
    this.look.set(k.x + dx * 4.2 + rx * this.side * 0.5, this.h + 1.15 + slope * 2.6, k.z + dz * 4.2 + rz * this.side * 0.5); this.fov = mix(this.fov, 61 + Math.min(1, speed / 30) * 7 + boost * 9 + narrow * 6, g(boost ? 7 : 3));
    this.shaken = Math.max(0, this.shaken - dt * 2.6); if (wobble && this.shaken > 0) { const a = this.shaken * this.shaken * 0.32; this.at.x += (Math.random() - 0.5) * a; this.at.y += (Math.random() - 0.5) * a; this.at.z += (Math.random() - 0.5) * a; }
    this.tilt = mix(this.tilt, (k.steer * 0.018 + k.drift * 0.028) * s, g(4)); this.set(this.tilt);
  }
  /** Slow circle around a kart that has finished. */
  circle(k: KartState, t: number, dt: number) { const a = k.yaw + 2.6 + Math.sin(t * 0.25) * 0.7, w = 1 - Math.exp(-2.2 * dt); this.at.lerp(new THREE.Vector3(k.x + Math.sin(a) * 6.4, k.y + 2.1, k.z + Math.cos(a) * 6.4), this.fresh ? 1 : w); this.look.lerp(new THREE.Vector3(k.x, k.y + 0.9, k.z), this.fresh ? 1 : 1 - Math.exp(-9 * dt)); this.fresh = false; this.fov = mix(this.fov, 52, w); this.yaw = k.yaw; this.h = k.y; this.set(0); }
  /** Flight over the track before the start, then down behind our kart. f: 0..1 */
  fly(track: Track, f: number, k: KartState | undefined, dt: number) {
    const shots = 3, n = Math.min(shots - 1, Math.floor(f * shots)), g = f * shots - n, p = track.road, s = p.length * [0.14, 0.42, 0.7][n]! + g * 34, a = p.point(s, 0), b = p.point(s + 26, 0), side = n % 2 ? 1 : -1; void k; void dt;
    this.at.set(a.x - Math.cos(a.yaw) * side * (9 - g * 3), a.y + 7.5 - g * 2.2, a.z + Math.sin(a.yaw) * side * (9 - g * 3)); this.look.set(b.x, b.y + 1, b.z); this.fov = 56; this.fresh = true; this.set(0);
  }
  set(tilt: number) { this.cam.position.copy(this.at); this.cam.up.set(Math.sin(tilt) * Math.cos(this.yaw), Math.cos(tilt), -Math.sin(tilt) * Math.sin(this.yaw)); this.cam.lookAt(this.look); if (Math.abs(this.cam.fov - this.fov) > 0.02) { this.cam.fov = this.fov; this.cam.updateProjectionMatrix(); } this.cam.updateMatrixWorld(); }
}
