// Checks the tracks and draws them with the furniture of their room: npx tsx tools/kart-plan.ts [id ...] --out <folder> -> <id>.png: from above, and the heights along the lap. --room <id>: only the rooms.
import { mkdirSync } from 'node:fs';
import { EDGE_MOUTH, EDGE_OPEN, hazardAt, type Path, Track, type TrackDef } from '../shared/kart/track.ts';
import { bumps, crossings, furniture, gain, jumps, shape, trip } from '../shared/kart/tracks/check.ts';
import type { Lap } from '../shared/kart/tracks/draw.ts';
import { inside, ROOMS, solids } from '../shared/kart/tracks/rooms.ts';
const a = process.argv.slice(2), oi = a.indexOf('--out'), out = oi >= 0 ? a[oi + 1]! : '', ids = a.filter((q, i) => !q.startsWith('--') && (oi < 0 || i !== oi + 1)), ALL = ['bunk', 'books', 'spiral', 'shark', 'neon', 'dino'];
const sharp = out ? (await import('sharp' as string)).default : null; if (out) mkdirSync(out, { recursive: true }); let bad = 0;
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
for (const id of ids.length ? ids : ALL) {
  let mod: Record<string, unknown>; try { mod = await import(`../shared/kart/tracks/${id}.ts`); } catch (e) { console.log(`${id}: ${(e as Error).message}`); bad = 1; continue; }
  const def = mod[id] as TrackDef, lap = mod.at as Lap, t = new Track(def), r = t.road, room = ROOMS[def.world], all = solids(def.world, id), say = [...shape(t), ...crossings(t), ...bumps(t)];
  const turn = [...r.bend].reduce((q, b) => q + Math.abs(b) * r.step, 0) * 180 / Math.PI;
  console.log(`${id}: lap ${t.length.toFixed(0)}, about ${(t.length / 25).toFixed(0)} s, ${def.laps} laps, height ${Math.min(...r.y).toFixed(1)}..${Math.max(...r.y).toFixed(1)}, bends ${turn.toFixed(0)} degrees, ${r.loops.length} loops, ${t.boxes.length} bubbles, ${t.buttons.length} discs, ${t.pads.length} pads, ${def.hazards?.length ?? 0} hazards`);
  for (const p of t.paths.slice(1)) { const b = def.branches![p.index - 1]!, main = p.to - p.from; console.log(`  way ${p.index} ${b.kind}${b.hidden ? ' hidden' : ''}: ${p.length.toFixed(0)} long instead of ${main.toFixed(0)} (${(main - p.length).toFixed(0)}), leaves at ${p.from.toFixed(0)}${say.length ? '' : ((g) => `: brings ${g.gain.toFixed(1)} s (${(g.way.time / 60).toFixed(1)} instead of ${(g.main.time / 60).toFixed(1)}), slowest ${g.way.low.toFixed(0)}, rims ${g.way.hit}, falls ${g.way.fell}; with a boost ${gain(t, p.index, { push: true }).gain.toFixed(1)}`)(gain(t, p.index))}`); }
  if (!say.length) { const q = trip(t, 0, 60, t.length + 60); console.log(`  a careful lap: ${(q.time / 60).toFixed(1)} s, slowest ${q.low.toFixed(0)}, fastest ${q.top.toFixed(0)}, rims ${q.hit}, falls ${q.fell}`); }
  for (const j of jumps(t)) console.log(`  jump ${j.path ? `way ${j.path} ` : ''}at ${j.a.toFixed(0)}, ${(j.b - j.a).toFixed(1)} wide: lands ${j.land.toFixed(1)} behind it when slow`);
  for (const m of say) { console.log('  PROBLEM', m); bad = 1; }
  if (!sharp) continue;
  const ext = [[0, 0, room.w, room.d], ...(room.open ?? [])], x0 = Math.min(...ext.map((b) => b[0]! - b[2]! / 2)) - 6, x1 = Math.max(...ext.map((b) => b[0]! + b[2]! / 2)) + 6, z0 = Math.min(...ext.map((b) => b[1]! - b[3]! / 2)) - 6, z1 = Math.max(...ext.map((b) => b[1]! + b[3]! / 2)) + 6;
  const k = 1500 / (x1 - x0), WW = 1500, H = (z1 - z0) * k, X = (x: number) => ((x - x0) * k).toFixed(1), Z = (z: number) => ((z - z0) * k).toFixed(1), el: string[] = [], text = (x: number | string, y: number | string, s: string, o = '') => `<text x="${x}" y="${y}" ${o}>${esc(s)}</text>`;
  for (const b of ext) el.push(`<rect x="${X(b[0]! - b[2]! / 2)}" y="${Z(b[1]! - b[3]! / 2)}" width="${b[2]! * k}" height="${b[3]! * k}" fill="#f6f2ea" stroke="#555" stroke-width="3"/>`);
  for (let g = Math.ceil(x0 / 20) * 20; g < x1; g += 20) el.push(`<path d="M${X(g)} 0V${H}" stroke="${g % 100 ? '#e6e0d4' : '#cbbf9f'}"/>`, text(X(g), 12, String(g), 'font-size="12" fill="#888"')); for (let g = Math.ceil(z0 / 20) * 20; g < z1; g += 20) el.push(`<path d="M0 ${Z(g)}H${WW}" stroke="${g % 100 ? '#e6e0d4' : '#cbbf9f'}"/>`, text(2, Z(g), String(g), 'font-size="12" fill="#888"'));
  const quads: { h: number; s: string }[] = [];
  for (const q of all) { const A = q.turn * Math.PI / 180, s = Math.sin(A), c = Math.cos(A), at = (u: number, v: number) => `${X(q.x + u * c + v * s)} ${Z(q.z - u * s + v * c)}`; quads.push({ h: q.y1, s: q.round ? `<circle cx="${X(q.x)}" cy="${Z(q.z)}" r="${(q.w / 2) * k}" fill="#8f8a80" fill-opacity=".55" stroke="#555"/>` : `<path d="M${at(-q.w / 2, -q.d / 2)}L${at(q.w / 2, -q.d / 2)}L${at(q.w / 2, q.d / 2)}L${at(-q.w / 2, q.d / 2)}Z" fill="hsl(35 ${q.thing.use.startsWith('carries') ? 50 : 15}% ${Math.max(45, 82 - q.y1 * 0.5)}%)" fill-opacity=".55" stroke="#777"/>` }); }
  const lo = Math.min(0, ...t.paths.flatMap((p) => [...p.y])), hi = Math.max(20, ...t.paths.flatMap((p) => [...p.y]));
  for (const p of t.paths) for (let i = 0; i < (p.closed ? p.n : p.n - 1); i++) {
    if (p.gap[i]) continue; const j = p.wrap(i + 1), c = (d: number, q: number) => `${X(p.x[q]! + p.rx[q]! * d)} ${Z(p.z[q]! + p.rz[q]! * d)}`, f = (p.y[i]! - lo) / (hi - lo), b = p.index ? def.branches![p.index - 1]! : null, col = b ? `hsl(${b.kind === 'short' ? 130 : b.kind === 'long' ? 285 : 200} 60% ${60 - f * 20}%)` : `hsl(${22 - f * 22} 90% ${66 - f * 30}%)`;
    let s = `<path d="M${c(-p.half[i]!, i)}L${c(p.half[i]!, i)}L${c(p.half[j]!, j)}L${c(-p.half[j]!, j)}Z" fill="${col}" stroke="${col}" stroke-width=".6"/>`; for (const [e, sd] of [[p.edgeL[i]!, -1], [p.edgeR[i]!, 1]] as const) if (e !== EDGE_MOUTH) s += `<path d="M${c(sd * p.half[i]!, i)}L${c(sd * p.half[j]!, j)}" stroke="${e === EDGE_OPEN ? '#e0f' : '#7a2a00'}" stroke-width="2"/>`; quads.push({ h: p.y[i]!, s });
  }
  quads.sort((u, v) => u.h - v.h).forEach((q) => el.push(q.s));
  for (const t of room.things) el.push(text(X(t.x - t.w / 2 + 1), Number(Z(t.z)) + 4, `${t.id} ${t.top}`, 'font-size="13" fill="#333" font-style="italic"'));
  for (const q of furniture(t)) { const p = t.paths[q.path]!; el.push(`<circle cx="${X(p.x[q.i]!)}" cy="${Z(p.z[q.i]!)}" r="5" fill="red"/>`); }
  for (const b of t.boxes) el.push(`<circle cx="${X(b.x)}" cy="${Z(b.z)}" r="4" fill="#0cf" stroke="#036"/>`); for (const b of t.buttons) el.push(`<circle cx="${X(b.x)}" cy="${Z(b.z)}" r="2.6" fill="#04c"/>`); for (const b of t.pads) el.push(`<circle cx="${X(b.at.x)}" cy="${Z(b.at.z)}" r="6" fill="#fd0" stroke="#000"/>`);
  for (const h of def.hazards ?? []) { const q = Array.from({ length: 24 }, (_, i) => hazardAt(h, (i / 24) * h.period * 60, { x: 0, y: 0, z: 0, a: 0 })).filter((v) => v.y > -99); el.push(`<path d="M${q.map((v) => `${X(v.x)} ${Z(v.z)}`).join('L')}" fill="none" stroke="#c00" stroke-width="${Math.max(4, h.r * k)}" opacity=".4"/>`); }
  for (const n of lap.names) { const [x, y, z] = lap.place(n, lap.len(n) / 2, 0); el.push(text(X(x), Z(z), n, 'font-size="15" font-weight="bold" text-anchor="middle" stroke="#fff" stroke-width="3" paint-order="stroke"'), text(X(x), Number(Z(z)) + 13, `y ${y.toFixed(0)}, ${lap.len(n).toFixed(0)}`, 'font-size="11" text-anchor="middle" stroke="#fff" stroke-width="2" paint-order="stroke"')); }
  const g = t.grid(0), dx = Math.sin(g.yaw), dz = Math.cos(g.yaw), s0 = r.point(0, 0); el.push(`<path d="M${X(s0.x - dz * 7)} ${Z(s0.z + dx * 7)}L${X(s0.x + dz * 7)} ${Z(s0.z - dx * 7)}" stroke="#000" stroke-width="5"/><path d="M${X(g.x)} ${Z(g.z)}L${X(g.x + dx * 14)} ${Z(g.z + dz * 14)}" stroke="#000" stroke-width="4"/>`);
  // Heights: one strip for the lap and one for each way, with everything that lies over or under the road.
  let top = H; const strip = (p: Path, title: string) => {
    const P = p.closed ? 260 : 130, y1 = Math.max(hi + 26, 30), sx = Math.min(WW / p.length, 4), py = (h: number) => top + P - 14 - ((h + 4) / (y1 + 4)) * (P - 20); el.push(`<rect y="${top}" width="${WW}" height="${P}" fill="${p.index % 2 ? '#eef' : '#f2f2f2'}" stroke="#999"/>`, text(4, top + 14, title, 'font-size="13"'));
    for (let h = 0; h < y1; h += 10) el.push(`<path d="M0 ${py(h)}H${WW}" stroke="#ddd"/>`, text(WW - 24, py(h), String(h), 'font-size="10" fill="#888"'));
    for (let i = 0; i < p.n; i += 1) if (!p.loop[i]) for (const q of all) if ([-1, 0, 1].some((d) => inside({ ...q, y0: -99, y1: 999 }, p.x[i]! + p.rx[i]! * d * p.half[i]!, 0, p.z[i]! + p.rz[i]! * d * p.half[i]!, 0.6)) && q.y0 < y1) el.push(`<rect x="${i * p.step * sx}" y="${py(Math.min(q.y1, y1))}" width="${p.step * sx + 0.3}" height="${Math.max(1, py(q.y0) - py(Math.min(q.y1, y1)))}" fill="#b9a98a" fill-opacity=".6"/>`);
    for (let i = 0; i < p.n; i += 2) for (const q of t.paths) for (let j = 0; j < q.n; j += 3) if (Math.abs(q.x[j]! - p.x[i]!) < 3 && Math.abs(q.z[j]! - p.z[i]!) < 3 && (q !== p || Math.min(Math.abs(i - j), p.n - Math.abs(i - j)) > 30)) el.push(`<circle cx="${i * p.step * sx}" cy="${py(q.y[j]!)}" r="2" fill="#f60"/>`);
    el.push(`<path d="M${[...p.y].map((h, i) => `${(i * p.step * sx).toFixed(1)} ${py(h + p.lift(i * p.step, 0)).toFixed(1)}`).join('L')}" fill="none" stroke="#c30" stroke-width="2.5"/>`);
    if (p.closed) for (const n of lap.names) { const s = p.sOf(lap.at(n)) * sx; el.push(`<path d="M${s} ${top}V${top + P}" stroke="#999" stroke-dasharray="3 3"/>`, text(s + 2, top + P - 3, n, 'font-size="11"')); } top += P;
  };
  for (const p of t.paths) strip(p, p.index ? `way ${p.index} (${def.branches![p.index - 1]!.kind}), ${p.length.toFixed(0)} long` : `${def.name}: heights along the lap of ${t.length.toFixed(0)}`);
  await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${WW}" height="${top}" font-family="Arial"><rect width="100%" height="100%" fill="#fff"/>${el.join('')}</svg>`)).png().toFile(`${out}/${id}.png`);
}
process.exitCode = bad;
