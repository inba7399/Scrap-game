/** How long the picture of an event takes at normal speed, in ms. The table keeps to it, and the server waits that long before a bot moves or the clock runs. */
import type { GameEvent } from './types.ts';
export function lasts(e: GameEvent): number {
  switch (e.k) {
    case 'dice': return e.why === 'order' ? 1300 : 1600;
    case 'move': return e.straight ? 1000 : 250 + Math.min(12, Math.abs(e.steps)) * 190;
    case 'card': return 3200; case 'pay': return 800; case 'deed': return 800; case 'turn': return 500; case 'jail': return 1100; case 'free': return 600;
    case 'build': case 'unbuild': return 650; case 'auction': return 900; case 'bid': case 'fold': return 250; case 'bankrupt': return 2200; case 'over': return 1500; case 'first': return 1200; case 'unsold': return 700;
    default: return 350;
  }
}
