/** What browser and server say to each other in Die-Cast Dash. Rare messages are JSON, frequent ones binary. Owner: online. */
import { HZ, KEY, type KartEvent } from './types.ts';
import type { RaceSetup } from './world.ts';

/** Raise it whenever messages, KartState or the driving change: old pages are then told to reload. */
export const KART_PROTOCOL = 2;
export const MS = 1000 / HZ;

export type KartPhase = 'lobby' | 'vote' | 'load' | 'race' | 'score' | 'results';
export interface RoomSettings { /** Races in a cup: 1, 3, 5. */ races: number; /** Index in CLASSES. */ speed: number; items: boolean; /** Bots fill the free places. */ fill: boolean; /** 0 easy, 1 normal, 2 hard. */ bots: number; track: string | 'vote' }
/** ready: in the lobby "I am ready", while loading "my track is loaded". wins: cups won in this room. No two people have the same paint. */
export interface KartSeat { id: number; name: string; paint: number; car: number; bot: boolean; online: boolean; ready: boolean; /** Came in the middle of a race and watches until the next. */ waiting: boolean; points: number; wins: number }
export interface Finish { id: number; place: number; /** Ticks, 0 if not finished. */ time: number; best: number; points: number }
export interface KartRoom {
  game: 'kart'; code: string; phase: KartPhase; /** 1.. */ race: number; host: number; settings: RoomSettings; seats: KartSeat[];
  /** Server time in ms at which the phase ends, 0: no limit. In a race: set when the first person has finished. */ ends: number; track: string; votes: Record<number, string>;
  /** Setup of the running race: order on the grid, and the seed. */ grid: number[]; seed: number; /** Server time of tick 0. */ startAt: number; laps: number;
  /** Phase score: the race that just ended, points = what it brought. Phase results: the whole cup, place = final place, points = all of them, time = 0. In order of places. */
  results: Finish[];
}
/** How the World of the running race is made, the same on every machine. */
export function setupOf(s: KartRoom): RaceSetup {
  return { entries: s.grid.map((id) => { const q = s.seats.find((k) => k.id === id); return { id, paint: q?.paint ?? 0, car: q?.car ?? 0 }; }), speed: s.settings.speed, items: s.settings.items, laps: s.laps, seed: s.seed };
}

export type KartClientMsg =
  | { t: 'create' | 'join'; v: number; code?: string; token: string; name: string; paint: number; car: number }
  | { t: 'seat'; name?: string; paint?: number; car?: number }
  | { t: 'ready'; on: boolean }
  | { t: 'set'; s: Partial<RoomSettings> }
  | { t: 'bot'; add: boolean } | { t: 'kick'; id: number }
  | { t: 'start' } | { t: 'next' } | { t: 'leave' }
  | { t: 'vote'; track: string }
  /** The track of this race is loaded and can be drawn. */
  | { t: 'loaded'; race: number }
  | { t: 'emote'; n: number }
  | { t: 'ping'; c: number };
export type KartServerMsg =
  /** me: our seat. It can come again with another number between two races. */
  | { t: 'welcome'; code: string; me: number }
  | { t: 'state'; s: KartRoom; now: number }
  | { t: 'no'; why: string }
  | { t: 'emote'; id: number; n: number }
  | { t: 'pong'; c: number; s: number }
  | { t: 'error'; code: 'full' | 'nocode' | 'version' | 'kicked' | 'moved'; msg: string };

export const BIN = { INPUT: 1, SNAP: 2 } as const;

/* ---------- inputs: the newest few ticks, each packet repeats some of the last one ---------- */
export const MAX_INPUTS = 40;
/** The last `n` ticks up to `tick` out of two rings (their length is a power of two, the entry of a tick is at tick % length). */
export function packInput(tick: number, n: number, steer: Int8Array, btn: Uint8Array): Uint8Array<ArrayBuffer> {
  const b = new Uint8Array(6 + n * 2); b[0] = BIN.INPUT; b[1] = tick; b[2] = tick >>> 8; b[3] = tick >>> 16; b[4] = tick >>> 24; b[5] = n;
  for (let i = 0; i < n; i++) { const k = (tick - n + 1 + i) & (steer.length - 1); b[6 + i * 2] = steer[k]! & 255; b[7 + i * 2] = btn[k]!; } return b;
}
const ALL_KEYS = KEY.GAS | KEY.BRAKE | KEY.DRIFT | KEY.ITEM | KEY.BACK;
/** Calls `f` for every tick in the packet, oldest first. False: not a proper packet. */
export function readInput(b: Uint8Array, f: (tick: number, steer: number, btn: number) => void): boolean {
  const n = b[5]!; if (b.length < 8 || b[0] !== BIN.INPUT || n < 1 || n > MAX_INPUTS || b.length !== 6 + n * 2) return false;
  const tick = (b[1]! | (b[2]! << 8) | (b[3]! << 16) | (b[4]! << 24)) >>> 0; if (tick < n) return false;
  for (let i = 0; i < n; i++) f(tick - n + 1 + i, Math.max(-127, (b[6 + i * 2]! << 24) >> 24), b[7 + i * 2]! & ALL_KEYS);
  return true;
}

/* ---------- events: a few bytes each ---------- */
const WHAT = ['rocket', 'seeker', 'comet', 'slime', 'fire', 'zap', 'storm', 'gold', 'hazard', 'squash'] as const, BY = ['drift', 'pad', 'wheels', 'turbo', 'trick', 'start', 'draft', 'gold'] as const;
type Field = 'u8' | 'i8' | 'u32' | 'f32' | 'what' | 'how';
const SIZE: Record<Field, number> = { u8: 1, i8: 1, u32: 4, f32: 4, what: 1, how: 1 };
const PID: [string, Field][] = [['pid', 'u8']], AT: [string, Field][] = [['x', 'f32'], ['y', 'f32'], ['z', 'f32']];
/** The order gives the numbers on the wire: only add at the end. */
const EVENTS: { [K in KartEvent['k']]: [string, Field][] } = {
  light: [['n', 'u8']], go: [], start: [...PID, ['q', 'i8']], hop: PID, land: PID, trick: PID, drift: PID, rescue: PID, fall: PID, shieldup: PID, shieldoff: PID, gold: PID, slip: PID,
  tier: [...PID, ['n', 'u8']], boost: [...PID, ['by', 'how']], box: [...PID, ['box', 'u8']], got: [...PID, ['item', 'u8']], use: [...PID, ['item', 'u8']], button: [...PID, ['n', 'u8']],
  wall: [...PID, ...AT, ['f', 'f32']], bump: [...PID, ['other', 'u8'], ['f', 'f32']], hit: [...PID, ['by', 'u8'], ['what', 'what']], blast: [...AT, ['r', 'f32'], ['what', 'what']], bounce: AT, zap: [...PID, ['to', 'u8']], storm: PID, loop: PID, scrape: [...PID, ['side', 'i8'], ['f', 'f32']], pins: [...PID, ['n', 'u8'], ['vx', 'f32'], ['vz', 'f32']],
  lap: [...PID, ['lap', 'u8'], ['time', 'u32']], finish: [...PID, ['place', 'u8'], ['time', 'u32']],
};
const KINDS = Object.keys(EVENTS) as KartEvent['k'][], LONG = KINDS.map((k) => 2 + EVENTS[k].reduce((a, q) => a + SIZE[q[1]], 0));
export interface Told { tick: number; e: KartEvent }

/* ---------- snapshots: a head for the person who gets it, the events since the last one, the world ---------- */
/** early: how many ticks before they were needed the inputs came in (the worst since the last snapshot), null: none came. used: newest tick of ours that the server has. */
export interface Snap { tick: number; used: number; early: number | null; events: Told[]; world: Uint8Array }
const HEAD = 12;
/** Everything but the head, which is written per person by `address`. */
export function packSnap(tick: number, events: readonly Told[], world: Uint8Array): Uint8Array<ArrayBuffer> {
  const list = events.length > 200 ? events.slice(-200) : events; let size = HEAD + world.length; for (const q of list) size += LONG[KINDS.indexOf(q.e.k)]!;
  const b = new Uint8Array(size), v = new DataView(b.buffer); b[0] = BIN.SNAP; b[1] = 127; v.setUint32(2, 0, true); b[6] = list.length; b[7] = 0; v.setUint32(8, tick, true); let o = HEAD;
  for (const { tick: t, e } of list) {
    const kind = KINDS.indexOf(e.k), q = e as unknown as Record<string, number | string>; b[o++] = kind; b[o++] = Math.min(255, Math.max(0, tick - t));
    for (const [f, type] of EVENTS[e.k]) { const n = q[f]!; if (type === 'f32') v.setFloat32(o, n as number, true); else if (type === 'u32') v.setUint32(o, n as number, true); else b[o] = type === 'what' ? WHAT.indexOf(n as never) : type === 'how' ? BY.indexOf(n as never) : (n as number); o += SIZE[type]; }
  }
  b.set(world, o); return b;
}
/** Early comes in quarters of a tick, -31 .. 31 ticks. */
export function address(b: Uint8Array, used: number, early: number | null) { b[1] = early === null ? 127 : Math.round(Math.max(-126, Math.min(126, early * 4))) & 255; b[2] = used; b[3] = used >>> 8; b[4] = used >>> 16; b[5] = used >>> 24; }
export function readSnap(b: Uint8Array): Snap | null {
  if (b.length < HEAD || b[0] !== BIN.SNAP) return null;
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), tick = v.getUint32(8, true), events: Told[] = []; let o = HEAD;
  for (let i = 0; i < b[6]!; i++) {
    const k = KINDS[b[o]!]; if (!k) return null; const e: Record<string, number | string> = { k }, t = tick - b[o + 1]!; o += 2;
    for (const [f, type] of EVENTS[k]) { e[f] = type === 'f32' ? v.getFloat32(o, true) : type === 'u32' ? v.getUint32(o, true) : type === 'i8' ? v.getInt8(o) : type === 'what' ? WHAT[b[o]!]! : type === 'how' ? BY[b[o]!]! : b[o]!; o += SIZE[type]; }
    events.push({ tick: t, e: e as unknown as KartEvent });
  }
  const early = v.getInt8(1); return { tick, used: v.getUint32(2, true), early: early === 127 ? null : early / 4, events, world: b.subarray(o) };
}
