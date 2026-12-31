/** Builds the road of a track: sheets or planks with joints, painted lines, kerbs, soft ground, barriers with arrows, ramps, pads, pillars, start line.
 *  Everything is cut into short pieces, which the builder sorts into its squares. */
import * as THREE from 'three';
import { EDGE_MOUTH, EDGE_OPEN, EDGE_VERGE, newSpot, type Path, type Track } from '../../../../shared/kart/track.ts';
import type { RoadStyle, Sweep } from './api.ts';
import { kindNo, Maker, rgb, type Piece } from './geo.ts';

type RGB = [number, number, number];
const ID = new THREE.Matrix4(), mul = (c: RGB, k: number): RGB => [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)];
const rnd = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
/** The road's frame at distance s. */
export class Station {
  x = 0; y = 0; z = 0; rx = 0; ry = 0; rz = 0; ux = 0; uy = 1; uz = 0; half = 6; vl = 0; vr = 0; bend = 0; el = 0; er = 0; gap = 0;
  constructor(p: Path, readonly s: number) {
    const n = p.n, q = p.closed ? (((s / p.step) % n) + n) % n : Math.max(0, Math.min(n - 1.0001, s / p.step)), i = Math.floor(q), f = q - i, j = p.wrap(i + 1), m = (a: Float64Array) => a[i]! + (a[j]! - a[i]!) * f, k = f < 0.5 ? i : j;
    this.x = m(p.x); this.y = m(p.y); this.z = m(p.z); this.rx = m(p.rx); this.ry = m(p.ry); this.rz = m(p.rz); this.ux = m(p.ux); this.uy = m(p.uy); this.uz = m(p.uz); this.half = m(p.half); this.vl = m(p.vergeL); this.vr = m(p.vergeR); this.bend = m(p.bend); this.el = p.edgeL[k]!; this.er = p.edgeR[k]!; this.gap = p.gap[k]!;
  }
  at(d: number, h: number): [number, number, number] { return [this.x + this.rx * d + this.ux * h, this.y + this.ry * d + this.uy * h, this.z + this.rz * d + this.uz * h]; }
}
type Where = (t: Station) => [d: number, h: number];
/** A band along the road between two lines. a is on the left, b on the right when seen from outside, so the face looks outwards. */
function band(m: Maker, st: Station[], a: Where, b: Where, color: (t: Station, k: number) => RGB, kind: number, across = false, us = 1) {
  let last = -1, lc: RGB | null = null;
  const row = (t: Station, c: RGB) => { const [d0, h0] = a(t), [d1, h1] = b(t), l = Math.hypot(d1 - d0, h1 - h0) || 1, nr = -(h1 - h0) / l, nu = (d1 - d0) / l, nx = t.rx * nr + t.ux * nu, ny = t.ry * nr + t.uy * nu, nz = t.rz * nr + t.uz * nu, w0 = Math.abs(nu) > 0.7 ? d0 : h0, w1 = Math.abs(nu) > 0.7 ? d1 : h1; const A = m.dot(...t.at(d0, h0), nx, ny, nz, c, kind, (across ? w0 : t.s) * us, (across ? t.s : w0) * us); m.dot(...t.at(d1, h1), nx, ny, nz, c, kind, (across ? w1 : t.s) * us, (across ? t.s : w1) * us); return A; };
  for (let k = 0; k < st.length - 1; k++) { const c = color(st[k]!, k); if (last < 0 || c !== lc) { last = row(st[k]!, c); lc = c; } const n = row(st[k + 1]!, c); m.quad(last, last + 1, n + 1, n); last = n; }
}
/** Distances at which the frame is taken: close together in bends, and exactly at every joint. */
function stops(p: Path, a: number, b: number, extra: number[], coarse: number): Station[] {
  const s = [a, ...extra.filter((e) => e > a + 0.02 && e < b - 0.02), b]; for (let q = Math.ceil(a / p.step) * p.step; q < b; ) { s.push(q); const i = p.wrap(Math.floor(q / p.step)), t = Math.abs(p.bend[i]!), hill = Math.abs(p.ty[p.wrap(i + 2)]! - p.ty[p.wrap(i - 2)]!); q += p.step * Math.max(1, Math.round(coarse * (t > 0.03 || hill > 0.05 ? 1 : t > 0.012 ? 1.5 : 3))); }
  s.sort((x, y) => x - y); const o: number[] = []; for (const q of s) if (!o.length || q - o[o.length - 1]! > 0.03) o.push(q); return o.map((q) => new Station(p, q));
}
const two = (make: (coarse: number) => Maker | null): Piece | null => { const a = make(1), b = make(2.6); return a && b && a.size ? { shape: { full: a.geo, low: b.size ? b.geo : a.geo }, m: ID } : null; };

export function buildRoad(track: Track, style: RoadStyle, branch: Record<number, Partial<RoadStyle>> | undefined, out: (p: Piece) => void, post: (model: string, x: number, y: number, z: number, yaw: number) => void) {
  const main = track.road, spot = newSpot();
  for (const p of track.paths) {
    const S: RoadStyle = { ...style, ...branch?.[p.index] }, K = kindNo(S.kind), base = rgb(S.color), side = rgb(S.side), sheets = new Map<number, RGB>(), joint = mul(base, S.joints === 'card' ? 0.42 : 0.45), tape = mul(base, 0.86), CUT = 20;
    const colorOf = (s: number) => { const n = Math.floor(s / S.jointEvery + 1e-4); let c = sheets.get(n); if (!c) sheets.set(n, (c = S.joints === 'plank' || S.joints === 'sheet' ? base : mul(base, 0.90 + rnd(n + p.index * 31) * 0.18))); return c; };
    const cuts: number[] = []; if (S.joints === 'card' || S.joints === 'rail') for (let s = S.jointEvery; s < p.length - 2; s += S.jointEvery) cuts.push(s - 0.05, s + 0.05);
    // Where a branch lies on the main road, the main road is enough.
    const covered = (t: Station) => { if (!p.index) return false; const m = p.from + (p.to - p.from) * (t.s / p.length); let n = 0; for (const d of [-t.half, 0, t.half]) { const [x, y, z] = t.at(d * 0.96, 0); track.probe(x, y, z, 0, Math.floor((m % track.length) / main.step), spot); if (spot.path === 0 && spot.on === 0 && Math.abs(spot.y - y) < 1.2) n++; } return n === 3; };
    /** Is this point of a branch on the main road? Then the main road's own paint counts, and the branch lies a hair lower. */
    const onMain = (t: Station, d: number) => { if (!p.index) return false; const [x, y, z] = t.at(d, 0), m = p.from + (p.to - p.from) * (t.s / p.length); track.probe(x, y, z, 0, Math.floor((m % track.length) / main.step), spot); return spot.path === 0 && spot.on === 0 && Math.abs(spot.y - y) < 1.2; };
    const sunk = new Map<number, number>(), H0 = (t: Station) => { if (!p.index) return 0; let h = sunk.get(t.s); if (h === undefined) sunk.set(t.s, (h = [-0.96, -0.5, 0, 0.5, 0.96].some((q) => onMain(t, t.half * q)) ? -0.04 : 0)); return h; };
    const kerb = S.kerb, kw = 0.95, has = (t: Station, sd: number) => (!kerb ? 0 : kerb.where === 'all' || Math.abs(t.bend) > 0.012 ? ((sd < 0 ? t.el : t.er) === EDGE_MOUTH ? 0 : 1) : 0), ka = kerb && rgb(kerb.a), kb = kerb && rgb(kerb.b);
    // Stretches with tiles, as distances; one that runs over the start line becomes two.
    const tiled = p.index ? [] : (typeof S.paint === 'function' ? S.paint(track) : S.paint ?? []).flatMap((q) => { const a = p.sOf(q.from), b = p.sOf(q.to), o = { kind: kindNo(q.kind), c: [rgb(q.colors?.[0] ?? S.color), rgb(q.colors?.[1] ?? S.color)] as [RGB, RGB], strips: q.strips?.map(([d0, d1, c]) => [d0, d1, rgb(c)] as const), lanes: q.lanes ?? 1, wide: q.wide ?? 99, every: q.every ?? 20 }; return b > a ? [{ a, b, ...o }] : [{ a, b: p.length, ...o }, { a: 0, b, ...o }]; }), tileAt = (s: number) => tiled.find((q) => s >= q.a && s < q.b);
    for (let a = 0; a < p.length - 0.01; a += CUT) {
      const b = Math.min(p.length, a + CUT), near = cuts.filter((c) => c > a && c < b), mid = new Station(p, (a + b) / 2);
      if (mid.gap && new Station(p, a).gap && new Station(p, b).gap) continue; if (covered(mid) && covered(new Station(p, a + 1)) && covered(new Station(p, b - 1))) continue;
      const gaps: number[] = []; for (let s = a; s < b; s += 0.5) if (new Station(p, s).gap !== new Station(p, s + 0.5).gap) gaps.push(s + 0.25);
      const runs = (coarse: number, more: number[] = []) => { const all = stops(p, a, b, [...near, ...gaps.flatMap((g) => [g - 0.05, g + 0.05]), ...more], coarse), list: Station[][] = []; let r: Station[] = []; for (const t of all) { if (t.gap || (p.index && covered(t))) { if (r.length > 1) list.push(r); r = []; } else r.push(t); } if (r.length > 1) list.push(r); return list; };
      // The surface.
      const top = two((coarse) => {
        const m = new Maker(), R = runs(coarse, tiled.flatMap((q) => (q.b <= a || q.a >= b ? [] : [q.a, q.b, ...(q.lanes > 1 ? Array.from({ length: Math.ceil((b - a) / q.every) + 1 }, (_, i) => (Math.floor(a / q.every) + i) * q.every) : [])])));
        for (const st of R) {
          // Tiles: whole pieces between two stations belong to one stretch or to none.
          const plain: Station[][] = []; if (!tiled.length) plain.push(st); else for (let i = 0, k = 1; i < st.length - 1; i = k++) {
            const q = tileAt((st[i]!.s + st[k]!.s) / 2); while (k < st.length - 1 && tileAt((st[k]!.s + st[k + 1]!.s) / 2) === q) k++; const part = st.slice(i, k + 1); if (!q || q.strips) { plain.push(part); continue; }
            const n = q.lanes, x = (i: number): Where => (t) => [i < 0 ? -t.half : i > n ? t.half : Math.max(-t.half, Math.min(t.half, (i / n) * 2 * q.wide - q.wide)), 0];
            for (let i = 0; i < n; i++) band(m, part, x(i), x(i + 1), (t) => q.c[(Math.floor(t.s / q.every + 0.01) + i) % 2]!, q.kind); if (q.wide < 90 && part.some((t) => t.half > q.wide + 0.05)) { band(m, part, x(-1), x(0), () => q.c[0], q.kind); band(m, part, x(n), x(n + 1), () => q.c[0], q.kind); }
          }
          const L = (t: Station) => -t.half + (has(t, -1) ? kw : 0), Q = (t: Station) => t.half - (has(t, 1) ? kw : 0), paint = (t: Station) => { const f = (t.s % S.jointEvery) / S.jointEvery; return (S.joints === 'card' || S.joints === 'rail') && t.s > 1 && f > 1 - 0.051 / S.jointEvery - 0.0001 && t.s < p.length - 2 ? joint : colorOf(t.s + 0.06); };
          const boards = S.joints === 'plank', us = boards ? 8.333 / S.jointEvery : 1, wear = (c: RGB) => c, lines: [Where, Where, ((t: Station) => RGB) | null, number][] = [], G = S.joints === 'rail';
          // From left to right: dark edge, line, road, line, dark edge. Vertices at the edges are darker, as in a corner.
          const e = 0.55, w = 0.2, line = S.line ? rgb(S.line) : null; let from: Where = (t) => [-t.half, H0(t)];
          const cut = (x: Where, y: Where, c: ((t: Station) => RGB) | null, kind = K) => { lines.push([x, y, c, kind]); from = y; };
          if (line) { cut(from, (t) => [L(t) + e, H0(t)], null); cut(from, (t) => [L(t) + e + w, H0(t)], (t) => (onMain(t, L(t) + e) ? paint(t) : line)); }
          if (G) for (const g of [-0.42, 0.42]) { const gw = 0.5, c = mul(base, 0.6); const o = from; cut(o, (t) => [t.half * g - gw, 0], null); cut(from, (t) => [t.half * g - gw + 0.12, -0.16], () => c); cut(from, (t) => [t.half * g + gw - 0.12, -0.16], () => c); cut(from, (t) => [t.half * g + gw, 0], () => c); }
          else if (coarse < 2) cut(from, (t) => [0, H0(t)], null);
          if (line) { cut(from, (t) => [Q(t) - e - w, H0(t)], null); cut(from, (t) => [Q(t) - e, H0(t)], (t) => (onMain(t, Q(t) - e) ? paint(t) : line)); }
          cut(from, (t) => [t.half, H0(t)], null);
          for (const part of plain) {
            const strips = tileAt((part[0]!.s + part[1]!.s) / 2); let use = lines;
            // The strips take the place of the middle, between the lines at the edges.
            if (strips?.strips) { const side = line ? 2 : 0, l = strips.strips, start: Where = side ? lines[side - 1]![1] : (t) => [-t.half, H0(t)], end: Where = side ? lines[lines.length - side]![0] : (t) => [t.half, H0(t)], at = (d: number): Where => (t) => [Math.max(start(t)[0], Math.min(end(t)[0], d)), H0(t)]; use = [...lines.slice(0, side), [start, at(l[0]![0]), null, K], ...l.map(([d0, d1, c]) => [at(d0), at(d1), () => c, strips.kind] as (typeof lines)[number]), [at(l[l.length - 1]![1]), end, null, K], ...lines.slice(lines.length - side)]; }
            for (const [x, y, c, kind] of use) band(m, part, x, y, c ?? ((t) => wear(paint(t))), kind, boards && kind === K, kind === K ? us : 1);
          }
          // Cut sides, underside, and the ends at a gap.
          const sideK = kindNo(S.kind === 'floor' ? 'wood' : S.kind), T = S.thick;
          band(m, st, (t) => [-t.half, -T], (t) => [-t.half, 0], () => side, sideK); band(m, st, (t) => [t.half, 0], (t) => [t.half, -T], () => side, sideK); if (st[0]!.y > -1e9) band(m, st, (t) => [t.half, -T], (t) => [-t.half, -T], () => mul(side, 0.55), sideK);
          for (const [t, f] of [[st[0]!, 1], [st[st.length - 1]!, -1]] as const) if (new Station(p, t.s - f * 0.3).gap) { const q = [t.at(-t.half, 0), t.at(t.half, 0), t.at(t.half, -T), t.at(-t.half, -T)] as [number, number, number][]; m.face(f > 0 ? [q[3]!, q[2]!, q[1]!, q[0]!] : q, side, sideK); }
          // Soft ground beside the road, and a tidy floor where two roads meet.
          const vk = kindNo(S.verge.kind), vc = rgb(S.verge.color), dark = mul(vc, 0.8);
          for (const sd of [-1, 1]) { let r: Station[] = []; const wide = (t: Station) => (sd < 0 ? t.vl : t.vr), flush = () => { if (r.length > 1) { const i: Where = (t) => [sd * t.half, -0.05], c: Where = (t) => [sd * (t.half + wide(t) * 0.5), 0.02], o: Where = (t) => [sd * (t.half + wide(t) + 0.3), -0.02], u: Where = (t) => [sd * (t.half + wide(t) + 0.3), -T - 0.6]; const g = () => vc, h = () => dark; if (sd > 0) { band(m, r, i, c, g, vk); band(m, r, c, o, g, vk); band(m, r, o, u, h, vk); } else { band(m, r, c, i, g, vk); band(m, r, o, c, g, vk); band(m, r, u, o, h, vk); } } r = []; }; for (const t of st) { if (wide(t) > 0.03) r.push(t); else flush(); } flush(); }
        }
        // Kerbs lie on the road and have stops of their own, one at every change of colour.
        if (kerb) for (const st of runs(9, Array.from({ length: Math.ceil((b - a) / kerb.every) + 1 }, (_, i) => (Math.floor(a / kerb.every) + i) * kerb.every))) {
          if (kerb) for (const sd of [-1, 1]) { const kk = kindNo(kerb.kind); let r: Station[] = []; const flush = () => { if (r.length > 1) { const c = (t: Station) => (Math.floor(t.s / kerb.every + 0.01) % 2 ? ka! : kb!), i: Where = (t) => [sd * (t.half - kw), 0.05], o: Where = (t) => [sd * t.half, 0.16], f: Where = (t) => [sd * t.half, 0]; if (sd > 0) { band(m, r, i, o, c, kk); band(m, r, o, f, c, kk); } else { band(m, r, o, i, c, kk); band(m, r, f, o, c, kk); } } r = []; }; for (const t of st) { if (has(t, sd)) r.push(t); else { if (r.length) r.push(t); flush(); } } flush(); }
        }
        return m;
      }); if (top) out(top);
      // Barriers.
      for (const [B, soft] of (S.fence ? [[S.barrier, false], [S.fence, true]] : [[S.barrier, null]]) as [RoadStyle['barrier'], boolean | null][]) {
      const bk = kindNo(B.kind), bc = rgb(B.color), bc2 = B.color2 ? rgb(B.color2) : bc, area = B.profile.reduce((s, q, i) => { const n = B.profile[(i + 1) % B.profile.length]!; return s + q[0] * n[1] - n[0] * q[1]; }, 0), prof = area > 0 ? B.profile : [...B.profile].reverse();
      for (const sd of [-1, 1]) {
        const wall = (t: Station) => { const e = sd < 0 ? t.el : t.er; return e !== EDGE_OPEN && e !== EDGE_MOUTH && (soft === null || soft === (e === EDGE_VERGE)); }, edge = (t: Station) => t.half + (sd < 0 ? t.vl : t.vr);
        const piece = two((coarse) => { const m = new Maker(); for (const st of runs(coarse, B.every ? Array.from({ length: Math.ceil((b - a) / B.every) + 1 }, (_, i) => (Math.floor(a / B.every!) + i) * B.every!) : [])) { let r: Station[] = []; const flush = () => { if (r.length > 1) for (let i = 0; i < prof.length; i++) { const x = prof[i]!, y = prof[(i + 1) % prof.length]!, A: Where = (t) => [sd * (edge(t) + x[0]), x[1]], C: Where = (t) => [sd * (edge(t) + y[0]), y[1]], c = (t: Station) => (B.every && Math.floor(t.s / B.every + 0.01) % 2 ? bc2 : bc); if (y[1] < -0.2 && x[1] < -0.2) continue; if (sd > 0) band(m, r, C, A, c, bk); else band(m, r, A, C, c, bk); }
          for (const [t, f] of [[r[0]!, 1], [r[r.length - 1]!, -1]] as const) if (r.length > 1 && !wall(new Station(p, t.s - f * 0.6))) { const q = prof.map((x) => t.at(sd * (edge(t) + x[0]), x[1])); m.face((f > 0) === (sd > 0) ? q : q.reverse(), bc, bk); } r = []; }; for (const t of st) { if (wall(t)) r.push(t); else flush(); } flush(); } return m; }); if (piece) out(piece);
        // Red and white arrows on the outside of sharp bends.
        if (B.arrows) for (let s = Math.ceil(a / 9) * 9; s < b; s += 9) { const t = new Station(p, s); if (!wall(t) || -t.bend * sd < 0.019 || t.gap) continue; const h = Math.max(...prof.map((q) => q[1])), m = new Maker(), W = 5.2, red = rgb('#b3352b'), white = rgb('#ece2d0'), pk = kindNo('paint'), put = (u0: number, u1: number, y0: number, y1: number, c: RGB, lift: number, sl = 0) => { const q = (u: number, y: number) => { const T = new Station(p, s + u); return T.at(sd * (edge(T) - 0.04 - lift), y); }; const f = [q(u0, y0), q(u1, y0), q(u1 + sl, y1), q(u0 + sl, y1)] as [number, number, number][]; m.face(sd > 0 ? f.reverse() : f, c, pk); }, y0 = h * 0.14, y1 = h * 0.94, ym = (y0 + y1) / 2; put(-W / 2, 0, y0, y1, white, 0); put(0, W / 2, y0, y1, white, 0); for (let i = 0; i < 3; i++) { const u = -W / 2 + 0.35 + i * 1.62; put(u, u + 0.8, y0 + 0.06, ym, red, 0.02, 0.62); put(u + 0.62, u + 1.42, ym, y1 - 0.06, red, 0.02, -0.62); } out({ shape: m.shape, m: ID }); }
        if (B.post) for (let s = Math.ceil(a / (B.step ?? 5)) * (B.step ?? 5); s < b - 0.5; s += B.step ?? 5) { const t = new Station(p, s); if (!wall(t) || t.gap || (p.index && covered(t))) continue; const [x, y, z] = t.at(sd * (edge(t) + 0.15), 0); post(B.post, x, y, z, Math.atan2(-t.rx * sd, -t.rz * sd) * 180 / Math.PI); }
      }
      }
      // Puzzle joints of a toy railway.
      if (S.joints === 'rail') { const m = new Maker(); for (const s of cuts) { if (s < a || s >= b || Math.abs((s + 0.05) % S.jointEvery) > 0.02) continue; const t = new Station(p, s + 0.75), n = 9; if (t.gap) continue; m.face(Array.from({ length: n }, (_, i) => { const g = (i / n) * Math.PI * 2, T = new Station(p, s + 0.65 + Math.cos(g) * 0.75); return T.at(Math.sin(g) * 0.85, 0.02); }).reverse(), joint, K); m.face(Array.from({ length: n }, (_, i) => { const g = (i / n) * Math.PI * 2, T = new Station(p, s + 0.65 + Math.cos(g) * 0.66); return T.at(Math.sin(g) * 0.76, 0.035); }).reverse(), colorOf(s - 1), K); } if (m.size) out({ shape: m.shape, m: ID }); }
      // Tape over some joints of cardboard sheets.
      if (S.joints === 'card') { const m = new Maker(); for (const s of cuts) { if (s < a || s >= b || Math.abs((s + 0.05) % S.jointEvery) > 0.02 || rnd(s) < 0.45) continue; const x = new Station(p, s - 0.42), y = new Station(p, s + 0.5); if (x.gap || y.gap) continue; const d0 = -x.half * (0.3 + rnd(s + 3) * 0.6), d1 = x.half * (0.3 + rnd(s + 5) * 0.6); m.face([x.at(d0, 0.025), x.at(d1, 0.025), y.at(d1 + 0.1, 0.025), y.at(d0 + 0.08, 0.025)], tape, kindNo('paper')); } if (m.size) out({ shape: m.shape, m: ID }); }
    }
    // Ramps lie on the road as wedges with a painted arrow.
    for (const r of p.ramps) {
      const m = new Maker(), t0 = new Station(p, r.b), d0 = Math.max(-t0.half + 0.1, r.d0), d1 = Math.min(t0.half - 0.1, r.d1), n = 8, st = Array.from({ length: n + 1 }, (_, i) => new Station(p, r.a + ((r.b - r.a) * i) / n - (i === n ? 0.001 : 0))), h = (t: Station) => 0.03 + p.lift(t.s, (d0 + d1) / 2), wood = rgb('#c08f58'), rk = kindNo('wood'), red = rgb('#b3352b'), cream = rgb('#ece2d0');
      band(m, st, (t) => [d0, h(t)], (t) => [d1, h(t)], (_, k) => (k % 2 ? wood : mul(wood, 0.93)), rk); band(m, st, () => [d0, -0.1], (t) => [d0, h(t)], () => mul(wood, 0.7), rk); band(m, st, (t) => [d1, h(t)], () => [d1, -0.1], () => mul(wood, 0.7), rk);
      const e = st[n]!, H = h(e), N = Math.max(4, Math.round((d1 - d0) / 1.1)); for (let i = 0; i < N; i++) { const x0 = d0 + ((d1 - d0) * i) / N, x1 = d0 + ((d1 - d0) * (i + 1)) / N; m.face([e.at(x0, H), e.at(x1, H), e.at(x1, -0.1), e.at(x0, -0.1)], i % 2 ? red : cream, kindNo('paint')); const q = st[n - 1]!; m.face([q.at(x0, h(q) + 0.02), q.at(x1, h(q) + 0.02), e.at(x1, H + 0.02), e.at(x0, H + 0.02)], i % 2 ? red : cream, kindNo('paint')); }
      out({ shape: m.shape, m: ID });
    }
    // Pillars down to the ground, but not onto a road below.
    const P = S.pillars; if (P) for (let s = P.every / 2; s < p.length; s += P.every) {
      const t = new Station(p, s); if (t.gap || t.y - S.thick < P.ground + P.min || (p.index && covered(t))) continue; let clear = true; const wide = t.half * 0.62;
      for (const d of [-wide, wide]) { const [x, y, z] = t.at(d, -S.thick); for (const q of track.paths) for (let i = 0; i < q.n && clear; i += 2) if (q.y[i]! < y - 2.5 && Math.hypot(q.x[i]! - x, q.z[i]! - z) < q.half[i]! + Math.max(q.vergeL[i]!, q.vergeR[i]!) + P.r + 1.5) clear = false; }
      if (clear) for (const d of [-wide, wide]) { const [x, y, z] = t.at(d, -S.thick); if (P.model) post(P.model, x, y, z, 0); else { const m = new Maker(), k = kindNo(P.kind), c = rgb(P.color), n = 12, h = y - P.ground; for (let i = 0; i <= n; i++) { const g = (i / n) * Math.PI * 2, sx = Math.sin(g), cz = Math.cos(g); m.dot(x + sx * P.r, P.ground, z + cz * P.r, sx, 0, cz, mul(c, 0.7), k, 0, g * P.r); m.dot(x + sx * P.r * 0.85, y, z + cz * P.r * 0.85, sx, 0, cz, mul(c, 0.8), k, h, g * P.r); if (i) m.quad(i * 2 - 2, i * 2, i * 2 + 1, i * 2 - 1); } out({ shape: m.shape, m: ID }); } }
    }
  }
  // Pads: glowing amber arrows, two behind each other.
  for (const q of track.pads) { const p = track.paths[q.path]!, m = new Maker(), w = q.d1 - q.d0, c = (q.d0 + q.d1) / 2, L = q.s1 - q.s0, amber = rgb('#ffa51f'), rim = rgb('#ffcf5a'), k = kindNo('amber'), n = Math.max(2, Math.round(L / 2.3)); for (let i = 0; i < n; i++) { const s = q.s0 + 0.2 + (L * i) / n, tip = Math.min(1.5, (L / n) * 0.75), len = Math.min(1.15, (L / n) * 0.55), at = (u: number, d: number, h: number) => { const t = new Station(p, u); return t.at(d, h + p.lift(u, d)); }; for (const sd of [-1, 1]) { const o = c + (sd * w) / 2, A = at(s, o, 0.16), B = at(s + tip, c, 0.16), C = at(s + tip + len, c, 0.16), D = at(s + len, o, 0.16), a = at(s, o, 0), b = at(s + tip, c, 0), e = at(s + tip + len, c, 0), d = at(s + len, o, 0); const f = (x: [number, number, number][], col: RGB) => m.face(sd > 0 ? x : x.reverse(), col, k); f([A, D, C, B], amber); f([a, A, B, b], rim); f([D, d, e, C], rim); f([a, d, D, A], rim); } } out({ shape: m.shape, m: ID }); }
  // Start line: checks across the road; brackets for the six starting places.
  { const m = new Maker(), k = kindNo('paint'), h = main.half[0]!, n = Math.round(h * 2 / 0.95), dark = rgb('#2b2622'), white = rgb('#efe6d6'); for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) { const x = new Station(main, r * 0.95 - 0.5), y = new Station(main, (r + 1) * 0.95 - 0.5), d0 = -h + (2 * h * i) / n, d1 = -h + (2 * h * (i + 1)) / n; m.face([x.at(d0, 0.02), x.at(d1, 0.02), y.at(d1, 0.02), y.at(d0, 0.02)], (i + r) % 2 ? dark : white, k); }
    for (let g = 0; g < 6; g++) { const q = track.grid(g), s = q.m, d = track.probe(q.x, q.y, q.z, 0, Math.floor(s / main.step), spot).d, L = (u0: number, u1: number, d0: number, d1: number) => { const x = new Station(main, s + u0), y = new Station(main, s + u1); m.face([x.at(d + d0, 0.02), x.at(d + d1, 0.02), y.at(d + d1, 0.02), y.at(d + d0, 0.02)], white, k); }; L(1.35, 1.5, -1, 1); L(0.5, 1.4, -1, -0.86); L(0.5, 1.4, 0.86, 1); } out({ shape: m.shape, m: ID }); }
}

/** A place on the straight line between two stations, which is where the drawn road lies. */
function between(p: Path, a: Station, b: Station, s: number): Station { const t = new Station(p, s), f = (s - a.s) / (b.s - a.s || 1); for (const k of ['x', 'y', 'z', 'rx', 'ry', 'rz', 'ux', 'uy', 'uz', 'half', 'vl', 'vr'] as const) t[k] = a[k] + (b[k] - a[k]) * f; return t; }
/** The road's own stations from x to e, which lie in one piece of 20 units, and more at `extra`. What is drawn with them fits the road exactly and never sinks into it. */
function along(p: Path, x: number, e: number, extra: number[], coarse: number): Station[] {
  const a = Math.floor(x / 20 + 1e-6) * 20, grid = stops(p, a, Math.min(p.length, a + 20), [], coarse), o: Station[] = [], want = [x, ...extra.filter((q) => q > x + 0.03 && q < e - 0.03), e];
  for (let i = 0; i < grid.length - 1; i++) { const g = grid[i]!, h = grid[i + 1]!; for (const q of want) if (q >= g.s - 1e-6 && (q < h.s - 1e-6 || i === grid.length - 2)) o.push(between(p, g, h, q)); if (h.s > x + 0.03 && h.s < e - 0.03) o.push(h); }
  return o.sort((q, w) => q.s - w.s).filter((q, i, l) => !i || q.s - l[i - 1]!.s > 0.02);
}
/** A profile drawn along the road, for rails, ropes, ditches ... */
export function sweep(track: Track, o: Sweep, out: (p: Piece) => void) {
  const p = track.paths[o.path ?? 0]!, a = p.sOf(o.from), b0 = p.sOf(o.to), b = p.closed && b0 <= a ? b0 + p.length : b0, k = kindNo(o.kind), c1 = rgb(o.color), c2 = o.color2 ? rgb(o.color2) : c1, area = o.profile.reduce((s, q, i) => { const n = o.profile[(i + 1) % o.profile.length]!; return s + q[0] * n[1] - n[0] * q[1]; }, 0), prof = area > 0 ? o.profile : [...o.profile].reverse(), sides = o.d !== undefined ? [1] : o.side === 'L' ? [-1] : o.side === 'R' ? [1] : [-1, 1];
  const parts: [number, number][] = []; for (let x = a; x < b - 0.01; ) { const L = p.length, base = p.closed && x >= L - 0.01 ? L : 0, y = x - base, e = Math.min(b - base, L, (Math.floor(y / 20 + 1e-6) + 1) * 20); parts.push([y, e]); x = e + base; }
  for (const sd of sides) for (const [x, e] of parts) { const ok = (t: Station) => !o.only || (sd < 0 ? t.el : t.er) === (o.only === 'wall' ? 0 : o.only === 'verge' ? EDGE_VERGE : EDGE_OPEN); const piece = two((coarse) => { const m = new Maker(), all = along(p, x, e, o.every ? Array.from({ length: Math.ceil((e - x) / o.every) + 1 }, (_, i) => (Math.floor(x / o.every!) + i) * o.every!) : [], coarse); let r: Station[] = []; const flush = () => { if (r.length > 1) for (let i = 0; i < prof.length - (o.open ? 1 : 0); i++) { const q = prof[i]!, w = prof[(i + 1) % prof.length]!, D = (t: Station) => (o.d !== undefined ? o.d : t.half + (sd < 0 ? t.vl : t.vr) + (o.off ?? 0)), A: Where = (t) => [sd * (D(t) + q[0]), q[1]], C: Where = (t) => [sd * (D(t) + w[0]), w[1]], c = (t: Station) => (o.every && Math.floor(t.s / o.every + 0.01) % 2 ? c2 : c1); if (sd > 0) band(m, r, C, A, c, k); else band(m, r, A, C, c, k); } r = []; }; for (const t of all) { if (ok(t) && !(t.gap && !o.off)) r.push(t); else flush(); } flush(); return m; }); if (piece) out(piece); }
}
