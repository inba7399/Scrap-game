/** Where everything is on the board, in CSS pixels from the upper left corner of the board, for a given size. Nothing is drawn here. */
import { SIZE, SQUARES } from '../../../../shared/business/board.ts';

export interface Box { x: number; y: number; w: number; h: number }
export interface Spot { x: number; y: number }
/** Which edge a space belongs to; a corner counts to the edge that begins there. */
export type Side = 'bottom' | 'left' | 'top' | 'right';
export const sideOf = (i: number): Side => (i < 9 ? 'bottom' : i < 18 ? 'left' : i < 27 ? 'top' : 'right');
export const isCorner = (i: number) => i % 9 === 0;
/** The camera looks down from this many degrees above the ground: so much is left of depths (SIN) and of heights (COS) on the screen. */
const ANGLE = (40 * Math.PI) / 180; export const SIN = Math.sin(ANGLE), COS = Math.cos(ANGLE);

export class Layout {
  /** The whole board with its frame, inside the place it was given. */ readonly x: number; readonly y: number; readonly w: number; readonly h: number;
  /** Width of a space of the lower row = one unit of the 3D world. */ readonly c: number;
  readonly frame: number; readonly strip: number; readonly boxes: Box[]; /** The free middle. */ readonly inner: Box;
  /** Middle of the roof of the jail, for the faces of those who sit inside. */ readonly roof: Spot;
  /** The way of the figures: one stop for every space. */ private readonly stops: Spot[];
  constructor(readonly width: number, readonly height: number, readonly dpr: number) {
    const even = (v: number) => Math.round(v * dpr) / dpr, free = Math.max(60, height - 2);
    let w = Math.max(60, width); const h = Math.min(free, w * 1.32); if (h < w) w = h;
    this.w = even(w); this.h = even(h); this.x = even((width - w) / 2); this.y = even(Math.max(0, (free - h) / 2)); this.frame = even(Math.max(3, w * 0.0115));
    // Deep spaces: a strip in the colour of the city at the inner edge, on which the houses stand, then price and name, and room for small figures.
    const f = this.frame, iw = this.w - 2 * f, ih = this.h - 2 * f, c = (this.c = iw / 11.5), cw = c * 1.75, ch = Math.max(c * 1.8, Math.min(c * 2.35, ih * 0.18)), sh = (ih - 2 * ch) / 8; this.strip = even(Math.max(5, c * 0.44));
    const xs = [f, ...Array.from({ length: 9 }, (_, k) => f + cw + k * c), this.w - f].map(even), ys = [f, ...Array.from({ length: 9 }, (_, k) => f + ch + k * sh), this.h - f].map(even);
    this.boxes = SQUARES.map((_, i) => { const [a, b] = i < 9 ? [9 - i, 9] : i < 18 ? [0, 18 - i] : i < 27 ? [i - 18, 0] : [9, i - 27]; return { x: xs[a!]!, y: ys[b!]!, w: xs[a! + 1]! - xs[a!]!, h: ys[b! + 1]! - ys[b!]! }; });
    this.inner = { x: xs[1]!, y: ys[1]!, w: xs[9]! - xs[1]!, h: ys[9]! - ys[1]! }; const jail = this.boxes[9]!; this.roof = { x: jail.x + jail.w / 2, y: jail.y + c * 0.3 };
    this.stops = this.boxes.map((b, i) => { const t = this.text(i), side = sideOf(i); return i === 9 ? { x: b.x + b.w + c * 0.1, y: b.y + c * 0.16 } /* round the jail, not through it */ : isCorner(i) ? { x: b.x + b.w / 2, y: b.y + b.h - c * 0.3 } : side === 'bottom' || side === 'top' ? { x: t.x + t.w / 2, y: t.y + t.h * 0.74 } : { x: t.x + t.w / 2, y: t.y + t.h * 0.84 }; });
  }
  /** The part of a space that is not the strip: price and name. */
  text(i: number): Box { const b = this.boxes[i]!, s = this.strip, side = sideOf(i); return side === 'bottom' ? { x: b.x, y: b.y + s, w: b.w, h: b.h - s } : side === 'top' ? { x: b.x, y: b.y, w: b.w, h: b.h - s } : { x: side === 'left' ? b.x : b.x + s, y: b.y, w: b.w - s, h: b.h }; }
  /** The strip at the inner edge. */
  band(i: number): Box { const b = this.boxes[i]!, s = this.strip, side = sideOf(i); return side === 'bottom' ? { x: b.x, y: b.y, w: b.w, h: s } : side === 'top' ? { x: b.x, y: b.y + b.h - s, w: b.w, h: s } : { x: side === 'left' ? b.x + b.w - s : b.x, y: b.y, w: s, h: b.h }; }
  /** A place on the way; f may lie between two spaces. Straight along the edges, in a bow round the corners. aside (0..1): past somebody who stands there, always on the side where the one who walks is seen. */
  lane(f: number, aside: number, out: Spot): Spot {
    const i = Math.floor(f), t = f - i, p = this.stops, a = p[mod(i - 1)]!, b = p[mod(i)]!, d = p[mod(i + 1)]!, e = p[mod(i + 2)]!, t2 = t * t, t3 = t2 * t;
    const curve = (a: number, b: number, d: number, e: number) => b + 0.5 * (t * (d - a) + t2 * (2 * a - 5 * b + 4 * d - e) + t3 * (3 * (b - d) + e - a));
    out.x = curve(a.x, b.x, d.x, e.x); out.y = curve(a.y, b.y, d.y, e.y);
    if (aside > 0) { const s = sideOf(mod(Math.round(f))), c = this.c * aside; if (mod(Math.round(f)) % 9 === 0) out.y += 0.2 * c; else if (s === 'left') out.x += 0.5 * c; else if (s === 'right') out.x -= 0.5 * c; else out.y += 0.45 * c; }
    return out;
  }
  /** Where figure k of n stands on a space. */
  stand(i: number, k: number, n: number, out: Spot): Spot {
    const p = this.stops[i]!, c = this.c, side = sideOf(i), low = side === 'bottom' || side === 'top'; out.x = p.x; out.y = p.y; if (n < 2) return out;
    if (isCorner(i)) out.x += (i === 9 ? k : k - (n - 1) / 2) * 0.42 * c; else { const row = k > 1 || (n === 3 && k === 2) ? 1 : 0, alone = n === 3 && row; out.x += alone ? 0 : (k % 2 ? 0.25 : -0.25) * c; out.y += (row ? (low ? -0.62 : -0.4) : low ? 0.1 : 0.06) * c; }
    return out;
  }
  /** Where the buildings of a space stand: on its strip, a little over the lawn. Middle of their front line, width and height they may take on the screen. */
  plot(i: number) {
    const b = this.band(i), c = this.c, side = sideOf(i), x = b.x + b.w / 2; if (side === 'bottom' || side === 'top') return { x, y: b.y + b.h + c * (side === 'top' ? 0.06 : 0.16), w: c * 0.88, h: c * 0.74 };
    return { x, y: b.y + b.h / 2 + c * 0.33, w: c * 0.74, h: c * 0.72 };
  }
  /** Where the sign of a space stands that is no city: the same place, but never over the lawn. */
  sign(i: number) { const b = this.band(i), c = this.c, side = sideOf(i); return { x: b.x + b.w / 2 + c * (side === 'left' ? -0.06 : side === 'right' ? 0.06 : 0), y: side === 'bottom' ? b.y + c * 0.62 : side === 'top' ? b.y + b.h - c * 0.06 : b.y + b.h / 2 + c * 0.3, w: c * (side === 'bottom' || side === 'top' ? 0.74 : 0.52), h: c * 0.56 }; }
  /** Space under a finger, -1: none. x and y from the corner of the place. */
  hit(x: number, y: number) { const p = x - this.x, q = y - this.y; return this.boxes.findIndex((b) => p >= b.x && p < b.x + b.w && q >= b.y && q < b.y + b.h); }
}
const mod = (i: number) => ((i % SIZE) + SIZE) % SIZE;
