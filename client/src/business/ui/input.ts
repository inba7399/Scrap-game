/** Keys, controllers, fingers: which one is in use, and moving through the screens with any of them.
 *  A controller is only read while one is connected, so a still board costs nothing. */
import { act, device, game, panel, room } from '../store.ts';
import { closePanel, openPanel } from './bits.tsx';

const coarse = matchMedia('(pointer: coarse)').matches;
const shown = (e: HTMLElement) => e.offsetParent !== null && !(e as HTMLButtonElement).disabled;
/** The newest [data-scope] on the page keeps keys and focus to itself. */
const scope = () => { const s = document.querySelectorAll<HTMLElement>('#ui [data-scope]'); return s[s.length - 1] ?? document.getElementById('ui')!; };
const find = (sel: string) => [...scope().querySelectorAll<HTMLElement>(sel)].filter(shown).pop();
const focused = () => { const e = document.activeElement as HTMLElement | null; return e && scope().contains(e) && e.matches('[data-nav]') && shown(e) ? e : null; };

/** The focus, unless the screen has only proposed it (bits.tsx, useFocus). */ const chosen = () => { const e = focused(); return e && e.dataset.auto === undefined ? e : null; };

export function move(dx: number, dy: number) {
  const all = [...scope().querySelectorAll<HTMLElement>('[data-nav]')].filter(shown), at = focused();
  if (at?.dataset.auto !== undefined) { delete at.dataset.auto; if (!at.hasAttribute('data-lr')) return; }
  if (!at) { (all.find((e) => e.matches('[data-first]')) ?? all.find((e) => e.matches('.main')) ?? all.find((e) => !e.matches('.bare')) ?? all[0])?.focus(); return; }
  if (dx && at.hasAttribute('data-lr')) { at.dispatchEvent(new CustomEvent('lr', { detail: dx })); return; }
  const a = at.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2; let best: HTMLElement | null = null, score = Infinity;
  for (const e of all) {
    if (e === at) continue; const b = e.getBoundingClientRect(), x = b.left + b.width / 2 - ax, y = b.top + b.height / 2 - ay;
    // From edge to edge: something that begins beside us is not "to the right" of us only because its middle is.
    const along = dx ? (dx > 0 ? b.left - a.right : a.left - b.right) : dy > 0 ? b.top - a.bottom : a.top - b.bottom; if (along < -12) continue;
    const off = dx ? Math.abs(y) - (a.height + b.height) / 2 : Math.abs(x) - (a.width + b.width) / 2, v = along + Math.max(0, off + 4) * 3 + (dx ? Math.abs(y) : Math.abs(x) * 0.6) * (off < -4 ? 0.12 : 1);
    if (v < score) { score = v; best = e; }
  }
  if (best) { best.focus({ preventScroll: true }); best.scrollIntoView({ block: 'nearest', inline: 'nearest' }); act.sound?.('tick'); }
}
function back() { const b = find('[data-back]'); if (b) b.click(); else if (room.value) { act.sound?.('click'); openPanel('menu'); } }
const main = () => { const b = find('[data-main]') ?? chosen() ?? find('[data-first]'); b?.click(); };
/** The letter of a button; the same letter again closes what it opened. */
function letter(k: string) { const b = find(`[data-hot="${k}"]`); if (b) b.click(); else if (scope().dataset.shut === k) closePanel(true); /* wide screens show the log all the time, the letter opens the long one */ else if (k === 'l' && game.value && panel.value === 'none') openPanel('log'); }

const use = (d: typeof device.value) => { if (device.value !== d) device.value = d; };
const WAY: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
function keys(e: KeyboardEvent) {
  const t = e.target as HTMLElement, typing = t.tagName === 'INPUT'; use('keys'); document.getElementById('ui')?.removeAttribute('data-mouse');
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Escape') { if (typing) t.blur(); else back(); return; }
  const d = WAY[e.key]; if (d) { if (typing && d[0]) return; e.preventDefault(); if (typing) t.blur(); move(...d); return; }
  if (typing) return;
  if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) main(); return; }
  if (e.key === 'Enter') { e.preventDefault(); if (!e.repeat) (chosen() ?? find('[data-main]'))?.click(); return; }
  if (!e.repeat && /^[a-z]$/i.test(e.key)) letter(e.key.toLowerCase());
}
const pads = () => [...(navigator.getGamepads?.() ?? [])].filter((p): p is Gamepad => !!p && p.connected);
// A button still held from another page must not press anything here.
let raf = 0, was = -1, next = 0;
function loop(t: number) {
  raf = 0; const list = pads(); if (!list.length) return; raf = requestAnimationFrame(loop); let bits = 0;
  for (const p of list) { const b = (i: number) => !!p.buttons[i]?.pressed, x = p.axes[0] ?? 0, y = p.axes[1] ?? 0; if (b(14) || x < -0.55) bits |= 1; if (b(15) || x > 0.55) bits |= 2; if (b(12) || y < -0.55) bits |= 4; if (b(13) || y > 0.55) bits |= 8; [0, 1, 2, 3, 9].forEach((n, i) => { if (b(n)) bits |= 16 << i; }); }
  const fresh = bits & ~was, dir = bits & 15; if (fresh & 15) next = t + 300; const go = fresh & 15 ? fresh & 15 : dir && t > next ? ((next = t + 110), dir) : 0; was = bits;
  if (bits) { use('pad'); document.getElementById('ui')?.removeAttribute('data-mouse'); }
  if (go) move(go & 1 ? -1 : go & 2 ? 1 : 0, go & 1 || go & 2 ? 0 : go & 4 ? -1 : 1);
  if (fresh & 16) { const e = chosen() ?? find('[data-main]'); if (e) e.click(); else move(0, 0); } // bottom button: yes
  if (fresh & 32) back(); if (fresh & 64) letter('t'); if (fresh & 128) letter('b'); if (fresh & 256) { if (['menu', 'settings'].includes(panel.value)) closePanel(true); else openPanel(game.value ? 'menu' : 'settings'); }
}
const wake = () => { if (!raf) raf = requestAnimationFrame(loop); };

export function startInput(root: HTMLElement) {
  device.value = coarse ? 'touch' : 'keys'; root.setAttribute('data-mouse', ''); wake(); // no ring before the first key
  addEventListener('gamepadconnected', wake); addEventListener('gamepaddisconnected', () => { if (!pads().length && device.value === 'pad') use(coarse ? 'touch' : 'keys'); }); addEventListener('keydown', keys);
  // The browser would press a focused button a second time when the space bar goes up.
  addEventListener('keyup', (e) => { if (e.code === 'Space' && (e.target as HTMLElement)?.tagName === 'BUTTON') e.preventDefault(); }, true);
  addEventListener('pointerdown', (e) => { use(e.pointerType === 'mouse' ? 'keys' : 'touch'); root.toggleAttribute('data-mouse', true); }, true);
  // Phones: no zoom by double tap or pinch, no menu after a long press.
  addEventListener('gesturestart', (e) => e.preventDefault()); addEventListener('dblclick', (e) => e.preventDefault()); root.addEventListener('contextmenu', (e) => e.preventDefault());
}
