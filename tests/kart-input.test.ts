import { describe, expect, it } from 'vitest';
import { LOCK, rollOf, steerOf, toScreen, upFromAngles, upFromGravity, wheelness, type Up } from '../client/src/kart/input/tilt.ts';

const RAD = Math.PI / 180;
type V = [number, number, number];
/** The phone as three arrows in the room (x right of the player, y up, z to the player): its right edge, its upper edge and the glass. */
type Pose = [V, V, V];
const turn = (v: V, k: V, deg: number): V => { const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD), d = v[0] * k[0] + v[1] * k[1] + v[2] * k[2]; return [v[0] * c + (k[1] * v[2] - k[2] * v[1]) * s + k[0] * d * (1 - c), v[1] * c + (k[2] * v[0] - k[0] * v[2]) * s + k[1] * d * (1 - c), v[2] * c + (k[0] * v[1] - k[1] * v[0]) * s + k[2] * d * (1 - c)]; };
const all = (p: Pose, k: V, deg: number) => p.map((v) => turn(v, k, deg)) as Pose;
/** The picture stands straight in front of the player although the phone is turned: angle as in screen.orientation. */
const held = (angle: number, pitch: number): Pose => { let p: Pose = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]; p = all(p, p[2], angle); return all(p, [1, 0, 0], -(90 - pitch)); };
const sky = (p: Pose): Up => ({ x: p[0][1], y: p[1][1], z: p[2][1] });
/** What a browser reports for a pose: the angles whose formula gives the same sky. */
const angles = (u: Up) => { const g = Math.asin(-u.x / (Math.hypot(u.x, u.z) || 1)) / RAD, beta = u.z < 0 ? 180 - Math.asin(u.y) / RAD : Math.asin(u.y) / RAD; return { beta, gamma: u.z < 0 ? -g : g }; };
const measure = (p: Pose, angle: number, pitch: number) => rollOf(toScreen(sky(p), angle), wheelness(Math.cos(pitch * RAD)));

describe('tilt steering', () => {
  it('knows where the sky is from the angles of the browser', () => {
    expect(upFromAngles(90, 0).y).toBeCloseTo(1); expect(upFromAngles(0, 0).z).toBeCloseTo(1);
    // gamma grows when the right edge goes down, beta when the upper edge goes up
    expect(upFromAngles(0, 30).x).toBeCloseTo(-0.5); expect(upFromAngles(30, 0).y).toBeCloseTo(0.5);
  });
  it('angles and gravity tell the same story, on iPhones too', () => {
    for (const angle of [0, 90, 180, 270]) for (const pitch of [5, 45, 85, 120]) for (const w of [-40, 0, 25]) {
      const p0 = held(angle, pitch), u = sky(all(p0, p0[2], -w)), a = angles(u), v = upFromAngles(a.beta, a.gamma);
      expect(v.x).toBeCloseTo(u.x, 5); expect(v.y).toBeCloseTo(u.y, 5); expect(v.z).toBeCloseTo(u.z, 5);
      const g = upFromGravity(u.x * 9.81, u.y * 9.81, u.z * 9.81, false)!, i = upFromGravity(-u.x * 9.81, -u.y * 9.81, -u.z * 9.81, true)!;
      for (const k of ['x', 'y', 'z'] as const) { expect(g[k]).toBeCloseTo(u[k], 5); expect(i[k]).toBeCloseTo(u[k], 5); }
    }
    expect(upFromGravity(0, 0, 0, false)).toBeNull();
  });
  for (const angle of [0, 90, 180, 270]) {
    it(`screen turned by ${angle}: turned like a wheel, right is right and the degrees are true`, () => {
      for (const pitch of [45, 60, 75, 90, 110]) for (const w of [-32, -10, 10, 32, 60]) { const p = held(angle, pitch); expect(measure(all(p, p[2], -w), angle, pitch), `pitch ${pitch}, turn ${w}`).toBeCloseTo(w, 1); }
    });
    it(`screen turned by ${angle}: flat on the table, the lower edge decides`, () => {
      for (const pitch of [0, 10]) for (const w of [-32, -10, 10, 32]) { const p = held(angle, pitch); expect(measure(all(p, [0, 0, 1], -w), angle, pitch), `pitch ${pitch}, turn ${w}`).toBeCloseTo(w, 0); }
    });
    it(`screen turned by ${angle}: never jumps and never changes sides in between`, () => {
      for (let pitch = 0; pitch <= 130; pitch += 5) { const p = held(angle, pitch); expect(Math.abs(measure(p, angle, pitch))).toBeLessThan(1e-6);
        let last = 0; for (let w = 2; w <= 60; w += 2) { const q = all(all(p, p[2], -w * 0.7), [0, 0, 1], -w * 0.3), r = measure(q, angle, pitch); expect(r).toBeGreaterThan(last); expect(r - last).toBeLessThan(9); last = r; } }
    });
  }
  it('has a rest zone, full lock at 32 degrees, and less with more sensitivity', () => {
    expect(steerOf(1, 1)).toBe(0); expect(steerOf(-1, 1)).toBe(0); expect(steerOf(LOCK, 1)).toBeCloseTo(1); expect(steerOf(-LOCK, 1)).toBeCloseTo(-1); expect(steerOf(90, 1)).toBe(1);
    expect(steerOf(16, 2)).toBeCloseTo(1); expect(steerOf(32, 0.5)).toBeLessThan(0.5); expect(steerOf(16, 1)).toBeLessThan(0.5); expect(steerOf(16, 1)).toBeGreaterThan(0.3);
  });
});
