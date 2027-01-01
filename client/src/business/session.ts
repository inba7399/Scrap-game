/** Business Game: joins the line to the room, the table, the sound and the store. The room says what happened; here it is shown one thing after the other. */
import { batch, effect } from '@preact/signals';
import { think } from '../../../shared/business/bot.ts';
import { lasts } from '../../../shared/business/pace.ts';
import type { BusinessRoom, BusinessServerMsg } from '../../../shared/business/protocol.ts';
import { BEHIND } from '../../../shared/business/room.ts';
import type { Action, GameEvent, GameState, Step } from '../../../shared/business/types.ts';
import type { BusinessSound } from './audio.ts';
import { forget, kept, type Link, LocalLink, OnlineLink, type Who } from './net/link.ts';
import * as st from './store.ts';
import { can } from './ui/rules.ts';
import { t as text, why } from './ui/text.ts';
import type { TableApi } from './view/api.ts';

/** ms. quick: this far behind the others, the table hurries; most: this far, it jumps. lines: how many the history keeps. */
const LATE = { quick: 2000, most: BEHIND }, LINES = 80;
interface Item { step: Step; n: number; /** When it should begin, if nobody were behind. */ at: number }
/** While a list is open: the spaces it is about. They are marked, and a tap on one of them does the same as its line in the list. */
const fits = () => { const p = st.panel.value, c = can.value; return (p === 'build' || p === 'sell' || p === 'mortgage' ? c[p] : p === 'redeem' ? c.lift : []).filter((x) => x.ok).map((x) => x.deed); };
const hidden = () => !!globalThis.document?.hidden, clock = () => performance.now();

export class Session {
  link: Link | null = null; table: TableApi | null = null; sound: BusinessSound | null = null; /** For tests and for looking at the game without hands: a bot plays for the person. */ auto = false;
  /** The room as it is; the store gets it a little later when the table is not done yet. */ private real: BusinessRoom | null = null; private own = 0; private offset = 0; private rtt = 0; private best = Infinity; private pingAt = 0;
  private queue: Item[] = []; private current: Item | null = null; private plan = 0; private got = 0; /** Number of the last thing the table has shown. */ shown = 0; private busy = false; private life = 0; private skip: (() => void) | null = null; private hurry = false;
  private lines = 0; private last = ''; private lastAt = -1e9; private told: Who = { name: '', piece: -1 }; private names = ''; private left = { ms: -1, at: 0 }; private asked = ''; private ticked = 0;

  constructor() {
    Object.assign(st.act, {
      create: () => this.open(new OnlineLink({ t: 'create', ...this.who() })), join: (code) => this.open(new OnlineLink({ t: 'join', code, ...this.who() })),
      solo: (n) => this.open(new LocalLink(this.people(n), this.watch)), resume: () => { try { const k = kept(); if (k) return this.open(new LocalLink([this.who()], this.watch, k)); } catch (e) { console.warn(e); } forget(); st.saved.value = null; st.toast(text('tGone')); },
      leave: () => { this.link?.close(); this.gone(); }, seat: (s) => this.seat(s), ready: (on) => this.link?.send({ t: 'ready', on }, this.own), set: (s) => this.link?.send({ t: 'set', s }), bot: (add) => this.link?.send({ t: 'bot', add }), kick: (id) => this.link?.send({ t: 'kick', id }), start: () => this.link?.send({ t: 'start' }), again: () => this.link?.send({ t: 'again' }),
      play: (a) => this.play(a), emote: (n) => this.link?.send({ t: 'emote', n }, st.me.value), chat: (text) => { const s = text.trim(); if (s) this.link?.send({ t: 'chat', text: s }, st.me.value); },
      hub: () => { this.link?.close(); location.href = '/'; }, sound: (name) => this.sound?.ui(name),
    } satisfies st.Actions);
    this.remember();
  }
  /** Bots at this device wait until the table is quiet, and while the menu is open: here it is a pause. */
  private readonly watch = { busy: () => this.busy || (this.wanted && !this.table) || ['menu', 'settings', 'help'].includes(st.panel.peek() ?? ''), speed: () => st.settings.peek().speed }; private wanted = false;

  /* ---------- in the browser ---------- */
  /** make: loads the table, which may take a moment; the title does not wait for it. */
  async start(make: () => Promise<TableApi>) {
    this.wanted = true; addEventListener('pagehide', () => { if (this.link instanceof LocalLink) this.link.write(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.flush(); else { this.link?.wake?.(); if (st.game.value) this.table?.set(st.game.value, this.seats); } });
    addEventListener('hashchange', () => this.invited()); this.invited(); setInterval(() => this.beat(), 200);
    effect(() => { const s = st.settings.value; this.sound?.volume(s.music, s.sfx); }); effect(() => { if (st.panel.value === 'chat') st.unread.value = 0; });
    // What a panel talks about is marked on the table.
    effect(() => {
      const p = st.panel.value, o = p === 'trade' ? st.draft.value : st.game.value?.offer, l = fits();
      this.table?.mark(p === 'deed' && st.looked.value >= 0 ? [st.looked.value] : l.length ? l : o ? [...o.give, ...o.get] : []);
    });
    for (let wait = 1000; ; wait *= 2) try {
      const t = await make(); await t.start((f) => { st.loading.value = { f: Math.min(0.99, f), ready: false }; }); t.onPick = (i) => this.pick(i); t.onHop = () => this.sound?.ui('step'); this.table = t; st.stage.value = t.element; t.set(st.game.value, this.seats); st.loading.value = { f: 1, ready: true }; return;
    } catch (e) { console.error(e); if (wait > 8000) { st.toast(text('tTable')); return; } await new Promise((r) => setTimeout(r, wait)); }
  }
  hear(s: BusinessSound) { this.sound = s; const q = st.settings.peek(); s.volume(q.music, q.sfx); }
  /** A room in the address: straight in. */
  private invited() { const code = location.hash.replace('#', '').toUpperCase(); if (/^[A-Z]{4}$/.test(code) && code !== this.real?.code) st.act.join(code); }
  private remember() { const k = this.link ? null : kept(); st.saved.value = k && { names: k.people.map(([, id]) => k.s.seats.find((q) => q.id === id)?.name ?? '').filter(Boolean), round: k.game.round }; }
  /** A finger on a space of the board. */
  private pick(i: number) {
    const g = st.game.value, p = st.panel.value, d = st.draft.value; if (!g) return;
    if (p === 'trade' && d) { const q = g.deeds[i], side = q && (q.owner === d.from ? 'give' : q.owner === d.to ? 'get' : null); if (!side) return; const l = d[side]; st.draft.value = { ...d, [side]: l.includes(i) ? l.filter((k) => k !== i) : [...l, i] }; }
    else if (fits().includes(i)) { if (st.showing.value) return; st.act.play(p === 'redeem' ? { a: 'lift', deed: i } : { a: p as 'build' | 'sell' | 'mortgage', deed: i }); }
    else if (p !== 'trade') { st.looked.value = i; st.panel.value = 'deed'; }
    else return;
    this.sound?.ui('pick');
  }

  /* ---------- people ---------- */
  private who(): Who { let { name } = st.settings.value; if (!name.trim()) { name = text('player', { n: Math.floor(Math.random() * 90 + 10) }); st.setSettings({ name }); } return (this.told = { name, piece: st.settings.value.token }); }
  /** The others at this device keep their names from the last time. */
  private people(n: number): Who[] {
    let old: Who[] = []; try { old = JSON.parse(localStorage.getItem('ib-people') ?? '[]') as Who[]; } catch { /* first time */ } const me = this.who();
    return Array.from({ length: Math.max(1, Math.min(4, n)) }, (_, i) => (i ? { name: String(old[i]?.name ?? text('player', { n: i + 1 })), piece: Number(old[i]?.piece ?? (me.piece + i) % 6) } : me));
  }
  private seat(s?: { id: number; name?: string; token?: number }) {
    if (!this.link) return;
    if (s) {
      this.link.send({ t: 'seat', ...(s.name === undefined ? {} : { name: s.name }), ...(s.token === undefined ? {} : { piece: s.token }) }, s.id); this.link.pump?.(clock());
      if (this.link.local) try { localStorage.setItem('ib-people', JSON.stringify(st.mine.value.map((id) => ({ name: st.seatOf(id)?.name, piece: st.seatOf(id)?.token })))); } catch { /* private mode */ } return;
    }
    // Only what has changed, or the token that somebody else has already would be asked for again and again.
    const { name, token } = st.settings.value, was = this.told; this.told = { name, piece: token }; if (name !== was.name || token !== was.piece) this.link.send({ t: 'seat', ...(name !== was.name ? { name } : {}), ...(token !== was.piece ? { piece: token } : {}) });
  }

  /* ---------- rooms ---------- */
  open(link: Link) {
    this.link?.close(); this.clear(); this.link = link; this.real = null; this.own = this.got = this.shown = 0; this.best = Infinity; this.pingAt = 0; st.room.value = null; st.game.value = null; st.saved.value = null; st.log.value = []; st.chat.value = []; st.unread.value = 0; st.offline.value = link.local; st.line.value = 'connecting';
    link.start({ msg: (m) => { if (this.link === link) this.message(m); }, status: (s) => {
      if (this.link !== link) return; if (s !== 'closed') { st.line.value = s; if (s === 'open') { this.best = Infinity; this.pingAt = 0; } return; } const had = !!this.real; this.gone(); st.toast(text(had ? 'tLine' : 'tServer'));
    } });
  }
  private gone() {
    this.clear(); this.link = null; this.real = null; batch(() => { st.room.value = null; st.game.value = null; st.me.value = 0; st.mine.value = []; st.line.value = 'none'; st.offline.value = false; st.left.value = -1; st.log.value = []; st.draft.value = null; });
    if (globalThis.location?.hash) history.replaceState(null, '', location.pathname + location.search); this.names = ''; this.table?.set(null, []); this.remember();
  }
  private get seats() { return this.real?.seats ?? []; }
  private message(m: BusinessServerMsg) {
    switch (m.t) {
      case 'welcome': this.own = m.me; break;
      case 'state': this.state(m.s, m.now); break;
      case 'steps': {
        const first = m.n - m.steps.length + 1, t = clock(); this.got = m.n; for (const [i, step] of m.steps.entries()) { if (first + i <= this.shown) continue; this.plan = Math.max(this.plan, t); this.queue.push({ step, n: first + i, at: this.plan }); this.plan += lasts(step.e); }
        if (hidden()) this.flush(); else void this.run(); break;
      }
      case 'game': if (m.n === this.got && st.game.value) break; this.clear(); this.got = this.shown = m.n; this.keep(m.s); this.table?.set(m.s, this.seats); this.quiet(); break;
      case 'no': if (m.why) { st.toast(why(m.why)); this.sound?.ui('no'); } this.last = ''; break;
      case 'emote': st.react(m.id, m.n); this.talk(m.id, '', m.n); this.sound?.ui(`emote:${m.n}`); break;
      case 'chat': this.talk(m.id, m.text, -1); this.sound?.ui('pick'); break;
      case 'pong': { const now = clock(), rtt = now - m.c; this.rtt = this.rtt ? this.rtt * 0.7 + rtt * 0.3 : rtt; st.ping.value = Math.round(this.rtt); if (rtt < this.best * 1.2) { this.best = Math.min(this.best, rtt); this.offset = m.s + rtt / 2 - now; } break; }
      case 'error': this.gone(); st.toast(why(m.msg));
    }
  }
  private state(s: BusinessRoom, now: number) {
    const old = this.real; this.real = s; if (this.best === Infinity) this.offset = now - clock(); const link = this.link!;
    if (!link.local && location.hash !== '#' + s.code) history.replaceState(null, '', location.pathname + location.search + '#' + s.code);
    const mine = link.room ? [...link.room.conns.values()].map((c) => c.seat).sort((a, b) => a - b) : [this.own]; if (mine.join() !== st.mine.value.join()) st.mine.value = mine;
    // Who has won is told when the table has shown it.
    st.room.value = s.phase === 'over' && this.busy ? { ...s, phase: 'play' } : s; st.line.value = st.line.value === 'lost' ? 'lost' : 'open'; if (!st.mine.value.includes(st.me.value)) this.whose();
    if (s.phase === 'lobby' && (st.game.value || !old || old.phase !== 'lobby')) { this.clear(); st.game.value = null; st.log.value = []; }
    const names = s.seats.map((q) => `${q.id}${q.name}${q.token}`).join(); if (names !== this.names && !this.busy) { this.names = names; this.table?.set(st.game.value, s.seats); }
  }

  /* ---------- what happened, one after the other ---------- */
  /** Forgets what is still waiting to be shown. */
  private clear() { this.life++; this.queue = []; this.plan = 0; this.busy = this.hurry = false; this.skip?.(); this.skip = null; st.showing.value = null; }
  private keep(s: GameState) { st.game.value = s; this.left = { ms: s.left, at: clock() }; }
  private say(e: GameEvent) { st.log.value = [...st.log.value.slice(1 - LINES), { id: ++this.lines, e }]; }
  private talk(seat: number, text: string, n: number) { st.chat.value = [...st.chat.value.slice(1 - LINES), { id: ++this.lines, seat, text, n }]; if (st.panel.value !== 'chat' && !st.mine.value.includes(seat)) st.unread.value++; }
  private async run() {
    if (this.busy) return; this.busy = true; const life = this.life;
    while (this.queue.length) {
      const q = (this.current = this.queue.shift()!), late = clock() - q.at; if (late > LATE.quick) this.hurry = true; else if (late < 400) this.hurry = false;
      const speed = late > LATE.most ? 3 : Math.max(st.settings.peek().speed, this.hurry ? 2 : 1); this.say(q.step.e); st.showing.value = q.step.e;
      if (late < LATE.most) { this.sound?.event(q.step.e, this.ours(q.step.e), speed); this.rumble(q.step.e); }
      if (this.table) await this.show(this.table, q.step, speed); if (life !== this.life) return;
      if (q.step.e.k === 'move' && !q.step.e.straight && late < LATE.most) this.sound?.ui('step'); // the table calls the other hops; this is the last one
      this.shown = q.n; this.keep(q.step.s);
    }
    this.busy = false; this.quiet();
  }
  /** Ends when it has been seen, when something more important comes, or when the table forgets to answer. */
  private async show(table: TableApi, step: Step, speed: number) {
    let timer = 0; const lost = new Promise<string>((ok) => { timer = setTimeout(ok, lasts(step.e) * 2 + 3000, 'lost') as unknown as number; }), skip = new Promise<void>((ok) => { this.skip = ok; });
    const how = await Promise.race([table.play(step, this.seats, speed).catch((e) => { console.error(e); return 'lost'; }), skip, lost]); clearTimeout(timer); this.skip = null; if (how === 'lost') { console.warn('the table did not answer:', step.e.k); table.set(step.s, this.seats); }
  }
  /** Nobody looks: everything at once. */
  private flush() {
    const l = this.queue, end = l.at(-1) ?? (this.busy ? this.current : null); if (!end) return; this.clear(); for (const q of l) this.say(q.step.e);
    this.shown = end.n; this.keep(end.step.s); if (st.game.value) this.table?.set(st.game.value, this.seats); this.quiet();
  }
  /** The table is at rest: now the buttons come. */
  private quiet() {
    batch(() => { this.whose(); st.showing.value = null; if (this.real && st.room.value !== this.real) st.room.value = this.real; });
    const g = st.game.value, key = g ? `${g.asked}${g.phase}${g.round}` : ''; if (key !== this.asked) { this.asked = key; if (st.myMove.value && st.settings.peek().rumble) this.buzz(35); }
    const names = this.seats.map((q) => `${q.id}${q.name}${q.token}`).join(); if (names !== this.names) { this.names = names; this.table?.set(g, this.seats); }
  }
  /** Several people at this device: it belongs to the one who is asked. */
  private whose() { const g = st.game.value, m = st.mine.value; st.me.value = g && m.includes(g.asked) ? g.asked : m.includes(st.me.value) ? st.me.value : m[0] ?? 0; }
  private ours(e: GameEvent) { const m = st.mine.value, is = (id: number) => m.includes(id); return e.k === 'pay' || e.k === 'deed' ? is(e.from) || is(e.to) : e.k === 'offer' || e.k === 'answer' ? is(e.offer.from) || is(e.offer.to) : 'id' in e ? is(e.id) : false; }
  private buzz(p: number | number[]) { try { if (st.device.peek() === 'touch') navigator.vibrate?.(p); } catch { /* not allowed yet */ } }
  private rumble(e: GameEvent) { if (!st.settings.peek().rumble || !this.ours(e)) return; if (e.k === 'dice') this.buzz([12, 40, 12, 40, 12]); else if (e.k === 'jail' || e.k === 'bankrupt') this.buzz(140); }

  /* ---------- moves and the clock ---------- */
  private play(a: Action) {
    const g = st.game.value, link = this.link, t = clock(); if (!g || !link) return; if (st.line.value === 'lost') { st.toast(text('tWait')); return; }
    // The same button twice before the answer is there counts once.
    const key = JSON.stringify(a) + this.shown; if (key === this.last && t - this.lastAt < 900) return; this.last = key; this.lastAt = t; const m = st.mine.value;
    link.send({ t: 'play', n: this.shown, a }, a.a === 'withdraw' && g.offer ? g.offer.from : m.includes(g.asked) ? g.asked : st.me.value); link.pump?.(t);
  }
  /** A few times a second. */
  beat() {
    const t = clock(), s = this.real, link = this.link; if (!s || !link) return; const now = link.now?.() ?? t + this.offset, g = st.game.value, most = s.settings.clock || 60;
    const v = s.ends && s.phase === 'play' ? Math.max(0, Math.min(most, Math.ceil((s.ends - now) / 1000))) : -1; if (v !== st.left.value) { st.left.value = v; if (v > 0 && v <= 5 && v !== this.ticked && st.myMove.value) this.sound?.ui('tick'); this.ticked = v; }
    // Shorter game: the minutes also go down while somebody thinks.
    if (g && g.left > 0 && !this.busy && g.phase !== 'over') { const ms = Math.max(0, link.room?.game?.state.left ?? this.left.ms - (t - this.left.at)); if (Math.ceil(ms / 60_000) < Math.ceil(g.left / 60_000)) st.game.value = { ...g, left: ms }; }
    if (!link.local && !hidden() && t - this.pingAt > 3000) { this.pingAt = t; link.send({ t: 'ping', c: t }); }
    if (this.auto && g && st.myMove.value && g.phase !== 'over') this.play(think(g, g.asked, 1, Math.random));
  }
}
