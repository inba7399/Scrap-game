/** What the client and the server say to each other. Rare messages are JSON, frequent ones are binary. */
import type { PartId } from './catalog.ts';
import type { Placed } from './geom.ts';
import { RUNNER_KEYS, type Runner, type SimEvent } from './sim.ts';

export type Phase = 'lobby' | 'vote' | 'draft' | 'build' | 'ready' | 'run' | 'score' | 'results';
export type Length = 'short' | 'normal' | 'long';
export interface Settings { length: Length; gadgets: boolean; level: string | 'vote' }
export const TARGET: Record<Length, number> = { short: 15, normal: 25, long: 40 };

export interface Seat {
  id: number; name: string; ch: number; bot: boolean; online: boolean; ready: boolean;
  /** Joined in the middle of a match and waits for the next round. */ waiting: boolean;
  score: number; wins: number;
}
export type AwardKind = 'goal' | 'easy' | 'first' | 'coin' | 'trap' | 'brave';
export interface Award { pid: number; kind: AwardKind; bolts: number }
export interface DraftSlot { type: PartId; by: number }
export interface Hand { type: PartId; left: number }

export interface RoomState {
  code: string; phase: Phase; round: number; host: number; settings: Settings; seats: Seat[];
  /** Server time in ms when the phase ends. 0: no limit. */ ends: number;
  level: string; votes: Record<number, string>;
  draft: DraftSlot[]; /** Server time from which a player may pick. */ opens: Record<number, number>;
  hands: Record<number, Hand>; placed: Placed[];
  /** Server time of tick 0. */ runAt: number; endTick: number;
  awards: Award[]; removed: number[]; winner: number;
}

export type ClientMsg =
  | { t: 'create' | 'join'; v: number; code?: string; token: string; name: string; ch: number }
  | { t: 'seat'; name: string; ch: number }
  | { t: 'unseat' | 'giveup'; id: number }
  | { t: 'who'; id: number; name?: string; ch?: number }
  | { t: 'ready'; id: number; on: boolean }
  | { t: 'set'; s: Partial<Settings> }
  | { t: 'bot'; add: boolean } | { t: 'start' } | { t: 'next' } | { t: 'leave' }
  | { t: 'vote'; id: number; level: string }
  | { t: 'draft'; id: number; slot: number }
  | { t: 'cursor' | 'place'; id: number; gx: number; gy: number; o: number }
  | { t: 'emote'; id: number; n: number }
  | { t: 'ping'; c: number };

export type ServerMsg =
  | { t: 'welcome'; code: string; mine: number[] }
  | { t: 'mine'; mine: number[] }
  | { t: 'state'; s: RoomState; now: number }
  | { t: 'cursor'; id: number; gx: number; gy: number; o: number }
  | { t: 'no'; id: number; why: string }
  | { t: 'ev'; e: SimEvent[] }
  | { t: 'emote'; id: number; n: number }
  /** A bomb went off while building. x, y: its middle. gone: the parts it took along. */
  | { t: 'boom'; id: number; type: PartId; x: number; y: number; gone: number[] }
  | { t: 'pong'; c: number; s: number }
  | { t: 'error'; code: 'full' | 'nocode' | 'version' | 'closed'; msg: string };

export interface InputFrame { mx: number; my: number; btn: number }
export const BIN = { INPUT: 1, SNAP: 2 } as const;

export function packInput(pid: number, tick: number, f: readonly InputFrame[]): Uint8Array<ArrayBuffer> {
  const b = new Uint8Array(7 + f.length * 3), v = new DataView(b.buffer);
  b[0] = BIN.INPUT; b[1] = pid; v.setUint32(2, tick, true); b[6] = f.length;
  f.forEach((q, i) => { v.setInt8(7 + i * 3, q.mx); v.setInt8(8 + i * 3, q.my); b[9 + i * 3] = q.btn; });
  return b;
}
export function readInput(b: Uint8Array): { pid: number; tick: number; frames: InputFrame[] } | null {
  if (b.length < 7 || b.length !== 7 + b[6]! * 3) return null;
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), frames: InputFrame[] = [];
  for (let i = 0; i < b[6]!; i++) frames.push({ mx: v.getInt8(7 + i * 3), my: v.getInt8(8 + i * 3), btn: b[9 + i * 3]! & 7 });
  return { pid: b[1]!, tick: v.getUint32(2, true), frames };
}

export const FLAG = { RIGHT: 1, GROUND: 2, CLIMB: 4, HELD: 8, SNAG: 16, SAFE: 32, PLATE: 64, COIN: 128 } as const;
/** The part of a runner that other players see. */
export interface Ghost { id: number; st: number; tick: number; x: number; y: number; vx: number; vy: number; flags: number; wall: number; gt: number }
export interface Snap { tick: number; all: Ghost[]; own: Runner[] }

const GHOST = 28, OWN = RUNNER_KEYS.length * 8;
export function flagsOf(r: Runner, coin: boolean): number {
  return (r.face > 0 ? FLAG.RIGHT : 0) | (r.ground ? FLAG.GROUND : 0) | (r.climb ? FLAG.CLIMB : 0) | (r.held ? FLAG.HELD : 0) | (r.snag ? FLAG.SNAG : 0) | (r.inv > r.tick ? FLAG.SAFE : 0) | (r.shield ? FLAG.PLATE : 0) | (coin ? FLAG.COIN : 0);
}
export function packSnap(tick: number, all: readonly Runner[], coins: ReadonlySet<number>, own: readonly Runner[]): Uint8Array<ArrayBuffer> {
  const b = new Uint8Array(7 + all.length * GHOST + own.length * OWN), v = new DataView(b.buffer);
  b[0] = BIN.SNAP; v.setUint32(1, tick, true); b[5] = all.length; b[6] = own.length;
  let o = 7;
  for (const r of all) {
    b[o] = r.id; b[o + 1] = r.st; v.setUint32(o + 2, r.tick, true);
    v.setFloat32(o + 6, r.x, true); v.setFloat32(o + 10, r.y, true); v.setFloat32(o + 14, r.vx, true); v.setFloat32(o + 18, r.vy, true);
    b[o + 22] = flagsOf(r, coins.has(r.id)); v.setInt8(o + 23, r.wall); b[o + 24] = r.gt; o += GHOST;
  }
  for (const r of own) { RUNNER_KEYS.forEach((k, i) => v.setFloat64(o + i * 8, r[k], true)); o += OWN; }
  return b;
}
export function readSnap(b: Uint8Array): Snap {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), s: Snap = { tick: v.getUint32(1, true), all: [], own: [] };
  let o = 7;
  for (let i = 0; i < b[5]!; i++, o += GHOST) s.all.push({ id: b[o]!, st: b[o + 1]!, tick: v.getUint32(o + 2, true), x: v.getFloat32(o + 6, true), y: v.getFloat32(o + 10, true), vx: v.getFloat32(o + 14, true), vy: v.getFloat32(o + 18, true), flags: b[o + 22]!, wall: v.getInt8(o + 23), gt: b[o + 24]! });
  for (let i = 0; i < b[6]!; i++, o += OWN) { const r = {} as Runner; RUNNER_KEYS.forEach((k, j) => { r[k] = v.getFloat64(o + j * 8, true); }); s.own.push(r); }
  return s;
}
