/** The three rooms as boxes: where the furniture stands that the tracks run over, under and around. The scenery is built to these numbers and the tests
 *  keep the tracks out of them. Units: 40 = 1 m. x to the right on the plan, z down on it, y up; the floor lies at -3.
 *  docs/kart-tracks.md says the same in words; tools/kart-plan.ts draws it. */
export const FLOOR = -3;
/** A box: middle and size level, bottom and top. Inside a `Thing` the middle is counted from the middle of the thing, before it is turned. */
export type Box = [x: number, z: number, w: number, d: number, y0: number, y1: number];
export interface Thing {
  id: string; name: string; x: number; z: number; /** Size along x and along z, before turning. */ w: number; d: number; /** Height of the top. */ top: number; /** Height of the bottom, when it does not stand on the floor. */ base?: number;
  /** Degrees, like yaw: growing turns left, 90 brings its front (+z) to +x. */ turn?: number; /** The solid parts, where it is not one full box (legs, boards, an opening). */ parts?: Box[]; /** A round thing: w is the diameter. */ round?: boolean; /** Number of equal ones on top of each other. */ stack?: number;
  /** It shines in this colour: the small light that gives a hidden way away to whoever looks around. */ glow?: string;
  /** What the tracks do with it. */ use: string;
}
export interface Room { id: 'bedroom' | 'garage' | 'arcade'; /** Size along x and z, the middle lies at 0, 0. */ w: number; d: number; ceiling: number; /** Places outside the four walls that are free too: a gate, the garden. */ open?: Box[]; things: Thing[] }

const legs = (w: number, d: number, t: number, y1: number): Box[] => [-1, 1].flatMap((a) => [-1, 1].map((b): Box => [a * (w - t) / 2, b * (d - t) / 2, t, t, FLOOR, y1]));
/** Upright and level boards of an open shelf that stands across: cols openings of width c, rows of height r, boards 1.5 thick. gone: openings without a board below them (one drives on the floor). */
const shelf = (cols: number, rows: number, c: number, r: number, d: number): Box[] => {
  const t = 1.5, w = cols * (c + t) + t, top = FLOOR + rows * (r + t), out: Box[] = []; for (let i = 0; i <= cols; i++) out.push([-w / 2 + t / 2 + i * (c + t), 0, t, d, FLOOR, top]); for (let k = 1; k <= rows; k++) out.push([0, 0, w, d, FLOOR + k * (r + t) - t, FLOOR + k * (r + t)]); return out;
};

export const ROOMS: Record<Room['id'], Room> = {
  bedroom: { id: 'bedroom', w: 320, d: 260, ceiling: 105, things: [
    { id: 'bed', name: 'Bunk bed, head at the back wall', x: -85, z: -78.5, w: 54, d: 97, top: 66, use: 'bunk: over the lower mattress at z -86 and under the bed at z -41',
      parts: [...legs(54, 97, 4, 66), [0, 0, 54, 97, 7.5, 17], [0, 0, 54, 97, 47, 56], [0, -47, 54, 3, 7.5, 66], [0, 47, 54, 3, 7.5, 25], [0, 47, 54, 2, 56, 62]] },
    { id: 'desk', name: 'Desk, drawers on its left', x: 104, z: -113, w: 76, d: 30, top: 27, use: 'books: over the top. bunk: a way under it', parts: [[0, 0, 76, 30, 24, 27], [-29, 0, 18, 29, FLOOR, 24], [37, 0, 2, 29, FLOOR, 24]] },
    { id: 'bookcase', name: 'Open bookcase as room divider, side at the right wall', x: 125.75, z: 10, w: 66, d: 14, top: 75, use: 'through its openings: 3 columns (middle x 104.25, 125.75, 147.25; 20 wide) and 4 rows (floors at y -3, 16.5, 36, 55.5; 18 high)', parts: shelf(3, 4, 20, 18, 14) },
    { id: 'lowshelf', name: 'Low white shelf', x: 26, z: -119, w: 60, d: 18, top: 22, use: 'books: over it' },
    { id: 'wardrobe', name: 'Wardrobe', x: -145, z: 40, w: 28, d: 60, top: 82, use: 'past it' },
    { id: 'night', name: 'Bedside table', x: -48, z: -119, w: 16, d: 16, top: 13, use: 'past it' },
    { id: 'chest', name: 'Toy chest', x: 40, z: 122, w: 44, d: 13, top: 15, use: 'past it' },
  ] },
  garage: { id: 'garage', w: 360, d: 320, ceiling: 117, open: [[185, -35, 30, 166, FLOOR, 88], [265, -35, 150, 250, FLOOR, 200]], things: [
    { id: 'bench', name: 'Workbench at the back wall', x: -85, z: -140, w: 130, d: 36, top: 34, use: 'both: along the top at z -138; its back (z under -146) is free for tools', parts: [...legs(130, 36, 5, 30), [0, 0, 130, 36, 30, 34], [0, 0, 124, 30, 8, 10]] },
    { id: 'chest', name: 'Red tool chest at the left wall, front to +x', x: -164, z: 37, w: 26, d: 54, top: 46, use: 'past it' },
    { id: 'drawer', name: 'Its biggest drawer, pulled out, both ends open', x: -138, z: 37, w: 26, d: 54, base: 2.5, top: 12, use: 'shark: lengthwise through it', parts: [[0, 0, 26, 54, 2.5, 4], [12.25, 0, 1.5, 54, 2.5, 12]] },
    { id: 'tyres', name: 'Stack of five tyres', x: 48, z: -62, w: 28, d: 28, top: 47, round: true, stack: 5, use: 'both: around it with radius 30' },
    { id: 'drill', name: 'Drill press', x: -165, z: -140, w: 20, d: 28, top: 70, use: 'past it' },
    { id: 'boxes', name: 'Cardboard boxes, three on top of each other', x: 155, z: -139, w: 40, d: 34, top: 50, use: 'past it' },
    { id: 'paints', name: 'Shelf with paint tins', x: -168, z: 118, w: 20, d: 60, top: 64, use: 'past it' },
  ] },
  arcade: { id: 'arcade', w: 560, d: 440, ceiling: 125, things: [
    { id: 'hockey', name: 'Air hockey table', x: -145, z: 80, w: 110, d: 56, top: 31, use: 'dino: over it lengthwise at z 80. neon: across under it at x -118', parts: [[0, 0, 110, 56, 20, 29], [0, -27, 110, 2, 29, 31], [0, 27, 110, 2, 29, 31], [-46, 0, 12, 36, FLOOR, 20], [46, 0, 12, 36, FLOOR, 20]] },
    { id: 'claw', name: 'Big claw machine', x: -66, z: 80, w: 40, d: 40, top: 80, use: 'dino: through the glass cabin from left to right (floor at y 31). neon: a tunnel through the base from back to front',
      parts: [[-14, 0, 12, 40, FLOOR, 31], [14, 0, 12, 40, FLOOR, 31], [0, 0, 40, 40, 13, 31], [-19, -14, 2, 12, 31, 66], [-19, 14, 2, 12, 31, 66], [19, -14, 2, 12, 31, 66], [19, 14, 2, 12, 31, 66], [0, -19.5, 40, 1, 31, 66], [0, 19.5, 40, 1, 31, 66], [0, 0, 40, 40, 66, 80]] },
    { id: 'lanes', name: 'Three bowling lanes, pins at the far end', x: 170, z: -35, w: 102, d: 330, top: -2, use: 'both: along them; middles at x 136, 170, 204, pins at z -170' },
    { id: 'island', name: 'Two rows of three machines, back to back', x: 62, z: 95, w: 90, d: 60, top: 72, use: 'past it on all sides' },
    { id: 'row', name: 'Six machines at the back wall', x: -15, z: -201, w: 190, d: 34, top: 72, use: 'dino: past it' },
    { id: 'left', name: 'Five machines at the left wall', x: -261, z: -80, w: 34, d: 156, top: 72, use: 'past it' },
    { id: 'rex', name: 'T-rex on its pedestal', x: -45, z: -90, w: 46, d: 40, top: 48, use: 'dino: around it, and between its legs', parts: [[-14, 0, 14, 30, FLOOR, 14], [14, 0, 14, 30, FLOOR, 14], [0, 0, 40, 34, 14, 48]] },
    { id: 'bar', name: 'Bar with stools', x: 256, z: 110, w: 36, d: 130, top: 42, use: 'past it' },
    { id: 'booth', name: 'Machines and a photo booth at the front wall', x: 0, z: 202, w: 260, d: 32, top: 72, use: 'past it' },
  ] },
};
/** Things that belong to one track only: what carries it, what it drives through, what hides a way. Each track file puts its own list here. `parts: []`: nothing solid, one drives through it (a curtain, a flap). */
export const PROPS: Record<string, Thing[]> = {};
/** Something that stands below a road and carries it: up to just under its surface. p: a place on the road, from `Lap.place`. sag: how much lower the inner edge of a banked bend lies. */
export const pile = (id: string, name: string, p: [number, number, number], w: number, d: number, turn = 0, sag = 0): Thing => ({ id, name, x: p[0], z: p[2], w, d, turn: Math.round(turn), top: Math.round((p[1] - 1.1 - sag) * 10) / 10, use: 'carries the road' });
/** A long box without ends, its length along `turn`: inner width, inner height above the road's floor at y. */
export const tunnel = (id: string, name: string, x: number, z: number, len: number, wide: number, y: number, high: number, turn: number, use: string): Thing => ({ id, name, x, z, w: wide + 2, d: len, turn, base: y - 1.1, top: y + high + 1, use, parts: [[-(wide + 1) / 2, 0, 1, len, y - 1.1, y + high + 1], [(wide + 1) / 2, 0, 1, len, y - 1.1, y + high + 1], [0, 0, wide + 2, len, y + high, y + high + 1]] });

/** The small light in the mouth of a hidden way, 5 above its road. p: a place beside the way, from `Way.spot`. base: where its foot stands, the floor if left out. */
export const light = (name: string, p: [number, number, number], way: string, base = FLOOR): Thing => ({ id: 'light', name, x: p[0], z: p[2], w: 1.4, d: 1.4, base, top: Math.round((p[1] + 5) * 10) / 10, glow: '#ffd84a', use: `shines in the mouth of the ${way} way, so that one can find it by eye` });

/** All solid boxes of a track's room in the plan's axes, each with its turn. */
export interface Solid { thing: Thing; x: number; z: number; w: number; d: number; y0: number; y1: number; turn: number; round: boolean }
export function solids(world: Room['id'], track?: string): Solid[] {
  return [...ROOMS[world].things, ...(track ? PROPS[track] ?? [] : [])].flatMap((t) => {
    const a = ((t.turn ?? 0) * Math.PI) / 180, s = Math.sin(a), c = Math.cos(a);
    return (t.parts ?? [[0, 0, t.w, t.d, t.base ?? FLOOR, t.top] as Box]).map(([x, z, w, d, y0, y1]) => ({ thing: t, x: t.x + x * c + z * s, z: t.z - x * s + z * c, w, d, y0, y1, turn: t.turn ?? 0, round: !!t.round }));
  });
}
/** Does a point lie in a box that is made `room` bigger on all sides? */
export function inside(q: Solid, x: number, y: number, z: number, room = 0): boolean {
  if (y < q.y0 - room || y > q.y1 + room) return false; const dx = x - q.x, dz = z - q.z; if (q.round) return Math.hypot(dx, dz) < q.w / 2 + room;
  const a = (q.turn * Math.PI) / 180, s = Math.sin(a), c = Math.cos(a), u = dx * c - dz * s, v = dx * s + dz * c; return Math.abs(u) < q.w / 2 + room && Math.abs(v) < q.d / 2 + room;
}
