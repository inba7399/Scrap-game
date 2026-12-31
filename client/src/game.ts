/** Ties everything together: the room, our racers, the picture, the sound and the screens. */
import { batch } from '@preact/signals';
import { PHASE_TIME, PLAYER_COLORS } from '../../shared/const.ts';
import { isBomb, PARTS, type PartId } from '../../shared/catalog.ts';
import { CHARACTERS } from '../../shared/characters.ts';
import { blasted, canPlace, center, footprint } from '../../shared/geom.ts';
import { LEVELS, levelById } from '../../shared/levels.ts';
import type { ClientMsg, InputFrame, RoomState, ServerMsg } from '../../shared/protocol.ts';
import { ST, type SimEvent } from '../../shared/sim.ts';
import { sfx, music } from './audio.ts';
import { covered, handheld, pace } from './device.ts';
import * as input from './input/input.ts';
import { navigate } from './input/nav.ts';
import { LocalLink, OnlineLink, type Link, type LinkEvents } from './net/link.ts';
import { Session } from './net/session.ts';
import { wanted } from './pace.ts';
import * as st from './store.ts';
import type { GhostPart, View } from './view/view.ts';

interface Cursor { type: PartId; gx: number; gy: number; o: number; ok: boolean; sentAt: number }
const IDLE: InputFrame = { mx: 0, my: 0, btn: 0 };
export const colorOf = (id: number) => PLAYER_COLORS[(id - 1) % PLAYER_COLORS.length]!;
export const VOTE_COLS = 3;

export class Game {
  session: Session | null = null;
  private build = new Map<number, Cursor>(); private others = new Map<number, GhostPart>(); private tenth = 0; private last = performance.now(); private feedId = 0; private quitHold = 0; private count: number | 'GO!' | null = null; private frames = 0; private fpsAt = 0;
  constructor(readonly view: View) {
    // Moving the mouse or a finger over the course moves the part in hand.
    const aim = (e: PointerEvent, tap: boolean) => {
      const pid = this.pointerSeat(), c = pid && this.build.get(pid);
      if (!pid || !c || (e.target as HTMLElement).closest?.('[data-ui]')) return;
      const p = this.view.cellAt(e.clientX, e.clientY - (e.pointerType === 'mouse' ? 0 : 46)), f = footprint(c.type, c.o);
      this.move(pid, Math.round(p.x - f.w / 2), Math.round(p.y - f.h / 2), c.o);
      if (tap && e.pointerType === 'mouse' && e.button === 0) this.place(pid);
    };
    addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || e.buttons) aim(e, false); });
    addEventListener('pointerdown', (e) => aim(e, true));
    addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('mousedown', (e) => { if (e.button === 2) { const p = this.pointerSeat(); if (p) this.turn(p, 1); } });
    addEventListener('wheel', (e) => { const p = this.pointerSeat(); if (p && this.build.has(p)) this.turn(p, e.deltaY > 0 ? 1 : -1); }, { passive: true });
    input.onDevice(() => { st.device.value = input.lastUsed; });
    st.device.value = input.lastUsed;
  }

  /* ---------- getting into a room ---------- */
  private events(): LinkEvents {
    return {
      msg: (m) => this.message(m), bin: (b) => this.session?.snap(b),
      status: (s) => { if (s === 'closed') { this.reset(); st.toast('The connection to the server was lost.'); } else st.line.value = s === 'open' ? 'open' : st.room.value ? 'lost' : 'connecting'; },
    };
  }
  private start(link: Link) { this.session = new Session(link); this.session.onEvent = (e, own) => this.event(e, own); this.session.onState = (s, old) => this.state(s, old); st.offline.value = link.local; }
  private me() { const { name, ch } = st.settings.value; return { name: name.trim() || 'Player', ch }; }
  create() { this.leave(); st.line.value = 'connecting'; this.start(new OnlineLink({ t: 'create', ...this.me() }, this.events())); }
  join(code: string) { this.leave(); st.line.value = 'connecting'; this.start(new OnlineLink({ t: 'join', code: code.toUpperCase(), ...this.me() }, this.events())); }
  /** Play on this device only, with bots and extra controllers. Works without internet. */
  solo() { this.leave(); this.start(new LocalLink(this.me(), this.events())); }
  leave() { this.session?.link.close(); this.reset(); }
  private reset() {
    this.session = null; this.build.clear(); this.others.clear(); this.count = null;
    batch(() => { st.room.value = null; st.mine.value = []; st.line.value = 'none'; st.sources.value = {}; st.cursors.value = {}; st.ghosts.value = {}; st.feed.value = []; st.progress.value = {}; st.countdown.value = null; st.panel.value = 'none'; });
    input.claim([]); this.view.state(null, null); if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  }
  send(m: ClientMsg) { this.session?.send(m); }

  /* ---------- people on this device ---------- */
  private assign() {
    const old = st.sources.value, next: Record<number, input.Source> = {};
    st.mine.value.forEach((id, i) => { next[id] = i === 0 ? 'any' : old[id] ?? this.waiting.shift() ?? 'arrows'; });
    st.sources.value = next; input.claim(Object.values(next).filter((s) => s !== 'any'));
  }
  private waiting: input.Source[] = [];
  /** Another person joins on this device, with a controller or the arrow keys. */
  addLocal(source: input.Source) {
    if (st.room.value?.phase !== 'lobby' || Object.values(st.sources.value).includes(source)) return;
    this.waiting.push(source); this.send({ t: 'seat', name: `${st.settings.value.name || 'Player'} ${st.mine.value.length + 1}`.slice(-14), ch: Math.floor(Math.random() * CHARACTERS.length) });
  }

  /* ---------- news from the server ---------- */
  private message(m: ServerMsg) {
    this.session?.message(m);
    if (m.t === 'welcome' || m.t === 'mine') { st.mine.value = [...m.mine]; this.assign(); if (m.t === 'welcome' && !st.offline.value) history.replaceState(null, '', `#${m.code}`); }
    if (m.t === 'error') { this.reset(); st.toast(m.msg); sfx('no'); }
    if (m.t === 'no') { st.toast(m.why); sfx('no'); }
    if (m.t === 'cursor') { const h = st.room.value?.hands[m.id]; if (h) { const g = { pid: m.id, type: h.type, gx: m.gx, gy: m.gy, o: m.o, ok: true, mine: false }; this.others.set(m.id, g); } }
    if (m.t === 'boom') { this.view.boom(m.type, m.x, m.y); sfx('boom', m.type === 'bigbomb' ? 1 : 0.7); this.others.delete(m.id); if (st.mine.value.length) { const src = st.sources.value[st.mine.value[0]!]; if (src) input.rumble(src, m.type === 'bigbomb' ? 0.8 : 0.4, 180); } }
    if (m.t === 'emote') { this.view.emote(m.id, m.n); sfx('emote'); }
  }
  private state(s: RoomState, old: RoomState | null) {
    const changed = s.phase !== old?.phase || s.round !== old?.round;
    st.room.value = s;
    if (changed) this.enter(s, old);
    if (s.phase === 'build') {
      for (const id of st.mine.value) { const h = s.hands[id]; if (!h?.left) this.build.delete(id); else if (!this.build.has(id)) this.pickUp(id, h.type); }
      for (const id of this.others.keys()) if (!s.hands[id]?.left) this.others.delete(id);
      if (old && s.placed.length > old.placed.length) sfx('place');
    }
    if (s.phase === 'draft' && old && s.draft.filter((d) => d.by).length > old.draft.filter((d) => d.by).length) sfx('pick');
    this.view.state(s, old);
  }
  private enter(s: RoomState, old: RoomState | null) {
    this.build.clear(); this.others.clear();
    if (s.phase === 'vote' || s.phase === 'draft') { const c: Record<number, number> = {}; st.mine.value.forEach((id, i) => { c[id] = i; }); st.cursors.value = c; }
    if (s.phase === 'ready') { st.feed.value = []; st.progress.value = {}; }
    if (s.phase !== 'ready' && s.phase !== 'run') { st.countdown.value = null; this.count = null; }
    if (s.phase === 'draft') sfx('open'); if (s.phase === 'score' && old) sfx('board'); if (s.phase === 'results') sfx('win');
    music(s.phase === 'run' || s.phase === 'ready' ? 'race' : s.phase === 'build' || s.phase === 'draft' ? 'build' : 'menu');
  }
  private event(e: SimEvent, own: boolean) {
    this.view.event(e, own);
    const src = 'pid' in e ? st.sources.value[e.pid] : undefined;
    if (e.k !== 'trig') sfx(e.k, own ? 1 : 0.45); else { const t = this.session?.world?.byId.get(e.part)?.type; if (t) sfx(t === 'tnt' ? 'fuse' : t === 'snap' ? 'snap' : t === 'grate' ? 'creak' : 'punch', own ? 1 : 0.6); }
    if (src && e.k === 'die') input.rumble(src, 1, 260); else if (src && (e.k === 'spring' || e.k === 'plate' || e.k === 'piston')) input.rumble(src, 0.5, 110); else if (src && e.k === 'land') input.rumble(src, 0.2, 40);
    if (e.k === 'die' || e.k === 'done') this.news(e);
  }
  private news(e: Extract<SimEvent, { k: 'die' | 'done' }>) {
    const who = st.seatOf(e.pid)?.name ?? '?'; let text: string;
    if (e.k === 'done') text = `${who} made it!`;
    else { const by = e.by > 0 && e.by !== e.pid ? st.seatOf(e.by)?.name : e.by === e.pid ? 'their own' : ''; const what = e.cause === 'fall' ? (e.part ? 'was knocked off' : 'fell') : e.cause === 'quit' ? 'gave up' : e.cause === 'time' ? 'ran out of time' : `met ${by ? (by === 'their own' ? 'their own' : by + "'s") : 'a'} ${PARTS[e.cause].name}`; text = `${who} ${what}`; }
    st.feed.value = [{ id: ++this.feedId, text, color: colorOf(e.pid) }, ...st.feed.value].slice(0, 5);
  }

  /* ---------- drafting and building ---------- */
  pickDraft(slot: number, pid?: number) { const s = st.room.value; const id = pid ?? st.mine.value.find((m) => !s?.hands[m]); if (id) this.send({ t: 'draft', id, slot }); }
  vote(level: string, pid?: number) { const s = st.room.value; for (const id of pid ? [pid] : st.mine.value.filter((m, i) => i === 0 || !s?.votes[m])) this.send({ t: 'vote', id, level }); sfx('pick'); }
  private pointerSeat() { return st.room.value?.phase === 'build' ? st.mine.value.find((id) => this.build.has(id)) : undefined; }
  private pickUp(id: number, type: PartId) {
    const l = levelById(st.room.value!.level), f = footprint(type, 0);
    this.build.set(id, { type, gx: 0, gy: 0, o: 0, ok: false, sentAt: 0 });
    // Start at the free spot closest to the middle of the way.
    let x0 = Math.round((l.start.x + l.start.w + l.goal.x) / 2 - f.w / 2) + st.mine.value.indexOf(id) * 3, y0 = Math.round((l.start.y + l.goal.y) / 2 + 1);
    // A bomb starts on the part closest to the middle, there is no other place it could be meant for.
    if (isBomb(type)) { let best = Infinity; const mx = x0, my = y0; for (const q of st.room.value!.placed) { const c = center(q), d = Math.hypot(c.x - mx, c.y - my); if (d < best) { best = d; x0 = Math.floor(c.x - f.w / 2 + 0.01); y0 = Math.floor(c.y - f.h / 2 + 0.01); } } this.move(id, x0, y0, 0); return; }
    let at = [x0, y0], near = Infinity;
    for (let y = Math.max(0, y0 - 8); y <= Math.min(l.h - f.h, y0 + 8); y++) for (let x = Math.max(0, x0 - 8); x <= Math.min(l.w - f.w, x0 + 8); x++) { const d = Math.hypot(x - x0, y - y0); if (d < near && canPlace(l, st.room.value!.placed, { type, gx: x, gy: y, o: 0 })) { near = d; at = [x, y]; } }
    this.move(id, at[0]!, at[1]!, 0);
  }
  private move(id: number, gx: number, gy: number, o: number) {
    const c = this.build.get(id), s = st.room.value; if (!c || !s) return;
    const l = levelById(s.level), n = PARTS[c.type].orients.length; o = ((o % n) + n) % n; const f = footprint(c.type, o);
    gx = Math.max(0, Math.min(l.w - f.w, gx)); gy = Math.max(0, Math.min(l.h - f.h, gy));
    if (gx === c.gx && gy === c.gy && o === c.o) return;
    Object.assign(c, { gx, gy, o }); c.sentAt ||= performance.now();
  }
  turn(id: number, by: number) {
    const c = this.build.get(id); if (!c || PARTS[c.type].orients.length < 2) return;
    // Turn around the middle, not around the corner.
    const a = footprint(c.type, c.o), n = PARTS[c.type].orients.length, o = (((c.o + by) % n) + n) % n, b = footprint(c.type, o);
    this.move(id, Math.round(c.gx + (a.w - b.w) / 2), Math.round(c.gy + (a.h - b.h) / 2), o); sfx('turn');
  }
  place(id: number) {
    const c = this.build.get(id); if (!c) return;
    if (!c.ok) { sfx('no'); return; }
    this.send({ t: 'place', id, gx: c.gx, gy: c.gy, o: c.o });
  }
  /** Buttons on the touch screen act for the first of our racers who still holds a part. */
  touchTurn() { const p = this.pointerSeat(); if (p) this.turn(p, 1); }
  touchPlace() { const p = this.pointerSeat(); if (p) this.place(p); }
  giveUp(id = st.mine.value[0]) { if (id) this.send({ t: 'giveup', id }); }
  emote(n: number, id = st.mine.value[0]) { if (id) this.send({ t: 'emote', id, n }); }

  /* ---------- every frame ---------- */
  frame = (at = 0) => {
    requestAnimationFrame(this.frame);
    if (handheld) { const p = st.room.value?.phase; pace.fps = wanted({ race: (p === 'ready' || p === 'run') && st.panel.value === 'none', busy: p === 'build' && input.busy(), covered: covered(), rate: st.settings.value.rate, limit: pace.limit }); if (!pace.due(at)) return; }
    const t = performance.now(), dt = Math.min(0.1, (t - this.last) / 1000); this.last = t;
    input.poll();
    const s = st.room.value, phase = s?.phase, open = st.panel.value !== 'none';
    let joined = false; // the press that lets somebody in must not also press a button on the screen
    if (s && phase === 'lobby') { for (const i of input.joiners()) if (Object.values(st.sources.value).length && input.lastUsed === 'pad' && this.claimPad(i)) { joined = true; break; } }
    for (const [key, src] of Object.entries(st.sources.value)) if (!joined || src !== 'any') this.act(Number(key), src, open);
    if (!s) navigate(input.taps('any'));
    this.session?.update((pid) => (open && st.sources.value[pid] === 'any' ? IDLE : input.frame(st.sources.value[pid] ?? 'any')), dt);
    if (phase === 'build') this.cursors(t);
    this.clock(t);
    this.view.frame(dt, this.session, [...[...this.build].map(([pid, c]) => ({ pid, type: c.type, gx: c.gx, gy: c.gy, o: c.o, ok: c.ok, mine: true })), ...this.others.values()]);
    input.endFrame();
    this.frames++; if (t - this.fpsAt > 1000) { st.fps.value = Math.round((this.frames * 1000) / (t - this.fpsAt)); this.frames = 0; this.fpsAt = t; }
  };
  /** The first controller drives the first racer. A second one brings a second person. */
  private claimPad(i: number): boolean {
    const free = input.pads().filter((p) => !Object.values(st.sources.value).includes(`pad${p.index}`));
    if (free.length < 2 || i === free[0]!.index) return false;
    this.addLocal(`pad${i}`); return true;
  }
  private act(id: number, src: input.Source, open: boolean) {
    const s = st.room.value; if (!s) return;
    const k = input.taps(src), first = src === 'any';
    if (input.listen || performance.now() - input.heard < 200) return;
    if (first && k.menu) { st.panel.value = open ? 'none' : 'pause'; return; }
    if (first && open) { navigate(k); return; }
    switch (s.phase) {
      case 'lobby':
        if (first) navigate(k);
        else { const q = st.seatOf(id)!; if (k.left || k.right) this.nextChar(id, k.right ? 1 : -1); if (k.ok) this.send({ t: 'ready', id, on: !q.ready }); if (k.back) this.send({ t: 'unseat', id }); }
        break;
      case 'vote': case 'draft': {
        const n = s.phase === 'vote' ? LEVELS.length : s.draft.length, cols = s.phase === 'vote' ? VOTE_COLS : Math.min(4, n); let c = st.cursors.value[id] ?? 0; const was = c;
        if (k.left) c--; if (k.right) c++; if (k.up) c -= cols; if (k.down) c += cols;
        if (c !== was && c >= 0 && c < n) { st.cursors.value = { ...st.cursors.value, [id]: c }; sfx('tick'); }
        if (k.ok && (input.lastUsed !== 'touch' || !first)) { if (s.phase === 'vote') this.vote(LEVELS[st.cursors.value[id] ?? 0]!.id, id); else this.pickDraft(st.cursors.value[id] ?? 0, id); }
        break;
      }
      case 'build': {
        const c = this.build.get(id); if (!c) break;
        const dx = (k.right ? 1 : 0) - (k.left ? 1 : 0), dy = (k.up ? 1 : 0) - (k.down ? 1 : 0);
        if (dx || dy) this.move(id, c.gx + dx, c.gy + dy, c.o);
        if (k.turn) this.turn(id, 1); if (k.turnBack) this.turn(id, -1); if (k.ok) this.place(id);
        break;
      }
      case 'run': if (k.emote) this.emote(k.emote - 1, id); break;
      case 'score': case 'results': if (first) navigate(k); break;
      default: if (k.emote) this.emote(k.emote - 1, id);
    }
  }
  nextChar(id: number, by: number) {
    const s = st.room.value, q = st.seatOf(id); if (!s || !q) return;
    const used = new Set(s.seats.filter((x) => x.id !== id).map((x) => x.ch)); let ch = q.ch;
    for (let i = 0; i < CHARACTERS.length; i++) { ch = (ch + by + CHARACTERS.length) % CHARACTERS.length; if (!used.has(ch)) break; }
    this.send({ t: 'who', id, ch }); if (id === st.mine.value[0]) st.setSettings({ ch }); sfx('tick');
  }
  private cursors(t: number) {
    const s = st.room.value!, level = levelById(s.level), out: Record<number, { ok: boolean }> = {}; let diff = false;
    for (const [id, c] of this.build) {
      // A bomb needs a part under it, or it would be wasted.
      c.ok = canPlace(level, s.placed, c) && (!isBomb(c.type) || !s.placed.length || blasted(s.placed, c).length > 0);
      out[id] = { ok: c.ok }; if (st.ghosts.value[id]?.ok !== c.ok) diff = true;
      if (c.sentAt && t - c.sentAt > 90) { c.sentAt = 0; this.send({ t: 'cursor', id, gx: c.gx, gy: c.gy, o: c.o }); }
    }
    if (diff || Object.keys(out).length !== Object.keys(st.ghosts.value).length) st.ghosts.value = out;
  }
  private clock(t: number) {
    const s = st.room.value, q = this.session; if (!s || !q) return;
    if (s.phase === 'ready' || s.phase === 'run') {
      const sec = -q.tick() / 60, c = sec > PHASE_TIME.ready - 0.2 ? null : sec > 0 ? Math.ceil(sec) : sec > -0.8 ? 'GO!' : null;
      if (c !== this.count) { this.count = c; st.countdown.value = c; if (c) sfx(c === 'GO!' ? 'go' : 'count'); }
    }
    if (t < this.tenth) return; this.tenth = t + 100;
    st.left.value = s.phase === 'run' ? Math.max(0, Math.ceil((s.endTick - q.tick()) / 60)) : s.ends ? Math.max(0, Math.ceil((s.ends - q.now()) / 1000)) : 0;
    st.ping.value = Math.round(q.rtt);
    if (s.phase === 'run') {
      const l = levelById(s.level), gx = l.goal.x + l.goal.w / 2, sx = l.start.x + l.start.w / 2, full = Math.hypot(gx - sx, l.goal.y - l.start.y), out: Record<number, { p: number; st: number; back: boolean }> = {};
      for (const r of q.racers()) out[r.id] = { p: r.st === ST.DONE ? 1 : Math.max(0, Math.min(0.98, 1 - Math.hypot(gx - r.x, l.goal.y - r.y) / full)), st: r.st, back: false };
      st.progress.value = out;
    }
  }
}
