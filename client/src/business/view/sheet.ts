/** Everything drawn flat, as pictures for the graphics card: the board, the table, one sheet with all deeds, card backs and notes, one with the mats.
 *  The big canvases are thrown away once the graphics card has them, or a phone would keep every picture twice; after a lost context they are painted again. */
import * as THREE from 'three';
import { DEEDS } from '../../../../shared/business/board.ts';
import type { Painter } from './api.ts';

export const NOTES = [2000, 500, 200, 100, 50] as const;
export type Cell = readonly [number, number, number, number];
const CW = 256, CH = 358, S = 2048, NW = 660, NH = 300, order = DEEDS.filter((d) => d).map((d) => d!.i);
const uv = (x: number, y: number, w: number, h: number, W: number, H: number, pad = 2): Cell => [(x + pad) / W, 1 - (y + h - pad) / H, (x + w - pad) / W, 1 - (y + pad) / H];
// 8 x 4 cells for the 30 deeds and their back; below them the notes in 3 x 2, and in the sixth place of those the backs of the three card decks.
const deck = (n: number): Cell => uv((n % 8) * CW, Math.floor(n / 8) * CH, CW, CH, S, S), PX = 2 * NW + 20, PY = 1438 + NH, PW = 214, pack = (k: number): Cell => uv(PX + k * (PW + 4), PY, PW, NH, S, S);
export const CELL = { deed: (square: number) => deck(order.indexOf(square)), back: deck(order.length), chance: pack(0), community: pack(1), deeds: pack(2), note: (k: number) => uv((k % 3) * NW + 20, 1438 + Math.floor(k / 3) * NH, NW, NH, S, S), mat: (k: number) => uv((k % 2) * 1024, (k >> 1) * 512, 1024, 512, 2048, 1536, 1), face: uv(0, 0, 7, 5, 7, 10, 0.02), under: uv(0, 5, 7, 5, 7, 10, 0.02) };

const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; };
export interface Sizes { board: number; sheet: number; mats: number; wood: number; soft: number }
const pause = () => new Promise<void>((r) => setTimeout(r));
export class Sheets {
  readonly board = { value: null as THREE.Texture | null }; readonly wood = { value: null as THREE.Texture | null }; readonly sheet = { value: null as THREE.Texture | null }; readonly mats = { value: null as THREE.Texture | null }; readonly card = { value: null as THREE.Texture | null };
  private names: string[] = ['', '', '', '', '']; private matc: HTMLCanvasElement | null = null;
  constructor(private p: Painter, private size: Sizes, private wake: () => void) {}
  private give(to: { value: THREE.Texture | null }, c: HTMLCanvasElement, wrap = false, keep = false) {
    to.value?.dispose(); const t = new THREE.CanvasTexture(c); t.anisotropy = this.size.soft; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    // Safari only gives the memory back when the canvas has no size any more.
    if (!keep) t.onUpdate = () => { t.onUpdate = null; setTimeout(() => { c.width = c.height = 0; }); }; to.value = t; this.wake();
  }
  /** Paints everything, in pieces so that the page stays alive. */
  async paint(progress: (f: number) => void = () => {}) {
    const p = this.p, z = this.size; this.give(this.wood, p.wood(z.wood), true); await pause(); progress(0.1);
    // The board is the longest piece of work, painted in slices: the bar creeps on meanwhile.
    let f = 0.1; const creep = setInterval(() => progress((f += (0.58 - f) * 0.08)), 80); try { this.give(this.board, await p.board(z.board)); } finally { clearInterval(creep); } progress(0.6); await pause();
    const k = z.sheet / S, c = canvas(z.sheet, z.sheet), g = c.getContext('2d')!; g.scale(k, k); g.fillStyle = '#f6f1e4'; g.fillRect(0, 0, S, S); g.imageSmoothingQuality = 'high';
    const cell = (n: number, pic: HTMLCanvasElement) => g.drawImage(pic, (n % 8) * CW, Math.floor(n / 8) * CH, CW, CH);
    for (const [n, i] of order.entries()) { cell(n, p.deed(i, Math.round(CH * k))); if (n % 5 === 4) { progress(0.6 + n * 0.01); await pause(); } }
    cell(order.length, p.deed(order[0]!, Math.round(CH * k), true));
    (['chance', 'community', 'deeds'] as const).forEach((d, i) => { g.save(); g.translate(PX + i * (PW + 4) + PW, PY); g.rotate(Math.PI / 2); g.drawImage(p.card(d, -1, Math.round(NH * k)), 0, 0, NH, PW); g.restore(); }); NOTES.forEach((v, n) => g.drawImage(p.note(v, Math.round(NW * k)), (n % 3) * NW + 20, 1438 + Math.floor(n / 3) * NH, NW, NH));
    this.give(this.sheet, c); await pause(); this.matc = canvas(z.mats, z.mats * 0.75); for (let i = 0; i < 5; i++) this.mat(i); this.give(this.mats, this.matc, false, true); this.show('chance', 0); progress(1);
  }
  private mat(i: number) { const c = this.matc!, w = c.width / 2, h = c.height / 3, g = c.getContext('2d')!, x = (i % 2) * w, y = (i >> 1) * h; g.clearRect(x, y, w, h); g.drawImage(this.p.mat(i, this.names[i]!, Math.round(w)), x, y, w, h); }
  /** Names on the mats; only what is new is painted. */
  name(list: string[]) { let any = false; for (let i = 1; i <= 4; i++) { const n = list[i] ?? ''; if (n !== this.names[i]) { this.names[i] = n; if (this.matc) { this.mat(i); any = true; } } } if (any && this.mats.value) { this.mats.value.needsUpdate = true; this.wake(); } }
  private shown = '';
  /** The one card that is held up: its text above, its back below. */
  show(deck: 'chance' | 'community', n: number) { const key = deck + n; if (key === this.shown && this.card.value) return; this.shown = key; const w = this.size.sheet >= 2048 ? 896 : 640, h = Math.round((w * 5) / 7), c = canvas(w, h * 2), g = c.getContext('2d')!; g.drawImage(this.p.card(deck, n, w), 0, 0, w, h); g.drawImage(this.p.card(deck, -1, w), 0, h, w, h); this.give(this.card, c); }
  forget() { this.shown = ''; }
}
