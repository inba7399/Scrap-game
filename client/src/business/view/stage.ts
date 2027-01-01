/** The living board: a printed board lies flat, and on it small people walk, pay, build and go to jail. A picture is made only while something moves. */
import { effect } from '@preact/signals';
import { Box3, Group, InstancedMesh, Matrix4, Quaternion, Vector3, type Mesh, type MeshStandardMaterial, type Object3D } from 'three';
import { JAIL, REST, SIZE, SQUARES } from '../../../../shared/business/board.ts';
import { lasts } from '../../../../shared/business/pace.ts';
import type { BusinessSeat } from '../../../../shared/business/protocol.ts';
import { PLAYER_COLORS, TOKENS, type GameEvent, type GameState, type Step, type Why } from '../../../../shared/business/types.ts';
import { handheld } from '../../device.ts';
import { Pace } from '../../pace.ts';
import { rupees, settings } from '../store.ts';
import type { Avatar, Jail, Mood, TableApi } from './api.ts';
import { rest, rolling, type Die } from './dice.ts';
import { look, paintAmount, paintBoard } from './flat.ts';
import { COS, Layout, SIN, sideOf, type Spot } from './layout.ts';
import { models, setFine } from './models.ts';
import { Plain } from './plain.ts';
import { Look, View, drop, melt } from './scene.ts';

/** Somebody on the board. x and y: where the feet are, in pixels of the board; up: height above it, in units. */
export interface Man {
  readonly id: number; readonly kind: string; readonly color: string; readonly hue: number; readonly node: Group | null; readonly body: Avatar | null; x: number; y: number; up: number; yaw: number; lean: number; size: number; squash: number; alpha: number; steps: number; on: number; lastX: number; lastY: number;
  /** Place in the cage, -1: free. */ cell: number; mood: Mood; moodAt: number; moodTill: number; /** Something else moves this figure right now. */ busy: boolean;
}
/** Something that is being shown: f gets how far it is (0..1) and the milliseconds since it began. end: before the last picture. */
interface Act { t0: number; ms: number; f: (u: number, t: number) => void; end: (() => void) | undefined; ok: () => void; timer: number }
/** A still thing and how it looks from our side: middle and width, lowest and highest point, in units on the screen from where it stands. */
interface Kit { node: Object3D; x: number; w: number; low: number; high: number }
interface Pop { canvas: HTMLCanvasElement; x: number; y: number; w: number; h: number; t0: number; ms: number; rise: number }
const TIERS = { low: [1.25, 3], medium: [1.6, 3], high: [2, 3] } as const; type Tier = keyof typeof TIERS;
/** How tall a figure is, in widths of a space. */ const TALL = 0.98;
/** Ground covered by one step of a figure of size 1. */ const STRIDE = 0.5;
/** Room of the 3D picture around the board, in widths of a space. */ const SIDE = 0.35, OVER = 1.1;
/** Edge of a die, in widths of a space. */ const DIE = 0.84;
/** The cage grows a little when somebody is in it. */ const GROWN = 1.14;
const GOLD = 0xffcf4a, WHITE = 0xffffff, DUST = 0xe9dcc4, SORRY: ReadonlySet<Why> = new Set<Why>(['rent', 'income', 'wealth', 'chance', 'community', 'club', 'rest', 'fine', 'interest', 'bankrupt']);
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), soft = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t); }, bow = (t: number) => (t <= 0 || t >= 1 ? 0 : 4 * t * (1 - t)), out = (t: number) => 1 - (1 - clamp(t)) ** 3, over = (t: number) => { t = clamp(t) - 1; return 1 + t * t * (2.4 * t + 1.4); };
/** Even speed with a soft start and stop. */ const glide = (t: number, a = 0.1) => { t = clamp(t); const v = 1 / (1 - a); return t < a ? (v * t * t) / (2 * a) : t > 1 - a ? 1 - (v * (1 - t) ** 2) / (2 * a) : v * (t - a / 2); };
const turnTo = (a: number, b: number, k: number) => { const d = ((b - a + Math.PI * 5) % (Math.PI * 2)) - Math.PI; return a + d * k; };
const hex = (c: string) => parseInt(c.slice(1), 16), P: Spot = { x: 0, y: 0 }, Q: Spot = { x: 0, y: 0 }, V = new Vector3(), W = new Vector3(), M = new Matrix4(), R = new Quaternion(), ONE = new Vector3(), X = new Vector3(1, 0, 0), BOX = new Box3(), COINS = 14;
/** Random numbers that stay the same: confetti and coins fly a little differently, but need no memory. */ const some = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

export class Stage implements TableApi {
  readonly element = document.createElement('div'); onPick: ((square: number) => void) | null = null; onHop: (() => void) | null = null;
  private readonly board = document.createElement('div'); private readonly paper = document.createElement('canvas'); private readonly air = document.createElement('canvas'); private readonly words = document.createElement('div');
  private l: Layout | null = null; private s: GameState | null = null; private seats: readonly BusinessSeat[] = []; private view: View | null = null; private plain: Plain | null = null; private painted = '';
  private readonly men = new Map<number, Man>(); private readonly dice: [Die, Die] = [{ x: 0, y: 0.5, z: 0, q: new Quaternion() }, { x: 0, y: 0.5, z: 0, q: new Quaternion() }]; private dieNodes: Object3D[] = []; private diceShown = false; /** The numbers the flat dice show. */ private readonly face: [number, number] = [1, 1];
  private coins: InstancedMesh | null = null; private coinCount = 0; private readonly coinAt = new Float32Array(COINS * 3);
  private things: Mesh[] = []; private blocks: number[] = []; private town: Mesh[] = []; private townKey = ''; private jail: Jail | null = null; private readonly cage = { x: 0, y: 0, k: 1, w: 1, d: 1, shake: 0, /** Size when empty, and how much it has grown because somebody is in there. */ k0: 1, grow: 1, front: 0, open: false }; private readonly kit = new Map<string, Kit>(); private raising = -1;
  private acts: Act[] = []; private pops: Pop[] = []; private waits: { ok: () => void; timer: number }[] = []; private marks: readonly number[] = []; private markColor = GOLD;
  private time = 0; private dt = 16; private last = 0; private raf = 0; private moving = false; private readonly pace = new Pace(); private tier: Tier = 'high'; private late = 0; private counted = 0; private flat = 0;
  /** For the lab: time stands still and goes on only with `step`. */ frozen = false;

  constructor() {
    const { element: e, board, paper, air, words } = this; e.style.cssText = 'position:relative;width:100%;height:100%;isolation:isolate;touch-action:manipulation;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent'; e.setAttribute('role', 'img'); e.setAttribute('aria-label', 'Business Game board');
    board.style.cssText = 'position:absolute'; paper.style.cssText = 'position:absolute;left:0;top:0;border-radius:3%;box-shadow:0 .2em .7em #03183a99'; air.style.cssText = 'position:absolute;pointer-events:none'; words.style.cssText = 'position:absolute;inset:0;pointer-events:none'; board.append(paper, air, words); e.append(board);
    e.addEventListener('click', (q) => { const r = e.getBoundingClientRect(), i = this.l && r.width ? this.l.hit(((q.clientX - r.left) * e.clientWidth) / r.width, ((q.clientY - r.top) * e.clientHeight) / r.height) : -1; if (i >= 0) this.onPick?.(i); });
  }

  /* ---------- start, size, settings ---------- */
  async start(progress: (f: number) => void) {
    try { this.view = new View(this.air, () => this.blink()); } catch (e) { console.warn('no 3D here:', e); this.plain = new Plain(this.air); } progress(0.3);
    if (this.view) { await new Promise((r) => setTimeout(r)); this.furnish(this.view); } progress(0.9);
    new ResizeObserver(() => this.resize()).observe(this.element); addEventListener('resize', () => this.resize()); document.addEventListener('visibilitychange', () => { if (document.hidden) this.rush(); else this.wake(); });
    let lang = settings.peek().lang; effect(() => { const q = settings.value, auto = q.quality === 'auto'; this.pace.fps = handheld ? Math.min(this.pace.limit, q.rate === 'full' ? Infinity : Number(q.rate)) : Infinity; const tier: Tier = auto ? (this.measured ?? 'high') : (q.quality as Tier); if (tier !== this.tier) { this.tier = tier; this.scale(); } if (q.lang !== lang) { lang = q.lang; this.paint(true); this.build(); this.wake(); } });
    this.resize(); progress(1);
  }
  /** Phones take the graphics away now and then. Until they come back the flat markers stand in, on a canvas of their own. */
  private blink() { const lost = !!this.view?.lost; this.air.style.visibility = lost ? 'hidden' : ''; this.plain?.canvas.remove(); this.plain = null; if (lost) { const c = document.createElement('canvas'); c.style.cssText = this.air.style.cssText; c.style.visibility = ''; this.board.insertBefore(c, this.words); this.plain = new Plain(c); } this.scale(); }
  private measured: Tier | null = null;
  /** What stands on the board for ever, dice and coins. */
  private furnish(v: View) {
    if (handheld) setFine(0.75); // nobody sees the difference at the size of a thumb nail
    const jail = (this.jail = models.jail()); jail.door(0); this.measure('jail', jail.node); v.casts(jail.node); v.scene.add(jail.node); const b = BOX.setFromObject(jail.node).getSize(V); this.cage.w = b.x; this.cage.d = b.z;
    for (const kind of ['club', 'rest', 'salary', 'gift', 'moneybag', 'bill', 'question'] as const) this.measure(kind, models.thing(kind));
    this.dieNodes = [models.die(), models.die()]; for (const d of this.dieNodes) { d.visible = false; d.scale.setScalar(DIE); v.scene.add(d); }
    const [coin] = melt([models.coin()]); this.coins = new InstancedMesh(coin!.geometry, coin!.material, COINS); this.coins.frustumCulled = false; this.coins.visible = false; v.scene.add(this.coins);
  }
  private measure(key: string, node: Object3D) {
    const q: Kit = { node, x: 0, w: 0, low: 1e9, high: -1e9 }; let a = 1e9, b = -1e9; node.updateMatrixWorld(true);
    node.traverse((o) => { const g = (o as Mesh).geometry?.getAttribute('position'); if (g) for (let i = 0; i < g.count; i++) { V.fromBufferAttribute(g, i).applyMatrix4(o.matrixWorld); const y = V.y * COS - V.z * SIN; a = Math.min(a, V.x); b = Math.max(b, V.x); q.low = Math.min(q.low, y); q.high = Math.max(q.high, y); } }); q.x = (a + b) / 2; q.w = b - a; this.kit.set(key, q); return q;
  }
  private resize() {
    const w = this.element.clientWidth, h = this.element.clientHeight, dpr = Math.min(3, globalThis.devicePixelRatio || 1), old = this.l; if (w < 40 || h < 40 || (old && old.width === w && old.height === h && old.dpr === dpr)) return;
    const l = (this.l = new Layout(w, h, dpr)), c = l.c; Object.assign(this.board.style, { left: `${l.x}px`, top: `${l.y}px`, width: `${l.w}px`, height: `${l.h}px`, fontSize: `${c * 0.4}px` }); Object.assign(this.air.style, { left: `${-SIDE * c}px`, top: `${-OVER * c}px` });
    this.paint(true); this.scale();
    if (this.view) { this.stand(this.view); this.townKey = ''; this.build(); }
    // A figure on its way finds its place again by itself; the others stand there at once.
    for (const m of this.men.values()) if (old) { m.x *= l.w / old.w; m.y *= l.h / old.h; m.lastX = m.x; m.lastY = m.y; } this.home(true); this.lay(); this.wake();
  }
  private scale() { const l = this.l, [most, shade] = TIERS[this.tier], dpr = Math.min(most, globalThis.devicePixelRatio || 1); if (!l) return; if (this.view) this.view.size(l, SIDE * l.c, OVER * l.c, SIDE * l.c, dpr, dpr > 1.3 ? shade : 2); this.plain?.size(l, SIDE * l.c, OVER * l.c, SIDE * l.c, l.dpr); this.wake(); }
  /** Puts a figure so that it fills a place on the board: middle of its front line, width and height on the screen. */
  private fit(q: Kit, x: number, front: number, w: number, h: number, most = 9) { const c = this.l!.c, k = Math.min(most, w / (q.w * c), h / ((q.high - q.low) * c)); return { k, x: this.view!.gx(x) - q.x * k, z: this.view!.gz(front) + (q.low * k) / SIN }; }
  /** The things on the corners and on the spaces nobody can buy. */
  private stand(v: View) {
    const l = this.l!, c = l.c, list: Object3D[] = [], root = new Group(); drop(this.things); this.blocks = [];
    const put = (i: number, kind: string, x: number, y: number, w: number, h: number) => { const q = this.kit.get(kind)!, f = this.fit(q, x, y, w, h), o = q.node.clone(); o.position.set(f.x, 0, f.z); o.scale.setScalar(f.k); root.add(o); list.push(o); block(o, this.blocks); };
    for (const [i, kind] of [[18, 'club'], [27, 'rest'], [0, 'salary']] as const) { const b = l.boxes[i]!, low = b.y + b.h - c * 0.62; put(i, kind, b.x + b.w / 2, low - c * 0.08, c * 1.02, low - b.y - c * 0.3); }
    for (const q of SQUARES) { const kind = ({ chance: 'question', community: 'gift', income: 'bill', wealth: 'moneybag' } as Record<string, string>)[q.kind]; if (!kind) continue; const p = l.sign(q.i); put(q.i, kind, p.x, p.y, p.w, p.h); }
    this.things = melt(list); for (const m of this.things) v.scene.add(m);
    const j = l.boxes[JAIL]!, cage = this.cage, front = j.y + j.h - 0.46 * c, f = this.fit(this.kit.get('jail')!, j.x + j.w / 2, front, j.w - c * 0.12, front - j.y - c * 0.04); cage.k0 = f.k; cage.front = front; this.fence(true);
  }
  /** The cage grows when somebody is in it, so that one sees who: to the right and upwards, its front stays. */
  private fence(now = false): boolean {
    const v = this.view, l = this.l, g = this.cage, jail = this.jail; if (!v || !l || !jail) return false; let want = g.open ? GROWN : 1; if (this.s) for (const p of this.s.players) if (p.jailed && !p.out) want = GROWN; const d = want - g.grow; if (!d && !now) return false; g.grow = now || Math.abs(d) < 0.004 ? want : g.grow + d * Math.min(1, this.dt / 110);
    const q = this.kit.get('jail')!, j = l.boxes[JAIL]!, k = (g.k = g.k0 * g.grow), w = q.w * k * l.c; g.x = Math.max(j.x + j.w / 2, w / 2 - l.c * 0.04); const z = v.gz(g.front) + (q.low * k) / SIN; g.y = v.py(z); jail.node.scale.setScalar(k); jail.node.position.set(v.gx(g.x), 0, z); v.stale = true; return true;
  }
  /** All buildings in one piece. */
  private build() {
    const v = this.view, s = this.s, l = this.l; if (!v || !l) return; const key = (s?.deeds.map((d, i) => (d && d.houses > 0 && i !== this.raising ? `${i}${d.houses}${d.owner}` : '')).join() ?? '') + this.raising + settings.peek().lang; if (key === this.townKey) return; this.townKey = key; drop(this.town); const list: Object3D[] = [], blocks = [...this.blocks];
    s?.deeds.forEach((d, i) => { if (!d || d.houses < 1 || i === this.raising) return; const o = this.house(i, d.houses, d.owner).node.clone(); list.push(o); block(o, blocks); }); this.town = list.length ? melt(list) : []; for (const m of this.town) v.scene.add(m); v.stands(blocks);
  }
  /** A building, put on its space. */
  private house(i: number, houses: number, owner: number) {
    const level = clamp(houses, 1, 4) as 1 | 2 | 3 | 4, tint = PLAYER_COLORS[(Math.max(1, owner) - 1) % 4]!, key = `${level}${tint}`; let q = this.kit.get(key); if (!q) { const b = models.building(level, tint); b.rise(1); q = this.measure(key, b.node); b.node.position.set(0, 0, 0); }
    const p = this.l!.plot(i), f = this.fit(q, p.x, p.y, p.w, p.h, [0.98, 0.98, 0.98, 1.1][level - 1]!); q.node.position.set(f.x, 0, f.z); q.node.scale.setScalar(f.k); q.node.updateMatrixWorld(true); return { node: q.node, ...f };
  }
  private paint(all = false) {
    const l = this.l, lang = settings.peek().lang, key = look(this.s?.deeds, lang); if (!l || (!all && key === this.painted)) return; this.painted = key; paintBoard(this.paper, l, this.s?.deeds, lang);
  }

  /* ---------- state ---------- */
  set(s: GameState | null, seats: readonly BusinessSeat[]) { this.stop(); this.seats = seats; this.apply(s); this.fence(true); this.home(true); this.wake(); }
  /** Everything that is being shown ends here and now, and nothing of it stays. */
  private stop() {
    const { acts, waits } = this; this.acts = []; this.waits = []; for (const p of this.pops) p.canvas.remove(); this.pops = []; this.coinCount = 0; this.raising = -1; this.cage.shake = 0; this.cage.open = false; this.jail?.door(0);
    for (const n of this.risers) n.removeFromParent(); this.risers = []; for (const m of this.men.values()) { m.busy = false; m.up = m.lean = 0; m.squash = 1; m.yaw = 0; m.on = m.steps = 0; this.feel(m, 'stand', 0); } for (const a of acts) { clearTimeout(a.timer); a.ok(); } for (const w of waits) { clearTimeout(w.timer); w.ok(); }
  }
  private risers: Object3D[] = [];
  /** The board says what this state says; figures walk to their new places by themselves. */
  private apply(s: GameState | null) {
    this.s = s; this.paint(); this.build(); const here = s?.players.filter((p) => !p.out) ?? [];
    for (const m of [...this.men.values()]) { const p = here.find((q) => q.id === m.id); if (!p || this.kindOf(p.id, p.token) !== m.kind) { m.node?.removeFromParent(); this.men.delete(m.id); } }
    for (const p of here) if (!this.men.has(p.id)) {
      const kind = this.kindOf(p.id, p.token), color = PLAYER_COLORS[(p.id - 1) % 4]!, body = this.view ? models.avatar(kind, color) : null; if (body) this.view!.scene.add(body.node);
      const m: Man = { id: p.id, kind, color, hue: hex(color), node: body?.node ?? null, body, x: 0, y: 0, up: 0, yaw: 0, lean: 0, size: 1, squash: 1, alpha: 1, steps: 0, on: 0, lastX: 0, lastY: 0, cell: -1, mood: 'stand', moodAt: 0, moodTill: 0, busy: false }; this.men.set(p.id, m); this.spot(m, P); m.x = m.lastX = P.x; m.y = m.lastY = P.y;
    }
    this.cells();
    this.diceShown = !!s && (s.round > 0 || Object.keys(s.order).length > 0); this.lay(); this.wake();
  }
  private kindOf(id: number, token: number) { return TOKENS[this.seats.find((q) => q.id === id)?.token ?? token]?.id ?? 'boy'; }
  /** The dice lie still. */
  private lay() { const v = this.view, l = this.l, s = this.s; if (!l || !s || !this.diceShown) return; for (const k of [0, 1] as const) { this.face[k] = clamp(s.dice[k], 1, 6); rest(k, this.face[k], this.dice[k]); if (v) { this.diePlace(k, P); this.dice[k].x = v.gx(P.x); this.dice[k].z = v.gz(P.y); } } }
  private diePlace(k: number, o: Spot) { const l = this.l!; o.x = l.inner.x + l.inner.w / 2 + (k ? 0.62 : -0.62) * l.c; o.y = l.inner.y + l.inner.h * 0.27 + (k ? -0.06 : 0.06) * l.c; }
  /** Everybody keeps the place in the cage they got; whoever comes takes the first free one. */
  private cells() { const l = this.men; for (const m of l.values()) if (!this.inJail(m.id)) m.cell = -1; for (const m of l.values()) if (m.cell < 0 && this.inJail(m.id)) for (let k = 0; k < 4; k++) { let taken = false; for (const q of l.values()) if (q.cell === k) taken = true; if (!taken) { m.cell = k; break; } } }
  /** Where a figure belongs. */
  private spot(m: Man, o: Spot) {
    const s = this.s, l = this.l; if (!s || !l) return; const p = s.players.find((q) => q.id === m.id); if (!p) return; let k = 0, n = 0; for (const q of s.players) if (!q.out && q.at === p.at && q.jailed === p.jailed) { if (q.id === p.id) k = n; n++; }
    if (p.jailed && this.jail) { const q = this.jail.place(Math.max(0, m.cell)), g = this.cage; o.x = g.x + q.x * g.k * l.c; o.y = g.y + q.z * g.k * l.c * SIN; } else if (p.jailed) { const b = l.boxes[JAIL]!; o.x = b.x + b.w * (0.3 + k * 0.2); o.y = b.y + b.h * 0.6; } else l.stand(p.at, k, n, o);
  }
  private sizeOf(m: Man) { return this.inJail(m.id) && this.jail ? this.cage.k * this.jail.scale : (TALL * (this.alone(m) ? 1 : 0.86)) / ((m.body?.height ?? 1.15) * COS + 0.1); }
  /** Three and more on one space are a little smaller. */ private alone(m: Man) { const l = this.s?.players, at = l?.find((q) => q.id === m.id)?.at; let n = 0; if (l) for (const q of l) if (!q.out && !q.jailed && q.at === at) n++; return n < 3; }
  private inJail(id: number) { return !!this.s?.players.find((q) => q.id === id)?.jailed; }
  /** now: everybody stands at once where they belong. Otherwise they walk a little; gives back whether somebody is still on the way. */
  private home(now: boolean): boolean {
    let busy = false; const l = this.l; if (!l) return false;
    for (const m of this.men.values()) {
      if (m.busy) continue; this.spot(m, P); const size = this.sizeOf(m); if (now || this.inJail(m.id)) { m.x = m.lastX = P.x; m.y = m.lastY = P.y; m.size = size; m.yaw = 0; continue; }
      const dx = P.x - m.x, dy = P.y - m.y, d = Math.hypot(dx, dy), go = Math.min(d, (l.c * 2.6 * this.dt) / 1000); if (d > 0.2) { m.x += (dx / d) * go; m.y += (dy / d) * go; busy = true; } else { m.x = P.x; m.y = P.y; } m.size += (size - m.size) * Math.min(1, this.dt / 90); if (Math.abs(size - m.size) > 0.004) busy = true; else m.size = size;
    }
    return busy;
  }
  private feel(m: Man | undefined, mood: Mood, ms: number) { if (!m) return; m.mood = mood; m.moodAt = this.time; m.moodTill = this.time + ms; }

  /* ---------- time ---------- */
  private run(ms: number, f: (u: number, t: number) => void, end?: () => void): Promise<void> {
    return new Promise((ok) => { const a: Act = { t0: this.time, ms: Math.max(1, ms), f, end, ok, timer: 0 }; this.acts.push(a); this.wake(); if (!this.frozen) a.timer = setTimeout(() => { if (this.acts.includes(a)) this.rush(); }, ms + 900) as unknown as number; });
  }
  private sleep(ms: number): Promise<void> { return new Promise((ok) => { if (ms <= 0) return ok(); const w = { ok, timer: setTimeout(() => { this.waits = this.waits.filter((q) => q !== w); ok(); }, ms) as unknown as number }; this.waits.push(w); }); }
  /** Nobody looks, or no pictures come: whatever is going on is over. */
  private rush() { const l = this.acts; this.acts = []; for (const a of l) { clearTimeout(a.timer); a.f(1, a.ms); a.end?.(); } for (const p of this.pops) p.canvas.remove(); this.pops = []; for (const w of this.waits) { clearTimeout(w.timer); w.ok(); } this.waits = []; this.home(true); for (const a of l) a.ok(); this.wake(); }
  private wake() { if (!this.raf && !this.frozen && this.l && !document.hidden) { if (!this.moving) this.last = 0; this.raf = requestAnimationFrame(this.tick); } }
  private readonly tick = (t: number) => {
    this.raf = 0; if (!this.pace.due(t)) { this.raf = requestAnimationFrame(this.tick); return; } const gap = this.last ? t - this.last : 16; this.last = t; this.frame(Math.min(gap, 400)); if (this.moving) { this.raf = requestAnimationFrame(this.tick); this.judge(gap); } else this.late = this.counted = 0;
  };
  /** Measures while something moves: a phone that cannot keep up draws less often first, then less finely. */
  private judge(gap: number) {
    if (settings.peek().quality !== 'auto' || this.measured === 'low') return; if (++this.counted > 4 && gap > this.pace.late * 1000) this.late++; if (this.counted < 50) return;
    if (this.late > 20) { if (handheld && this.pace.ease()) this.pace.fps = Math.min(this.pace.fps, 60); else { this.measured = this.tier === 'high' ? 'medium' : 'low'; this.tier = this.measured; this.scale(); } } this.late = this.counted = 0;
  }
  /** For the lab: so many milliseconds later. */
  step(ms: number) { for (let left = ms; left > 0; left -= 16) this.frame(Math.min(16, left)); }
  private frame(dt: number) {
    const l = this.l; if (!l) return; this.time += dt; this.dt = dt; const v = this.view; v?.begin(); let busy = false;
    const acts = this.acts; for (let i = 0; i < acts.length && acts === this.acts; i++) { const a = acts[i]!, t = this.time - a.t0, u = Math.min(1, t / a.ms); a.f(u, Math.min(t, a.ms)); if (u >= 1) { acts.splice(i--, 1); clearTimeout(a.timer); a.end?.(); a.ok(); } }
    busy = this.fence() || busy; busy = this.home(false) || busy; for (const m of this.men.values()) busy = this.pose(m) || busy; this.lights(); this.speak();
    if (v && !v.lost) { this.place(v); v.draw(); } else { this.flat++; this.plain?.draw(this.men.values(), this.diceShown ? this.face : NONE, this.s, this.coinAt, this.coinCount); } this.moving = busy || this.acts.length > 0 || this.pops.length > 0;
  }
  /** Legs, face and direction of a figure follow from what it did since the last picture. */
  private pose(m: Man): boolean {
    const c = this.l!.c, dx = (m.x - m.lastX) / c, dy = (m.y - m.lastY) / c, d = Math.hypot(dx, dy * 1.25), t = this.time, walks = d > 0.0005 && m.up === 0; m.lastX = m.x; m.lastY = m.y; m.on += ((walks ? 1 : 0) - m.on) * Math.min(1, this.dt / 70); if (walks) m.steps += d / (STRIDE * m.size); else { m.steps += (Math.round(m.steps) - m.steps) * Math.min(1, this.dt / 60); if (m.on < 0.03) { m.on = 0; m.steps = 0; } }
    const face = walks || (m.up > 0 && d > 0.0005) ? Math.atan2(dx, dy / SIN) : m.busy && m.on > 0.3 ? m.yaw : 0; m.yaw = turnTo(m.yaw, face, Math.min(1, this.dt / 75)); if (Math.abs(turnTo(0, m.yaw, 1)) < 0.01 && !walks) m.yaw = 0;
    if (m.mood !== 'stand' && t > m.moodTill) m.mood = 'stand'; const calm = m.mood === 'stand'; if (m.body) { if (m.on > 0) m.body.walk(m.steps, m.on); else if (calm) m.body.mood(this.inJail(m.id) && !m.busy ? 'jail' : 'stand', 0); else m.body.mood(m.mood, (t - m.moodAt) / 1000); } return m.on > 0 || m.yaw !== 0 || !calm;
  }
  /** Everything into its place in the 3D picture. */
  private place(v: View) {
    for (const m of this.men.values()) { const n = m.node!, k = m.size, x = v.gx(m.x), z = v.gz(m.y); n.position.set(x, m.up, z); n.rotation.set(0, m.yaw, m.lean, 'ZYX'); n.scale.set(k / Math.sqrt(m.squash), k * m.squash, k / Math.sqrt(m.squash)); if (m.alpha <= 0.02) { n.visible = false; continue; } const low = 1 - Math.min(1, Math.abs(m.lean) / 1.5) * 0.7, wide = m.kind === 'auto' || m.kind === 'elephant' ? 1.45 : 1; const side = -Math.sin(m.lean) * k; v.ball(x + side * 0.3, m.up + 0.3 * k * low, z, 0.17 * k * wide, 0.3 * k * low, 0.15 * k * wide * m.alpha); v.ball(x + side * 0.75, m.up + 0.8 * k * low, z, 0.27 * k, 0.27 * k * low, 0.25 * k * m.alpha); }
    for (const k of [0, 1] as const) { const n = this.dieNodes[k]!, d = this.dice[k]; n.visible = this.diceShown; if (!this.diceShown) continue; n.position.set(d.x, d.y * DIE, d.z); n.quaternion.copy(d.q); v.ball(d.x, d.y * DIE, d.z, 0.56 * DIE, 0.5 * DIE, 0.56 * DIE); }
    const coins = this.coins!; coins.visible = this.coinCount > 0; coins.count = this.coinCount; if (this.coinCount) coins.instanceMatrix.needsUpdate = true; const g = this.cage, j = this.jail!.node; j.position.x = v.gx(g.x) + g.shake;
  }
  /** What shines on the ground all the time: whose turn it is, and what is marked. */
  private lights() {
    const v = this.view, s = this.s, l = this.l!; if (!v) return; for (const i of this.marks) { const b = l.boxes[i]; if (b) { this.onSpace(i, this.markColor, 0.3, Look.fill, 1); this.onSpace(i, this.markColor, 1, Look.edge, 1); } }
    const m = s && s.phase !== 'over' ? this.men.get(s.turn) : undefined; if (m && !m.busy && m.lean === 0) { const r = (this.inJail(m.id) ? 0.28 : 0.36) * l.c; v.ground(m.x, m.y, r, r * 0.62, m.hue, 0.28, Look.disc, 1); v.ground(m.x, m.y, r, r * 0.62, m.hue, 0.95, Look.ring, 0.1); }
  }
  private onSpace(i: number, color: number, alpha: number, what: Look, far = 1) { const b = this.l!.boxes[i]!, w = b.w / 2, h = b.h / 2; this.view?.ground(b.x + w, b.y + h, w, h, color, alpha, what, w / h, far, 0.08); }
  /** The big amounts. */
  private speak() {
    for (let i = this.pops.length - 1; i >= 0; i--) { const p = this.pops[i]!, t = (this.time - p.t0) / p.ms; if (t >= 1) { p.canvas.remove(); this.pops.splice(i, 1); continue; } if (t < 0) { p.canvas.style.opacity = '0'; continue; } const k = 0.3 + 0.7 * over(t / 0.14), y = p.y - p.rise * out(t / 0.8); p.canvas.style.opacity = String(Math.min(1, t * 20, (1 - t) * 4.5)); p.canvas.style.transform = `translate3d(${p.x - p.w / 2}px,${y - p.h / 2}px,0) scale(${k})`; }
  }
  /** A big amount at a figure: over it where there is room, towards the middle at the upper edge and at the sides. */
  private say(m: Man, amount: number, good: boolean, wait: number, ms: number, k = 1) {
    const l = this.l!, c = l.c, canvas = document.createElement('canvas'), { w, h } = paintAmount(canvas, `${good ? '+' : '-'}${rupees(amount)}`, c * 0.74 * k, l.dpr, good), tall = TALL * c; canvas.style.cssText += ';position:absolute;left:0;top:0;opacity:0;will-change:transform,opacity'; this.words.append(canvas);
    const at = this.s?.players.find((q) => q.id === m.id)?.at ?? 0, edge = sideOf(at), top = edge === 'top' || at === REST, side = top ? 0 : edge === 'left' ? 1 : edge === 'right' || !at ? -1 : 0; let y = top ? m.y + h * 0.95 : m.y - tall - h * 0.3, x = m.x + (side ? side * (w / 2 + c * 0.15) : 0); if (side) y = m.y - tall * 0.72; x = clamp(x, w / 2 + 2, l.w - w / 2 - 2); for (const p of this.pops) if (Math.abs(p.x - x) < (p.w + w) / 2 && Math.abs(p.y - y) < h * 0.8 && this.time + wait < p.t0 + p.ms * 0.8) y += top ? h * 0.8 : -h * 0.8;
    this.pops.push({ canvas, x, y: Math.max(h * 0.2, y), w, h, t0: this.time + wait, ms, rise: c * (top ? 0.3 : 0.5) });
  }

  /* ---------- what happens ---------- */
  mark(squares: readonly number[], color?: string) { const c = color ? hex(color) : GOLD; if (c === this.markColor && squares.length === this.marks.length && squares.every((q, i) => q === this.marks[i])) return; this.marks = [...squares]; this.markColor = c; this.wake(); }
  async play(step: Step, seats: readonly BusinessSeat[], speed: number): Promise<void> {
    this.seats = seats; const { e, s } = step; if (speed >= 3 || document.hidden || !this.l || !this.s) { this.set(s, seats); if (speed >= 3 && e.k === 'card' && !document.hidden) await this.sleep(900); return; }
    const k = speed >= 2 ? 0.5 : 1; await this.show(e, s, lasts(e) * k, k);
  }
  private show(e: GameEvent, s: GameState, ms: number, k: number): Promise<void> {
    const done = () => this.apply(s), man = (id: number) => this.men.get(id);
    switch (e.k) {
      case 'move': return e.straight || !e.steps ? this.hop(e, s, ms) : this.walk(e, s, ms);
      case 'dice': return this.roll(e, ms, done);
      case 'pay': return this.pay(e, ms, k, done);
      case 'jail': case 'free': return this.door(e.id, e.k === 'jail', s, ms);
      case 'build': case 'unbuild': return this.raise(e.deed, e.houses, s, ms);
      case 'deed': {
        const m = man(e.to) ?? man(e.from), color = e.to ? hex(PLAYER_COLORS[(e.to - 1) % 4]!) : WHITE, i = e.deed; if (e.to && e.why !== 'trade') this.feel(m, 'happy', ms * 1.1);
        return this.run(ms, (u) => { if (u >= 1) return; this.onSpace(i, color, (e.to ? 0.45 : 0.7) * (1 - soft((u - 0.6) / 0.4)), Look.fill, out(u / 0.75)); this.onSpace(i, color, Math.min(1, u * 3), Look.edge, 1 + bow(u)); this.onSpace(i, WHITE, 0.55 * (1 - u) ** 2, Look.fill, out(u / 0.5)); this.stars(i, u, color); }, done);
      }
      case 'mortgage': { this.apply(s); return this.run(ms, (u) => { this.onSpace(e.deed, e.on ? 0x8894a3 : GOLD, 0.6 * (1 - u), Look.fill, out(u * 1.4)); this.onSpace(e.deed, e.on ? 0x8894a3 : GOLD, 1 - u, Look.edge, 2); }); }
      case 'card': {
        // The space where somebody stands shines, and stars fly up from it; the card itself belongs to the screens.
        const at = s.players.find((p) => p.id === e.id)?.at ?? -1, b = this.l!.boxes[at]; if (b) void this.run(Math.min(ms, 1000), (u) => { this.onSpace(at, GOLD, soft((1 - u) * 2) * 0.55, Look.fill, 1); this.onSpace(at, GOLD, soft((1 - u) * 2), Look.edge, 2); if (this.view) for (let i = 0; i < 10; i++) { const a = some(i) * 6.3, r = out(u) * (0.7 + some(i + 20)) * this.l!.c; this.view.spark(this.view.gx(b.x + b.w / 2 + Math.cos(a) * (b.w * 0.4 + r)), 0.3, this.view.gz(b.y + b.h / 2 + Math.sin(a) * (b.h * 0.4 + r)), 0.16, 0.16, a, GOLD, bow(u), Look.star, 0, 0, 0.5); } }); return this.sleep(ms).then(done);
      }
      case 'turn': { this.apply(s); const m = man(e.id); return this.run(ms, (u) => { if (!m || this.inJail(m.id)) return; m.up = bow(u / 0.6) * 0.3; m.squash = 1 + bow((u - 0.6) / 0.3) * -0.1; if (u >= 1) { m.up = 0; m.squash = 1; } this.ring(m, u, m.hue); }); }
      case 'first': { const m = man(e.id); this.feel(m, 'happy', ms * 0.9); return this.run(ms, (u) => { if (m) { this.ring(m, (u * 2) % 1, m.hue); this.ring(m, u, GOLD); } }, done); }
      case 'bid': { const m = man(e.id); return this.run(ms, (u) => { if (m && !this.inJail(m.id)) { m.up = u < 1 ? bow(u) * 0.22 : 0; this.ring(m, u, m.hue); } }, done); }
      case 'fold': { this.feel(man(e.id), 'sad', ms * 2); return this.run(ms, () => { /* sad for a moment */ }, done); }
      case 'auction': case 'unsold': case 'offer4': { const color = e.k === 'unsold' ? 0x8894a3 : GOLD; return this.run(ms, (u) => { const p = bow((u * (e.k === 'auction' ? 2 : 1)) % 1); this.onSpace(e.deed, color, 0.4 * p, Look.fill); this.onSpace(e.deed, color, p, Look.edge, 2); }, done); }
      case 'offer': case 'answer': { const o = e.offer, list = [...o.give, ...o.get]; if (e.k === 'answer' && !e.back) for (const id of [o.from, o.to]) this.feel(man(id), e.yes ? 'happy' : 'sad', e.yes ? 900 : id === o.from ? 900 : 0); const color = e.k === 'answer' && !e.yes ? 0x8894a3 : GOLD; return this.run(ms, (u) => { for (const i of list) this.onSpace(i, color, bow(u), Look.edge, 2); const a = man(o.from), b = man(o.to); if (a) this.ring(a, u, a.hue); if (b) this.ring(b, u, b.hue); }, done); }
      case 'debt': { const m = man(e.id); this.feel(m, 'sad', 1400); return this.run(ms, (u) => { if (m) this.ring(m, u, 0xe24a43); }, done); }
      case 'bankrupt': return this.fall(e.id, ms, done);
      case 'over': { this.apply(s); const m = man(e.id); this.feel(m, 'happy', 3600 * k); void this.run(3600 * k, (_u, t) => this.confetti(t / k / 1000)); return this.run(ms, (u) => { if (m) this.ring(m, (u * 3) % 1, GOLD); }); }
      default: return this.run(ms, () => { /* nothing to see */ }, done);
    }
  }
  /** A ring that runs outwards from a figure. */
  private ring(m: Man, u: number, color: number) { const c = this.l!.c, r = (0.3 + out(u) * 0.6) * c; this.view?.ground(m.x, m.y, r, r * 0.72, color, (1 - u) * 0.9, Look.ring, 0.05 + 0.1 * (1 - u)); }
  private stars(i: number, u: number, color: number) { const v = this.view, b = this.l!.boxes[i]!; if (v) for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.28 + i, r = 0.25 + out(u) * 0.75; v.spark(v.gx(b.x + b.w / 2 + Math.cos(a) * r * b.w * 0.7), 0.05 + bow(u) * 0.4, v.gz(b.y + b.h / 2 + Math.sin(a) * r * b.h * 0.7), 0.15, 0.15, a + u * 2, k % 2 ? GOLD : color, (1 - u) * Math.min(1, u * 8), Look.star, 0, 0, 0.4); } }

  private walk(e: Extract<GameEvent, { k: 'move' }>, s: GameState, ms: number) {
    const m = this.men.get(e.id), l0 = this.l!, n = Math.abs(e.steps), dir = Math.sign(e.steps), x0 = m ? m.x / l0.w : 0, y0 = m ? m.y / l0.h : 0; if (m) m.busy = true; this.s = { ...s, deeds: this.s!.deeds };
    // Others on the way (counted in steps from the start): walk round them.
    const others: number[] = []; for (const p of s.players) if (!p.out && !p.jailed && p.id !== e.id) { const k = (((p.at - e.from) * dir) % SIZE + SIZE) % SIZE; if (k > 0 && k < n) others.push(k); } const lead = Math.min(110, ms * 0.1); let told = 0;
    return this.run(ms, (u, t) => {
      const l = this.l!, f = glide((t - lead) / (ms - lead * 1.6), Math.min(0.3, 0.55 / n)) * n; if (!m) return; let aside = 0; for (let i = 0; i < others.length; i++) aside = Math.max(aside, soft(1.7 - Math.abs(f - others[i]!) * 1.4)); l.lane(e.from + dir * f, aside, P); const a = 1 - soft(f / 0.8), b = soft((f - n + 0.8) / 0.8); let x = P.x, y = P.y; if (a > 0) { l.lane(e.from, 0, Q); x += (x0 * l.w - Q.x) * a; y += (y0 * l.h - Q.y) * a; } if (b > 0) { l.lane(e.from + dir * n, 0, Q); this.spot(m, W as unknown as Spot); x += (W.x - Q.x) * b; y += (W.y - Q.y) * b; } m.x = x; m.y = y;
      for (let k = Math.max(0, Math.floor(f) - 2); k <= Math.min(n, Math.floor(f + 0.5)); k++) if (k) { const last = k === n, far = f - k; this.onSpace((((e.from + dir * k) % SIZE) + SIZE) % SIZE, last ? m.hue : GOLD, (last ? 0.5 * soft((f - n + 0.5) * 2) * (u < 0.9 ? 1 : (1 - u) * 10) : 0.4 * clamp(1 - far / 2.2)) * clamp((far + 0.5) * 3), Look.fill); }
      while (told < n - 1 && f >= told + 0.95) { told++; this.onHop?.(); }
    }, () => { if (m) m.busy = false; this.apply(s); });
  }
  /** Carried: one high jump across the board. */
  private hop(e: Extract<GameEvent, { k: 'move' }>, s: GameState, ms: number) {
    const m = this.men.get(e.id), l0 = this.l!, x0 = m ? m.x / l0.w : 0, y0 = m ? m.y / l0.h : 0, size = m?.size ?? 1; if (m) m.busy = true; this.s = { ...s, deeds: this.s!.deeds };
    return this.run(ms, (u) => {
      if (!m) return; const l = this.l!, t = clamp((u - 0.14) / 0.62), g = soft(t) * 0.5 + t * 0.5; this.spot(m, P); m.x = x0 * l.w + (P.x - x0 * l.w) * g; m.y = y0 * l.h + (P.y - y0 * l.h) * g; m.up = bow(t) * 2.1; m.squash = u < 0.14 ? 1 - 0.2 * bow(u / 0.14) : 1 + 0.1 * bow(t) - 0.24 * bow((u - 0.76) / 0.16); m.size = size * (1 + bow(t) * 0.18); const d = clamp((u - 0.76) / 0.24); if (d > 0 && d < 1) this.dust(m.x, m.y, d, 8, 0.5); this.onSpace(e.to, m.hue, 0.5 * bow(clamp((u - 0.5) * 2)), Look.fill);
    }, () => { if (m) { m.busy = false; m.up = 0; m.squash = 1; } this.apply(s); });
  }
  /** x and y in pixels of the board. */
  private dust(x: number, y: number, u: number, n: number, wide: number) { const v = this.view; if (v) for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + some(i) * 0.6, r = out(u) * wide * (0.7 + some(i + 9) * 0.6), s = 0.09 + 0.16 * out(u) * (0.6 + some(i + 3)); v.spark(v.gx(x) + Math.cos(a) * r, s * 0.7 + 0.12 * u, v.gz(y) + Math.sin(a) * r * 1.1, s, s, 0, DUST, 0.75 * (1 - u) ** 1.3, Look.puff); } }

  private roll(e: Extract<GameEvent, { k: 'dice' }>, ms: number, done: () => void) {
    const m = this.men.get(e.id), v = this.view, go = ms * 0.6; this.diceShown = true;
    return this.run(ms, (u, t) => {
      const l = this.l!; for (const k of [0, 1] as const) {
        const n = k ? e.b : e.a, d = this.dice[k]; this.diePlace(k, P); if (!v || v.lost) { this.face[k] = t < go ? 1 + Math.floor(some(Math.floor(t / 70) + k * 9) * 6) : n; continue; }
        // They come from the side of the one who throws them.
        const x1 = v.gx(P.x), z1 = v.gz(P.y), x0 = clamp(m ? v.gx(m.x) * 0.9 : 0, -3.6, 3.6) + (k ? 0.5 : -0.5), z0 = Math.max(z1 + 3.4, m ? v.gz(m.y) * 0.85 : 5) + (k ? 0.5 : 0); rolling(k, n, clamp(t / go), x0, z0, x1, z1, d);
      }
      void u;
    }, done);
  }
  /** Chest of a figure, or the bank in the middle of the board. */
  private chest(m: Man | undefined, o: Vector3) { const v = this.view!, n = this.l!.inner; return m ? o.set(v.gx(m.x), m.up + 0.5 * m.size, v.gz(m.y)) : o.set(v.gx(n.x + n.w / 2), 0.35, v.gz(n.y + n.h * 0.56)); }
  private pay(e: Extract<GameEvent, { k: 'pay' }>, ms: number, k: number, done: () => void) {
    const a = this.men.get(e.from), b = this.men.get(e.to), rent = e.why === 'rent', n = Math.round(clamp(2 + Math.log10(Math.max(10, e.amount)) * 1.6 + (rent ? 3 : 0), 4, COINS - 1)), fly = ms * 0.5, gap = (ms * 0.36) / n, big = rent ? 1.12 : 1, from = new Vector3(), to = new Vector3();
    if (a) { this.say(a, e.amount, false, 0, 1500 * Math.sqrt(k), big); if (SORRY.has(e.why)) this.feel(a, 'sad', ms * 1.25); } if (b) { this.say(b, e.amount, true, a ? ms * 0.5 : ms * 0.35, 1300 * Math.sqrt(k), big); }
    let glad = false; return this.run(ms, (u, t) => {
      const v = this.view, l = this.l!, c = l.c; if (b && !glad && t > ms * 0.45 && !this.inJail(b.id)) { glad = true; this.feel(b, 'happy', ms * 0.75); } if (!v || v.lost) return this.plainCoins(a, b, t, n, gap, fly);
      if (a) { const q = bow(u * 0.9 + 0.08) ** 0.6, r = c * 0.74; v.ground(a.x, a.y, r, r * 0.74, 0xffb52e, 0.95 * q, Look.disc, 1); v.ground(a.x, a.y, r * 0.66, r * 0.48, 0xffe08a, 0.9 * q, Look.ring, 0.06); } if (b) { const q = soft((u - 0.4) * 3) * (1 - soft((u - 0.8) * 5)), r = c * 0.7; v.ground(b.x, b.y, r, r * 0.74, 0x9fe86a, 0.8 * q, Look.disc, 1); } if (rent && e.deed !== undefined) { this.onSpace(e.deed, GOLD, 0.5 * (1 - u), Look.fill, out(u * 1.6)); this.onSpace(e.deed, GOLD, 1 - u, Look.edge, 2); }
      this.chest(a, from); this.chest(b, to); const far = from.distanceTo(to), high = 0.7 + Math.min(1.9, far * 0.24); let shown = 0;
      for (let i = 0; i < n; i++) {
        const q = (t - i * gap) / fly; if (q <= 0) continue; if (q >= 1) { const g = (q - 1) * fly / 220; if (g < 1) v.spark(to.x + (some(i) - 0.5) * 0.5, to.y + 0.2 + g * 0.3, to.z, 0.3 * (1 - g * 0.5), 0.3 * (1 - g * 0.5), i, 0xfff0a8, 1 - g, Look.star, 0, 0, 0.6); continue; }
        this.fly(from, to, q, i, high, V); this.fly(from, to, Math.max(0, q - 0.17), i, high, W); const s = (0.42 + 0.12 * bow(q)) * Math.min(1, q * 7, (1 - q) * 9) * big;
        R.setFromAxisAngle(X, -0.66); M.makeRotationY(Math.sin(t * 0.011 + i * 1.9) * 0.75); const spin = Q4.setFromRotationMatrix(M); M.compose(V, R.multiply(spin), ONE.setScalar(s)); this.coins!.setMatrixAt(shown, M); this.coinAt[shown * 3] = V.x; this.coinAt[shown * 3 + 1] = V.y; this.coinAt[shown * 3 + 2] = V.z; shown++; v.ball(V.x, V.y, V.z, s * 0.4, s * 0.4, s * 0.3);
        // The golden tail: a streak from where the coin was a moment ago, turned towards us.
        const tx = (V.x - W.x) / 2, ty = (V.y - W.y) / 2, tz = (V.z - W.z) / 2; let px = ty * SIN - tz * COS, py = -tx * SIN, pz = tx * COS; const len = Math.hypot(px, py, pz) || 1, w = s * 0.42; px *= w / len; py *= w / len; pz *= w / len; v.over.add(W.x + tx, W.y + ty, W.z + tz, tx, ty, tz, px, py, pz, 0xffcb4d, 0.85, Look.streak, 0, 0, 0.35);
      }
      this.coinCount = u >= 1 ? 0 : shown;
    }, done);
  }
  private fly(a: Vector3, b: Vector3, q: number, i: number, high: number, o: Vector3) { const t = q * q * (1.6 - 0.6 * q), s = bow(q), w = some(i + 5) - 0.5; o.set(a.x + (b.x - a.x) * t + s * w * 1.1, a.y + (b.y - a.y) * t + s * high * (0.8 + some(i) * 0.4), a.z + (b.z - a.z) * t + s * (some(i + 31) - 0.5) * 1.3); }
  private plainCoins(a: Man | undefined, b: Man | undefined, t: number, n: number, gap: number, fly: number) { const l = this.l!, mid = { x: l.inner.x + l.inner.w / 2, y: l.inner.y + l.inner.h * 0.56 }, p = a ?? mid, q = b ?? mid; let k = 0; for (let i = 0; i < n; i++) { const u = (t - i * gap) / fly; if (u <= 0 || u >= 1) continue; this.coinAt[k * 3] = p.x + (q.x - p.x) * u; this.coinAt[k * 3 + 1] = p.y + (q.y - p.y) * u - bow(u) * l.c * 1.5; k++; } this.coinCount = k; }

  /** In: the door swings open, round the corner of the cage and in, the door falls shut. Out: the same way back. */
  private door(id: number, into: boolean, s: GameState, ms: number) {
    const m = this.men.get(id), jail = this.jail, g = this.cage; if (!m || !jail) { this.apply(s); return this.run(ms, () => { /* flat: nothing to open */ }); }
    const l0 = this.l!, size0 = m.size, x0 = m.x, y0 = m.y, k0 = l0.c; m.busy = true; g.open = true; this.s = { ...s, deeds: this.s!.deeds }; this.cells();
    return this.run(ms, (u) => {
      const l = this.l!, c = l.c, z = c / k0, front = g.y + (g.d / 2) * g.k * c * SIN, right = g.x + (g.w / 2) * g.k * c; this.spot(m, P); const a = { x: x0 * z, y: y0 * z }, b = P, path = PATH; path[0] = a.x; path[1] = a.y; path[6] = b.x; path[7] = b.y; const [o, i] = into ? [1, 2] : [2, 1]; path[o * 2] = right + c * 0.2; path[o * 2 + 1] = front - c * 0.12; path[i * 2] = g.x; path[i * 2 + 1] = front + c * 0.34;
      const q = into ? clamp(u / 0.68) : clamp((u - 0.2) / 0.66); along(path, glide(q, 0.12), Q); m.x = Q.x; m.y = Q.y; m.size = size0 + (this.sizeOf(m) - size0) * soft(into ? (q - 0.3) * 2 : q * 1.6); jail.door(into ? over(u / 0.3) * (1 - soft((u - 0.66) / 0.12)) : over(u / 0.24) * (1 - soft((u - 0.84) / 0.14)));
      const hit = clamp((u - 0.78) / 0.22); g.shake = into && hit > 0 && hit < 1 ? Math.sin(hit * 34) * 0.06 * (1 - hit) ** 2 : 0; if (into && hit > 0 && hit < 1) this.dust(g.x, front, hit, 8, 0.75);
    }, () => { m.busy = false; g.shake = 0; g.open = false; jail.door(0); this.apply(s); if (!into) this.feel(m, 'happy', 700); });
  }
  private raise(i: number, houses: number, s: GameState, ms: number) {
    const v = this.view, before = this.s!.deeds[i]!, was = before.houses, owner = s.deeds[i]?.owner || before.owner; if (!v) { this.apply(s); return this.run(ms, (u) => this.onSpace(i, GOLD, 1 - u, Look.edge, 2)); }
    this.raising = i; this.apply(s); const tint = PLAYER_COLORS[(Math.max(1, owner) - 1) % 4]!, make = (h: number) => { if (h < 1) return null; const b = models.building(clamp(h, 1, 4) as 1 | 2 | 3 | 4, tint); b.rise(1); v.casts(b.node); v.scene.add(b.node); this.risers.push(b.node); return b; }, old = make(was), next = make(houses), up = houses > was, cut = old ? 0.22 : 0.02;
    const at = (h: number, n: Group) => { const f = this.house(i, h, owner); n.position.set(f.x, 0, f.z); n.scale.setScalar(f.k); };
    return this.run(ms, (u) => {
      const p = this.l!.plot(i), q = clamp((u - cut) / (0.95 - cut)); if (old) { at(was, old.node); old.node.visible = u < cut; old.rise(1 - soft(u / cut) * 0.97); } if (next) { at(houses, next.node); next.node.visible = q > 0; next.rise(up ? q : soft(q * 2.5)); } v.stale = true;
      const d = clamp((u - cut * 0.5) / 0.6); if (d > 0 && d < 1) this.dust(p.x, p.y - this.l!.c * 0.1, d, 10, 0.42); if (up && u < 1) { this.onSpace(i, GOLD, 0.45 * (1 - u), Look.fill, out(u * 1.8)); this.onSpace(i, GOLD, 1 - u, Look.edge, 2); if (u > 0.45) this.stars(i, (u - 0.45) / 0.55, WHITE); }
    }, () => { for (const b of [old, next]) if (b) { b.node.removeFromParent(); this.risers.splice(this.risers.indexOf(b.node), 1); } this.raising = -1; this.build(); });
  }
  private fall(id: number, ms: number, done: () => void) {
    const m = this.men.get(id); if (!m) return this.run(ms, () => { /* not here any more */ }, done); this.feel(m, 'sad', ms); m.busy = true; let mat: MeshStandardMaterial | null = null;
    m.node?.traverse((o) => { const q = o as Mesh; if (!q.isMesh) return; const old = q.material as MeshStandardMaterial; if (!mat) { mat = old.clone(); mat.onBeforeCompile = old.onBeforeCompile; mat.customProgramCacheKey = old.customProgramCacheKey; mat.transparent = true; } q.material = mat; });
    return this.run(ms, (u) => { const f = clamp((u - 0.2) / 0.22), g = f < 1 ? f * f : 1 - bow((u - 0.42) / 0.12) * 0.1; m.lean = (m.x > this.l!.w / 2 ? 1.5 : -1.5) * g; const d = clamp((u - 0.4) / 0.3); if (d > 0 && d < 1) this.dust(m.x - Math.sin(m.lean) * this.l!.c * 0.6, m.y, d, 10, 0.6); m.alpha = 1 - soft((u - 0.62) / 0.34); if (mat) mat.opacity = m.alpha; }, () => { mat?.dispose(); done(); });
  }
  /** t in seconds. Every piece of paper finds its place from its number alone. */
  private confetti(t: number) {
    const v = this.view; if (!v) return; const l = this.l!, w = l.w / l.c; for (let i = 0; i < 90; i++) { const late = some(i) * 1.3, a = t - late; if (a < 0) continue; const y = 7.5 - a * (2.6 + some(i + 200) * 1.6); if (y < 0) continue; const x = (some(i + 50) - 0.5) * w * 1.05 + Math.sin(a * 3 + i) * 0.25, z = (some(i + 90) - 0.5) * 12 + 3, r = a * (3 + some(i + 7) * 5) + i, flat = Math.cos(a * (6 + some(i + 3) * 6)); v.spark(x, y, z, 0.11, 0.16 * Math.abs(flat) + 0.015, r, hex(CONFETTI[i % CONFETTI.length]!), Math.min(1, y * 1.5, (3.5 - t) * 2), Look.chip, flat); }
  }
  debug() { const v = this.view, l = this.l; return { draws: v?.draws ?? 0, triangles: v?.triangles ?? 0, pictures: v?.pictures ?? this.flat, size: [l?.w ?? 0, l?.h ?? 0] as [number, number], tier: this.plain ? 'flat' : this.tier }; }
}
/** The block that throws the shadow of a thing. */
function block(o: Object3D, to: number[]) { o.updateMatrixWorld(true); BOX.setFromObject(o); BOX.getCenter(V); BOX.getSize(W); to.push(V.x, V.y, V.z, W.x * 0.84, W.y * 0.92, W.z * 0.8); }
const NONE: readonly [number, number] = [0, 0], CONFETTI = ['#ffcf4a', '#ff6b5a', '#4fbf3a', '#2f8ff0', '#ffffff', '#f58ad0'], PATH = new Float32Array(8), Q4 = new Quaternion();
/** Along four points in a soft curve, at an even pace. */
function along(p: Float32Array, u: number, o: Spot) {
  let all = 0; for (let i = 0; i < 3; i++) all += Math.hypot(p[i * 2 + 2]! - p[i * 2]!, p[i * 2 + 3]! - p[i * 2 + 1]!); let d = clamp(u) * all, i = 0, n = 0; for (; i < 3; i++) { n = Math.hypot(p[i * 2 + 2]! - p[i * 2]!, p[i * 2 + 3]! - p[i * 2 + 1]!) || 1; if (d <= n || i === 2) break; d -= n; }
  const t = clamp(d / n), at = (k: number, c: number) => p[clamp(k, 0, 3) * 2 + c]!, curve = (c: number) => { const a = at(i - 1, c), b = at(i, c), e = at(i + 1, c), f = at(i + 2, c); return b + 0.5 * t * (e - a + t * (2 * a - 5 * b + 4 * e - f + t * (3 * (b - e) + f - a))); }; o.x = curve(0); o.y = curve(1);
}
