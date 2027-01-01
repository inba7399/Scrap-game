/** Only in development: /business?demo=<screen> fills the screens with made-up data and lets the real rules play on from there on the real board, without a server.
 *  title, lobby, order, roll, wait, buy, company, poor, auction, outbid, jail, debt, offer, end, trade, build, sell, mortgage, redeem, owned, deed, space, card, fund, log, chat, over.
 *  More: &hi (Hindi) &people=2 (at this device) &guest &rich (many deeds) &panel=menu|settings|help|log|chat &left=8 &minutes=30 &saved &loading &lost &toast &at=<space> &n=<card> &say &home &still &quick */
import { think } from '../../../../shared/business/bot.ts';
import { Business, worth } from '../../../../shared/business/game.ts';
import { effect } from '@preact/signals';
import { lasts } from '../../../../shared/business/pace.ts';
import type { BusinessRoom, BusinessSeat } from '../../../../shared/business/protocol.ts';
import type { Action, GameEvent, GameState } from '../../../../shared/business/types.ts';
import * as store from '../store.ts';
import { Stage } from '../view/stage.ts';
import { openPanel } from './bits.tsx';
import { passing } from './cards.tsx';
import { whose } from './deeds.tsx';
import { can } from './rules.ts';
import { t, why } from './text.ts';
import { mount } from './ui.tsx';

const { act, chat, draft, game, left, line, loading, log, looked, me, mine, offline, panel, room, saved, setSettings, settings, showing, stage, toast, unread } = store;
const q = new URLSearchParams(location.search), kind = q.get('demo') || 'title', has = (k: string) => q.has(k), num = (k: string, d: number) => (has(k) ? Number(q.get(k)) || 0 : d);
setSettings({ lang: has('hi') ? 'hi' : 'en' });
const people = num('people', 1), NAMES = has('hi') ? ['मीरा', 'Ravi', 'दादी लीला', 'Asha'] : ['Lucky Mango', 'Ravi', 'Grandma Leela', 'Asha'], TOK = [0, 4, 2, 1];
const seats: BusinessSeat[] = NAMES.map((name, i) => ({ id: i + 1, name, token: TOK[i]!, bot: i >= Math.max(people, 3), online: i !== 2 || people > 2, ready: i !== 1, wins: i === 1 ? 2 : 0 }));
const make = (phase: BusinessRoom['phase'], n = num('seats', 4)): BusinessRoom => ({ game: 'business', code: 'KWXM', phase, host: has('guest') ? 2 : 1, settings: { cash: 35_000, minutes: num('minutes', 0), clock: 60, fill: true, bots: 1 }, seats: seats.slice(0, n), ends: 0 });

let seed = num('seed', 5); const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const b = new Business({ players: seats.slice(0, num('seats', 4)).map((p) => ({ id: p.id, token: p.token })), cash: 35_000, minutes: 0 }, random), s: GameState = b.state;
const own = (id: number, list: number[], houses: number[] = [], mortgaged: number[] = []) => list.forEach((i, k) => { const d = s.deeds[i]!; d.owner = id; d.houses = houses[k] ?? 0; d.mortgaged = mortgaged.includes(i); });
own(1, [8, 10, 11, 20, 19, 13, 4], [1, 2, 2], [4]); own(2, [22, 23, 1, 2, 12]); own(3, [14, 15, 17, 28, 24, 33], [4, 4, 3]); own(4, [6, 21], [], [6]);
if (has('rich')) own(1, [22, 23, 25, 1, 2, 12, 3, 29, 30, 28], [3, 3, 3]);
Object.assign(s, { phase: 'roll', turn: 1, asked: 1, round: 23, dice: [3, 4], left: has('minutes') ? num('minutes', 30) * 60_000 - 1000 : -1 } satisfies Partial<GameState>);
[28_450, 9_700, 1_24_300, 3_150].forEach((c, i) => { if (s.players[i]) s.players[i]!.cash = c; }); [6, 15, 28, 9].forEach((at, i) => { if (s.players[i]) s.players[i]!.at = at; }); const last = s.players[3]; if (last) { last.jailed = true; last.jailTurns = 1; }

const table = new Stage();
/** Shows the steps one after the other, as the session does. */
let busy = false, id = 0; const quick = has('quick') ? 12 : 1, wait = (ms: number) => new Promise((r) => setTimeout(r, ms / quick)), say = (e: GameEvent) => { log.value = [...log.value, { id: ++id, e }].slice(-80); };
async function run() {
  if (busy) return; busy = true;
  for (;;) {
    const steps = b.take(); if (!steps.length) break;
    for (const x of steps) { showing.value = x.e; say(x.e); await (stage.value ? table.play(x, room.value?.seats ?? [], quick > 1 ? 3 : 1) : wait(lasts(x.e))); game.value = x.s; }
    showing.value = null; follow(); if (mine.value.includes(b.state.asked) || b.state.phase === 'over') break;
    await wait(900); const a = think(b.state, b.state.asked, 1, random); const no = a && b.act(b.state.asked, a); if (!a || no) { console.warn('bot', a, no); break; }
  }
  busy = false;
}
const follow = () => { const a = b.state.asked; if (mine.value.includes(a)) me.value = a; if (b.state.phase === 'over' && room.value) room.value = { ...room.value, phase: 'over' }; };
const start = () => { room.value = make('play'); game.value = structuredClone(b.state); follow(); if (!mine.value.includes(b.state.asked) && !has('still') && b.state.phase !== 'over') { b.act(b.state.asked, think(b.state, b.state.asked, 1, random)!); void run(); } };
const tell = (name: string) => (...a: unknown[]) => { console.debug('act', name, ...a); };
Object.assign(act, Object.fromEntries(['ready', 'kick', 'sound'].map((k) => [k, tell(k)])), {
  create: () => { room.value = make('lobby', has('guest') ? 3 : 2); me.value = mine.value[0] ?? 1; if (!mine.value.length) mine.value = [1]; line.value = 'open'; }, join: () => act.create(), solo: (n) => { offline.value = true; mine.value = Array.from({ length: n }, (_, i) => i + 1); room.value = { ...make('lobby', n), code: 'HOME' }; me.value = 1; line.value = 'open'; }, resume: () => start(), leave: () => { room.value = null; game.value = null; line.value = 'none'; offline.value = false; mine.value = []; }, start: () => { mine.value = mine.value.length ? mine.value : [1]; start(); }, again: () => { game.value = null; room.value = make('lobby'); }, hub: () => { location.href = '/'; },
  bot: (add) => { const r = room.value; if (!r) return; const l = r.seats, free = seats.find((q) => !l.some((x) => x.id === q.id)); room.value = { ...r, seats: add ? (free ? [...l, { ...free, bot: true, online: true }] : l) : l.filter((q) => q !== l.findLast((x) => x.bot)) }; },
  set: (x) => { room.value = { ...room.value!, settings: { ...room.value!.settings, ...x } }; }, seat: (x) => { if (room.value) room.value = { ...room.value, seats: room.value.seats.map((p) => (p.id === (x?.id ?? 1) ? { ...p, name: x?.name ?? (x ? p.name : settings.value.name), token: x?.token ?? (x ? p.token : settings.value.token) } : p)) }; },
  play: (a: Action) => { const no = b.act(me.value, a); if (no) toast(why(no)); else void run(); }, emote: (n) => { store.react(me.value, n); chat.value = [...chat.value, { id: ++id, seat: me.value, text: '', n }]; }, chat: (text) => { chat.value = [...chat.value, { id: ++id, seat: me.value, text, n: -1 }]; },
} satisfies Partial<store.Actions>);

loading.value = { f: 0.62, ready: !has('loading') }; left.value = num('left', -1); if (!settings.value.name) setSettings({ name: 'Lucky Mango' });
if (has('saved')) saved.value = { names: ['Lucky Mango', 'Ravi'], round: 23 };
([{ k: 'turn', id: 2 }, { k: 'dice', id: 2, a: 3, b: 4, why: 'move' }, { k: 'move', id: 2, from: 8, to: 15, steps: 7, straight: false }, { k: 'pay', from: 2, to: 3, amount: 1600, why: 'rent', deed: 15 }, { k: 'turn', id: 3 }, { k: 'dice', id: 3, a: 6, b: 5, why: 'move' }, { k: 'move', id: 3, from: 17, to: 28, steps: 11, straight: false }, { k: 'pay', from: 3, to: 0, amount: 7000, why: 'price', deed: 28 }, { k: 'deed', deed: 28, from: 0, to: 3, why: 'price' }, { k: 'build', id: 3, deed: 14, houses: 4 }, { k: 'turn', id: 4 }, { k: 'dice', id: 4, a: 2, b: 1, why: 'move' }, { k: 'jail', id: 4 }, { k: 'turn', id: 1 }] satisfies GameEvent[]).forEach(say);

const P = (i: number) => s.players[i]!, debtor = (amount: number, to: number) => { P(0).cash = 850; s.debt = { from: 1, to, amount, why: to ? 'rent' : 'income', ...(to ? { deed: 14 } : {}) }; s.phase = 'debt'; }, calmEnd = () => { s.phase = 'end'; };
const SCENE: Record<string, () => void> = {
  order: () => { s.phase = 'order'; s.order = { 1: 9, 2: 5 }; s.asked = s.turn = num('asked', 3); if (people < 3) { s.order = {}; s.asked = s.turn = 1; } s.players.forEach((p) => { p.cash = 35_000; p.at = 0; p.jailed = false; }); s.deeds.forEach((d) => d && Object.assign(d, { owner: 0, houses: 0, mortgaged: false })); s.round = 0; },
  first: () => { SCENE.order!(); s.order = { 1: 9, 2: 5, 3: 11, 4: 7 }; showing.value = { k: 'first', id: 3 }; }, double: () => { s.turn = s.asked = 2; setTimeout(() => { showing.value = { k: 'dice', id: 2, a: 4, b: 4, why: 'move' }; }, 1200); },
  wait: () => { s.turn = s.asked = 2; }, end: calmEnd, buy: () => { s.phase = 'buy'; P(0).at = num('at', 31); if (num('at', 31) === 31) P(0).at = 32; }, company: () => { s.phase = 'buy'; P(0).at = 3; }, poor: () => { s.phase = 'buy'; P(0).at = 32; P(0).cash = 2_300; },
  auction: () => { s.phase = 'auction'; P(0).at = 32; s.auction = { deed: 32, bid: 2_600, by: 2, in: [1, 2, 4] }; s.turn = 3; s.asked = 1; ([{ k: 'auction', deed: 32 }, { k: 'bid', id: 4, to: 1_100 }, { k: 'bid', id: 1, to: 1_600 }, { k: 'bid', id: 2, to: 2_100 }, { k: 'fold', id: 3 }, { k: 'bid', id: 4, to: 2_200 }, { k: 'bid', id: 2, to: 2_600 }] satisfies GameEvent[]).forEach(say); }, outbid: () => { s.phase = 'auction'; s.auction = { deed: 32, bid: 2_600, by: 4, in: [2, 4] }; s.turn = 3; s.asked = 2; },
  jail: () => { s.players.slice(0, num('cells', 1)).forEach((p) => { p.jailed = true; p.at = 9; p.jailTurns = 1; }); P(0).jailed = true; P(0).at = 9; P(0).jailTurns = 2; s.tries = 3; }, debt: () => debtor(5_800, 3), offer: () => { s.turn = 2; s.asked = 1; s.offer = { from: 2, to: 1, give: [23, 12], get: [20], cash: 1_500 }; },
  trade: () => { calmEnd(); draft.value = { from: 1, to: 2, give: [4], get: [12], cash: 1_500 }; }, build: calmEnd, sell: calmEnd, mortgage: calmEnd, redeem: calmEnd, owned: calmEnd, deed: () => { calmEnd(); looked.value = num('at', 14); }, space: () => { calmEnd(); looked.value = num('at', 27); },
  chat: () => { chat.value = [{ id: 901, seat: 2, text: '', n: 0 }, { id: 902, seat: 3, text: '', n: 4 }, { id: 903, seat: 1, text: 'Who wants Delhi? I need one more blue city.', n: -1 }, { id: 904, seat: 2, text: 'दिल्ली मेरे पास नहीं है, पर जयपुर ले लो!', n: -1 }]; },
  over: () => { s.phase = 'over'; s.asked = 0; if (s.players[3]) { P(3).out = 4; P(3).cash = 0; own(0, [6, 8, 21]); } s.result = s.players.map((p) => ({ id: p.id, worth: p.out ? 0 : worth(s, p.id) })).sort((x, y) => y.worth - x.worth); },
};
/* the real board, but without a session: it is told here what to show */
table.onPick = (i) => { looked.value = i; openPanel('deed'); };
void table.start(() => {}).then(() => { stage.value = table.element; effect(() => { const g = game.value, l = room.value?.seats ?? []; if (!busy) table.set(g, l); }); effect(() => { const g = game.value, o = panel.value === 'trade' ? draft.value : g?.offer, k = panel.value, c = can.value; table.mark(k === 'deed' ? [looked.value] : k === 'redeem' ? c.lift.filter((x) => x.ok).map((x) => x.deed) : k === 'build' || k === 'sell' || k === 'mortgage' ? c[k].filter((x) => x.ok).map((x) => x.deed) : o ? [...o.give, ...o.get] : []); }); });
line.value = 'none'; mount(document.getElementById('ui')!); document.documentElement.dataset.demo = kind;
const OPEN: Record<string, typeof panel.value> = { trade: 'trade', build: 'build', sell: 'sell', mortgage: 'mortgage', redeem: 'redeem', owned: 'owned', deed: 'deed', space: 'deed', log: 'log', chat: 'chat' };
if (kind === 'lobby') { if (has('guest')) { mine.value = [1]; } if (people > 1 || has('home')) act.solo(people); else act.create(); }
else if (kind !== 'title') { mine.value = Array.from({ length: people }, (_, i) => i + 1); me.value = 1; offline.value = people > 1 || has('home'); line.value = 'open'; if (!has('pass')) passing.value = 1; SCENE[kind]?.(); start(); if (kind === 'card' || kind === 'fund') setTimeout(() => { const e: GameEvent = { k: 'card', id: 1, deck: kind === 'fund' ? 'community' : 'chance', n: num('n', 1) }; say(e); showing.value = e; }, 300); if (kind === 'owned') whose.value = num('who', 0); if (OPEN[kind]) openPanel(OPEN[kind]!); }
if (has('panel')) openPanel(q.get('panel') as 'help'); if (has('say')) { store.react(num('say', 1) || 1, 1); store.react(3, 5); unread.value = 3; } if (has('toast')) toast(t('copied')); if (has('lost')) line.value = 'lost';
if (has('busy')) showing.value = { k: 'move', id: 1, from: 6, to: 13, steps: 7, straight: false };
Object.assign(window, { store, b });
