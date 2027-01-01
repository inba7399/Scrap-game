/** A test bench for the board, without server and screens. Not part of the game.
 *  /stagelab.html?state=start|mid|full|jail &size=390x430 &lang=hi, or ?play=bots&speed=1. In the console: lab.play({ k: 'pay', ... }), lab.freeze(), lab.step(100). */
import { think } from '../../../shared/business/bot.ts';
import { DEEDS, SIZE } from '../../../shared/business/board.ts';
import { Business, copy } from '../../../shared/business/game.ts';
import type { BusinessSeat } from '../../../shared/business/protocol.ts';
import type { GameEvent, GameState } from '../../../shared/business/types.ts';
import { setSettings, settings } from './store.ts';
import { Stage } from './view/stage.ts';

const q = new URLSearchParams(location.search), place = document.getElementById('place')!, [w, h] = (q.get('size') ?? '').split('x').map(Number), say = document.getElementById('say')!;
place.style.width = `${w || Math.min(innerWidth, innerHeight - 90)}px`; place.style.height = `${h || Math.min(innerHeight - 90, (w || innerWidth) * 1.12)}px`;
settings.value = { ...settings.value, lang: q.get('lang') === 'hi' ? 'hi' : 'en', quality: (q.get('quality') as 'auto') ?? 'auto' };
let seed = Number(q.get('seed') ?? 7); const random = () => { seed = (seed * 16807) % 2147483647; return (seed & 0xfffffff) / 0x10000000; };
const kinds = (q.get('men') ?? '1,0,4,3').split(',').map(Number), seats: BusinessSeat[] = kinds.map((token, i) => ({ id: i + 1, name: ['You', 'Zach', 'Kenji', 'Sachin'][i]!, token, bot: i > 0, online: true, ready: true, wins: 0 }));
const game = new Business({ players: seats.map(({ id, token }) => ({ id, token })), cash: 35000, minutes: 0 }, random);
/** A made-up moment. owners: square -> [player, buildings, mortgaged]. */
function made(kind: string): GameState {
  const s = copy(game.state); s.phase = 'roll'; s.round = 12; s.turn = s.asked = 1; s.dice = [5, 3]; const own = (i: number, owner: number, houses = 0, mortgaged = false) => { const d = s.deeds[i]; if (d) Object.assign(d, { owner, houses, mortgaged }); }, at = (...l: number[]) => l.forEach((i, k) => { if (s.players[k]) s.players[k]!.at = i; });
  if (kind === 'start') { s.round = 0; s.phase = 'order'; return s; }
  if (kind === 'full') { DEEDS.forEach((d, i) => { if (d) own(i, (i % 4) + 1, d.kind === 'city' ? 1 + (i % 4) : 0); }); at(8, 12, 21, 28); return s; }
  // Much like the owner's picture.
  own(8, 1); own(6, 1); own(20, 2, 2); own(28, 3, 1); own(29, 3, 3); own(30, 3, 2); own(10, 2, 4); own(11, 2, 3); own(4, 4, 1); own(1, 4, 3); own(26, 4, 4); own(13, 1); own(3, 1, 0, true); own(15, 3, 0, true); own(19, 1); own(32, 2, 1);
  at(8, 6, 28, 1); if (kind === 'jail') { at(9, 9, 9, 0); s.players[0]!.jailed = s.players[1]!.jailed = s.players[2]!.jailed = true; } if (kind === 'crowd') at(8, 8, 8, 8); if (kind === 'crowd2') at(15, 15, 24, 24); if (kind === 'corner') at(0, 0, 18, 27); return s;
}
const stage = new Stage(); place.append(stage.element); let now = q.get('play') ? copy(game.state) : made(q.get('state') ?? 'mid');
const lab = {
  stage, seats, get state() { return now; }, made, set(s: GameState) { now = s; stage.set(s, seats); }, lang(l: 'en' | 'hi') { setSettings({ lang: l }); },
  /** Shows one event; change: what is different afterwards. */
  play(e: GameEvent, change?: (s: GameState) => void, speed = 1) {
    const s = copy(now), p = (id: number) => s.players.find((x) => x.id === id);
    if (e.k === 'move') p(e.id)!.at = e.to; else if (e.k === 'jail') p(e.id)!.jailed = true; else if (e.k === 'free') p(e.id)!.jailed = false; else if (e.k === 'dice') s.dice = [e.a, e.b]; else if (e.k === 'deed') s.deeds[e.deed]!.owner = e.to; else if (e.k === 'build' || e.k === 'unbuild') s.deeds[e.deed]!.houses = e.houses; else if (e.k === 'mortgage') s.deeds[e.deed]!.mortgaged = e.on; else if (e.k === 'turn') s.turn = s.asked = e.id; else if (e.k === 'bankrupt') p(e.id)!.out = 4; else if (e.k === 'over') s.phase = 'over';
    change?.(s); now = s; return stage.play({ e, s }, seats, speed);
  },
  walk(id: number, n: number) { const from = now.players.find((x) => x.id === id)!.at; return this.play({ k: 'move', id, from, to: (((from + n) % SIZE) + SIZE) % SIZE, steps: n, straight: false }); },
  freeze() { stage.frozen = true; }, step(ms: number) { stage.step(ms); },
};
Object.assign(window, { lab, ready: false });
await stage.start(() => { /* quick enough */ }); stage.set(now, seats); stage.onPick = (i) => { say.textContent = `space ${i}`; stage.mark([i]); }; (window as unknown as { ready: boolean }).ready = true;
if (!q.has('quiet')) setInterval(() => { const d = stage.debug(); say.textContent = `${d.pictures} pictures, ${d.draws} draws, ${d.triangles} triangles, ${d.tier}`; }, 500);
if (q.get('play') === 'bots') {
  const speed = Number(q.get('speed') ?? 1); let steps = 0;
  for (let i = 0; i < 20000 && game.state.phase !== 'over'; i++) { const id = game.state.asked; if (game.act(id, think(game.state, id, 1, random))) break; for (const s of game.take()) { await stage.play(s, seats, speed); now = s.s; steps++; Object.assign(window, { steps, lastEvent: s.e.k }); } }
  Object.assign(window, { finished: true });
}
