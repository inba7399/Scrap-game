/** The bedroom by day: blue walls, sun through the window, a bunk bed with stars on its blanket, and books that carry the track. The tracks run over, under and through
 *  the furniture, so every piece stands exactly where shared/kart/tracks/rooms.ts says. Models: art/kart/bedroom. */
import { FLOOR, PROPS, ROOMS, inside, solids, type Thing } from '../../../../shared/kart/tracks/rooms.ts';
import type { At, Builder, World } from '../view/api.ts';
import { shell } from './blocks.ts';

const BRICKS = ['#d22a20', '#f3b714', '#1f5cc0', '#23a043', '#d22a20', '#f3b714'];
/** Middle of the round rug. */ const RUG = [2, 62] as const;
/** Books on top of each other fill the planned box exactly, each a little askew but never outside of it. */
function pile(b: Builder, q: Thing, thin: boolean) {
  const H = q.top - (q.base ?? FLOOR), T = [2.4, 1.9, 2.2, 2.7, 1.6, 1.8, 2, 2.6], list: [string, number][] = []; let sum = 0;
  for (let k = Math.floor(b.rnd() * 8); sum < H - 0.7; k += 1 + Math.floor(b.rnd() * 3)) { const mag = thin ? b.rnd() < 0.9 : b.rnd() < 0.12, t = mag ? 0.8 : T[k % 8]!; list.push([mag ? `mag${k % 6}` : `book${k % 8}`, t]); sum += t; }
  const sy = H / sum; let y = q.base ?? FLOOR; for (const [id, t] of list) {
    const turn = Math.floor(b.rnd() * 4), a = (b.rnd() - 0.5) * (thin ? 9 : 6), s = Math.abs(Math.sin((a * Math.PI) / 180)), along = turn % 2 ? q.w : q.d, across = turn % 2 ? q.d : q.w, short = across * (0.86 + b.rnd() * 0.14) - s * along, long = along - s * across;
    b.put(`bedroom.${id}`, { x: q.x, y, z: q.z, yaw: (q.turn ?? 0) + turn * 90 + a, scale: [short / 12, sy, long / 15] }); y += t * sy;
  }
}
/** Small things on the floor: at least 3 from every rim, clear of the furniture and of each other. */
function strew(b: Builder, o: { n: number; x: [number, number]; z: [number, number]; models: string[]; r: number; tints?: string[]; y?: number; flat?: number }, taken: [number, number, number][]) {
  const all = solids('bedroom', b.track.def.id); for (let i = 0, k = 0; i < o.n * 12 && k < o.n; i++) {
    const x = o.x[0] + b.rnd() * (o.x[1] - o.x[0]), z = o.z[0] + b.rnd() * (o.z[1] - o.z[0]); if (!b.free(x, z, o.r + 3) || taken.some((t) => Math.hypot(t[0] - x, t[1] - z) < t[2] + o.r) || all.some((q) => q.y0 < 4 && inside({ ...q, y0: -1e3, y1: 1e3 }, x, 0, z, o.r + 1))) continue;
    taken.push([x, z, o.r]); k++; b.put(`bedroom.${o.models[Math.floor(b.rnd() * o.models.length)]}`, { x, y: (o.y ?? FLOOR) + (Math.hypot(x - RUG[0], z - RUG[1]) < 42 ? 0.38 : 0), z, yaw: b.rnd() * 360, pitch: o.flat, tint: o.tints?.[Math.floor(b.rnd() * o.tints.length)] });
  }
}
/** A cloth in an opening of the bookcase. It sways a little, so that one sees that it is soft. */
const curtain = (b: Builder, q: Thing) => b.live('bedroom.curtain', { x: q.x, y: q.top - 0.3, z: q.z, scale: [1, (q.top - (q.base ?? FLOOR) - 0.5) / 18, 1] }, (_, t, parts) => { const c = parts.cloth; if (c) c.rotation.set(Math.sin(t * 1.7) * 0.05 + Math.sin(t * 2.9) * 0.02, 0, 0); });

export const world: World = {
  sets: ['bedroom'], look: {
    /* Brighter than white: outside is day, in here it is not. */ sky: [[1.3, 1.5, 1.66], [1.6, 1.66, 1.6], [1.1, 1.3, 0.85]], leaf: [0.92, 1.16, 0.6], fog: { color: '#8fa3b0', near: 150, far: 620 }, sun: { dir: [-0.42, 0.78, -0.52], color: '#ffe2b0', power: 3.0 }, above: '#a9bfd6', below: '#b6a088', soft: 0.95, dust: { color: '#fff2d0', n: 70 },
    room: { x: [-160, 160], y: [-3, 105], z: [-130, 130], floor: '#7a5539', wall: '#5f83a3', ceiling: '#dfe3e6', stuff: { color: '#5a4334', height: 40 }, lights: [{ on: '-z', at: [-15, 65], size: [70, 60], color: '#fff6e0', power: 8, soft: 3 }, { on: 'top', at: [0, 10], size: [120, 90], color: '#dfe9f2', power: 1.5, soft: 40 }, { on: '+x', at: [-90, 48], size: [16, 14], color: '#ffd89a', power: 3, soft: 6 }, { on: '-x', at: [60, 60], size: [90, 60], color: '#a8bccb', power: 1.1, soft: 30 }] },
  },
  build(b) {
    const id = b.track.def.id, bunk = id === 'bunk', at = Object.fromEntries(ROOMS.bedroom.things.map((t) => [t.id, t])), F = FLOOR, put = (m: string, x: number, y: number, z: number, yaw = 0, o: Partial<At> = {}) => b.put(`bedroom.${m}`, { x, y, z, yaw, ...o }), stand = (m: string, yaw = 0) => put(m, at[m]!.x, F, at[m]!.z, yaw);
    shell(b, 'bedroom', { floor: ['floor', '#74502f'], wall: '#6489ab', ceiling: '#e2eefa', skirt: '#e8e6e0', holes: { '-z': [{ at: -15, w: 70, y0: 35, y1: 95 }] } });
    for (const x of [-162.6, 162.6]) for (const z of [-132.6, 132.6]) b.box('wall', '#6489ab', { x, y: F, z, shadow: false }, 6, 108, 6); // no daylight through the corners
    // Furniture. Wardrobe and chest turn their fronts into the room.
    for (const m of ['bed', 'desk', 'bookcase', 'lowshelf', 'night']) stand(m); stand('wardrobe', 90); stand('chest', 180); put('window', -15, 35, -130); put('door', -132.5, F, 130, 180); put('chair', 80, F, -14, 205); put('teddy', 80, F + 18.2, -14.4, 205); put('rug', RUG[0], F, RUG[1]); put('guitar', -25, F, -121.4, 8, { pitch: -10 }); put('pendant', 12, 105, 20);
    put('nightlamp', -48, 13, -120); b.lamp({ x: -48, y: 23, z: -117, color: '#ffc470', power: 5, range: 34 }); b.halo({ x: -48, y: 22.5, z: -120, color: '#ffc470', r: 8, power: 0.28 });
    // Walls: our own posters, a board with notes over the desk, stars that glow at night over the bed.
    put('planet', 41, 64, -129.9); put('pins', 89, 60, -129.9); put('rocket', 127, 64, -129.9, 0, { roll: 2 }); put('hills', -159.9, 44, -80, 90); put('dino', -159.9, 50, -12, 90); put('racer', 159.9, 44, 96, -90, { scale: 1.25 }); put('planet', 159.9, 52, 46, -90); put('loop', -64, 42, 129.9, 180, { scale: 1.1 }); put('dino', -6, 40, 129.9, 180, { scale: 1.1 }); put('rocket', 88, 42, 129.9, 180, { scale: 1.1 }); put('hills', 133, 36, 129.9, 180); put('clock', -96, 72, 129.9, 180); put('socket', -106, 9, 129.9, 180); put('socket', -159.9, 9, -5, 90);
    for (let i = 0; i < 16; i++) put('wallstar', -159.8, (i < 7 ? 26 : 66) + b.rnd() * 32, i < 7 ? -126 + b.rnd() * 26 : -124 + b.rnd() * 92, 90, { scale: 0.8 + b.rnd() * 1.1, roll: b.rnd() * 70 });
    // The bookcase: books only where no track goes through (rows at -3, 16.5, 36, 55.5; columns at 104.25, 125.75, 147.25).
    const X = [104.25, 125.75, 147.25], books = (n: number, c: number, y: number, yaw = 0) => put(`row${n}`, X[c]!, y, 10, yaw);
    books(1, 0, 55.5); put('globe', 121, 55.5, 10, 30); put('mag2', 131, 55.5, 10, 12, { scale: [0.8, 3, 0.8] }); books(3, 2, 55.5); books(0, 2, 36); books(2, 0, 16.5); books(1, 2, 16.5, 180); put('bin', X[2]!, F, 10, 0, { scale: [0.76, 1, 0.62], tint: '#4f9a5a' });
    if (bunk) { books(3, 0, 36); put('robot', X[1]!, 36, 10, 20); } else { books(0, 0, F); put('bin', X[1]!, F, 10, 0, { scale: [0.76, 1, 0.62], tint: '#3d6ea8' }); }
    for (const [x, n] of [[6.4, 1], [26, 2]] as const) put(`row${n}`, x, 10.1, -119.5, 0, { scale: [0.94, 0.66, 0.9] });
    // On the desk and the low shelf: in `books` the track runs over both, only the strip at the wall is free.
    put('mug', 71, 27, -124.6); put('book3', 80, 27, -124.4, 84, { scale: 0.42 });
    if (bunk) { put('desklamp', 112, 27, -121); b.lamp({ x: 119, y: 40, z: -118, color: '#ffd79a', power: 6, range: 44 }); b.halo({ x: 119.5, y: 42, z: -120.5, color: '#ffe0a8', r: 8, power: 0.35 }); put('openbook', 92, 27, -109, 8); put('pencil', 106, 27.3, -105, 62, { pitch: 90 }); pile(b, { ...at.desk!, x: 132, z: -115, w: 13, d: 11, base: 27, top: 33 }, false); put('globe', 45, 22, -119, 40); pile(b, { ...at.desk!, x: 6, z: -118.5, w: 14, d: 12, base: 22, top: 30 }, true); put('teddy', 25, 22, -119, -14, { scale: 0.95 }); }
    for (const [x, t] of [[-98, '#2f62b0'], [-72, '#2f62b0']] as const) put('bin', x, F, -108, 90, { scale: [1, 0.8, 1], tint: t });
    // Along the right and the front wall.
    put('backpack', 153, F, 70, -96); put('board', 156.6, F, 55, -90, { pitch: -7 }); put('truck', -68, F, 121.9, 68); put('sneaker', -33, F, 121.6, 262); put('sneaker', -46, F, 121.8, 284, { scale: [-1, 1, 1] }); put('crate', -6, F, 122, 180); put('bin', -146, 82, 52, 90, { tint: '#b8402f', scale: [0.9, 0.8, 0.8] }); put('book1', 84, F, 123, 20, { scale: 0.8 }); put('mag3', 84, F + 1.55, 123, 38, { scale: 0.8 });
    // What belongs to one track only.
    for (const q of PROPS[id] ?? []) {
      if (q.id === 'hide' && bunk) put('hidebook', q.x, F, q.z); else if (/^(b|books)\d+$|^hide$/.test(q.id)) pile(b, q, /[1368]$/.test(q.id)); else if (q.id === 'box') put('cardbox', q.x, F, q.z, q.turn); else if (q.parts && !q.parts.length) curtain(b, q);
      else if (q.glow) { const h = q.top - 10; if (h > F + 0.5) for (let y = F, i = 0; y < h - 0.01; i++) { const t = Math.min(1.1, h - y); b.cylinder('plastic', BRICKS[i % 4]!, { x: q.x, y, z: q.z }, 0.68, t, 12); y += t; } put('torch', q.x, h, q.z); b.lamp({ x: q.x, y: q.top + 1, z: q.z, color: q.glow, power: 7, range: 24 }); b.halo({ x: q.x, y: q.top - 1.7, z: q.z, color: q.glow, r: 6, power: 1.1 }); }
    }
    // The ball rolls over two rulers; the swinging lamp hangs on an arm that stands at the back of the desk.
    if (bunk) { put('ruler', -44, -0.95, -61.2, 0, { pitch: -10.75 }); put('ruler', -44, -0.95, -24.8, 0, { pitch: 10.75 }); }
    for (const h of b.track.def.hazards ?? []) if (h.kind === 'swing') {
      const C = '#e8e2d2', J = '#4a4d52', base = [h.x - 8, 27, -124.4] as const, P: [number, number, number][] = [[base[0], 28, base[2]], [base[0] - 5, h.y - 2, base[2] + 0.4], [h.x, h.y, h.z]]; b.cylinder('gloss', C, { x: base[0], y: 27, z: base[2] }, 3.1, 1, 22, 2.8);
      for (const e of [-0.5, 0.5]) { b.tube('metal', '#9aa0a6', [[P[0]![0], P[0]![1], P[0]![2] + e], [P[1]![0], P[1]![1], P[1]![2] + e]], 0.2); b.tube('metal', '#9aa0a6', [[P[1]![0], P[1]![1] + e, P[1]![2]], [P[2]![0], P[2]![1] + e, P[2]![2]]], 0.2); }
      for (const p of P) b.cylinder('metal', J, { x: p[0], y: p[1], z: p[2] - 0.8, pitch: 90 }, 0.62, 1.6, 12); b.lamp({ x: h.x, y: h.y - h.len - 1, z: h.z, color: '#ffe0a8', power: 5, range: 24 });
    }
    // Toys on the floor, in the wide places that both tracks leave free.
    const taken: [number, number, number][] = [[80, -14, 11]], on = F + 0.38, shoe = (x: number, z: number, yaw: number, o: Partial<At> = {}) => { put('sneaker', x, on, z, yaw, o); taken.push([x, z, 6]); };
    if (bunk) { shoe(40, 80, 236); shoe(50, 74, 196, { scale: [-1, 1, 1] }); put('spare', 4, on, 78, 70, { roll: 4 }); taken.push([4, 78, 12]); } else shoe(36, 46, 204);
    put('openbook', 6, on, 50, -28); taken.push([6, 50, 11]); for (const [x, y, z, n, a] of [[22, 0, 58, 0, 12], [25.9, 0, 57, 1, -20], [23.8, 3.4, 57.6, 2, 30]] as const) put(`cube${n}`, x, on + y, z, a); taken.push([24, 58, 5]);
    // Somebody was building here: a low wall of bricks, and heaps of them around it.
    for (const [x, y, z, a, m, c] of [[40, 0, -14, 0, 24, 0], [44.3, 0, -14, 0, 24, 1], [42, 1.3, -14, 0, 24, 2], [46.4, 1.3, -13.4, 90, 22, 3], [40.2, 2.6, -14, 0, 23, 1], [44, 2.6, -14, 0, 24, 0], [41.6, 3.9, -14, 0, 24, 3]] as const) put(`brick${m}`, x - 10, F + y, z, a, { tint: BRICKS[c] }); taken.push([33, -14, 7]);
    const B = ['brick24', 'brick24', 'brick23', 'brick22'], heap = (x: number, z: number, n: number, r = 7) => strew(b, { n, x: [x - r, x + r], z: [z - r, z + r], models: B, r: 2.3, tints: BRICKS }, taken);
    heap(30, -4, 7); heap(14, -16, 5); heap(72, -8, 6); heap(84, 10, 4); heap(45, 60, 6); heap(-4, 62, 4); heap(-20, -22, 5); heap(-34, 46, 4, 6); heap(-78, 62, 5); heap(-134, 92, 4); heap(86, 72, 5); heap(-128, -6, 4); heap(148, -40, 5); heap(150, 110, 4); heap(-30, -62, 4); heap(60, -50, 4); heap(-90, 2, 4);
    strew(b, { n: 9, x: [-30, 95], z: [-34, 76], models: ['crayon', 'crayon2', 'crayon3', 'pencil'], r: 3, y: F + 0.42, flat: 90 }, taken); strew(b, { n: 3, x: [-100, 95], z: [-60, 14], models: ['cube0', 'cube1', 'cube2'], r: 2.6 }, taken);
    b.beam({ x: -15, y: 65, z: -129, w: 66, h: 56, yaw: 0, dir: [0.42, -0.72, 0.62], len: 150, color: '#ffe6b8', power: 0.5 });
  },
};
