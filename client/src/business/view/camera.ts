/** The eye: a long lens that looks at the table from the corner of GO, always from the same side. It moves over the table, comes nearer and goes back. */
import * as THREE from 'three';
import { U } from './gl.ts';
import { FRAME, HALF, MAT, matSpot } from './place.ts';

const FLAT = 42 * Math.PI / 180, STEEP = 54 * Math.PI / 180, MOST = 5.2, LEAST = 0.8, EDGE = HALF + FRAME;
export const TO_EYE = new THREE.Vector3(), RIGHT = new THREE.Vector3(Math.SQRT1_2, 0, -Math.SQRT1_2), ABOVE = new THREE.Vector3();
let pitch = 0;
/** Upright windows have height to spare: there the eye looks down more steeply, the spaces get larger and the figures hide less of the names. */
function tilt(p: number) { pitch = p; TO_EYE.set(Math.cos(p) * Math.SQRT1_2, Math.sin(p), Math.cos(p) * Math.SQRT1_2); ABOVE.crossVectors(TO_EYE, RIGHT); U.uEye.value.copy(TO_EYE); }
tilt(FLAT);
const P = new THREE.Vector3(), Q = new THREE.Vector3(), ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/** What has to be seen when the whole board is shown: its corners; on wide windows the mats behind it too. */
const CORNERS: [number, number][] = [[-EDGE, -EDGE], [EDGE, -EDGE], [-EDGE, EDGE], [EDGE, EDGE]], out = matSpot(1).x - MAT.d / 2, end = matSpot(2).z - MAT.w / 2, WIDE: [number, number][] = [...CORNERS, [out, end], [end, out]];
/** One number that follows its goal and arrives without swinging over. */
class Soft { v = 0; to = 0; private s = 0; constructor(private eps: number) {}
  step(dt: number, time: number) { const o = 2 / time, x = o * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), d = this.v - this.to, t = (this.s + o * d) * dt; this.s = (this.s - o * t) * e; this.v = this.to + (d + t) * e; const r = this.v - this.to, c = this.eps * 100 * dt; this.v -= clamp(r, -c, c); /* the long tail nobody sees would only cost pictures */ if (Math.abs(this.v - this.to) < this.eps && Math.abs(this.s) < this.eps * 6) { this.v = this.to; this.s = 0; return false; } return true; }
  jump(v = this.to) { this.v = this.to = v; this.s = 0; } still() { this.s = 0; this.to = this.v; } }

export class Eye {
  readonly cam = new THREE.PerspectiveCamera(20, 1, 1, 200); private x = new Soft(0.002); private z = new Soft(0.002); private k = new Soft(0.0008); /** log of the zoom */
  private base = 40; private home = 0; private w = 1; private h = 1; private dpr = 1; private cx = 0; private cy = 0; private focal = 1; /** Seconds a movement takes. */ time = 0.42; /** A little swaying of the empty table. */ sway = 0; ready = false;
  /** Pixels (CSS) per unit in the middle of the picture. */ get ppu() { return (this.focal / this.base) * Math.exp(this.k.v); }
  /** The point of the table it looks at. */ spot(o: THREE.Vector3) { return o.set(this.x.v, 0, this.z.v); }
  get zoom() { return Math.exp(this.k.v); } /** Zoom at which one unit is this many pixels. */ zoomFor(ppu: number) { return (ppu * this.base) / this.focal; }
  /** How many units of table are seen beyond the middle, towards the far edge of the window and towards the near one, with the whole board in the picture. */
  reach(): [number, number] { const f = (this.cam.fov * Math.PI) / 360, y = this.base * Math.sin(pitch), m = this.base * Math.cos(pitch); return [y / Math.tan(pitch - f) - m, m - y / Math.tan(pitch + f)]; }
  /** Fits the board into what the screens leave free. */
  fit(w: number, h: number, e: { l: number; t: number; r: number; b: number }, wide: boolean, dpr = 1) {
    this.w = w; this.h = h; this.dpr = dpr; tilt(w < h ? STEEP : FLAT); const upright = w < h, fw = Math.max(80, w - e.l - e.r), fh = Math.max(80, h - e.t - e.b), f = upright ? Math.min(28, (2 * Math.atan(Math.tan(9.5 * Math.PI / 180) * (h / w)) * 180) / Math.PI) : 20; this.focal = h / 2 / Math.tan((f * Math.PI) / 360);
    const pts = wide && fw > fh * 1.25 ? WIDE : CORNERS, hw = (fw / 2) * (upright ? 0.997 : 0.97), hh = (fh / 2) * 0.965;
    // How far away the eye must be for a middle on the diagonal so that every corner is inside; up and down should need the same.
    const need = (s: number) => { let side = 0, up = 0, down = 0; for (const [x, z] of pts) { P.set(x - s, 0, z - s); const d = P.dot(TO_EYE), r = Math.abs(P.dot(RIGHT)), a = P.dot(ABOVE); side = Math.max(side, d + (r * this.focal) / hw); up = Math.max(up, d + (a * this.focal) / hh); down = Math.max(down, d - (a * this.focal) / hh); } return [side, up, down] as const; };
    let a = -3, b = 3; for (let i = 0; i < 24; i++) { const m = (a + b) / 2, [, up, down] = need(m); if (up > down) b = m; else a = m; }
    const [side, up, down] = need((a + b) / 2), was = this.home; this.home = (a + b) / 2; this.base = Math.max(side, up, down); this.cx = (e.l - e.r) / 2; this.cy = (e.t - e.b) / 2;
    this.cam.fov = f; this.cam.aspect = w / h; if (!this.ready || (this.x.to === was && this.z.to === was && this.k.to === 0)) { this.x.to = this.z.to = this.home; this.k.to = 0; } if (!this.ready) { this.x.jump(); this.z.jump(); this.k.jump(); this.ready = true; } this.aim();
  }
  private shift = { x: 0, y: 0 };
  private aim() {
    const c = this.cam, s = this.sway, d = this.base / Math.exp(this.k.v) * (1 - Math.max(0, s) * 0.012); c.position.set(this.x.v, 0, this.z.v).addScaledVector(TO_EYE, d); if (s) c.position.addScaledVector(RIGHT, s * d * 0.012);
    c.up.set(0, 1, 0); c.lookAt(this.x.v, 0, this.z.v); c.near = d * 0.45; c.far = d * 1.9; c.setViewOffset(this.w, this.h, -this.shift.x, -this.shift.y, this.w, this.h); c.updateMatrixWorld(); // setViewOffset also makes the projection
    // The ink grows with the size of a space on the glass, and is lighter where everything is small.
    const u = this.ppu, a = clamp((u - 18) / 62, 0, 1); U.uInk.value = clamp(0.018 * u, 0.6 / this.dpr, this.dpr > 1 ? Math.max(1.3, 2.2 / this.dpr) : 1.9) / this.focal; U.uFaint.value = 0.75 * (1 - a);
  }
  /** Moves on; false when everything has arrived. */
  step(dt: number): boolean { const t = this.time, a = this.x.step(dt, t), b = this.z.step(dt, t), c = this.k.step(dt, t * 1.1), g = 1 - Math.exp(-dt * 7); let m = a || b || c; for (const [k, to] of [['x', this.cx], ['y', this.cy]] as const) { const d = to - this.shift[k]; if (d) { m = true; this.shift[k] = Math.abs(d) < 0.3 || !this.shown ? to : this.shift[k] + d * g; } } this.shown = true; if (m || this.sway) this.aim(); return m; }
  private shown = false; refresh() { this.aim(); }
  /** The middle of the picture never leaves the board, so there is always something of it to be seen. */
  private hold() { const k = Math.exp(this.k.to), l = 1.2 + 8.2 * (1 - 1 / Math.max(1, k * 1.15)); for (const q of [this.x, this.z]) q.to = clamp(clamp(q.to, this.home - l, this.home + l), -EDGE, EDGE); }
  go(x: number, z: number, zoom: number, time = 0.42) { this.time = time; this.x.to = x; this.z.to = z; this.k.to = Math.log(clamp(zoom, LEAST, MOST)); this.hold(); }
  back(time = 0.5) { this.time = time; this.x.to = this.z.to = this.home; this.k.to = 0; }
  get atHome() { return this.k.to === 0 && this.x.to === this.home && this.z.to === this.home; }
  jump() { this.x.jump(); this.z.jump(); this.k.jump(); this.aim(); }
  /* ---------- fingers and mouse; places in CSS pixels ---------- */
  rayAt(px: number, py: number) { ndc.set((px / this.w) * 2 - 1, 1 - (py / this.h) * 2); ray.setFromCamera(ndc, this.cam); return ray.ray; }
  /** The point of the table under a place on the screen. */
  under(px: number, py: number, to: THREE.Vector3) { const r = this.rayAt(px, py); return to.copy(r.origin).addScaledVector(r.direction, -r.origin.y / r.direction.y); }
  /** The table follows the finger at once. */
  drag(px: number, py: number, qx: number, qy: number) { this.under(px, py, P); this.under(qx, qy, Q); this.x.to = this.x.v + P.x - Q.x; this.z.to = this.z.v + P.z - Q.z; this.hold(); this.x.jump(); this.z.jump(); this.k.still(); this.aim(); }
  /** Glides on a little after a quick drag. vx, vy: pixels in a second. */
  glide(vx: number, vy: number) { const s = 0.16, mx = this.w / 2, my = this.h / 2; this.under(mx, my, P); this.under(mx + vx * s, my + vy * s, Q); this.time = 0.3; this.x.to += P.x - Q.x; this.z.to += P.z - Q.z; this.hold(); }
  /** Nearer or further, the point under px, py stays where it is. */
  near(px: number, py: number, by: number, now: boolean) {
    const from = now ? this.k.v : this.k.to, k = clamp(from + Math.log(by), Math.log(LEAST), Math.log(MOST)); this.under(px, py, P); const f = Math.exp((now ? this.k.v : this.k.to) - k), x = now ? this.x.v : this.x.to, z = now ? this.z.v : this.z.to; this.k.to = k; this.x.to = P.x + (x - P.x) * f; this.z.to = P.z + (z - P.z) * f; this.hold(); this.time = 0.22;
    if (now) { this.k.jump(); this.x.jump(); this.z.jump(); this.aim(); }
  }
}
