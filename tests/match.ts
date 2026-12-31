import { MS_PER_TICK } from '../shared/const.ts';
import type { RoomState, ServerMsg } from '../shared/protocol.ts';
import { Room } from '../shared/room.ts';

/** A room with a clock that the test turns by hand. */
export function make(seed = 5) {
  const got: Record<number, ServerMsg[]> = {}, snaps: Uint8Array[] = []; let bytes = 0;
  const room = new Room('TEST', (c, d) => { bytes += d.length; if (typeof d === 'string') (got[c] ??= []).push(JSON.parse(d)); else snaps.push(d); }, seed);
  let now = 1000;
  const go = (ms: number, each?: () => void) => { for (const end = now + ms; now < end; now += MS_PER_TICK) { room.tick(now); each?.(); } };
  const until = (ok: (s: RoomState) => boolean, max = 200_000) => { const end = now + max; while (!ok(room.s) && now < end) { room.tick(now); now += MS_PER_TICK; } return ok(room.s); };
  return { room, got, snaps, go, until, now: () => now, bytes: () => bytes };
}
