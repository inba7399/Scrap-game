// Checks tracks and draws their plans: npx tsx tools/kart-plan.ts [id ...] [--out <folder>] -> <id>.png (seen from above, height as colour, and the height along the lap)
import { mkdirSync } from 'node:fs';
import { EDGE_MOUTH, EDGE_OPEN, EDGE_VERGE, hazardAt, newSpot, type Path } from '../shared/kart/track.ts';
import { TRACKS, trackOf } from '../shared/kart/tracks/index.ts';
const a = process.argv.slice(2), oi = a.indexOf('--out'), out = oi >= 0 ? a[oi + 1]! : '', ids = a.filter((q, i) => !q.startsWith('--') && i !== oi + 1 || (oi < 0 && !q.startsWith('--')));
const sharp = out ? (await import('sharp' as string)).default : null; if (out) mkdirSync(out, { recursive: true }); let bad = 0;
for (const def of TRACKS.filter((t) => !ids.length || ids.includes(t.id))) {
  const t = trackOf(def.id), say: string[] = [], where = (p: Path, i: number) => `${p.index ? `branch ${p.index} ` : ''}u ${p.u[i]!.toFixed(2)}`;
  for (const p of t.paths) {
    let worst = 0, wi = 0, up = 0, ui = 0;
    for (let i = 0; i < p.n; i++) { const b = p.bend[i]!, side = b > 0 ? p.half[i]! + p.vergeR[i]! : p.half[i]! + p.vergeL[i]!, k = Math.abs(b) * (side + 2); if (k > worst) { worst = k; wi = i; } if (Math.abs(p.ty[i]!) > up) { up = Math.abs(p.ty[i]!); ui = i; } }
    if (worst > 1) say.push(`bend too tight for its width at ${where(p, wi)}: radius ${(1 / Math.abs(p.bend[wi]!)).toFixed(1)}, half width with verge ${(p.half[wi]! + Math.max(p.vergeL[wi]!, p.vergeR[wi]!)).toFixed(1)}`);
    if (up > 0.42) say.push(`very steep at ${where(p, ui)}: ${(Math.asin(up) * 180 / Math.PI).toFixed(0)} degrees`);
    // Two pieces of road in the same place need height between them.
    for (const q of t.paths) for (let i = 0; i < p.n; i += 3) for (let j = q === p ? i + 40 : 0; j < q.n; j += 3) {
      if (q.index < p.index || (q === p && p.closed && p.n - (j - i) < 40)) continue; const d = Math.hypot(p.x[i]! - q.x[j]!, p.z[i]! - q.z[j]!), h = Math.abs(p.y[i]! - q.y[j]!);
      if (d < p.half[i]! + q.half[j]! + 1.5 && h < 5) { if (p !== q) { const e = q.closed ? 0 : Math.min(j, q.n - j) * q.step; if (e < 45) continue; } say.push(`roads touch: ${where(p, i)} and ${where(q, j)}, ${d.toFixed(1)} apart, height between them ${h.toFixed(1)} (needs 5)`); j = q.n; i = p.n; }
    }
  }
  // Every sample must find itself again.
  const s = newSpot(); for (const p of t.paths) { let e = 0; for (let i = 2; i < p.n - 2; i++) { const o = t.probe(p.x[i]!, p.y[i]!, p.z[i]!, p.index, i - 1, s); if (o.path === p.index && Math.abs(o.d) > 0.05) e++; } if (e) say.push(`path ${p.index}: ${e} samples do not find themselves`); }
  const y = [...t.road.y], turn = [...t.road.bend].reduce((q, b) => q + Math.abs(b) * t.road.step, 0) * 180 / Math.PI;
  console.log(`${def.id}: lap ${t.length.toFixed(0)}, about ${(t.length / 24).toFixed(0)} s, ${def.laps} laps, width ${(2 * Math.min(...t.road.half)).toFixed(1)}-${(2 * Math.max(...t.road.half)).toFixed(1)}, height ${Math.min(...y).toFixed(1)}..${Math.max(...y).toFixed(1)}, x ${Math.min(...t.road.x).toFixed(0)}..${Math.max(...t.road.x).toFixed(0)}, z ${Math.min(...t.road.z).toFixed(0)}..${Math.max(...t.road.z).toFixed(0)}, bends ${turn.toFixed(0)} degrees, ${t.paths.length - 1} branches, ${t.boxes.length} boxes, ${t.buttons.length} buttons, ${t.pads.length} pads, ${def.hazards?.length ?? 0} hazards`);
  for (const m of say) { console.log('  PROBLEM', m); bad = 1; }
  if (!sharp) continue;
  const all = t.paths.flatMap((p) => [...p.x].map((x, i) => [x, p.z[i]!])), x0 = Math.min(...all.map((q) => q[0]!)) - 25, x1 = Math.max(...all.map((q) => q[0]!)) + 25, z0 = Math.min(...all.map((q) => q[1]!)) - 25, z1 = Math.max(...all.map((q) => q[1]!)) + 25, k = 1100 / Math.max(x1 - x0, (z1 - z0) * 1.2), W = (x1 - x0) * k, H = (z1 - z0) * k, lo = Math.min(...y), hi = Math.max(...y, lo + 1), X = (x: number) => ((x - x0) * k).toFixed(1), Z = (z: number) => ((z - z0) * k).toFixed(1), el: string[] = [];
  for (let g = Math.ceil(x0 / 50) * 50; g < x1; g += 50) el.push(`<path d="M${X(g)} 0V${H}" stroke="#ddd"/><text x="${X(g)}" y="12" font-size="12" fill="#888">x ${g}</text>`); for (let g = Math.ceil(z0 / 50) * 50; g < z1; g += 50) el.push(`<path d="M0 ${Z(g)}H${W}" stroke="#ddd"/><text x="2" y="${Z(g)}" font-size="12" fill="#888">z ${g}</text>`);
  const quads = t.paths.flatMap((p) => Array.from({ length: p.closed ? p.n : p.n - 1 }, (_, i) => ({ p, i, h: p.y[i]! }))).sort((q, r) => q.h - r.h);
  for (const { p, i, h } of quads) { const j = p.wrap(i + 1), c = (d: number, q: number) => `${X(p.x[q]! + p.rx[q]! * d)} ${Z(p.z[q]! + p.rz[q]! * d)}`, f = (h - lo) / (hi - lo); if (!p.gap[i]) el.push(`<path d="M${c(-p.half[i]! - p.vergeL[i]!, i)}L${c(p.half[i]! + p.vergeR[i]!, i)}L${c(p.half[j]! + p.vergeR[j]!, j)}L${c(-p.half[j]! - p.vergeL[j]!, j)}Z" fill="#8fbf6a"/><path d="M${c(-p.half[i]!, i)}L${c(p.half[i]!, i)}L${c(p.half[j]!, j)}L${c(-p.half[j]!, j)}Z" fill="hsl(${30 + f * 190} 60% ${72 - f * 30}%)"/>`); for (const [e, sd] of [[p.edgeL[i]!, -1], [p.edgeR[i]!, 1]] as const) if (e !== EDGE_MOUTH) { const w = (q: number) => sd * (p.half[q]! + (sd < 0 ? p.vergeL[q]! : p.vergeR[q]!)); el.push(`<path d="M${c(w(i), i)}L${c(w(j), j)}" stroke="${e === EDGE_OPEN ? '#e33' : e === EDGE_VERGE ? '#385' : '#333'}" stroke-width="2"/>`); } }
  def.road.pts.forEach((p, i) => el.push(`<circle cx="${X(p[0])}" cy="${Z(p[2])}" r="4"/><text x="${Number(X(p[0])) + 6}" y="${Z(p[2])}" font-size="15" font-weight="bold">${i}</text><text x="${Number(X(p[0])) + 6}" y="${Number(Z(p[2])) + 12}" font-size="10">y ${p[1]}</text>`));
  for (const b of t.boxes) el.push(`<rect x="${Number(X(b.x)) - 3}" y="${Number(Z(b.z)) - 3}" width="6" height="6" fill="#b0f"/>`); for (const b of t.buttons) el.push(`<circle cx="${X(b.x)}" cy="${Z(b.z)}" r="2.2" fill="#06c"/>`); for (const b of t.pads) el.push(`<circle cx="${X(b.at.x)}" cy="${Z(b.at.z)}" r="5" fill="#f80"/>`);
  for (const h of def.hazards ?? []) { const q = Array.from({ length: 24 }, (_, i) => hazardAt(h, (i / 24) * h.period * 60, { x: 0, y: 0, z: 0, a: 0 })); el.push(`<path d="M${q.map((v) => `${X(v.x)} ${Z(v.z)}`).join('L')}" fill="none" stroke="#c00" stroke-width="${Math.max(2, h.r * k)}" opacity=".35"/>`); }
  const g = t.grid(0), dx = Math.sin(g.yaw), dz = Math.cos(g.yaw); el.push(`<path d="M${X(g.x)} ${Z(g.z)}L${X(g.x + dx * 14)} ${Z(g.z + dz * 14)}" stroke="#000" stroke-width="4"/>`);
  const P = 130, py = (h: number) => H + P - 12 - ((h - lo) / (hi - lo)) * (P - 40); el.push(`<rect y="${H}" width="${W}" height="${P}" fill="#eee"/><path d="M${y.map((h, i) => `${((i / t.road.n) * W).toFixed(1)} ${py(h).toFixed(1)}`).join('L')}" fill="none" stroke="#06c" stroke-width="2"/>`); def.road.pts.forEach((_, i) => el.push(`<text x="${(t.road.sOf(i) / t.length) * W}" y="${H + P - 1}" font-size="11">${i}</text>`)); el.push(`<text x="4" y="${H + 14}" font-size="12">height ${lo.toFixed(1)} .. ${hi.toFixed(1)}, lap ${t.length.toFixed(0)}</text>`);
  await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H + P}" font-family="Arial"><rect width="100%" height="100%" fill="#fff"/>${el.join('')}</svg>`)).png().toFile(`${out}/${def.id}.png`);
}
process.exitCode = bad;
