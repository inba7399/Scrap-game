/** Six real connections play on a real server, each with its own delay. npx tsx tools/online.ts [course] [seconds] [url] */
import { PROTOCOL } from '../shared/const.ts';
import { Planner, botPlace, goalField } from '../shared/bot.ts';
import { levelById } from '../shared/levels.ts';
import type { ClientMsg, InputFrame, ServerMsg } from '../shared/protocol.ts';
import { Rng } from '../shared/rng.ts';
import { ST, World } from '../shared/sim.ts';
import { Session } from '../client/src/net/session.ts';
import type { Link } from '../client/src/net/link.ts';

const [level = 'rustworks', secs = '50', url = 'ws://localhost:8787/ws'] = process.argv.slice(2), LAG = [2, 25, 50, 80, 120, 180], T0 = performance.now(), rng = new Rng(77), IDLE: InputFrame = { mx: 0, my: 0, btn: 0 };
let code = ''; const log = (...a: unknown[]) => console.log(((performance.now() - T0) / 1000).toFixed(1).padStart(5), ...a);
class Bot {
  ses: Session; ws!: WebSocket; down = 0; up = 0; msgs = 0; token = 'bot' + Math.random().toString(36).slice(2); plan: Planner | null = null; path: InputFrame[] = []; from = 0; static turn = 0; key = ''; homes = 0; deaths = 0; acted = ''; errs: string[] = []; worst = 0; private tIn = 0; private tOut = 0;
  constructor(readonly i: number) {
    const link: Link = { local: false, send: (m) => this.out(JSON.stringify(m)), bin: (b) => this.out(b), close: () => this.ws.close() };
    this.ses = new Session(link); this.ses.onEvent = (e, own) => { if (own && e.k === 'done') this.homes++; if (own && e.k === 'die') this.deaths++; }; this.open();
  }
  lag() { return (LAG[this.i]! / 2) * (0.8 + Math.random() * 0.7) + (Math.random() < 0.02 ? LAG[this.i]! : 0); }
  out(d: string | Uint8Array<ArrayBuffer>) { const now = performance.now(); this.tOut = Math.max(this.tOut, now + this.lag()); this.up += d.length; const w = this.ws; setTimeout(() => { if (w.readyState === 1) w.send(d); }, this.tOut - now); }
  open(join = !!code) {
    const w = (this.ws = new WebSocket(url)); w.binaryType = 'arraybuffer'; w.onopen = () => w.send(JSON.stringify({ t: join ? 'join' : 'create', code, v: PROTOCOL, token: this.token, name: 'P' + this.i, ch: this.i } as ClientMsg));
    w.onmessage = (e) => { const now = performance.now(); this.tIn = Math.max(this.tIn, now + this.lag()); this.msgs++; const d = e.data as string | ArrayBuffer; this.down += typeof d === 'string' ? d.length : d.byteLength; setTimeout(() => { if (typeof d === 'string') { const m = JSON.parse(d) as ServerMsg; if (m.t === 'welcome' && !code) code = m.code; if (m.t === 'error') this.errs.push(JSON.stringify(m)); this.ses.message(m); } else this.ses.snap(new Uint8Array(d)); }, this.tIn - now); };
  }
  step(dt: number) {
    const s = this.ses.s, me = this.ses.mine[0]; if (!s || !me) return; const k = `${s.round}${s.phase}`;
    if (s.phase === 'draft' && this.acted !== k && !s.hands[me]) { const slot = s.draft.findIndex((d) => !d.by); if (slot >= 0 && Math.random() < 0.1) this.ses.send({ t: 'draft', id: me, slot }); }
    if (s.phase === 'build' && this.acted !== k && s.hands[me]?.left && Math.random() < 0.1) { const p = botPlace(levelById(s.level), s.placed, s.hands[me]!.type, rng); if (p) this.ses.send({ t: 'place', id: me, ...p }); else this.acted = k; }
    if (this.ses.world && this.key !== this.ses.worldKey) { this.key = this.ses.worldKey; const l = levelById(s.level), w = new World(l, s.placed, s.settings.gadgets), i = s.seats.findIndex((q) => q.id === me); this.path = []; this.plan = new Planner(w, goalField(l, s.placed), w.spawn(me, s.seats[i]!.ch, i, s.seats.length), 3500); }
    const own = this.ses.own.get(me);
    if (this.plan && Bot.turn === this.i) { this.plan.think(3); if (this.plan.done) { this.path = this.plan.path(); this.from = own?.r.tick ?? 0; this.plan = null; } } if (own && s.phase === 'run' && !this.plan && own.r.st === ST.RUN && own.r.tick - this.from > this.path.length + 60 && this.acted !== k + 'g') { this.acted = k + 'g'; this.ses.send({ t: 'giveup', id: me }); }
    this.ses.update(() => (own && !this.plan ? this.path[own.r.tick - this.from] ?? IDLE : IDLE), dt);
  }
}
const all = [new Bot(0)]; while (!code) await new Promise((r) => setTimeout(r, 20)); for (let i = 1; i < 6; i++) all.push(new Bot(i)); log('room', code);
const seventh = new WebSocket(url); setTimeout(() => { seventh.onmessage = (e) => log('a seventh player gets:', String(e.data).slice(0, 80)); seventh.send(JSON.stringify({ t: 'join', code, v: PROTOCOL, token: 'x7', name: 'late', ch: 0 })); }, 900);
setTimeout(() => { all[0]!.ses.send({ t: 'set', s: { level, length: 'short' } }); all.slice(1).forEach((b) => b.ses.send({ t: 'ready', id: b.ses.mine[0]!, on: true })); }, 1100); const go = setInterval(() => { if (all[0]!.ses.s?.phase !== 'lobby') clearInterval(go); else all[0]!.ses.send({ t: 'start' }); }, 600);
const gaps: number[] = []; let phase = '', dropped = false, last = performance.now(), gap = 0;
const timer = setInterval(() => {
  const n = performance.now(), dt = (n - last) / 1000; last = n; gap = Math.max(gap, dt); gaps.push(dt); const busy = all.filter((b) => b.plan); Bot.turn = busy.length ? busy[Math.floor(Math.random() * busy.length)]!.i : -1; all.forEach((b) => b.step(dt)); const s = all[0]!.ses.s; if (!s) return;
  if (s.phase !== phase) { phase = s.phase; log(`round ${s.round} ${phase}`, phase === 'score' ? s.seats.map((q) => `${q.name}:${q.score}`).join(' ') : ''); }
  // The last player loses the line in the middle of a run and comes back
  if (!dropped && s.phase === 'run' && all[0]!.ses.tick() > 150) { dropped = true; const b = all[5]!; b.ws.close(); setTimeout(() => { b.open(true); log('player 5 is back'); }, 900); }
}, 8);
setTimeout(() => {
  clearInterval(timer); const s = all.map((b) => b.ses.s!); gaps.sort((a, b) => a - b); log('this test itself: longest stall', Math.round(gap * 1000), 'ms, 99% under', Math.round(gaps[Math.floor(gaps.length * 0.99)]! * 1000), 'ms');
  for (const b of all) console.log(`P${b.i} lag ${LAG[b.i]} ms  rtt ${Math.round(b.ses.rtt)}  corrections ${b.ses.corrections}  home ${b.homes} dead ${b.deaths}  down ${(b.down / 1024 / +secs).toFixed(1)} KB/s up ${(b.up / 1024 / +secs).toFixed(1)} KB/s  ${b.errs.slice(0, 3).join(' ')}`);
  const same = new Set(s.map((q) => JSON.stringify([q.round, q.seats.map((k) => [k.id, k.score]), q.placed]))).size; const ran = all.filter((b) => b.homes + b.deaths > 0).length; console.log(!ran ? 'FAILED: nobody ran, this test proves nothing' : same === 1 ? `OK (${ran} of 6 finished or crashed): all six see the same scores and course` : `DIFFERENT: ${same} versions (a late message can cause this at the cut-off)`);
  all.forEach((b) => b.ses.send({ t: 'leave' })); setTimeout(() => process.exit(0), 400);
}, +secs * 1000);
