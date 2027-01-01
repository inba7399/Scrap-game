/** The garage by day, its gate open to the garden. Where things stand comes from shared/kart/tracks/rooms.ts, the models from art/kart/garage (set 'garage'). */
import { FLOOR, PROPS } from '../../../../shared/kart/tracks/rooms.ts';
import type { At, Builder, World } from '../view/api.ts';

const TINS = ['tin1', 'tin2', 'tin3', 'tin4', 'tin5'];
export const world: World = {
  sets: ['garage'], look: {
    sky: [[1.0, 1.25, 1.45], [1.45, 1.45, 1.32], [0.85, 0.98, 0.66]], leaf: [0.68, 0.88, 0.44], fog: { color: [1.02, 1.03, 0.9], near: 200, far: 1100 }, sun: { dir: [0.72, 0.62, -0.2], color: '#ffe5bd', power: 3.0 }, above: '#b6bcc0', below: '#8c7b66', soft: 0.94, dust: { color: '#fff2d8', n: 40 },
    room: { x: [-180, 180], y: [-3, 117], z: [-160, 160], floor: '#655e55', wall: '#c4b69c', ceiling: '#b0a897', stuff: { color: '#4c4238', height: 46 }, lights: [{ on: '+x', at: [-35, 42], size: [166, 90], color: '#f6fbf4', power: 6, soft: 3 }, { on: '-z', at: [-85, 72], size: [90, 45], color: '#f4faf6', power: 7, soft: 3 }, { on: 'top', at: [0, 0], size: [150, 60], color: '#e9e6dc', power: 1.4, soft: 40 }] },
  },
  /** The shark breathes, shakes before it bites and snaps shut; its signals light up as a warning. */
  hazard(model, _node, tick, parts, q) { if (model !== 'garage.shark') return; const top = parts.top, on = parts.on; if (top) top.rotation.x = -0.43 * (1 - q.b) + (q.b === 1 ? Math.sin(tick * 0.045) * 0.014 : 0); if (on) on.visible = q.b < 0.995 && Math.floor(tick / 5) % 3 < 2; },
  build(b) {
    const id = b.track.def.id, put = (m: string, x: number, y: number, z: number, yaw = 0, o: Partial<At> = {}) => b.put(`garage.${m}`, { x, y, z, yaw, ...o });
    shell(put); furniture(put, b); walls(put); garden(put, b); hazards(put, b); for (const t of PROPS[id] ?? []) prop(t, put, b);
  },
};
type Put = (m: string, x: number, y: number, z: number, yaw?: number, o?: Partial<At>) => void;
/** Floor, walls, ceiling: they throw no shadow, the main light comes through them. */
function shell(put: Put) {
  const bare = { shadow: false }; for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) put(`floor${i}${k}`, -180 + 120 * i, FLOOR, -160 + 120 * k, 0, bare);
  for (const m of ['stains', 'backwall', 'leftwall', 'frontwall', 'rightwall', 'outwall', 'ceiling', 'door']) put(m, 0, 0, 0, 0, bare);
}
function furniture(put: Put, b: Builder) {
  put('bench', -85, 0, -140); put('chest', -164, 0, 37); put('drawer', -138, 0, 37); put('spanner', -163, 46, 36, 68); put('pegs', -179.9, 0, 37); put('drill', -165, 0, -140); put('shelf', -168, 0, 118);
  for (let i = 0; i < 5; i++) put('big_tyre', 48 + [0, 0.1, -0.1, 0.05, 0][i]!, FLOOR + 10 * i, -62, i * 47);
  put('box1', 145, FLOOR, -139, 2); put('box1', 165, FLOOR, -139, -1, { scale: [0.98, 1, 1] }); put('box2', 154, FLOOR + 27, -139, 9, { scale: [1.1, 1.12, 1.05] });
  // On the boards of the stand.
  for (const [k, y] of [1, 17, 33, 49].entries()) for (let i = 0; i < 4; i++) { const r = b.rnd(); if (r < 0.14) put('jar', -166, y, 97 + i * 14, r * 900, { scale: 1.25 }); else put(TINS[(i * 2 + k * 3) % 5]!, -168 + (r - 0.5) * 3, y, 97 + i * 14, 90 + (r - 0.5) * 60, { scale: [1, k === 1 && i === 2 ? 0.75 : 1, 1] }); }
  put('bucket', -168, 62.4, 100); put('box2', -168, 62.4, 130, 84, { scale: 0.7 });
  // On the workbench, behind the road; the gap at x -92 is where the tin of the shark track starts.
  put('radio', -140, 34, -152, 14); put('mug', -128, 34, -152); put('tin2', -119, 34, -152.3, 20, { scale: 0.85 }); put('jar', -110, 34, -152, 0); put('sockets', -101, 34, -151.5, 0, { scale: 0.9 }); put('oilcan', -78, 34, -152, 30); put('vise', -66, 34, -152.6, 90, { scale: 0.8 }); put('tin1', -53, 34, -152.3, -20, { scale: 0.85 }); put('tin4', -43, 34, -152, 40, { scale: 0.8 }); put('mug', -35, 34, -152, 100); put('box2', -26, 34, -152.6, 4, { scale: [0.42, 0.5, 0.4] });
  // On its lower board.
  put('tub', -132, 10, -141, 3); put('tin4', -113, 10, -138, 10); put('tin2', -99, 10, -142, -14); put('kit', -79, 10, -140, -8); put('tin5', -60, 10, -137, 30); put('tin1', -47, 10, -143, 0); put('crate1', -33, 10, -140, 4);
  // Beside it along the back wall.
  for (let i = 0; i < 3; i++) put('old_tyre', -1 + [0, 0.8, -0.5][i]!, FLOOR + 8.2 * i, -147.4, i * 31, { scale: 0.82 }); put('can', 20, FLOOR, -151, 20); put('bucket', 34, FLOOR, -152); put('box3', 64, FLOOR, -146, 176, { scale: 0.9 }); put('lumber', 110, FLOOR, -160, 0);
  // Along the left wall.
  put('fridge', -166, 0, -58); for (let i = 0; i < 3; i++) put('old_tyre', -164 + i * 0.5, FLOOR + 9 * i, -99, i * 53, { scale: 0.9 }); put('bucket', -169, FLOOR, 76, 40); put('cone', -168, FLOOR, -28);
  // In the free place in the middle.
  put('jack', -12, FLOOR, 3, 62); put('loose', 16, FLOOR, 14, 20); put('cone', 148, FLOOR, 62); put('cone', 158, FLOOR, 70, 30);
}
function walls(put: Put) {
  const back = { shadow: false }; put('cabinet', 5, 66, -160, 0); put('box2', -14, 100, -152, 6, { scale: [0.8, 0.6, 0.5] }); put('box1', 16, 100, -152, -4, { scale: [0.9, 0.5, 0.42] }); put('sign', 92, 84, -160, 0, back); put('clock', 32, 88, 160, 180, back);
  put('bicycle', -62, FLOOR, 151, 180, { pitch: 7 }); put('broom', -14, FLOOR, 153, 0, { pitch: 6 }); put('rake', 8, FLOOR, 153, 0, { pitch: 6 }); put('shovel', 24, FLOOR, 154, 0, { pitch: 5 }); put('bin', 44, FLOOR, 145, 180); put('mower', 122, FLOOR, 146, 168);
  put('box1', 160, FLOOR, 118, -96, { scale: 1.35 }); put('box2', 158, 33.4, 118, 12); put('plant1', 164, FLOOR, 86, 40, { scale: 1.15 }); put('plant2', 150, FLOOR, 148, 0, { scale: 1.1 });
}
function garden(put: Put, b: Builder) {
  const bare = { shadow: false }; put('patio', 0, 0, 0, 0, bare); put('fence', 0, 0, 0, 0, bare); put('house', 430, 0, -30, 0, bare); put('tree', 372, FLOOR, -120, 0, bare); put('tree', 384, FLOOR, 40, 130, { ...bare, scale: 1.15 }); put('tree', 300, FLOOR, -196, 70, { ...bare, scale: 0.9 });
  for (const [x, z, s, t] of [[332, -140, 1.2, 0], [331, -112, 1, 1], [330, -20, 1.1, 2], [332, 6, 1.35, 0], [330, 34, 1, 1], [328, 76, 1.3, 2], [300, 82, 1.1, 1], [270, -152, 1.2, 2], [242, -150, 1, 0], [300, -150, 1.35, 1], [214, 80, 1.2, 0]] as const) put(t === 1 ? 'roses' : 'bush', x, FLOOR, z, x * 7 + z * 3, { scale: s, tint: t === 2 ? '#dcecc0' : '#ffffff' });
  put('seat', 262, FLOOR, 56, 12); put('plant1', 196, FLOOR, 66, 0); put('plant2', 202, FLOOR, -145, 0, { scale: 1.1 }); put('hose', 206, FLOOR, 36, 60); put('watering', 214, FLOOR, -142, 60); put('ball', 300, FLOOR, -128);
  b.scatter(['garage.tuft'], { n: 60, x: 288, z: -35, w: 96, d: 230, y: FLOOR, clear: 3, scale: [0.9, 1.7] });
}
/** The crane that carries the hook, and the painted bars before the shark's teeth. */
function hazards(put: Put, b: Builder) {
  for (const h of b.track.def.hazards ?? []) if (h.model === 'garage.hook' && h.kind === 'swing') put('hoist', h.x, h.y, h.z);
    else if (h.model === 'garage.shark' && h.kind === 'bite') {
      // Flat on the road, which leans here.
      const p = b.track.road, a = (h.yaw * Math.PI) / 180, x = h.x - Math.sin(a) * 13.8, z = h.z - Math.cos(a) * 13.8, deg = 180 / Math.PI; let n = 0; for (let i = 0; i < p.n; i++) if (Math.hypot(p.x[i]! - x, p.z[i]! - z) < Math.hypot(p.x[n]! - x, p.z[n]! - z)) n = i;
      put('stripes', p.x[n]!, p.y[n]! + 0.02, p.z[n]!, Math.atan2(p.tx[n]!, p.tz[n]!) * deg, { shadow: false, pitch: -Math.asin(p.ty[n]!) * deg, roll: -Math.asin(p.ry[n]!) * deg });
    }
}
/** What the track alone needs: what carries it, what hides its ways. */
function prop(t: (typeof PROPS)[string][number], put: Put, b: Builder) {
  const h = t.top - FLOOR, { x, z } = t, yaw = t.turn ?? 0;
  if (t.glow) {
    const out = b.track.def.id === 'shark'; if (out) put('lantern', x, FLOOR, z); else put('worklamp', x, t.base!, z); const y = out ? 3 : t.base! + 2.6;
    b.lamp({ x, y: y + 1, z, color: t.glow, power: 2.2, range: 34 }); b.halo({ x, y, z, color: t.glow, r: 5, power: 0.8 }); return;
  }
  if (/^Paint tins/.test(t.name)) { const n = Math.max(1, Math.round(h / (t.w * 1.05))), e = h / n; for (let i = 0; i < n; i++) put(TINS[(i * 2 + Math.abs(Math.round(x * 3 + z))) % 5]!, x + (i % 2 ? 0.25 : 0), FLOOR + e * i, z - (i % 2 ? 0.2 : 0), i * 70 + x, { scale: [(t.w - 0.5) / 12, e / 12.6, (t.w - 0.5) / 12] }); return; }
  if (/crates/.test(t.name)) { const n = Math.max(1, Math.round(h / (t.w * 0.75))), e = h / n; for (let i = 0; i < n; i++) put('crate1', x, FLOOR + e * i, z, yaw + 90 * i, { scale: [t.w / 13, e / 9.6, t.w / 13] }); return; }
  if (t.id === 't5') put('toolbox', x, FLOOR, z); else if (t.id === 't6') put('block', x, FLOOR, z); else if (t.id === 'steps') put('steps', x, 0, z); else if (t.id === 'sheet') put('dust', x, t.top, z, 90); else if (t.id === 'bags') put('bags', x, 0, z);
  else if (t.id === 'blanket') { put('blanket', x, t.top, z); put('line', x, 0, z); } else if (t.id === 'flowers') put('sunflowers', x, 0, z); else console.warn('garage: nothing for', t.id);
}
