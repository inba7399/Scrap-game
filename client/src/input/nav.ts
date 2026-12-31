/** Moves the focus between buttons with a stick, the cross or the arrow keys. */
import { sfx } from '../audio.ts';
import { lastUsed, type Taps } from './input.ts';

const shown = (e: HTMLElement) => e.offsetParent !== null && !(e as HTMLButtonElement).disabled;
/** Buttons take part when they have data-nav. The newest [data-scope] on the page keeps the focus inside. */
export function navigate(k: Taps) {
  if (!(k.up || k.down || k.left || k.right || k.ok || k.back)) return;
  const scopes = document.querySelectorAll<HTMLElement>('[data-scope]'), scope = scopes[scopes.length - 1] ?? document.body;
  if (k.back) { const b = scope.querySelector<HTMLElement>('[data-back]'); if (b) { b.click(); return; } }
  const all = [...scope.querySelectorAll<HTMLElement>('[data-nav]')].filter(shown), at = document.activeElement as HTMLElement | null;
  if (!all.length || (at?.tagName === 'INPUT' && lastUsed === 'keys')) return;
  if (!at || !all.includes(at)) { (all.find((e) => e.hasAttribute('data-first')) ?? all[0]!).focus(); return; }
  if (k.ok) { at.click(); return; }
  // Sliders and choices use left and right themselves.
  if ((k.left || k.right) && at.hasAttribute('data-lr')) { at.dispatchEvent(new CustomEvent('lr', { detail: k.right ? 1 : -1 })); return; }
  const a = at.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2, dx = (k.right ? 1 : 0) - (k.left ? 1 : 0), dy = (k.down ? 1 : 0) - (k.up ? 1 : 0);
  let best: HTMLElement | null = null, score = Infinity;
  for (const e of all) {
    if (e === at) continue;
    const b = e.getBoundingClientRect(), x = b.left + b.width / 2 - ax, y = b.top + b.height / 2 - ay, along = x * dx + y * dy, side = Math.abs(x * dy) + Math.abs(y * dx);
    if (along < 6) continue;
    const v = along + side * 2.2; if (v < score) { score = v; best = e; }
  }
  if (best) { best.focus(); best.scrollIntoView({ block: 'nearest' }); sfx('tick'); }
}
