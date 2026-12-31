/** Development only: the table without a server. businesslab.html?state=empty|lobby|start|mid|end &q=low|medium|high &at=<square> &zoom= &play=dice|walk|back|carry|card|pay|go|deed|auction|jail|free|build|hotel|unbuild|mortgage|bankrupt|over|turn|first|bots &speed=1|2|3 &loop=1
 *  One model alone: ?model=places.agra &yaw= &dist= &low=1   In the page: lab.table, lab.state, lab.play('dice'), lab.step(event). */
import { lasts } from '../../../shared/business/pace.ts';
import * as THREE from 'three';
import { DEEDS } from '../../../shared/business/board.ts';
import { think } from '../../../shared/business/bot.ts';
import { Business, copy } from '../../../shared/business/game.ts';
import type { BusinessSeat } from '../../../shared/business/protocol.ts';
import type { GameEvent, GameState } from '../../../shared/business/types.ts';
import { edges, pictures, settings, type Quality } from './store.ts';
import { Eye } from './view/camera.ts';
import { at, loadSet, put } from './view/geo.ts';
import { Pipeline, U } from './view/gl.ts';
import { Thing } from './view/parts.ts';
import { spot } from './view/place.ts';
import { Table } from './view/table.ts';

const o = Object.fromEntries(new URLSearchParams(location.search)), N = (k: string, d: number) => (o[k] === undefined ? d : Number(o[k])), canvas = document.getElementById('view') as HTMLCanvasElement, say = document.getElementById('say')!, wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
settings.value = { ...settings.value, quality: (o.q as Quality) ?? 'auto', follow: o.follow !== '0', speed: N('speed', 1) }; if (o.edges) { const [l, t, r, b] = o.edges.split(',').map(Number) as [number, number, number, number]; edges.value = { l, t, r, b }; }
const seats: BusinessSeat[] = ['Asha', 'Ravi', 'Meera', 'Kabir'].slice(0, N('players', 4)).map((name, i) => ({ id: i + 1, name, token: i, bot: true, online: true, ready: true, wins: 0 }));
let seed = N('seed', 7); const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
/** A real game, played by bots up to there. */
function game(turns: number): Business { const g = new Business({ players: seats.map((q) => ({ id: q.id, token: q.token })), cash: 40000, minutes: 0 }, random); for (let n = 0; n < 6000 && g.state.round < turns && g.state.phase !== 'over'; n++) if (g.act(g.state.asked, think(g.state, g.state.asked, 1, random))) break; g.take(); return g; }

if (o.model) {
  // One model on a small round table, with the light and the ink of the game.
  const pipe = new Pipeline(canvas, false), eye = new Eye(), scene = new THREE.Scene(), [set, id] = o.model.split('.') as [string, string], m = (await loadSet(set)).get(id); if (!m) say.textContent = `no model ${o.model}`; pipe.r.setClearColor('#d8efe2', 1);
  const t = new Thing().set(m ? put(m, at(0, 0, 0, (N('yaw', 0) * Math.PI) / 180)) : []); scene.add(t.node); const w = innerWidth, h = innerHeight, r = t.sphere?.radius ?? 0.5; let a = 0;
  t.detail(o.low !== '1'); pipe.size(w, h, Math.min(2, devicePixelRatio), 2048, true); eye.fit(w, h, edges.value, false); const c = eye.cam;
  const { solid } = await import('./view/gl.ts'), { box, join } = await import('./view/geo.ts'); const g = new THREE.Mesh(join([{ shape: box('paper', '#d8efe2', 60, 0.1, 60), m: at(0, -0.1, 0) }], false), solid); scene.add(g); U.uPool.value.set(0, 0, 100, 200);
  const draw = () => { const d = (r * 2.6 * N('dist', 1)) / Math.tan((c.fov * Math.PI) / 360) / 2 * (w < h ? h / w : 1), y = t.sphere?.center.y ?? 0.3, p = (N('pitch', 42) * Math.PI) / 180, q = Math.PI / 4 + a; c.position.set(Math.cos(p) * Math.sin(q) * d, y + Math.sin(p) * d, Math.cos(p) * Math.cos(q) * d); c.near = d * 0.3; c.far = d * 3; c.clearViewOffset(); c.lookAt(0, y, 0); c.updateProjectionMatrix(); c.updateMatrixWorld(); U.uInk.value = 1.9 / (h / 2 / Math.tan((c.fov * Math.PI) / 360)); pipe.r.info.reset(); pipe.shade(scene, true); pipe.draw(scene, c); say.textContent = m ? `${o.model}: ${pipe.r.info.render.triangles} triangles drawn` : `no model ${o.model}`; };
  draw(); if (o.spin) { const f = () => { a += 0.01; draw(); requestAnimationFrame(f); }; f(); } else canvas.addEventListener('pointermove', (e) => { if (e.buttons) { a -= e.movementX * 0.01; draw(); } }); Object.assign(window, { lab: { ready: true, turn: (v: number) => { a = v; draw(); } } });
} else {
  const table = new Table(), kind = o.state ?? 'mid', b = kind === 'start' ? game(0) : kind === 'mid' || kind === 'full' ? game(N('turns', kind === 'full' ? 3 : 60)) : kind === 'end' ? game(9999) : null; let s: GameState | null = b ? copy(b.state) : null;
  // The most that can stand on the table: every house and hotel of the bank, every deed owned, nobody bankrupt.
  if (kind === 'full' && s) { let hotels = 12, left = 32; for (const [i, d] of s.deeds.entries()) if (d) { d.owner = 1 + (i % 4); d.mortgaged = false; d.houses = DEEDS[i]!.kind !== 'city' ? 0 : hotels > 0 ? (hotels--, 4) : Math.min(3, left); if (d.houses < 4) left -= d.houses; } s.houses = s.hotels = 0; s.players.forEach((p, k) => { p.at = [1, 39, 24, 16][k]!; p.jailed = false; p.out = 0; p.cash = 38650; }); } let info = '';
  await table.start(canvas, (f) => { say.textContent = `${Math.round(f * 100)} %`; }); table.set(s, kind === 'empty' ? [] : seats); table.onPick = (i) => { info = `space ${i}`; }; const speed = () => settings.value.speed;
  const step = (e: GameEvent, change: (q: GameState) => void = () => {}) => { const q = copy(s!); change(q); s = q; return table.play({ e, s: q }, seats, speed()); };
  /** Made-up events, each one leaves a state that fits. */
  const acts: Record<string, () => Promise<void>> = {
    dice: () => { const a = 1 + Math.floor(random() * 6), c = 1 + Math.floor(random() * 6); return step({ k: 'dice', id: s!.turn || 1, a, b: c, why: 'move' }, (q) => { q.dice = [a, c]; }); },
    walk: () => { const p = s!.players.find((q) => !q.out)!, n = N('n', 7), to = (p.at + n) % 40; return step({ k: 'move', id: p.id, from: p.at, to, steps: n, straight: false }, (q) => { q.players.find((z) => z.id === p.id)!.at = to; }); },
    back: () => { const p = s!.players[1]!, to = (p.at + 37) % 40; return step({ k: 'move', id: p.id, from: p.at, to, steps: -3, straight: false }, (q) => { q.players[1]!.at = to; }); },
    carry: () => { const p = s!.players[0]!; return step({ k: 'move', id: p.id, from: p.at, to: 24, steps: 0, straight: true }, (q) => { q.players[0]!.at = 24; }); },
    card: () => step({ k: 'card', id: 1, deck: random() < 0.5 ? 'chance' : 'community', n: Math.floor(random() * 11) }), pay: () => step({ k: 'pay', from: 1, to: 3, amount: 3750, why: 'rent' }, (q) => { q.players[0]!.cash -= 3750; q.players[2]!.cash += 3750; }), go: () => step({ k: 'pay', from: 0, to: 2, amount: 2000, why: 'go' }, (q) => { q.players[1]!.cash += 2000; }),
    deed: () => { const i = s!.deeds.findIndex((d) => d && !d.owner); if (i < 0) return Promise.resolve(); return step({ k: 'deed', deed: i, from: 0, to: 4, why: 'price' }, (q) => { q.deeds[i]!.owner = 4; }); },
    auction: async () => { const i = s!.deeds.findIndex((d) => d && !d.owner); if (i < 0) return; await step({ k: 'auction', deed: i }, (q) => { q.phase = 'auction'; q.auction = { deed: i, bid: 0, by: 0, in: [1, 2, 3, 4] }; }); await step({ k: 'bid', id: 2, to: 100 }); await wait(400); await step({ k: 'unsold', deed: i }, (q) => { q.auction = null; q.phase = 'end'; }); },
    jail: () => step({ k: 'jail', id: 2 }, (q) => { q.players[1]!.at = 10; q.players[1]!.jailed = true; }), free: () => step({ k: 'free', id: 2, how: 'fine' }, (q) => { q.players[1]!.at = 10; q.players[1]!.jailed = false; }),
    build: () => { const i = s!.deeds.findIndex((d, n) => d && n < 10 && d.houses < 3 && n !== 5); return step({ k: 'build', id: 1, deed: i, houses: s!.deeds[i]!.houses + 1 }, (q) => { q.deeds[i]!.owner ||= 1; q.deeds[i]!.houses++; }); }, hotel: () => step({ k: 'build', id: 1, deed: 9, houses: 4 }, (q) => { q.deeds[9]!.owner ||= 1; q.deeds[9]!.houses = 4; }), unbuild: () => step({ k: 'unbuild', id: 1, deed: 9, houses: 3 }, (q) => { q.deeds[9]!.owner ||= 1; q.deeds[9]!.houses = 3; }),
    mortgage: () => { const i = s!.deeds.findIndex((d) => d && d.owner && !d.houses && !d.mortgaged); if (i < 0) return Promise.resolve(); return step({ k: 'mortgage', id: s!.deeds[i]!.owner, deed: i, on: true }, (q) => { q.deeds[i]!.mortgaged = true; }); },
    bankrupt: () => step({ k: 'bankrupt', id: 3, to: 1 }, (q) => { q.players[2]!.out = 4; q.players[2]!.cash = 0; }), over: () => step({ k: 'over', id: 1 }, (q) => { q.phase = 'over'; q.result = [{ id: 1, worth: 90000 }]; }), first: () => step({ k: 'first', id: 1 }, (q) => { q.turn = 1; }), turn: () => { const l = s!.players.filter((q) => !q.out), n = l[(l.findIndex((q) => q.id === s!.turn) + 1) % l.length]!.id; return step({ k: 'turn', id: n }, (q) => { q.turn = n; }); },
    /** Bots play a real game on the table. */
    bots: async () => { const g = b!; for (let n = 0; n < N('moves', 400) && g.state.phase !== 'over'; n++) { if (g.act(g.state.asked, think(g.state, g.state.asked, 1, random))) break; for (const q of g.take()) { info = JSON.stringify(q.e); s = q.s; await table.play(q, seats, speed()); } await wait(N('pause', 250) / speed()); } },
  };
  const play = async (k: string) => { const f = acts[k]; if (!f || !s) throw new Error(`play=${Object.keys(acts).join('|')}`); const t = performance.now(); await f(); return Math.round(performance.now() - t); };
  if (o.at) table.look(N('at', 0)); if (o.mark) table.mark(o.mark.split(',').map(Number));
  let was = -1, t0 = performance.now(); setInterval(() => { const d = table.debug(), n = performance.now(), per = was < 0 ? 0 : ((d.pictures - was) * 1000) / (n - t0); was = d.pictures; t0 = n; if (o.say !== '0') say.textContent = `${per.toFixed(0)} pictures/s, ${d.draws} draws, ${d.triangles} triangles, ${d.ms.toFixed(1)} ms, ${d.size.join('x')} ${d.tier}  ${info}${d.missing.length ? `\nmissing: ${d.missing.join(' ')}` : ''}`; else say.textContent = ''; }, 1000);
  Object.assign(window, { lab: { ready: true, table, play, step, lasts, spot, get state() { return s; }, pictures, edges, settings } }); if (o.play) do await play(o.play); while (o.loop && (await wait(500), true));
}
