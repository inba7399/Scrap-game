/** What the game asks from the picture. */
import type { PartId } from '../../../shared/catalog.ts';
import type { RoomState } from '../../../shared/protocol.ts';
import type { SimEvent } from '../../../shared/sim.ts';
import type { Session } from '../net/session.ts';

export interface GhostPart { pid: number; type: PartId; gx: number; gy: number; o: number; ok: boolean; mine: boolean }
export interface View {
  /** A bomb went off while building. */ boom(type: PartId, x: number, y: number): void;
  state(s: RoomState | null, old: RoomState | null): void;
  event(e: SimEvent, own: boolean): void;
  emote(pid: number, n: number): void;
  frame(dt: number, session: Session | null, ghosts: GhostPart[]): void;
  /** Course position under a point of the screen. */
  cellAt(px: number, py: number): { x: number; y: number };
}
