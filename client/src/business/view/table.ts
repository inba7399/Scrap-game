/** The table: board, figures, money and cards, and everything that moves on it. A picture is made only when something has changed; a table on which nothing happens costs nothing. */
import { effect } from '@preact/signals';
import * as THREE from 'three';
import { DEEDS, SQUARES } from '../../../../shared/business/board.ts';
import { lasts } from '../../../../shared/business/pace.ts';
import type { BusinessSeat } from '../../../../shared/business/protocol.ts';
import { PLAYER_COLORS, TOKENS, type GameEvent, type GameState, type Step } from '../../../../shared/business/types.ts';
import { handheld, pace, tablet } from '../../device.ts';
import { edges, fps, pictures, settings } from '../store.ts';
import type { TableApi } from './api.ts';
import { ABOVE, Eye, RIGHT, TO_EYE } from './camera.ts';
import { along, DIE, lying, throwDice, type Throw } from './dice.ts';
import { at, box, gable, loadSet, put, rgb, turned, type Model, type Piece, type RGB } from './geo.ts';
import { painted, Pipeline, receives, U } from './gl.ts';
import { alive, change, deckHigh, deedPoses, figureId, figureSpot, flagSpot, houseLine, houses, LOW, MAT, notesFor, ON_MAT, ON_TRAY, stack, TRAY, type Pose } from './layout.ts';
import { Bits, Marks, Slabs, Thing } from './parts.ts';
import { snapshots } from './pics.ts';
import { BANK, CARD, cornerSize, DECKS, DEEP, DICE, FRAME, HALF, isCorner, isNear, matSpot, sideOf, spot, squareAt, THICK, tokenSpot } from './place.ts';
import { dummy } from './plain.ts';
import { CELL, Sheets, type Sizes } from './sheet.ts';
import { painter } from './paint/index.ts';

const COLORS = PLAYER_COLORS.map(rgb), GOLD = rgb('#ffcf4a'), WHITE: RGB = [0.97, 0.955, 0.92], CUT = Symbol('cut'), TIERS = ['low', 'medium', 'high'] as const, UP = new THREE.Vector3(0, 1, 0);
/** Edges of the notes, 2000 first. */ const NOTE_SIDE = ['#f0c4d6', '#d9d6c4', '#f5dcae', '#d6cdef', '#c4e6e6'].map(rgb), PARTY = ['#d4282c', '#f2d21f', '#1f8a45', '#2f6fb2', '#ee8a22', '#b23a94', '#fff3d6'].map(rgb);
/** Spaces with a figure: cities, companies and the jail. The others only have what is painted on them. */ const STANDS = (i: number) => !!DEEDS[i] || i === 10;
/** Which way a token looks at rest: roughly where it walks, but turned to the eye. */ const LOOKS = [-0.67, 2.24, 1.35, 0.25];
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v)), part = (p: number, a: number, b: number) => clamp((p - a) / (b - a)), mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t), out3 = (t: number) => 1 - (1 - t) ** 3, back = (t: number) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;
/** Falls from 1 to 0 and bounces twice, small. */ const drop = (t: number) => (t < 0.5 ? 1 - (t / 0.5) ** 2 : t < 0.8 ? 0.13 * (1 - ((t - 0.65) / 0.15) ** 2) : t < 1 ? 0.03 * (1 - ((t - 0.9) / 0.1) ** 2) : 0);
const turnTo = (a: number, b: number, t: number) => a + (((((b - a) % 6.28319) + 9.42478) % 6.28319) - 3.14159) * t;
const M = new THREE.Matrix4(), V = new THREE.Vector3(), W = new THREE.Vector3(), Q = new THREE.Quaternion(), R = new THREE.Quaternion(), S = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0), E = new THREE.Euler();
const matrixOf = (p: Pose, high: number, to = M) => to.compose(V.set(p.x, p.y, p.z), Q.setFromAxisAngle(UP, p.yaw).multiply(R.setFromAxisAngle(X, p.tilt)), S.set(p.size, high, p.size));

interface Token { id: number; piece: number; thing: Thing; x: number; y: number; z: number; yaw: number; /** Height over width: below 1 squashed. */ squash: number; /** Tipping over, 0..1. */ fall: number; size: number; at: number; jailed: boolean; /** Place in its row and how many stand there; -1: moved by an animation. */ k: number; n: number; busy: boolean }
interface Run { t0: number; ms: number; f: (p: number) => void; ok: () => void; no: (e: unknown) => void }
interface Show { over: boolean }
/** Speed in the settings: 1 normal, 2 quick, 3 at once. */ const FACTOR = [1, 1, 0.5, 0];

export class Table implements TableApi {
  onPick: ((square: number) => void) | null = null;
  readonly eye = new Eye(); private pipe!: Pipeline; private canvas!: HTMLCanvasElement; private scene = new THREE.Scene(); private sheets!: Sheets; private models = new Map<string, Model>();
  private cards!: Slabs; private notes!: Slabs; private mats!: Slabs; private held!: Slabs; private marks = new Marks(150); private bits = new Bits(handheld ? 130 : 240);
  private chunks: Thing[] = []; private built = new Thing(true, 0, true); private moving = new Thing(); private cage = new Thing(); private trophy = new Thing(); private dice = new Thing(true, 2); private tokens = new Map<number, Token>();
  private now: GameState | null = null; private seats: readonly BusinessSeat[] = []; private real: GameState | null = null; private marked: { squares: readonly number[]; color: RGB } = { squares: [], color: GOLD }; private thrown: Throw | null = null; private faces = '';
  private show: Show = { over: true }; private runs: Run[] = []; private raf = 0; private dirty = true; private shadeDirty = true; /** Also what stands still has changed. */ private stillDirty = true; private last = 0; private drawnAt = 0; private pictures = 0; private ready = false; private dead = false; private builtKey = '';
  private tier: 0 | 1 | 2 = handheld ? 1 : 2; private late = 0; private watched = 0; private stats = { draws: 0, triangles: 0, ms: 0 };
  private pinned = false; private hands = 0; private mine = false; private quiet: ReturnType<typeof setTimeout> | undefined; private swaying = true; private swayFor = 0; private swayT = 0; private stops: (() => void)[] = [];

  /* ---------- beginning ---------- */
  async start(canvas: HTMLCanvasElement, progress: (f: number) => void) {
    this.canvas = canvas; this.pipe = new Pipeline(canvas, handheld); const most = this.pipe.r.capabilities.maxTextureSize, cap = (n: number) => Math.min(n, most), low = this.level === 0;
    const z: Sizes = handheld ? { board: cap(low && !tablet ? 2048 : 3072), sheet: low ? 1024 : 2048, mats: 1024, wood: 1024, soft: low ? 2 : 4 } : { board: cap(4096), sheet: cap(low ? 2048 : 3072), mats: 2048, wood: 2048, soft: 8 };
    const sets = Promise.all(['places', 'works', 'pieces'].map(async (s) => { for (const [id, m] of await loadSet(s)) this.models.set(`${s}.${id}`, m); }));
    this.built.plain = handheld; this.sheets = new Sheets(painter, z, () => this.wake()); const s = this.sheets; this.cards = new Slabs(s.sheet, CARD.w / CARD.d, 0.07, 64, handheld ? 2 : 3); this.notes = new Slabs(s.sheet, 1 / 2.2, 0, 96); this.mats = new Slabs(s.mats, 0.5, 0.05, 5, 5, false); this.held = new Slabs(s.card, CARD.d / CARD.w, 0.05, 1, 4, false);
    await s.paint((f) => progress(f * 0.8)); await sets; for (const [id, g] of Object.entries(SIMPLE)) { const m = this.models.get(id); if (m?.length === 1) m[0]!.shape.low = g; } this.build(); progress(0.9); this.fit(); this.listen(); this.ready = true; this.place(this.cover()); await this.pipe.r.compileAsync(this.scene, this.eye.cam).catch(() => {}); if (this.real) this.place(this.real); this.draw(); progress(1); this.wake(); void this.takePictures();
  }
  private top = new THREE.Mesh(); private edge = new Thing(false);
  private model(id: string): Model { return this.models.get(id) ?? dummy(id); }
  /** Everything that never changes. */
  private build() {
    const o = 2 * (HALF + FRAME), s = this.scene, plane = (w: number, uv: number) => { const g = new THREE.PlaneGeometry(w, w); g.rotateX(-Math.PI / 2); const t = g.getAttribute('uv'); for (let i = 0; i < t.count; i++) t.setXY(i, t.getX(i) * uv, t.getY(i) * uv); return g; };
    const top = new THREE.Mesh(plane(o, 1), receives(painted(this.sheets.board, false))); s.add(top); const wood = this.top; wood.geometry = plane(1, 1); wood.material = receives(painted(this.sheets.wood, true)); wood.position.y = LOW; s.add(wood);
    const base = new Thing(); base.set([{ shape: box('paint', '#22384f', o, THICK - 0.002, o), m: at(0, LOW, 0) }]); s.add(base.node); this.edge.set([{ shape: box('wood', '#8a5230', 1, 1.1, 1), m: at(0, LOW - 1.104, 0) }]); s.add(this.edge.node);
    // The figures in four groups, one for each side, so that those outside of the picture are not drawn.
    for (let side = 0; side < 4; side++) { const list: Piece[] = []; for (let i = side * 10; i < side * 10 + 10; i++) { if (!STANDS(i)) continue; const id = figureId(i), m = this.models.get(id), p = figureSpot(i); if (m || DEEDS[i]?.kind === 'city') list.push(...put(m ?? dummy(id), at(p.x, 0, p.z, p.yaw))); } const t = new Thing(true, 0, true).set(list); s.add(t.node); this.chunks.push(t); }
    const bar = (x: number, z: number) => ({ shape: turned('metal', '#6c7078', [[0.026, 0], [0.026, 0.78], [0, 0.78]], 8), m: at(x, 0, z) }), rim = (y: number) => { const l: Piece[] = []; for (const q of [-1, 1]) l.push({ shape: box('metal', '#4c5058', 0.98, 0.07, 0.07), m: at(0, y, q * 0.42) }, { shape: box('metal', '#4c5058', 0.07, 0.07, 0.84), m: at(q * 0.455, y, 0) }); return l; }, cage: Piece[] = [...rim(0), ...rim(0.76)]; for (let k = 0; k < 5; k++) for (const q of [-1, 1]) { const u = -0.42 + k * 0.21; cage.push(bar(u, q * 0.42)); if (k && k < 4) cage.push(bar(q * 0.45, u)); }
    this.cage.set(cage); this.trophy.set(put(this.model('pieces.trophy'), at(0, 0, 0))).detail(true); this.dice.set(put(this.model('pieces.die'), at(0, this.models.has('pieces.die') ? -DIE / 2 : -DIE / 2, 0)));
    this.cage.node.visible = this.trophy.node.visible = false; s.add(this.built.node, this.moving.node, this.cage.node, this.trophy.node, this.dice.node, this.cards.mesh, this.notes.mesh, this.mats.mesh, this.held.mesh, this.marks.mesh, this.bits.mesh);
    // Held up in front of the eye, far away from the pool of light on the table.
    const free = { value: new THREE.Vector4(0, 0, 1e4, 2e4) }; const h = (this.held.mesh.material as THREE.ShaderMaterial).uniforms; h.uPool = free; h.uSun = { value: TO_EYE }; const f = (this.held.mesh.children[0] as THREE.InstancedMesh), k = (f.material as THREE.ShaderMaterial).clone(); k.uniforms.uInk = U.uInk; k.uniforms.uPool = free; f.material = k;
  }

  /* ---------- how large, how fine ---------- */
  private get level(): 0 | 1 | 2 { const q = settings.value.quality; return q === 'auto' ? this.tier : (TIERS.indexOf(q) as 0 | 1 | 2); }
  private fit() {
    if (!this.pipe) return; const w = Math.max(2, this.canvas.clientWidth || innerWidth), h = Math.max(2, this.canvas.clientHeight || innerHeight), l = this.level, d = devicePixelRatio || 1, want = handheld ? Math.min(d, [1.25, 1.75, 2][l]!) : Math.min(d, [1, 1.5, 2][l]!), most = handheld ? [1.1e6, 2.2e6, 3.2e6][l]! : [1.6e6, 4e6, 6e6][l]!;
    this.pipe.size(w, h, Math.min(want, Math.sqrt(most / (w * h))), [1024, handheld ? 1536 : 2048, 2048][l]!, l === 2); this.eye.fit(w, h, edges.value, !handheld || w > h, this.pipe.w / w); this.shadeDirty = true; this.late = this.watched = 0;
    // Wide windows show the edges of the table as in the picture; on an upright phone the wood goes on to the edge of the glass and only gets darker.
    const [far, near] = this.eye.reach(), up = w < h, T = up ? (far + 16) * 0.9 : 12, c = up ? (near - far) * 0.35 : 0, r = (far + near) / 2; this.top.scale.set(T * 2, 1, T * 2); this.edge.node.scale.set(T * 2, 1, T * 2); U.uPool.value.set(c, c, up ? Math.max(11, r * 0.62) : 10.5, up ? r * 1.12 : 22); this.wake();
  }
  private listen() {
    const on = <K extends keyof HTMLElementEventMap>(k: K, f: (e: HTMLElementEventMap[K]) => void, o?: AddEventListenerOptions) => { this.canvas.addEventListener(k, f, o); this.stops.push(() => this.canvas.removeEventListener(k, f, o)); }, ro = new ResizeObserver(() => this.fit()); ro.observe(this.canvas); this.stops.push(() => ro.disconnect(), effect(() => { void edges.value; void settings.value.quality; this.fit(); }));
    const seen = () => { if (!document.hidden) { this.last = 0; this.dirty = true; this.wake(); } }; document.addEventListener('visibilitychange', seen); this.stops.push(() => document.removeEventListener('visibilitychange', seen));
    const gone = (k: string, f: (e: Event) => void) => { this.canvas.addEventListener(k, f); this.stops.push(() => this.canvas.removeEventListener(k, f)); }; gone('webglcontextlost', (e) => { e.preventDefault(); this.dead = true; });
    // The canvases are gone by then (sheet.ts), so everything is painted again.
    gone('webglcontextrestored', () => { this.sheets.forget(); void this.sheets.paint().then(() => { this.dead = false; this.pipe.again(); this.fit(); this.dirty = this.shadeDirty = this.stillDirty = true; this.wake(); }); });
    this.input(on);
  }

  /* ---------- fingers and mouse ---------- */
  private input(on: <K extends keyof HTMLElementEventMap>(k: K, f: (e: HTMLElementEventMap[K]) => void, o?: AddEventListenerOptions) => void) {
    const pts = new Map<number, { x: number; y: number }>(), c = this.canvas; let far = 0, t0 = 0, two = false, tap = 0, tx = 0, ty = 0, vx = 0, vy = 0, lt = 0, wait: ReturnType<typeof setTimeout> | undefined; c.style.touchAction = 'none';
    const place = (e: PointerEvent | WheelEvent) => { const r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }, held = () => { this.hands = performance.now() + 6000; this.mine = true; this.pinned = false; this.swayFor = 0; this.dirty = true; this.wake(); };
    on('pointerdown', (e) => { if (e.button > 1) return; const p = place(e); pts.set(e.pointerId, p); try { c.setPointerCapture(e.pointerId); } catch { /* already gone */ } if (pts.size === 1) { far = 0; t0 = performance.now(); two = false; vx = vy = 0; lt = t0; } else two = true; });
    on('pointermove', (e) => {
      const p = pts.get(e.pointerId); if (!p) return; const q = place(e), other = [...pts.entries()].find(([id]) => id !== e.pointerId)?.[1];
      if (other) { const a = Math.hypot(p.x - other.x, p.y - other.y), b = Math.hypot(q.x - other.x, q.y - other.y), mx = (p.x + other.x) / 2, my = (p.y + other.y) / 2; if (a > 8 && b > 8) this.eye.near(mx, my, b / a, true); this.eye.drag(mx, my, (q.x + other.x) / 2, (q.y + other.y) / 2); held(); }
      else { far += Math.hypot(q.x - p.x, q.y - p.y); if (far > (e.pointerType === 'mouse' ? 5 : 10)) { this.eye.drag(p.x, p.y, q.x, q.y); const n = performance.now(), d = Math.max(4, n - lt); vx = mix(vx, ((q.x - p.x) / d) * 1000, 0.5); vy = mix(vy, ((q.y - p.y) / d) * 1000, 0.5); lt = n; held(); } }
      p.x = q.x; p.y = q.y;
    });
    const up = (e: PointerEvent) => {
      const p = pts.get(e.pointerId); if (!p) return; pts.delete(e.pointerId); const n = performance.now(); if (pts.size || two) { if (!pts.size) two = false; return; }
      if (far > (e.pointerType === 'mouse' ? 5 : 10)) { if (n - lt < 60 && Math.hypot(vx, vy) > 150) { this.eye.glide(vx, vy); held(); } return; } if (e.type === 'pointercancel' || n - t0 > 600) return;
      if (n - tap < 320 && Math.hypot(p.x - tx, p.y - ty) < 40) { clearTimeout(wait); tap = 0; const z = this.eye.zoom; if (z > 1.4) { this.eye.back(0.4); held(); this.mine = false; } else { const i = this.pick(p.x, p.y); if (i >= 0) this.close(i); else this.eye.near(p.x, p.y, 2.6 / z, false); this.eye.time = 0.35; held(); } return; }
      tap = n; tx = p.x; ty = p.y; const i = this.pick(p.x, p.y); if (i >= 0) wait = setTimeout(() => this.onPick?.(i), 230);
    };
    on('pointerup', up); on('pointercancel', up); on('wheel', (e) => { e.preventDefault(); const p = place(e); this.eye.near(p.x, p.y, Math.exp(-clamp(e.deltaY * (e.deltaMode ? 30 : 1), -240, 240) * 0.0016), false); held(); }, { passive: false }); on('contextmenu', (e) => e.preventDefault());
  }
  /** The space under a place on the screen: first whatever stands there, then the ground. */
  private pick(x: number, y: number): number {
    const ray = this.eye.rayAt(x, y), b = new THREE.Box3(), hit = new THREE.Vector3(); let best = -1, near = Infinity;
    for (const [i, q] of SQUARES.entries()) if (STANDS(i) && (q.kind === 'city' || this.models.has(figureId(i)))) { const p = figureSpot(i), side = p.yaw > 1, w = 0.4, d = 0.25; b.min.set(p.x - (side ? d : w), 0, p.z - (side ? w : d)); b.max.set(p.x + (side ? d : w), 0.55, p.z + (side ? w : d)); if (ray.intersectBox(b, hit)) { const l = hit.distanceToSquared(ray.origin); if (l < near) { near = l; best = i; } } }
    if (best >= 0) return best; this.eye.under(x, y, hit); return squareAt(hit.x, hit.z, 0.12);
  }

  /* ---------- the state ---------- */
  set(s: GameState | null, seats: readonly BusinessSeat[]) { this.seats = seats; this.stop(); this.real = s; this.bits.clear(); if (!this.ready) return; this.place(s ?? this.cover()); if (!s) { this.pinned = false; this.mine = false; this.swayFor = handheld ? 25 : Infinity; this.eye.back(0.6); } this.wake(); }
  /** What stands on the table before a game: with people in the lobby their tokens at GO, before that a game in full swing, like on the lid of the box. */
  private cover(): GameState {
    const deeds = DEEDS.map((d) => (d ? { owner: 0, houses: 0, mortgaged: false, paid: 0 } : null)), base = { phase: 'roll' as const, turn: 0, asked: 0, round: 1, dice: [5, 6] as [number, number], doubles: 0, again: false, tries: 0, deeds, houses: 32, hotels: 12, order: {}, auction: null, debt: null, offer: null, left: -1, result: [] };
    if (this.seats.length) return { ...base, players: this.seats.map((q) => ({ id: q.id, token: q.token, cash: 30000, at: 0, jailed: false, jailTurns: 0, out: 0 })) };
    for (const [i, owner, n] of [[1, 1, 3], [3, 1, 2], [4, 1, 4], [11, 2, 1], [13, 2, 1], [14, 2, 2], [16, 1, 1], [18, 1, 4], [19, 1, 1], [21, 4, 0], [23, 4, 0], [24, 4, 0], [27, 3, 1], [29, 3, 2], [31, 2, 1], [32, 2, 4], [36, 4, 2], [38, 4, 0], [39, 4, 4], [5, 3, 0], [17, 3, 0]] as const) { deeds[i]!.owner = owner; deeds[i]!.houses = n; }
    return { ...base, players: [[1, 0, 8, 24600], [2, 1, 15, 31250], [3, 2, 27, 18900], [4, 3, 38, 22350]].map(([id, token, at, cash]) => ({ id: id!, token: token!, at: at!, cash: cash!, jailed: false, jailTurns: 0, out: 0 })) };
  }
  /** Puts everything where the state says. */
  private place(s: GameState) { this.now = s; this.moving.node.visible = this.cage.node.visible = false; this.held.begin(); this.held.done(); this.people(s); this.lay(s); this.raise(s); this.rest(s); this.trophy.node.visible = s.phase === 'over' && s.players.length > 0; this.trophy.node.position.set(0, 0, 0); this.trophy.node.scale.setScalar(2.1); this.trophy.node.rotation.y = Math.PI / 4; this.dirty = this.shadeDirty = true; this.wake(); }
  private people(s: GameState) {
    for (const [id, t] of this.tokens) { const p = s.players.find((q) => q.id === id); if (!p || p.token !== t.piece) { t.thing.dispose(); this.tokens.delete(id); } }
    for (const p of s.players) {
      let t = this.tokens.get(p.id); if (!t) { const thing = new Thing().set([{ shape: turned('gloss', PLAYER_COLORS[p.id - 1]!, [[0.215, 0], [0.225, 0.015], [0.225, 0.04], [0.2, 0.055], [0, 0.055]], 28), m: at(0, 0, 0) }, ...put(this.model(`pieces.token_${TOKENS[p.token]!.id}`), at(0, 0.055, 0, 0, 1.12))]); this.scene.add(thing.node); t = { id: p.id, piece: p.token, thing, x: 0, y: 0, z: 0, yaw: 0, squash: 1, fall: 0, size: 1, at: 0, jailed: false, k: 0, n: 1, busy: false }; this.tokens.set(p.id, t); }
      t.at = p.at; t.jailed = p.jailed; t.busy = false; t.y = 0; t.squash = 1; t.fall = 0; t.thing.node.visible = !p.out;
    }
    this.rows(s); this.stand();
  }
  /** Who shares a space with whom. */
  private rows(s: GameState) { for (const t of this.tokens.values()) { const same = s.players.filter((p) => !p.out && p.at === t.at && p.jailed === t.jailed); t.n = Math.max(1, same.length); t.k = Math.max(0, same.findIndex((p) => p.id === t.id)); } }
  private grow = 1.3;
  /** Tokens are larger while the whole board is small on the screen, so that nobody has to search for them. */
  private bigness() { return clamp((handheld ? 14.8 : 18.3) / (0.34 * this.eye.ppu), 1.15, 1.8); }
  private sizeAt(t: { at: number; n: number; jailed: boolean }) { return isCorner(t.at) ? Math.min(this.grow, cornerSize(t.at, t.n, t.jailed)) : Math.min(this.grow, 2.9 / t.n); }
  private stand() { for (const t of this.tokens.values()) { if (!t.busy) { t.size = this.sizeAt(t); const p = tokenSpot(t.at, t.k, t.n, t.jailed, 0.17 * t.size); t.x = p.x; t.z = p.z; t.yaw = isCorner(t.at) ? 0.5 : LOOKS[sideOf(t.at)]!; } this.pose(t); } }
  private pose(t: Token) { const n = t.thing.node, w = t.size / Math.sqrt(t.squash); n.position.set(t.x, t.y, t.z); n.scale.set(w, t.size * t.squash, w); n.rotation.set(0, t.yaw, 0); if (t.fall) { n.rotation.set(0, 0, 0); n.quaternion.setFromAxisAngle(W.set(Math.SQRT1_2, 0, Math.SQRT1_2), -t.fall * 1.45).multiply(Q.setFromAxisAngle(UP, t.yaw)); const r = Math.sin(t.fall * 1.45) * 0.2 * t.size; n.position.y += r; n.position.addScaledVector(RIGHT, -r * 0.5); } }

  /** Cards, notes, mats and flat marks. cash: other sums than in the state, skip: a deed that is on its way. */
  private lay(s: GameState, cash: Record<number, number> = {}, skip = -1) {
    const c = this.cards, n = this.notes, m = this.mats, poses = deedPoses(s), deck = (k: keyof typeof DECKS, cell: ReturnType<typeof CELL.deed>, many: number) => { const p = DECKS[k], h = deckHigh(many); if (!h) return; c.add(p.x, 0.002, p.z, p.yaw + Math.PI / 2, CARD.d, h * 0.62, cell, cell, WHITE); c.add(p.x, 0.002 + h * 0.62, p.z, p.yaw + Math.PI / 2 + 0.03, CARD.d, h * 0.38, cell, cell, WHITE); };
    const free = DEEDS.filter((d) => d && s.deeds[d.i]?.owner === 0).length; c.begin(); deck('chance', CELL.chance, 16); deck('community', CELL.community, 16); deck('deeds', CELL.deeds, free ? Math.max(3, free - 4) : 0);
    for (const [i, p] of poses) { const own = s.deeds[i]?.owner ?? 0; if (i === skip || (!own && p.x === DECKS.deeds.x && p.z === DECKS.deeds.z)) continue; const k = c.add(0, 0, 0, 0, 1, 1, s.deeds[i]?.mortgaged ? CELL.back : CELL.deed(i), CELL.back, WHITE, s.deeds[i]?.mortgaged ? 0.75 : 0); c.move(k, matrixOf(p, 0.014)); } c.done();
    n.begin(); const pile = (id: number, k: number, high: number, seed: number) => { if (high <= 0) return; const p = stack(id, k), low = high * 0.62, cell = CELL.note(k), side = NOTE_SIDE[k]!; n.add(p.x, p.y, p.z, p.yaw, p.size, low, cell, cell, side); n.add(p.x + 0.01, p.y + low, p.z - 0.012, p.yaw + 0.05 * (seed % 2 ? 1 : -1), p.size, high - low, cell, cell, side); };
    for (let k = 0; k < 4; k++) pile(0, k, 0.34 - k * 0.02, k); for (const p of s.players) if (!p.out) change(cash[p.id] ?? p.cash).forEach((q, k) => pile(p.id, k, q ? Math.min(0.36, 0.02 + q * 0.013) : 0, p.id + k)); n.done();
    m.begin(); for (let id = 1; id <= 4; id++) { const p = matSpot(id), here = !s.players.length || s.players.some((q) => q.id === id), on = here && (!s.players.length || alive(s, id)); m.add(p.x, LOW + 0.002, p.z, p.yaw, MAT.w, ON_MAT - LOW, CELL.mat(id), CELL.mat(id), COLORS[id - 1]!.map((q) => q * 0.72) as RGB, on ? 0 : 0.6); } m.add(BANK.x, LOW, BANK.z, BANK.yaw, TRAY.w, ON_TRAY - LOW, CELL.mat(0), CELL.mat(0), WHITE, -1); m.done(1);
    this.sheets.name(['', 1, 2, 3, 4].map((id) => this.seats.find((q) => q.id === id)?.name ?? ''));
    this.flat(s);
  }
  private spots = { tokens: 0, dice: 0, ring: 0 };
  /** Soft shades and rings that lie on the board. */
  private flat(s: GameState) {
    const k = this.marks, dark = rgb('#3a2210'); k.begin();
    for (const i of this.marked.squares) { const p = spot(i); k.add(p.x, p.z, p.yaw, isCorner(i) ? DEEP : 1, DEEP, this.marked.color, 0.95, 2, 0.075, 0.05, 0.004, 0.3); }
    for (let i = 0; i < 40; i++) if (DEEDS[i] && (DEEDS[i]!.group >= 0 || this.models.has(figureId(i)))) { const p = figureSpot(i); k.add(p.x + 0.05, p.z, p.yaw, 1.06, 0.78, dark, 0.42, 0, 0.35, 0.3, 0.005); }
    if (s.turn && alive(s, s.turn)) { const m = matSpot(s.turn); k.add(m.x, m.z, m.yaw, MAT.w + 0.22, MAT.d + 0.22, GOLD, 1, 2, 0.075, 0.3, LOW + 0.006); }
    this.spots.dice = k.add(0, 0, 0, 0, 0, dark, 0.5, 0, 0.3, 0.3, 0.005); k.add(0, 0, 0, 0, 0, dark, 0.5, 0, 0.3, 0.3, 0.005); this.spots.ring = k.add(0, 0, 0, 0, 0, GOLD, 0, 1, 0.8, 0, 0.007); this.spots.tokens = k.add(0, 0, 0, 0, 0, dark, 0.5, 0, 0, 0, 0.006); for (let i = 0; i < 3; i++) k.add(0, 0, 0, 0, 0, dark, 0.5, 0, 0, 0, 0.006); k.done();
  }
  /** Shades that go with tokens and dice, once for every picture. */
  private follow(s: GameState) {
    let i = 0; const k = this.marks, a = this.spots; for (const t of this.tokens.values()) { const v = t.thing.node.visible, h = 1 + t.y * 0.5, w = v ? 0.66 * t.size * h : 0; k.at(a.tokens + i, t.x + 0.04 + t.y * 0.25, t.z - t.y * 0.1, 0, w, w, 0.006); k.tone(a.tokens + i++, SHADE_TONE, 0.6 / (h * h)); if (t.id === s.turn && !this.ringing) { const r = v && !t.busy ? 0.55 * t.size : 0; k.at(a.ring, t.x, t.z, 0, r, r, 0.007); k.tone(a.ring, COLORS[t.id - 1]!, 0.95); } }
    for (const j of [0, 1]) { const p = this.dieAt[j]!, h = 1 + Math.max(0, p.y - DIE / 2) * 0.5, w = 0.72 * h * (p.y < 0 ? 0 : 1); k.at(a.dice + j, p.x + 0.03 + (h - 1) * 0.5, p.z - (h - 1) * 0.2, 0, w, w, 0.005); k.tone(a.dice + j, SHADE_TONE, 0.62 / (h * h)); }
  }
  private ringing = false;
  /** Houses and markers of the owners. skip: a space whose own pieces are moving right now. */
  private raise(s: GameState, skip = -1) {
    const key = `${skip};${s.deeds.map((d) => (d ? `${d.owner}${d.houses}${d.mortgaged ? 'm' : ''}` : '')).join()}`; if (key === this.builtKey) return; this.builtKey = key; const list: Piece[] = []; s.deeds.forEach((d, i) => { if (d && i !== skip) list.push(...this.bricks(i, d.houses), ...this.flag(i, d.owner, d.mortgaged)); }); this.built.set(list); this.shadeDirty = this.stillDirty = true;
  }
  private bricks(i: number, n: number): Piece[] { return houses(i, n).flatMap((h) => put(this.model(`pieces.${h.id}`), at(h.at.x, 0, h.at.z, h.at.yaw, (n >= 4 ? 1 : 1.12) * (isNear(i) ? 1 : 0.85)))); }
  /** The owner's bar in front of the space. Mortgaged: grey with a little of the colour, and turned. */
  private flag(i: number, owner: number, mortgaged: boolean): Piece[] {
    if (!owner) return []; const p = flagSpot(i), c = PLAYER_COLORS[owner - 1]!, m = at(p.x, 0.001, p.z, p.yaw + (mortgaged ? 0.32 : 0)), on = (x: number, y: number) => m.clone().multiply(at(x, y, 0));
    // A cream plate with the colour on top, so that nobody takes it for the colour strip of a city.
    return mortgaged ? [{ shape: box('paint', '#8f8a80', 0.62, 0.05, 0.17), m }, { shape: box('gloss', c, 0.14, 0.03, 0.1), m: on(0, 0.05), bare: true }] : [{ shape: box('paint', '#fbf1da', 0.72, 0.05, 0.185), m }, { shape: box('gloss', c, 0.62, 0.035, 0.095), m: on(0, 0.05), bare: true }];
  }

  private dieAt = [new THREE.Vector3(), new THREE.Vector3()];
  private die(i: 0 | 1, p: THREE.Vector3, q: THREE.Quaternion, s = 1) { this.dieAt[i]!.copy(p); if (s < 0.05) this.dieAt[i]!.y = -1; this.dice.copy(i, p, q, s); this.shadeDirty = true; }
  private rest(s: GameState) { const d = s.dice.map((n) => (n >= 1 && n <= 6 ? n : 6)) as [number, number]; if (this.thrown && this.faces === d.join()) { for (const i of [0, 1] as const) { along(this.thrown, i, 1, W, Q); this.die(i, W, Q); } return; } this.thrown = null; for (const i of [0, 1] as const) this.die(i, W.set(DICE[i]!.x, DIE / 2, DICE[i]!.z), lying(d[i]!, DICE[i]!.yaw, Q)); }

  /* ---------- time ---------- */
  private run(show: Show, ms: number, f: (p: number) => void): Promise<void> { if (show.over) return Promise.reject(CUT); return new Promise((ok, no) => { f(0); this.runs.push({ t0: performance.now(), ms: Math.max(1, ms), f, ok, no }); this.wake(); }); }
  /** Ends whatever is being shown; the state is put in place by whoever calls this. */
  private stop() { this.show.over = true; for (const r of this.runs.splice(0)) r.no(CUT); this.ringing = false; clearTimeout(this.quiet); }
  private wake() { this.dirty = true; if (!this.raf && this.ready) this.raf = requestAnimationFrame(this.tick); }
  private tick = (t: number) => {
    this.raf = 0; if (this.dead) return; const act = this.runs.length > 0; pace.fps = handheld ? Math.min(pace.limit, settings.value.rate === 'full' ? Infinity : Number(settings.value.rate)) : Infinity; const again = () => { if (!this.raf) this.raf = requestAnimationFrame(this.tick); };
    const swayOnly = !act && !this.dirty && this.swayFor > 0; if ((handheld && !pace.due(t)) || (swayOnly && t - this.drawnAt < 31)) { again(); return; }
    const gap = this.last ? (t - this.last) / 1000 : 0, dt = gap <= 0 || gap > 0.25 ? 1 / 60 : Math.min(0.1, gap); this.dirty = false; let go = false;
    for (let i = 0; i < this.runs.length; i++) { const r = this.runs[i]!, p = this.hold ?? clamp((t - r.t0) / r.ms); r.f(p); go = true; if (p >= 1) { this.runs.splice(i--, 1); r.ok(); } }
    if (go) this.shadeDirty = true; if (this.eye.step(dt)) go = true; if (this.sway(dt)) go = true; const b = this.bigness(); if (Math.abs(b - this.grow) > 0.004) { this.grow = b; this.stand(); this.shadeDirty = true; } if (this.bits.step(dt, this.eye.cam.quaternion)) go = true;
    this.draw(); this.drawnAt = t; if (act) this.watch(gap); if (go || this.dirty) { this.last = t; again(); } else this.last = 0;
  };
  private sway(dt: number): boolean {
    const e = this.eye; if (this.real || !this.swaying || this.swayFor <= 0 || (handheld && this.level === 0)) { if (!e.sway) return false; e.sway *= Math.exp(-dt * 2.5); if (Math.abs(e.sway) < 0.01) e.sway = 0; e.refresh(); return true; }
    this.swayFor -= dt; this.swayT += dt; const want = Math.sin(this.swayT * 0.22) * Math.min(1, this.swayFor / 4), was = e.sway; e.sway += (want - e.sway) * Math.min(1, dt * 1.5); if (was !== e.sway) e.refresh(); return true;
  }
  /** Behind title and lobby the eye sways a little; off: a still picture. */
  calm(on: boolean) { this.swaying = !on; if (!on) this.swayFor = handheld ? 25 : Infinity; this.wake(); }
  private draw() {
    if (this.dead || !this.now) return; const t0 = performance.now(), full = !handheld && this.level > 0, near = this.eye.ppu > 58 && this.level > 0, info = this.pipe.r.info; info.reset(); this.follow(this.now);
    // The shadows of what stands still get a picture of their own on phones, so that no single one is much more work than the others.
    if (handheld && this.stillDirty && this.pictures) { this.pipe.shade(this.scene, true, true); this.stillDirty = false; this.dirty = this.shadeDirty = true; return; }
    if (this.shadeDirty) { this.pipe.shade(this.scene, this.stillDirty); this.shadeDirty = this.stillDirty = false; }
    // Phones: the full models are for a close look only.
    this.eye.cam.updateMatrixWorld(); this.view.setFromProjectionMatrix(W4.multiplyMatrices(this.eye.cam.projectionMatrix, this.eye.cam.matrixWorldInverse)); this.fine(full || near); this.pipe.draw(this.scene, this.eye.cam); this.pictures++; this.stats.draws = info.render.calls; this.stats.triangles = info.render.triangles; this.stats.ms = performance.now() - t0; this.count++; if (t0 - this.since > 1000) { if (t0 - this.since < 1400) fps.value = this.count; this.count = 0; this.since = t0; }
  }
  private view = new THREE.Frustum();
  private fine(on: boolean) {
    // Phones draw one side of the board in full, the one that is looked at, and the tokens near it.
    this.eye.spot(V); let best = on && handheld ? 3 : Infinity, close: Thing | null = null; for (const c of this.chunks) if (c.seen(this.view)) { const d = c.far(V); if (d < best) { best = d; close = c; } } for (const c of this.chunks) c.detail(on && (!handheld || c === close));
    this.dice.detail(on); this.built.detail(on); this.moving.detail(on); for (const t of this.tokens.values()) t.thing.detail(on && (!handheld || Math.hypot(t.x - V.x, t.z - V.z) < 1.4));
  }
  private count = 0; private since = 0;
  /** Too slow for a while: first fewer pictures a second (phones), then a simpler picture. */
  private watch(gap: number) {
    if (settings.value.quality !== 'auto' || gap <= 0 || gap > 0.6 || document.hidden) return; this.watched += gap; if (this.watched < 1) return; const slow = gap > (handheld ? Math.max(pace.late, 1 / 58) : 1 / 45); this.late = Math.max(0, this.late + (slow ? gap : -gap * 0.4)); if (this.late < 1.5) return; this.late = 0; this.watched = 0;
    if (handheld && pace.ease()) return; if (this.tier > 0) { this.tier--; this.fit(); } else if (handheld) pace.limit = 30;
  }
  debug() { return { draws: this.stats.draws, triangles: this.stats.triangles, pictures: this.pictures, size: [this.pipe?.w ?? 0, this.pipe?.h ?? 0] as [number, number], tier: TIERS[this.level], ms: this.stats.ms, missing: [...SQUARES.keys()].filter(STANDS).map(figureId).filter((id) => !this.models.has(id)) }; }
  /** Pictures of tokens and landmarks for the screens, one at a time whenever nothing else is going on. */
  private async takePictures() { const quiet = () => new Promise<void>((r) => setTimeout(() => { const f = () => (this.raf && this.swayFor <= 0 ? setTimeout(f, 200) : r()); f(); }, 60)); const made: Record<string, string> = {}, snap = snapshots(this.pipe, handheld ? 176 : 224); for (const [key, id] of [...TOKENS.map((t) => [`token:${t.id}`, `pieces.token_${t.id}`]), ...SQUARES.filter((q) => STANDS(q.i) && this.models.has(figureId(q.i))).map((q) => [`place:${q.i}`, figureId(q.i)])] as [string, string][]) { await quiet(); if (this.dead) break; made[key] = snap(this.model(id)); if (key === `token:${TOKENS[TOKENS.length - 1]!.id}`) pictures.value = { ...made }; } pictures.value = made; snap(null); this.dirty = this.shadeDirty = true; this.wake(); }

  /* ---------- where the eye looks ---------- */
  private close(i: number) { const p = isCorner(i) ? spot(i) : spot(i, 0, 0.9); this.eye.go(p.x, p.z, Math.max(2, this.eye.zoomFor(handheld ? 78 : 120))); }
  /** Upright windows show the whole board small: there the eye comes nearer and stays longer. */
  private get upright() { return this.canvas.clientWidth < this.canvas.clientHeight; }
  look(square: number) { this.pinned = false; this.mine = true; this.hands = performance.now() + 2500; clearTimeout(this.quiet); this.close(square); this.wake(); }
  overview(on: boolean) { this.pinned = on; this.mine = false; this.hands = 0; this.eye.back(); this.wake(); }
  mark(squares: readonly number[], color = '#ffb62e') { this.marked = { squares, color: rgb(color) }; if (this.now && this.ready) { this.flat(this.now); this.wake(); } }
  /** Goes to where something happens so that all these points are in the picture. */
  /** Moves so that all these points are seen, with `room` units round them. */
  private aim(pts: [number, number][], most = 1.7, room = 5) {
    if (!settings.value.follow || this.pinned || performance.now() < this.hands) return; this.mine = false; let l = 1e9, r = -1e9, u = -1e9, d = 1e9; for (const [x, z] of pts) { V.set(x, 0, z); const a = V.dot(RIGHT), b = V.dot(ABOVE); l = Math.min(l, a); r = Math.max(r, a); d = Math.min(d, b); u = Math.max(u, b); }
    const e = edges.value, w = this.canvas.clientWidth - e.l - e.r, h = this.canvas.clientHeight - e.t - e.b, zoom = clamp(Math.min(this.eye.zoomFor(w / (r - l + room)), this.eye.zoomFor(h / (u - d + room - 1))), 1, w < h ? most * 1.25 : most), a = (l + r) / 2, b = (u + d) / 2 / -ABOVE.x / 2;
    const k = 0.86; this.eye.go((a * RIGHT.x - b) * k, (a * RIGHT.z - b) * k, zoom, 0.55); // a little towards the middle: less bare wood
  }

  /* ---------- what happens ---------- */
  async play(step: Step, seats: readonly BusinessSeat[], speed: number): Promise<void> {
    try {
      this.seats = seats; this.stop(); this.real = step.s; this.swayFor = 0; if (!this.ready) return; const ms = lasts(step.e) * (FACTOR[speed] ?? 1) * this.slow, before = this.now ?? step.s; if (ms < 40 || document.hidden || this.dead) { this.place(step.s); return; }
      const show: Show = (this.show = { over: false }); this.now = step.s; let timer: ReturnType<typeof setTimeout> | undefined;
      // The timer also ends it when no pictures are made, for example because the page is in the background.
      await Promise.race([this.act(step.e, before, step.s, ms, show).catch((e) => { if (e !== CUT) console.warn('table', e); }), new Promise<void>((r) => { timer = setTimeout(r, ms + 200); })]); clearTimeout(timer);
      if (this.show === show) { this.stop(); this.place(step.s); this.quiet = setTimeout(() => { if (settings.value.follow && !this.mine && !this.pinned && !this.eye.atHome) { this.eye.back(0.7); this.wake(); } }, this.upright ? 2600 : 1100); }
    } catch (e) { console.warn('table', e); this.stop(); if (this.ready) this.place(step.s); }
  }
  private act(e: GameEvent, was: GameState, s: GameState, ms: number, show: Show): Promise<void> {
    switch (e.k) {
      case 'dice': return this.throwing(e.id, [e.a, e.b], ms, show); case 'move': return this.walk(e, ms, show); case 'pay': return this.pay(e.from, e.to, e.amount, was, s, ms, show);
      case 'deed': case 'auction': case 'unsold': return this.deal(e.deed, was, s, ms, show); case 'card': return this.card(e.deck, e.n, ms, show); case 'jail': return this.jail(e.id, ms, show); case 'free': return this.free(e.id, ms, show);
      case 'build': case 'unbuild': return this.construct(e.deed, e.k === 'build', was, s, ms, show); case 'mortgage': return this.pledge(e.deed, e.on, was, s, ms, show); case 'bid': return this.bid(e.id, ms, show); case 'bankrupt': return this.bankrupt(e.id, ms, show); case 'over': return this.over(e.id, s, ms, show);
      case 'turn': case 'first': case 'debt': return this.call(e.id, e.k, s, ms, show); case 'offer4': { const p = spot(e.deed); this.aim([[p.x, p.z]]); return this.run(show, ms, () => {}); } default: return this.run(show, Math.min(ms, 60), () => {});
    }
  }
  private async throwing(id: number, n: [number, number], ms: number, show: Show) {
    const from = matSpot(id), old = [0, 1].map((i) => ({ p: this.dieAt[i]!.clone(), q: new THREE.Quaternion() })), t = throwDice(n, from.x, from.z), first = [0, 1].map((i) => { const p = new THREE.Vector3(), q = new THREE.Quaternion(); along(t, i as 0 | 1, 0, p, q); return { p, q }; }); for (const i of [0, 1] as const) if (this.thrown) along(this.thrown, i, 1, W, old[i]!.q); else lying(n[i]!, DICE[i]!.yaw, old[i]!.q);
    this.thrown = t; this.faces = n.join(); this.aim([[DICE[0].x, DICE[0].z], [DICE[1].x, DICE[1].z], [0.4, 0.4]], 1.45); let dusty = false;
    await this.run(show, ms * 0.98, (p) => {
      const a = part(p, 0, 0.17), b = part(p, 0.17, 0.74); // picked up, then thrown
      for (const i of [0, 1] as const) { if (b <= 0) { W.lerpVectors(old[i]!.p, first[i]!.p, ease(a)); W.y += Math.sin(a * Math.PI) * 0.5; Q.slerpQuaternions(old[i]!.q, first[i]!.q, ease(a)); } else along(t, i, b, W, Q); this.die(i, W, Q); }
      if (b > 0.28 && !dusty) { dusty = true; for (const i of [0, 1] as const) this.bits.dust(this.dieAt[i]!.x, this.dieAt[i]!.z, 4, 0.5); }
    });
  }
  private token(id: number) { const t = this.tokens.get(id); if (t) t.busy = true; return t; }
  private async walk(e: { id: number; from: number; to: number; steps: number; straight: boolean }, ms: number, show: Show) {
    const t = this.token(e.id); if (!t) return; const n = Math.min(39, Math.abs(e.steps)), dir = Math.sign(e.steps) || 1, from = { x: t.x, z: t.z, yaw: t.yaw, size: t.size }; t.at = e.to; t.jailed = e.straight && e.to === 10 && !!this.real?.players.find((p) => p.id === e.id)?.jailed; if (this.real) this.rows(this.real);
    const goal = () => { const size = this.sizeAt(t), q = tokenSpot(t.at, t.k, t.n, t.jailed, 0.17 * size); return { x: q.x, z: q.z, yaw: isCorner(t.at) ? 0.5 : LOOKS[sideOf(t.at)]!, size }; };
    if (e.straight || !n) { const g = goal(); this.aim([[from.x, from.z], [g.x, g.z]], 1.35); const far = Math.hypot(g.x - from.x, g.z - from.z), high = 1 + far * 0.12; await this.run(show, ms * 0.97, (p) => { const q = ease(part(p, 0.04, 0.86)), to = goal(); t.x = mix(from.x, to.x, q); t.z = mix(from.z, to.z, q); t.y = Math.sin(q * Math.PI) * high; t.yaw = from.yaw + (to.yaw + 6.28319 - from.yaw) * q; t.size = mix(from.size, to.size, q); const l = part(p, 0.86, 1); t.squash = 1 - Math.sin(l * Math.PI) * 0.22 * (1 - l * 0.4); this.pose(t); if (l > 0 && l < 0.2) this.puff(t); }); return; }
    const way = Array.from({ length: n }, (_, i) => (e.from + dir * (i + 1) + 80) % 40), pts = way.map((q) => { const p = spot(q); return [p.x, p.z] as [number, number]; }); this.aim([[from.x, from.z], ...pts]); let step = -1; const a = { ...from }, b = { ...from };
    await this.run(show, ms * 0.96, (p) => {
      const f = Math.min(n - 1e-6, part(p, 0, 0.93) * n), i = Math.floor(f), q = f - i, end = part(p, 0.93, 1);
      while (step < i) { step++; if (step) { Object.assign(a, b); this.onHop?.(); } if (step === n - 1) Object.assign(b, goal()); else { const w = way[step]!, z = tokenSpot(w, 0, 1); b.x = z.x; b.z = z.z; b.yaw = isCorner(w) ? LOOKS[sideOf(w)]! : LOOKS[sideOf(w)]!; b.size = Math.min(this.grow, 1.6); } if (this.upright) this.aim([[a.x, a.z], [goal().x, goal().z]], 1.7, 3.4); }
      if (end <= 0) { const m = ease(clamp(q * 1.12 - 0.06)); t.x = mix(a.x, b.x, m); t.z = mix(a.z, b.z, m); t.y = 4 * q * (1 - q) * 0.42; t.yaw = turnTo(a.yaw, b.yaw, m); t.size = mix(a.size, b.size, m); t.squash = 1 + 0.12 * Math.sin(q * Math.PI) - 0.2 * Math.max(0, 1 - q * 6) - 0.14 * Math.max(0, q * 6 - 5); }
      else { t.x = b.x; t.z = b.z; t.y = 0; t.yaw = b.yaw; t.size = b.size; t.squash = 1 - 0.24 * Math.sin(end * Math.PI) * (1 - end * 0.5); } this.pose(t); if (end > 0 && end < 0.25) this.puff(t);
    });
  }
  /** For the lab: everything takes so many times longer, or stands still at this part (0..1) of the movement. */ slow = 1; hold: number | null = null;
  /** Called at every hop, for the sound. */ onHop: (() => void) | null = null;
  private puffed = 0; private puff(t: Token) { const n = performance.now(); if (n - this.puffed < 250) return; this.puffed = n; this.bits.dust(t.x, t.z, 6, 0.42 * t.size); }
  private async pay(from: number, to: number, amount: number, was: GameState, s: GameState, ms: number, show: Show) {
    // What is paid leaves its stack at once, what is received arrives at the end.
    const cash: Record<number, number> = {}, old = was.players.find((p) => p.id === to); if (old) cash[to] = old.cash; this.lay(s, cash); const list = notesFor(amount, handheld ? 5 : 8), a = matSpot(from || 1), b = matSpot(to || 1), A = from ? a : BANK, B = to ? b : BANK; this.aim([[A.x * 0.8, A.z * 0.8], [B.x * 0.8, B.z * 0.8]], 1.2);
    const fly = list.map((k, i) => ({ i: this.notes.loan(CELL.note(k), CELL.note(k), NOTE_SIDE[k]!), a: stack(from, k), b: stack(to, k), t: list.length > 1 ? (i / (list.length - 1)) * 0.42 : 0, s: i % 2 ? 1 : -1 }));
    await this.run(show, ms * 0.97, (p) => { for (const f of fly) { const q = part(p, f.t, f.t + 0.56); if (q <= 0) { this.notes.hide(f.i); continue; } const m = ease(q), arc = Math.sin(q * Math.PI), x = mix(f.a.x, f.b.x, m), z = mix(f.a.z, f.b.z, m), size = mix(f.a.size, f.b.size, m) * (1 + arc * 0.25); E.set(Math.sin(q * 6.28) * 0.5 * f.s * arc, turnTo(f.a.yaw, f.b.yaw, m), Math.sin(q * 9.4) * 0.35 * arc); this.notes.move(f.i, M.compose(V.set(x, mix(f.a.y, f.b.y, m) + 0.3 + arc * 1.7, z), Q.setFromEuler(E), S.set(size, 0.012, size))); } });
  }
  private async deal(i: number, was: GameState, s: GameState, ms: number, show: Show) {
    const a = deedPoses(was).get(i)!, b = deedPoses(s).get(i)!; this.lay(s, {}, i); const own = s.deeds[i]?.owner ?? 0, had = was.deeds[i]?.owner ?? 0, news = own && own !== had; this.raise(s, i); this.moving.set(news ? this.flag(i, own, !!s.deeds[i]?.mortgaged) : []); this.moving.node.visible = !!news; this.moving.node.position.set(0, 0, 0); this.moving.node.scale.setScalar(1);
    const deck = (p: Pose) => p.x === DECKS.deeds.x && p.z === DECKS.deeds.z, k = this.cards.loan(CELL.deed(i), CELL.back, WHITE), q = spot(i); this.aim(own ? [[q.x, q.z], [b.x * 0.85, b.z * 0.85]] : [[0, 0]], 1.35); const high = 1.1 + Math.hypot(a.x - b.x, a.z - b.z) * 0.08;
    await this.run(show, ms * 0.97, (p) => {
      const f = part(p, 0, news ? 0.74 : 0.9), m = ease(f), arc = Math.sin(f * Math.PI), size = mix(a.size, b.size, m) * (1 + arc * 0.2), flip = (deck(a) ? 1 - m : 0) + (deck(b) ? m : 0); E.set(mix(a.tilt, b.tilt, m) + arc * 0.25, turnTo(a.yaw, b.yaw, m), 0, 'YXZ'); Q.setFromEuler(E).multiply(R.setFromAxisAngle(FORE, flip * Math.PI));
      this.cards.move(k, M.compose(V.set(mix(a.x, b.x, m), mix(a.y, b.y, m) + arc * high + 0.02, mix(a.z, b.z, m)), Q, S.set(size, 0.014, size))); if (news) { const g = part(p, 0.5, 1); this.moving.node.visible = g > 0; this.moving.node.position.y = drop(g) * 1.3; }
    });
  }
  private async card(deck: 'chance' | 'community', n: number, ms: number, show: Show) {
    this.sheets.show(deck, n); const c = this.held, d = DECKS[deck], a = new THREE.Vector3(d.x, deckHigh(16) + 0.02, d.z), b = new THREE.Vector3(), qa = new THREE.Quaternion().setFromAxisAngle(UP, d.yaw).multiply(new THREE.Quaternion().setFromAxisAngle(FORE, Math.PI)), qb = new THREE.Quaternion(), flat = new THREE.Quaternion().setFromAxisAngle(X, Math.PI / 2), far = 0.56; c.begin(); c.loan(CELL.face, CELL.under, WHITE); this.aim([[0, 0]], 1.1);
    await this.run(show, ms * 0.98, (p) => {
      const e = edges.value, w = this.canvas.clientWidth, h = this.canvas.clientHeight, fw = w - e.l - e.r, fh = h - e.t - e.b, cam = this.eye.cam, dist = cam.position.distanceTo(V.set(cam.position.x, 0, cam.position.z)) / TO_EYE.y * far, unit = (2 * dist * Math.tan((cam.fov * Math.PI) / 360)) / h, big = Math.min(fw * 0.84, fh * 0.6 * 1.4, 560) * unit;
      // In the middle of what the screens leave free; the eye's own shift is already in its picture.
      cam.getWorldDirection(V); b.copy(cam.position).addScaledVector(V, dist); qb.copy(cam.quaternion).multiply(flat); const up = ease(part(p, 0, 0.17)), down = ease(part(p, 0.87, 1)), k = up * (1 - down), size = mix(CARD.w, big, k); W.lerpVectors(a, b, k); W.y += Math.sin(k * Math.PI) * 0.6; Q.slerpQuaternions(qa, qb, clamp(k * 1.15 - 0.15)); c.move(0, M.compose(W, Q, S.set(size, 0.014 * (size / CARD.w), size)));
    });
  }
  private async jail(id: number, ms: number, show: Show) {
    const t = this.token(id), g = this.cage.node; if (!t) return; const a = { x: t.x, z: t.z, yaw: t.yaw }; t.at = 10; t.jailed = true; if (this.real) this.rows(this.real); const b = tokenSpot(10, t.k, t.n, true), far = Math.hypot(a.x - b.x, a.z - b.z) > 0.3, start = far ? 0.45 : 0.08; this.aim([[b.x, b.z]], 1.8); const s0 = t.size, s1 = this.sizeAt(t), w = s1 * 0.62;
    // The bars come down round the token and are gone again: afterwards it stands in front of the gate.
    g.position.set(b.x, 0, b.z); g.rotation.y = Math.PI / 4; await this.run(show, ms * 0.97, (p) => { if (far) { const q = ease(part(p, 0, 0.45)); t.x = mix(a.x, b.x, q); t.z = mix(a.z, b.z, q); t.y = Math.sin(q * Math.PI) * 1.4; } t.yaw = turnTo(a.yaw, 0.5, part(p, 0, 0.4)); t.size = mix(s0, s1, part(p, 0, 0.4)); const f = part(p, start, start + 0.3), o = part(p, 0.86, 1); g.visible = f > 0 && o < 1; g.position.y = drop(f) * 2.4 + o * o * 1.6; const q = w * (1 - o * o); g.scale.set(q, q * 1.35, q); this.pose(t); });
  }
  /** Out of jail: with a spin over to the lane of the Rest House. */
  private async free(id: number, ms: number, show: Show) { const t = this.token(id); if (!t) return; const a = { x: t.x, z: t.z, size: t.size }; t.jailed = false; if (this.real) this.rows(this.real); const s1 = this.sizeAt(t), b = tokenSpot(10, t.k, t.n, false); this.aim([[b.x, b.z]], 1.7); await this.run(show, ms * 0.95, (p) => { const q = ease(part(p, 0.05, 0.9)); t.x = mix(a.x, b.x, q); t.z = mix(a.z, b.z, q); t.size = mix(a.size, s1, q); t.y = Math.sin(q * Math.PI) * 0.7; t.yaw = 0.5 + q * 6.28319; this.pose(t); }); }
  private async construct(i: number, up: boolean, was: GameState, s: GameState, ms: number, show: Show) {
    const n = (up ? s : was).deeds[i]!.houses, q = spot(i, 0, houseLine(i)), o = s.deeds[i]!.owner; this.raise(s, i); this.moving.set([...this.bricks(i, n)]); const m = this.moving.node; m.visible = true; m.scale.setScalar(1); m.position.set(0, 0, 0); const rest = this.flag(i, o, false); this.built.set([...this.restOf(s, i), ...rest, ...(up ? [] : this.bricks(i, s.deeds[i]!.houses))]); this.builtKey = ''; this.stillDirty = true; this.aim([[q.x, q.z]], 1.9); let dusty = false;
    await this.run(show, ms * 0.96, (p) => { m.position.y = up ? drop(p) * 1.8 : p * p * 2.2; m.visible = up || p < 0.98; if (up && p > 0.5 && !dusty) { dusty = true; this.bits.dust(q.x, q.z, 7, 0.5); } });
  }
  private restOf(s: GameState, skip: number): Piece[] { const l: Piece[] = []; s.deeds.forEach((d, i) => { if (d && i !== skip) l.push(...this.bricks(i, d.houses), ...this.flag(i, d.owner, d.mortgaged)); }); return l; }
  private async pledge(i: number, on: boolean, was: GameState, s: GameState, ms: number, show: Show) {
    const o = s.deeds[i]!.owner || was.deeds[i]!.owner, q = flagSpot(i), m = this.moving.node; this.raise(s, i); this.moving.set(this.flag(i, o, on).map((p) => ({ ...p, m: at(-q.x, 0, -q.z).multiply(p.m) }))); m.visible = true; m.position.set(q.x, 0, q.z); this.aim([[q.x, q.z]], 1.5); await this.run(show, ms, (p) => { const a = Math.sin(p * Math.PI); m.position.y = a * 0.35; m.rotation.x = 0; m.rotation.y = (1 - ease(p)) * (on ? -3.4 : 3.4); }); m.rotation.set(0, 0, 0);
  }
  private async bid(id: number, ms: number, show: Show) { const r = this.marks.loan(COLORS[id - 1]!, 0.9, 2, 0.14, 0.4), m = matSpot(id); await this.run(show, ms, (p) => { const g = 0.15 + p * 0.5; this.marks.at(r, m.x, m.z, m.yaw, MAT.w + g, MAT.d + g, LOW + 0.007); this.marks.tone(r, COLORS[id - 1]!, 1 - p); }); }
  /** Whose turn it is, who begins, who owes: the token jumps and a ring runs out from under it. */
  private async call(id: number, why: 'turn' | 'first' | 'debt', s: GameState, ms: number, show: Show) {
    this.lay(s); const t = this.token(id); if (!t) return; this.aim(this.upright ? [[t.x, t.z]] : [[t.x, t.z], [t.x * 0.4, t.z * 0.4]], this.upright ? 1.7 : 1.3); if (why === 'first') this.bits.confetti(t.x, 0.6, t.z, 26, 2.4, 4.4, [COLORS[id - 1]!, GOLD, WHITE]); const x = t.x, r = this.marks.loan(COLORS[id - 1]!, 1, 1, 0.82), n = why === 'first' ? 3 : 1;
    await this.run(show, ms * 0.96, (p) => { const q = (p * n) % 1, w = (0.6 + out3(q) * 1.1) * t.size; if (why === 'debt') { t.x = x + Math.sin(p * 25) * 0.06 * (1 - p); this.marks.at(r, t.x, t.z, 0, 0, 0); } else { t.y = p < 1 ? Math.sin(q * Math.PI) * 0.4 : 0; t.squash = 1 + 0.12 * Math.sin(q * Math.PI); this.marks.at(r, t.x, t.z, 0, w, w, 0.008); this.marks.tone(r, COLORS[id - 1]!, 1 - q); } this.pose(t); });
  }
  private async bankrupt(id: number, ms: number, show: Show) { const t = this.token(id); if (!t) return; t.thing.node.visible = true; this.aim([[t.x, t.z]], 1.9); const x = t.x; let dusty = false; await this.run(show, ms * 0.97, (p) => { t.x = x + Math.sin(p * 60) * 0.05 * (1 - part(p, 0, 0.2)); const f = part(p, 0.18, 0.5); t.fall = f < 0.7 ? (f / 0.7) ** 2 : 1 - 0.1 * Math.sin(((f - 0.7) / 0.3) * Math.PI); if (f >= 0.7 && !dusty) { dusty = true; this.bits.dust(t.x + RIGHT.x * 0.2, t.z + RIGHT.z * 0.2, 9, 0.7); } const g = ease(part(p, 0.74, 1)); t.y = -g * 0.1; t.squash = 1; t.size = this.sizeAt(t) * (1 - g); this.pose(t); }); t.thing.node.visible = false; }
  private async over(id: number, s: GameState, ms: number, show: Show) {
    const g = this.trophy.node; this.aim([[0, 0]], 1.35); g.visible = true; const c = [COLORS[id - 1]!, ...PARTY]; let n = 0; this.lay(s); await this.run(show, ms * 0.97, (p) => { const q = back(part(p, 0, 0.55)); g.scale.setScalar(Math.max(0.01, 2.1 * q)); g.position.y = 0; g.rotation.y = Math.PI / 4 + (1 - out3(part(p, 0, 0.9))) * 9; if (p > n * 0.22 + 0.25 && n < 3) { n++; this.bits.confetti((n - 2) * 1.3, 1.6, (2 - n) * 1.3, handheld ? 40 : 70, 4.6, 6.2, c); } });
  }
  dispose() { this.stop(); cancelAnimationFrame(this.raf); this.ready = false; this.stops.forEach((f) => f()); this.pipe?.r.dispose(); }
}
const SIMPLE = { 'pieces.house_green': gable('#2a9850', '#1f9a50', 0.19, 0.095, 0.185, 0.155), 'pieces.house_red': gable('#d43c34', '#cf2f2a', 0.19, 0.095, 0.185, 0.155), 'pieces.hotel': gable('#3478cc', '#2a72c8', 0.31, 0.2, 0.315, 0.21) };
const W4 = new THREE.Matrix4(), SHADE_TONE = rgb('#3a2210'), FORE = new THREE.Vector3(0, 0, 1);
