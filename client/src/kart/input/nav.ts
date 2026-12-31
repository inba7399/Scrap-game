/** Menus without a mouse: moves the focus between buttons with a stick, the cross or the arrow keys. */
import { act, hud, panel, room } from '../store.ts';
import { lastUsed, taps, type Taps } from './input.ts';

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
    // From edge to edge: something that begins beside us is not "to the right" of us only because its middle is.
    const b = e.getBoundingClientRect(), x = b.left + b.width / 2 - ax, y = b.top + b.height / 2 - ay, along = dx ? (dx > 0 ? b.left - a.right : a.left - b.right) : dy > 0 ? b.top - a.bottom : a.top - b.bottom; if (along < -12) continue;
    // What stands level with us comes first, so that wide rows and small buttons side by side both work.
    const off = dx ? Math.abs(y) - (a.height + b.height) / 2 : Math.abs(x) - (a.width + b.width) / 2, side = Math.max(0, off + 4) * 3 + (dx ? Math.abs(y) : Math.abs(x) * 0.6) * (off < -4 ? 0.12 : 1);
    const v = along + side; if (v < score) { score = v; best = e; }
  }
  if (best) { best.focus(); best.scrollIntoView({ block: 'nearest', inline: 'nearest' }); act.sound?.('tick'); }
}
/** Once per frame, after poll(): keys and controllers in the menus, the pause menu and emotes in the race. */
export function menuFrame() {
  const k = taps(), r = room.value;
  if (panel.value === 'none' && r && k.menu && (r.phase === 'race' || r.phase === 'load' || !document.querySelector('[data-back]'))) { act.sound?.('click'); panel.value = 'pause'; act.pause?.(true); return; }
  if (r?.phase === 'race' && panel.value === 'none' && !hud.done.value) { if (k.emote) act.emote?.(k.emote); return; }
  navigate(k);
}
