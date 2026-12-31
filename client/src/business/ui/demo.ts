/** Only in development: /business?demo=<screen> fills the screens with made-up data and lets the real rules play on from there, without a table and without a server.
 *  title, lobby, order, roll, wait, buy, poor, auction, outbid, jail, debt, offer, end, trade, mine, deed, card, over.
 *  More: &people=2 (at this device) &guest &rich (many deeds) &panel=menu|settings|help|log &left=8 &minutes=30 &saved &loading &lost &toast &at=<space> &show=<event> &quick */
import { effect } from '@preact/signals';
import { DEEDS } from '../../../../shared/business/board.ts';
import { think } from '../../../../shared/business/bot.ts';
import { Business, worth } from '../../../../shared/business/game.ts';
import { lasts } from '../../../../shared/business/pace.ts';
import type { BusinessRoom, BusinessSeat } from '../../../../shared/business/protocol.ts';
import type { Action, GameState } from '../../../../shared/business/types.ts';
import * as store from '../store.ts';
import { openPanel } from './bits.tsx';
import { picked } from './deeds.tsx';
import { mount } from './ui.tsx';
import { words } from './words.ts';

const { act, draft, edges, game, left, line, loading, log, looked, me, mine, offline, room, saved, setSettings, settings, showing, toast } = store;
const q = new URLSearchParams(location.search), kind = q.get('demo') || 'title', has = (k: string) => q.has(k), num = (k: string, d: number) => (has(k) ? Number(q.get(k)) || 0 : d);
const people = num('people', 1), NAMES = ['Lucky Mango', 'Ravi', 'Grandma Leela', 'Asha'], TOK = [0, 2, 4, 1];
const seats: BusinessSeat[] = NAMES.map((name, i) => ({ id: i + 1, name, token: TOK[i]!, bot: i >= Math.max(people, 3), online: i !== 2 || people > 2, ready: i !== 1, wins: i === 1 ? 2 : 0 }));
const make = (phase: BusinessRoom['phase'], n = 4): BusinessRoom => ({ game: 'business', code: 'KWXM', phase, host: has('guest') ? 2 : 1, settings: { cash: 40_000, minutes: num('minutes', 0), clock: 60, fill: true, bots: 1 }, seats: seats.slice(0, n), ends: 0 });

let seed = num('seed', 5); const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const b = new Business({ players: seats.map((p) => ({ id: p.id, token: p.token })), cash: 40_000, minutes: 0 }, random), s: GameState = b.state;
const own = (id: number, list: number[], houses: number[] = [], mortgaged: number[] = []) => list.forEach((i, k) => { const d = s.deeds[i]!; d.owner = id; d.houses = houses[k] ?? 0; d.mortgaged = mortgaged.includes(i); if (d.houses) s.begun![DEEDS[i]!.group]! |= 1 << id; });
own(1, [6, 8, 9, 5, 16, 24], [2, 2, 1], [16]); own(2, [1, 3, 21, 15, 34]); own(3, [11, 13, 14, 25, 35], [4, 4, 3]); own(4, [31, 32, 36, 39], [], [39]);
if (has('rich')) { own(1, [1, 3, 4, 15, 17, 18, 19, 21, 23, 12, 35], [0, 0, 0, 0, 3, 3, 3]); }
Object.assign(s, { phase: 'roll', turn: 1, asked: 1, round: 23, dice: [3, 4], left: has('minutes') ? num('minutes', 30) * 60_000 : -1 } satisfies Partial<GameState>);
[28_450, 9_700, 1_24_300, 3_150].forEach((c, i) => { s.players[i]!.cash = c; }); [7, 14, 33, 18].forEach((at, i) => { s.players[i]!.at = at; }); s.players[3]!.jailed = true; s.players[3]!.at = 10; s.players[3]!.jailTurns = 1;

/** Shows the steps one after the other, as the table would. */
let busy = false, id = 0; const quick = has('quick') ? 12 : 1, wait = (ms: number) => new Promise((r) => setTimeout(r, ms / quick));
async function run() {
  if (busy) return; busy = true;
  for (;;) {
    const steps = b.take(); if (!steps.length) break;
    for (const x of steps) { showing.value = x.e; const w = words(x.e); if (w) log.value = [...log.value, { id: ++id, ...w }].slice(-80); await wait(lasts(x.e)); game.value = x.s; }
    showing.value = null; follow(); if (mine.value.includes(b.state.asked) || b.state.phase === 'over') break;
    await wait(900); const a = think(b.state, b.state.asked, 1, random); const no = a && b.act(b.state.asked, a); if (!a || no) { console.warn('bot', a, no); break; }
  }
  busy = false;
}
const follow = () => { const a = b.state.asked; if (mine.value.includes(a)) me.value = a; if (b.state.phase === 'over' && room.value) room.value = { ...room.value, phase: 'over' }; };
const start = () => { room.value = make('play'); game.value = structuredClone(b.state); follow(); if (!mine.value.includes(b.state.asked) && !has('still')) { b.act(b.state.asked, think(b.state, b.state.asked, 1, random)!); void run(); } };
const say = (name: string) => (...a: unknown[]) => { console.debug('act', name, ...a); };
Object.assign(act, Object.fromEntries(['ready', 'bot', 'kick', 'emote', 'sound', 'look', 'overview'].map((k) => [k, say(k)])), {
  create: () => { room.value = make('lobby'); me.value = 1; mine.value = [1]; line.value = 'open'; }, join: () => act.create(), solo: (n) => { act.create(); offline.value = true; mine.value = Array.from({ length: n }, (_, i) => i + 1); }, resume: () => start(), leave: () => { room.value = null; game.value = null; line.value = 'none'; offline.value = false; }, start: () => start(), again: () => { game.value = null; room.value = make('lobby'); }, hub: () => { location.href = '/'; },
  set: (x) => { room.value = { ...room.value!, settings: { ...room.value!.settings, ...x } }; }, seat: (x) => { if (room.value) room.value = { ...room.value, seats: room.value.seats.map((p) => (p.id === (x?.id ?? 1) ? { ...p, name: x?.name ?? (x ? p.name : settings.value.name), token: x?.token ?? (x ? p.token : settings.value.token) } : p)) }; },
  play: (a: Action) => { const no = b.act(me.value, a); if (no) toast(no); else void run(); },
} satisfies Partial<store.Actions>);

loading.value = { f: 0.62, ready: !has('loading') }; left.value = num('left', -1); if (!settings.value.name) setSettings({ name: 'Lucky Mango' });
if (has('saved')) saved.value = { names: ['Lucky Mango', 'Ravi'], round: 23 };
log.value = ['Ravi throws 3 and 4.', 'Ravi walks to Mysuru.', 'Ravi pays ₹1,400 rent to Grandma Leela for Mysuru.', "Asha's turn.", 'Asha throws 6 and 5.', 'Asha goes to jail.', "Lucky Mango's turn."].map((text, i) => ({ id: ++id, text, color: store.colorOf([2, 2, 2, 4, 4, 4, 1][i]!) }));

const debtor = (amount: number, to: number) => { s.players[0]!.cash = 850; s.debt = { from: 1, to, amount, why: to ? 'rent' : 'income', ...(to ? { deed: 14 } : {}) }; s.phase = 'debt'; };
const SCENE: Record<string, () => void> = {
  order: () => { s.phase = 'order'; s.order = { 1: 9, 2: 5 }; s.asked = s.turn = num('asked', 3); if (people < 3) { s.order = {}; s.asked = s.turn = 1; } s.players.forEach((p) => { p.cash = 40_000; p.at = 0; p.jailed = false; }); s.deeds.forEach((d) => d && Object.assign(d, { owner: 0, houses: 0, mortgaged: false })); s.round = 0; },
  roll: () => {}, wait: () => { s.turn = s.asked = 2; }, end: () => { s.phase = 'end'; }, buy: () => { s.phase = 'buy'; s.players[0]!.at = num('at', 26); }, poor: () => { s.phase = 'buy'; s.players[0]!.at = 26; s.players[0]!.cash = 2_300; },
  auction: () => { s.phase = 'auction'; s.players[0]!.at = 26; s.auction = { deed: 26, bid: 2_600, by: 4, in: [1, 2, 4] }; s.turn = 3; s.asked = 1; }, outbid: () => { s.phase = 'auction'; s.auction = { deed: 26, bid: 2_600, by: 4, in: [2, 4] }; s.turn = 3; s.asked = 2; },
  jail: () => { s.players[0]!.jailed = true; s.players[0]!.at = 10; s.players[0]!.jailTurns = 2; s.tries = 3; }, debt: () => debtor(5_800, 3), offer: () => { s.turn = 2; s.asked = 1; s.offer = { from: 2, to: 1, give: [21, 34], get: [6], cash: 1_500 }; },
  trade: () => { s.phase = 'end'; draft.value = { from: 1, to: 2, give: [24], get: [21], cash: 1_500 }; }, mine: () => { s.phase = 'end'; }, deed: () => { looked.value = num('at', 6); }, card: () => {},
  over: () => { s.phase = 'over'; s.asked = 0; s.players[3]!.out = 4; s.players[3]!.cash = 0; own(0, [31, 32, 36, 39]); s.result = [3, 1, 2, 4].map((k) => ({ id: k, worth: worth(s, k) })); },
};
const view = document.getElementById('view') as HTMLCanvasElement;
/** A rough board, only to see what the screens cover. */
function draw() {
  const w = (view.width = innerWidth), h = (view.height = innerHeight), c = view.getContext('2d')!, e = edges.value, cx = (e.l + w - e.r) / 2, cy = (e.t + h - e.b) / 2, a = Math.min((w - e.l - e.r) * 0.49, (h - e.t - e.b) * 0.72), g = c.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#a8683a'); g.addColorStop(1, '#7a4526'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  const dia = (f: number, col: string) => { c.fillStyle = col; c.beginPath(); c.moveTo(cx, cy - a * 0.66 * f); c.lineTo(cx + a * f, cy); c.lineTo(cx, cy + a * 0.66 * f); c.lineTo(cx - a * f, cy); c.fill(); };
  dia(1, '#22384f'); dia(0.965, '#d9a441'); dia(0.955, '#d8efe2'); c.strokeStyle = '#1f3448'; for (let i = -6; i <= 6; i++) { const t = i / 6.6; c.beginPath(); c.moveTo(cx + (t - 1) * a * 0.48, cy + (t + 1) * a * 0.317); c.lineTo(cx + (t + 1) * a * 0.48, cy + (t - 1) * a * 0.317); c.moveTo(cx - (t - 1) * a * 0.48, cy + (t + 1) * a * 0.317); c.lineTo(cx - (t + 1) * a * 0.48, cy + (t - 1) * a * 0.317); c.stroke(); }
  dia(0.72, '#d9a441'); dia(0.7, '#f7e6bf'); c.fillStyle = '#9c1c3f'; c.fillRect(cx - a * 0.25, cy - a * 0.1, a * 0.5, a * 0.2);
}
effect(draw); addEventListener('resize', draw);
line.value = 'none'; mount(document.getElementById('ui')!); document.documentElement.dataset.demo = kind;
if (has('mode')) setTimeout(() => [...document.querySelectorAll<HTMLElement>('.btn')].find((x) => x.textContent?.toLowerCase().includes(q.get('mode')!.toLowerCase()))?.click(), 60);
if (kind === 'lobby') { people > 1 || has('offline') ? act.solo(people) : act.create(); if (has('guest')) { me.value = 1; } }
else if (kind !== 'title') { mine.value = Array.from({ length: people }, (_, i) => i + 1); me.value = 1; offline.value = people > 1; line.value = 'open'; SCENE[kind]?.(); start(); if (kind === 'card') { showing.value = { k: 'card', id: 1, deck: has('community') ? 'community' : 'chance', n: num('n', 4) }; } if (['trade', 'mine', 'deed'].includes(kind)) { if (kind === 'mine') picked.value = num('at', 9); openPanel(kind as 'mine'); } }
if (has('panel')) openPanel(q.get('panel') as 'help'); if (has('say')) { store.react(num('say', 1), 1); store.react(3, 0); } if (has('toast')) toast('Link copied. Send it to your friends.'); if (has('lost')) line.value = 'lost';
Object.assign(window, { store, b });
