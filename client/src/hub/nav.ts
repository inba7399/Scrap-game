/** Arrow keys, sticks and the cross in the window with the games. Reads controllers only while one is connected. */
const shown = (e: HTMLElement) => e.offsetParent !== null && !(e as HTMLButtonElement).disabled;
export function startNav(root: HTMLElement): () => void {
  const scope = () => { const s = root.querySelectorAll<HTMLElement>('[data-scope]'); return s[s.length - 1] ?? root; };
  function move(dx: number, dy: number) {
    const all = [...scope().querySelectorAll<HTMLElement>('[data-nav]')].filter(shown), at = document.activeElement as HTMLElement;
    if (!all.includes(at)) { (all.find((e) => e.hasAttribute('data-first')) ?? all[0])?.focus(); return; }
    const a = at.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2; let best: HTMLElement | null = null, score = Infinity;
    for (const e of all) {
      if (e === at) continue; const b = e.getBoundingClientRect(), x = b.left + b.width / 2 - ax, y = b.top + b.height / 2 - ay, along = dx ? (dx > 0 ? b.left - a.right : a.left - b.right) : dy > 0 ? b.top - a.bottom : a.top - b.bottom; if (along < -12) continue;
      const v = along + (dx ? Math.abs(y) * 2 : Math.abs(x) * 0.7); if (v < score) { score = v; best = e; }
    }
    best?.focus(); best?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  const back = () => scope().querySelector<HTMLElement>('[data-back]')?.click();
  const keys = (e: KeyboardEvent) => {
    root.removeAttribute('data-mouse'); const typing = (e.target as HTMLElement).tagName === 'INPUT';
    if (e.key === 'Escape') { back(); return; } const d = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.key];
    if (d && !(typing && d[0])) { e.preventDefault(); move(...d); }
  };
  const mouse = () => root.setAttribute('data-mouse', '');
  let raf = 0, was = 0, next = 0; const pads = () => [...(navigator.getGamepads?.() ?? [])].filter((p): p is Gamepad => !!p);
  const loop = (t: number) => {
    raf = 0; const list = pads(); if (!list.length) return; raf = requestAnimationFrame(loop); let bits = 0;
    for (const p of list) { const b = (i: number) => !!p.buttons[i]?.pressed, x = p.axes[0] ?? 0, y = p.axes[1] ?? 0; if (b(14) || x < -0.55) bits |= 1; if (b(15) || x > 0.55) bits |= 2; if (b(12) || y < -0.55) bits |= 4; if (b(13) || y > 0.55) bits |= 8; if (b(0) || b(9)) bits |= 16; if (b(1)) bits |= 32; }
    const fresh = bits & ~was, dir = bits & 15; if (fresh & 15) next = t + 300; const go = fresh & 15 ? fresh & 15 : dir && t > next ? ((next = t + 110), dir) : 0; was = bits;
    if (bits) root.removeAttribute('data-mouse'); if (go) move(go & 1 ? -1 : go & 2 ? 1 : 0, go & 4 ? -1 : go & 8 ? 1 : 0);
    if (fresh & 16) { const e = document.activeElement as HTMLElement; if (e?.matches?.('button[data-nav]') && root.contains(e)) e.click(); else move(0, 0); } if (fresh & 32) back();
  };
  const wake = () => { if (!raf) raf = requestAnimationFrame(loop); };
  // A button still held from another page must not press anything here.
  was = 63; wake(); addEventListener('gamepadconnected', wake); addEventListener('keydown', keys); addEventListener('pointerdown', mouse, true);
  return () => { cancelAnimationFrame(raf); raf = -1; removeEventListener('gamepadconnected', wake); removeEventListener('keydown', keys); removeEventListener('pointerdown', mouse, true); };
}
