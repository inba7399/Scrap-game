import { describe, expect, it } from 'vitest';
import { Pace, wanted } from '../client/src/pace.ts';

/** Ten seconds in front of a screen with this refresh rate; browsers round its clock by up to a millisecond. */
const watch = (hz: number, fps: number) => {
  const p = new Pace(); p.fps = fps; const at: number[] = [];
  for (let i = 0; i < hz * 10; i++) { const t = (i * 1000) / hz + (((i * 7919) % 100) / 100 - 0.5); if (p.due(t)) at.push(t); }
  const gaps = at.slice(1).map((t, i) => t - at[i]!); return { rate: at.length / 10, uneven: Math.max(...gaps) - Math.min(...gaps) };
};
describe('pictures a second', () => {
  it('never draws much more than asked for', () => { for (const hz of [60, 90, 120, 144]) for (const fps of [30, 60]) expect(watch(hz, fps).rate).toBeLessThanOrEqual(fps * 1.21); });
  it('keeps the full rate on a 60 Hz and a 120 Hz screen', () => { expect(watch(60, 60).rate).toBeGreaterThan(59); expect(watch(120, 60).rate).toBeGreaterThan(59); expect(watch(120, 60).rate).toBeLessThan(61); expect(watch(120, 30).rate).toBeCloseTo(30, 0); });
  it('leaves even gaps, so movement does not stutter', () => { for (const hz of [60, 90, 120, 144]) for (const fps of [30, 60]) expect(watch(hz, fps).uneven).toBeLessThan(1000 / hz / 2); });
  it('draws every refresh on a PC', () => { expect(watch(144, Infinity).rate).toBe(144); });
  it('is quick where it matters and slow elsewhere', () => {
    const s = { race: false, busy: false, covered: false, rate: 'full' as const, limit: Infinity };
    expect(wanted(s)).toBe(30); expect(wanted({ ...s, race: true })).toBe(Infinity); expect(wanted({ ...s, busy: true })).toBe(60); expect(wanted({ ...s, race: true, rate: '30' })).toBe(30); expect(wanted({ ...s, race: true, limit: 60 })).toBe(60); expect(wanted({ ...s, race: true, covered: true })).toBe(10);
  });
  it('shows a race at everything the screen has, and learns what that is', () => {
    for (const hz of [60, 90, 120, 144]) {
      const p = new Pace(); let t = 0; const run = (sec: number) => { let n = 0; for (let i = 0; i < hz * sec; i++) if (p.due((t += 1000 / hz))) n++; return n / sec; };
      p.fps = 30; run(3); expect(Math.abs(p.hz - hz)).toBeLessThanOrEqual(1); p.fps = Infinity; expect(run(2)).toBe(hz);
      expect(1 / hz).toBeLessThan(p.late); expect(2 / hz).toBeGreaterThan(p.late);
    }
  });
  it('steps down to 60 before the picture gets simpler', () => {
    const p = new Pace(); p.hz = 144; expect(p.ease()).toBe(true); expect(p.limit).toBe(60); p.fps = 60; expect(p.ease()).toBe(false);
    const q = new Pace(); expect(q.ease()).toBe(false);
  });
  it('gives a phone at 30 two more chances at 60, and only when 30 is easy', () => {
    const p = new Pace(); p.again(true); expect(p.limit).toBe(Infinity);
    p.limit = 30; p.again(false); expect(p.limit).toBe(30); p.again(true); expect(p.limit).toBe(60); p.limit = 30; p.again(true); expect(p.limit).toBe(60); p.limit = 30; p.again(true); expect(p.limit).toBe(30);
  });
});
