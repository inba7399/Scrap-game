/** Without WebGL: simple flat markers instead of figures. The printed board stays as it is, and the game can be played. */
import type { GameState } from '../../../../shared/business/types.ts';
import { sized } from './flat.ts';
import type { Layout } from './layout.ts';
import type { Man } from './stage.ts';

const PIPS: [number, number][][] = [[[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, 1], [-1, 1], [1, -1]], [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]]];
const SIGNS: Record<string, string> = { boy: '👦', cap: '🧢', girl: '👧', glasses: '👓', auto: '🛺', elephant: '🐘' };
export class Plain {
  private l: Layout | null = null; private side = 0; private top = 0; private w = 0; private h = 0; private dpr = 1;
  constructor(readonly canvas: HTMLCanvasElement) { }
  size(l: Layout, side: number, top: number, bottom: number, dpr: number) { this.l = l; this.side = side; this.top = top; this.w = l.w + 2 * side; this.h = l.h + top + bottom; this.dpr = dpr; }
  /** dice: [0, 0]: none on the board. */
  draw(men: Iterable<Man>, dice: readonly [number, number], s: GameState | null, coins: Float32Array, n: number) {
    const l = this.l; if (!l) return; const g = sized(this.canvas, this.w, this.h, this.dpr), c = l.c; g.translate(this.side, this.top); g.textAlign = 'center'; g.textBaseline = 'middle';
    s?.deeds.forEach((d, i) => { if (!d || d.houses < 1) return; const p = l.plot(i), many = d.houses === 4 ? 1 : d.houses, r = d.houses === 4 ? c * 0.26 : c * 0.14; for (let k = 0; k < many; k++) { const x = p.x + (k - (many - 1) / 2) * r * 2.3, y = p.y - r; g.fillStyle = d.houses === 4 ? '#c23b34' : '#2f9a4b'; g.beginPath(); g.moveTo(x - r, y - r * 0.5); g.lineTo(x, y - r * 1.5); g.lineTo(x + r, y - r * 0.5); g.lineTo(x + r, y + r * 0.8); g.lineTo(x - r, y + r * 0.8); g.fill(); } });
    if (dice[0]) dice.forEach((v, k) => { const r = c * 0.42, x = l.inner.x + l.inner.w / 2 + (k ? 0.6 : -0.6) * c, y = l.inner.y + l.inner.h * 0.27; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x - r, y - r, 2 * r, 2 * r, r * 0.35); g.fill(); g.fillStyle = '#d4182a'; for (const [a, b] of PIPS[v - 1] ?? []) { g.beginPath(); g.arc(x + a * r * 0.55, y + b * r * 0.55, r * 0.17, 0, 7); g.fill(); } });
    for (const m of men) { const r = c * 0.34, y = m.y - r - m.up * c * 0.6; g.globalAlpha = m.alpha; g.fillStyle = '#12355f40'; g.beginPath(); g.ellipse(m.x, m.y, r, r * 0.4, 0, 0, 7); g.fill(); g.fillStyle = m.color; g.strokeStyle = s?.turn === m.id ? '#ffd84a' : '#fff'; g.lineWidth = c * 0.08; g.beginPath(); g.arc(m.x, y, r, 0, 7); g.fill(); g.stroke(); g.font = `${r * 1.15}px sans-serif`; g.fillStyle = '#fff'; g.fillText(SIGNS[m.kind] ?? '', m.x, y + r * 0.08); g.globalAlpha = 1; }
    for (let i = 0; i < n; i++) { g.fillStyle = '#ffc83d'; g.strokeStyle = '#b97a10'; g.lineWidth = c * 0.05; g.beginPath(); g.arc(coins[i * 3]!, coins[i * 3 + 1]!, c * 0.2, 0, 7); g.fill(); g.stroke(); }
  }
}
